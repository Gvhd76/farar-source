import { dist } from './shared'
import { axes, squares, isSquare, links } from './networkRoads'
const nodes = [],
  edges = [],
  ids = new Map()
function node(x, z) {
  const k = x.toFixed(3) + ',' + z.toFixed(3)
  if (!ids.has(k)) {
    ids.set(k, nodes.length)
    nodes.push({ x, z, id: nodes.length })
  }
  return nodes[ids.get(k)]
}
function join(a, b) {
  const length = dist(a, b)
  if (length < 0.01) return
  edges.push({ a, b, length })
}
for (const { x, z } of squares) {
  let last
  for (let i = 0; i <= 16; i++) {
    const a = (i * Math.PI) / 8
    const snap = (v) => (Math.abs(v) < 0.001 ? 0 : v)
    const pt = node(x + snap(8.55 * Math.cos(a)), z + snap(8.55 * Math.sin(a)))
    if (last) join(last, pt)
    last = pt
  }
}
for (const x of axes)
  for (const z of axes)
    for (const [dx, dz] of [
      [1, 0],
      [0, 1],
    ]) {
      if (x + 80 * dx > 240 || z + 80 * dz > 240) continue
      const X = x + 80 * dx,
        Z = z + 80 * dz
      const r = isSquare(x, z) ? 8.55 : 0,
        R = isSquare(X, Z) ? 8.55 : 0
      join(node(x + dx * r, z + dz * r), node(X - dx * R, Z - dz * R))
    }
for (const { points } of links)
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1],
      b = points[i]
    join(node(a.x, a.z), node(b.x, b.z))
  }
// A fixed graph allows shortest paths to be shared by all agents without
// a full search on every frame. Points on the same road use their direct segment.
const n = nodes.length
const cost = nodes.map((a) => Float32Array.from(nodes, (b) => (a === b ? 0 : Infinity)))
const hop = nodes.map(() => new Int16Array(n))
for (const { a, b, length } of edges) {
  cost[a.id][b.id] = cost[b.id][a.id] = length
  hop[a.id][b.id] = b.id
  hop[b.id][a.id] = a.id
}
for (let k = 0; k < n; k++)
  for (let i = 0; i < n; i++) {
    const d = cost[i][k]
    if (!isFinite(d)) continue
    for (let j = 0; j < n; j++)
      if (d + cost[k][j] < cost[i][j] - 0.0001) {
        cost[i][j] = d + cost[k][j]
        hop[i][j] = hop[i][k]
      }
  }
export function snapRoad(p) {
  let best = Infinity,
    point
  for (const e of edges) {
    const { a, b, length } = e,
      dx = b.x - a.x,
      dz = b.z - a.z
    const f = Math.min(1, Math.max(0, ((p.x - a.x) * dx + (p.z - a.z) * dz) / (length * length)))
    const x = a.x + dx * f,
      z = a.z + dz * f,
      d = (p.x - x) ** 2 + (p.z - z) ** 2
    if (d < best) {
      point = { x, z, e }
      best = d
    }
  }
  return point
}
export function routePoints(p, target, patrol = false) {
  if (!target) return []
  const a = snapRoad(p),
    b = snapRoad(target)
  const start = { x: a.x, z: a.z },
    end = { x: b.x, z: b.z }
  if (a.e === b.e && !patrol) return [target]
  const via = [start]
  if (a.e !== b.e) {
    let best = Infinity,
      m,
      l
    for (const u of [a.e.a, a.e.b])
      for (const v of [b.e.a, b.e.b]) {
        const score = dist(a, u) + cost[u.id][v.id] + dist(v, b)
        if (score < best) {
          m = u.id
          l = v.id
          best = score
        }
      }
    for (let i = 0; i < n; i++) {
      const { x, z } = nodes[m]
      via.push({ x, z })
      if (m === l) break
      m = hop[m][l]
    }
  }
  via.push(end)
  if (!patrol) via.push(target)
  const result = via.filter((q, i) => dist(q, via[i - 1] ?? p) > 0.01)
  if (!patrol && result.slice(0, -1).every((q) => dist(q, p) < 4) && dist(end, target) < 1)
    return [target]
  if (!patrol) result[result.length ? result.length - 1 : 0] = target
  return result
}
export function nextTurn(player, target) {
  return routePoints(player, target).find((point) => dist(player, point) > 10) ?? target
}
