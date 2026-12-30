// Peugeot 405 GL sedan (Iranian-built, pre-facelift Phase 1 body), id 1.
// Custom indexed surfaces lofted from cross-sections. Metres; x across, y up, front is -z.
// Real car: 4408 x 1694 x 1406 mm, wheelbase 2669 mm, 185/65 R14, kerb about 1020-1100 kg.
// Built on the same curved-shell and 7-material pattern as soren.js and pride.js.
import * as T from 'three'

const { PI, sin, cos, abs, min, max, sqrt, exp, pow } = Math
const _Euler = T.Euler
const clamp = (v, a = 0, b = 1) => max(a, min(b, v))
const lerp = (a, b, t) => a + (b - a) * t
const sstep = (a, b, x) => {
  const t = clamp((x - a) / (b - a))
  return t * t * (3 - 2 * t)
}
// Smooth cubic interpolation through [z, value] control points (Catmull-Rom tangents).
function spline(pts) {
  const m = pts.map((p, i) => {
    const a = pts[max(0, i - 1)],
      b = pts[min(pts.length - 1, i + 1)]
    return (b[1] - a[1]) / (b[0] - a[0])
  })
  return (z) => {
    if (z <= pts[0][0]) return pts[0][1]
    if (z >= pts[pts.length - 1][0]) return pts[pts.length - 1][1]
    let i = 0
    while (z > pts[i + 1][0]) i++
    const [z0, v0] = pts[i],
      [z1, v1] = pts[i + 1],
      h = z1 - z0,
      t = (z - z0) / h,
      t2 = t * t,
      t3 = t2 * t
    return (
      (2 * t3 - 3 * t2 + 1) * v0 +
      (t3 - 2 * t2 + t) * h * m[i] +
      (-2 * t3 + 3 * t2) * v1 +
      (t3 - t2) * h * m[i + 1]
    )
  }
}
const seq = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => lerp(a, b, i / n))
const table = (xs, ys) => (x) => {
  if (x <= xs[0]) return ys[0]
  if (x >= xs[xs.length - 1]) return ys[ys.length - 1]
  let i = 0
  while (x > xs[i + 1]) i++
  return lerp(ys[i], ys[i + 1], (x - xs[i]) / (xs[i + 1] - xs[i]))
}

// ---- real dimensions (metres) ----
export const dims = {
  length: 4.408,
  width: 1.694,
  height: 1.406,
  wheelbase: 2.669,
  trackF: 1.418,
  trackR: 1.414,
  wheelR: 0.29805, // 185/65 R14 overall radius
  rim: 0.1778,
  tyre: 0.185,
  clearance: 0.14,
  kerbKg: 1060,
}
const AXF = -1.355,
  AXR = 1.314,
  WR = 0.29805,
  RIM = 0.1778
const TF = 0.709,
  TR = 0.707
const ARCH = 0.34,
  ROCKER = 0.175
const HW = 0.847 // half body width at the arches
const XFF = 0.69, // front face half width
  ZFC = -2.09,
  BOWF = 0.05,
  RCF = HW - XFF
const XFR = 0.7, // rear face half width
  ZRC = 2.09,
  BOWR = 0.05,
  RCR = HW - XFR
const GW = { z0: -0.88, z1: -0.36, z2: 0.84, z3: 1.5 }

// ---- colours ----
const C = {
  rubber: 0x111318,
  seal: 0x0c0e12,
  black: 0x16181c,
  plastic: 0x22252a,
  plasticHi: 0x2e3238,
  under: 0x090a0c,
  chrome: 0xdbe2e6,
  alloy: 0xb6c0c7,
  rib: 0x26292e,
  steel: 0x77818a,
  darkSteel: 0x343a41,
  glass: 0x1c303c,
  glassLight: 0x2c4a59,
  tail: 0x8e1411,
  tailGrid: 0xb3201a,
  amberOff: 0xb87416,
  amberRib: 0xe09a2a,
  clearBack: 0xaebac2,
  clearRib: 0xeef3f7,
  reflector: 0xdfe7ee,
  reflectorHi: 0xf8fbff,
  lampWarm: 0xfff0cd,
  fabric: 0x5b5d63,
  fabricHi: 0x6d6f76,
  leather: 0x2b2b30,
  dash: 0x3b3d42,
  dashHi: 0x51545a,
  headliner: 0xa9a69d,
  carpet: 0x222327,
  mirror: 0x9fb6c5,
}

// ---- body profile curves ----
const xMax = (z) => {
  if (z < ZFC + RCF) return XFF + sqrt(max(0, RCF * RCF - (z - (ZFC + RCF)) ** 2))
  if (z > ZRC - RCR) return z >= ZRC ? XFR : XFR + sqrt(max(0, RCR * RCR - (z - (ZRC - RCR)) ** 2))
  return HW
}
// Top edge of the lower body: fender top / beltline / boot shoulder.
// 405: long flat bonnet, low beltline rising gently to a high, short boot.
const shoulderY = spline([
  [-2.09, 0.802],
  [-1.9, 0.832],
  [-1.6, 0.866],
  [-1.3, 0.896],
  [-0.95, 0.922],
  [-0.55, 0.944],
  [-0.1, 0.962],
  [0.4, 0.972],
  [0.9, 0.982],
  [1.35, 0.992],
  [1.7, 1.0],
  [1.98, 0.995],
  [2.09, 0.975],
])
const hoodY = spline([
  [-2.11, 0.8],
  [-2.09, 0.808],
  [-1.9, 0.838],
  [-1.6, 0.87],
  [-1.3, 0.9],
  [-1.05, 0.925],
  [-0.88, 0.946],
])
const deckY = spline([
  [1.5, 1.0],
  [1.62, 1.02],
  [1.76, 1.032],
  [1.92, 1.034],
  [2.03, 1.018],
  [2.09, 0.992],
])
// Cabin centreline: long bonnet, raked windscreen, upright tall glasshouse.
const roofY = spline([
  [-0.88, 0.946],
  [-0.78, 1.04],
  [-0.66, 1.14],
  [-0.54, 1.24],
  [-0.44, 1.33],
  [-0.36, 1.386],
  [-0.25, 1.402],
  [-0.05, 1.406],
  [0.3, 1.406],
  [0.6, 1.4],
  [0.84, 1.384],
  [1.0, 1.3],
  [1.17, 1.19],
  [1.36, 1.065],
  [1.5, 0.994],
])
// Half width of the top band (roof edge / A-pillar / C-pillar inner edge).
const edgeX = spline([
  [-0.88, 0.735],
  [-0.68, 0.705],
  [-0.36, 0.665],
  [-0.05, 0.67],
  [0.3, 0.668],
  [0.6, 0.654],
  [0.84, 0.635],
  [1.1, 0.675],
  [1.35, 0.71],
  [1.5, 0.74],
])
// Height of the roof edge line (window tops / glass side edges).
const edgeY = spline([
  [-0.88, 0.94],
  [-0.76, 1.028],
  [-0.64, 1.128],
  [-0.52, 1.228],
  [-0.42, 1.315],
  [-0.36, 1.37],
  [-0.05, 1.388],
  [0.3, 1.388],
  [0.6, 1.375],
  [0.84, 1.355],
  [1.06, 1.25],
  [1.28, 1.12],
  [1.5, 0.99],
])

// ============================ mesh builder ============================
const _c = new T.Color()
export class Part {
  constructor() {
    this.p = []
    this.c = []
    this.i = []
  }
  v(x, y, z, col, k = 1) {
    _c.set(col)
    this.p.push(x, y, z)
    this.c.push(_c.r * k, _c.g * k, _c.b * k)
    return this.p.length / 3 - 1
  }
  tri(a, b, c) {
    this.i.push(a, b, c)
  }
  quad(a, b, c, d) {
    this.i.push(a, b, c, a, c, d)
  }
  // rows[r][c] = [x,y,z, (optional extra data)]. r and c are the two surface directions.
  grid(rows, col, flip = false, k = 1, skip = null) {
    const idx = [],
      n = rows[0].length
    for (let r = 0; r < rows.length; r++) {
      idx.push([])
      for (let c = 0; c < n; c++) {
        const p = rows[r][c],
          cc = typeof col === 'function' ? col(r, c, p) : col,
          kk = typeof k === 'function' ? k(r, c, p) : k
        idx[r].push(this.v(p[0], p[1], p[2], cc, kk))
      }
    }
    for (let r = 0; r + 1 < rows.length; r++)
      for (let c = 0; c + 1 < n; c++) {
        if (skip && skip(r, c)) continue
        const a = idx[r][c],
          b = idx[r][c + 1],
          d = idx[r + 1][c + 1],
          e = idx[r + 1][c]
        if (flip) this.quad(a, e, d, b)
        else this.quad(a, b, d, e)
      }
    return idx
  }
  geo(g, col, fn, k = 1) {
    const pos = g.attributes.position,
      base = this.p.length / 3,
      v = new T.Vector3()
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i)
      if (fn) fn(v)
      this.v(v.x, v.y, v.z, col, k)
    }
    if (g.index) for (const i of g.index.array) this.i.push(i + base)
    else for (let i = 0; i < pos.count; i++) this.i.push(i + base)
    g.dispose()
  }
  box(col, x, y, z, w, h, d, rx = 0, ry = 0, rz = 0, k = 1) {
    const m = new T.Matrix4().makeRotationFromEuler(new T.Euler(rx, ry, rz))
    this.geo(
      new T.BoxGeometry(w, h, d),
      col,
      (v) => {
        v.applyMatrix4(m)
        v.x += x
        v.y += y
        v.z += z
      },
      k,
    )
  }
  disc(col, x, y, z, r, nx, nz, k = 1, seg = 14) {
    // flat disc facing (nx, 0, nz)
    const tx = nz,
      tz = -nx
    const c = this.v(x, y, z, col, k)
    const first = this.p.length / 3
    for (let i = 0; i <= seg; i++) {
      const a = (i / seg) * PI * 2
      const px = cos(a) * r,
        py = sin(a) * r
      this.v(x + tx * px, y + py, z + tz * px, col, k)
    }
    for (let i = 0; i < seg; i++) {
      this.tri(c, first + i, first + i + 1)
    }
  }
  geometry() {
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(this.p, 3))
    g.setAttribute('color', new T.Float32BufferAttribute(this.c, 3))
    g.setIndex(this.i)
    g.computeVertexNormals()
    g.computeBoundingSphere()
    return g
  }
}
// Rounded ellipsoid ("blob") for mirrors, seats, headrests.
function blob(part, col, x, y, z, rx, ry, rz, e = 0.6, nu = 10, nv = 6, k = 1, rot = null) {
  const rows = []
  const s = (t, p) => Math.sign(t) * pow(abs(t), p)
  for (let r = 0; r <= nv; r++) {
    const v = lerp(-PI / 2, PI / 2, r / nv),
      cv = s(cos(v), e),
      sv = s(sin(v), e)
    const row = []
    for (let c = 0; c <= nu; c++) {
      const u = (c / nu) * PI * 2
      const p = new T.Vector3(rx * cv * s(cos(u), e), ry * sv, rz * cv * s(sin(u), e))
      if (rot) p.applyEuler(rot)
      row.push([p.x + x, p.y + y, p.z + z])
    }
    rows.push(row)
  }
  part.grid(rows, col, true, k)
}

// ============================ lower body ============================
function sideX(z, y) {
  const top = shoulderY(z)
  let f = 1
  if (y < 0.31) f -= 0.06 * sstep(0.31, 0.19, y) // rocker tuck
  f -= 0.011 * ((y - 0.56) / 0.42) ** 2 // door barrel
  f -= 0.058 * sstep(top - 0.095, top, y) ** 1.4 // shoulder roll under
  return xMax(z) * f
}
const topRowX = (z) => sideX(z, shoulderY(z))
const archHalf = sqrt(max(0, ARCH * ARCH - (WR - ROCKER) ** 2))
const sideLow = (z) => {
  for (const a of [AXF, AXR]) {
    const d = z - a
    if (abs(d) < archHalf) return WR + sqrt(max(0, ARCH * ARCH - d * d))
  }
  return ROCKER
}
function addSide(parts, s, color) {
  const zs = new Set()
  for (const v of seq(-2.09, 2.08, 26)) zs.add(+v.toFixed(4))
  for (const a of [AXF, AXR]) {
    const th0 = Math.acos(archHalf / ARCH)
    for (let i = 0; i <= 12; i++) {
      const th = lerp(PI - th0, th0, i / 12)
      zs.add(+(a + ARCH * cos(th)).toFixed(4))
    }
  }
  for (const v of [-2.08, -1.82, -0.9, -0.5, 0.3, 0.9, 1.5, 1.92, 2.02, 2.08]) zs.add(v)
  const list = [...zs].filter((z) => z >= -2.1 && z <= 2.1).sort((a, b) => a - b)
  const ts = [0, 0.05, 0.13, 0.24, 0.37, 0.51, 0.65, 0.78, 0.89, 0.965, 1]
  const rows = list.map((z) => {
    const yl = sideLow(z),
      yt = shoulderY(z),
      inArch = yl > ROCKER + 0.0005
    return ts.map((t) => {
      const y = yl + (yt - yl) * t
      let x = sideX(z, y)
      if (t === 0 && inArch) x -= 0.022 // rolled arch lip
      const k = 1 - 0.3 * sstep(0.42, 0.12, y) - 0.72 * sstep(0.32, 0.24, y) - 0.12 * sstep(0.5, 0.0, abs(z) - 1.45)
      return [s * x, y, z, k]
    })
  })
  parts.paint.grid(rows, color, s < 0, (r, c, p) => p[3])
  // slim body-side crease running under the glass from the front wing to the tail
  {
    const cz = seq(-1.95, 2.02, 24)
    const crows = [-1, 0, 1].map((r) =>
      cz.map((z) => {
        const y = shoulderY(z) - 0.105 + r * 0.009
        const x = sideX(z, y) + (r === 0 ? 0.006 : 0.002)
        return [s * x, y, z, r === 0 ? 1.05 : 1]
      }),
    )
    parts.paint.grid(crows, color, s < 0, (r, c, p) => p[3])
  }
  return list
}

function addHood(parts, color) {
  const zs = seq(ZFC, GW.z0, 11)
  const us = [-1, -0.86, -0.7, -0.52, -0.36, -0.2, 0, 0.2, 0.36, 0.52, 0.7, 0.86, 1]
  const rows = zs.map((z) => {
    const yc = hoodY(z),
      cr = (yc - shoulderY(z)) * 0.82,
      xw = topRowX(z)
    return us.map((u) => {
      const x = u * xw
      // long flat bonnet with two shallow creases running back to the grille
      const cx = lerp(0.34, 0.47, clamp((z - ZFC) / (GW.z0 - ZFC)))
      const ridge =
        (0.009 * exp(-(((abs(x) - cx) / 0.045) ** 2)) -
          0.0025 * exp(-(((abs(x) - cx - 0.09) / 0.06) ** 2))) *
        (1 - sstep(0.86, 1, abs(u)))
      const y = yc - cr * abs(u) ** 3 + ridge
      return [x, y, z, 1 - 0.08 * sstep(0.6, 1, abs(u))]
    })
  })
  parts.paint.grid(rows, color, true, (r, c, p) => p[3])
  // hood shut line along both fenders and across the cowl
  for (const s of [-1, 1]) {
    const line = pts(seq(ZFC + 0.05, GW.z0 - 0.02, 10), (z) => {
      const xw = topRowX(z) * 0.955
      const cr = (hoodY(z) - shoulderY(z)) * 0.82
      const y = hoodY(z) - cr * 0.955 ** 3 + 0.002
      return [s * xw, y, z]
    })
    strip(parts.trim, C.seal, line, 0.011, 0.003)
  }
  strip(
    parts.trim,
    C.seal,
    pts(seq(-0.7, 0.7, 10), (u) => {
      const z = GW.z0 - 0.004
      const xw = topRowX(z),
        cr = (hoodY(z) - shoulderY(z)) * 0.82
      return [u * xw * 0.93, hoodY(z) - cr * abs(u * 0.93) ** 3 + 0.002, z + 0.014]
    }),
    0.013,
    0.003,
  )
}
function pts(list, fn) {
  return list.map(fn)
}
// Thin dark seam line (ribbon) following a polyline of surface points, lifted along +y or given normal.
function strip(part, col, line, width, lift = 0.002, axis = 'y', k = 1) {
  const rows = [
    line.map((p, i) => p),
    line.map((p) => (axis === 'y' ? [p[0], p[1] + lift, p[2]] : [p[0] + lift, p[1], p[2]])),
  ]
  // build with both edges offset by width sideways in the surface plane
  const a = [],
    b = []
  for (let i = 0; i < line.length; i++) {
    const p = line[i],
      q = line[min(line.length - 1, i + 1)],
      o = line[max(0, i - 1)]
    let tx = q[0] - o[0],
      tz = q[2] - o[2],
      ty = q[1] - o[1]
    const l = Math.hypot(tx, ty, tz) || 1
    tx /= l
    ty /= l
    tz /= l
    // sideways direction: horizontal perpendicular for mostly-horizontal lines, else +x
    let sx, sy, sz
    if (axis === 'y') {
      sx = tz
      sy = 0
      sz = -tx
    } else {
      sx = 0.0
      sy = tz
      sz = -ty
    }
    const sl = Math.hypot(sx, sy, sz) || 1
    sx /= sl
    sy /= sl
    sz /= sl
    a.push([
      p[0] + sx * width,
      p[1] + sy * width + (axis === 'y' ? lift : 0),
      p[2] + sz * width + (axis === 'y' ? 0 : lift),
    ])
    b.push([
      p[0] - sx * width,
      p[1] - sy * width + (axis === 'y' ? lift : 0),
      p[2] - sz * width + (axis === 'y' ? 0 : lift),
    ])
  }
  part.grid([b, a], col, false, k)
}

// ---- front fascia ----
const faceZ = (x) => ZFC - BOWF * (1 - (x / XFF) ** 2)
const rearZ = (x) => ZRC + BOWR * (1 - (x / XFR) ** 2)
const faceTop = (u) =>
  hoodY(ZFC) - (hoodY(ZFC) - shoulderY(ZFC)) * 0.82 * min(1, (abs(u) * XFF) / topRowX(ZFC)) ** 3
// wide, shallow grille between the rectangular lamps
const GRILLE = { top: 0.792, bot: 0.736, hwTop: 0.355, hwBot: 0.335 }
const gwAt = (y) => lerp(GRILLE.hwBot, GRILLE.hwTop, clamp((y - GRILLE.bot) / (GRILLE.top - GRILLE.bot)))
function addFrontFace(parts, color) {
  const us = seq(-1, 1, 24)
  const vs = seq(0, 1, 7)
  const rows = vs.map((v) =>
    us.map((u) => {
      const x = u * XFF
      const yt = faceTop(u)
      const y = lerp(yt, 0.56, v)
      return [x, y, faceZ(x), 1 - 0.08 * sstep(0.68, 0.6, y)]
    }),
  )
  parts.paint.grid(
    rows,
    color,
    false,
    (r, c, p) => p[3],
    (r, c) => {
      const a = rows[r][c],
        b = rows[r + 1][c + 1]
      const x = (a[0] + b[0]) / 2,
        y = (a[1] + b[1]) / 2
      return abs(x) < gwAt(y) - 0.002 && y > GRILLE.bot && y < GRILLE.top
    },
  )
}
// rounded polygon outline (closed loop) in the plane
function roundPoly(poly, r, n = 5) {
  const out = []
  const N = poly.length
  for (let i = 0; i < N; i++) {
    const p = poly[i],
      a = poly[(i + N - 1) % N],
      b = poly[(i + 1) % N]
    const da = Math.hypot(a[0] - p[0], a[1] - p[1]) || 1,
      db = Math.hypot(b[0] - p[0], b[1] - p[1]) || 1
    const rr = min(r, da * 0.45, db * 0.45)
    const p1 = [p[0] + ((a[0] - p[0]) / da) * rr, p[1] + ((a[1] - p[1]) / da) * rr]
    const p2 = [p[0] + ((b[0] - p[0]) / db) * rr, p[1] + ((b[1] - p[1]) / db) * rr]
    for (let k = 0; k <= n; k++) {
      const t = k / n,
        it = 1 - t
      out.push([
        it * it * p1[0] + 2 * it * t * p[0] + t * t * p2[0],
        it * it * p1[1] + 2 * it * t * p[1] + t * t * p2[1],
      ])
    }
  }
  return out
}
function addGrille(parts, color) {
  const { top, bot, hwTop, hwBot } = GRILLE
  // 405: wide slim grille with a thin chrome edge over a dark slot with fine bars.
  const loop = roundPoly(
    [
      [-(hwTop - 0.018), top],
      [hwTop - 0.018, top],
      [hwTop, top - 0.018],
      [hwBot, bot + 0.018],
      [hwBot - 0.018, bot],
      [-(hwBot - 0.018), bot],
      [-hwBot, bot + 0.018],
      [-hwTop, top - 0.018],
    ],
    0.014,
    3,
  )
  // internal face depth used to place bars and backing
  const zAt = (x, y, dz) => faceZ(x) + 0.016 + dz
  // thin chrome edge: narrow ring
  const prof = [
    [0.015, -0.001],
    [0.013, -0.008],
    [0.007, -0.013],
    [0.0, -0.015],
    [-0.007, -0.01],
    [-0.009, 0.011],
  ]
  const rows = prof.map(([dn, dz]) => {
    const row = []
    for (let i = 0; i <= loop.length; i++) {
      const p = loop[i % loop.length],
        a = loop[(i + loop.length - 1) % loop.length],
        b = loop[(i + 1) % loop.length]
      let tx = b[0] - a[0],
        ty = b[1] - a[1]
      const l = Math.hypot(tx, ty) || 1
      tx /= l
      ty /= l
      let nx = -ty,
        ny = tx
      if (nx * p[0] + ny * (p[1] - (top + bot) / 2) < 0) {
        nx = -nx
        ny = -ny
      }
      const x = p[0] + nx * dn,
        y = p[1] + ny * dn
      row.push([x, y, zAt(x, y, dz)])
    }
    return row
  })
  parts.chrome.grid(rows, C.chrome, true)
  // dark recessed backing inside the opening
  {
    const cy = (top + bot) / 2
    const back = []
    for (const f of [0.02, 0.5, 0.99]) {
      const row = []
      for (let i = 0; i <= loop.length; i++) {
        const p = loop[i % loop.length]
        const x = p[0] * f,
          y = cy + (p[1] - cy) * f
        row.push([x, y, faceZ(x) + 0.028])
      }
      back.push(row)
    }
    parts.trim.grid(back, C.under, true)
  }
  // three thin bright bars over dark gaps
  for (const f of [0.24, 0.5, 0.76]) {
    const y = lerp(bot, top, f)
    const hw = gwAt(y) - 0.024
    const xs = seq(-hw, hw, 8)
    const half = 0.0052
    parts.chrome.grid(
      [xs.map((x) => [x, y - half, faceZ(x) + 0.024]), xs.map((x) => [x, y + half, faceZ(x) + 0.024])],
      C.chrome,
      true,
    )
  }
  // black vertical dividers behind the bars give the grille depth
  for (const x of [-0.2, 0, 0.2]) {
    const xs = [-0.005, 0.005].map((dx) => x + dx)
    parts.trim.grid(
      [xs.map((xx) => [xx, bot + 0.013, faceZ(xx) + 0.027]), xs.map((xx) => [xx, top - 0.013, faceZ(xx) + 0.027])],
      C.black,
      true,
    )
  }
}

// ---- plan contours (front/rear) ----
function frontPlan(sideEnd = -1.72) {
  const p = []
  const nf = 6
  for (let i = 0; i <= nf; i++) {
    const x = (i / nf) * XFF
    const u = x / XFF
    const d = (2 * BOWF * u) / XFF
    const l = Math.hypot(d, 1)
    p.push({ x, z: faceZ(x), nx: d / l, nz: -1 / l })
  }
  for (let i = 1; i <= 6; i++) {
    const a = (i / 6) * (PI / 2)
    p.push({ x: XFF + RCF * sin(a), z: ZFC + RCF * (1 - cos(a)), nx: sin(a), nz: -cos(a) })
  }
  const z0 = ZFC + RCF
  for (let i = 1; i <= 4; i++) {
    const z = lerp(z0, sideEnd, i / 4)
    p.push({ x: xMax(z), z, nx: 1, nz: 0 })
  }
  return p
}
function rearPlan(sideEnd = 1.9) {
  const p = []
  const nf = 6
  for (let i = 0; i <= nf; i++) {
    const x = (i / nf) * XFR
    const u = x / XFR
    const d = (-2 * BOWR * u) / XFR
    const l = Math.hypot(d, 1)
    p.push({ x, z: rearZ(x), nx: d / l, nz: 1 / l })
  }
  for (let i = 1; i <= 6; i++) {
    const a = (i / 6) * (PI / 2)
    p.push({ x: XFR + RCR * sin(a), z: ZRC - RCR + RCR * cos(a), nx: sin(a), nz: cos(a) })
  }
  const z0 = ZRC - RCR
  for (let i = 1; i <= 4; i++) {
    const z = lerp(z0, sideEnd, i / 4)
    p.push({ x: xMax(z), z, nx: 1, nz: 0 })
  }
  return p
}
const BP = {
  q: [0, 0.06, 0.16, 0.32, 0.52, 0.72, 0.86, 0.94, 0.985, 1.0],
  n: [0.06, 0.4, 0.72, 0.88, 0.94, 0.92, 0.74, 0.44, 0.15, 0.0],
}
const bumpN = table(BP.q, BP.n)
const frontBumpTop = spline([
  [0, 0.64],
  [0.3, 0.645],
  [0.48, 0.655],
  [0.6, 0.668],
  [0.69, 0.672],
  [0.78, 0.642],
  [0.847, 0.61],
])
const rearBumpTop = spline([
  [0, 0.648],
  [0.35, 0.65],
  [0.56, 0.658],
  [0.7, 0.67],
  [0.78, 0.655],
  [0.847, 0.62],
])
// Build one bumper shell from a half contour. Returns point sampler (x, y, extra) on the painted face.
function addBumper(parts, path, topFn, opt) {
  const {
    nMax,
    nScaleFn,
    yBot,
    col,
    lowerDark = 0.0,
    flip,
    faceFn = faceZ,
    faceBow = BOWF,
    faceLim = XFF,
    faceNx = 1,
    faceNz = -1,
  } = opt
  // mirror to full width
  const full = []
  for (let i = path.length - 1; i >= 1; i--) full.push({ ...path[i], x: -path[i].x, nx: -path[i].nx })
  for (const p of path) full.push(p)
  const rowP = (p, q, extraN = 0) => {
    const yT = topFn(Math.abs(p.x))
    const y = lerp(yT, yBot, q)
    const n = bumpN(q) * nMax * nScaleFn(p) + extraN
    return [p.x + p.nx * n, y, p.z + p.nz * n, yT, n]
  }
  const qs = [0, 0.07, 0.18, 0.34, 0.52, 0.7, 0.85, 0.95, 1]
  const rows = qs.map((q) => full.map((p) => rowP(p, q)))
  parts.paint.grid(
    rows,
    (r, c, pt) => col,
    flip,
    (r, c, pt) => {
      const y = pt[1],
        q = qs[r]
      return 1 - 0.16 * sstep(0.34, 0.2, y)
    },
  )
  // dark lower valance
  if (lowerDark > 0) {
    const r0 = lowerDark === 2 ? 9 : 7
    const sub = qs.slice(r0).map((q) => full.map((p) => rowP(p, q, 0.002)))
    parts.trim.grid(sub, C.black, flip)
  }
  // sampler: given x (abs) and y, returns [x, y, z, nx, nz]
  const sample = (x, y) => {
    // find contour entry nearest to x (face or corner or side)
    let best = path[0],
      bd = 1e9
    for (const p of path) {
      const d = abs(p.x - abs(x)) + (p.nz < -0.9 ? 0.0 : 0)
      // prefer face entries when x is within the face, else corner/side by x too
      if (d < bd) {
        bd = d
        best = p
      }
    }
    // choose entry by contour order: face first if |x|<=XFF
    if (abs(x) <= XFF + 0.001) best = path[0]
    // locate on face
    let entry = null
    if (abs(x) <= faceLim) {
      const u = abs(x) / faceLim
      const d = (faceNx * 2 * faceBow * u) / faceLim
      const l = Math.hypot(d, 1)
      entry = { x: abs(x), z: faceFn(abs(x)), nx: d / l, nz: faceNz / l }
    } else {
      // find by x among corner/side
      let bd2 = 1e9
      for (const p of path) {
        if (p.x < XFF - 0.001) continue
        const dd = abs(p.x - abs(x))
        if (dd < bd2) {
          bd2 = dd
          entry = p
        }
      }
    }
    const yT = topFn(abs(x))
    const q = clamp((yT - y) / (yT - yBot))
    const n = bumpN(q) * nMax * nScaleFn(entry)
    return [
      Math.sign(x) * (entry.x + entry.nx * n),
      y,
      entry.z + entry.nz * n,
      Math.sign(x) * entry.nx,
      entry.nz,
    ]
  }
  return sample
}

function addFrontBumper(parts, color, lit) {
  const path = frontPlan(-1.72)
  const nScale = (p) => (p.nz < -0.9 ? lerp(1.0, 0.88, clamp(abs(p.x) / XFF)) : p.nz > 0.2 ? 0.44 : 0.58)
  // 405: simple body-colour bumper with a dark lower lip
  const sample = addBumper(parts, path, frontBumpTop, {
    nMax: 0.072,
    nScaleFn: nScale,
    yBot: 0.27,
    col: color,
    lowerDark: 1,
    flip: false,
  })
  const slot = (x0, x1, y0, y1, dz, col, part = parts.trim, rows = 2) => {
    const xs = seq(x0, x1, 6)
    const ys = seq(y0, y1, rows)
    const g = ys.map((y) =>
      xs.map((x) => {
        const p = sample(x, y)
        return [p[0] + p[3] * dz, p[1], p[2] + p[4] * dz]
      }),
    )
    part.grid(g, col, true)
  }
  // thin black rubbing strip across the bumper face, wrapping the corners
  {
    const xs = seq(-0.84, 0.84, 26)
    const rows = [-0.015, 0, 0.015].map((dy, r) =>
      xs.map((x) => {
        const p = sample(x, 0.55 + dy)
        const lift = r === 1 ? 0.008 : 0.004
        return [p[0] + p[3] * lift, p[1], p[2] + p[4] * lift]
      }),
    )
    parts.trim.grid(rows, C.plastic, true, (r) => (r === 1 ? 1.08 : 0.86))
  }
  // narrow lower air slot
  slot(-0.32, 0.32, 0.3, 0.362, 0.002, C.under, parts.trim, 2)
  for (const y of [0.318, 0.344]) slot(-0.305, 0.305, y - 0.005, y + 0.005, 0.004, C.plasticHi, parts.trim, 1)
  // blank plate holder on the bumper face (front label plane z = -2.231 at y = 0.561)
  const py = 0.561
  const pz = sample(0, py)[2]
  parts.trim.box(C.black, 0, py, pz - 0.002, 0.55, 0.17, 0.026)
  parts.trim.box(0xaeb4b9, 0, py, pz - 0.016, 0.52, 0.138, 0.008)
  parts.trim.box(C.steel, 0, py + 0.071, pz - 0.018, 0.522, 0.008, 0.004)
  parts.trim.box(C.steel, 0, py - 0.071, pz - 0.018, 0.522, 0.008, 0.004)
  for (const s of [-1, 1]) parts.chrome.box(C.steel, s * 0.23, py, pz - 0.02, 0.014, 0.014, 0.006)
  return sample
}

function addRearBumper(parts, color, lit) {
  const path = rearPlan(1.9)
  const nScale = (p) => (p.nz > 0.9 ? lerp(1.0, 0.88, clamp(abs(p.x) / XFR)) : p.nz < -0.2 ? 0.44 : 0.58)
  // simple body-colour rear bumper with a dark lower lip
  const sample = addBumper(parts, path, rearBumpTop, {
    nMax: 0.066,
    nScaleFn: nScale,
    yBot: 0.27,
    col: color,
    lowerDark: 1,
    flip: true,
    faceFn: rearZ,
    faceBow: BOWR,
    faceLim: XFR,
    faceNx: -1,
    faceNz: 1,
  })
  // thin black rubbing strip across the rear bumper face, wrapping the corners
  {
    const xs = seq(-0.84, 0.84, 26)
    const rows = [-0.014, 0, 0.014].map((dy, r) =>
      xs.map((x) => {
        const p = sample(x, 0.55 + dy)
        const lift = r === 1 ? 0.008 : 0.004
        return [p[0] + p[3] * lift, p[1], p[2] + p[4] * lift]
      }),
    )
    parts.trim.grid(rows, C.plastic, true, (r) => (r === 1 ? 1.08 : 0.86))
  }
  return sample
}

// ---- rear face ----
function addRearFace(parts, color) {
  const us = [-1, -0.9, -0.78, -0.64, -0.48, -0.32, -0.16, 0, 0.16, 0.32, 0.48, 0.64, 0.78, 0.9, 1]
  const ys = [0.985, 0.96, 0.92, 0.875, 0.83, 0.785, 0.74, 0.695, 0.65, 0.605, 0.565]
  const rows = ys.map((y) =>
    us.map((u) => {
      const x = u * XFR * (1 - 0.05 * sstep(0.76, 0.57, y))
      const k = 1 - 0.1 * sstep(0.7, 0.58, y) - 0.06 * sstep(0.25, 0.0, 0.99 - y)
      return [x, y, rearZ(x), k]
    }),
  )
  parts.paint.grid(rows, color, true, (r, c, p) => p[3])
  const panel = (x0, x1, y0, y1, dz, col, part, flip = true, rows = 2, k = 1) => {
    const xs = seq(x0, x1, 8),
      yy = seq(y1, y0, rows)
    part.grid(
      yy.map((y) => xs.map((x) => [x, y, rearZ(x) + dz])),
      col,
      flip,
      k,
    )
  }
  // pre-facelift 405: black ribbed panel across the boot face between the tail lamps
  panel(-0.47, 0.47, 0.735, 0.875, 0.0015, C.black, parts.trim, true, 3)
  for (const y of [0.752, 0.772, 0.792, 0.812, 0.832, 0.852]) {
    const xs = seq(-0.455, 0.455, 10)
    parts.trim.grid(
      [xs.map((x) => [x, y - 0.007, rearZ(x) + 0.004]), xs.map((x) => [x, y + 0.007, rearZ(x) + 0.004])],
      C.rib,
      true,
    )
  }
  // blank plate holder above the bumper (rear label plane z = 2.221 at y = 0.655)
  parts.trim.box(C.plastic, 0, 0.655, 2.158, 0.55, 0.15, 0.04)
  parts.trim.box(0xaeb4b9, 0, 0.655, 2.18, 0.522, 0.122, 0.01)
  parts.trim.box(C.steel, 0, 0.655 + 0.064, 2.187, 0.524, 0.007, 0.003)
  parts.trim.box(C.steel, 0, 0.655 - 0.064, 2.187, 0.524, 0.007, 0.003)
  for (const s of [-1, 1]) parts.chrome.box(C.steel, s * 0.23, 0.655, 2.189, 0.014, 0.014, 0.006)
  // boot lid shut lines on the rear face and a soft lid lip above the lamps
  strip(
    parts.trim,
    C.seal,
    pts(seq(-0.52, 0.52, 10), (x) => [x, 0.892, rearZ(x) + 0.002]),
    0.006,
    0.002,
  )
  for (const s of [-1, 1]) {
    strip(
      parts.trim,
      C.seal,
      pts(seq(0.892, 0.978, 4), (y) => [s * 0.52, y, rearZ(s * 0.52) + 0.001]),
      0.006,
      0.002,
      'z',
    )
  }
  strip(
    parts.trim,
    C.seal,
    pts(seq(-0.54, 0.54, 10), (x) => [x, 0.728, rearZ(x) + 0.002]),
    0.005,
    0.002,
  )
}

function addTrunk(parts, color) {
  const us = [-1, -0.92, -0.8, -0.64, -0.48, -0.3, -0.12, 0.12, 0.3, 0.48, 0.64, 0.8, 0.92, 1]
  const rows = []
  // short high boot lid: flat deck, a gentle crease and a short trailing lip
  const stations = [
    [1.5, 0, 0],
    [1.58, 0.004, 0],
    [1.68, 0.01, 0],
    [1.8, 0.018, 0.003],
    [1.88, 0.022, 0.011],
    [1.94, 0.026, 0.006],
    [2.0, 0.044, 0],
    [2.06, 0.07, -0.004],
  ]
  for (const [z, roll, ridge] of stations) {
    const xw = z <= 2.06 ? topRowX(z) : lerp(topRowX(2.06), XFR, (z - 2.06) / 0.1)
    rows.push(
      us.map((u) => {
        const x = u * xw
        const y =
          deckY(min(z, 1.99)) -
          (deckY(min(z, 1.99)) - shoulderY(z)) * abs(u) ** 3 -
          roll * 0.22 +
          ridge * (1 - 0.35 * abs(u) ** 3)
        return [x, y, z, 1 - 0.08 * sstep(0.6, 1, abs(u))]
      }),
    )
  }
  // roll over the rear edge onto the rear face top
  for (const [t, drop] of [
    [0.35, 0.006],
    [0.72, 0.016],
    [1, 0.03],
  ]) {
    rows.push(
      us.map((u) => {
        const x = u * lerp(topRowX(2.09), XFR, t)
        const z = lerp(2.09, rearZ(x), t)
        const y = deckY(2.09) - (deckY(2.09) - shoulderY(2.09)) * abs(u) ** 3 - drop * 2.2
        return [x, y - 0.02 * t, z]
      }),
    )
  }
  parts.paint.grid(rows, color, true, (r, c, p) => p[3] ?? 1)
  // boot lid seams on the deck: two longitudinal + one across at the glass base
  for (const s of [-1, 1]) {
    strip(
      parts.trim,
      C.seal,
      pts(seq(1.55, 2.04, 10), (z) => {
        const x = s * (topRowX(z) - 0.07)
        const u = abs(x) / topRowX(z)
        const y = deckY(z) - (deckY(z) - shoulderY(z)) * u ** 3 + 0.002
        return [x, y, z]
      }),
      0.006,
      0.002,
    )
  }
  strip(
    parts.trim,
    C.seal,
    pts(seq(-0.68, 0.68, 10), (u) => {
      const z = 1.545,
        x = u * (topRowX(z) - 0.08)
      return [x, deckY(z) - (deckY(z) - shoulderY(z)) * abs(u) ** 3 + 0.002, z]
    }),
    0.007,
    0.002,
  )
}

// ============================ greenhouse ============================
function bandPoint(z, t, s, inset = 0, bulge = 0.008) {
  const xb = topRowX(z),
    yb = shoulderY(z),
    xt = edgeX(z),
    yt = edgeY(z)
  const x = xb + (xt - xb) * t + bulge * sin(PI * t) - inset
  return [s * x, yb + (yt - yb) * t, z]
}
// quad patch in (z, t): bottom zA..zB, top zD..zC
function bandPatch(part, s, col, zA, zB, zD, zC, t0, t1, o = {}) {
  const { nu = 8, nv = 4, inset = 0, bulge = 0.008, k = 1, skip = null } = o
  const rows = []
  for (let r = 0; r <= nv; r++) {
    const v = r / nv
    const row = []
    for (let c = 0; c <= nu; c++) {
      const u = c / nu
      const zb = lerp(zA, zB, u),
        zt = lerp(zD, zC, u)
      const z = lerp(zb, zt, v)
      const t = lerp(t0, t1, v)
      const p = bandPoint(z, t, s, inset, bulge)
      row.push([p[0], p[1], p[2], k])
    }
    rows.push(row)
  }
  part.grid(rows, col, s > 0, (r, c, p) => p[3], skip)
}
function topPoint(z, u, dz = 0, dy = 0) {
  const xt = edgeX(z),
    yc = roofY(z),
    ye = edgeY(z)
  return [u * xt, yc - (yc - ye) * abs(u) ** 2.2 + dy, z + dz]
}
function topBand(part, col, zA, zB, nz, nu, o = {}) {
  const { dz = 0, dy = 0, inset = 0, k = 1, skip = null } = o
  const us = seq(-1, 1, nu)
  const rows = []
  for (let r = 0; r <= nz; r++) {
    const z = lerp(zA, zB, r / nz)
    rows.push(
      us.map((u) => {
        const p = topPoint(z, u, dz, dy)
        if (inset) {
          // pull inward along the local surface normal (approximate: down + along slope)
          const e = 0.01
          const pz = topPoint(z + e, u),
            py = topPoint(z, min(1, u + 0.02))
          const tx = py[0] - p[0],
            ty = py[1] - p[1],
            tz = 0
          const sx = 0,
            sy = pz[1] - p[1],
            sz = pz[2] - p[2]
          // normal = t × s (points outward/up when u direction is +x)
          let nx = ty * sz - tz * sy,
            ny = tz * sx - tx * sz,
            nz2 = tx * sy - ty * sx
          const l = Math.hypot(nx, ny, nz2) || 1
          nx /= l
          ny /= l
          nz2 /= l
          if (ny < 0) {
            nx = -nx
            ny = -ny
            nz2 = -nz2
          }
          p[0] -= nx * inset
          p[1] -= ny * inset
          p[2] -= nz2 * inset
        }
        return [p[0], p[1], p[2], k]
      }),
    )
  }
  part.grid(rows, col, true, (r, c, p) => p[3], skip)
}
function addCabin(parts, color) {
  const { z0, z1, z2, z3 } = GW
  for (const s of [-1, 1]) {
    // belt seal strip
    bandPatch(parts.trim, s, C.rubber, z0, z3, z0, z3, 0, 0.055, { nu: 22, nv: 1, bulge: 0.006 })
    // roof rail inner strip
    bandPatch(parts.paint, s, color, z1 - 0.08, z3 - 0.04, z1 - 0.08, z3 - 0.04, 0.955, 1, { nu: 14, nv: 1 })
    // top frame strip: black above the door glass, body colour on the pillars
    bandPatch(
      parts.trim,
      s,
      (r, c, p) => (p[2] > -0.44 && p[2] < 0.86 ? C.rubber : color),
      z1 - 0.09,
      z3 - 0.04,
      z1 - 0.09,
      z3 - 0.04,
      0.928,
      0.955,
      {
        nu: 22,
        nv: 1,
      },
    )
    // A-pillar (thin)
    bandPatch(parts.paint, s, color, z0, -0.7, z0, -0.42, 0.055, 0.928, { nu: 4, nv: 5 })
    // B-pillar (black, thin)
    bandPatch(parts.trim, s, C.black, 0.08, 0.14, 0.07, 0.125, 0.055, 0.928, { nu: 2, nv: 3 })
    // rear door frame / quarter pillar (black)
    bandPatch(parts.trim, s, C.black, 0.72, 0.79, 0.62, 0.66, 0.055, 0.928, { nu: 2, nv: 3 })
    // C-pillar
    bandPatch(parts.paint, s, color, 1.02, z3, 0.76, z2, 0.055, 0.928, { nu: 4, nv: 4 })
    // glass: front door, rear door, rear quarter (inset)
    bandPatch(parts.glass, s, C.glassLight, -0.69, 0.08, -0.42, 0.07, 0.068, 0.92, {
      nu: 6,
      nv: 3,
      inset: 0.01,
      bulge: 0.009,
    })
    bandPatch(parts.glass, s, C.glassLight, 0.14, 0.72, 0.125, 0.62, 0.068, 0.92, {
      nu: 6,
      nv: 3,
      inset: 0.01,
      bulge: 0.009,
    })
    bandPatch(parts.glass, s, C.glass, 0.79, 1.02, 0.66, 0.76, 0.068, 0.92, {
      nu: 4,
      nv: 2,
      inset: 0.01,
      bulge: 0.009,
    })
    // fine black frame lines around the glass (sharpens the window shapes)
    const frame = (pts) => strip(parts.trim, C.rubber, pts, 0.008, 0.0015, 'x')
    // (the black patch strips above already outline the glass; skip extra lines)
  }
  // roof
  topBand(parts.paint, color, z1, z2, 7, 10)
  // windscreen and rear window (glass, inset)
  topBand(parts.glass, C.glassLight, z0, z1, 6, 10, { inset: 0.009 })
  topBand(parts.glass, C.glass, z2, z3, 6, 10, { inset: 0.009 })
  // header seals
  topBand(parts.trim, C.rubber, z1 - 0.012, z1 + 0.008, 1, 6, { dy: 0.0015, dz: 0 })
  topBand(parts.trim, C.rubber, z2 - 0.01, z2 + 0.008, 1, 6, { dy: 0.0015 })
  // rear glass base seal
  topBand(parts.trim, C.rubber, z3 - 0.05, z3 + 0.004, 1, 6, { dy: 0.002 })
  // A-pillar gutters
  for (const s of [-1, 1]) {
    const line = pts(seq(z1 - 0.02, z3 - 0.01, 10), (z) => bandPoint(z, 0.975, s, -0.004, 0.006))
    strip(parts.trim, C.seal, line, 0.011, -0.002, 'x')
  }
  // cowl (black plastic) under the windscreen
  {
    const us = seq(-1, 1, 6)
    const rows = [
      us.map((u) => {
        const x = u * topRowX(z0) * 0.97
        return [x, hoodY(z0) - (hoodY(z0) - shoulderY(z0)) * 0.82 * abs(u * 0.97) ** 3 + 0.004, z0 - 0.05]
      }),
      us.map((u) => {
        const x = u * topRowX(z0) * 0.97
        return [x, hoodY(z0) - (hoodY(z0) - shoulderY(z0)) * 0.82 * abs(u * 0.97) ** 3 + 0.007, z0 - 0.012]
      }),
      us.map((u) => {
        const x = u * (edgeX(z0) - 0.02)
        return [x, roofY(z0) - 0.002, z0 + 0.02]
      }),
    ]
    parts.trim.grid(rows, C.plastic, true)
  }
  // wipers
  for (const s of [-1, 1]) {
    parts.trim.box(C.black, s * 0.17, 0.958, z0 - 0.042, 0.42, 0.014, 0.018, 0.0, 0, s * 0.05)
    parts.trim.box(C.rubber, s * 0.17, 0.964, z0 - 0.04, 0.45, 0.018, 0.011)
    parts.trim.geo(new T.CylinderGeometry(0.02, 0.026, 0.03, 6), C.black, (v) => {
      v.x += s * 0.03
      v.y += 0.962
      v.z += z0 - 0.048
      v.applyEuler(new T.Euler(0.5, 0, 0))
    })
  }
}

// ============================ lamps ============================
// path samples with x, z, nx, nz for the outer wrap; yBot/yTop functions per sample
function lampGrid(part, col, path, yBot, yTop, n, offset, flip, opts = {}) {
  const { u0 = 0, u1 = 1, v0 = 0, v1 = 1, k = 1, tSplit = null } = opts
  const rows = []
  const nv = opts.nv ?? 4
  for (let r = 0; r <= nv; r++) {
    const v = lerp(v0, v1, r / nv)
    const row = []
    for (let c = 0; c <= n; c++) {
      const s = lerp(u0, u1, c / n)
      const pt = path(s)
      const y = lerp(yBot(s), yTop(s), v)
      row.push([pt.x + pt.nx * offset, y, pt.z + pt.nz * offset, k])
    }
    rows.push(row)
  }
  part.grid(rows, col, flip, (r, c, p) => p[3])
  return rows
}
function pathSampler(list) {
  // list of {x,z,nx,nz}; returns sampler(s) by arc length, plus sAtX helper
  const acc = [0]
  for (let i = 1; i < list.length; i++)
    acc.push(acc[i - 1] + Math.hypot(list[i].x - list[i - 1].x, list[i].z - list[i - 1].z))
  const total = acc[acc.length - 1]
  const fn = (s) => {
    const d = clamp(s) * total
    let i = 0
    while (i < acc.length - 2 && acc[i + 1] < d) i++
    const t = (d - acc[i]) / (acc[i + 1] - acc[i] || 1)
    const a = list[i],
      b = list[i + 1]
    return {
      x: lerp(a.x, b.x, t),
      z: lerp(a.z, b.z, t),
      nx: lerp(a.nx, b.nx, t),
      nz: lerp(a.nz, b.nz, t),
    }
  }
  fn.total = total
  fn.acc = acc
  fn.list = list
  fn.sAt = (pred) => {
    // find s where the contour point satisfies pred => interpolate by arc length using dense sampling
    let best = 0,
      bd = 1e9
    for (let i = 0; i <= 400; i++) {
      const s = i / 400
      const p = fn(s)
      const d = pred(p)
      if (d < bd) {
        bd = d
        best = s
      }
    }
    return best
  }
  return fn
}
function sOfX(path, x) {
  return path.sAt((p) => abs(p.x - x) + (p.nz < -0.3 || p.nz > 0.3 ? 0 : 0))
}

function addHeadLamps(parts, lit, lens, blink) {
  // 405: wide rectangular lamp beside the slim grille, flush under the hood line, wrapping the corner.
  const list = []
  const nf = 5
  for (let i = 0; i <= nf; i++) {
    const x = lerp(0.37, XFF, i / nf)
    const u = x / XFF
    const d = (2 * BOWF * u) / XFF
    const l = Math.hypot(d, 1)
    list.push({ x, z: faceZ(x), nx: d / l, nz: -1 / l })
  }
  for (let i = 1; i <= 5; i++) {
    const a = (i / 5) * (PI / 2)
    list.push({ x: XFF + RCF * sin(a), z: ZFC + RCF * (1 - cos(a)), nx: sin(a), nz: -cos(a) })
  }
  const za = ZFC + RCF
  for (let i = 1; i <= 3; i++) {
    const z = lerp(za, za - 0.08, i / 3)
    list.push({ x: xMax(z), z, nx: 1, nz: 0 })
  }
  const path = pathSampler(list)
  const sCorner0 = path.acc[nf] / path.total
  const sCorner1 = path.acc[nf + 5] / path.total
  // Nearly flat top and bottom: a broad rectangular lens sitting flush under the hood line.
  const yBot = (s) => {
    if (s <= sCorner0) return lerp(0.703, 0.712, s / sCorner0)
    if (s <= sCorner1) return lerp(0.712, 0.722, (s - sCorner0) / (sCorner1 - sCorner0))
    return lerp(0.722, 0.728, (s - sCorner1) / (1 - sCorner1))
  }
  const yTop = (s) => {
    if (s <= sCorner0) return lerp(0.787, 0.796, s / sCorner0)
    if (s <= sCorner1) return lerp(0.796, 0.8, (s - sCorner0) / (sCorner1 - sCorner0))
    return lerp(0.8, 0.804, (s - sCorner1) / (1 - sCorner1))
  }
  for (const sgn of [-1, 1]) {
    const wrapped = (s) => {
      const p = path(s)
      return { x: p.x * sgn, z: p.z, nx: p.nx * sgn, nz: p.nz }
    }
    const chamber = (s0, s1, v0, v1, offset, col, part = lit, n = 6) => {
      const rows = []
      for (let r = 0; r <= 1; r++) {
        const row = []
        for (let c = 0; c <= n; c++) {
          const s = lerp(s0, s1, c / n), p = wrapped(s)
          const y = lerp(yBot(s), yTop(s), lerp(v0, v1, r))
          row.push([p.x + p.nx * offset, y, p.z + p.nz * offset])
        }
        rows.push(row)
      }
      part.grid(rows, col, sgn > 0)
    }
    // black housing and dark bezel
    lampGrid(parts.trim, C.black, wrapped, (s) => yBot(s) - 0.005, (s) => yTop(s) + 0.005, 10, 0.0015, sgn > 0, { nv: 1 })
    lampGrid(parts.trim, C.plastic, wrapped, (s) => yBot(s) + 0.007, (s) => yTop(s) - 0.007, 10, 0.003, sgn > 0, { nv: 1 })
    // rectangular reflector field, split into two cells by a black vertical divider
    chamber(0.02, sCorner0 * 0.56, 0.1, 0.9, 0.0045, 0xaebac2, lit, 5)
    chamber(sCorner0 * 0.6, sCorner0 * 0.84, 0.1, 0.9, 0.0045, 0x8e9aa4, lit, 4)
    chamber(0.05, sCorner0 * 0.5, 0.22, 0.72, 0.0052, C.reflector, lit, 4)
    const sMid = sOfX(path, 0.53)
    lampGrid(parts.trim, C.black, wrapped, (s) => yBot(s) + 0.014, (s) => yTop(s) - 0.014, 1, 0.006, sgn > 0, {
      u0: sMid - 0.005,
      u1: sMid + 0.005,
      nv: 1,
    })
    // warm position strip along the bottom of the lens
    chamber(0.04, sCorner0 * 0.82, 0.1, 0.2, 0.0062, C.lampWarm, lit, 6)
    // amber corner chamber and rib
    chamber(sCorner0 * 0.86, 0.985, 0.1, 0.9, 0.005, C.amberOff, lit, 4)
    chamber(sCorner0 * 0.87, 0.975, 0.42, 0.56, 0.0058, C.amberRib, lit, 3)
    chamber(sCorner0 * 0.84, sCorner0 * 0.86, 0.12, 0.88, 0.0052, C.black, parts.trim, 1)
    if (blink)
      lampGrid(blink, 0xffa326, wrapped, (s) => yBot(s) + 0.013, (s) => yTop(s) - 0.013, 4, 0.0088, sgn > 0, {
        u0: sCorner0 * 0.86,
        u1: 0.985,
        nv: 1,
      })
    // clear fluted outer lens
    lampGrid(lens, 0xd9e3ea, wrapped, (s) => yBot(s) + 0.004, (s) => yTop(s) - 0.004, 10, 0.0125, sgn > 0, {
      u0: 0.008,
      u1: 0.992,
      nv: 2,
    })
  }
}

function addTailLamps(parts, lit, lens, stop, reverse, blink) {
  // 405: wide rectangular tail lamps on the rear corners, wrapping the quarter.
  const XL = 0.47
  const outerList = []
  for (let i = 0; i <= 4; i++) {
    const x = lerp(XL, XFR, i / 4)
    const u = x / XFR
    const d = (-2 * BOWR * u) / XFR
    const l = Math.hypot(d, 1)
    outerList.push({ x, z: rearZ(x), nx: d / l, nz: 1 / l })
  }
  for (let i = 1; i <= 5; i++) {
    const a = (i / 5) * (PI / 2)
    outerList.push({ x: XFR + RCR * sin(a), z: ZRC - RCR + RCR * cos(a), nx: sin(a), nz: cos(a) })
  }
  {
    const za = ZRC - RCR
    for (let i = 1; i <= 3; i++) {
      const z = lerp(za, za - 0.06, i / 3)
      outerList.push({ x: xMax(z), z, nx: 1, nz: 0 })
    }
  }
  const oPath = pathSampler(outerList)
  const oFace = oPath.acc[4] / oPath.total
  const oCorner = oPath.acc[10] / oPath.total
  // Rectangular section, tapering slightly where it wraps onto the quarter.
  const oBot = (s) => {
    if (s <= oFace) return lerp(0.748, 0.746, s / oFace)
    if (s <= oCorner) return lerp(0.746, 0.74, (s - oFace) / (oCorner - oFace))
    return lerp(0.74, 0.756, (s - oCorner) / (1 - oCorner))
  }
  const oTop = (s) => {
    if (s <= oFace) return lerp(0.878, 0.882, s / oFace)
    if (s <= oCorner) return lerp(0.882, 0.876, (s - oFace) / (oCorner - oFace))
    return lerp(0.876, 0.848, (s - oCorner) / (1 - oCorner))
  }
  for (const sgn of [-1, 1]) {
    const wrap = (s) => {
      const p = oPath(s)
      return { x: p.x * sgn, z: p.z, nx: p.nx * sgn, nz: p.nz }
    }
    const flip = sgn < 0
    const band = (part, col, u0, u1, v0, v1, offset, n = 8, nv = 1) => {
      const rows = []
      for (let r = 0; r <= nv; r++) {
        const row = []
        for (let c = 0; c <= n; c++) {
          const s = lerp(u0, u1, c / n), p = wrap(s)
          const y = lerp(oBot(s), oTop(s), lerp(v0, v1, r / nv))
          row.push([p.x + p.nx * offset, y, p.z + p.nz * offset])
        }
        rows.push(row)
      }
      part.grid(rows, col, flip)
    }
    // black bezel and deep red lens field
    band(parts.trim, C.black, 0, 1, -0.04, 1.04, 0.0015, 10, 1)
    band(lit, C.tail, 0.01, 0.99, 0.05, 0.95, 0.004, 10, 1)
    if (stop) band(stop, 0xff2a20, 0.01, 0.99, 0.05, 0.95, 0.0048, 8, 1)
    // thicker red bands above and below the clear window
    band(lit, C.tailGrid, 0.04, oFace * 0.98, 0.7, 0.82, 0.0052, 5, 1)
    band(lit, C.tailGrid, 0.04, oFace * 0.98, 0.14, 0.24, 0.0052, 5, 1)
    // clear reverse window on the face section
    band(lit, C.clearBack, 0.05, oFace * 0.62, 0.28, 0.64, 0.006, 4, 1)
    band(lit, C.clearRib, 0.06, oFace * 0.6, 42 / 100, 0.5, 0.0066, 3, 1)
    if (reverse) band(reverse, 0xfff8e0, 0.07, oFace * 0.6, 0.3, 0.62, 0.0072, 3, 1)
    // amber hazard / indicator area on the wrapped lower outer half
    const au0 = lerp(oFace, 1, 0.06), au1 = 0.97
    band(lit, C.amberOff, au0, au1, 0.1, 0.42, 0.006, 5, 1)
    band(lit, C.amberRib, au0, au1, 0.22, 0.3, 0.0066, 4, 1)
    if (blink) band(blink, 0xffa326, au0 + 0.01, au1 - 0.01, 0.11, 0.41, 0.0076, 4, 1)
    // dark red outer lens
    lampGrid(lens, 0xa8463e, wrap, (s) => oBot(s) + 0.003, (s) => oTop(s) - 0.003, 10, 0.011, flip, {
      u0: 0.006,
      u1: 0.994,
      nv: 1,
    })
  }
}

// ============================ details ============================
function addDetails(parts, color, lit, sgnParts) {
  const PT = parts.paint,
    TR = parts.trim,
    CH = parts.chrome
  // ---- mirrors: plain black plastic housings on the doors ----
  for (const s of [-1, 1]) {
    const mz = -0.66,
      my = 0.975,
      mx = sideX(mz, min(my, shoulderY(mz) - 0.01))
    blob(TR, C.black, s * (mx + 0.004), my, mz, 0.042, 0.045, 0.068, 0.7, 8, 4) // footing on the door
    blob(TR, C.black, s * (mx + 0.034), my + 0.012, mz, 0.05, 0.028, 0.062, 0.7, 8, 3) // arm
    blob(TR, C.black, s * (mx + 0.047), my + 0.035, mz + 0.015, 0.078, 0.05, 0.075, 0.55, 8, 4, 1, new _Euler(0, s * -0.1, 0))
    // mirror glass on the rear face
    const g = []
    for (let r = 0; r <= 1; r++) {
      const row = []
      for (let c = 0; c <= 3; c++) {
        row.push([s * (mx + 0.015 + c * 0.022), my + 0.017 + r * 0.034, mz + 0.088 + r * 0.004 + c * 0.004])
      }
      g.push(row)
    }
    parts.glass.grid(g, C.mirror, s < 0, 1)
  }
  // ---- door handles: simple black plastic pulls ----
  for (const s of [-1, 1]) {
    for (const [z0, z1] of [
      [-0.3, -0.16],
      [0.38, 0.52],
    ]) {
      const zc = (z0 + z1) / 2,
        yc = shoulderY(zc) - 0.075
      const x = sideX(zc, yc)
      // dark recess
      TR.box(C.seal, s * (x + 0.004), yc - 0.026, zc, 0.009, 0.058, z1 - z0 + 0.032, 0, 0, 0, 0.85)
      // small black pull handle
      blob(TR, C.plasticHi, s * (x + 0.015), yc, zc, 0.018, 0.016, (z1 - z0) / 2 - 0.01, 0.55, 8, 3)
      // small dark key cylinder on the front door handle
      if (z0 < 0) TR.box(C.darkSteel, s * (x + 0.018), yc - 0.004, z1 + 0.043, 0.012, 0.025, 0.025, 0, 0, 0)
    }
  }
  // ---- black side mouldings, seams, repeater, fuel door ----
  for (const s of [-1, 1]) {
    // thin black plastic rubbing strip between the wheel arches with a fine satin edge
    {
      const zs = seq(-1.0, 0.9, 14)
      const rows = [0.548, 0.566, 0.584].map((y, ri) =>
        zs.map((z) => {
          const x = sideX(z, y) + (ri === 1 ? 0.012 : 0.006)
          return [s * x, y, z]
        }),
      )
      TR.grid(rows, C.plastic, s < 0, (r, c, p) => (r === 0 ? 0.82 : 1.04))
      // shadow line under the strip and a fine satin line along its top edge
      strip(TR, C.seal, pts(zs, (z) => [s * (sideX(z, 0.543) + 0.001), 0.543, z]), 0.004, 0, 'x')
      strip(CH, C.steel, pts(zs, (z) => [s * (sideX(z, 0.59) + 0.011), 0.59, z]), 0.0042, 0, 'x')
    }
    // door shut lines
    for (const z of [-0.7, 0.11, 0.78]) {
      const ys = seq(0.245, shoulderY(z) - 0.012, 10)
      strip(TR, C.seal, pts(ys, (y) => [s * (sideX(z, y) + 0.0015), y, z]), 0.0045, 0, 'x')
    }
    // side repeater on the front wing
    {
      const z = -0.96,
        y = 0.79
      const x = sideX(z, y)
      TR.box(C.black, s * (x + 0.002), y, z, 0.01, 0.03, 0.06)
      lit.box(0xffb347, s * (x + 0.008), y, z, 0.008, 0.018, 0.045)
    }
  }
  // fuel filler door on the right rear quarter, ahead of the rear arch
  {
    const s = 1,
      zc = 0.95,
      yc = 0.86,
      hw = 0.06,
      hh = 0.042
    const rows = []
    for (let r = 0; r <= 2; r++) {
      const row = []
      for (let c = 0; c <= 3; c++) {
        const z = zc + lerp(-hw, hw, c / 3),
          y = yc + lerp(-hh, hh, r / 2)
        row.push([s * (sideX(z, y) + 0.0045), y, z])
      }
      rows.push(row)
    }
    PT.grid(rows, color, false)
    // seam around the door
    const loop = []
    for (const t of seq(0, 1, 4)) loop.push([zc - hw + t * 2 * hw, yc - hh])
    for (const t of seq(0, 1, 3)) loop.push([zc + hw, yc - hh + t * 2 * hh])
    for (const t of seq(0, 1, 4)) loop.push([zc + hw - t * 2 * hw, yc + hh])
    for (const t of seq(0, 1, 3)) loop.push([zc - hw, yc + hh - t * 2 * hh])
    strip(TR, C.seal, pts(loop, ([z, y]) => [s * (sideX(z, y) + 0.0015), y, z]), 0.004, 0, 'x')
  }
  // ---- aerial on the right front wing near the cowl (405 position) ----
  {
    const az = -0.93,
      ax = sideX(az, 0.9) - 0.035,
      ay = hoodY(az)
    TR.geo(new T.CylinderGeometry(0.012, 0.017, 0.03, 6), C.black, (v) => {
      v.x += ax
      v.y += ay + 0.012
      v.z += az
    })
    TR.geo(new T.CylinderGeometry(0.003, 0.006, 0.52, 5), C.black, (v) => {
      v.y += 0.26
      v.applyEuler(new _Euler(0.32, 0, 0))
      v.x += ax
      v.y += ay + 0.02
      v.z += az
    })
  }
  // ---- exhaust ----
  {
    const x = -0.42,
      y = 0.235,
      z = 2.11
    CH.geo(new T.CylinderGeometry(0.026, 0.03, 0.12, 8, 1, true), C.chrome, (v) => {
      v.applyEuler(new _Euler(PI / 2, 0, 0))
      v.x += x
      v.y += y
      v.z += z + 0.03
    })
    TR.geo(new T.CylinderGeometry(0.024, 0.024, 0.01, 8), C.under, (v) => {
      v.applyEuler(new _Euler(PI / 2, 0, 0))
      v.x += x
      v.y += y
      v.z += z + 0.09
    })
  }
  // ---- underbody floor and wheel house liners ----
  {
    const zs = [-2.1, -1.82, -1.0, 1.0, 1.82, 2.1],
      xs = [-0.76, 0, 0.76]
    TR.grid(
      zs.map((z) => xs.map((x) => [x, 0.19, z])),
      C.under,
      true,
    )
    for (const s of [-1, 1]) {
      for (const a of [AXF, AXR]) {
        const th0 = Math.acos(archHalf / ARCH) - 0.02
        const rows = []
        for (let i = 0; i <= 8; i++) {
          const th = lerp(PI - th0, th0, i / 8)
          rows.push([
            [s * 0.56, WR + (ARCH - 0.004) * sin(th), a + (ARCH - 0.004) * cos(th)],
            [s * 0.78, WR + (ARCH - 0.004) * sin(th), a + (ARCH - 0.004) * cos(th)],
            [s * 0.82, WR + (ARCH + 0.004) * sin(th), a + (ARCH + 0.004) * cos(th)],
          ])
        }
        TR.grid(rows, C.under, s > 0)
        TR.grid(rows, C.under, s < 0)
      }
    }
  }
}

// ============================ interior ============================
function addInterior(parts, lit) {
  const I = parts.interior
  const rot = (x) => new T.Euler(x, 0, 0)
  // front seats with separate headrests (leaning back)
  for (const s of [-1, 1]) {
    blob(I, C.fabric, s * 0.34, 0.64, -0.1, 0.21, 0.10, 0.24, 0.55, 8, 4)
    blob(I, C.leather, s * 0.34, 0.665, -0.1, 0.215, 0.06, 0.11, 0.55, 8, 3, 0.92)
    blob(I, C.fabric, s * 0.34, 0.90, 0.095, 0.205, 0.27, 0.075, 0.55, 8, 4, 1, rot(0.2))
    blob(I, C.leather, s * 0.34, 0.91, 0.12, 0.18, 0.21, 0.045, 0.55, 8, 3, 0.92, rot(0.2))
    for (const d of [-0.055, 0.055]) I.box(C.steel, s * 0.34 + d, 1.115, 0.18, 0.014, 0.09, 0.014, 0.16)
    blob(I, C.fabric, s * 0.34, 1.165, 0.215, 0.10, 0.075, 0.05, 0.6, 8, 3, 1, rot(0.16))
  }
  // rear bench and two headrests
  blob(I, C.fabric, 0, 0.64, 0.86, 0.55, 0.10, 0.24, 0.5, 10, 3)
  blob(I, C.fabric, 0, 0.9, 1.06, 0.55, 0.27, 0.08, 0.5, 10, 3, 1, rot(0.24))
  for (const x of [-0.4, 0.4]) blob(I, C.fabric, x, 1.15, 1.2, 0.095, 0.07, 0.048, 0.6, 8, 3, 1, rot(0.2))
  // parcel shelf
  {
    const xs = seq(-0.68, 0.68, 4)
    I.grid(
      [xs.map((x) => [x, 1.005, 1.15]), xs.map((x) => [x, 1.0, 1.32]), xs.map((x) => [x, 1.02, 1.47])],
      C.carpet,
      true,
    )
  }
  // dashboard: curved upper pad, centre stack and lower console
  {
    const xs = seq(-0.72, 0.72, 8)
    const prof = [
      [-0.85, 0.925, 0.955],
      [-0.805, 0.945, 0.96],
      [-0.725, 0.945, 0.925],
      [-0.635, 0.925, 0.885],
      [-0.565, 0.89, 0.85],
      [-0.525, 0.825, 0.79],
      [-0.5, 0.69, 0.71],
    ]
    const rows = prof.map(([z, y, yEdge]) =>
      xs.map((u) => {
        const yy = y - (y - yEdge) * (abs(u) / 0.72) ** 2 * 0.32
        return [u, yy, z - 0.035 * (abs(u) / 0.72) ** 2]
      }),
    )
    I.grid(rows, C.dash, true)
    blob(I, C.dashHi, 0, 0.95, -0.7, 0.58, 0.023, 0.095, 0.45, 10, 3)
    // binnacle and two instrument dials
    blob(I, C.dashHi, -0.34, 0.952, -0.57, 0.17, 0.05, 0.075, 0.6, 8, 3)
    for (const x of [-0.395, -0.285]) {
      I.geo(new T.CylinderGeometry(0.046, 0.046, 0.012, 8), C.steel, (v) => {
        v.applyEuler(new T.Euler(PI / 2, 0, 0))
        v.x += x
        v.y += 0.952
        v.z += -0.532
      })
      I.geo(new T.CylinderGeometry(0.039, 0.039, 0.008, 8), C.under, (v) => {
        v.applyEuler(new T.Euler(PI / 2, 0, 0))
        v.x += x
        v.y += 0.952
        v.z += -0.523
      })
    }
    // central stack: radio above heater controls (simple 405 GL dash)
    I.box(C.dashHi, 0, 0.812, -0.52, 0.23, 0.19, 0.05)
    I.box(C.dash, 0, 0.86, -0.49, 0.18, 0.052, 0.012)
    I.box(C.glassLight, 0, 0.862, -0.483, 0.09, 0.026, 0.006)
    for (const x of [-0.066, -0.052, 0.052, 0.066]) I.box(C.dashHi, x, 0.861, -0.483, 0.008, 0.016, 0.006)
    I.box(C.dash, 0, 0.772, -0.489, 0.18, 0.07, 0.012)
    for (const x of [-0.06, 0, 0.06]) {
      I.geo(new T.CylinderGeometry(0.016, 0.016, 0.012, 8), C.steel, (v) => {
        v.applyEuler(new T.Euler(PI / 2, 0, 0))
        v.x += x
        v.y += 0.772
        v.z += -0.48
      })
      I.box(C.dashHi, x, 0.772, -0.472, 0.006, 0.02, 0.004)
    }
    // lower dash and centre tunnel
    I.box(C.dash, 0, 0.52, -0.34, 1.3, 0.38, 0.09)
    I.box(C.dash, 0, 0.53, 0.08, 0.18, 0.32, 0.82)
    I.box(C.dashHi, 0, 0.71, -0.15, 0.21, 0.024, 0.45)
    // manual gear lever and handbrake
    I.box(C.darkSteel, -0.02, 0.727, -0.06, 0.09, 0.008, 0.18)
    I.box(C.steel, -0.02, 0.765, -0.06, 0.02, 0.08, 0.02, -0.22)
    blob(I, C.leather, -0.02, 0.817, -0.044, 0.03, 0.038, 0.034, 0.7, 8, 3)
    I.box(C.dashHi, 0.11, 0.745, -0.03, 0.024, 0.026, 0.23, -0.38)
    blob(I, C.leather, 0.11, 0.795, 0.075, 0.028, 0.026, 0.048, 0.7, 8, 3)
  }
  // three-spoke steering wheel with a blank centre cap (left-hand drive)
  {
    const tilt = -0.4
    const cx = -0.34,
      cy = 0.90,
      cz = -0.44
    const rotM = new T.Matrix4().makeRotationX(tilt)
    const at = (v) => {
      v.applyMatrix4(rotM)
      v.x += cx
      v.y += cy
      v.z += cz
    }
    I.geo(new T.TorusGeometry(0.168, 0.0145, 4, 16), C.leather, at)
    I.geo(new T.CylinderGeometry(0.052, 0.056, 0.038, 8), C.dashHi, (v) => {
      v.applyEuler(new T.Euler(PI / 2, 0, 0))
      at(v)
    })
    I.geo(new T.CylinderGeometry(0.035, 0.035, 0.012, 8), C.steel, (v) => {
      v.applyEuler(new T.Euler(PI / 2, 0, 0))
      v.z += 0.026
      at(v)
    })
    I.geo(new T.BoxGeometry(0.125, 0.028, 0.015), C.dashHi, (v) => {
      v.x += 0.085
      v.z += 0.008
      at(v)
    })
    I.geo(new T.BoxGeometry(0.125, 0.028, 0.015), C.dashHi, (v) => {
      v.x -= 0.085
      v.z += 0.008
      at(v)
    })
    I.geo(new T.BoxGeometry(0.032, 0.115, 0.015), C.dashHi, (v) => {
      v.y -= 0.087
      v.z += 0.008
      at(v)
    })
    I.geo(new T.CylinderGeometry(0.03, 0.04, 0.2, 6), C.dash, (v) => {
      v.applyEuler(new T.Euler(PI / 2, 0, 0))
      v.z += -0.095
      at(v)
    })
  }
  // door cards + armrests
  for (const s of [-1, 1]) {
    const zs = seq(-0.8, 0.86, 4)
    const ys = [0.54, 0.7, 0.83, 0.935]
    const rows = ys.map((y) => zs.map((z) => [s * (sideX(z, y) - 0.052), y, z]))
    I.grid(rows, C.leather, s > 0, (r, c, p) => (r === 3 ? 1.22 : r === 1 ? 0.9 : 1))
    for (const zc of [-0.28, 0.44]) blob(I, C.dashHi, s * 0.72, 0.74, zc, 0.032, 0.028, 0.18, 0.6, 8, 3)
  }
  // headliner
  {
    const us = seq(-1, 1, 5)
    const rows = []
    for (const z of [GW.z1 - 0.03, 0.05, 0.4, 0.68, GW.z2 + 0.03]) {
      rows.push(
        us.map((u) => [
          u * (edgeX(z) - 0.055),
          roofY(z) - 0.07 + (roofY(z) - edgeY(z)) * 0.35 * u ** 2,
          z,
        ]),
      )
    }
    I.grid(rows, C.headliner, true)
  }
  // rear-view mirror hanging from the header
  blob(I, C.dash, 0, 1.21, -0.47, 0.1, 0.035, 0.02, 0.5, 8, 3)
  I.box(C.dash, 0, 1.26, -0.48, 0.028, 0.075, 0.028)
  // two sun visors under the headliner
  for (const s of [-1, 1]) I.box(C.headliner, s * 0.31, 1.255, -0.38, 0.32, 0.02, 0.14, -0.25, 0, s * 0.03)
  // high-mount stop lamp in the rear shelf
  lit.box(0x9a1512, 0, 1.025, 1.465, 0.34, 0.02, 0.028)
}

// ============================ wheels ============================
function wheelIntoSink(sink, side) {
  const R = RIM
  // 185/65 R14 tyre: 14-inch rim, taller and wider than the Pride's 165/65 R13
  const prof = [
    [R, -0.076],
    [0.2, -0.088],
    [0.25, -0.091],
    [0.285, -0.075],
    [0.29805, -0.05],
    [0.293, -0.032],
    [0.29805, -0.018],
    [0.29805, 0.018],
    [0.293, 0.032],
    [0.29805, 0.05],
    [0.285, 0.075],
    [0.25, 0.091],
    [0.2, 0.088],
    [R, 0.076],
  ].map(([r, a]) => new T.Vector2(r, a * side))
  // lathe about Y then rotate so the axis is X
  sink.geo(new T.LatheGeometry(prof, sink.seg ?? 16), C.rubber, (v) => {
    const x = v.y,
      y = -v.x
    v.x = x
    v.y = y
  })
  const seg = sink.seg ?? 16
  const cyl = (r0, r1, len, xc, col, segs = seg, open = true) =>
    sink.geo(new T.CylinderGeometry(r0, r1, len, segs, 1, open), col, (v) => {
      const x = v.y
      v.y = -v.x
      v.x = x * side + xc * side
    })
  // steel rim barrel, outer lip and dark brake drum
  cyl(R - 0.006, R - 0.006, 0.16, 0.0, C.darkSteel, 14)
  cyl(R + 0.003, R + 0.003, 0.02, 0.078, C.steel, 16)
  cyl(0.128, 0.128, 0.024, 0.026, C.darkSteel, 12, false)
  // 14-inch steel wheel with a full dome hubcap: stepped dish, blank centre and ten edge slots
  const cap = 0x9aa3a9
  cyl(0.152, 0.158, 0.012, 0.08, cap, 18, false)
  cyl(0.112, 0.148, 0.016, 0.09, cap, 18, false)
  cyl(0.07, 0.114, 0.012, 0.1, cap, 16, false)
  cyl(0.044, 0.071, 0.01, 0.108, cap, 14, false)
  cyl(0.03, 0.032, 0.006, 0.114, C.chrome, 10, false)
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * PI * 2 + 0.15
    // small dark vent slot around the rim of the dome cap
    sink.box(C.darkSteel, side * 0.084, 0.133 * cos(a), 0.133 * sin(a), 0.008, 0.024, 0.012, a, 0, 0)
  }
}
// adapter for the game's Batch (models.js) and for Part
function batchSink(batch) {
  const v = new T.Vector3(),
    c = new T.Color()
  return {
    seg: 16,
    geo(g, col, fn) {
      if (fn) {
        const pos = g.attributes.position
        for (let i = 0; i < pos.count; i++) {
          v.fromBufferAttribute(pos, i)
          fn(v)
          pos.setXYZ(i, v.x, v.y, v.z)
        }
        g.computeVertexNormals()
      }
      const pos = g.attributes.position,
        nor = g.attributes.normal,
        base = batch.pos.length / 3
      c.set(col)
      for (let i = 0; i < pos.count; i++) {
        batch.pos.push(pos.getX(i), pos.getY(i), pos.getZ(i))
        batch.nor.push(nor.getX(i), nor.getY(i), nor.getZ(i))
        batch.rgb.push(c.r, c.g, c.b)
      }
      if (g.index) for (const i of g.index.array) batch.idx.push(i + base)
      else for (let i = 0; i < pos.count; i++) batch.idx.push(i + base)
      g.dispose()
    },
    box(col, x, y, z, w, h, d, rx = 0, ry = 0, rz = 0) {
      batch.box(col, x, y, z, w, h, d, rx, ry, rz)
    },
  }
}
// helper used by batchSink: the transform functions in wheelIntoSink mutate their Vector3 argument in place
function fnPos(v) {
  return v
}
// The Part-side sink
function partSink(part, seg = 16) {
  return {
    seg,
    geo(g, col, fn) {
      part.geo(g, col, fn)
    },
    box(col, x, y, z, w, h, d, rx = 0, ry = 0, rz = 0) {
      part.box(col, x, y, z, w, h, d, rx, ry, rz)
    },
  }
}

// ============================ assembly ============================
function buildParts(color, o = {}) {
  const full = o.full !== false
  const dynamic = !!o.dynamic
  const parts = {
    paint: new Part(),
    trim: new Part(),
    chrome: new Part(),
    glass: new Part(),
    lens: new Part(),
    lit: new Part(),
    interior: new Part(),
  }
  const stop = dynamic ? new Part() : null
  const reverse = dynamic ? new Part() : null
  const blink = dynamic ? new Part() : null

  addSide(parts, 1, color)
  addSide(parts, -1, color)
  addHood(parts, color)
  addFrontFace(parts, color)
  addGrille(parts, color)
  addCabin(parts, color)
  addTrunk(parts, color)
  addRearFace(parts, color)
  addFrontBumper(parts, color, parts.lit, parts.lens)
  addRearBumper(parts, color, parts.lit)
  addHeadLamps(parts, parts.lit, parts.lens, blink)
  addTailLamps(parts, parts.lit, parts.lens, stop, reverse, blink)
  addDetails(parts, color, parts.lit)
  if (o.interior !== false && !o.lite) addInterior(parts, parts.lit)
  // static wheels for traffic / parked cars (player cars get separate rolling hubs)
  if (!dynamic) {
    const seg = o.lite ? 12 : 14
    for (const s of [-1, 1]) {
      for (const [axle, tx] of [
        [AXF, TF],
        [AXR, TR],
      ]) {
        const tmpT = new Part(),
          tmpC = new Part()
        wheelIntoSink(wrapTwo(partSink(tmpT, seg), partSink(tmpC, seg)), s)
        appendShift(parts.trim, tmpT, s * tx, WR, axle)
        appendShift(parts.chrome, tmpC, s * tx, WR, axle)
      }
    }
  }
  return { parts, stop, reverse, blink }
}
// wheel builder writes rubber/dark parts to the trim sink and alloy to the chrome sink
function wrapTwo(a, b) {
  return {
    seg: a.seg,
    geo(g, col, fn) {
      const chrome = col === C.alloy || col === C.chrome
      ;(chrome ? b : a).geo(g, col, fn)
    },
    box(col, x, y, z, w, h, d, rx, ry, rz) {
      const chrome = col === C.alloy || col === C.chrome
      ;(chrome ? b : a).box(col, x, y, z, w, h, d, rx, ry, rz)
    },
  }
}
function appendShift(dst, src, dx, dy, dz) {
  const base = dst.p.length / 3
  for (let i = 0; i < src.p.length; i += 3) {
    dst.p.push(src.p[i] + dx, src.p[i + 1] + dy, src.p[i + 2] + dz)
    dst.c.push(src.c[i], src.c[i + 1], src.c[i + 2])
  }
  for (const i of src.i) dst.i.push(i + base)
}

// ============================ materials ============================
const skyPatch = (mat, spec) => {
  mat.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader.replace(
      '#include <opaque_fragment>',
      `
      vec3 V = normalize(vViewPosition);
      vec3 R = inverseTransformDirection(reflect(-V, normal), viewMatrix);
      float skyline = .10 + .12*floor(4.*fract(R.x*2.3 + R.z*1.7));
      float mask = smoothstep(skyline-.05, skyline+.05, R.y);
      vec3 env = mix(vec3(.022,.028,.05), vec3(.36,.62,.95), mask);
      float strip = 1. - smoothstep(.0,.11, abs(R.y-.46));
      env += vec3(.92,.7,.42)*strip*.42;
      float fres = pow(1. - clamp(dot(normal, V), 0., 1.), 4.);
      float lum = clamp(.34 + length(reflectedLight.indirectDiffuse)*2.2 + length(ambientLightColor)*.5, .3, 1.25);
      outgoingLight += env * lum * (${spec[0]} + ${spec[1]}*fres) * ${spec[2]};
      #include <opaque_fragment>`,
    )
  }
  mat.customProgramCacheKey = () => 'p405' + spec.join('_')
  return mat
}
const paintMat = skyPatch(
  new T.MeshPhysicalMaterial({
    vertexColors: true,
    metalness: 0.42,
    roughness: 0.36,
    clearcoat: 1,
    clearcoatRoughness: 0.07,
    reflectivity: 0.6,
  }),
  ['0.085', '0.62', 'diffuseColor.rgb'],
)
const trimMat = skyPatch(
  new T.MeshStandardMaterial({ vertexColors: true, metalness: 0.22, roughness: 0.58 }),
  ['0.055', '0.22', 'vec3(1.)'],
)
const chromeMat = skyPatch(
  new T.MeshStandardMaterial({ vertexColors: true, metalness: 0.95, roughness: 0.2 }),
  ['0.42', '0.55', 'vec3(1.)'],
)
const glassMat = skyPatch(
  new T.MeshPhysicalMaterial({
    vertexColors: true,
    transparent: true,
    opacity: 0.62,
    depthWrite: false,
    metalness: 0,
    roughness: 0.06,
    clearcoat: 1,
    clearcoatRoughness: 0.04,
    side: T.DoubleSide,
  }),
  ['0.16', '0.85', 'vec3(.55,.72,.86)'],
)
const lensMat = skyPatch(
  new T.MeshPhysicalMaterial({
    vertexColors: true,
    transparent: true,
    opacity: 0.34,
    depthWrite: false,
    metalness: 0,
    roughness: 0.05,
    clearcoat: 1,
    clearcoatRoughness: 0.03,
  }),
  ['0.3', '0.9', 'vec3(1.)'],
)
const litMat = new T.MeshBasicMaterial({ vertexColors: true })
const interiorMat = new T.MeshLambertMaterial({ vertexColors: true })
export const p405Materials = { paintMat, trimMat, chromeMat, glassMat, lensMat, litMat, interiorMat }

// head/reserved marker for the shape contract with models.js
const shapeBase = {
  wheel: WR,
  axleF: AXF,
  axleB: AXR,
  belt: 0.98,
  roof: 1.406,
  back: GW.z3,
  c: GW.z2,
  pickup: false,
  soren: false,
  pride: false,
  p405: true,
  glx: false,
  hatch: false,
  hubX: [TF, TR],
}

// Build the visual car for the game (called from models.js).
export function p405(b, lights, id, color, w, len, dynamic, blinkBatch) {
  const api = { ...shapeBase }
  const { parts, stop, reverse, blink } = buildParts(color, {
    dynamic,
    interior: !!dynamic,
    lite: !dynamic,
  })
  const wheel = WR
  // The painted shell is the first direct child of the chassis so crash tests can read
  // chassis.children[0]; the proxy keeps deform() on the paint mesh only (like Soren).
  const paintGroup = { children: [] }
  const meshes = {}
  api.finish = (chassis) => {
    const add = (part, material, name, shadow = true, parent = chassis) => {
      if (!part || !part.p.length) return null
      const mesh = new T.Mesh(part.geometry(), material)
      mesh.castShadow = shadow
      mesh.receiveShadow = true
      mesh.position.y = -wheel
      parent.add(mesh)
      meshes[name] = mesh
      return mesh
    }
    const paintMesh = add(parts.paint, paintMat, 'paint', true, chassis)
    if (paintMesh) paintGroup.children.push(paintMesh)
    add(parts.trim, trimMat, 'trim')
    add(parts.chrome, chromeMat, 'chrome')
    add(parts.glass, glassMat, 'glass', false)
    add(parts.lens, lensMat, 'lens', false)
    add(parts.lit, litMat, 'lit', false)
    add(parts.interior, interiorMat, 'interior', false)
    // dynamic lamps
    const dyn = new T.Group()
    dyn.position.y = -wheel
    chassis.add(dyn)
    const mk = (part, visible) => {
      if (!part || !part.p.length) return null
      const m = new T.Mesh(part.geometry(), litMat)
      m.visible = visible
      dyn.add(m)
      return m
    }
    api.dynamic = { brake: mk(stop, false), backup: mk(reverse, false) }
    if (blinkBatch && blink.p.length) {
      const g = blink.geometry()
      const pos = g.attributes.position,
        nor = g.attributes.normal,
        col = g.attributes.color
      for (let i = 0; i < pos.count; i++) {
        blinkBatch.pos.push(pos.getX(i), pos.getY(i), pos.getZ(i))
        blinkBatch.nor.push(nor.getX(i), nor.getY(i), nor.getZ(i))
        blinkBatch.rgb.push(col.getX(i), col.getY(i), col.getZ(i))
      }
      for (const i of g.index.array) blinkBatch.idx.push(i)
      g.dispose()
    }
  }
  api.deform = (plates) => deformableTo(paintGroup, plates, w, len)
  return api
}
// Local copy of the dent deformation that touches only the painted shell.
import { deformable } from './impact.js'
function deformableTo(group, plates, w, len) {
  return deformable(group, plates, w, len)
}

// 14-inch steel wheel with dome hubcap for the game's wheel hub batch.
export function p405Wheel(parts, side) {
  wheelIntoSink(batchSink(parts), side)
}

// Geometry for offline checks and previews (no DOM, no materials).
export function p405Geometry(color, opts = {}) {
  return buildParts(color, opts)
}

// Coarse far LOD for traffic (one vertex-coloured batch mesh), sized for the 405.
export function p405Far(far, color, shape) {
  const { wheel, axleF, axleB, roof } = shape
  const dark = 0x1c1f24,
    plastic = 0x33373d,
    edge = 0xaab3b9,
    L = 2.2
  // lower body: long, low and wider than the Pride
  far.box(color, 0, 0.62, 0, 1.65, 0.62, 4.18)
  far.box(plastic, 0, 0.28, 0, 1.6, 0.18, 4.08)
  // long flat bonnet and short high boot deck
  far.face(color, [-0.78, 0.86, -2.12], [0.78, 0.86, -2.12], [0.72, 0.94, -0.84], [-0.72, 0.94, -0.84], true)
  far.face(color, [-0.72, 1.01, 1.5], [0.72, 1.01, 1.5], [0.76, 0.98, 2.17], [-0.76, 0.98, 2.17], true)
  // upright glasshouse
  far.face(color, [-0.66, 1.39, -0.34], [0.66, 1.39, -0.34], [0.67, 1.405, 0.84], [-0.67, 1.405, 0.84], true)
  far.face(0x223c4e, [-0.75, 0.94, -0.84], [0.75, 0.94, -0.84], [0.66, 1.37, -0.34], [-0.66, 1.37, -0.34], true)
  far.face(0x1b3242, [-0.67, 1.37, 0.84], [0.67, 1.37, 0.84], [0.72, 1.01, 1.5], [-0.72, 1.01, 1.5], true)
  for (const s of [-1, 1]) {
    far.face(0x1e3646, [s * 0.76, 0.94, -0.8], [s * 0.66, 1.36, -0.35], [s * 0.66, 1.36, 0.83], [s * 0.76, 0.99, 1.46], s < 0)
    // 14-inch steel wheels with pale dome hubcaps
    for (const z of [axleF, axleB]) {
      far.part('round', 0x1b1d21, s * 0.7, wheel, z, wheel * 2, 0.185, wheel * 2, 0, 0, PI / 2)
      far.part('round', edge, s * 0.72, wheel, z, wheel * 1.06, 0.02, wheel * 1.06, 0, 0, PI / 2)
    }
    // rectangular headlamp, amber corner, wide tail lamp and bulb strip
    far.box(0x1c2230, s * 0.53, 0.765, -L + 0.01, 0.3, 0.085, 0.06)
    far.box(0xe9f1f7, s * 0.53, 0.767, -L + 0.002, 0.25, 0.065, 0.045)
    far.box(0xd79425, s * 0.68, 0.75, -L + 0.012, 0.06, 0.06, 0.05)
    far.box(0x9a1512, s * 0.6, 0.815, L - 0.015, 0.3, 0.12, 0.055)
    far.box(0xff3524, s * 0.6, 0.815, L - 0.002, 0.24, 0.075, 0.03)
  }
  // wide slim dark grille with thin bright bars
  far.box(dark, 0, 0.765, -L - 0.006, 0.72, 0.058, 0.04)
  for (const y of [0.754, 0.776]) far.box(edge, 0, y, -L - 0.028, 0.64, 0.007, 0.008)
  // body-colour bumpers with a dark lower lip and blank plate holders
  far.box(color, 0, 0.44, -L - 0.014, 1.66, 0.27, 0.14)
  far.box(color, 0, 0.44, L + 0.012, 1.66, 0.26, 0.14)
  far.box(plastic, 0, 0.3, -L - 0.02, 1.62, 0.07, 0.1)
  far.box(0x9aa0a5, 0, 0.561, -L - 0.09, 0.44, 0.115, 0.02)
  far.box(0x9aa0a5, 0, 0.655, L + 0.08, 0.44, 0.115, 0.02)
  // black panel between the tail lamps on the boot face
  far.box(dark, 0, 0.805, L + 0.004, 0.88, 0.12, 0.03)
  // roof crown
  far.box(color, 0, roof - 0.02, 0.25, 1.32, 0.04, 1.16)
}
