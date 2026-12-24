import { territories } from './networkRoads'
import { origin } from './patrol'
import { dist, toast, num, state as S } from './shared'

// Hunters and local groups coexist. A standing contract survives arrest and death.
export function factions(world, player, spawn, remove, visible) {
  const rest = new Map()
  // Activate small sidewalk crews only in the two blocks nearest the camera.
  const posts = [
    [-70, -39, 0],
    [-150, -42, 0],
    [-89, 116, 0],
    [-88, -119, 0],
    [-169, 102, 0],
    [70, 43, 2],
    [9, 121, 2],
    [150, 40, 2],
    [89, -116, 2],
    [168, 117, 2],
  ].map(([x, z, id]) => ({ x, z, zone: territories[id], members: [], cool: 0 }))
  let trouble = false
  function closePost(post) {
    if (post.members.length) remove((a) => a.post === post)
    post.members = []
    post.angry = false
  }
  function roam(dt) {
    trouble = false
    for (const post of posts) {
      post.cool = Math.max(0, post.cool - dt)
      const d = dist(post, player)
      if (d > 57) {
        closePost(post)
        continue
      }
      if (!post.members.length && d < 46 && !post.cool) {
        const z = post.zone
        for (let i = 0; i < 3; i++) {
          const spot = [0, 1.3, -1.3, 2.1, -2.1]
            .map((dx) => ({ x: post.x + dx, z: post.z + (i - 1) * 3.2 }))
            .find((q) => !world.blocked(q.x, q.z, 0.49))
          if (!spot) continue
          const a = add(
            spot,
            z.role,
            z.role === 'wolf'
              ? ['کِن • یاکوزا', 'ریو • یاکوزا', 'هارو • یاکوزا'][i]
              : ['آرش • پلنگ غرب', 'کسری • پلنگ غرب', 'شایان • پلنگ غرب'][i],
            z,
            i,
            true,
          )
          a.post = post
          a.localCrew = false
          post.members.push(a)
        }
        if (!post.members.length) post.cool = 15
      }
      if (!post.members.length) continue
      const live = post.members.filter(living)
      if (!live.length) {
        if (post.members.every((a) => a.fall > 4.2)) {
          post.cool = 105
          closePost(post)
        }
        continue
      }
      if (post.members.some((a) => a.provoked)) post.angry = true
      const seen = post.angry && live.some((a) => dist(a, player) < 25 && visible(a, player))
      if (seen) trouble = true
      for (const a of live) {
        a.engage = !!seen
        a.rushing = a.engage && a.role === 'panther'
        a.pace = a.engage ? 4.7 : 1.55
        a.destination = seen
          ? player
          : { x: a.anchor.x, z: a.anchor.z + 4.4 * Math.sin(time * 0.28 + 0.18 * a.order) }
        if (!seen) a.cool = 1.2
      }
    }
  }
  let team = [],
    camp = null,
    hostile = false,
    time = 0,
    hunters = [],
    delay = 0,
    spotted = false
  const living = (a) => !a.dead
  function leave() {
    remove((a) => a.localCrew)
    team = []
    camp = null
    hostile = false
  }
  function disperse(wait) {
    remove((a) => a.role === 'hunter')
    hunters = []
    delay = wait
    spotted = false
  }
  function stop() {
    posts.forEach(closePost)
    trouble = false
    leave()
    disperse(0)
  }
  function add(where, role, name, zone, order, light = false) {
    const a = spawn(role, where.x, where.z, order, light)
    a.faction = zone
    a.localCrew = role !== 'hunter'
    a.name = name
    a.label.querySelector('span').textContent = name
    a.label.setAttribute('data-faction', role)
    a.label.style.setProperty('--flag', zone.color)
    a.side = order % 2 ? 1 : -1
    a.plan = role === 'wolf' || role === 'hunter' ? 1 : 0
    a.anchor = { x: a.x, z: a.z }
    a.max = a.hp = role === 'hunter' ? 103 : role === 'dealer' ? 55 : 74
    a.cool = 1.5 + order * 0.42
    return a
  }
  function patrol(zone) {
    camp = zone
    const names =
      zone.role === 'dealer'
        ? ['شهاب • بازار شب', 'نگهبان بازار', 'هومن • بازار شب']
        : zone.role === 'wolf'
          ? ['رِن • یاکوزا', 'کای • یاکوزا', 'آکی • یاکوزا', 'یوتا • یاکوزا', 'جین • یاکوزا']
          : [
              'کاوه • پلنگ غرب',
              'امیر • پلنگ غرب',
              'نریمان • پلنگ غرب',
              'سامان • پلنگ غرب',
              'امید • پلنگ غرب',
            ]
    names.forEach((name, i) => {
      const x = zone.x + [0, 2.45, -2.45, -2.3, 2.5][i],
        z = zone.z + [-3, 1.4, 4.7, -6.8, 7.7][i]
      if (!world.blocked(x, z, 0.45))
        team.push(
          add({ x, z }, zone.role === 'dealer' && i === 1 ? 'guard' : zone.role, name, zone, i, i > 2),
        )
    })
    if (!team.length) leave()
  }
  function hunt(dt, save) {
    const zone = territories[3]
    delay = Math.max(0, delay - dt)
    const home = dist(zone, player) < 48
    if (!hunters.length && !delay && (home || S.bounty)) {
      for (let i = 0; i < 2; i++) {
        const point = home
          ? { x: zone.x + i * 2.45, z: zone.z + (i ? 1.4 : -5) }
          : origin(player, player.yaw, i, (q) => !world.blocked(q.x, q.z, 0.55), hunters, 36)
        if (point && !world.blocked(point.x, point.z, 0.45))
          hunters.push(add(point, 'hunter', i ? 'جایزه‌بگیر • راد' : 'جایزه‌بگیر • سایه', zone, i))
      }
      if (!hunters.length) delay = 4
    }
    if (!hunters.length) return
    const alive = hunters.filter(living)
    if (!alive.length) {
      S.wallet += 38000
      save()
      disperse(55)
      toast('جایزه‌بگیرها عقب رفتن • ۳۸٬۰۰۰ تومان')
      return
    }
    if (alive.every((a) => dist(a, player) > (S.bounty ? 95 : 58))) {
      disperse(S.bounty ? 5 : 0)
      return
    }
    const angry = S.bounty || hunters.some((a) => a.provoked)
    const was = spotted
    spotted = false
    for (const a of alive) {
      a.engage = angry && dist(a, player) < 25 && visible(a, player)
      a.rushing = a.engage && !!a.order
      a.destination = angry ? player : a.anchor
      if (a.engage) spotted = true
    }
    if (!was && spotted) toast('سایه‌های شمال • پیدات کردن!')
  }
  function update(dt, wanted, suspend, save) {
    if (wanted === 6 && !S.bounty) {
      S.bounty = true
      save()
    }
    for (const [role, left] of rest)
      if (left < dt) rest.delete(role)
      else rest.set(role, left - dt)
    if (suspend) {
      posts.forEach(closePost)
      trouble = false
      if (camp) leave()
      if (hunters.length) disperse(0)
      return
    }
    time += dt
    hunt(dt, save)
    roam(dt)
    if (!camp) {
      const zone = territories.find(
        (t) => t.role !== 'hunter' && !rest.has(t.role) && dist(player, t) < 48,
      )
      if (zone) patrol(zone)
    }
    if (!camp) return
    const alive = team.filter(living)
    if (!alive.length) {
      if (!team.some((a) => a.provoked)) {
        rest.set(camp.role, 45)
        leave()
        return
      }
      const reward = camp.role === 'dealer' ? 22000 : 28000
      S.wallet += reward
      save()
      rest.set(camp.role, 175)
      leave()
      toast('گروه شکست خورد • ' + num(reward) + ' تومان')
      return
    }
    if (dist(camp, player) > 58) {
      leave()
      return
    }
    if (!hostile && team.some((a) => a.provoked)) {
      hostile = true
      toast(camp.title + ' • به یکی از ما حمله کردی!')
    }
    const seen = hostile && alive.some((a) => dist(a, player) < 26 && visible(a, player))
    for (const a of alive) {
      a.retreat = hostile && a.role === 'dealer' && (a.hp < 32 || alive.some((q) => q.role === 'guard'))
      a.engage = seen && !a.retreat
      a.rushing = a.engage && (a.role === 'panther' || a.role === 'guard')
      a.destination = a.retreat
        ? { x: camp.x, z: camp.z - 26 }
        : hostile
          ? player
          : { x: a.anchor.x, z: a.anchor.z + Math.sin(time * 0.48 + a.order) * 2.1 }
      if (!a.engage) a.cool = Math.max(1.05, a.cool)
    }
  }
  return {
    update,
    stop,
    get active() {
      return trouble || hostile || spotted
    },
    get nearby() {
      return camp
    },
    get status() {
      if (spotted || (!camp && hunters.length))
        return territories[3].title + ' • ' + (spotted ? 'درگیری' : S.bounty ? 'در تعقیب' : 'بی‌طرف')
      if (!camp) return ''
      return (
        camp.title +
        ' • ' +
        (hostile ? 'درگیری' : 'اعتبار ' + num(S.book.rep[territories.indexOf(camp)])) +
        ' • ' +
        num(team.filter(living).length) +
        ' نفر'
      )
    },
  }
}
