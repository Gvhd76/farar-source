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
  fabric: 0x55565c,
  fabricHi: 0x67686e,
  leather: 0x2a2a2e,
  dash: 0x191a1e,
  dashHi: 0x27282d,
  headliner: 0xa39f96,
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
  [1.0, 1.024],
  [1.3, 1.04],
  [1.57, 1.056],
  [1.75, 1.05],
  [1.95, 1.03],
  [2.12, 0.996],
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
  [1.57, 1.076],
  [1.66, 1.068],
  [1.9, 1.05],
  [2.03, 1.032],
  [2.12, 1.014],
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
  [0.8, 1.438],
  [0.95, 1.414],
  [1.15, 1.317],
  [1.37, 1.198],
  [1.57, 1.08],
])
// Half width of the top band (roof edge / A-pillar / C-pillar inner edge).
const edgeX = spline([
  [-0.88, 0.75],
  [-0.55, 0.698],
  [-0.22, 0.656],
  [-0.1, 0.644],
  [0.2, 0.662],
  [0.55, 0.666],
  [0.8, 0.65],
  [0.95, 0.626],
  [1.25, 0.688],
  [1.57, 0.74],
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
  [0.8, 1.406],
  [0.95, 1.378],
  [1.25, 1.242],
  [1.57, 1.062],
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
  const us = [-1, -0.88, -0.74, -0.58, -0.42, -0.26, -0.1, 0.1, 0.26, 0.42, 0.58, 0.74, 0.88, 1]
  const rows = zs.map((z) => {
    const yc = hoodY(z),
      cr = yc - shoulderY(z),
      xw = topRowX(z)
    return us.map((u) => {
      const x = u * xw
      const cx = lerp(0.36, 0.5, (z + 2.1) / 1.22)
      const ridge = 0.006 * exp(-(((abs(x) - cx) / 0.04) ** 2)) * (1 - sstep(0.82, 1, abs(u)))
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
const GRILLE = { top: 0.842, bot: 0.634, hwTop: 0.305, hwBot: 0.26 }
const gwAt = (y) => lerp(GRILLE.hwBot, GRILLE.hwTop, clamp((y - GRILLE.bot) / (GRILLE.top - GRILLE.bot)))
function addFrontFace(parts, color) {
  const us = seq(-1, 1, 36)
  const vs = seq(0, 1, 9)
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
  const loop = roundPoly(
    [
      [-hwTop, top],
      [hwTop, top],
      [hwBot, bot],
      [-hwBot, bot],
    ],
    0.03,
    4,
  )
  // internal face depth used to place bars and backing
  const zAt = (x, y, dz) => faceZ(x) + 0.02 + dz
  // chrome surround: profiled ring
  const prof = [
    [0.022, -0.004],
    [0.02, -0.018],
    [0.009, -0.027],
    [-0.008, -0.027],
    [-0.018, -0.018],
    [-0.02, 0.02],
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
      // outward normal of the loop (clockwise polygon in x,y seen from the front)
      let nx = -ty,
        ny = tx
      if (nx * (p[0] - 0) + ny * (p[1] - (top + bot) / 2) < 0) {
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
  // dark backing inside the opening (three rings following the frame)
  {
    const cy = (top + bot) / 2
    const rows = []
    for (const f of [0.02, 0.5, 0.985]) {
      const row = []
      for (let i = 0; i <= loop.length; i++) {
        const p = loop[i % loop.length]
        const x = p[0] * f,
          y = cy + (p[1] - cy) * f
        row.push([x, y, faceZ(x) + 0.038])
      }
      rows.push(row)
    }
    parts.trim.grid(rows, C.black, true)
  }
  // mesh bars: 5 horizontal, 13 vertical, slightly proud of the backing
  const bar = (x0, y0, x1, y1) => {
    const xs = seq(x0, x1, 4)
    const m = (x, y, dz) => [x, y, faceZ(x) + 0.036 + dz]
    const w = 0.007
    if (abs(x0 - x1) < 1e-6) {
      // vertical bar
      parts.trim.grid(
        [
          [m(x0 - w, y0, 0.004), m(x0 + w, y0, 0.004)],
          [m(x0 - w, y1, 0.004), m(x0 + w, y1, 0.004)],
        ],
        C.steel,
        true,
      )
    } else {
      parts.trim.grid(
        [seq(x0, x1, 4).map((x) => m(x, y0 - w, 0.004)), seq(x0, x1, 4).map((x) => m(x, y0 + w, 0.004))],
        C.plastic,
        true,
      )
    }
  }
  for (let i = 0; i < 5; i++) {
    const y = lerp(bot + 0.02, top - 0.02, i / 4)
    bar(-gwAt(y) + 0.012, y, gwAt(y) - 0.012, y)
  }
  for (let i = -6; i <= 6; i++) {
    const x = i * 0.042
    const yb = bot + 0.012,
      yt = top - 0.012
    if (abs(x) < gwAt(yb) - 0.014) bar(x, yb, x, yt)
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
  [0, 0.612],
  [0.3, 0.618],
  [0.45, 0.646],
  [0.6, 0.694],
  [0.69, 0.735],
  [0.78, 0.722],
  [0.868, 0.65],
])
const rearBumpTop = spline([
  [0, 0.63],
  [0.35, 0.632],
  [0.55, 0.638],
  [0.7, 0.648],
  [0.8, 0.64],
  [0.868, 0.625],
])
// Build one bumper shell from a half contour. Returns point sampler (x, y, extra) on the painted face.
function addBumper(parts, path, topFn, opt) {
  const { nMax, nScaleFn, yBot, col, lowerDark = 0.0, flip } = opt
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
    if (abs(x) <= XFF) {
      const u = abs(x) / XFF
      const d = (2 * BOWF * u) / XFF
      const l = Math.hypot(d, 1)
      entry = { x: abs(x), z: faceZ(abs(x)), nx: d / l, nz: -1 / l }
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
    nMax: 0.094,
    nScaleFn: nScale,
    yBot: 0.178,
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
  // center intake: dark panel with slats and body-coloured dividers
  slot(-0.262, 0.262, 0.326, 0.43, 0.002, C.under, parts.trim, 2)
  for (const y of [0.36, 0.395])
    slot(-0.252, 0.252, y - 0.007, y + 0.007, 0.005, C.plasticHi, parts.trim, 1)
  for (const x of [-0.13, 0, 0.13]) slot(x - 0.07, x + 0.07, 0.33, 0.428, 0.004, color, parts.paint, 2)
  for (const x of [-0.13, 0, 0.13]) {
    slot(x - 0.062, x + 0.062, 0.336, 0.422, 0.006, C.under, parts.trim, 1)
  }
  // fog lamp units
  for (const s of [-1, 1]) {
    const cx = s * 0.585,
      cy = 0.36
    slot(s * 0.585 - 0.068, s * 0.585 + 0.068, 0.316, 0.406, 0.0015, C.black, parts.trim, 2)
    const p = sample(cx, cy)
    const nx = p[3],
      nz = p[4]
    // dark bezel, reflector, lens
    const ring = (part, col, r, dz, seg = 14, yOff = 0) => {
      const tx = nz,
        tz = -nx
      const c = part.v(p[0] + nx * dz, cy + yOff, p[2] + nz * dz, col)
      const first = part.p.length / 3
      for (let i = 0; i <= seg; i++) {
        const a = (i / seg) * PI * 2
        part.v(
          p[0] + nx * dz + tx * cos(a) * r,
          cy + yOff + sin(a) * r,
          p[2] + nz * dz + tz * cos(a) * r,
          col,
        )
      }
      for (let i = 0; i < seg; i++) part.tri(c, first + i, first + i + 1)
    }
    ring(parts.trim, C.black, 0.058, 0.002)
    ring(parts.trim, C.plastic, 0.048, 0.003)
    ring(lit, C.reflector, 0.036, 0.004)
    ring(lit, C.reflectorHi, 0.018, 0.005)
    ring(lens, 0xc3cdd5, 0.04, 0.011)
  }
  // narrow side slots beside the intake
  for (const s of [-1, 1]) slot(s * 0.36, s * 0.5, 0.385, 0.408, 0.002, C.under, parts.trim, 1)
  // plate mount frame (front label is at z = -2.261)
  const px = 0.27,
    py0 = 0.492,
    py1 = 0.634,
    pz = -2.254
  parts.trim.box(C.plastic, 0, (py0 + py1) / 2, pz + 0.014, px * 2, py1 - py0, 0.03)
  parts.trim.box(C.seal, 0, (py0 + py1) / 2, pz - 0.001, px * 2 - 0.03, py1 - py0 - 0.012, 0.005)
  // two screws
  for (const s of [-1, 1]) parts.chrome.box(C.steel, s * 0.225, 0.568, pz - 0.0045, 0.018, 0.018, 0.008)
  return sample
}

function addRearBumper(parts, color, lit) {
  const path = rearPlan(1.735)
  const nScale = (p) => (p.nz > 0.9 ? lerp(1.0, 0.86, clamp(abs(p.x) / XFR)) : p.nz < -0.2 ? 0.44 : 0.58)
  const sample = addBumper(parts, path, rearBumpTop, {
    nMax: 0.082,
    nScaleFn: nScale,
    yBot: 0.205,
    col: color,
    lowerDark: 2,
    flip: true,
  })
  // reflectors in the lower corners
  for (const s of [-1, 1]) {
    const xs = seq(s * 0.56, s * 0.68, 4),
      ys = [0.36, 0.388]
    const g = ys.map((y) =>
      xs.map((x) => {
        const p = sample(x, y)
        return [p[0] + p[3] * 0.003, p[1], p[2] + p[4] * 0.003]
      }),
    )
    parts.trim.grid(
      ys.map((y) =>
        xs.map((x) => {
          const p = sample(x, y)
          return [p[0] + p[3] * 0.001, p[1], p[2] + p[4] * 0.001]
        }),
      ),
      C.black,
      s > 0,
    )
    lit.grid(g, 0xb01c16, s > 0)
  }
  // small tow-hook cover and parking sensor dots
  for (const x of [-0.46, -0.16, 0.16, 0.46]) {
    const p = sample(x, 0.455)
    parts.paint.disc(color, p[0] + p[3] * 0.004, p[1], p[2] + p[4] * 0.004, 0.012, p[3], p[4], 0.92, 8)
  }
  return sample
}

// ---- rear face ----
function addRearFace(parts, color) {
  const us = [-1, -0.9, -0.78, -0.62, -0.45, -0.3, -0.15, 0, 0.15, 0.3, 0.45, 0.62, 0.78, 0.9, 1]
  const ys = [0.996, 0.975, 0.95, 0.9, 0.84, 0.78, 0.72, 0.66, 0.6, 0.555]
  const rows = ys.map((y) =>
    us.map((u) => {
      const x = u * XFR * (1 - 0.05 * sstep(0.76, 0.57, y))
      const k = 1 - 0.1 * sstep(0.7, 0.58, y) - 0.06 * sstep(0.25, 0.0, 0.99 - y)
      return [x, y, rearZ(x), k]
    }),
  )
  parts.paint.grid(rows, color, true, (r, c, p) => p[3])
  // plate recess: dark shut line, recessed tray panel and chrome brow
  const panel = (x0, x1, y0, y1, dz, col, part, flip = false, rows = 2) => {
    const xs = seq(x0, x1, 6),
      yy = seq(y1, y0, rows)
    part.grid(
      yy.map((y) => xs.map((x) => [x, y, rearZ(x) + dz])),
      col,
      flip,
    )
  }
  panel(-0.3, 0.3, 0.622, 0.786, 0.0015, C.seal, parts.trim, true) // recess shut line frame
  panel(-0.288, 0.288, 0.63, 0.778, 0.003, color, parts.paint, true) // painted recess floor (shaded)
  // plate holder (label sits at z = 2.1835)
  parts.trim.box(C.plastic, 0, 0.702, 2.166, 0.568, 0.148, 0.028)
  parts.trim.box(C.seal, 0, 0.702, 2.1795, 0.54, 0.14, 0.004)
  // chrome brow above the recess
  const brow = (y, h, dz, col, part) => {
    const xs = seq(-0.32, 0.32, 8)
    part.grid(
      [xs.map((x) => [x, y + h, rearZ(x) + dz]), xs.map((x) => [x, y, rearZ(x) + dz])],
      col,
      true,
    )
  }
  brow(0.798, 0.022, -0.014, C.chrome, parts.chrome)
  brow(0.794, 0.008, -0.005, C.darkSteel, parts.trim)
  // trunk lid shut lines on the rear face and on the deck
  for (const s of [-1, 1]) {
    // vertical shut line between the lamp inner/outer pieces is drawn by the lamps; add lower hint
    strip(
      parts.trim,
      C.seal,
      pts(seq(0.648, 0.905, 6), (y) => [s * 0.615, y, rearZ(s * 0.615) - 0.001]),
      0.006,
      0.002,
      'z',
    )
  }
  strip(
    parts.trim,
    C.seal,
    pts(seq(-0.6, 0.6, 10), (x) => [x, 0.634, rearZ(x) + 0.001]),
    0.006,
    0.002,
  )
}

function addTrunk(parts, color) {
  const us = [-1, -0.9, -0.76, -0.58, -0.38, -0.18, 0, 0.18, 0.38, 0.58, 0.76, 0.9, 1]
  const rows = []
  const stations = [
    [1.56, 0],
    [1.62, 0.005],
    [1.74, 0.02],
    [1.88, 0.05],
    [2.0, 0.085],
    [2.06, 0.115],
  ]
  for (const [z, roll] of stations) {
    const xw = z <= 2.03 ? topRowX(z) : lerp(topRowX(2.03), XFR, (z - 2.03) / 0.17)
    rows.push(
      us.map((u) => {
        const x = u * xw
        const y =
          deckY(min(z, 2.12)) -
          (deckY(2.12) - shoulderY(2.12)) * 0 -
          (deckY(z) - shoulderY(z)) * abs(u) ** 2.3 -
          roll * 0.22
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
        const x = u * lerp(topRowX(2.06), XFR, t)
        const z = lerp(2.06, rearZ(x), t)
        const y = deckY(2.06) - (deckY(2.06) - shoulderY(2.06)) * abs(u) ** 2.3 - drop * 2.2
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
      pts(seq(1.63, 2.06, 12), (z) => {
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
    // C-pillar
    bandPatch(parts.paint, s, color, 1.185, z3, 0.935, z2, 0.058, 0.928, { nu: 5, nv: 6 })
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
    bandPatch(parts.glass, s, C.glass, 1.065, 1.19, 0.865, 0.94, 0.07, 0.92, {
      nu: 6,
      nv: 4,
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
  // contour: face x 0.335..0.69, corner arc, fender side 0.11 m
  const list = []
  const nf = 8
  for (let i = 0; i <= nf; i++) {
    const x = lerp(0.335, XFF, i / nf)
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
    const z = lerp(za, za - 0.12, i / 5)
    list.push({ x: xMax(z), z, nx: 1, nz: 0 })
  }
  const path = pathSampler(list)
  const sCorner0 = path.acc[nf] / path.total
  const sCorner1 = path.acc[nf + 8] / path.total
  const yBot = (s) => {
    if (s <= sCorner0) return lerp(0.708, 0.722, s / sCorner0)
    if (s <= sCorner1) return lerp(0.722, 0.74, (s - sCorner0) / (sCorner1 - sCorner0))
    return lerp(0.74, 0.752, (s - sCorner1) / (1 - sCorner1))
  }
  const yTop = (s) => {
    const p = path(s)
    if (s <= sCorner0) return lerp(0.826, 0.816, s / sCorner0)
    return shoulderY(p.z) - 0.018
  }
  for (const sgn of [-1, 1]) {
    const mirror = (s) => {
      const p = path(s)
      return { x: p.x * sgn, z: p.z, nx: p.nx * sgn, nz: p.nz }
    }
    const mp = (s) => mirror(s)
    // need a path object compatible with lampGrid: wrap
    const wrapped = (s) => mp(s)
    // housing backing (dark)
    lampGrid(parts.trim, C.black, wrapped, yBot, yTop, 16, 0.0015, sgn > 0)
    // reflector chambers
    const sLow0 = sOfX(path, 0.4),
      sLow1 = sOfX(path, 0.5)
    const sHigh0 = sOfX(path, 0.525),
      sHigh1 = sOfX(path, 0.615)
    const chamber = (s0, s1, insetY, offset, col, part = lit) => {
      const rows = []
      for (let r = 0; r <= 3; r++) {
        const v = r / 3,
          row = []
        for (let c = 0; c <= 5; c++) {
          const s = lerp(s0, s1, c / 5),
            p = wrapped(s)
          const y = lerp(yBot(s) + insetY, yTop(s) - insetY, v)
          row.push([p.x + p.nx * offset, y, p.z + p.nz * offset])
        }
        rows.push(row)
      }
      part.grid(rows, col, sgn > 0)
    }
    // low / high beam general reflector field
    chamber(0.03, sCorner0 * 0.62, 0.014, 0.004, C.reflector)
    // round reflectors (low beam inner, high beam outer)
    const discAt = (s, vFrac, r, col, dz, part = lit) => {
      const p = wrapped(s)
      const x = p.x + p.nx * dz,
        z = p.z + p.nz * dz
      const y = lerp(yBot(s), yTop(s), vFrac)
      // ellipse: squashed vertically to follow the lamp face
      const nx = p.nx,
        nz = p.nz,
        tx = -nz,
        tz = nx
      const c = part.v(x, y, z, col)
      const first = part.p.length / 3
      const seg = 14
      for (let i = 0; i <= seg; i++) {
        const a = (i / seg) * PI * 2
        part.v(x + tx * cos(a) * r, y + sin(a) * r * 0.82, z + tz * cos(a) * r, col)
      }
      for (let i = 0; i < seg; i++) part.tri(c, first + i, first + i + 1)
    }
    const sLow = sOfX(path, 0.435),
      sHigh = sOfX(path, 0.565)
    discAt(sLow, 0.47, 0.05, C.reflector, 0.005)
    discAt(sLow, 0.47, 0.04, C.reflectorHi, 0.0065)
    discAt(sLow, 0.47, 0.022, C.chrome, 0.008)
    discAt(sHigh, 0.47, 0.046, C.reflector, 0.005)
    discAt(sHigh, 0.47, 0.036, C.reflectorHi, 0.0065)
    discAt(sHigh, 0.47, 0.02, C.chrome, 0.008)
    // parking / position strip along the top inner edge
    chamber(0.05, sCorner0 * 0.64, 0.012, 0.006, C.reflector, parts.trim)
    {
      const rows = []
      for (let r = 0; r <= 1; r++) {
        const row = []
        for (let c = 0; c <= 6; c++) {
          const s = lerp(0.06, sCorner0 * 0.6, c / 6),
            p = wrapped(s)
          const y = lerp(yTop(s) - 0.034, yTop(s) - 0.016, r)
          row.push([p.x + p.nx * 0.007, y, p.z + p.nz * 0.007])
        }
        rows.push(row)
      }
      lit.grid(rows, C.lampWarm, sgn > 0)
    }
    // outer turn-signal chamber
    chamber(sCorner0 * 0.68, 0.985, 0.012, 0.004, C.amberOff)
    for (let i = 0; i < 4; i++) {
      const s0 = lerp(sCorner0 * 0.68 + 0.005, 0.975, i / 4),
        s1 = s0 + 0.012
      const rows = []
      for (let r = 0; r <= 1; r++) {
        const row = []
        for (let c = 0; c <= 2; c++) {
          const s = lerp(s0, s1, c / 2),
            p = wrapped(s)
          const y = lerp(yBot(s) + 0.02, yTop(s) - 0.022, r)
          row.push([p.x + p.nx * 0.0055, y, p.z + p.nz * 0.0055])
        }
        rows.push(row)
      }
      lit.grid(rows, C.amberRib, sgn > 0)
    }
    if (blink) {
      // dynamic indicator overlay across the outer chamber
      const rows = []
      for (let r = 0; r <= 3; r++) {
        const row = []
        for (let c = 0; c <= 6; c++) {
          const s = lerp(sCorner0 * 0.68, 0.985, c / 6),
            p = wrapped(s)
          const y = lerp(yBot(s) + 0.012, yTop(s) - 0.012, r / 3)
          row.push([p.x + p.nx * 0.009, y, p.z + p.nz * 0.009])
        }
        rows.push(row)
      }
      blink.grid(rows, 0xffa326, sgn > 0)
    }
    // clear outer lens
    lampGrid(
      lens,
      0xd9e3ea,
      wrapped,
      (s) => yBot(s) + 0.001,
      (s) => yTop(s) - 0.001,
      18,
      0.012,
      sgn > 0,
      { nv: 4 },
    )
    // thin dark bezel around the lamp
    const bez = (a, b) =>
      pts(seq(a, b, 10), (s) => {
        const p = wrapped(s)
        return [p.x + p.nx * 0.006, yBot(s) - 0.006, p.z + p.nz * 0.006]
      })
    strip(parts.trim, C.seal, bez(0, 1), 0.007, -0.002, 'x')
    const bez2 = pts(seq(0, 1, 10), (s) => {
      const p = wrapped(s)
      return [p.x + p.nx * 0.006, yTop(s) + 0.006, p.z + p.nz * 0.006]
    })
    strip(parts.trim, C.seal, bez2, 0.007, -0.002, 'x')
  }
}

function addTailLamps(parts, lit, lens, stop, reverse, blink) {
  // outer piece: from the shut line x=0.618 on the rear face, around the corner, onto the quarter 0.13 m
  const outerList = []
  for (let i = 0; i <= 4; i++) {
    const x = lerp(0.618, XFR, i / 4)
    const u = x / XFR
    const d = (-2 * BOWR * u) / XFR
    const l = Math.hypot(d, 1)
    outerList.push({ x, z: rearZ(x), nx: d / l, nz: 1 / l })
  }
  for (let i = 1; i <= 8; i++) {
    const a = (i / 8) * (PI / 2)
    outerList.push({ x: XFR + RCR * sin(a), z: ZRC - RCR + RCR * cos(a), nx: sin(a), nz: cos(a) })
  }
  {
    const za = ZRC - RCR
    for (let i = 1; i <= 6; i++) {
      const z = lerp(za, za - 0.15, i / 6)
      outerList.push({ x: xMax(z), z, nx: 1, nz: 0 })
    }
  }
  const oPath = pathSampler(outerList)
  const oShut = oPath.acc[4] / oPath.total
  const oCorner1 = oPath.acc[12] / oPath.total
  // outer: taller towards the outside, lowest at the shut line
  const oBot = (s) => {
    if (s <= oShut) return 0.688
    if (s <= oCorner1) return lerp(0.688, 0.752, (s - oShut) / (oCorner1 - oShut))
    return lerp(0.752, 0.772, (s - oCorner1) / (1 - oCorner1))
  }
  const oTop = (s) => {
    if (s <= oCorner1) return 0.886
    return lerp(0.886, 0.862, (s - oCorner1) / (1 - oCorner1))
  }
  const SPLIT = 0.846
  for (const sgn of [-1, 1]) {
    const wrap = (s) => {
      const p = oPath(s)
      return { x: p.x * sgn, z: p.z, nx: p.nx * sgn, nz: p.nz }
    }
    const flip = sgn < 0
    // housing backing
    lampGrid(parts.trim, C.black, wrap, oBot, oTop, 22, 0.0015, flip)
    // red section (tail / brake) with LED grid
    {
      const rows = []
      for (let r = 0; r <= 3; r++) {
        const row = []
        for (let c = 0; c <= 22; c++) {
          const s = c / 22,
            p = wrap(s)
          const y = lerp(oBot(s) + 0.006, SPLIT - 0.004, r / 3)
          row.push([p.x + p.nx * 0.004, y, p.z + p.nz * 0.004])
        }
        rows.push(row)
      }
      lit.grid(rows, C.tail, flip)
    }
    // LED cell highlights in rows
    for (let row = 0; row < 4; row++) {
      const rows = []
      for (let k = 0; k < 2; k++) {
        const r = []
        for (let c = 0; c <= 22; c++) {
          const s = c / 22,
            p = wrap(s)
          const y0 = oBot(s) + 0.006 + ((SPLIT - 0.006 - oBot(s)) * (row + 0.25 + k * 0.34)) / 4
          const v = (y0 - oBot(s)) / (oTop(s) - oBot(s))
          r.push([p.x + p.nx * 0.0048, y0, p.z + p.nz * 0.0048, c])
        }
        rows.push(r)
      }
      // draw small dots by columns: every cell column add a highlight quad
      void rows
    }
    for (let row = 0; row < 4; row++) {
      for (let c = 1; c < 22; c++) {
        const s0 = c / 22,
          s1 = (c + 0.55) / 22
        const quad = []
        for (let k = 0; k <= 1; k++) {
          const rr = []
          for (let cc = 0; cc <= 1; cc++) {
            const s = lerp(s0, s1, cc),
              p = wrap(s)
            const yb = oBot(s) + 0.006,
              yt = SPLIT - 0.004
            const y = lerp(yb, yt, (row + 0.3 + k * 0.32) / 4)
            rr.push([p.x + p.nx * 0.0052, y, p.z + p.nz * 0.0052])
          }
          quad.push(rr)
        }
        lit.grid(quad, C.tailGrid, flip)
      }
    }
    // upper band: outer part amber (turn), ribbed clear-silver look when off
    {
      const rows = []
      for (let r = 0; r <= 2; r++) {
        const row = []
        for (let c = 0; c <= 22; c++) {
          const s = c / 22,
            p = wrap(s)
          const y = lerp(SPLIT + 0.004, oTop(s) - 0.004, r / 2)
          row.push([p.x + p.nx * 0.004, y, p.z + p.nz * 0.004])
        }
        rows.push(row)
      }
      lit.grid(rows, C.amberOff, flip)
    }
    for (let i = 0; i < 3; i++) {
      const rows = []
      for (let r = 0; r <= 1; r++) {
        const row = []
        for (let c = 0; c <= 20; c++) {
          const s = lerp(0.02, 0.985, c / 20),
            p = wrap(s)
          const yb = SPLIT + 0.004,
            yt = oTop(s) - 0.004
          const row2 = r
          const y = lerp(yb, yt, [0.2, 0.52, 0.82][i] + row2 * 0.09)
          row.push([p.x + p.nx * 0.005, y, p.z + p.nz * 0.005])
        }
        rows.push(row)
      }
      lit.grid(rows, C.amberRib, flip)
    }
    if (blink)
      lampGrid(
        blink,
        0xffa62a,
        wrap,
        () => SPLIT + 0.006,
        (s) => oTop(s) - 0.006,
        16,
        0.008,
        flip,
        { nv: 2 },
      )
    // outer lens
    lampGrid(lens, 0xd7e1e8, wrap, oBot, oTop, 22, 0.0105, flip, { nv: 4 })
    // bezel
    strip(
      parts.trim,
      C.seal,
      pts(seq(0, 1, 16), (s) => {
        const p = wrap(s)
        return [p.x + p.nx * 0.006, oBot(s) - 0.006, p.z + p.nz * 0.006]
      }),
      0.006,
      -0.002,
      'x',
    )
    strip(
      parts.trim,
      C.seal,
      pts(seq(0, 1, 16), (s) => {
        const p = wrap(s)
        return [p.x + p.nx * 0.006, oTop(s) + 0.005, p.z + p.nz * 0.006]
      }),
      0.006,
      -0.002,
      'x',
    )
    // brake overlay
    if (stop)
      lampGrid(
        stop,
        0xff2a20,
        wrap,
        (s) => oBot(s) + 0.008,
        () => SPLIT - 0.006,
        18,
        0.0078,
        flip,
        { nv: 3 },
      )
  }

  // inner piece on the boot lid between x=0.30 and the shut line 0.618
  const iBot = (x) => lerp(0.744, 0.688, clamp((x - 0.3) / 0.318))
  const iTop = () => 0.886
  const iZ = (x) => rearZ(x)
  for (const sgn of [-1, 1]) {
    const flip = sgn < 0
    // local sampler: s in 0..1 maps x from 0.3 to 0.618
    const X = (s) => lerp(0.3, 0.618, s)
    const wrapI = (s) => {
      const x = X(s)
      return { x: sgn * x, z: iZ(x), nx: 0, nz: 1 }
    }
    const bot = (s) => iBot(X(s))
    const top = iTop
    lampGrid(parts.trim, C.black, wrapI, bot, top, 10, 0.0015, flip, { u0: 0, u1: 1 })
    // red part
    {
      const rows = []
      for (let r = 0; r <= 3; r++) {
        const row = []
        for (let c = 0; c <= 10; c++) {
          const s = c / 10,
            p = wrapI(s)
          const y = lerp(bot(s) + 0.006, SPLIT - 0.004, r / 3)
          row.push([p.x + p.nx * 0.004, y, p.z + 0.004])
        }
        rows.push(row)
      }
      lit.grid(rows, C.tail, flip)
    }
    for (let row = 0; row < 4; row++)
      for (let c = 1; c < 10; c++) {
        const s0 = c / 10,
          s1 = (c + 0.58) / 10
        const quad = []
        for (let k = 0; k <= 1; k++) {
          const rr = []
          for (let cc = 0; cc <= 1; cc++) {
            const s = lerp(s0, s1, cc),
              p = wrapI(s)
            const yb = bot(s) + 0.006,
              yt = SPLIT - 0.004
            rr.push([p.x, lerp(yb, yt, (row + 0.3 + k * 0.32) / 4), p.z + 0.0052])
          }
          quad.push(rr)
        }
        lit.grid(quad, C.tailGrid, flip)
      }
    // clear reverse band (upper): ribbed silver backing
    {
      const rows = []
      for (let r = 0; r <= 2; r++) {
        const row = []
        for (let c = 0; c <= 10; c++) {
          const s = c / 10,
            p = wrapI(s)
          row.push([p.x, lerp(SPLIT + 0.004, top() - 0.004, r / 2), p.z + 0.004])
        }
        rows.push(row)
      }
      lit.grid(rows, C.clearBack, flip)
    }
    for (let i = 0; i < 3; i++) {
      const rows = []
      for (let r = 0; r <= 1; r++) {
        const row = []
        for (let c = 0; c <= 9; c++) {
          const s = c / 9,
            p = wrapI(s)
          const yb = SPLIT + 0.004,
            yt = top() - 0.004
          row.push([p.x, lerp(yb, yt, [0.2, 0.52, 0.82][i] + r * 0.09), p.z + 0.005])
        }
        rows.push(row)
      }
      lit.grid(rows, C.clearRib, flip)
    }
    if (reverse)
      lampGrid(
        reverse,
        0xfff8e0,
        wrapI,
        () => SPLIT + 0.006,
        () => top() - 0.006,
        8,
        0.008,
        flip,
        { nv: 2 },
      )
    // lens
    lampGrid(lens, 0xdce5eb, wrapI, bot, top, 10, 0.0105, flip, { nv: 4 })
    strip(
      parts.trim,
      C.seal,
      pts(seq(0, 1, 6), (s) => {
        const p = wrapI(s)
        return [p.x, bot(s) - 0.006, p.z + 0.006]
      }),
      0.006,
      -0.002,
      'z',
    )
    strip(
      parts.trim,
      C.seal,
      pts(seq(0, 1, 6), (s) => {
        const p = wrapI(s)
        return [p.x, top() + 0.005, p.z + 0.006]
      }),
      0.006,
      -0.002,
      'z',
    )
    strip(
      parts.trim,
      C.seal,
      pts(seq(iBot(0.3) - 0.008, iTop() + 0.006, 4), (y) => [sgn * 0.3, y, iZ(0.3) + 0.006]),
      0.006,
      -0.002,
      'z',
    )
    if (stop)
      lampGrid(
        stop,
        0xff2a20,
        wrapI,
        (s) => bot(s) + 0.008,
        () => SPLIT - 0.006,
        8,
        0.0078,
        flip,
        { nv: 3 },
      )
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
    // indicator repeater on the mirror housing front
    lit.box(0xffc46a, s * 0.9, 1.05, -0.752, 0.086, 0.014, 0.02, 0, 0, s * 0.1)
    TR.box(C.black, s * 0.9, 1.049, -0.748, 0.096, 0.022, 0.012, 0, 0, s * 0.1)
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
      // handle: body coloured pull with a slight outward bulge
      blob(PT, color, s * (x + 0.019), yc, zc, 0.022, 0.021, (z1 - z0) / 2, 0.55, 10, 5)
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
  // ---- roof antenna ----
  {
    TR.geo(new T.CylinderGeometry(0.016, 0.022, 0.045, 8), C.black, (v) => {
      v.x += 0
      v.y += 1.432
      v.z += -0.16
      v.applyEuler(new _Euler(0.5, 0, 0))
    })
    TR.geo(new T.CylinderGeometry(0.004, 0.008, 0.3, 6), C.black, (v) => {
      // whip leaning back
      v.y += 0.15
      v.applyEuler(new _Euler(0.72, 0, 0))
      v.y += 1.44
      v.z += -0.16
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
  // front seats
  for (const s of [-1, 1]) {
    blob(I, C.fabric, s * 0.37, 0.66, -0.09, 0.235, 0.105, 0.26, 0.55, 10, 5)
    blob(I, C.leather, s * 0.37, 0.68, -0.09, 0.245, 0.07, 0.12, 0.55, 8, 4, 0.9)
    blob(I, C.fabric, s * 0.37, 0.945, 0.15, 0.225, 0.3, 0.085, 0.55, 10, 5, 1, rot(-0.2))
    blob(I, C.leather, s * 0.37, 0.96, 0.175, 0.2, 0.24, 0.055, 0.55, 8, 4, 0.92, rot(-0.2))
    blob(I, C.fabric, s * 0.37, 1.2, 0.235, 0.11, 0.085, 0.055, 0.6, 8, 4, 1, rot(-0.15))
  }
  // rear bench and headrests
  blob(I, C.fabric, 0, 0.665, 0.82, 0.6, 0.105, 0.26, 0.5, 12, 5)
  blob(I, C.fabric, 0, 0.94, 1.08, 0.6, 0.285, 0.085, 0.5, 12, 5, 1, rot(-0.26))
  for (const x of [-0.43, 0, 0.43])
    blob(I, C.fabric, x, 1.195, 1.165, 0.1, 0.075, 0.05, 0.6, 8, 4, 1, rot(-0.2))
  // parcel shelf
  {
    const xs = seq(-0.72, 0.72, 6)
    const rows = [
      xs.map((x) => [x, 1.04, 1.24]),
      xs.map((x) => [x, 1.035, 1.46]),
      xs.map((x) => [x, 1.06, 1.56]),
    ]
    I.grid(rows, C.carpet, true)
  }
  // dashboard top
  {
    const xs = seq(-0.76, 0.76, 8)
    const prof = [
      [-0.885, 0.955, 0.985],
      [-0.83, 0.962, 0.975],
      [-0.74, 0.955, 0.94],
      [-0.64, 0.94, 0.9],
      [-0.57, 0.905, 0.86],
      [-0.52, 0.84, 0.8],
      [-0.5, 0.7, 0.72],
    ]
    const rows = prof.map(([z, y, yEdge]) =>
      xs.map((u) => {
        const x = u
        const yy = y - (y - yEdge) * (abs(u) / 0.76) ** 2 * 0.35
        return [x, yy, z - 0.05 * (abs(u) / 0.76) ** 2]
      }),
    )
    I.grid(rows, C.dash, true)
    // binnacle
    blob(I, C.dashHi, -0.37, 0.975, -0.6, 0.19, 0.055, 0.09, 0.6, 8, 4)
    // centre stack
    blob(I, C.dashHi, 0, 0.83, -0.54, 0.13, 0.12, 0.05, 0.5, 8, 4)
    // lower dash / centre console
    I.box(C.dash, 0, 0.55, -0.42, 1.4, 0.4, 0.1)
    I.box(C.dash, 0, 0.56, -0.12, 0.2, 0.34, 0.9)
    blob(I, C.leather, 0, 0.745, -0.2, 0.07, 0.05, 0.14, 0.6, 8, 4)
    // gear lever
    I.box(C.dashHi, 0, 0.78, -0.3, 0.03, 0.16, 0.03)
    blob(I, C.leather, 0, 0.865, -0.3, 0.03, 0.035, 0.03, 0.8, 8, 4)
  }
  // steering wheel (left-hand drive)
  {
    const tilt = -0.42
    const rotM = new T.Matrix4().makeRotationX(tilt)
    const place = (v) => {
      v.applyMatrix4(rotM)
      v.x += -0.37
      v.y += 0.93
      v.z += -0.43
    }
    I.geo(new T.TorusGeometry(0.185, 0.017, 6, 22), C.leather, place)
    for (const a of [0, PI, -PI / 2]) {
      const g = new T.BoxGeometry(0.17, 0.036, 0.02)
      g.rotateZ(a)
      g.translate(a === -PI / 2 ? 0 : 0, a === -PI / 2 ? 0.0 : 0, 0)
      // simple spokes from hub to rim
      I.geo(
        new T.BoxGeometry(a === -PI / 2 ? 0.035 : 0.17, a === -PI / 2 ? 0.17 : 0.036, 0.018),
        C.dashHi,
        (v) => {
          if (a === 0) v.x += 0.09 * Math.sign(v.x || 1)
          if (a === PI) v.x += 0
          if (a === -PI / 2) v.y -= 0.085 * Math.sign(v.y || 1)
          place(v)
        },
      )
      void g
    }
    blob(I, C.dashHi, 0, 0, 0, 0.055, 0.055, 0.035, 0.7, 8, 4, 1, null)
    // hub placed by transform
    const hub = new T.SphereGeometry(0.06, 8, 6)
    I.geo(hub, C.dashHi, (v) => {
      v.multiplyScalar(1)
      v.x *= 1.1
      v.z *= 0.5
      place(v)
    })
    // column
    I.geo(new T.CylinderGeometry(0.03, 0.04, 0.22, 8), C.dash, (v) => {
      v.applyEuler(new T.Euler(PI / 2, 0, 0))
      v.z += 0.1
      place(v)
    })
  }
  // door cards + armrests
  for (const s of [-1, 1]) {
    const zs = seq(-0.82, 1.0, 5)
    const ys = [0.56, 0.72, 0.86, 0.965]
    const rows = ys.map((y) => zs.map((z) => [s * (sideX(z, y) - 0.055), y, z]))
    I.grid(rows, C.leather, s > 0, (r, c, p) => (r === 3 ? 1.25 : r === 1 ? 0.9 : 1))
    for (const zc of [-0.25, 0.62]) blob(I, C.dashHi, s * 0.745, 0.76, zc, 0.035, 0.032, 0.2, 0.6, 8, 4)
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
  // interior mirror
  blob(I, C.dash, 0, 1.335, -0.2, 0.11, 0.038, 0.022, 0.5, 8, 4)
  I.box(C.dash, 0, 1.385, -0.22, 0.03, 0.06, 0.03)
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
  // spokes: seven twin spokes
  for (let i = 0; i < 7; i++) {
    for (const d of [-0.075, 0.075]) {
      const a = (i / 7) * PI * 2 + d
      sink.box(C.alloy, side * 0.078, 0.118 * cos(a), 0.118 * sin(a), 0.02, 0.195, 0.027, a, 0, 0)
    }
  }
  // hub and centre
  cyl(0.062, 0.07, 0.03, 0.084, C.alloy, 16, false)
  cyl(0.028, 0.028, 0.012, 0.101, C.darkSteel, 12, false)
  for (let i = 0; i < 4; i++) {
    const a = PI / 4 + (i / 4) * PI * 2
    cyl(0.011, 0.011, 0.008, 0.1, C.under, 8, false)
    void a
  }
  // lug holes at four positions around the hub
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * PI * 2 + PI / 4
    const p = new T.CylinderGeometry(0.012, 0.012, 0.01, 8)
    p.rotateZ(PI / 2)
    p.translate(0.1 * side, 0.04 * cos(a), 0.04 * sin(a))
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

// Turned Soren alloy wheel (7 twin spokes) for the game's wheel hub batch.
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
    far.box(0xff3524, s * 0.5, 0.79, L - 0.02, 0.42, 0.15, 0.07)
    far.box(0xffefcf, s * 0.52, 0.785, -L + 0.03, 0.4, 0.1, 0.07)
  }
  far.box(color, 0, roof - 0.015, 0.42, 1.36, 0.04, 1.1)
  void back
  void c
  void belt
}
