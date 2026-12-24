import { dist, toast, state as S, streetHour } from './shared'
import { maskHome } from './networkRoads'
const bench = { x: -11.03, z: -40 }
const rounds = [
  { x: -10.63, z: -32 },
  { x: -10.62, z: -20 },
  { x: -10.64, z: -38 },
  { x: -10.67, z: -59 },
  { x: -10.8, z: -48 },
]
export function maskedWalker(player, spawn, remove, visible, civilians) {
  let npc = null,
    rest = 0,
    mark = null,
    wait = 0,
    index = 0,
    victim = null,
    memory = null,
    search = 0,
    cool = 0,
    phase = null,
    cycle = 0,
    scan = 0
  function stop() {
    if (npc) remove((a) => a.masked)
    npc = victim = memory = phase = null
    wait = cycle = search = cool = scan = index = 0
  }
  const messages = {
    work: 'نقاب‌ساز • سرِ کار',
    deliver: 'نقاب‌ساز • تحویل سفارش',
    prowl: 'ماسک خندان',
    hunt: 'ماسک خندان • در کمین',
    chase: 'ماسک خندان • تعقیب',
    search: 'ماسک خندان • جست‌وجو',
  }
  function update(dt, suspend, driving, hour = streetHour(S)) {
    if (suspend) {
      stop()
      return
    }
    if (rest > 0) {
      rest -= dt
      return
    }
    if (!npc) {
      npc = spawn('clown', bench.x, bench.z, 0)
      Object.assign(npc, {
        masked: true,
        hp: 128,
        max: 128,
        faction: { color: '#fa3973' },
        angle: -Math.PI / 2,
      })
      npc.label.dataset.mask = 'yes'
      mark = null
    }
    const a = npc
    if (a.dead) {
      if (a.fall > 3.5) {
        mark = { x: a.x, z: a.z }
        stop()
        rest = 85
        toast('ماسک خندان از پا افتاد • نقابش جا موند')
      }
      return
    }
    const night = hour >= 19 || hour < 6
    if (night !== phase) {
      phase = night
      memory = victim = null
      wait = cycle = search = 0
      a.mode = null
      a.swing = 0
      a.engage = false
      a.attacked = false
      a.path = null
      a.refresh = 0
      if (night && dist(player, a) < 30) toast('چراغ کارگاه خاموش شد…')
    }
    const plan = (mode, point, speed) => {
      if (a.routine !== mode) {
        a.routine = mode
        a.name = messages[mode]
        a.state = null
        a.label.querySelector('span').textContent = a.name
        a.path = null
        a.refresh = 0
      }
      a.destination = point
      a.pace = speed
      a.work = mode === 'work' && dist(a, bench) < 0.47
      a.engage = mode === 'chase' && !driving && dist(a, player) < 2.57
      a.rushing = mode === 'chase' || mode === 'hunt'
    }
    a.clock = (a.clock || 0) + dt
    if (!night) {
      const place = cycle === 0 ? bench : { x: -10.84, z: -45.37 }
      plan(cycle === 0 ? 'work' : 'deliver', place, 1.52)
      if (dist(a, place) < 0.48) {
        wait += dt
        if (wait > (cycle ? 2.3 : 10)) {
          wait = 0
          cycle = 1 - cycle
        }
      }
      return
    }
    const d = dist(a, player)
    cool = Math.max(0, cool - dt)
    if (d < (memory ? 32 : 22) && visible(a, player)) {
      if (!memory) toast('ماسک خندان تو رو دید • از دیدش خارج شو', 2100)
      memory = { x: player.x, z: player.z }
      search = 6
      victim = null
      plan('chase', memory, 5.75)
      return
    }
    if (memory) {
      search -= dt
      if (search > 0) {
        plan('search', memory, 4.2)
        return
      }
      memory = null
      a.attacked = false
    }
    scan -= dt
    if (!victim && !cool && scan <= 0) {
      scan = 0.43
      let near = 16
      for (const w of civilians) {
        if (w.dead || w.role !== 'walker' || dist(w, maskHome) > 29) continue
        const gap = dist(w, a)
        if (gap < near && visible(a, w)) {
          victim = w
          near = gap
        }
      }
    }
    if (victim && (victim.dead || dist(a, victim) > 18 || !visible(a, victim))) victim = null
    if (victim) {
      plan('hunt', victim, 4.74)
      if (dist(a, victim) < 1.56) {
        victim.dead = true
        victim.hp = 0
        victim.fall = 0
        victim.maskVictim = true
        victim = null
        a.swing = 0.4
        cool = 23
        if (d < 48) toast('یک رهگذر قربانی ماسک خندان شد')
      }
      return
    }
    wait += dt
    if (dist(a, rounds[index]) < 1.24 || wait > 15) {
      wait = 0
      index = (index + 1) % rounds.length
      a.refresh = 0
    }
    plan('prowl', rounds[index], 1.93)
  }
  return {
    update,
    stop,
    get position() {
      return npc || mark || bench
    },
    canRecord() {
      return !!(npc || mark) && visible(player, npc || mark)
    },
  }
}
