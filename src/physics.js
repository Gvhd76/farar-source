import { contact } from './impact'
import { vehicles } from './vehicles.js'
// Axis-aligned street furniture and parked cars, with a rotated box for the player's vehicle.
const { abs, cos, sin } = Math
export const sizes = vehicles.map((v) => v.size)
export const footRadius = 0.318
export const LIMIT = 256

export function insideVehicle(x, z, car, id, r = footRadius) {
  const [width, len] = sizes[id],
    dx = x - car.x,
    dz = z - car.z
  const c = cos(car.yaw),
    s = sin(car.yaw)
  return abs(dx * c + dz * s) < width / 2 + r && abs(dx * s - dz * c) < len / 2 + r
}

function carBox(x, z, yaw, id) {
  const [width, len] = sizes[id],
    w = width / 2,
    d = len / 2
  const c = cos(yaw),
    s = sin(yaw),
    ac = abs(c),
    as = abs(s)
  const rx = w * ac + d * as,
    rz = d * ac + w * as
  function touches(cx, cz, halfX, halfZ) {
    const dx = cx - x,
      dz = cz - z
    return (
      abs(dx) < rx + halfX &&
      abs(dz) < rz + halfZ &&
      abs(dx * c + dz * s) < w + halfX * ac + halfZ * as &&
      abs(dx * s - dz * c) < d + halfX * as + halfZ * ac
    )
  }
  return { touches, outside: abs(x) + rx > LIMIT || abs(z) + rz > LIMIT }
}

export function collisions(solid, parked, traffic, patrol = []) {
  // Expand the lookup by the largest vehicle radius at build time.
  const cells = new Map()
  const key = (x, z) => Math.floor(x / 12) * 100 + Math.floor(z / 12)
  for (const b of solid) {
    for (let i = Math.floor((b.l - 3) / 12); i <= Math.floor((b.r + 3) / 12); i++)
      for (let j = Math.floor((b.t - 3) / 12); j <= Math.floor((b.b + 3) / 12); j++) {
        const k = i * 100 + j
        if (!cells.has(k)) cells.set(k, [])
        cells.get(k).push(b)
      }
  }
  const empty = []
  const nearby = (x, z) => cells.get(key(x, z)) || empty
  function blocked(x, z, r) {
    return (
      abs(x) + r > LIMIT ||
      abs(z) + r > LIMIT ||
      nearby(x, z).some((b) => x > b.l - r && x < b.r + r && z > b.t - r && z < b.b + r)
    )
  }
  function moving(touches) {
    const overlap = (a) => {
      const { w, len } = a.m.userData.size
      if (Number.isFinite(a.yaw)) {
        const s = abs(sin(a.yaw)),
          c = abs(cos(a.yaw))
        return touches(a.x, a.z, (c * w + s * len) * 0.5, (c * len + s * w) * 0.5)
      }
      return touches(a.x, a.z, (a.vertical ? w : len) / 2, (a.vertical ? len : w) / 2)
    }
    return traffic.some(overlap) || patrol.some(overlap)
  }
  function walkBlocked(x, z, car, id) {
    return (
      blocked(x, z, footRadius) ||
      insideVehicle(x, z, car, id) ||
      parked.some((a) => insideVehicle(x, z, a, a.id)) ||
      moving((cx, cz, w, d) => abs(cx - x) < w + footRadius && abs(cz - z) < d + footRadius)
    )
  }
  function vehicleBlocked(x, z, yaw, id, ignoreTraffic = false) {
    const { outside, touches } = carBox(x, z, yaw, id)
    return (
      outside ||
      nearby(x, z).some((b) => touches(b.x, b.z, b.w / 2, b.d / 2)) ||
      parked.some((a) => touches(a.x, a.z, sizes[a.id][0] / 2, sizes[a.id][1] / 2)) ||
      (!ignoreTraffic && moving(touches))
    )
  }
  function exitSpot(car, id) {
    const [w, d] = sizes[id],
      side = w / 2 + 0.83,
      end = d / 2 + 0.74
    const c = cos(car.yaw),
      s = sin(car.yaw)
    for (const [across, along] of [
      [side, 0],
      [-side, 0],
      [side, 0.9],
      [-side, 0.9],
      [side, -0.9],
      [-side, -0.9],
      [0, end],
      [0, -end],
    ]) {
      const x = car.x + c * across - s * along,
        z = car.z + s * across + c * along
      if (!walkBlocked(x, z, car, id)) return { x, z }
    }
    return null
  }
  function impactAt(x, z, yaw, id, vx, vz) {
    const box = carBox(x, z, yaw, id)
    let target = nearby(x, z).find((b) => box.touches(b.x, b.z, b.w / 2, b.d / 2))
    if (!target)
      for (const auto of [...parked, ...traffic, ...patrol]) {
        const [w, d] = sizes[auto.id ?? 3],
          a = auto.yaw ?? (auto.vertical ? 0 : Math.PI / 2)
        const c = abs(cos(a)),
          s = abs(sin(a))
        const width = auto.m ? w * c + d * s : w,
          depth = auto.m ? d * c + w * s : d
        if (box.touches(auto.x, auto.z, width / 2, depth / 2)) {
          target = { x: auto.x, z: auto.z, w: width, d: depth, auto }
          break
        }
      }
    if (!target) {
      const c = abs(cos(yaw)),
        s = abs(sin(yaw)),
        [w, d] = sizes[id]
      target =
        abs(x) + (w * c + d * s) / 2 > LIMIT
          ? { x: (LIMIT + 2) * Math.sign(x), z, w: 4, d: 2 * LIMIT }
          : { x, z: (LIMIT + 2) * Math.sign(z), w: 2 * LIMIT, d: 4 }
    }
    return contact(x, z, yaw, id, vx, vz, target)
  }
  return { blocked, walkBlocked, vehicleBlocked, exitSpot, nearby, impactAt }
}

// Clip the sight segment to the rotated footprint of a parked car.
export function carCover(a, b, car, id) {
  if (!car || vehicles[id]?.bike || !sizes[id]) return false
  const [width, length] = sizes[id],
    c = cos(car.yaw || 0),
    s = sin(car.yaw || 0)
  const dx = b.x - a.x,
    dz = b.z - a.z
  const rx = a.x - car.x,
    rz = a.z - car.z
  if (abs(rx) > abs(dx) + 3 || abs(rz) > abs(dz) + 3) return false
  let enter = 0.025,
    exit = 0.985
  for (const [p, v, limit] of [
    [rx * c + rz * s, dx * c + dz * s, width * 0.45],
    [rz * c - rx * s, dz * c - dx * s, length * 0.375],
  ]) {
    if (abs(v) < 0.00001) {
      if (abs(p) > limit) return false
      continue
    }
    const left = (-limit - p) / v,
      right = (limit - p) / v
    enter = Math.max(enter, Math.min(left, right))
    exit = Math.min(exit, Math.max(left, right))
    if (enter > exit) return false
  }
  return true
}
