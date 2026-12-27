// Local free roam only. Angles in radians, recovery in inverse seconds.
export function shotControl() {
  const s = { x: 0, y: 0, vx: 0, vy: 0, heat: 0, n: 0, w: 20 }
  const zero = () => {
    s.x = s.y = s.vx = s.vy = s.heat = s.n = 0
  }
  function advance(dt) {
    const f = Math.exp(-s.w * dt)
    const x = s.vx + s.w * s.x,
      y = s.vy + s.w * s.y
    s.x = (s.x + x * dt) * f
    s.y = (s.y + y * dt) * f
    s.vx = (s.vx - s.w * x * dt) * f
    s.vy = (s.vy - s.w * y * dt) * f
    s.heat *= Math.exp(-dt * 2.7)
  }
  function fire(gear, zoom, assist) {
    s.w = gear.recovery
    const power = (1 - 0.31 * zoom) * (assist ? 0.82 : 1) * (1 + s.heat * 0.71)
    const impulse = power * s.w * Math.E
    s.vy += gear.vertical * impulse
    s.vx += gear.horizontal * impulse * Math.sin(++s.n * 2.4)
    s.heat = Math.min(1, s.heat + (gear.automatic ? 0.355 : 0.18))
  }
  return { s, zero, advance, fire }
}
export function dispersion(g, ads, pace, jump, heat) {
  return (
    g.hip +
    (g.ads - g.hip) * ads +
    g.movement * (pace * (1 - 0.38 * ads) + (jump ? 1.5 : 0) + heat * (g.automatic ? 1.37 : 0.46))
  )
}
export function impactPower(gear, distance, zone) {
  const fade = Math.max(0, distance / gear.reach - gear.falloff) / (1 - gear.falloff)
  return Math.round(
    gear.power *
      (zone === 'head' ? 1.5 : zone === 'limb' ? 0.81 : 1) *
      (1 - (1 - gear.minPower) * Math.min(1, fade)),
  )
}
