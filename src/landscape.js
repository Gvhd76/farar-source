import { Batch, unlit } from './models'
import { deck, links, squares } from './networkRoads'
const { sin, cos, PI, atan2, hypot } = Math
const teal = 0x147e78,
  ivory = 0xfff0cc,
  steel = 0x263e52,
  gold = 0xfaae36
// A quad between two road cross-sections, with a consistent upward normal.
function ribbon(b, col, a, c, left, right, y) {
  const v = (p, d) => [p.x + p.nx * d, p.y + y, p.z + p.nz * d]
  b.face(col, v(a, left), v(a, right), v(c, right), v(c, left))
}
function segment(b, col, a, c, width, height) {
  const dx = c.x - a.x,
    dz = c.z - a.z,
    dy = c.y - a.y
  b.box(
    col,
    (a.x + c.x) / 2,
    (a.y + c.y) / 2,
    (a.z + c.z) / 2,
    hypot(dx, dy, dz) + 0.036,
    height,
    width,
    0,
    -atan2(dz, dx),
    atan2(dy, hypot(dx, dz)),
  )
}
function clear(b, x, z, rect) {
  for (let i = 0; i < 24; i++) {
    const a = (i * PI) / 12,
      q = a + PI / 12
    const at = (a, r) => ({ x: x + r * cos(a), z: z + r * sin(a), y: 0.2 })
    const v = at(a, 5),
      w = at(q, 5)
    segment(b, i % 2 ? teal : ivory, v, w, 0.38, 0.43)
    if (i % 2 === 0)
      segment(b, ivory, { ...at(a, 8.75), y: 0.028 }, { ...at(q, 8.75), y: 0.028 }, 0.14, 0.014)
    if (i % 3 === 0) {
      const d = at(a, 4)
      b.ball(i % 2 ? 0x44784b : 0x82aa39, d.x, 0.54, d.z, 1.58, 0.98, 1.55)
      for (let j = 0; j < 3; j++)
        b.ball(
          [0xffbc41, 0xe55043, ivory][j],
          d.x + 0.36 * cos(a + j * 2),
          1,
          d.z + 0.36 * sin(a + j * 2),
          0.34,
          0.32,
          0.34,
        )
    }
  }
  for (let i = -5; i <= 5; i++) rect(x, z + i, 2 * Math.sqrt(5.17 ** 2 - i * i), 1.01, 1.01)
  b.part('round', 0x72a046, x, 0.16, z, 10.38, 0.33, 10.38)
  b.part('round', ivory, x, 0.58, z, 6.83, 0.5, 6.83)
  b.part('round', 0x27acc3, x, 0.83, z, 6.4, 0.09, 6.4)
}
function monument(b, l, { x, z }, rect) {
  clear(b, x, z, rect)
  rect(x, z, 3.8, 3.8, 9)
  if (x === 0) {
    // Twin stone arches framing suspended turquoise tilework.
    for (const s of [-1, 1])
      for (const side of [-1, 1]) {
        const arch = [
          [2.24, 1],
          [1.6, 3],
          [1.32, 5.77],
          [1.08, 7.36],
          [0, 9.33],
        ]
        for (let j = 1; j < arch.length; j++) {
          const pos = ([u, y]) => ({ x: x + s * u, y, z: z + side * (1.15 - (y - 1) * 0.063) })
          const from = pos(arch[j - 1]),
            to = pos(arch[j])
          segment(b, ivory, from, to, 0.77, 0.71)
          segment(
            b,
            teal,
            { ...from, z: from.z + side * 0.4 },
            { ...to, z: to.z + side * 0.4 },
            0.063,
            0.31,
          )
        }
      }
    b.box(0x075876, x, 5.98, z, 1.87, 1.87, 1.21, 0, 0, 0.785)
    for (const s of [-1, 1]) {
      b.box(gold, x, 5.98, z + s * 0.618, 1.5, 1.5, 0.07, 0, 0, 0.785)
      l.box(0x1ddcd2, x, 5.98, z + s * 0.67, 1.28, 1.28, 0.07, 0, 0, 0.785)
      b.box(0x11608a, x, 5.98, z + s * 0.72, 0.76, 0.76, 0.08)
    }
    b.part('taper', gold, x, 9.79, z, 0.48, 0.96, 0.48)
    l.ball(0xffeb9a, x, 10.43, z, 0.66, 0.68, 0.66)
  } else {
    b.part('taper', teal, x, 1.94, z, 3, 2.4, 3)
    b.ball(0xc9213e, x, 5.08, z, 4.87, 4.7, 4.87)
    b.part('taper', 0xee6634, x, 7.42, z, 1.25, 1.1, 1.25, 0, 0, PI)
    for (const s of [-1, 1]) b.ball(0x6daa36, x + 1.01 * s, 7.2, z, 2.31, 0.57, 0.92, 0, 0, s * 0.42)
  }
}
function bridge(b, l, rect) {
  // River and stone quays. No ground-level path crosses the raised deck.
  b.box(0x188caa, 40, 0.035, -108, 17, 0.084, 89)
  for (let i = 0; i < 101; i++)
    b.box(
      i % 2 ? 0x36b9c9 : 0x5bc7c9,
      32 + ((i * 3.94) % 15.6),
      0.083,
      -64 - i * 0.86,
      0.128,
      0.01,
      0.5 + (i % 6) * 0.44,
    )
  for (const s of [-1, 1]) {
    for (const [z, len] of [
      [-120, 64],
      [-67.5, 9],
    ]) {
      const x = 40 + s * 8.6
      b.box(ivory, x, 0.39, z, 0.62, 0.81, len)
      b.box(teal, x, 0.82, z, 0.7, 0.14, len)
      rect(x, z, 0.63, len, 1)
    }
    for (const z of [-152, -63]) {
      b.box(ivory, 40, 0.37, z, 17.92, 0.76, 0.71)
      rect(40, z, 17.9, 0.75, 1)
    }
    // Taller towers and fan cables either side of the water.
    const z = -80 + 6.84 * s
    for (const x of [30, 50]) {
      b.box(0xe4ddca, x, 7.55, z, 0.95, 14.4, 0.89)
      b.box(0x03839c, x, 8.19, z, 1.04, 12.42, 0.51)
      b.box(gold, x, 14.3, z, 1.13, 0.37, 1.13)
      l.box(0xffdf8d, x, 14.88, z, 0.63, 0.61, 0.63)
      for (const sign of [-1, 1])
        for (let i = 0; i < 4; i++) {
          const u = x + sign * (3 + 2 * i)
          segment(
            b,
            ivory,
            { x, y: 11.19 + i * 0.79, z },
            { x: u, y: deck(u, z) + 0.91, z },
            0.091,
            0.084,
          )
        }
    }
    for (let i = 0; i < 26; i++) {
      const x = 14 + i * 2
      const a = { x, z, y: deck(x, z) },
        c = { x: x + 2, z, y: deck(x + 2, z) }
      segment(b, i % 2 ? ivory : teal, { ...a, y: a.y + 0.35 }, { ...c, y: c.y + 0.35 }, 0.59, 0.77)
      segment(b, steel, { ...a, y: a.y + 1.15 }, { ...c, y: c.y + 1.15 }, 0.13, 0.13)
      b.box(steel, x, a.y + 0.88, z, 0.12, 0.54, 0.12)
      rect(x + 1, z, 2.02, 0.68, Math.max(a.y, c.y) + 1.2)
    }
  }
  for (let x = 14; x < 66; x++) {
    const cross = (x) => ({ x, z: -80, nx: 0, nz: 1, y: deck(x, -80) })
    const a = cross(x),
      c = cross(x + 1)
    ribbon(b, 0x535967, a, c, -6.79, 6.79, 0.018)
    for (const s of [-1, 1]) {
      ribbon(b, gold, a, c, 0.14 * s - 0.057, 0.14 * s + 0.057, 0.033)
      ribbon(b, ivory, a, c, 5.72 * s - 0.075, 5.72 * s + 0.075, 0.035)
      const z = -80 + 6.85 * s
      b.face(0xc4b49f, [x, 0, z], [x + 1, 0, z], [x + 1, c.y + 0.2, z], [x, a.y + 0.2, z], s < 0)
    }
  }
}
function boulevard(b, link, tree, rect) {
  const { x, z, points } = link
  const rows = points.map((p, i) => {
    const a = points[Math.max(0, i - 1)],
      c = points[Math.min(i + 1, points.length - 1)]
    const length = hypot(c.x - a.x, c.z - a.z)
    return { ...p, y: 0, nx: (a.z - c.z) / length, nz: (c.x - a.x) / length }
  })
  // Two landscaped banks are trimmed at the existing crossroads.
  for (let i = 1; i < rows.length; i++) {
    const a = rows[i - 1],
      c = rows[i]
    if (i > 2 && i < rows.length - 2) {
      ribbon(b, 0xffd074, a, c, -0.098, 0.098, 0.029)
      for (const s of [-1, 1]) {
        ribbon(b, ivory, a, c, s * 5.61 - 0.08, s * 5.61 + 0.08, 0.028)
        const offset = (p, d, y) => ({ x: p.x + p.nx * d * s, y, z: p.z + p.nz * d * s })
        const start = offset(a, 6.45, 0.086),
          end = offset(c, 6.45, 0.086)
        if ([start, end].some((p) => Math.max(Math.abs(p.x - x), Math.abs(p.z - z)) > 32.2)) continue
        segment(b, i % 2 ? teal : ivory, start, end, 0.35, 0.191)
        const outer = (p) =>
          Math.max(
            6.6,
            Math.min(
              14,
              (32.48 - Math.sign(p.nx * s) * (p.x - x)) / Math.max(0.001, Math.abs(p.nx)),
              (32.48 - Math.sign(p.nz * s) * (p.z - z)) / Math.max(0.001, Math.abs(p.nz)),
            ),
          )
        const da = outer(a),
          dc = outer(c)
        const at = (p, d) => {
          const v = offset(p, d, 0.031)
          return [v.x, v.y, v.z]
        }
        b.face(
          0xd0bda6,
          at(a, 6.52),
          at(a, Math.min(10, da)),
          at(c, Math.min(10, dc)),
          at(c, 6.52),
          s < 0,
        )
        if (da > 10 && dc > 10) b.face(0x86a95c, at(a, 10), at(a, da), at(c, dc), at(c, 10), s < 0)
      }
    }
  }
  const distance = (xx, zz) => Math.min(...points.map((p) => hypot(p.x - xx, p.z - zz)))
  for (let i = -8; i <= 8; i++)
    for (let j = -8; j <= 8; j++) {
      const px = x + i * 3.8,
        pz = z + j * 3.8,
        d = distance(px, pz)
      if (d < 10.65) continue
      b.face(
        0x86a95c,
        [px - 1.901, 0.021, pz - 1.901],
        [px - 1.901, 0.021, pz + 1.901],
        [px + 1.901, 0.021, pz + 1.901],
        [px + 1.901, 0.021, pz - 1.901],
      )
      if (d > 14 && Math.abs(i) % 3 === 1 && Math.abs(j) % 3 === 2)
        tree(px, pz, 4 + (Math.abs(i + j) % 3))
    }
  // Low skyline of office buildings interspersed with open gardens.
  for (const i of [-1, 1])
    for (const j of [-1, 1]) {
      const px = x + i * 20,
        pz = z + j * 20
      if (distance(px, pz) < 16) continue
      const h = 10 + (Math.abs(x + z + 3 * i + j) % 13)
      rect(px, pz, 13, 12, h)
      b.box(0xe8c292, px, h / 2, pz, 13, h, 12)
      for (let k = 2; k < h; k += 2.9) {
        b.box(0x345975, px, k, pz, 13.07, 1.68, 12.07)
        b.box(ivory, px, k - 0.85, pz, 13.5, 0.23, 12.5)
      }
      for (const s of [-1, 1]) b.box(teal, px + i * s * 4.5, h / 2, pz, 0.81, h + 0.15, 12.4)
      b.box(steel, px, h, pz, 13.62, 0.65, 12.64)
    }
}
export function district(b, cx, cz, tree, rect) {
  const path = links.find((p) => p.x === cx && p.z === cz)
  if (path) {
    boulevard(b, path, tree, rect)
    return true
  }
  if (cx !== 40 || cz !== -120) return false
  b.box(0x92ac61, cx, -0.052, cz, 65, 0.154, 65)
  for (const s of [-1, 1]) {
    b.box(0xdecaac, cx + 13 * s, 0.021, cz, 7, 0.035, 65)
    for (let i = -3; i <= 3; i++) {
      tree(cx + 21 * s, cz + i * 8.56, 5.7 + (i % 3) * 0.51)
      b.box(0x6e8f38, cx + 26 * s, 0.34, cz + i * 8.56, 6, 0.68, 6)
    }
  }
  return true
}
export function landmarks3d(scene, rect, sign) {
  const b = new Batch(),
    l = new Batch()
  for (const c of squares) monument(b, l, c, rect)
  bridge(b, l, rect)
  for (const c of squares)
    for (const s of [-1, 1]) {
      sign(scene, c.place, c.x, 1.58, c.z + s * 2.7, 4.1, 0.99, s === 1 ? 0 : PI, '#115771')
    }
  for (const s of [-1, 1]) {
    const x = 40 + s * 10
    b.box(steel, x, 9.68, -80, 0.44, 0.47, 13.8)
    sign(scene, 'پل آبی', x + 0.31 * s, 9.31, -80, 5.21, 1.45, (s * PI) / 2, '#074c80')
  }
  b.finish(scene)
  l.finish(scene, unlit, false)
}
