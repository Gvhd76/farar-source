// The same centre line drives timing, the opponent, the racing line and the radar.
// Distance is measured on the route, never by distance to the finish as the crow flies.
const { hypot, cos, sin, min, max, abs, sqrt } = Math
const clip = (x, l, h) => max(l, min(h, x))
const heading = (a, b) => Math.atan2(b.x - a.x, a.z - b.z)
const length = (a, b) => hypot(a.x - b.x, a.z - b.z)
const dot = (p, q) => (p.x - q.x) * sin(q.yaw) - (p.z - q.z) * cos(q.yaw)
const side = (p, q) => (p.x - q.x) * cos(q.yaw) + (p.z - q.z) * sin(q.yaw)
const wrap = (a) => Math.atan2(sin(a), cos(a))
const radius = 13
function circuit(name, coords, purse) {
  const v = coords.map(([x, z]) => ({ x, z })),
    line = [],
    turns = [],
    gates = []
  function append(x, z, yaw) {
    const prev = line.at(-1),
      q = { x, z, yaw, s: 0 }
    if (prev) q.s = prev.s + length(prev, q)
    line.push(q)
  }
  function straight(q, x, z, a) {
    const n = Math.ceil(length(q, { x, z }))
    for (let i = 1; i <= n; i++) append(q.x + ((x - q.x) * i) / n, q.z + ((z - q.z) * i) / n, a)
  }
  append(v[0].x, v[0].z, heading(v[0], v[1]))
  for (let i = 1; i < v.length - 1; i++) {
    const j = v[i],
      a = heading(v[i - 1], j),
      b = heading(j, v[i + 1]),
      bend = wrap(b - a)
    const x = j.x - radius * sin(a),
      z = j.z + radius * cos(a)
    const start = line.at(-1)
    straight(start, x, z, a)
    const end = line.at(-1)
    if (end.s - start.s > 85) gates.push((end.s + start.s) / 2)
    gates.push(end.s - 6)
    for (let k = 1; k <= 24; k++) {
      const f = k / 24,
        u = 1 - f
      append(
        u * u * x + 2 * f * u * j.x + f * f * (j.x + radius * sin(b)),
        u * u * z + 2 * f * u * j.z + f * f * (j.z - radius * cos(b)),
        Math.atan2(u * sin(a) + f * sin(b), u * cos(a) + f * cos(b)),
      )
    }
    turns.push({ start: end.s, end: line.at(-1).s, sign: Math.sign(bend) })
    gates.push(line.at(-1).s + 7)
  }
  const last = v.at(-1),
    prev = line.at(-1)
  straight(prev, last.x, last.z, heading(prev, last))
  const total = line.at(-1).s
  if (total - prev.s > 86) gates.push((prev.s + total) / 2)
  gates.push(total)
  function at(s, lane = 0) {
    s = clip(s, 0, total)
    let i = 0,
      j = line.length - 1
    while (i + 1 < j) {
      const m = (i + j) >> 1
      if (line[m].s <= s) i = m
      else j = m
    }
    const a = line[i],
      b = line[j],
      u = (s - a.s) / (b.s - a.s)
    const yaw = a.yaw + wrap(b.yaw - a.yaw) * u
    return {
      s,
      yaw,
      x: a.x + (b.x - a.x) * u + lane * cos(yaw),
      z: a.z + (b.z - a.z) * u + lane * sin(yaw),
    }
  }
  return { name, purse, turns, line, total, at, gates: gates.map((s) => at(s)) }
}
export const courses = [
  circuit(
    'پل آبی',
    [
      [15, -80],
      [80, -80],
      [80, 80],
      [0, 80],
      [0, -55],
    ],
    65000,
  ),
  circuit(
    'شرق شهر',
    [
      [15, -80],
      [160, -80],
      [160, 0],
      [80, 0],
      [80, 160],
      [0, 160],
      [0, -55],
    ],
    105000,
  ),
]
export function restoreCup(raw) {
  const valid = (x, high) => (Number.isInteger(x) && x >= 0 && x <= high ? x : 0)
  return {
    best: Array.from({ length: 4 }, (_, i) => valid(raw?.best?.[i], 300000)),
    wins: valid(raw?.wins, 999999),
    finishes: valid(raw?.finishes, 999999),
    form: Array.from({ length: 4 }, (_, i) => valid(raw?.form?.[i], 4)),
    assist: raw?.assist !== false,
    course: valid(raw?.course, 1),
    bike: !!raw?.bike,
  }
}
export function eventRace(cup) {
  const course = courses[cup.course],
    index = cup.course * 2 + Number(cup.bike)
  const level = cup.form[index]
  const rival = {
    ...course.at(0, -2.36),
    id: 8,
    speed: 0,
    lane: -2.36,
    target: -2.36,
    think: 0,
    stall: 0,
  }
  const start = course.at(0, 2.36)
  return {
    course,
    index,
    level,
    rival,
    start,
    last: start,
    elapsed: 0,
    countdown: 3,
    step: 0,
    progress: 0,
    offset: 0,
    recovery: 0,
    assist: cup.assist,
    bike: cup.bike,
    id: cup.bike ? 9 : 7,
    limit: cup.course ? 150 : 105,
    stationary: 0,
    decisions: 0,
  }
}
export function brakeCurve(course, s, corner, cruise, brake) {
  const turn = course.turns.find((t) => t.end > s)
  return turn ? min(cruise, sqrt(corner * corner + 2 * brake * max(0, turn.start - s - 2))) : cruise
}
// Decide independently at 8 Hz. Neither lead nor elapsed time changes the car's power.
export function raceAI(r, player, dt) {
  const { rival: a, course, level } = r
  if (a.time != null) {
    // Let the opponent roll beyond the timing line before parking.
    const extra = min(10, (r.elapsed - a.time) * 10)
    const finish = course.at(course.total, a.lane)
    a.x = finish.x + extra * sin(finish.yaw)
    a.z = finish.z - extra * cos(finish.yaw)
    a.speed = extra < 10 ? 10 : 0
    a.braking = true
    return
  }
  a.stall = max(0, a.stall - dt)
  a.think -= dt
  const ahead = dot(player, a),
    lateral = side(player, a)
  if (a.think <= 0) {
    a.think = 0.125
    r.decisions++
    const gap = max(10, a.speed * 0.96)
    const onPath = ahead > 0 && ahead < gap && abs(lateral) < 2.7
    if (onPath) a.target = side(player, course.at(a.s)) > 0 ? -2.36 : 2.36
    else if (abs(ahead) > gap || abs(lateral) > 9) a.target = -2.36
    a.pace = brakeCurve(course, a.s, 7.1 + level * 0.93, (r.bike ? 21 : 18) + level * 3.2, 8)
  }
  const obstruct = ahead > 0 && ahead < 5.4 && abs(lateral) < 2.13
  const limit = a.stall > 0 || obstruct ? 0 : a.pace
  const before = a.speed
  a.speed += clip(limit - a.speed, -dt * 14, dt * (8.4 + level * 0.65))
  if (obstruct) a.speed = min(a.speed, max(0, (ahead - 4.9) / dt))
  const nextLane = a.lane + clip(a.target - a.lane, -dt * 4.9, dt * 4.9)
  const travel = dt * a.speed
  const next = course.at(a.s + travel, nextLane)
  if (abs(dot(player, next)) < 4.65 && abs(side(player, next)) < 2.04 && ahead > 0) {
    // A stationary car can still turn out from behind a blocker.
    if (abs(nextLane - a.lane) > 0 && abs(side(player, next)) > abs(lateral)) {
      Object.assign(a, course.at(a.s, nextLane))
      a.lane = nextLane
    }
    a.speed = 0
    a.braking = true
    return
  }
  a.braking = a.speed < before - 0.02 || obstruct
  const angle = wrap(next.yaw - a.yaw)
  a.steer = clip(angle * 12, -1, 1)
  a.lane = nextLane
  Object.assign(a, next)
  if (a.s >= course.total) a.time = r.elapsed
}
export function playerProgress(r, p) {
  const { course: c, step } = r
  const gate = c.gates[step]
  const from = step ? c.gates[step - 1].s : 0
  let nearest = c.at(from),
    d = length(nearest, p)
  for (const q of c.line) {
    if (q.s < from - 12) continue
    if (q.s > gate.s + 12) break
    const gap = length(q, p)
    if (gap < d) {
      nearest = q
      d = gap
    }
  }
  r.offset = d
  r.progress = clip(nearest.s, from, gate.s)
  r.wrong = d > 10 || Math.cos(p.yaw - nearest.yaw) < -0.28 || dot(p, gate) > 4
  const crossed = dot(r.last, gate) < 0 && dot(p, gate) >= 0 && abs(side(p, gate)) <= 6.95
  if (crossed) r.step++
  r.last = { x: p.x, z: p.z }
  return crossed
}
export function resetAtGate(r) {
  const s = r.step ? r.course.gates[r.step - 1].s : 0
  const candidate = r.course.at(s, r.rival.lane > 0 ? -2.65 : 2.65)
  r.last = candidate
  r.progress = s
  r.offset = 0
  r.wrong = false
  r.stationary = 0
  r.recovery = 3
  return candidate
}
export function settleRace(r, cup) {
  if (r.paid || r.step !== r.course.gates.length || r.elapsed <= 0 || r.elapsed > r.limit) return null
  r.paid = true
  const time = r.elapsed
  const won = time < (r.rival.time ?? Infinity)
  const record = Math.round(time * 1000),
    before = cup.best[r.index]
  const better = !before || record < before
  if (better) cup.best[r.index] = record
  cup.finishes++
  if (won) cup.wins++
  cup.form[r.index] = clip(r.level + (won ? 1 : -1), 0, 4)
  const prize = Math.round(r.course.purse * (won ? 1 : 0.25)) + (before && better ? 12000 : 0)
  return { won, better, record, prize, before }
}
