import { dist, people, state as S, toast, num } from './shared'
import { origin, bearing } from './patrol'
import { routePoints, snapRoad } from './navigation'

const descriptions = {
  scheme: 'در حال زیر نظر گرفتن محله',
  recruit: 'در حال جمع کردن گروه',
  warn: 'در راه آخرین محل دیده‌شدن تو',
  fight: 'درگیری با گروه',
  retreat: 'عقب‌نشینی',
  defeated: 'شکست خورد',
}
const limit = 260
export function syndicate(world, player, spawn, remove, visible) {
  const memory = S.shahin
  let phase = 'scheme',
    time = 0,
    unseen = 0,
    crew = [],
    rally,
    seen,
    leader,
    rest = memory.rest,
    plan = 0,
    groupSize = 0
  function watch() {
    seen = { x: player.x, z: player.z }
    memory.last = people.reduce((i, p, j) => (dist(p, player) < dist(people[i], player) ? j : i), 0)
  }
  function enter(next, line) {
    phase = next
    time = 0
    if (line) toast(line, 3400)
  }
  function reset(delay = 135) {
    remove((a) => a.gang)
    crew = []
    leader = null
    memory.rest = rest = delay
    unseen = 0
    enter('scheme')
  }
  function recruit(where) {
    const a = spawn(crew.length ? 'rival' : 'boss', where.x, where.z, crew.length)
    a.gang = true
    a.boss = crew.length === 0
    a.side = crew.length % 2 ? -1 : 1
    a.angle = bearing(a, rally)
    a.order = crew.length
    a.plan = plan
    a.destination = rally
    crew.push(a)
    return a
  }
  function start() {
    if (phase !== 'scheme') return false
    const center = snapRoad(player)
    const { a, b } = center.e
    const score = (p) => Math.abs(p.x - player.x) + Math.abs(p.z - player.z)
    const dir = score(a) > score(b) ? -1 : 1
    const yaw = bearing(a, b) + (dir < 0 ? Math.PI : 0)
    // Pick a real street in the player's area, well outside the immediate encounter.
    const candidates = [yaw, yaw + Math.PI, yaw + Math.PI * 0.5, yaw - Math.PI * 0.5]
      .map((angle) => origin(player, angle, 0, (q) => !world.blocked(q.x, q.z, 0.49), [], 32))
      .filter(Boolean)
    rally = candidates.sort((u, v) => routeLength(u, player) - routeLength(v, player))[0]
    if (!rally) return false
    const repeat = memory.last
    watch()
    plan = (memory.encounters + memory.escapes + (repeat === memory.last ? 1 : 0)) % 2
    groupSize = memory.victories > 0 ? 4 : 3
    memory.encounters = Math.min(999, memory.encounters + 1)
    memory.rest = 90
    leader = recruit(rally)
    enter(
      'recruit',
      memory.encounters > 1
        ? 'شاهین • این بار راهت رو بلدم.'
        : 'خبر از محله • شاهین داره افرادش رو جمع می‌کنه',
    )
    return true
  }
  function routeLength(p, q) {
    let d = 0
    for (const a of routePoints(p, q)) {
      d += dist(a, p)
      p = a
    }
    return d
  }
  function reinforcement() {
    for (let i = 0; i < 16; i++) {
      const angle = i * 2.39 + crew.length * 2
      const q = snapRoad({ x: rally.x + Math.sin(angle) * 13, z: rally.z - Math.cos(angle) * 13 })
      if (dist(q, player) < 24 || crew.some((a) => dist(a, q) < 4) || world.blocked(q.x, q.z, 0.5))
        continue
      recruit(q)
      break
    }
  }
  function update(dt, busy) {
    // Free roaming is peaceful. This encounter starts only via the challenge card.
    if (!leader) return
    time += dt
    const active = crew.filter((a) => !a.dead)
    const spotted = active.some((a) => dist(a, player) < 31 && visible(a, player))
    if (spotted) {
      unseen = 0
      watch()
    } else unseen += dt
    if (phase === 'retreat' || phase === 'defeated') {
      if (time > 9 || (!active.length && time > 4.5)) reset(phase === 'defeated' ? limit : 165)
      return
    }
    if (leader.dead) {
      memory.victories = Math.min(999, memory.victories + 1)
      enter('defeated', 'شاهین شکست خورد • گروه پراکنده شد')
    } else if (phase === 'recruit') {
      if (crew.length < groupSize && time > crew.length * 1.63) reinforcement()
      if (time > 7.5 || dist(leader, player) < 21 || leader.hp < leader.max) {
        enter('warn', plan ? 'شاهین • دور و برت رو خوب نگاه کن.' : 'شاهین • این بار خودم اومدم سراغت.')
      }
    } else if (phase === 'warn') {
      if (time > 2.65)
        enter(
          'fight',
          plan ? 'گروه شاهین • دارن از دو طرف نزدیک می‌شن' : 'گروه شاهین • مراقب حمله از نزدیک باش',
        )
    } else if (phase === 'fight') {
      if (
        unseen > 31 ||
        active.every((a) => dist(a, player) > 92) ||
        time > 75 ||
        (leader.hp < 25 && active.length < 2)
      ) {
        memory.escapes = Math.min(999, memory.escapes + 1)
        enter(
          'retreat',
          leader.hp < 25 ? 'شاهین • بریم، هنوز کارمون تموم نشده.' : 'گروه شاهین ردت رو گم کرد',
        )
      }
    }
    for (const a of active) {
      a.retreat = phase === 'retreat' || phase === 'defeated'
      a.destination = phase === 'recruit' || a.retreat ? rally : seen
      a.engage = phase === 'fight' && spotted
      a.rushing = a.engage && ((!a.boss && a.order === 1) || plan === 0)
      if (!a.engage) a.cool = Math.max(1, a.cool)
    }
  }
  function dossier() {
    const tactics = plan ? 'محاصره از دو طرف' : 'حمله از نزدیک'
    return (
      '<p>شاهین صبر می‌کنه تا افرادش برسن. اگه از دید گروه خارج شی، توی آخرین محلی که دیدنت دنبالت می‌گردن. روی نقشه «ش» طلایی شاهینه و نقطه‌های صورتی افرادشن.</p><p><strong>' +
      descriptions[phase] +
      '</strong>　' +
      (leader ? num(crew.filter((a) => !a.dead).length) + ' نفر • ' + tactics : '') +
      '</p>' +
      '<p>رویارویی‌ها ' +
      num(memory.encounters) +
      '　•　برد تو ' +
      num(memory.victories) +
      '　•　عقب‌نشینی گروه ' +
      num(memory.escapes) +
      '</p>' +
      (memory.encounters ? '<p>آخرین گزارش نزدیک ' + people[memory.last].place + '</p>' : '')
    )
  }
  return {
    start,
    update,
    reset,
    dossier,
    get active() {
      return !!leader
    },
    get phase() {
      return phase
    },
  }
}
