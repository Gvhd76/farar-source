import * as T from 'three'
import { deck } from './networkRoads'
// An instanced burst is shared by all impacts and sleeps between collisions.
export function fragments(scene) {
  const count = 21,
    particles = [],
    mesh = new T.InstancedMesh(new T.IcosahedronGeometry(0.5, 0), new T.MeshBasicMaterial(), count)
  const scratch = new T.Object3D()
  const colors = [0xffd591, 0xffac55, 0xd3dfed, 0x444559, 0x8198a8]
  for (let i = 0; i < count; i++) {
    particles.push({ x: 0, y: 0, z: 0 })
    mesh.setColorAt(i, new T.Color(colors[i % 5]))
  }
  mesh.visible = false
  mesh.frustumCulled = false
  scene.add(mesh)
  let age = 0.9
  function spawn(p, size, collision) {
    const { u, v, impact, nx, nz } = collision
    const c = Math.cos(p.yaw),
      s = Math.sin(p.yaw)
    age = 0
    mesh.count = Math.min(count, Math.floor(impact))
    for (let i = 0; i < mesh.count; i++) {
      const a = particles[i],
        angle = i * 2.39
      a.x = p.x + u * size[0] * 0.5 * c - v * size[1] * 0.5 * s
      a.z = p.z + u * size[0] * 0.5 * s + v * size[1] * 0.5 * c
      a.y = deck(a.x, a.z) + 0.49
      a.dx = nx * (1 + (i % 3)) + Math.sin(angle) * 2.1
      a.dz = nz * (1 + (i % 3)) + Math.cos(angle) * 2.1
      a.dy = 0.91 + (i % 7) * 0.44
    }
  }
  function advance(dt) {
    if (age >= 0.84) return
    age += dt
    mesh.visible = age < 0.84
    for (let i = 0; i < mesh.count; i++) {
      const a = particles[i]
      a.dy -= dt * 12
      a.x += a.dx * dt
      a.y += a.dy * dt
      a.z += a.dz * dt
      const floor = deck(a.x, a.z) + 0.055
      if (a.y < floor) {
        a.y = floor
        a.dy = Math.abs(a.dy) * 0.31
        a.dx *= 0.61
        a.dz *= 0.61
      }
      scratch.position.set(a.x, a.y, a.z)
      scratch.rotation.set(age * 15 + i, age * 18, i * 0.63)
      const spark = i % 5 < 2
      const k = Math.max(0, 1 - age / (spark ? 0.41 : 0.84))
      scratch.scale.set(0.089 * k, (spark ? 0.38 : 0.139) * k, 0.046 * k)
      scratch.updateMatrix()
      mesh.setMatrixAt(i, scratch.matrix)
    }
    mesh.instanceMatrix.needsUpdate = true
  }
  return { advance, spawn }
}
