// Pure shared driving calculations used by the city and the race server.
const { abs, min, sign, exp } = Math
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v))
function approach(a, b, s) {
  return a + clamp(b - a, -s, s)
}
// Smooth digital inputs in seconds, so quick taps remain precise at highway speeds.
export function steering(previous, input, speed, bike, dt, response = 1) {
  const high = min(1, abs(speed) / 32)
  const rate =
    input === 0 ? 21 : previous * input < 0 ? 19 : (bike ? 15 : 14.8) - (bike ? 6.4 : 8.6) * high
  const value = input + (previous - input) * exp(-dt * rate * response)
  return abs(value - input) < 0.009 ? input : value
}
// Slip is the difference between where the chassis points and where its mass is moving.
export function handling(v, speed, slip, keys, top, dt, wet = false) {
  const bike = v.bike,
    hand = keys.brake,
    reversing = keys.y * speed < 0
  const gripLoss = !bike && hand ? clamp((speed - 7) / 6, 0, 1) : 0
  const ratio = min(1, abs(speed) / top)
  const force = v.acc * (keys.y < 0 ? 0.69 : 1.074 - 0.365 * ratio ** 2)
  const stop = hand
    ? v.brake * (1 - 0.66 * gripLoss)
    : reversing
      ? v.brake * 1.52
      : keys.y
        ? force
        : 2.35 + ratio * 2.35
  const target = hand || reversing ? 0 : keys.y > 0 ? top : keys.y < 0 ? -8 : 0
  const traction = wet ? (hand || reversing ? 0.769 : keys.y ? 0.929 : 1) : 1
  speed = approach(speed, target, dt * stop * traction)
  const rate = v.turn - abs(speed) * (bike ? (v.top > 40 ? 0.031 : 0.043) : 0.027)
  const turn = keys.x * sign(speed) * min(1, abs(speed) / (bike ? 3.2 : 5.4)) * (rate + gripLoss * 1.35)
  if (bike) slip = approach(slip, turn * (wet ? 0.061 : 0.047), dt * 1.32)
  else {
    const grip = (gripLoss ? 12 - 10.95 * gripLoss : abs(slip) > 0.155 ? 3.9 : 14.5) * (wet ? 0.74 : 1)
    const decay = exp(-grip * dt)
    slip = clamp(slip * decay + (turn * (1 - decay)) / grip, -1.16, 1.16)
    if (abs(speed) < 6) slip = approach(slip, 0, dt * 3)
    speed *= exp(-dt * abs(slip) * 0.139)
  }
  return { speed, slip, turn, sliding: !bike && speed > 7 && (gripLoss > 0.12 || abs(slip) > 0.235) }
}
