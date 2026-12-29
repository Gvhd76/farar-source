// IKCO Samand Soren (base trim, 2007-2019, as in the 2012 silver car photos).
// Custom indexed surfaces lofted from cross-sections. Metres; x across, y up, front is -z.
// Real car: 4534 x 1720 x 1460 mm, wheelbase 2671 mm, tracks 1450/1440 mm, 185/65 R15.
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

// ---- verified real dimensions (metres) ----
export const dims = {
  length: 4.534,
  width: 1.72,
  height: 1.46,
  wheelbase: 2.671,
  trackF: 1.45,
  trackR: 1.44,
  wheelR: 0.3105, // 185/65 R15 overall radius
  rim: 0.1905,
  tyre: 0.185,
}
const AXF = -1.355,
  AXR = 1.316,
  WR = 0.3105,
  RIM = 0.1905
const TF = 0.725,
  TR = 0.72
const ARCH = 0.355,
  ROCKER = 0.192
const HW = 0.868 // half body width at the arches
const XFF = 0.69, // front face half width
  ZFC = -2.105,
  BOWF = 0.05,
  RCF = HW - XFF
const XFR = 0.7, // rear face half width
  ZRC = 2.12,
  BOWR = 0.05,
  RCR = HW - XFR
const GW = { z0: -0.88, z1: -0.1, z2: 0.95, z3: 1.57 }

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
const shoulderY = spline([
  [-2.105, 0.834],
  [-1.9, 0.862],
  [-1.6, 0.892],
  [-1.3, 0.918],
  [-1.05, 0.944],
  [-0.88, 0.966],
  [-0.5, 0.986],
  [0, 1.0],
  [0.5, 1.01],
  [1.0, 1.018],
  [1.3, 1.028],
  [1.57, 1.04],
  [1.75, 1.046],
  [1.95, 1.038],
  [2.12, 1.016],
])
const hoodY = spline([
  [-2.16, 0.852],
  [-2.105, 0.862],
  [-1.9, 0.888],
  [-1.6, 0.916],
  [-1.3, 0.94],
  [-1.05, 0.966],
  [-0.88, 0.986],
])
const deckY = spline([
  [1.57, 1.07],
  [1.66, 1.063],
  [1.9, 1.052],
  [2.03, 1.044],
  [2.12, 1.025],
])
// Cabin centreline (windscreen, roof, rear glass).
const roofY = spline([
  [-0.88, 0.994],
  [-0.7, 1.096],
  [-0.45, 1.238],
  [-0.22, 1.366],
  [-0.1, 1.428],
  [0.1, 1.452],
  [0.4, 1.46],
  [0.65, 1.452],
  [0.8, 1.442],
  [0.95, 1.414],
  [1.12, 1.305],
  [1.3, 1.19],
  [1.45, 1.105],
  [1.57, 1.07],
])
// Half width of the top band (roof edge / A-pillar / C-pillar inner edge).
const edgeX = spline([
  [-0.88, 0.75],
  [-0.55, 0.698],
  [-0.22, 0.656],
  [-0.1, 0.644],
  [0.2, 0.662],
  [0.55, 0.666],
  [0.8, 0.645],
  [0.95, 0.622],
  [1.2, 0.665],
  [1.4, 0.705],
  [1.57, 0.73],
])
// Height of the roof edge line (window tops / glass side edges).
const edgeY = spline([
  [-0.88, 0.986],
  [-0.7, 1.084],
  [-0.45, 1.224],
  [-0.22, 1.35],
  [-0.1, 1.398],
  [0.2, 1.42],
  [0.55, 1.422],
  [0.8, 1.402],
  [0.95, 1.372],
  [1.15, 1.26],
  [1.37, 1.13],
  [1.57, 1.045],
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
  for (const v of seq(-2.1, 2.12, 30)) zs.add(+v.toFixed(4))
  for (const a of [AXF, AXR]) {
    const th0 = Math.acos(archHalf / ARCH)
    for (let i = 0; i <= 20; i++) {
      const th = lerp(PI - th0, th0, i / 20)
      zs.add(+(a + ARCH * cos(th)).toFixed(4))
    }
  }
  for (const v of [-1.95, -1.72, -0.84, -0.44, 0.29, 1.0, 1.7, 1.952, 2.0, 2.06]) zs.add(v)
  const list = [...zs].filter((z) => z >= -2.1 && z <= 2.12).sort((a, b) => a - b)
  const ts = [0, 0.05, 0.13, 0.24, 0.37, 0.51, 0.65, 0.78, 0.89, 0.965, 1]
  const rows = list.map((z) => {
    const yl = sideLow(z),
      yt = shoulderY(z),
      inArch = yl > ROCKER + 0.0005
    return ts.map((t) => {
      const y = yl + (yt - yl) * t
      let x = sideX(z, y)
      if (t === 0 && inArch) x -= 0.024 // rolled arch lip
      const k = 1 - 0.3 * sstep(0.42, 0.12, y) - 0.14 * sstep(0.55, 0.0, abs(z) - 1.62)
      return [s * x, y, z, k]
    })
  })
  parts.paint.grid(rows, color, s < 0, (r, c, p) => p[3])
  return list
}

function addHood(parts, color) {
  const zs = seq(ZFC, -0.878, 14)
  const us = [-1, -0.88, -0.72, -0.58, -0.5, -0.44, -0.38, -0.3, -0.18, 0, 0.18, 0.3, 0.38, 0.44, 0.5, 0.58, 0.72, 0.88, 1]
  const rows = zs.map((z) => {
    const yc = hoodY(z),
      cr = yc - shoulderY(z),
      xw = topRowX(z)
    return us.map((u) => {
      const x = u * xw
      // Two hood creases run from the cowl to the grille and converge slightly forward.
      const cx = lerp(0.355, 0.505, clamp((z + 2.105) / 1.225))
      const ridge =
        (0.011 * exp(-(((abs(x) - cx) / 0.032) ** 2)) -
          0.003 * exp(-(((abs(x) - cx - 0.075) / 0.05) ** 2))) *
        (1 - sstep(0.88, 1, abs(u)))
      const y = yc - cr * abs(u) ** 2.3 + ridge
      return [x, y, z, 1 - 0.1 * sstep(0.6, 1, abs(u))]
    })
  })
  parts.paint.grid(rows, color, true, (r, c, p) => p[3])
  // hood shut line across the cowl and along both fenders
  for (const s of [-1, 1]) {
    const line = pts(seq(-2.06, -0.9, 14), (z) => {
      const xw = topRowX(z) * 0.955
      const y = hoodY(z) - (hoodY(z) - shoulderY(z)) * 0.955 ** 2.3 + 0.002
      return [s * xw, y, z]
    })
    strip(parts.trim, C.seal, line, 0.012, 0.003)
  }
  strip(
    parts.trim,
    C.seal,
    pts(seq(-0.86, 0.86, 14), (u) => {
      const z = -0.884
      const xw = topRowX(z),
        cr = hoodY(z) - shoulderY(z)
      return [u * xw * 0.93, hoodY(z) - cr * abs(u * 0.93) ** 2.3 + 0.002, z + 0.014]
    }),
    0.014,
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
  hoodY(ZFC) - (hoodY(ZFC) - shoulderY(ZFC)) * min(1, (abs(u) * XFF) / topRowX(ZFC)) ** 2.3
const GRILLE = { top: 0.846, bot: 0.704, hwTop: 0.395, hwBot: 0.34 }
const gwAt = (y) => lerp(GRILLE.hwBot, GRILLE.hwTop, clamp((y - GRILLE.bot) / (GRILLE.top - GRILLE.bot)))
function addFrontFace(parts, color) {
  const us = seq(-1, 1, 32)
  const vs = seq(0, 1, 11)
  const rows = vs.map((v) =>
    us.map((u) => {
      const x = u * XFF
      const yt = faceTop(u)
      const y = lerp(yt, 0.575, v)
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
function addGrille(parts) {
  const { top, bot, hwTop, hwBot } = GRILLE
  // Soren Plus: wide, shallow trapezoid with rounded corners, chrome surround and three chrome bars.
  const loop = roundPoly(
    [
      [-(hwTop - 0.025), top],
      [hwTop - 0.025, top],
      [hwTop, top - 0.03],
      [hwBot, bot + 0.03],
      [hwBot - 0.03, bot],
      [-(hwBot - 0.03), bot],
      [-hwBot, bot + 0.03],
      [-hwTop, top - 0.03],
    ],
    0.022,
    3,
  )
  // internal face depth used to place bars and backing
  const zAt = (x, y, dz) => faceZ(x) + 0.02 + dz
  // chrome surround: profiled ring
  const prof = [
    [0.034, -0.004],
    [0.031, -0.018],
    [0.02, -0.03],
    [0.0, -0.032],
    [-0.014, -0.024],
    [-0.018, 0.02],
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
    for (const f of [0.02, 0.5, 0.985]) {
      const row = []
      for (let i = 0; i <= loop.length; i++) {
        const p = loop[i % loop.length]
        const x = p[0] * f,
          y = cy + (p[1] - cy) * f
        row.push([x, y, faceZ(x) + 0.036])
      }
      back.push(row)
    }
    parts.trim.grid(back, C.under, true)
  }
  // three chrome horizontal bars over dark gaps
  for (const f of [0.2, 0.5, 0.8]) {
    const y = lerp(bot, top, f)
    const hw = gwAt(y) - 0.035
    const xs = seq(-hw, hw, 10)
    const half = f === 0.5 ? 0.009 : 0.008
    parts.chrome.grid(
      [xs.map((x) => [x, y - half, faceZ(x) + 0.03]), xs.map((x) => [x, y + half, faceZ(x) + 0.03])],
      C.chrome,
      true,
    )
  }
  // black vertical dividers behind the bars give the grille depth
  for (const x of [-0.24, -0.12, 0, 0.12, 0.24]) {
    const xs = [-0.006, 0.006].map((dx) => x + dx)
    parts.trim.grid(
      [xs.map((xx) => [xx, bot + 0.018, faceZ(xx) + 0.034]), xs.map((xx) => [xx, top - 0.018, faceZ(xx) + 0.034])],
      C.black,
      true,
    )
  }
}

// ---- plan contours (front/rear) ----
function frontPlan(sideEnd = -1.735) {
  const p = []
  const nf = 8
  for (let i = 0; i <= nf; i++) {
    const x = (i / nf) * XFF
    const u = x / XFF
    const d = (2 * BOWF * u) / XFF
    const l = Math.hypot(d, 1)
    p.push({ x, z: faceZ(x), nx: d / l, nz: -1 / l })
  }
  for (let i = 1; i <= 8; i++) {
    const a = (i / 8) * (PI / 2)
    p.push({ x: XFF + RCF * sin(a), z: ZFC + RCF * (1 - cos(a)), nx: sin(a), nz: -cos(a) })
  }
  const z0 = ZFC + RCF
  for (let i = 1; i <= 6; i++) {
    const z = lerp(z0, sideEnd, i / 6)
    p.push({ x: xMax(z), z, nx: 1, nz: 0 })
  }
  return p
}
function rearPlan(sideEnd = 1.735) {
  const p = []
  const nf = 8
  for (let i = 0; i <= nf; i++) {
    const x = (i / nf) * XFR
    const u = x / XFR
    const d = (-2 * BOWR * u) / XFR
    const l = Math.hypot(d, 1)
    p.push({ x, z: rearZ(x), nx: d / l, nz: 1 / l })
  }
  for (let i = 1; i <= 8; i++) {
    const a = (i / 8) * (PI / 2)
    p.push({ x: XFR + RCR * sin(a), z: ZRC - RCR + RCR * cos(a), nx: sin(a), nz: cos(a) })
  }
  const z0 = ZRC - RCR
  for (let i = 1; i <= 6; i++) {
    const z = lerp(z0, sideEnd, i / 6)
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
  [0, 0.625],
  [0.3, 0.633],
  [0.45, 0.652],
  [0.6, 0.678],
  [0.69, 0.692],
  [0.78, 0.668],
  [0.868, 0.618],
])
const rearBumpTop = spline([
  [0, 0.632],
  [0.35, 0.634],
  [0.55, 0.64],
  [0.7, 0.652],
  [0.8, 0.642],
  [0.868, 0.622],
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
  const qs = [0, 0.05, 0.12, 0.22, 0.34, 0.47, 0.6, 0.72, 0.83, 0.92, 0.975, 1]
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

function addFrontBumper(parts, color, lit, lens) {
  const path = frontPlan(-1.735)
  const nScale = (p) => (p.nz < -0.9 ? lerp(1.0, 0.86, clamp(abs(p.x) / XFF)) : p.nz > 0.2 ? 0.44 : 0.58)
  const sample = addBumper(parts, path, frontBumpTop, {
    nMax: 0.087,
    nScaleFn: nScale,
    yBot: 0.19,
    col: color,
    lowerDark: 2,
    flip: false,
  })
  // lower intake slot
  const slot = (x0, x1, y0, y1, dz, col, part = parts.trim, rows = 3) => {
    const xs = seq(x0, x1, 8)
    const ys = seq(y0, y1, rows)
    const g = ys.map((y) =>
      xs.map((x) => {
        const p = sample(x, y)
        return [p[0] + p[3] * dz, p[1], p[2] + p[4] * dz]
      }),
    )
    part.grid(g, col, true)
  }
  // wide lower intake outline with dark mesh and two horizontal slats
  slot(-0.365, 0.365, 0.283, 0.408, 0.002, C.under, parts.trim, 3)
  for (const y of [0.318, 0.352, 0.386])
    slot(-0.352, 0.352, y - 0.007, y + 0.007, 0.005, C.plasticHi, parts.trim, 1)
  for (const x of [-0.19, 0, 0.19]) slot(x - 0.006, x + 0.006, 0.29, 0.402, 0.006, C.plastic, parts.trim, 2)
  // a body-coloured lip breaks the top edge of the intake at each corner
  for (const s of [-1, 1]) slot(s * 0.37, s * 0.405, 0.283, 0.408, 0.006, color, parts.paint, 2)
  // rectangular fog lamp housings low in the bumper corners
  for (const s of [-1, 1]) {
    const cx = s * 0.565
    slot(cx - 0.072, cx + 0.072, 0.333, 0.407, 0.0015, C.black, parts.trim, 2)
    slot(cx - 0.059, cx + 0.059, 0.343, 0.397, 0.004, C.reflector, lit, 2)
    slot(cx - 0.047, cx + 0.047, 0.35, 0.39, 0.0055, C.reflectorHi, lit, 1)
    slot(cx - 0.062, cx + 0.062, 0.34, 0.4, 0.008, C.chrome, parts.trim, 2)
    slot(cx - 0.055, cx + 0.055, 0.347, 0.394, 0.011, 0xc3cdd5, lens, 2)
  }
  // slim blank plate (front label is at z = -2.2585): no text or badge
  const py0 = 0.503,
    py1 = 0.625,
    pyc = (py0 + py1) / 2
  parts.trim.box(C.plastic, 0, pyc, -2.238, 0.5, py1 - py0 + 0.016, 0.012)
  parts.trim.box(0xaeb4b9, 0, pyc, -2.246, 0.48, py1 - py0, 0.008)
  parts.trim.box(C.steel, 0, py1 + 0.002, -2.249, 0.482, 0.008, 0.004)
  parts.trim.box(C.steel, 0, py0 - 0.002, -2.249, 0.482, 0.008, 0.004)
  // two screws
  for (const s of [-1, 1]) parts.chrome.box(C.steel, s * 0.2, pyc, -2.2585, 0.014, 0.014, 0.006)
  return sample
}

function addRearBumper(parts, color, lit) {
  const path = rearPlan(1.735)
  const nScale = (p) => (p.nz > 0.9 ? lerp(1.0, 0.86, clamp(abs(p.x) / XFR)) : p.nz < -0.2 ? 0.44 : 0.58)
  const sample = addBumper(parts, path, rearBumpTop, {
    nMax: 0.078,
    nScaleFn: nScale,
    yBot: 0.205,
    col: color,
    lowerDark: 2,
    flip: true,
    faceFn: rearZ,
    faceBow: BOWR,
    faceLim: XFR,
    faceNx: -1,
    faceNz: 1,
  })
  // thin horizontal red reflectors low on both bumper corners
  for (const s of [-1, 1]) {
    const xs = seq(s * 0.535, s * 0.73, 6)
    const yEdge = (x) => {
      const t = clamp((abs(x) - 0.535) / 0.195)
      return [lerp(0.316, 0.326, t), lerp(0.35, 0.341, t)]
    }
    const band = (pad, dz) =>
      [0, 1].map((r) =>
        xs.map((x) => {
          const [y0, y1] = yEdge(x)
          const y = r ? y1 + pad : y0 - pad
          const p = sample(x, y)
          return [p[0] + p[3] * dz, p[1], p[2] + p[4] * dz]
        }),
      )
    parts.trim.grid(band(0.008, 0.0015), C.black, s < 0)
    lit.grid(band(0, 0.004), 0xb01c16, s < 0)
    lit.grid(
      [0, 1].map((r) =>
        xs.map((x) => {
          const [y0, y1] = yEdge(x)
          const y = lerp(y0 + 0.006, y1 - 0.006, r)
          const p = sample(x, y)
          return [p[0] + p[3] * 0.005, p[1], p[2] + p[4] * 0.005]
        }),
      ),
      0xd63024,
      s < 0,
    )
  }
  // round parking sensor dots across the bumper face
  for (const x of [-0.44, -0.15, 0.15, 0.44]) {
    const p = sample(x, 0.47)
    parts.paint.disc(color, p[0] + p[3] * 0.004, p[1], p[2] + p[4] * 0.004, 0.011, p[3], p[4], 0.86, 8)
  }
  return sample
}

// ---- rear face ----
function addRearFace(parts, color) {
  const us = [-1, -0.9, -0.78, -0.62, -0.45, -0.3, -0.15, 0, 0.15, 0.3, 0.45, 0.62, 0.78, 0.9, 1]
  const ys = [1.015, 0.99, 0.95, 0.9, 0.85, 0.8, 0.75, 0.7, 0.65, 0.6, 0.56]
  const rows = ys.map((y) =>
    us.map((u) => {
      const x = u * XFR * (1 - 0.05 * sstep(0.76, 0.57, y))
      const k = 1 - 0.1 * sstep(0.7, 0.58, y) - 0.06 * sstep(0.25, 0.0, 0.99 - y)
      return [x, y, rearZ(x), k]
    }),
  )
  parts.paint.grid(rows, color, true, (r, c, p) => p[3])
  // plate recess: dark shut frame, painted recess floor and a black grab strip above the plate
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
  panel(-0.318, 0.318, 0.618, 0.798, 0.0015, C.seal, parts.trim) // recess shut line frame
  panel(-0.306, 0.306, 0.626, 0.79, 0.003, color, parts.paint, true, 3, 0.84) // painted recess floor (shaded)
  // slim blank plate in the recessed pad (label sits at z = 2.1835): no text or badge
  parts.trim.box(C.plastic, 0, 0.702, 2.164, 0.505, 0.131, 0.024)
  parts.trim.box(0xaeb4b9, 0, 0.702, 2.174, 0.482, 0.112, 0.008)
  parts.trim.box(C.steel, 0, 0.7605, 2.177, 0.484, 0.007, 0.003)
  parts.trim.box(C.steel, 0, 0.6435, 2.177, 0.484, 0.007, 0.003)
  // black grab handle inside the top of the recess
  parts.trim.box(C.black, 0, 0.776, 2.181, 0.34, 0.024, 0.024, 0.06)
  parts.chrome.box(C.steel, 0, 0.776, 2.194, 0.075, 0.012, 0.006)
  // raised horizontal crease across the lid face between the lamps
  {
    const xs = seq(-0.62, 0.62, 10)
    parts.paint.grid(
      [
        xs.map((x) => [x, 0.846, rearZ(x) + 0.001]),
        xs.map((x) => [x, 0.833, rearZ(x) + 0.007]),
        xs.map((x) => [x, 0.818, rearZ(x) + 0.001]),
      ],
      color,
      true,
      (r) => (r === 1 ? 1.04 : 1),
    )
  }
  // trunk lid shut lines on the rear face and on the deck
  for (const s of [-1, 1]) {
    strip(
      parts.trim,
      C.seal,
      pts(seq(0.63, 0.7, 4), (y) => [s * 0.615, y, rearZ(s * 0.615) + 0.001]),
      0.006,
      0.002,
      'z',
    )
  }
  strip(
    parts.trim,
    C.seal,
    pts(seq(-0.6, 0.6, 10), (x) => [x, 0.604, rearZ(x) + 0.002]),
    0.006,
    0.002,
  )
  // lower lip of the boot lid, visible above the bumper
  strip(
    parts.paint,
    color,
    pts(seq(-0.62, 0.62, 10), (x) => [x, 0.612, rearZ(x) + 0.004]),
    0.009,
    0.004,
  )
}

function addTrunk(parts, color) {
  const us = [-1, -0.92, -0.8, -0.64, -0.48, -0.3, -0.12, 0.12, 0.3, 0.48, 0.64, 0.8, 0.92, 1]
  const rows = []
  // The crease row (1.955) is raised across the lid, then drops into the trailing lip.
  const stations = [
    [1.57, 0, 0],
    [1.64, 0.004, 0],
    [1.76, 0.018, 0],
    [1.87, 0.045, 0],
    [1.93, 0.055, 0.004],
    [1.955, 0.05, 0.015],
    [1.985, 0.062, 0.008],
    [2.035, 0.1, 0],
    [2.075, 0.122, -0.005],
  ]
  for (const [z, roll, ridge] of stations) {
    const xw = z <= 2.03 ? topRowX(z) : lerp(topRowX(2.03), XFR, (z - 2.03) / 0.17)
    rows.push(
      us.map((u) => {
        const x = u * xw
        const y =
          deckY(min(z, 2.12)) -
          (deckY(z) - shoulderY(z)) * abs(u) ** 2.3 -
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
    [1, 0.026],
  ]) {
    rows.push(
      us.map((u) => {
        const x = u * lerp(topRowX(2.075), XFR, t)
        const z = lerp(2.075, rearZ(x), t)
        const y = deckY(2.075) - (deckY(2.075) - shoulderY(2.075)) * abs(u) ** 2.3 - drop * 2.2
        return [x, y - 0.02 * t, z]
      }),
    )
  }
  parts.paint.grid(rows, color, true, (r, c, p) => p[3] ?? 1)
  // trunk lid seams on the deck: two longitudinal + one across at the glass base
  for (const s of [-1, 1]) {
    strip(
      parts.trim,
      C.seal,
      pts(seq(1.63, 2.08, 12), (z) => {
        const x = s * (topRowX(z) - 0.075)
        const u = abs(x) / topRowX(z)
        const y = deckY(z) - (deckY(z) - shoulderY(z)) * u ** 2.3 + 0.002
        return [x, y, z]
      }),
      0.006,
      0.002,
    )
  }
  strip(
    parts.trim,
    C.seal,
    pts(seq(-0.72, 0.72, 14), (u) => {
      const z = 1.615,
        x = u * (topRowX(z) - 0.085)
      return [x, deckY(z) - (deckY(z) - shoulderY(z)) * abs(u) ** 2.3 + 0.002, z]
    }),
    0.007,
    0.002,
  )
  // high-mount brake light on the parcel shelf behind the glass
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
    bandPatch(parts.trim, s, C.rubber, z0, z3, z0, z3, 0, 0.058, { nu: 26, nv: 1, bulge: 0.006 })
    // roof rail inner strip
    bandPatch(parts.paint, s, color, z1 - 0.1, z3, z1 - 0.1, z3, 0.955, 1, { nu: 20, nv: 1 })
    // top frame strip: black above the door glass, body colour on the pillars
    bandPatch(
      parts.trim,
      s,
      (r, c, p) => (p[2] > -0.245 && p[2] < 0.94 ? C.rubber : color),
      z1 - 0.11,
      z3,
      z1 - 0.11,
      z3,
      0.928,
      0.955,
      {
        nu: 30,
        nv: 1,
        skip: (r, c) => false,
      },
    )
    // A-pillar
    bandPatch(parts.paint, s, color, z0, -0.775, z0, -0.18, 0.058, 0.928, { nu: 5, nv: 6 })
    // B-pillar (black)
    bandPatch(parts.trim, s, C.black, 0.252, 0.322, 0.238, 0.305, 0.058, 0.928, { nu: 2, nv: 4 })
    // rear door frame / quarter pillar (black)
    bandPatch(parts.trim, s, C.black, 0.975, 1.065, 0.835, 0.865, 0.058, 0.928, { nu: 2, nv: 4 })
    // C-pillar (thinner at the belt than the base Soren)
    bandPatch(parts.paint, s, color, 1.25, z3, 0.94, z2, 0.058, 0.928, { nu: 5, nv: 5 })
    // glass: front door, rear door, quarter (inset)
    bandPatch(parts.glass, s, C.glassLight, -0.772, 0.252, -0.223, 0.238, 0.07, 0.92, {
      nu: 8,
      nv: 4,
      inset: 0.01,
      bulge: 0.009,
    })
    bandPatch(parts.glass, s, C.glassLight, 0.322, 0.975, 0.306, 0.835, 0.07, 0.92, {
      nu: 8,
      nv: 4,
      inset: 0.01,
      bulge: 0.009,
    })
    bandPatch(parts.glass, s, C.glass, 1.065, 1.245, 0.868, 0.942, 0.07, 0.92, {
      nu: 6,
      nv: 3,
      inset: 0.01,
      bulge: 0.009,
    })
    // fine black frame lines around the glass (sharpens the window shapes)
    const frame = (pts) => strip(parts.trim, C.rubber, pts, 0.008, 0.0015, 'x')
    // (the black patch strips above already outline the glass; skip extra lines)
  }
  // roof
  topBand(parts.paint, color, z1, z2, 9, 12)
  // windscreen and rear window (glass, inset)
  topBand(parts.glass, C.glassLight, z0, z1, 8, 12, { inset: 0.009 })
  topBand(parts.glass, C.glass, z2, z3, 8, 12, { inset: 0.009 })
  // header seals
  topBand(parts.trim, C.rubber, z1 - 0.012, z1 + 0.008, 1, 8, { dy: 0.0015, dz: 0 })
  topBand(parts.trim, C.rubber, z2 - 0.01, z2 + 0.008, 1, 8, { dy: 0.0015 })
  // rear glass base seal and high-mount stop lamp housing
  topBand(parts.trim, C.rubber, z3 - 0.05, z3 + 0.004, 1, 8, { dy: 0.002 })
  // A-pillar gutters
  for (const s of [-1, 1]) {
    const line = pts(seq(z1 - 0.02, z3 - 0.01, 14), (z) => bandPoint(z, 0.975, s, -0.004, 0.006))
    strip(parts.trim, C.seal, line, 0.012, -0.002, 'x')
  }
  // cowl (black plastic) under the windscreen
  {
    const us = seq(-1, 1, 8)
    const rows = [
      us.map((u) => {
        const x = u * topRowX(z0) * 0.97
        return [x, hoodY(z0) - (hoodY(z0) - shoulderY(z0)) * abs(u * 0.97) ** 2.3 + 0.004, z0 - 0.05]
      }),
      us.map((u) => {
        const x = u * topRowX(z0) * 0.97
        return [x, hoodY(z0) - (hoodY(z0) - shoulderY(z0)) * abs(u * 0.97) ** 2.3 + 0.007, z0 - 0.012]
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
    parts.trim.box(C.black, s * 0.22, 1.0 + 0.012, z0 - 0.048, 0.52, 0.016, 0.02, 0.0, 0, s * 0.05)
    parts.trim.box(C.rubber, s * 0.22, 1.008, z0 - 0.045, 0.56, 0.02, 0.012)
    parts.trim.geo(new T.CylinderGeometry(0.022, 0.028, 0.035, 8), C.black, (v) => {
      v.x += s * 0.04
      v.y += 1.008
      v.z += z0 - 0.055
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
  // Soren Plus: angular lamp beside the grille, swept up and back around the fender corner.
  const list = []
  const nf = 8
  for (let i = 0; i <= nf; i++) {
    const x = lerp(0.405, XFF, i / nf)
    const u = x / XFF
    const d = (2 * BOWF * u) / XFF
    const l = Math.hypot(d, 1)
    list.push({ x, z: faceZ(x), nx: d / l, nz: -1 / l })
  }
  for (let i = 1; i <= 8; i++) {
    const a = (i / 8) * (PI / 2)
    list.push({ x: XFF + RCF * sin(a), z: ZFC + RCF * (1 - cos(a)), nx: sin(a), nz: -cos(a) })
  }
  const za = ZFC + RCF
  for (let i = 1; i <= 5; i++) {
    const z = lerp(za, za - 0.17, i / 5)
    list.push({ x: xMax(z), z, nx: 1, nz: 0 })
  }
  const path = pathSampler(list)
  const sCorner0 = path.acc[nf] / path.total
  const sCorner1 = path.acc[nf + 8] / path.total
  // Inner edge drops toward the grille; the outer end tapers up the fender.
  const yBot = (s) => {
    if (s <= sCorner0) return lerp(0.706, 0.723, s / sCorner0)
    if (s <= sCorner1) return lerp(0.723, 0.746, (s - sCorner0) / (sCorner1 - sCorner0))
    return lerp(0.746, 0.768, (s - sCorner1) / (1 - sCorner1))
  }
  const yTop = (s) => {
    const p = path(s)
    if (s <= sCorner0) return lerp(0.822, 0.846, clamp(s / sCorner0) ** 0.8)
    return shoulderY(p.z) - 0.016
  }
  const sAmber = lerp(sCorner0, 1, 0.04)
  for (const sgn of [-1, 1]) {
    const wrapped = (s) => {
      const p = path(s)
      return { x: p.x * sgn, z: p.z, nx: p.nx * sgn, nz: p.nz }
    }
    // black housing and dark inner bezel
    lampGrid(parts.trim, C.black, wrapped, (s) => yBot(s) - 0.006, (s) => yTop(s) + 0.006, 18, 0.0015, sgn > 0)
    lampGrid(parts.trim, C.plastic, wrapped, (s) => yBot(s) + 0.008, (s) => yTop(s) - 0.008, 18, 0.003, sgn > 0)
    const chamber = (s0, s1, insetY, offset, col, part = lit) => {
      const rows = []
      for (let r = 0; r <= 2; r++) {
        const row = []
        for (let c = 0; c <= 6; c++) {
          const s = lerp(s0, s1, c / 6),
            p = wrapped(s)
          const y = lerp(yBot(s) + insetY, yTop(s) - insetY, r / 2)
          row.push([p.x + p.nx * offset, y, p.z + p.nz * offset])
        }
        rows.push(row)
      }
      part.grid(rows, col, sgn > 0)
    }
    // satin chrome reflector field behind the clear lens (so the round bowls read clearly)
    chamber(0.025, sCorner0 * 0.86, 0.012, 0.0045, 0x8e9aa4)
    chamber(0.04, sCorner0 * 0.24, 0.02, 0.005, 0xbfc9d1)
    const discAt = (s, vFrac, r, col, dz) => {
      const p = wrapped(s)
      const x = p.x + p.nx * dz,
        z = p.z + p.nz * dz
      const y = lerp(yBot(s), yTop(s), vFrac)
      const nx = p.nx,
        nz = p.nz,
        tx = -nz,
        tz = nx
      const c = lit.v(x, y, z, col)
      const first = lit.p.length / 3
      const seg = 12
      for (let i = 0; i <= seg; i++) {
        const a = (i / seg) * PI * 2
        lit.v(x + tx * cos(a) * r, y + sin(a) * r * 0.8, z + tz * cos(a) * r, col)
      }
      for (let i = 0; i < seg; i++) lit.tri(c, first + i, first + i + 1)
    }
    // twin chrome reflector bowls (low beam inboard, high beam outboard)
    const sLow = sOfX(path, 0.49),
      sHigh = sOfX(path, 0.605)
    for (const [s, r] of [
      [sLow, 0.047],
      [sHigh, 0.042],
    ]) {
      discAt(s, 0.5, r, 0x4f5a64, 0.0052)
      discAt(s, 0.5, r * 0.9, C.reflector, 0.0058)
      discAt(s, 0.5, r * 0.74, C.reflectorHi, 0.0068)
      discAt(s, 0.5, r * 0.4, C.steel, 0.008)
    }
    // thin black divider between the low-beam and high-beam bowls
    {
      const sMid = sOfX(path, 0.55)
      lampGrid(parts.trim, C.black, wrapped, (s) => yBot(s) + 0.016, (s) => yTop(s) - 0.016, 2, 0.0062, sgn > 0, {
        u0: sMid - 0.004,
        u1: sMid + 0.004,
        nv: 3,
      })
    }
    // slim warm position strip along the bottom of the lens
    {
      const rows = []
      for (let r = 0; r <= 1; r++) {
        const row = []
        for (let c = 0; c <= 8; c++) {
          const s = lerp(0.05, sCorner0 * 0.8, c / 8),
            p = wrapped(s)
          const y = lerp(yBot(s) + 0.01, yBot(s) + 0.02, r)
          row.push([p.x + p.nx * 0.0065, y, p.z + p.nz * 0.0065])
        }
        rows.push(row)
      }
      lit.grid(rows, C.lampWarm, sgn > 0)
    }
    // amber indicator chamber in the outer corner
    chamber(sCorner0 * 0.86, 0.985, 0.013, 0.005, C.amberOff)
    for (const f of [0.34, 0.66]) {
      const rows = []
      for (let r = 0; r <= 1; r++) {
        const row = []
        for (let c = 0; c <= 5; c++) {
          const s = lerp(sCorner0 * 0.87, 0.975, c / 5),
            p = wrapped(s)
          const yb = yBot(s) + 0.014,
            yt = yTop(s) - 0.014
          row.push([p.x + p.nx * 0.0058, lerp(yb, yt, f + r * 0.08), p.z + p.nz * 0.0058])
        }
        rows.push(row)
      }
      lit.grid(rows, C.amberRib, sgn > 0)
    }
    // dark divider between reflector field and amber corner
    chamber(sCorner0 * 0.84, sCorner0 * 0.865, 0.008, 0.0054, C.black, parts.trim)
    if (blink)
      lampGrid(
        blink,
        0xffa326,
        wrapped,
        (s) => yBot(s) + 0.015,
        (s) => yTop(s) - 0.015,
        6,
        0.0088,
        sgn > 0,
        { u0: sCorner0 * 0.86, u1: 0.985, nv: 2 },
      )
    // clear outer lens
    lampGrid(
      lens,
      0xd9e3ea,
      wrapped,
      (s) => yBot(s) + 0.004,
      (s) => yTop(s) - 0.004,
      18,
      0.0125,
      sgn > 0,
      { u0: 0.008, u1: 0.992, nv: 3 },
    )
  }
}

function addTailLamps(parts, lit, lens, stop, reverse, blink) {
  // Soren Plus: narrow, wide lamps. A thin red LED strip runs onto the trunk lid;
  // the outer element wraps the corner onto the quarter and curls inward at the bottom.
  const SHUT = 0.585
  const outerList = []
  for (let i = 0; i <= 4; i++) {
    const x = lerp(SHUT, XFR, i / 4)
    const u = x / XFR
    const d = (-2 * BOWR * u) / XFR
    const l = Math.hypot(d, 1)
    outerList.push({ x, z: rearZ(x), nx: d / l, nz: 1 / l })
  }
  for (let i = 1; i <= 6; i++) {
    const a = (i / 6) * (PI / 2)
    outerList.push({ x: XFR + RCR * sin(a), z: ZRC - RCR + RCR * cos(a), nx: sin(a), nz: cos(a) })
  }
  {
    const za = ZRC - RCR
    for (let i = 1; i <= 5; i++) {
      const z = lerp(za, za - 0.16, i / 5)
      outerList.push({ x: xMax(z), z, nx: 1, nz: 0 })
    }
  }
  const oPath = pathSampler(outerList)
  const oFace = oPath.acc[4] / oPath.total
  const oCorner = oPath.acc[10] / oPath.total
  // Narrow unit: lower edge dips around the corner, then curls back up at the quarter tip.
  const oBot = (s) => {
    if (s <= oFace) return lerp(0.804, 0.8, s / oFace)
    if (s <= oCorner) return lerp(0.8, 0.792, (s - oFace) / (oCorner - oFace))
    const t = (s - oCorner) / (1 - oCorner)
    return lerp(0.792, 0.774, t) - 0.02 * sin(PI * t)
  }
  const oTop = (s) => {
    if (s <= oFace) return lerp(0.886, 0.892, s / oFace)
    if (s <= oCorner) return lerp(0.892, 0.889, (s - oFace) / (oCorner - oFace))
    return lerp(0.889, 0.862, (s - oCorner) / (1 - oCorner))
  }
  const CLEAR = [0.848, 0.882]
  for (const sgn of [-1, 1]) {
    const wrap = (s) => {
      const p = oPath(s)
      return { x: p.x * sgn, z: p.z, nx: p.nx * sgn, nz: p.nz }
    }
    const flip = sgn < 0
    // black housing gives a thin dark bezel around the lens
    lampGrid(parts.trim, C.black, wrap, (s) => oBot(s) - 0.006, (s) => oTop(s) + 0.006, 16, 0.0015, flip, { nv: 3 })
    // dark red lens field
    lampGrid(lit, C.tail, wrap, (s) => oBot(s) + 0.006, (s) => oTop(s) - 0.006, 16, 0.004, flip, { nv: 2 })
    // brake glow sits under the LED strips and the clear window
    if (stop)
      lampGrid(stop, 0xff2a20, wrap, (s) => oBot(s) + 0.007, (s) => oTop(s) - 0.007, 14, 0.0048, flip, { nv: 2 })
    // two thin red LED strips across the element
    for (const f of [0.34, 0.62]) {
      const rows = []
      for (let r = 0; r <= 1; r++) {
        const row = []
        for (let c = 0; c <= 16; c++) {
          const s = c / 16,
            p = wrap(s)
          const yb = oBot(s) + 0.012,
            yt = oTop(s) - 0.012
          row.push([p.x + p.nx * 0.0056, lerp(yb, yt, f + r * 0.07), p.z + p.nz * 0.0056])
        }
        rows.push(row)
      }
      lit.grid(rows, C.tailGrid, flip)
    }
    // clear ribbed inner window on the face section of the outer unit
    const sC0 = 0.015,
      sC1 = oFace * 0.97
    lampGrid(lit, C.clearBack, wrap, () => CLEAR[0], () => CLEAR[1], 6, 0.0062, flip, { u0: sC0, u1: sC1, nv: 1 })
    for (const f of [0.32, 0.68]) {
      const rows = []
      for (let r = 0; r <= 1; r++) {
        const row = []
        for (let c = 0; c <= 6; c++) {
          const s = lerp(sC0, sC1, c / 6),
            p = wrap(s)
          row.push([p.x + p.nx * 0.0068, lerp(CLEAR[0], CLEAR[1], f + r * 0.08), p.z + p.nz * 0.0068])
        }
        rows.push(row)
      }
      lit.grid(rows, C.clearRib, flip)
    }
    if (reverse)
      lampGrid(reverse, 0xfff8e0, wrap, () => CLEAR[0] + 0.004, () => CLEAR[1] - 0.004, 6, 0.0076, flip, { u0: sC0 + 0.02, u1: sC1 - 0.02, nv: 1 })
    // hazard / indicator amber on the quarter wrap
    if (blink)
      lampGrid(
        blink,
        0xffa326,
        wrap,
        (s) => lerp(oBot(s) + 0.018, oTop(s) - 0.018, 0.18),
        (s) => lerp(oBot(s) + 0.018, oTop(s) - 0.018, 0.62),
        6,
        0.0076,
        flip,
        { u0: lerp(oFace, 1, 0.28), u1: 0.96, nv: 1 },
      )
    // dark red outer lens
    lampGrid(lens, 0xb77a72, wrap, (s) => oBot(s) + 0.003, (s) => oTop(s) - 0.003, 16, 0.011, flip, { u0: 0.005, u1: 0.995, nv: 2 })
  }

  // inner trunk-lid piece: a thin horizontal red LED strip
  const X0 = 0.332,
    X1 = SHUT
  const iTop = 0.888
  const iBot = (x) => lerp(0.824, 0.806, clamp((x - X0) / (X1 - X0)))
  for (const sgn of [-1, 1]) {
    const flip = sgn < 0
    const wrapI = (s) => {
      const x = lerp(X0, X1, s)
      return { x: sgn * x, z: rearZ(x), nx: 0, nz: 1 }
    }
    lampGrid(parts.trim, C.black, wrapI, (s) => iBot(lerp(X0, X1, s)) - 0.005, () => iTop + 0.005, 8, 0.0015, flip, { nv: 2 })
    lampGrid(lit, C.tail, wrapI, (s) => iBot(lerp(X0, X1, s)) + 0.005, () => iTop - 0.005, 8, 0.004, flip, { nv: 2 })
    if (stop)
      lampGrid(stop, 0xff2a20, wrapI, (s) => iBot(lerp(X0, X1, s)) + 0.006, () => iTop - 0.006, 8, 0.0048, flip, { nv: 1 })
    // continuous bright red strip across the lid piece
    {
      const rows = []
      for (let r = 0; r <= 1; r++) {
        const row = []
        for (let c = 0; c <= 8; c++) {
          const s = c / 8,
            p = wrapI(s)
          const yb = iBot(lerp(X0, X1, s)) + 0.01,
            yt = iTop - 0.01
          row.push([p.x, lerp(yb, yt, 0.46 + r * 0.16), p.z + 0.0056])
        }
        rows.push(row)
      }
      lit.grid(rows, C.tailGrid, flip)
    }
    lampGrid(lens, 0xb77a72, wrapI, (s) => iBot(lerp(X0, X1, s)) + 0.003, () => iTop - 0.003, 8, 0.011, flip, { nv: 2 })
  }
}

// ============================ details ============================
function addDetails(parts, color, lit, sgnParts) {
  const PT = parts.paint,
    TR = parts.trim,
    CH = parts.chrome
  // ---- mirrors ----
  for (const s of [-1, 1]) {
    blob(TR, C.black, s * 0.862, 1.03, -0.69, 0.045, 0.05, 0.075, 0.7, 8, 5) // footing on the door
    blob(TR, C.black, s * 0.895, 1.045, -0.69, 0.055, 0.03, 0.07, 0.7, 8, 4) // arm
    blob(
      PT,
      color,
      s * 0.905,
      1.075,
      -0.675,
      0.084,
      0.054,
      0.082,
      0.5,
      12,
      6,
      1,
      new _Euler(0, s * -0.12, 0),
    )
    // mirror glass on the rear face
    const g = []
    for (let r = 0; r <= 2; r++) {
      const row = []
      for (let c = 0; c <= 3; c++) {
        row.push([s * (0.872 + c * 0.028), 1.054 + r * 0.024, -0.598 + r * 0.004 + c * 0.005])
      }
      g.push(row)
    }
    parts.glass.grid(g, C.mirror, s < 0, 1)
    // slim turn-signal strip across the front of the mirror housing
    lit.box(0xffc46a, s * 0.9, 1.061, -0.752, 0.102, 0.011, 0.016, 0, 0, s * 0.1)
    TR.box(C.black, s * 0.9, 1.061, -0.749, 0.112, 0.019, 0.011, 0, 0, s * 0.1)
  }
  // ---- door handles ----
  for (const s of [-1, 1]) {
    for (const [z0, z1] of [
      [-0.11, 0.07],
      [0.55, 0.73],
    ]) {
      const zc = (z0 + z1) / 2,
        yc = 0.905
      const x = sideX(zc, yc)
      // dark recess
      PT.box(color, s * (x + 0.004), yc - 0.03, zc, 0.01, 0.07, z1 - z0 + 0.04, 0, 0, 0, 0.85)
      // small oval pull handle, body coloured
      blob(PT, color, s * (x + 0.017), yc, zc, 0.019, 0.017, (z1 - z0) / 2 - 0.012, 0.55, 8, 4)
      // small dark key cylinder on the front door handle
      if (z0 < 0) TR.box(C.darkSteel, s * (x + 0.02), yc - 0.005, z1 + 0.055, 0.012, 0.03, 0.03, 0, 0, 0)
    }
  }
  // ---- side mouldings, seams, repeater, fuel door ----
  for (const s of [-1, 1]) {
    // body-coloured ribbed side moulding between the arches
    {
      const zs = seq(-0.86, 1.0, 16)
      const rows = [0.548, 0.57, 0.598].map((y, ri) =>
        zs.map((z) => {
          const x = sideX(z, y) + (ri === 1 ? 0.016 : 0.009)
          return [s * x, y, z]
        }),
      )
      PT.grid(rows, color, s < 0, (r, c, p) => (r === 0 ? 0.8 : 1))
      // shadow line under the strip
      strip(
        TR,
        C.seal,
        pts(zs, (z) => [s * (sideX(z, 0.543) + 0.002), 0.541, z]),
        0.005,
        0,
        'x',
      )
    }
    // door shut lines
    for (const z of [-0.825, 0.287, 0.995]) {
      const ys = seq(0.245, shoulderY(z) - 0.012, 14)
      strip(
        TR,
        C.seal,
        pts(ys, (y) => [s * (sideX(z, y) + 0.0015), y, z]),
        0.0045,
        0,
        'x',
      )
    }
    // side repeater on the front wing
    {
      const z = -0.93,
        y = 0.795
      const x = sideX(z, y)
      TR.box(C.black, s * (x + 0.002), y, z, 0.01, 0.036, 0.076)
      lit.box(0xffb347, s * (x + 0.008), y, z, 0.008, 0.022, 0.058)
    }
    // exhaust only on the left
  }
  // fuel filler door on the left rear quarter
  {
    const s = -1,
      zc = 1.135,
      yc = 0.855,
      hw = 0.075,
      hh = 0.052
    const rows = []
    for (let r = 0; r <= 3; r++) {
      const row = []
      for (let c = 0; c <= 4; c++) {
        const z = zc + lerp(-hw, hw, c / 4),
          y = yc + lerp(-hh, hh, r / 3)
        row.push([s * (sideX(z, y) + 0.0045), y, z])
      }
      rows.push(row)
    }
    PT.grid(rows, color, false)
    // seam around the door
    const loop = []
    for (const t of seq(0, 1, 6)) loop.push([zc - hw + t * 2 * hw, yc - hh])
    for (const t of seq(0, 1, 4)) loop.push([zc + hw, yc - hh + t * 2 * hh])
    for (const t of seq(0, 1, 6)) loop.push([zc + hw - t * 2 * hw, yc + hh])
    for (const t of seq(0, 1, 4)) loop.push([zc - hw, yc + hh - t * 2 * hh])
    strip(
      TR,
      C.seal,
      pts(loop, ([z, y]) => [s * (sideX(z, y) + 0.0015), y, z]),
      0.004,
      0,
      'x',
    )
  }
  // ---- roof antenna near the rear of the roof (Plus position) ----
  {
    const az = 0.78,
      ay = roofY(az) - 0.012
    TR.geo(new T.CylinderGeometry(0.015, 0.021, 0.04, 8), C.black, (v) => {
      v.y += ay
      v.z += az
      v.applyEuler(new _Euler(0.5, 0, 0))
    })
    TR.geo(new T.CylinderGeometry(0.0035, 0.007, 0.27, 6), C.black, (v) => {
      // short whip leaning back from the base
      v.y += 0.135
      v.applyEuler(new _Euler(0.72, 0, 0))
      v.y += ay + 0.012
      v.z += az - 0.012
    })
  }
  // ---- exhaust ----
  {
    const x = -0.46,
      y = 0.268,
      z = 2.14
    CH.geo(new T.CylinderGeometry(0.03, 0.034, 0.14, 10, 1, true), C.chrome, (v) => {
      v.applyEuler(new _Euler(PI / 2, 0, 0))
      v.x += x
      v.y += y
      v.z += z + 0.03
    })
    TR.geo(new T.CylinderGeometry(0.027, 0.027, 0.01, 10), C.under, (v) => {
      v.applyEuler(new _Euler(PI / 2, 0, 0))
      v.x += x
      v.y += y
      v.z += z + 0.1
    })
  }
  // ---- underbody floor and wheel house liners ----
  {
    const zs = [-1.98, -1.74, -0.95, 0.95, 1.74, 2.12],
      xs = [-0.58, 0, 0.58]
    TR.grid(
      zs.map((z) => xs.map((x) => [x, 0.218, z])),
      C.under,
      true,
    )
    for (const s of [-1, 1]) {
      for (const a of [AXF, AXR]) {
        const th0 = Math.acos(archHalf / ARCH) - 0.02
        const rows = []
        for (let i = 0; i <= 14; i++) {
          const th = lerp(PI - th0, th0, i / 14)
          rows.push([
            [s * 0.575, WR + (ARCH - 0.004) * sin(th), a + (ARCH - 0.004) * cos(th)],
            [s * 0.8, WR + (ARCH - 0.004) * sin(th), a + (ARCH - 0.004) * cos(th)],
            [s * 0.842, WR + (ARCH + 0.004) * sin(th), a + (ARCH + 0.004) * cos(th)],
          ])
        }
        TR.grid(rows, C.under, s > 0)
        // inner wall (closes the arch towards the car centre)
        const wall = [
          [
            [s * 0.575, 0.225, a - archHalf],
            [s * 0.575, 0.225, a + archHalf],
          ],
          [
            [s * 0.575, WR, a - 0.36],
            [s * 0.575, WR, a + 0.36],
          ],
          [
            [s * 0.575, WR + ARCH * 0.9, a],
            [s * 0.575, WR + ARCH * 0.9, a],
          ],
        ]
        void wall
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
    blob(I, C.fabric, s * 0.37, 0.66, -0.09, 0.235, 0.105, 0.26, 0.55, 8, 4)
    blob(I, C.leather, s * 0.37, 0.685, -0.09, 0.24, 0.065, 0.12, 0.55, 8, 3, 0.92)
    blob(I, C.fabric, s * 0.37, 0.945, 0.105, 0.225, 0.29, 0.085, 0.55, 8, 4, 1, rot(0.2))
    blob(I, C.leather, s * 0.37, 0.955, 0.135, 0.195, 0.23, 0.05, 0.55, 8, 3, 0.92, rot(0.2))
    for (const d of [-0.06, 0.06]) I.box(C.steel, s * 0.37 + d, 1.17, 0.19, 0.016, 0.1, 0.016, 0.18)
    blob(I, C.fabric, s * 0.37, 1.225, 0.225, 0.11, 0.08, 0.055, 0.6, 8, 3, 1, rot(0.16))
  }
  // rear bench and two headrests
  blob(I, C.fabric, 0, 0.665, 0.82, 0.6, 0.105, 0.26, 0.5, 10, 4)
  blob(I, C.fabric, 0, 0.94, 1.03, 0.6, 0.285, 0.085, 0.5, 10, 4, 1, rot(0.24))
  for (const x of [-0.42, 0.42]) blob(I, C.fabric, x, 1.195, 1.17, 0.1, 0.075, 0.05, 0.6, 8, 3, 1, rot(0.2))
  // parcel shelf
  {
    const xs = seq(-0.72, 0.72, 5)
    const rows = [
      xs.map((x) => [x, 1.04, 1.24]),
      xs.map((x) => [x, 1.035, 1.46]),
      xs.map((x) => [x, 1.055, 1.54]),
    ]
    I.grid(rows, C.carpet, true)
  }
  // dashboard: curved soft upper pad, centre stack and lower console
  {
    const xs = seq(-0.76, 0.76, 9)
    const prof = [
      [-0.885, 0.955, 0.985],
      [-0.84, 0.975, 0.99],
      [-0.76, 0.975, 0.955],
      [-0.67, 0.955, 0.915],
      [-0.6, 0.92, 0.88],
      [-0.56, 0.855, 0.82],
      [-0.535, 0.72, 0.74],
    ]
    const rows = prof.map(([z, y, yEdge]) =>
      xs.map((u) => {
        const yy = y - (y - yEdge) * (abs(u) / 0.76) ** 2 * 0.32
        return [u, yy, z - 0.045 * (abs(u) / 0.76) ** 2]
      }),
    )
    I.grid(rows, C.dash, true)
    // soft upper section across the whole dash
    blob(I, C.dashHi, 0, 0.982, -0.755, 0.64, 0.024, 0.105, 0.45, 12, 4)
    // binnacle and two instrument dials
    blob(I, C.dashHi, -0.37, 0.985, -0.615, 0.19, 0.055, 0.085, 0.6, 8, 3)
    for (const x of [-0.43, -0.31]) {
      I.geo(new T.CylinderGeometry(0.052, 0.052, 0.014, 10), C.steel, (v) => {
        v.applyEuler(new T.Euler(PI / 2, 0, 0))
        v.x += x
        v.y += 0.982
        v.z += -0.572
      })
      I.geo(new T.CylinderGeometry(0.044, 0.044, 0.008, 10), C.under, (v) => {
        v.applyEuler(new T.Euler(PI / 2, 0, 0))
        v.x += x
        v.y += 0.982
        v.z += -0.56
      })
    }
    // central stack: radio above A/C controls
    I.box(C.dashHi, 0, 0.845, -0.575, 0.25, 0.21, 0.055)
    I.box(C.dash, 0, 0.898, -0.543, 0.2, 0.058, 0.012)
    I.box(C.glassLight, 0, 0.9, -0.536, 0.1, 0.028, 0.006)
    for (const x of [-0.073, -0.058, 0.058, 0.073]) I.box(C.dashHi, x, 0.899, -0.536, 0.008, 0.018, 0.006)
    I.box(C.dash, 0, 0.808, -0.542, 0.2, 0.074, 0.012)
    for (const x of [-0.065, 0, 0.065]) {
      I.geo(new T.CylinderGeometry(0.017, 0.017, 0.014, 10), C.steel, (v) => {
        v.applyEuler(new T.Euler(PI / 2, 0, 0))
        v.x += x
        v.y += 0.808
        v.z += -0.531
      })
      I.box(C.dashHi, x, 0.808, -0.523, 0.006, 0.022, 0.004)
    }
    // lower dash and centre tunnel
    I.box(C.dash, 0, 0.55, -0.42, 1.4, 0.4, 0.1)
    I.box(C.dash, 0, 0.56, -0.1, 0.2, 0.34, 0.92)
    I.box(C.dashHi, 0, 0.74, -0.24, 0.23, 0.025, 0.5)
    // automatic selector gate, stalk and leather knob
    I.box(C.darkSteel, -0.02, 0.757, -0.28, 0.1, 0.008, 0.2)
    I.box(C.steel, -0.02, 0.795, -0.28, 0.022, 0.085, 0.022, -0.22)
    blob(I, C.leather, -0.02, 0.848, -0.262, 0.032, 0.04, 0.036, 0.7, 8, 4)
    // handbrake lever beside the selector
    I.box(C.dashHi, 0.115, 0.775, -0.21, 0.026, 0.028, 0.25, -0.38)
    blob(I, C.leather, 0.115, 0.828, -0.097, 0.03, 0.028, 0.052, 0.7, 8, 3)
  }
  // three-spoke steering wheel with a blank centre cap (left-hand drive)
  {
    const tilt = -0.4
    const cx = -0.37,
      cy = 0.935,
      cz = -0.43
    const rotM = new T.Matrix4().makeRotationX(tilt)
    const at = (v) => {
      v.applyMatrix4(rotM)
      v.x += cx
      v.y += cy
      v.z += cz
    }
    I.geo(new T.TorusGeometry(0.178, 0.0155, 5, 20), C.leather, at)
    // hub, blank oval cap
    I.geo(new T.CylinderGeometry(0.056, 0.06, 0.04, 10), C.dashHi, (v) => {
      v.applyEuler(new T.Euler(PI / 2, 0, 0))
      at(v)
    })
    I.geo(new T.CylinderGeometry(0.038, 0.038, 0.012, 10), C.steel, (v) => {
      v.applyEuler(new T.Euler(PI / 2, 0, 0))
      v.z += 0.027
      at(v)
    })
    // three spokes: left, right, bottom
    I.geo(new T.BoxGeometry(0.135, 0.03, 0.016), C.dashHi, (v) => {
      v.x += 0.09
      v.z += 0.008
      at(v)
    })
    I.geo(new T.BoxGeometry(0.135, 0.03, 0.016), C.dashHi, (v) => {
      v.x -= 0.09
      v.z += 0.008
      at(v)
    })
    I.geo(new T.BoxGeometry(0.034, 0.125, 0.016), C.dashHi, (v) => {
      v.y -= 0.093
      v.z += 0.008
      at(v)
    })
    // steering column
    I.geo(new T.CylinderGeometry(0.032, 0.042, 0.22, 8), C.dash, (v) => {
      v.applyEuler(new T.Euler(PI / 2, 0, 0))
      v.z += -0.1
      at(v)
    })
  }
  // door cards + armrests
  for (const s of [-1, 1]) {
    const zs = seq(-0.82, 1.0, 5)
    const ys = [0.56, 0.72, 0.86, 0.965]
    const rows = ys.map((y) => zs.map((z) => [s * (sideX(z, y) - 0.055), y, z]))
    I.grid(rows, C.leather, s > 0, (r, c, p) => (r === 3 ? 1.25 : r === 1 ? 0.9 : 1))
    for (const zc of [-0.25, 0.62]) blob(I, C.dashHi, s * 0.745, 0.76, zc, 0.035, 0.032, 0.2, 0.6, 8, 3)
  }
  // headliner
  {
    const us = seq(-1, 1, 6)
    const rows = []
    for (const z of [GW.z1 - 0.05, 0.2, 0.55, 0.85, GW.z2 + 0.04]) {
      rows.push(
        us.map((u) => [
          u * (edgeX(z) - 0.06),
          roofY(z) - 0.075 + (roofY(z) - edgeY(z)) * 0.35 * u ** 2,
          z,
        ]),
      )
    }
    I.grid(rows, C.headliner, true)
  }
  // rear-view mirror hanging from the header
  blob(I, C.dash, 0, 1.235, -0.22, 0.11, 0.038, 0.022, 0.5, 8, 3)
  I.box(C.dash, 0, 1.282, -0.24, 0.03, 0.08, 0.03)
  // two sun visors under the headliner
  for (const s of [-1, 1]) I.box(C.headliner, s * 0.33, 1.278, -0.27, 0.34, 0.022, 0.15, -0.25, 0, s * 0.03)
  // high-mount stop lamp in the rear shelf
  lit.box(0x9a1512, 0, 1.08, 1.52, 0.34, 0.022, 0.03)
}

// ============================ wheels ============================
function wheelIntoSink(sink, side) {
  const R = RIM
  // tyre profile (radius, axial)
  const prof = [
    [0.192, -0.082],
    [0.222, -0.0925],
    [0.262, -0.0925],
    [0.292, -0.084],
    [0.31, -0.066],
    [0.316, -0.046],
    [0.311, -0.036],
    [0.316, -0.031],
    [0.316, -0.019],
    [0.311, -0.014],
    [0.316, -0.009],
    [0.316, 0.009],
    [0.311, 0.014],
    [0.316, 0.019],
    [0.316, 0.031],
    [0.311, 0.036],
    [0.316, 0.046],
    [0.31, 0.066],
    [0.292, 0.084],
    [0.262, 0.0925],
    [0.222, 0.0925],
    [0.192, 0.082],
  ].map(([r, a]) => new T.Vector2(r, a * side))
  // lathe about Y then rotate so the axis is X
  sink.geo(new T.LatheGeometry(prof, sink.seg ?? 20), C.rubber, (v) => {
    // rotateZ(-PI/2): (x,y,z) -> (y,-x,z)
    const x = v.y,
      y = -v.x
    v.x = x
    v.y = y
  })
  // rim barrel + dark interior
  const cyl = (r0, r1, len, xc, col, seg = 18, open = true) =>
    sink.geo(new T.CylinderGeometry(r0, r1, len, seg, 1, open), col, (v) => {
      const x = v.y
      v.y = -v.x
      v.x = x * side + xc * side
    })
  cyl(R - 0.004, R - 0.004, 0.165, 0.0, C.darkSteel, 18)
  cyl(R + 0.004, R + 0.004, 0.02, 0.086, C.alloy, 20) // outer lip
  // brake disc and caliper seen through the spokes
  cyl(0.132, 0.132, 0.018, 0.03, C.steel, 16, false)
  // Soren Plus: eight tapered spokes with dark pockets between them
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * PI * 2 + 0.1
    // inner spoke
    sink.box(C.alloy, side * 0.08, 0.106 * cos(a), 0.106 * sin(a), 0.022, 0.166, 0.044, a, 0, 0)
    // wider outer shoulder near the rim lip
    sink.box(C.alloy, side * 0.081, 0.166 * cos(a), 0.166 * sin(a), 0.022, 0.05, 0.072, a, 0, 0)
    // dark pocket recess between each pair of spokes
    const b = a + PI / 8
    sink.box(C.darkSteel, side * 0.064, 0.112 * cos(b), 0.112 * sin(b), 0.012, 0.13, 0.034, b, 0, 0)
  }
  // hub, centre cap and four lug holes
  cyl(0.066, 0.074, 0.032, 0.084, C.alloy, 16, false)
  cyl(0.03, 0.03, 0.012, 0.102, C.chrome, 12, false)
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * PI * 2 + PI / 4
    const p = new T.CylinderGeometry(0.012, 0.012, 0.012, 8)
    p.rotateZ(PI / 2)
    p.translate(0.103 * side, 0.044 * cos(a), 0.044 * sin(a))
    sink.geo(p, C.under, null)
  }
}
// adapter for the game's Batch (models.js) and for Part
function batchSink(batch) {
  const v = new T.Vector3(),
    c = new T.Color()
  return {
    seg: 20,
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
function partSink(part, seg = 20) {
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
  addGrille(parts)
  addCabin(parts, color)
  addTrunk(parts, color)
  addRearFace(parts, color)
  addFrontBumper(parts, color, parts.lit, parts.lens)
  addRearBumper(parts, color, parts.lit)
  addHeadLamps(parts, parts.lit, parts.lens, blink)
  addTailLamps(parts, parts.lit, parts.lens, stop, reverse, blink)
  addDetails(parts, color, parts.lit)
  if (o.interior !== false && !o.lite) addInterior(parts, parts.lit)
  if (stop) stop.box(0xff2a24, 0, 1.08, 1.522, 0.34, 0.022, 0.028) // high-mount stop lamp
  // static wheels for traffic / parked cars (player cars get separate rolling hubs)
  if (!dynamic) {
    const seg = o.lite ? 12 : 18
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
  mat.customProgramCacheKey = () => 'soren' + spec.join('_')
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
export const sorenMaterials = { paintMat, trimMat, chromeMat, glassMat, lensMat, litMat, interiorMat }

// head/reserved marker for the shape contract with models.js
const shapeBase = {
  wheel: WR,
  axleF: AXF,
  axleB: AXR,
  belt: 1.0,
  roof: 1.46,
  back: GW.z3,
  c: GW.z2,
  pickup: false,
  soren: true,
  glx: false,
  hatch: false,
  hubX: [TF, TR],
}

// Build the visual car for the game (called from models.js).
export function soren(b, lights, id, color, w, len, dynamic, blinkBatch) {
  const api = { ...shapeBase }
  const { parts, stop, reverse, blink } = buildParts(color, {
    dynamic,
    interior: !!dynamic,
    lite: !dynamic,
  })
  const wheel = WR
  const paintGroup = new T.Group()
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
    paintGroup.position.y = 0
    chassis.add(paintGroup)
    add(parts.paint, paintMat, 'paint', true, paintGroup)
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

// Turned Soren Plus alloy wheel (eight spokes with dark pockets) for the game's wheel hub batch.
export function sorenWheel(parts, side) {
  wheelIntoSink(batchSink(parts), side)
}

// Geometry for offline checks and previews (no DOM, no materials).
export function sorenGeometry(color, opts = {}) {
  return buildParts(color, opts)
}

// Coarse far LOD for traffic (one vertex-coloured batch mesh).
export function sorenFar(far, color, shape) {
  const { wheel, axleF, axleB, belt, roof, back, c } = shape
  const W = 0.84,
    L = 2.24
  const dark = 0x1c2230,
    edge = 0x8b9aa5
  far.box(color, 0, 0.64, 0, 1.72, 0.66, 4.36)
  far.box(color, 0, 0.3, 0, 1.56, 0.2, 4.0)
  // bonnet and boot wedges
  far.face(color, [-0.8, 0.96, -2.12], [0.8, 0.96, -2.12], [0.72, 1.0, -0.86], [-0.72, 1.0, -0.86], true)
  far.face(color, [-0.74, 1.03, 1.58], [0.74, 1.03, 1.58], [0.72, 1.0, 2.18], [-0.72, 1.0, 2.18], true)
  // cabin
  far.face(color, [-0.68, 1.43, -0.12], [0.68, 1.43, -0.12], [0.7, 1.44, 0.95], [-0.7, 1.44, 0.95], true)
  far.face(
    0x223c4e,
    [-0.76, 0.99, -0.86],
    [0.76, 0.99, -0.86],
    [0.66, 1.4, -0.1],
    [-0.66, 1.4, -0.1],
    true,
  )
  far.face(0x1b3242, [-0.7, 1.4, 0.96], [0.7, 1.4, 0.96], [0.74, 1.07, 1.57], [-0.74, 1.07, 1.57], true)
  for (const s of [-1, 1]) {
    far.face(
      0x1e3646,
      [s * 0.77, 1.0, -0.82],
      [s * 0.66, 1.4, -0.12],
      [s * 0.66, 1.4, 0.93],
      [s * 0.77, 1.0, 1.5],
      s < 0,
    )
    far.box(dark, s * 0.72, 1.06, 0.05, 0.09, 0.38, 0.09)
    far.box(dark, s * 0.72, 1.06, 1.05, 0.09, 0.38, 0.09)
    for (const z of [axleF, axleB]) {
      far.part('round', 0x1d212b, s * 0.74, wheel, z, wheel * 2, 0.19, wheel * 2, 0, 0, PI / 2)
      far.part('round', edge, s * 0.75, wheel, z, wheel * 1.16, 0.02, wheel * 1.16, 0, 0, PI / 2)
    }
    // Soren Plus: slim LED tail strip, swept headlamp and low bumper reflector
    far.box(0x9a1512, s * 0.5, 0.846, L - 0.021, 0.56, 0.072, 0.05)
    far.box(0xff3524, s * 0.535, 0.846, L - 0.004, 0.39, 0.072, 0.035)
    far.box(0xb01c16, s * 0.64, 0.333, L + 0.012, 0.19, 0.032, 0.03)
    far.box(0x1c2230, s * 0.52, 0.778, -L + 0.02, 0.4, 0.075, 0.06)
    far.box(0xe9f1f7, s * 0.52, 0.782, -L + 0.004, 0.3, 0.055, 0.045)
    far.box(0xd79425, s * 0.725, 0.79, -L + 0.025, 0.075, 0.065, 0.055)
  }
  // wide shallow dark grille with three chrome bars
  far.box(dark, 0, 0.774, -L - 0.006, 0.76, 0.136, 0.045)
  for (const y of [0.732, 0.774, 0.816]) far.box(edge, 0, y, -L - 0.03, 0.7, 0.01, 0.01)
  far.box(color, 0, roof - 0.015, 0.42, 1.36, 0.04, 1.1)
  void back
  void c
  void belt
}
