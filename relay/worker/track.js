// Inputs are the only race data sent by the client. A lane is a signed lateral
// offset from the same sampled curve used for the existing East City cup.
import { courses } from '../../src/sprint.js'
import { handling, steering } from '../../src/dynamics.js'
import { vehicles } from '../../src/vehicles.js'
// Equal power for every cosmetic body. Use the GLX suspension/engine settings.
const spec = vehicles[7]
const { sin, cos, abs, min, max, sign, exp } = Math
export const route = courses[1]
export const boosts = [35, 176, 262, 349, 442, 566, 645].map((s, i) => ({
  s,
  lane: i % 2 ? 2.45 : -2.45,
}))
export const limit = 155000
export function car(lane = 0) {
  return {
    heading: 0,
    slip: 0,
    skid: false,
    edge: false,
    s: 0,
    lane,
    v: 0,
    turn: 0,
    step: 0,
    pad: 0,
    boost: 0,
    reverse: 0,
    keys: 0,
    lastReset: -2000,
  }
}
export function reset(p, now) {
  if (now - p.lastReset < 1500) return
  const { step, pad } = p
  Object.assign(p, car(), { s: route.gates[step - 1]?.s || 0, step, pad, lastReset: now })
}
// Heading is the car's angle relative to the local tangent. Project the
// actual travel vector onto the road and account for its local curvature.
// A soft barrier slows missed turns. No lane snap on releasing the wheel.
// Mask: 1 drive, 2 service brake/reverse, 4 left, 8 right, 16 handbrake.
export function advance(p, dt, keys) {
  p.heading ??= 0
  p.slip ??= 0
  while (dt > 1e-8) {
    const t = min(dt, 1 / 60)
    const gas = !!(keys & 1),
      brake = !!(keys & 2),
      hand = !!(keys & 16)
    const steer = Number(!!(keys & 8)) - Number(!!(keys & 4))
    p.turn = steering(p.turn, steer, p.v, false, t, 1.18)
    p.reverse = brake && !hand && p.v <= 0 ? p.reverse + t : 0
    const throttle = brake ? (p.v > 0 || p.reverse > 0.38 ? -1 : 0) : gas ? 1 : 0
    const bend = route.turns.find((a) => p.s >= a.start && p.s < a.end)
    const corner = bend ? bend.sign : 0
    const top = 18.8 + (p.boost > 0 ? 4.8 : 0)
    const result = handling(spec, p.v, p.slip, { x: p.turn, y: throttle, brake: hand }, top, t)
    p.v = result.speed
    p.slip = result.slip
    p.skid = result.sliding
    const speed = abs(p.v)
    const turnSpeed = abs(result.turn)
    if (turnSpeed > 0.12 && !hand && speed > 11) {
      p.v *= exp(-t * turnSpeed * 0.14)
    }
    const a = route.at(p.s)
    const angle = p.heading - p.slip
    const curvature = corner / 13
    const along = (p.v * cos(angle)) / max(0.63, 1 - curvature * p.lane)
    const forward = t * along
    const nextYaw = route.at(p.s + forward).yaw
    const arc = Math.atan2(sin(nextYaw - a.yaw), cos(nextYaw - a.yaw))
    const turn = result.turn * t
    const restoring =
      (hand ? 0.95 : corner ? (steer ? 1.72 : 0.6) : steer ? 2.6 : 5.6) * min(1, speed / 3)
    const align = exp(-t * restoring)
    p.heading = max(-1.04, min(1, (p.heading + turn - arc) * align + p.slip * (1 - align)))
    p.lane += t * p.v * sin(angle + (turn - arc) * 0.5)
    p.edge = abs(p.lane) > 4.12
    if (p.edge) {
      const side = sign(p.lane)
      if (abs(p.lane) > 4.55) {
        // Slide along the outside rail until the driver turns back in.
        p.lane = side * 4.55
        if (side * p.heading * sign(p.v) > 0) {
          p.heading *= exp(-9 * t)
          p.slip *= exp(-6 * t)
        }
      }
      const pushing = side * sign(p.v) * steer > 0
      const outer = side === -corner
      const cap = outer ? 2.27 : pushing ? 6.6 : 10.5
      if (speed > cap) p.v = sign(p.v) * max(cap, abs(p.v) - t * (outer ? 54 : 20))
    }
    // A small wheel alignment force eases the car off the rail on exit.
    if (!steer && abs(p.lane) > 1.75 && !corner) p.lane -= sign(p.lane) * min(speed * 0.12, 1.2) * t
    p.boost = Math.max(0, p.boost - t)
    const s = p.s + forward
    p.s = Math.min(route.total, Math.max(0, s))
    if (p.s === 0 && p.v < 0) p.v = 0
    if (p.s >= boosts[p.pad]?.s) {
      if (Math.abs(p.lane - boosts[p.pad].lane) < 1.45) p.boost = 3.1
      p.pad++
    }
    while (p.s >= route.gates[p.step]?.s) p.step++
    dt -= t
    if (p.step === route.gates.length) {
      const remainder = dt + (s - route.total) / Math.max(0.001, along)
      p.v = 0
      return remainder
    }
  }
  return null
}
export function ranking(players) {
  return [...players].sort(
    (a, b) =>
      Number(!!a.out) - Number(!!b.out) || (a.finish || Infinity) - (b.finish || Infinity) || b.s - a.s,
  )
}
export const allowedModels = [7, 8, 1, 0]
export const normalize = (txt) =>
  String(txt)
    .normalize('NFKC')
    .replace(/[يى]/g, 'ی')
    .replace(/ك/g, 'ک')
    .replace(/[\s\u200c]/gu, '')
    .toLowerCase()
export const codeOf = (txt) =>
  String(txt)
    .replace(/[۰-۹٠-٩]/g, (d) => d.charCodeAt(0) & 15)
    .replace(/[\s-]/g, '')
    .toUpperCase()
