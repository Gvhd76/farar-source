import { deck } from './networkRoads'
import * as T from 'three'
import { dist } from './shared'
const probe = new T.Raycaster(),
  worldBox = new T.Box3(),
  impact = new T.Vector3(),
  objects = []
// Exact ray/box intersections on the city grid, including narrow lamp posts.
export function coverDistance(nearby, ray, limit) {
  const { origin: o, direction: d } = ray
  let nearest = d.y < 0 ? Math.min(limit, -o.y / d.y) : limit
  let previous
  for (let k = 0; k < nearest; k += 1.25) {
    const px = o.x + k * d.x,
      pz = o.z + k * d.z
    if (deck(px, pz) > o.y + k * d.y) {
      nearest = k
      break
    }
    const group = nearby(px, pz)
    if (group === previous) continue
    previous = group
    for (const r of group) {
      worldBox.min.set(r.l, 0, r.t)
      worldBox.max.set(r.r, r.h, r.b)
      if (worldBox.containsPoint(o)) return 0
      if (ray.intersectBox(worldBox, impact)) nearest = Math.min(nearest, o.distanceTo(impact))
    }
  }
  return nearest
}
// Resolve only visible triangles under the reticle. Never redirect a shot to a nearby actor.
export function trace(ray, limit, nearby, targets, vehicles = []) {
  const max = coverDistance(nearby, ray, limit)
  probe.ray.copy(ray)
  probe.near = 0
  probe.far = max
  let actor = null
  function intersect(a, radius, obstacle) {
    if (a.dead || dist(a, ray.origin) > probe.far + radius) return
    const mesh = a.m || a.model
    if (!mesh || !mesh.visible) return
    impact.set(a.x, mesh.position.y + (obstacle ? 0.8 : a.role ? 1 : 0), a.z)
    if (ray.distanceSqToPoint(impact) > radius * radius) return
    mesh.updateWorldMatrix(true, true)
    objects.length = 0
    mesh.traverseVisible((node) => {
      if (node.isMesh && !node.userData.shared) objects.push(node)
    })
    const hit = probe.intersectObjects(objects, false)[0]
    objects.length = 0
    if (hit && hit.distance < probe.far) {
      probe.far = hit.distance
      actor = obstacle ? null : a
    }
  }
  for (const a of vehicles) intersect(a, 3, true)
  for (const a of targets) intersect(a, 1.58, false)
  return { actor, distance: probe.far }
}
export function shotRay(camera, player, dx = 0, dy = 0) {
  const ray = new T.Ray()
  camera.updateMatrixWorld()
  ray.origin.copy(camera.position)
  ray.direction.set(dx, dy, -1).normalize().applyQuaternion(camera.quaternion)
  // Skip the length of the camera boom so nothing behind the avatar can be hit.
  impact.set(player.x, player.y ?? 1.48, player.z)
  const offset = impact.sub(ray.origin).dot(ray.direction)
  ray.recast(Math.max(0, offset))
  return ray
}
