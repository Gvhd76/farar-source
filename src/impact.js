import { vehicles } from './vehicles.js'
const { abs, sin, cos, min, max, hypot } = Math
const clip = (x, l = 1) => max(-l, min(l, x))
// Minimum separating axis for the player box and an axis-aligned obstacle.
// Normal points out of the obstacle. Closing velocity sets damage, not road speed.
export function contact(x, z, yaw, id, dx, dz, b) {
  const c = cos(yaw),
    s = sin(yaw),
    [w, d] = vehicles[id].size.map((v) => v * 0.5)
  let depth = Infinity,
    nx = 0,
    nz = 0
  const rx = x - b.x,
    rz = z - b.z
  for (const [a, h] of [
    [1, 0],
    [0, 1],
    [c, s],
    [s, -c],
  ]) {
    const proj = rx * a + rz * h
    const overlap =
      w * abs(a * c + h * s) +
      d * abs(a * s - h * c) +
      b.w * 0.5 * abs(a) +
      b.d * 0.5 * abs(h) -
      abs(proj)
    if (overlap < depth) {
      depth = overlap
      nx = a * Math.sign(proj || 1)
      nz = h * Math.sign(proj || 1)
    }
  }
  const other = b.auto
  const relative = (other?.speed || 0) * (sin(other?.yaw || 0) * nx - cos(other?.yaw || 0) * nz)
  const impact = max(0, relative - dx * nx - dz * nz)
  const approach = min(0, dx * nx + dz * nz)
  const rebound = other?.traffic ? 0.07 : 0.162
  const vx = (dx - (1 + rebound) * approach * nx) * 0.87,
    vz = (dz - (1 + rebound) * approach * nz) * 0.87
  const fwd = vx * s - vz * c,
    side = vx * c + vz * s
  const lateral = nx * c + nz * s,
    longitudinal = nz * c - nx * s
  // Use the midpoint of the overlap, including when a long wall spans the entire bumper.
  function midpoint(center, radius, half) {
    return clip((max(-half, center - radius) + min(half, center + radius)) / (2 * half))
  }
  const cross = midpoint(-(rx * c + rz * s), (b.w * abs(c) + b.d * abs(s)) / 2, w)
  const fore = midpoint(rx * s - rz * c, (b.w * abs(s) + b.d * abs(c)) / 2, d)
  const u =
    abs(lateral) > 0.65 ? -Math.sign(lateral) : abs(lateral) > 0.12 ? -Math.sign(lateral) * 0.84 : cross
  const v = abs(longitudinal) > 0.65 ? -Math.sign(longitudinal) : fore
  const mass = id === 4 ? 1.31 : id === 0 ? 0.85 : vehicles[id].bike ? 0.71 : 1
  const cost = impact > 5.4 ? min(56, Math.round((impact * 0.36 + impact * impact * 0.027) / mass)) : 0
  return {
    nx,
    nz,
    impact,
    cost,
    u,
    v,
    other,
    spin: clip((v * lateral - u * longitudinal) * impact * 0.057, 1.34),
    speed: Math.sign(fwd || 1) * hypot(fwd, side * 0.73),
    slip: -clip(Math.atan2(side * Math.sign(fwd || 1), abs(fwd)), 1.02),
  }
}
export function normalizeDents(raw) {
  if (!Array.isArray(raw)) return []
  return raw
    .filter((v) => Array.isArray(v) && v.length === 3 && v.every(Number.isFinite) && v[2] > 0)
    .slice(-5)
    .map(([x, z, d]) => [clip(x), clip(z), min(56, d)])
}
// Work on a private copy for the current car. Traffic and showroom stock are never edited.
export function deformable(chassis, plates, w, len) {
  let data = null,
    key = ''
  return (damage, history = []) => {
    const dents = damage ? (history.length ? history : [[0.52, -1, damage]]) : []
    const signature = JSON.stringify(dents)
    if (signature === key) return
    key = signature
    if (!data && !damage) return
    if (!data) {
      data = chassis.children
        .filter((m) => m.isMesh)
        .map((m) => {
          const pos = m.geometry.attributes.position
          return {
            pos,
            base: pos.array.slice(),
            geo: m.geometry,
            norm: m.geometry.attributes.normal.array.slice(),
          }
        })
      for (const m of plates.children) m.userData.base = m.position.z
    }
    function push(x, y, z) {
      let ox = 0,
        oy = 0,
        oz = 0
      for (const [u, v, cost] of dents) {
        // A broad linear bend keeps the lamps and plate with the underlying panels.
        const end = abs(v) > 0.9,
          ax = end ? (x * 2) / w : (z * 2) / len
        const reach = end
          ? max(0, 1 - abs(z - v * len * 0.5) * 0.81)
          : max(0, 1 - abs(x - u * w * 0.5) * 1.31)
        const span = end ? max(0, 1 - 0.56 * abs(ax - u)) : max(0, 1 - 1.6 * abs(ax - v))
        const k =
          span * reach * min(0.34, 0.067 + cost * 0.0105) * min(1, max(0, 1.35 - abs(y - 0.67) * 1.36))
        ox -= k * u * (end ? 0.12 : 1)
        oz -= k * v
        oy += k * (0.16 * sin(4 * ax) + 0.099 * cos(y * 12) + 0.14)
      }
      return [x + clip(ox, 0.34), y + clip(oy, 0.155), z + clip(oz, 0.49)]
    }
    for (const { pos, base, geo, norm } of data) {
      pos.array.set(base)
      if (damage) {
        for (let j = 0; j < base.length; j += 3)
          pos.setXYZ(j / 3, ...push(base[j], base[j + 1], base[j + 2]))
        geo.computeVertexNormals()
      } else {
        geo.attributes.normal.array.set(norm)
        geo.attributes.normal.needsUpdate = true
      }
      pos.needsUpdate = true
      geo.computeBoundingBox()
      geo.computeBoundingSphere()
    }
    for (const m of plates.children) {
      const z = m.userData.base,
        y = m.position.y
      const offset = push(0, y, z)
      m.position.z = offset[2]
      m.rotation.z = clip((push(0.22, y, z)[1] - push(-0.22, y, z)[1]) * 1.3, 0.24)
    }
  }
}
