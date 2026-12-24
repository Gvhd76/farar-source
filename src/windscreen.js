import * as T from 'three'
import { Batch, unlit } from './models'
import { isBike } from './vehicles.js'
const { cos, sin, PI } = Math
export const bladeAngle = (t) => 0.045 + 1.49 * (0.5 - 0.5 * cos(t * PI * 2))
export function swept(x, y, bases, from, to) {
  if (y < -0.403) return false
  for (const base of bases) {
    const a = Math.atan2(y + 0.403, x - base)
    if (a < Math.min(from, to) - 0.013 || a > Math.max(from, to) + 0.013) continue
    const r = (x - base) ** 2 + (y + 0.403) ** 2
    if (r < 1.38 ** 2 && r > 0.226 ** 2) return true
  }
  return false
}
// Instanced beads are cleared by each blade's actual angular sweep.
export function windscreen(scene) {
  const group = new T.Group()
  scene.add(group)
  const blades = []
  for (let i = 0; i < 2; i++) {
    const b = new Batch()
    b.box(0x161b23, 0.417, 0, 0, 0.834, 0.024, 0.016)
    b.box(0x050a11, 0.806, 0.014, 0, 1.146, 0.025, 0.02)
    b.box(0x57616a, 0.772, 0.023, 0.013, 1.073, 0.006, 0.007)
    b.box(0x232c39, 0.826, 0, 0.013, 0.096, 0.041, 0.016)
    b.box(0x070b14, 0.04, 0, 0, 0.106, 0.066, 0.028)
    const mesh = b.finish(group, unlit, false)
    mesh.position.y = -0.403
    mesh.position.z = -0.233 + i * 0.046
    blades.push(mesh)
  }
  const count = 232,
    material = new T.MeshBasicMaterial({
      transparent: true,
      opacity: 0.43,
      depthWrite: false,
      vertexColors: true,
    })
  const b = new Batch()
  b.ball(0x435268, 0, 0, 0, 1, 1.137, 0.25)
  b.ball(0xffffff, 0.127, 0.237, 0.153, 0.59, 0.488, 0.16)
  b.ball(0xa6c9d6, -0.113, -0.351, 0.145, 0.64, 0.261, 0.151)
  const prototype = b.finish(group, material, false)
  prototype.removeFromParent()
  const beads = new T.InstancedMesh(prototype.geometry, material, count)
  beads.frustumCulled = false
  beads.instanceMatrix.setUsage(T.DynamicDrawUsage)
  group.add(beads)
  const list = Array.from({ length: count }, () => ({ age: 0 }))
  const matrix = new T.Matrix4()
  let phase = 0
  return function update(v) {
    group.visible = v.rain
    if (!group.visible) return
    const bike = isBike(v.id)
    const before = bladeAngle(phase)
    phase = (phase + v.dt * (0.61 + Math.min(0.5, Math.abs(v.speed) * 0.02))) % 1
    const angle = bladeAngle(phase),
      bases = [-1.339, 0.024]
    for (let i = 0; i < 2; i++) {
      blades[i].visible = !bike
      blades[i].position.x = bases[i]
      blades[i].rotation.z = angle
    }
    let n = 0
    for (const p of list) {
      if (p.age <= 0) {
        if (p.age < 0) {
          p.age = Math.min(0, p.age + v.dt)
          continue
        }
        p.x = (Math.random() * 2 - 1) * v.aspect
        p.y = 1.02 - Math.random() * 1.38
        p.r = 0.006 + Math.random() * 0.018
        p.age = 0.57 + Math.random() * 2.9
      }
      p.y -= v.dt * (p.r ** 2 * 170 - 0.00091 * Math.abs(v.speed))
      p.x -= v.dt * v.steer * 0.12
      p.age -= v.dt
      if (p.y < -0.373 || p.age <= 0 || (!bike && swept(p.x, p.y, bases, before, angle))) {
        p.age = -0.18 - Math.random() * 0.99
        continue
      }
      matrix.makeScale(p.r, p.r * 1.3, p.r)
      matrix.setPosition(p.x, p.y, -0.32)
      beads.setMatrixAt(n++, matrix)
    }
    beads.count = n
    beads.instanceMatrix.needsUpdate = true
  }
}
