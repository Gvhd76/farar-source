import { deck } from './networkRoads'
import * as T from 'three'
import { clamp } from './shared'

const { abs, sign, sin, cos, min, exp } = Math
export { steering, handling } from './dynamics.js'
export function transmission(v, speed) {
  const ratio = clamp(speed / v.top, 0, 1)
  if (speed < -0.1) return { gear: 'R', rpm: min(1, abs(speed) / 8) }
  if (speed < 0.1) return { gear: 'N', rpm: 0.09 }
  const shifts = v.bike ? [0, 0.22, 0.415, 0.59, 0.78, 1] : [0, 0.256, 0.469, 0.682, 0.862, 1]
  let i = 0
  while (i < shifts.length - 2 && ratio > shifts[i + 1]) i++
  const start = i === 0 ? 0.11 : 0.48 + 0.036 * i
  return { gear: i + 1, rpm: start + ((1 - start) * (ratio - shifts[i])) / (shifts[i + 1] - shifts[i]) }
}
export function raining(weather, hour) {
  return weather === 2 || (weather === 0 && ((hour > 19 && hour < 21) || (hour > 7 && hour < 8)))
}
// Recycle a pair of ribbons and a small set of dust puffs instead of extending a track mesh.
export function tracks(scene) {
  const n = 118,
    matrix = new T.Matrix4(),
    q = new T.Quaternion(),
    scale = new T.Vector3(),
    v = new T.Vector3()
  const rubber = new T.InstancedMesh(
    new T.PlaneGeometry(),
    new T.MeshBasicMaterial({ color: 0x151b26, transparent: true, opacity: 0.65, depthWrite: false }),
    n,
  )
  const dust = new T.InstancedMesh(
    new T.IcosahedronGeometry(1, 0),
    new T.MeshBasicMaterial({ color: 0xdddddc, transparent: true, opacity: 0.28, depthWrite: false }),
    16,
  )
  scene.add(rubber, dust)
  rubber.frustumCulled = dust.frustumCulled = false
  rubber.count = dust.count = 0
  let mark = 0,
    previous = null,
    smoke = 0
  const puffs = []
  function update(dt, p, speed, spec, sliding) {
    smoke -= dt
    if (!sliding) previous = null
    else {
      const f = sin(p.yaw),
        c = cos(p.yaw)
      const [w, len] = spec.size
      const pair = [-1, 1].map(
        (s) =>
          new T.Vector3(
            p.x - f * len * 0.29 + c * s * w * 0.43,
            0.047 + deck(p.x, p.z),
            p.z + c * len * 0.29 + f * s * w * 0.43,
          ),
      )
      if (previous) {
        for (let i = 0; i < 2; i++) {
          const a = previous[i],
            b = pair[i],
            length = a.distanceTo(b)
          if (length < 0.015 || length > 3.5) continue
          v.copy(a).lerp(b, 0.5)
          q.setFromEuler(new T.Euler(-Math.PI / 2, Math.atan2(a.x - b.x, a.z - b.z), 0, 'YXZ'))
          scale.set(0.166, length + 0.039, 1)
          rubber.setMatrixAt(mark, matrix.compose(v, q, scale))
          rubber.count = min(n, rubber.count + 1)
          mark = (mark + 1) % n
        }
        rubber.instanceMatrix.needsUpdate = true
      }
      if (smoke <= 0) {
        for (const pos of pair) puffs.push({ pos: pos.clone(), life: 0 })
        smoke = 0.065
      }
      previous = pair
    }
    for (let j = puffs.length - 1; j >= 0; j--) {
      const puff = puffs[j]
      puff.life += dt
      if (puff.life > 0.48) puffs.splice(j, 1)
    }
    if (!puffs.length && !dust.count) return
    dust.count = min(16, puffs.length)
    puffs.slice(0, 16).forEach(({ pos, life }, i) => {
      const r = (0.14 + life * 1.18) * min(1, (0.48 - life) * 6)
      v.copy(pos)
      v.y += life * 1.24 + 0.085
      dust.setMatrixAt(i, matrix.compose(v, q, scale.setScalar(r)))
    })
    if (dust.count) dust.instanceMatrix.needsUpdate = true
  }
  return update
}

// Two damped springs: body pitch on braking and lateral lean in a corner. An off-centre
// impact excites each axis separately. Integrating small substeps keeps slow devices stable.
export function suspension() {
  let pitch = 0,
    roll = 0,
    vPitch = 0,
    vRoll = 0,
    time = 0
  return {
    reset() {
      pitch = roll = vPitch = vRoll = time = 0
    },
    strike(hit) {
      if (hit.impact < 2.6) return
      const k = min(1, hit.impact / 23)
      vPitch = clamp(vPitch + hit.v * k * 1.52, -1.62, 1.62)
      vRoll = clamp(vRoll + hit.u * k * 1.61, -1.66, 1.66)
      if (hit.cost > 0) time = 5.6
    },
    step(dt, accel, lateral, pickup) {
      const x = clamp(accel * 0.00155, -0.03, 0.024),
        z = clamp(lateral * 0.0018, -0.052, 0.052)
      const freq = pickup ? 11.2 : 14.1
      const count = Math.max(1, Math.ceil(dt * 120)),
        h = dt / count
      for (let j = 0; j < count; j++) {
        vPitch += h * (freq * freq * (x - pitch) - 1.12 * freq * vPitch)
        vRoll += h * (freq * freq * (z - roll) - 1.04 * freq * vRoll)
        pitch += vPitch * h
        roll += vRoll * h
      }
      time = Math.max(0, time - dt)
    },
    get pitch() {
      return clamp(pitch, -0.075, 0.075)
    },
    get roll() {
      return clamp(roll, -0.092, 0.092)
    },
    get hazard() {
      return time > 0 && (5.6 - time) % 0.7 < 0.34
    },
  }
}
