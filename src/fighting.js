import { dist } from './shared'
import { Batch } from './models'
export { blows } from './boxing'
export const ring = { x: 49.7, z: -40, r: 4.34 }
export const insideRing = (x, z) => Math.hypot(x - ring.x, z - ring.z) < ring.r
export function mat(scene) {
  const b = new Batch()
  const { x, z, r } = ring
  for (const [w, y, c] of [
    [r * 2 + 0.57, 0.037, 0x1d2b3c],
    [r * 2 + 0.32, 0.039, 0xeeaf4c],
    [r * 2 + 0.12, 0.041, 0x235268],
    [r * 2 - 0.55, 0.043, 0x1d4158],
    [3.36, 0.045, 0x689dab],
    [3.22, 0.047, 0x1d4158],
  ]) {
    b.part('round', c, x, y, z, w, 0.004, w)
  }
  for (const s of [-1, 1]) {
    for (let i = 0; i < 3; i++)
      b.box(0xffcc66, x + 0.283 * (i - 1), 0.053, z + s * 2.52, 0.144, 0.012, 0.578, 0, -0.39)
  }
  b.finish(scene, undefined, false)
}
// A readable sequence for a close rival. Only one state is active at a time.
// The impact is checked at contact, so stepping back or guarding actually works.
export function boxStep(a, player, dt, guarding, yaw, clear, move, dodge = 0) {
  a.wait = Math.max(0, (a.wait || 0) - dt)
  const d = dist(a, player)
  const next = (mode, delay) => {
    a.mode = mode
    a.wait = delay
  }
  if (!a.mode) next('approach', 0)
  switch (a.mode) {
    case 'stagger':
      if (!a.wait) next('approach', 0.14)
      break
    case 'approach':
      if (d > 1.41 || !clear) move(a.angle, dt * 2.66)
      else if (!a.wait) {
        const action = ((a.turn || 0) + (a.order || 0)) % 6
        a.turn = (a.turn || 0) + 1
        if (!a.masked && action === 2) next('defend', 0.38)
        else if (!a.masked && action === 4) next('dodge', 0.29)
        else next('windup', (a.spar ? 0.58 : 0.476) + action * 0.015)
      }
      break
    case 'defend':
      if (!a.wait) next('windup', 0.34)
      break
    case 'dodge':
      if (a.wait) move(a.angle + (a.hand === 1 ? -1 : 1) * 1.57, dt * 2.85)
      else next('approach', 0.1)
      break
    case 'windup':
      if (!a.wait) {
        next('strike', 0.28)
        a.hand = ((a.hand || 0) + 1) % 3
        if (clear && Math.abs(dodge) > 0.32 && d < 2.58) {
          next('counter', 0.69)
          return 'evaded'
        }
        if (clear && d < 1.93) {
          if (guarding && Math.cos(a.angle + Math.PI - yaw) > 0.07) {
            next('counter', 0.642)
            return 'blocked'
          }
          return 'hurt'
        }
      }
      break
    case 'strike':
      if (!a.wait) next('step', 0.31)
      break
    case 'step':
      if (!a.wait) next('approach', 0.135)
      else move(a.angle + (a.hand === 1 ? -1 : 1) * 1.79, dt * 1.52)
      break
    case 'counter':
      if (!a.wait) next('approach', 0.1)
      break
    default:
      next('approach', 0.16)
  }
}
