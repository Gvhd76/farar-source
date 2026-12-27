// Free roam and local sparring only. No timing is shared with the network arena.
export const blows = [
  {
    name: 'مشت چپ',
    duration: 0.315,
    contact: 0.124,
    damage: 19,
    reach: 1.86,
    push: 0.087,
    cost: 7,
    side: -1,
  },
  {
    name: 'مشت راست',
    duration: 0.354,
    contact: 0.144,
    damage: 24,
    reach: 1.94,
    push: 0.113,
    cost: 10,
    side: 1,
  },
  {
    name: 'هوک چپ',
    duration: 0.55,
    contact: 0.202,
    damage: 43,
    reach: 2.08,
    push: 0.43,
    cost: 16,
    side: -1,
    hook: true,
  },
  {
    name: 'هوک راست',
    duration: 0.53,
    contact: 0.208,
    damage: 41,
    reach: 2.01,
    push: 0.38,
    cost: 16,
    side: 1,
    hook: true,
  },
  {
    name: 'آپِرکات',
    duration: 0.49,
    contact: 0.212,
    damage: 35,
    reach: 1.6,
    push: 0.26,
    cost: 14,
    side: -1,
  },
  {
    name: 'مشت سنگین',
    duration: 0.71,
    contact: 0.335,
    damage: 53,
    reach: 2.02,
    push: 0.47,
    cost: 26,
    side: 1,
  },
]
export function nextBlow(input, previous, chain, held) {
  if (input.guard) return 4
  if (input.y < -0.65) return 5
  if (Math.abs(input.x) > 0.66) return input.x > 0 ? 3 : 2
  if (!chain) return 0
  if (previous === 2 && held > 0.8) return 5
  return previous < 2 ? previous + 1 : 0
}
export function reachAt(index, remaining) {
  if (!remaining || remaining >= 1) return 0
  const move = blows[index],
    contact = move.contact / move.duration,
    u = 1 - remaining
  if (u < contact * 0.32) return -0.14 * Math.sin((Math.PI * u) / (contact * 0.32))
  const x = Math.max(0, Math.min(1, u < contact ? (u / contact - 0.32) / 0.68 : (1 - u) / (1 - contact)))
  return x * x * (3 - 2 * x)
}
export function footwork() {
  const s = { energy: 100, rest: 0, slip: 0, side: 0, delay: 0, armed: true, held: 0, breath: 0 }
  function pay(cost) {
    const slow = 1 + 0.39 * Math.max(0, 1 - s.energy / 26)
    s.energy = Math.max(0, s.energy - cost)
    s.rest = 0.72
    return slow
  }
  function step(dt, input, allowed) {
    s.held = input.melee ? s.held + dt : 0
    s.rest = Math.max(0, s.rest - dt)
    s.breath = Math.max(0, s.breath - dt)
    if (!s.rest) s.energy = Math.min(100, s.energy + dt * (input.guard ? 12 : 21))
    s.slip = Math.max(0, s.slip - dt)
    s.delay = Math.max(0, s.delay - dt)
    if (!input.guard || Math.abs(input.x) < 0.3) s.armed = true
    if (allowed && s.armed && !s.delay && input.guard && !input.melee && Math.abs(input.x) > 0.69) {
      s.armed = false
      s.side = Math.sign(input.x)
      s.slip = 0.285
      s.delay = 0.64 * pay(15)
    }
    if (!allowed) s.slip = 0
    return s.slip ? s.side * Math.sin((Math.PI * s.slip) / 0.285) : 0
  }
  return { s, pay, step }
}
