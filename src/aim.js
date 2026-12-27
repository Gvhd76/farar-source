import { deck } from './networkRoads'
import * as T from 'three'
import { dist } from './shared'
const probe = new T.Raycaster(),
  worldBox = new T.Box3(),
  impact = new T.Vector3(),
  objects = [],
  intersections = []
// Exact ray/box intersections on the city grid, including narrow lamp posts.
export function coverDistance(nearby, ray, limit, result) {
  const { origin: o, direction: d } = ray
  let nearest = d.y < 0 ? Math.min(limit, -o.y / d.y) : limit
  if (result) result.surface = nearest < limit ? 'road' : null
  let previous
  for (let k = 0; k < nearest; k += 1.25) {
    const px = o.x + k * d.x,
      pz = o.z + k * d.z
    if (deck(px, pz) > o.y + k * d.y) {
      if (result) result.surface = 'road'
      nearest = k
      break
    }
    const group = nearby(px, pz)
    if (group === previous) continue
    previous = group
    for (const r of group) {
      worldBox.min.set(r.l, 0, r.t)
      worldBox.max.set(r.r, r.h, r.b)
      if (worldBox.containsPoint(o)) {
        if (result) result.surface = 'wall'
        return 0
      }
      if (ray.intersectBox(worldBox, impact) && o.distanceToSquared(impact) < nearest * nearest) {
        nearest = o.distanceTo(impact)
        if (result) result.surface = r.w < 0.65 && r.d < 0.65 ? 'metal' : 'wall'
      }
    }
  }
  return nearest
}
// Resolve only visible triangles under the reticle. Never redirect a shot to a nearby actor.
export function trace(ray, limit, nearby, targets, vehicles = []) {
  const result = { surface: null, zone: null }
  const max = coverDistance(nearby, ray, limit, result)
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
    intersections.length = 0
    const hit = probe.intersectObjects(objects, false, intersections)[0]
    objects.length = 0
    if (hit && hit.distance < probe.far) {
      probe.far = hit.distance
      actor = obstacle ? null : a
      const rel = (hit.point.y - mesh.position.y) / Math.max(0.01, Math.abs(mesh.scale.y))
      result.surface = obstacle ? (rel > 0.96 && rel < 1.38 ? 'glass' : 'metal') : 'body'
      const joints = mesh.userData.joints
      result.zone = rel > 1.55 ? 'head' : rel < 0.88 ? 'limb' : 'body'
      if (joints?.neck) {
        result.zone = 'body'
        for (let part = hit.object; part && part !== mesh; part = part.parent) {
          if (part === joints.neck) result.zone = 'head'
          if (joints.arms.includes(part) || joints.legs.includes(part)) result.zone = 'limb'
        }
      }
    }
  }
  for (const a of vehicles) intersect(a, 3, true)
  for (const a of targets) intersect(a, 1.58, false)
  intersections.length = 0
  result.actor = actor
  result.distance = probe.far
  if (result.surface === 'road') {
    ray.at(probe.far, impact)
    if (Math.abs(impact.x - 40) < 26 && Math.abs(impact.z + 40) < 26) result.surface = 'soil'
  }
  return result
}
export function shotRay(camera, player, dx = 0, dy = 0, ray = new T.Ray()) {
  camera.updateMatrixWorld()
  ray.origin.copy(camera.position)
  ray.direction.set(dx, dy, -1).normalize().applyQuaternion(camera.quaternion)
  // Skip the length of the camera boom so nothing behind the avatar can be hit.
  impact.set(player.x, player.y ?? 1.48, player.z)
  const offset = impact.sub(ray.origin).dot(ray.direction)
  ray.recast(Math.max(0, offset))
  return ray
}
