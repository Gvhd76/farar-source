import { dist, clamp, mixAngle } from './shared'
import { snapRoad, routePoints } from './navigation'
import { deck, slope } from './networkRoads'
import { automobile, Batch, unlit } from './models'
import { Group } from 'three'
const { cos, sin, atan2, PI, min, max } = Math
export const bearing = (a, b) => atan2(b.x - a.x, a.z - b.z)
export function origin(p, yaw, index, clear, others = [], minDist = 68) {
  const center = snapRoad(p),
    vertical = Math.abs(center.e.b.z - center.e.a.z) > Math.abs(center.e.b.x - center.e.a.x)
  const back = vertical ? (cos(yaw) >= 0 ? PI : 0) : sin(yaw) > 0 ? -PI / 2 : PI / 2
  let best,
    score = Infinity
  for (let j = 0; j < 20; j++) {
    const angle = back + index * PI * 0.72 + (j * PI) / 10
    const r = minDist + 13
    const q = snapRoad({ x: p.x + r * sin(angle), z: p.z - r * cos(angle) })
    const d = dist(q, p)
    if (d < minDist || others.some((c) => dist(c, q) < 14) || !clear(q)) continue
    const route = routePoints(q, p, true)
    let len = 0,
      from = q
    for (const pt of route) {
      len += dist(from, pt)
      from = pt
    }
    const priority = len + 26 * (1 - cos(angle - back - index * PI * 0.72))
    if (priority < score) {
      score = priority
      best = { x: q.x, z: q.z }
    }
  }
  return best
}
export const pursuitLevel = (stars) => ({
  units: Math.min(6, Math.max(0, stars)),
  sight: 48 + 4 * stars,
  onFoot: 31 + 2 * stars,
  radioDelay: 0.21 - 0.019 * stars,
  backupDelay: 3.2 - 0.34 * stars,
  hide: 7 + 3 * (stars - 1),
  cooldown: 12 + 4 * (stars - 1),
})
export function dispatch(scene, world, police, p, yaw, observer = p) {
  const start = origin(
    p,
    yaw,
    police.length,
    (q) => dist(observer, q) > 51 && !world.vehicleBlocked(q.x, q.z, 0, 3),
    police,
  )
  if (!start) return
  const m = automobile(3, 0xe8f1ef, true, true)
  scene.add(m)
  const lights = [],
    doors = []
  for (const s of [-1, 1]) {
    const b = new Batch(),
      door = new Group()
    b.box(0xecf0e2, s * 0.98, 0.71, 0.56, 0.065, 0.58, 1.08)
    b.box(0x138165, s * 1.022, 0.78, 0.56, 0.031, 0.13, 1.07)
    b.box(0x486878, s * 0.975, 1.21, 0.56, 0.047, 0.43, 1.06)
    b.box(0xe4e4e1, s * 0.98, 1.44, 0.56, 0.06, 0.058, 1.08)
    b.finish(door)
    door.position.z = -0.98
    door.position.x = s * 0.95
    door.children[0].position.x = -s * 0.98
    door.visible = false
    m.add(door)
    doors.push(door)
    const lamp = new Batch()
    lamp.box(s < 0 ? 0x54d9ff : 0xff7c73, 0.26 * s, 1.72, 0, 0.47, 0.23, 0.27)
    lights.push(lamp.finish(m, unlit, false))
  }
  const c = {
    ...start,
    yaw: bearing(start, p),
    speed: 0,
    unit: police.length,
    age: 0,
    m,
    doors,
    lights,
    route: [],
    refresh: 0,
    stopped: 0,
    door: 0,
    crew: [],
    vertical: true,
  }
  m.position.set(c.x, deck(c.x, c.z) + 0.03, c.z)
  police.push(c)
  return c
}
export function stepPatrol(c, p, dt, stars, world, others, t) {
  c.age += dt
  const d = dist(c, p)
  const moving = !!p.visible && Math.hypot(p.vx || 0, p.vz || 0) > 5.5
  // Reuse the same vehicle and surviving officers when a foot pursuit becomes a car chase.
  if (c.parked && c.door > 1.92 && c.crew.some((a) => a && !a.dead)) {
    if (!c.recall && (d > 26 || (moving && d > 14))) c.recall = true
    if (c.recall && c.crew.every((a) => !a || a.dead || a.seated)) {
      c.parked = false
      c.recall = false
      c.refresh = c.door = c.stopped = 0
      c.route = []
      c.redriving = true
      c.age = 0
      for (const door of c.doors) door.visible = false
    }
  }
  c.refresh -= dt
  if (!c.parked) {
    if (c.refresh <= 0) {
      const goal = intercept(c, p)
      c.route = routePoints(c, goal, true)
      c.refresh = (moving ? 0.34 : 0.65) - stars * 0.022
    }
    while (c.route.length && dist(c, c.route[0]) < 0.37) c.route.shift()
    const goal = c.route[0],
      remain = goal ? dist(c, goal) : 0
    const stop = (!moving && d < (c.unit ? 13 : 11.4)) || !goal || d < 5.4
    const desired = stop
      ? 0
      : moving
        ? min(24 + stars * 1.95, 10 + stars * 2.45 + d * 0.38)
        : d < 17
          ? 7
          : 13 + stars * 1.82
    c.speed += clamp(desired - c.speed, -dt * 27, dt * (10 + stars * 1.33))
    const step = min(remain, c.speed * dt)
    if (goal && step > 0) {
      const turn = bearing(c, goal)
      const x = c.x + step * sin(turn),
        z = c.z - step * cos(turn)
      const free =
        !world.vehicleBlocked(x, z, turn, 3, true) &&
        !others.some(
          (a) =>
            a !== c && Math.hypot(a.x - x, a.z - z) < 4.9 && dist(a, c) > Math.hypot(a.x - x, a.z - z),
        )
      if (free && d > 4.5) {
        c.yaw = mixAngle(c.yaw, turn, 1 - Math.exp(-dt * 8))
        c.x = x
        c.z = z
      } else c.speed = 0
    }
    // Disembark behind a queue of units instead of idling in the road.
    const queued = c.age > 3 && c.speed === 0 && d < Math.min(33, 16 + stars * 3)
    const reached = !moving && (queued || d < (c.unit ? 17 : 14) || (!goal && d < 40))
    c.stopped = !c.speed && reached ? c.stopped + dt : 0
    if (c.stopped > 0.33 && c.age > 1.3) c.parked = true
    c.m.userData.roll(
      c.speed ? step : 0,
      goal ? clamp(Math.sin(bearing(c, goal) - c.yaw) * 1.6, -1, 1) : 0,
      stop,
    )
  }
  if (c.parked) {
    c.door += dt
    for (let i = 0; i < 2; i++) {
      const returning = c.crew[i]?.entry || 0
      const swing = returning
        ? Math.sin((PI * returning) / 0.65)
        : min(1, c.door * 3, max(0, (1.93 - c.door) * 2.8))
      c.doors[i].visible = swing > 0.05
      c.doors[i].rotation.y = (i ? 1 : -1) * swing * 1.12
    }
  }
  c.m.position.set(c.x, deck(c.x, c.z) + 0.03, c.z)
  c.m.rotation.set(slope(c.x, c.z, c.yaw), -c.yaw, 0, 'YXZ')
  c.lights[0].visible = t % 0.47 < 0.21
  c.lights[1].visible = !c.lights[0].visible
}

// A second unit aims for the next stretch of road. Never lead an unseen target.
export function intercept(c, p) {
  if (!p.visible) return { x: p.x, z: p.z }
  const lead = min([0.43, 1.42, 0.84, 1.94, 0.2, 2.4][c.unit % 6] ?? 0.43, dist(c, p) / 19)
  return { x: clamp(p.x + lead * (p.vx || 0), -250, 250), z: clamp(p.z + lead * (p.vz || 0), -250, 250) }
}
// Patrols use the same geometric tests in the chase and the combat update.
export function withinView(a, p, range) {
  const d = dist(a, p)
  if (d >= range) return false
  if (d < 3.6) return true
  const heading = a.angle ?? a.yaw
  if (!Number.isFinite(heading)) return true
  return cos(bearing(a, p) - heading) > (a.role === 'police' ? 0.18 : -0.14)
}
export function searchPoint(a, report, blocked) {
  if (report.visible) {
    a.sweepGoal = null
    return report
  }
  if (a.sweepGoal && a.reportTime === report.when) return a.sweepGoal
  if (dist(a, report) > 5.5) return report
  const flank = a.order ? -1 : 1
  const speed = Math.hypot(report.vx, report.vz)
  const base = speed > 1 ? atan2(report.vx, -report.vz) : bearing(a, report)
  const width = 4 + ((a.squad?.unit || 0) % 3) * 1.5
  for (const off of [1.05, 1.71, 0.51, 2.38]) {
    const turn = base + off * flank
    const x = report.x + width * sin(turn),
      z = report.z - width * cos(turn)
    if (blocked(x, z, 0.58) || blocked((x + report.x) * 0.5, (z + report.z) * 0.5, 0.4)) continue
    a.reportTime = report.when
    return (a.sweepGoal = { x, z })
  }
  return report
}
export function nextEscape(report, t, heat, stars = 1) {
  // Both clocks must expire. A fresh sighting resets the time spent hiding.
  if (report.visible) return Infinity
  const rank = pursuitLevel(stars)
  return Math.max(0, heat + rank.cooldown - t, report.when + rank.hide - t)
}
export function radio() {
  const report = { x: 0, z: 0, vx: 0, vz: 0, visible: false, when: -100 }
  function sight(p, time) {
    const dt = time - report.when
    const stable = dt > 0.01 && dt < 0.55
    report.vx = stable ? clamp((p.x - report.x) / dt, -35, 35) : 0
    report.vz = stable ? clamp((p.z - report.z) / dt, -35, 35) : 0
    report.x = p.x
    report.z = p.z
    report.when = time
    report.visible = true
  }
  function scan(p, t, units, foes, sees, stars = 1) {
    const rank = pursuitLevel(stars)
    const knows = (a, r) => withinView(a, p, r) && sees(a, p)
    if (
      units.some((u) => (!u.parked || u.door < 1.6) && knows(u, rank.sight)) ||
      foes.some((f) => !f.dead && !f.seated && f.role === 'police' && knows(f, rank.onFoot))
    )
      sight(p, t)
    else report.visible = false
    for (const a of foes) if (a.role === 'police') a.report = report
  }
  return { report, sight, scan }
}
