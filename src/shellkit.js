// Shared curved-shell car kit for the Farar vehicle rebuild.
// Same pattern as soren.js / pride.js / p405.js: one Part builder, 7 material meshes
// (paint, trim, chrome, glass, lens, lit, interior), dynamic brake / reverse / hazard
// layers, traffic copy with static wheels and a baked ground-shadow plane.
// Metres, x across, y up, front is -z, ground at y = 0. No badges, names or plate text.
import * as T from 'three'
import { deformable } from './impact.js'

const { PI, sin, cos, abs, min, max, sqrt, exp, pow } = Math
export const clamp = (v, a = 0, b = 1) => max(a, min(b, v))
export const lerp = (a, b, t) => a + (b - a) * t
export const sstep = (a, b, x) => {
  const t = clamp((x - a) / (b - a))
  return t * t * (3 - 2 * t)
}
// Smooth cubic interpolation through [z, value] control points (Catmull-Rom tangents).
export function spline(pts) {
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
export const seq = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => lerp(a, b, i / n))

export const C = {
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
  rim: 0x9aa3a9,
  glass: 0x1c303c,
  glassLight: 0x2c4a59,
  mirror: 0x9fb6c5,
  tail: 0x8e1411,
  tailOn: 0xff3a2a,
  amber: 0xb87416,
  amberOn: 0xffa62a,
  reverse: 0xfff9d8,
  reflector: 0xdfe7ee,
  reflectorHi: 0xf8fbff,
  lampWarm: 0xfff0cd,
  fabric: 0x54565c,
  leather: 0x2b2b30,
  dash: 0x3b3d42,
  dashHi: 0x51545a,
  headliner: 0xa9a69d,
  carpet: 0x222327,
  plate: 0x2b2e33,
}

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
  grid(rows, col, flip = false, k = 1) {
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
    for (let i = 0; i < seg; i++) this.tri(c, first + i, first + i + 1)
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
  finish(parent, material, shadow = true) {
    const mesh = new T.Mesh(this.geometry(), material)
    mesh.castShadow = shadow
    mesh.receiveShadow = true
    parent.add(mesh)
    return mesh
  }
}

// Rounded ellipsoid ("blob") for mirrors, seats, headrests, bumper corners.
export function blob(part, col, x, y, z, rx, ry, rz, e = 0.6, nu = 8, nv = 5, k = 1, rot = null) {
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

// ============================ design normalisation ============================
// Each model file gives real dimensions and body profile points; the kit derives the
// lofted shell functions from them.
export function defineCar(o) {
  const D = { ...o }
  const d = D.dims
  D.WR = d.wheelR
  D.RIM = d.rim
  D.TW = d.tyreW ?? d.tyre ?? 0.185
  D.HW = d.bodyHalf ?? d.width / 2
  D.AXF = d.axleF ?? -d.wheelbase / 2
  D.AXR = d.axleR ?? d.wheelbase / 2
  D.WB = D.AXR - D.AXF
  D.TF = d.trackF / 2
  D.TR = d.trackR / 2
  D.L = d.length
  D.LH = d.length / 2
  D.W = d.width
  D.H = d.height
  D.ROOF = d.height
  D.ARCH = d.arch ?? D.WR + 0.045
  D.ROCKER = d.rocker ?? Math.max(0.16, (d.clearance ?? 0.15) + 0.02)
  D.XFF = o.xFF ?? D.HW - 0.15
  D.XFR = o.xFR ?? D.HW - 0.145
  D.zFC = o.zFC ?? -(D.LH - 0.17)
  D.zRC = o.zRC ?? D.LH - 0.17
  D.bowF = o.bowF ?? 0.05
  D.bowR = o.bowR ?? 0.05
  D.shoulderY = spline(o.shoulder)
  D.hoodY = spline(o.hood)
  D.deckY = spline(o.deck)
  D.roofY = spline(o.roof)
  D.edgeX = spline(o.edgeX)
  D.edgeY = spline(o.edgeY)
  D.GW = o.gw
  D.xMax = (z) => {
    const RCF = D.HW - D.XFF,
      RCR = D.HW - D.XFR
    if (z < D.zFC + RCF) return D.XFF + sqrt(max(0, RCF * RCF - (z - (D.zFC + RCF)) ** 2))
    if (z > D.zRC - RCR) return z >= D.zRC ? D.XFR : D.XFR + sqrt(max(0, RCR * RCR - (z - (D.zRC - RCR)) ** 2))
    return D.HW
  }
  D.sideX = (z, y) => {
    const top = D.shoulderY(z)
    let f = 1
    if (y < D.ROCKER + 0.12) f -= 0.06 * sstep(D.ROCKER + 0.12, D.ROCKER, y)
    f -= 0.011 * ((y - 0.56) / 0.42) ** 2
    f -= 0.055 * sstep(top - 0.095, top, y) ** 1.4
    return D.xMax(z) * f
  }
  D.topRowX = (z) => D.sideX(z, D.shoulderY(z))
  const ah = sqrt(max(0, D.ARCH * D.ARCH - (D.WR - D.ROCKER) ** 2))
  D.archHalf = ah
  D.sideLow = (z) => {
    for (const a of [D.AXF, D.AXR]) {
      const dd = z - a
      if (abs(dd) < ah) return D.WR + sqrt(max(0, D.ARCH * D.ARCH - dd * dd))
    }
    return D.ROCKER
  }
  D.faceZ = (x) => D.zFC - D.bowF * (1 - clamp(x / D.XFF, -1, 1) ** 2)
  D.rearZ = (x) => D.zRC + D.bowR * (1 - clamp(x / D.XFR, -1, 1) ** 2)
  D.topY = (z, u) => D.roofY(z) - (D.roofY(z) - D.edgeY(z)) * abs(u) ** 2.2
  return D
}

// ============================ lower body ============================
function addSide(parts, s, color, D) {
  const zs = new Set()
  for (const v of seq(D.zFC, D.zRC - 0.01, 26)) zs.add(+v.toFixed(4))
  for (const a of [D.AXF, D.AXR]) {
    const th0 = Math.acos(clamp(D.archHalf / D.ARCH, -1, 1))
    for (let i = 0; i <= 12; i++) {
      const th = lerp(PI - th0, th0, i / 12)
      zs.add(+(a + D.ARCH * cos(th)).toFixed(4))
    }
  }
  for (const v of [-2.08, -1.82, -0.9, -0.5, 0.3, 0.9, 1.5, 1.92, 2.02, 2.08]) {
    if (v > D.zFC + 0.01 && v < D.zRC - 0.01) zs.add(v)
  }
  const list = [...zs].filter((z) => z >= D.zFC - 0.02 && z <= D.zRC + 0.02).sort((a, b) => a - b)
  const ts = [0, 0.05, 0.13, 0.24, 0.37, 0.51, 0.65, 0.78, 0.89, 0.965, 1]
  const rows = list.map((z) => {
    const yl = D.sideLow(z),
      yt = D.shoulderY(z),
      inArch = yl > D.ROCKER + 0.0005
    return ts.map((t) => {
      const y = yl + (yt - yl) * t
      let x = D.sideX(z, y)
      if (t === 0 && inArch) x -= 0.022
      const k = 1 - 0.3 * sstep(0.42, 0.12, y) - 0.7 * sstep(0.32, 0.24, y)
      return [s * x, y, z, k]
    })
  })
  parts.paint.grid(rows, color, s < 0, (r, c, p) => p[3])
  // slim body-side crease under the glass
  {
    const cz = seq(D.zFC + 0.15, D.zRC - 0.08, 20)
    const crows = [-1, 0, 1].map((r) =>
      cz.map((z) => {
        const y = D.shoulderY(z) - 0.105 + r * 0.009
        const x = D.sideX(z, y) + (r === 0 ? 0.006 : 0.002)
        return [s * x, y, z, r === 0 ? 1.05 : 1]
      }),
    )
    parts.paint.grid(crows, color, s < 0, (r, c, p) => p[3])
  }
  return list
}

function addHood(parts, color, D) {
  const zs = seq(D.zFC, D.GW.z0, 10)
  const us = [-1, -0.86, -0.7, -0.52, -0.36, -0.2, 0, 0.2, 0.36, 0.52, 0.7, 0.86, 1]
  const rows = zs.map((z) => {
    const yc = D.hoodY(z),
      cr = max(0, yc - D.shoulderY(z)) * 0.82,
      xw = D.topRowX(z)
    return us.map((u) => {
      const x = u * xw
      let ridge = 0
      if (D.creases) {
        const cx = D.creases[0] * D.HW
        ridge = 0.008 * exp(-(((abs(x) - cx) / 0.045) ** 2)) * (1 - sstep(0.86, 1, abs(u)))
      }
      const y = yc - cr * abs(u) ** 3 + ridge
      return [x, y, z, 1 - 0.08 * sstep(0.6, 1, abs(u))]
    })
  })
  parts.paint.grid(rows, color, true, (r, c, p) => p[3])
}

function addTrunk(parts, color, D) {
  const { z3 } = D.GW
  const end = D.zRC
  if (D.pickup || z3 >= end - 0.02) return
  const zs = seq(z3, end, 8)
  const us = [-1, -0.86, -0.68, -0.46, -0.23, 0, 0.23, 0.46, 0.68, 0.86, 1]
  const rows = zs.map((z) => {
    const yc = D.deckY(z),
      cr = max(0, yc - D.shoulderY(z)) * 0.72,
      xw = D.topRowX(z)
    return us.map((u) => {
      const x = u * xw
      return [x, yc - cr * abs(u) ** 3 - (D.pickup ? 0 : 0), z, 1 - 0.06 * sstep(0.6, 1, abs(u))]
    })
  })
  parts.paint.grid(rows, color, true, (r, c, p) => p[3])
  // trailing lip at the boot edge
  if (!D.pickup && !D.hatch) {
    const lip = [0.4, 0.75, 1].map((f) =>
      seq(-0.72, 0.72, 8).map((u) => {
        const xw = D.topRowX(end) * 0.86
        const x = u * xw
        const z = end + 0.012 - 0.02 * abs(u) ** 2
        const y = D.deckY(end) - f * 0.028 - 0.01 * abs(u) ** 2
        return [x, y, z]
      }),
    )
    parts.paint.grid(lip, color, true)
  }
}

function addCabin(parts, color, D) {
  const { z0, z1, z2, z3 } = D.GW
  const T_ = parts.trim,
    GL = parts.glass
  // roof skin
  {
    const zs = seq(z1, z2, 6)
    const us = seq(-1, 1, 10)
    const rows = zs.map((z) =>
      us.map((u) => [u * D.edgeX(z), D.topY(z, u), z]),
    )
    parts.paint.grid(rows, color, true)
  }
  // windscreen glass and rear glass, set slightly proud of the roof line
  const glassPatch = (za, zb, inset, lift) => {
    const zs = seq(za, zb, 5)
    const us = seq(-inset, inset, 8)
    const rows = zs.map((z) =>
      us.map((u) => [u * D.edgeX(z), D.topY(z, u) + lift, z]),
    )
    GL.grid(rows, C.glass, true)
  }
  glassPatch(z0 + 0.02, z1 - 0.012, 0.84, 0.006)
  if (D.pickup) {
    // solid cab rear wall on the pickup
    const zs = seq(z2, z3, 4)
    const us = seq(-1, 1, 8)
    const rows = zs.map((z) =>
      us.map((u) => [u * D.edgeX(z), D.topY(z, u) + 0.004, z]),
    )
    parts.paint.grid(rows, color, true)
  } else glassPatch(z2 + 0.012, z3 - 0.02, 0.84, 0.006)
  // A-pillars and C-pillars as painted side strips of the roof band
  for (const s of [-1, 1]) {
    const pil = (za, zb) => {
      const zs = seq(za, zb, 4)
      const rows = zs.map((z) => [
        [(0.842 * s) * D.edgeX(z), D.topY(z, 0.842) + 0.003, z],
        [(0.9 * s) * D.edgeX(z), D.topY(z, 0.9) + 0.008, z],
        [(0.975 * s) * D.edgeX(z), D.topY(z, 0.975) + 0.007, z],
        [s * D.edgeX(z) * 1.0, D.topY(z, 1) + 0.002, z],
      ])
      parts.paint.grid(rows, color, s > 0)
    }
    pil(z0, z1 + 0.03)
    if (!D.pickup) pil(z2 - 0.03, z3)
  }
  // greenhouse sides: painted pillar band with glass windows set proud
  const belt = (z) => D.shoulderY(z) + 0.022
  for (const s of [-1, 1]) {
    const zs = seq(z0, z3, 14)
    const rows = zs.map((z) => [
        [s * D.topRowX(z) * 0.962, belt(z), z],
        [s * lerp(D.topRowX(z), D.edgeX(z), 0.5) * 0.966, lerp(belt(z), D.edgeY(z), 0.5), z],
        [s * D.edgeX(z) * 0.975, D.edgeY(z) - 0.006, z],
      ])
    parts.paint.grid(rows, D.pickup ? color : C.seal, s < 0)
    // window openings: front door, rear door (or quarter), following the pillar positions
    const wins = D.windows ?? [
      [z0 + 0.16, D.bPillar - 0.04],
      [D.bPillar + 0.04, z3 - 0.14],
    ]
    for (const [wa, wb] of wins) {
      const wz = seq(wa, wb, 6)
      const g = wz.map((z) => {
        const yb = belt(z) + 0.012,
          yt = D.edgeY(z) - 0.032
        return [
          [s * (D.topRowX(z) * 0.966 + 0.007), yb, z],
          [s * (lerp(D.topRowX(z), D.edgeX(z), 0.5) * 0.971 + 0.007), lerp(yb, yt, 0.5) + 0.012, z],
          [s * (D.edgeX(z) * 0.982 + 0.006), yt, z],
        ]
      })
      GL.grid(g, C.glass, s < 0)
    }
    // slim bright window surround along the belt
    const line = seq(z0 + 0.1, z3 - 0.08, 16).map((z) => [
      s * (D.topRowX(z) * 0.962 + 0.006),
      belt(z) + 0.002,
      z,
    ])
    const lr = [line.map((p) => [p[0], p[1] - 0.006, p[2]]), line.map((p) => [p[0], p[1] + 0.004, p[2]])]
    T_.grid(lr, C.plastic, s < 0)
  }
}

// ============================ front / rear faces, grille, lamps ============================
function facePatch(part, D, col, x0, x1, y0, y1, lift, nx = 6, ny = 5, front = true, k = 1) {
  const zf = front ? D.faceZ : D.rearZ
  const sgn = front ? -1 : 1
  const rows = []
  for (let r = 0; r <= ny; r++) {
    const y = lerp(y0, y1, r / ny)
    const row = []
    for (let c = 0; c <= nx; c++) {
      const x = lerp(x0, x1, c / nx)
      row.push([x, y, zf(x) + sgn * lift])
    }
    rows.push(row)
  }
  part.grid(rows, col, front ? true : false, k)
}

function addFrontFace(parts, color, D) {
  const PT = parts.paint
  const us = seq(-1, 1, 14)
  const ys = seq(D.ROCKER, 1, 10)
  const rows = ys.map((t) => {
    return us.map((u) => {
      const x = u * D.XFF * 0.995
      const top = lerp(D.hoodY(D.zFC), D.shoulderY(D.zFC), abs(u) ** 2) - 0.01
      const y = lerp(D.ROCKER + 0.05, top, t)
      const z = D.faceZ(x) + 0.03 * (1 - t) * abs(u) ** 2 * 0.4
      return [x, y, z]
    })
  })
  PT.grid(rows, color, true, (r, c, p) => 0.96 + 0.06 * (r / 10))
  void us
  void ys
  void D
}

function addGrille(parts, color, D) {
  const g = D.grille
  const TR = parts.trim,
    CH = parts.chrome,
    PT = parts.paint
  if (!g) return
  const hw = (y) => lerp(g.hwBot, g.hwTop, clamp((y - g.bot) / (g.top - g.bot)))
  const frame = (part, col, grow, lift, nx = 8, ny = 5) => {
    const rows = []
    for (let r = 0; r <= ny; r++) {
      const y = lerp(g.bot - grow, g.top + grow, r / ny)
      const w = hw(clamp(y, g.bot, g.top)) + grow
      const row = []
      for (let c = 0; c <= nx; c++) {
        const u = lerp(-1, 1, c / nx)
        const x = u * w
        row.push([x, y, D.faceZ(x) - lift])
      }
      rows.push(row)
    }
    part.grid(rows, col, true)
  }
  // dark recess with body-colour or chrome surround
  frame(TR, C.black, 0.028, 0.01)
  if (g.surround !== false) frame(g.surround === 'black' ? TR : CH, g.surround === 'black' ? C.plastic : C.chrome, 0.012, 0.018, 8, 5)
  frame(TR, C.black, 0.0, 0.014)
  // horizontal bars
  const bars = g.bars ?? 2
  for (let i = 0; i < bars; i++) {
    const yc = lerp(g.bot, g.top, (i + 1) / (bars + 1))
    const w = hw(yc) - 0.012
    const rows = []
    for (const dy of [-0.008, 0, 0.008]) {
      const row = []
      for (let c = 0; c <= 8; c++) {
        const u = lerp(-1, 1, c / 8)
        const x = u * w
        row.push([x, yc + dy, D.faceZ(x) - 0.026])
      }
      rows.push(row)
    }
    ;(g.barCol === 'black' ? TR : CH).grid(rows, g.barCol === 'black' ? C.plasticHi : C.chrome, true)
  }
  // vertical dividers
  const div = g.dividers ?? 0
  for (let i = 0; i < div; i++) {
    const x = lerp(-0.55, 0.55, div === 1 ? 0.5 : i / (div - 1)) * hw((g.bot + g.top) / 2)
    TR.box(C.black, x, (g.bot + g.top) / 2, D.faceZ(x) - 0.022, 0.016, g.top - g.bot - 0.01, 0.014)
  }
  void PT
}

function addHeadLamps(parts, color, D, blink) {
  const L = D.lamp
  const TR = parts.trim,
    CH = parts.chrome,
    LIT = parts.lit,
    GL = parts.lens
  for (const s of [-1, 1]) {
    const lx = s * L.x,
      lw = L.w,
      lh = L.h,
      ly = L.y
    if (L.round) {
      // round lamp unit in a chrome bezel
      const zf = D.faceZ(lx)
      TR.disc(C.black, lx, ly, zf - 0.018, lh / 2 + 0.018, 0, -1, 1, 16)
      if (L.bezel !== false) CH.disc(C.chrome, lx, ly, zf - 0.022, lh / 2 + 0.008, 0, -1, 1, 16)
      LIT.disc(C.reflector, lx, ly, zf - 0.026, lh / 2 - 0.004, 0, -1, 1, 16)
      LIT.disc(C.reflectorHi, lx, ly, zf - 0.03, lh / 2 * 0.55, 0, -1, 1, 12)
      if (blink) {
        const ay = ly - lh / 2 - 0.06
        LIT.disc(C.amberOn, lx - s * lw * 0.18, ay, zf - 0.026, 0.036, 0, -1, 1, 8)
        blink.disc(C.amberOn, lx - s * lw * 0.18, ay, zf - 0.03, 0.036, 0, -1, 1, 8)
      }
      GL.disc(0xdfeaf0, lx, ly, zf - 0.036, lh / 2, 0, -1, 1, 16)
      continue
    }
    const x0 = s > 0 ? L.x - lw / 2 : -(L.x + lw / 2)
    const x1 = s > 0 ? L.x + lw / 2 : -(L.x - lw / 2)
    // dark housing and chrome bezel
    facePatch(TR, D, C.black, x0 - 0.022, x1 + 0.022, ly - lh / 2 - 0.018, ly + lh / 2 + 0.018, 0.02, 5, 4)
    if (L.bezel !== false)
      facePatch(CH, D, C.chrome, x0 - 0.008, x1 + 0.008, ly - lh / 2 - 0.006, ly + lh / 2 + 0.006, 0.026, 5, 4)
    // reflector bowl field (lit)
    const ax0 = x0 + lw * 0.1,
      ax1 = x1 - lw * 0.1
    facePatch(LIT, D, (r, c) => (r > 1 && r < 4 && c > 1 && c < 4 ? C.reflectorHi : C.reflector), ax0, ax1, ly - lh / 2 + 0.014, ly + lh / 2 - 0.014, 0.031, 5, 5)
    // warm position strip along the bottom
    facePatch(LIT, D, C.lampWarm, ax0, ax1, ly - lh / 2 + 0.004, ly - lh / 2 + 0.016, 0.034, 5, 1)
    // amber indicator corner
    const amber = L.amber ?? 'outer'
    const aw = min(0.06, lw * 0.22)
    const bx0 = amber === 'outer' ? (s > 0 ? x1 - aw : x0) : s > 0 ? x0 : x1 - aw
    facePatch(LIT, D, C.amberOn, bx0, bx0 + aw, ly - lh / 2 + 0.014, ly + lh / 2 - 0.014, 0.034, 2, 4)
    if (blink) facePatch(blink, D, C.amberOn, bx0, bx0 + aw, ly - lh / 2 + 0.014, ly + lh / 2 - 0.014, 0.04, 2, 4)
    // clear outer lens
    facePatch(GL, D, 0xdfeaf0, x0, x1, ly - lh / 2 + 0.006, ly + lh / 2 - 0.006, 0.04, 5, 4)
  }
}

function addTailLamps(parts, color, D, stop, reverse, blink) {
  const L = D.tail
  const TR = parts.trim,
    LIT = parts.lit,
    GL = parts.lens
  if (!L) return
  for (const s of [-1, 1]) {
    const x0 = s > 0 ? L.x0 : -L.x1,
      x1 = s > 0 ? L.x1 : -L.x0
    const y0 = L.y0,
      y1 = L.y1
    facePatch(TR, D, C.black, x0 - 0.02, x1 + 0.02, y0 - 0.018, y1 + 0.018, 0.014, 4, 4, false)
    // dark red outer field, bright inner LED band, lower clear reverse window
    facePatch(
      LIT,
      D,
      (r, c, p) => {
        const t = (p[1] - y0) / (y1 - y0)
        if (t < 0.34 && abs(p[0]) < lerp(L.x0, L.x1, 0.18) + 0.06 && (s > 0 ? p[0] < x1 - 0.03 : p[0] > x0 + 0.03)) return 0xf2ece0
        if (t > 0.42 && t < 0.62) return 0xd8301f
        return C.tail
      },
      x0 + 0.012,
      x1 - 0.012,
      y0 + 0.012,
      y1 - 0.012,
      0.02,
      4,
      4,
      false,
    )
    // amber hazard corner at the outer top
    const ow = min(0.05, (x1 - x0) * 0.3)
    const ox0 = s > 0 ? x1 - ow : x0
    facePatch(LIT, D, C.amber, ox0, ox0 + ow, y1 - 0.065, y1 - 0.014, 0.022, 2, 2, false)
    // clear lens cover
    facePatch(GL, D, 0xb03a2c, x0 + 0.006, x1 - 0.006, y0 + 0.006, y1 - 0.006, 0.03, 4, 4, false)
    if (stop) facePatch(stop, D, C.tailOn, x0 + 0.03, x1 - 0.03, y0 + 0.022, y1 - 0.022, 0.034, 3, 3, false)
    if (reverse) {
      const rw = min(0.11, (x1 - x0) * 0.42)
      const rx0 = s > 0 ? x0 + 0.04 : x1 - rw - 0.04
      facePatch(reverse, D, C.reverse, rx0, rx0 + rw, y0 + 0.024, y0 + (y1 - y0) * 0.4, 0.036, 2, 2, false)
    }
    if (blink) facePatch(blink, D, C.amberOn, ox0, ox0 + ow, y1 - 0.065, y1 - 0.014, 0.036, 2, 2, false)
  }
  // high-mount stop strip at the base of the rear glass (not on pickups)
  if (!D.pickup && D.hmsl !== false) {
    const z = D.GW.z2 + 0.05
    const y = D.roofY(D.GW.z2) - (D.roofY(D.GW.z2) - D.edgeY(D.GW.z2)) * 0.42
    if (stop) parts.lit.grid(
      [seq(-0.22, 0.22, 4).map((x) => [x, y + 0.012, z + 0.045]), seq(-0.22, 0.22, 4).map((x) => [x, y, z + 0.045])],
      0x8e1411,
    )
  }
}

function addRearFace(parts, color, D) {
  const PT = parts.paint
  const us = seq(-1, 1, 14)
  const ys = seq(D.ROCKER, 1, 9)
  const rows = ys.map((t) =>
    us.map((u) => {
      const x = u * D.XFR * 0.995
      const top = (D.pickup ? D.shoulderY(D.zRC) : D.deckY(D.zRC)) - 0.01
      const y = lerp(D.ROCKER + 0.05, top, t)
      const z = D.rearZ(x) + 0.02 * (1 - t) * abs(u) ** 2 * 0.4
      return [x, y, z]
    }),
  )
  PT.grid(rows, color, false, (r, c) => 0.96 + 0.06 * (r / 9))
}

// ============================ bumpers ============================
function addBumpers(parts, color, D) {
  const TR = parts.trim,
    PT = parts.paint,
    CH = parts.chrome,
    LIT = parts.lit
  const B = D.bumper ?? {}
  const frontCol = B.front === 'plastic' ? TR : PT
  const rearCol = B.rear === 'plastic' ? TR : PT
  const fc = B.front === 'plastic' ? C.plastic : color
  const rc = B.rear === 'plastic' ? C.plastic : color
  const by = B.y ?? 0.44
  const bh = B.h ?? 0.25
  const bd = B.d ?? 0.155
  // front bumper
  {
    const z = D.zFC - bd / 2 + 0.02
    frontCol.box(fc, 0, by, z, D.W * 0.955, bh, bd)
    for (const s of [-1, 1]) {
      blob(frontCol, fc, s * (D.HW - 0.01), by, z + 0.035, 0.058, bh / 2, r0(bd / 2) + 0.03, 0.62, 8, 4)
      blob(frontCol, fc, s * (D.HW - 0.06), by - 0.01, z - 0.02, 0.075, bh / 2 - 0.01, r0(bd / 2), 0.62, 8, 4)
    }
    // dark lower lip and blank plate holder
    TR.box(C.plastic, 0, by - bh / 2 - 0.035, z - 0.005, D.W * 0.93, 0.075, bd * 0.86)
    const pl = D.plate ?? { w: 0.43, h: 0.11, y: by + 0.03 }
    TR.box(C.plate, 0, pl.y, z - bd / 2 - 0.008, pl.w, pl.h, 0.022)
    CH.box(C.alloy, 0, pl.y + pl.h / 2 - 0.008, z - bd / 2 - 0.022, pl.w * 0.82, 0.008, 0.006)
    if (D.fog) {
      for (const s of [-1, 1]) {
        const fx = s * D.fog.x
        TR.box(C.black, fx, by + (D.fog.dy ?? 0), z - bd / 2 - 0.006, D.fog.w + 0.03, D.fog.h + 0.03, 0.02)
        LIT.disc(C.reflectorHi, fx, by + (D.fog.dy ?? 0), z - bd / 2 - 0.018, D.fog.h / 2, 0, -1, 1, 10)
        parts.lens.disc(0xdfeaf0, fx, by + (D.fog.dy ?? 0), z - bd / 2 - 0.026, D.fog.h / 2 + 0.004, 0, -1, 1, 10)
      }
    }
    // lower intake slot on the bumper face
    PT.grid(
      [-1, 1].map((r) =>
        seq(-0.32 * D.W, 0.32 * D.W, 6).map((x) => [x, by - 0.035 + r * 0.062, z - bd / 2 - 0.004 - 0.012 * (1 - (x / (0.32 * D.W)) ** 2)]),
      ),
      C.plasticHi,
      true,
    )
  }
  // rear bumper
  {
    const z = D.zRC + bd / 2 - 0.02
    rearCol.box(rc, 0, by, z, D.W * 0.955, bh, bd)
    for (const s of [-1, 1]) {
      blob(rearCol, rc, s * (D.HW - 0.01), by, z - 0.035, 0.058, bh / 2, r0(bd / 2) + 0.03, 0.62, 8, 4)
      blob(rearCol, rc, s * (D.HW - 0.06), by - 0.01, z + 0.02, 0.075, bh / 2 - 0.01, r0(bd / 2), 0.62, 8, 4)
      // low red reflectors on the bumper corners
      LIT.box(C.tail, s * (D.HW - 0.2), by + 0.02, z + bd / 2 - 0.002, 0.13, 0.032, 0.01)
      LIT.box(0xd23a28, s * (D.HW - 0.2), by + 0.02, z + bd / 2 + 0.004, 0.09, 0.018, 0.008)
    }
    TR.box(C.plastic, 0, by - bh / 2 - 0.035, z + 0.005, D.W * 0.93, 0.075, bd * 0.86)
    const pl = D.plate ?? { w: 0.43, h: 0.11, y: by + 0.03 }
    TR.box(C.plate, 0, pl.y + 0.12, z + bd / 2 + 0.006, pl.w, pl.h, 0.022)
  }
}
const r0 = (v) => Math.max(0.04, v)

// ============================ details ============================
function addDetails(parts, color, D) {
  const PT = parts.paint,
    TR = parts.trim,
    CH = parts.chrome,
    LIT = parts.lit,
    GL = parts.glass
  const mirrorY = D.mirrorY ?? D.shoulderY(-D.GW.z0 * 0.6) + 0.04
  // mirrors on the front doors (body colour or black plastic)
  for (const s of [-1, 1]) {
    const mz = D.mirrorZ ?? (D.GW.z0 + 0.1),
      my = mirrorY,
      mx = D.sideX(mz, min(my, D.shoulderY(mz) - 0.01))
    const mc = D.mirror === 'black' ? TR : PT
    const mcol = D.mirror === 'black' ? C.black : color
    blob(mc, mcol, s * (mx + 0.004), my - 0.03, mz, 0.04, 0.04, 0.06, 0.7, 8, 3)
    blob(mc, mcol, s * (mx + 0.045), my + 0.008, mz, 0.075, 0.046, 0.068, 0.55, 8, 4)
    const g = [0, 1].map((r) =>
      [0, 1, 2, 3].map((c) => [s * (mx + 0.014 + c * 0.021), my - 0.01 + r * 0.032, mz + 0.078 + r * 0.004]),
    )
    GL.grid(g, C.mirror, s < 0)
  }
  // door handles
  for (const s of [-1, 1]) {
    for (const hz of D.handles ?? [D.GW.z0 + 0.35, D.bPillar - 0.16]) {
      const yc = D.shoulderY(hz) - 0.075,
        x = D.sideX(hz, yc)
      TR.box(C.seal, s * (x + 0.004), yc - 0.024, hz, 0.009, 0.05, 0.15, 0, 0, 0, 0.85)
      blob(TR, D.handle === 'chrome' ? CH : TR, s * (x + 0.016), yc, hz, 0.017, 0.016, 0.066, 0.55, 8, 3, 1)
    }
  }
  // side mouldings, shut lines and repeaters
  for (const s of [-1, 1]) {
    if (D.rubStrip !== false) {
      const zs = seq(D.GW.z0 + 0.15, D.bPillar + 0.28, 12)
      const rows = [0.548, 0.566, 0.584].map((y, ri) =>
        zs.map((z) => [s * (D.sideX(z, y) + (ri === 1 ? 0.012 : 0.006)), y, z]),
      )
      TR.grid(rows, D.rubStripColor ?? C.plastic, s < 0, (r) => (r === 0 ? 0.82 : 1.04))
    }
    for (const z of D.seams ?? [D.GW.z0 + 0.25, D.bPillar, D.GW.z2 - 0.35]) {
      const ys = seq(D.ROCKER + 0.06, D.shoulderY(z) - 0.012, 8)
      const rows = ys.map((y) => [
        [s * (D.sideX(z, y) + 0.0015), y, z - 0.003],
        [s * (D.sideX(z, y) + 0.0015), y, z + 0.003],
      ])
      TR.grid(rows, C.seal, s < 0)
    }
    // side repeater on the front wing
    {
      const z = D.repeaterZ ?? D.GW.z0 - 0.12,
        y = D.shoulderY(z) - 0.16
      const x = D.sideX(z, y)
      TR.box(C.black, s * (x + 0.002), y, z, 0.01, 0.03, 0.06)
      LIT.box(C.amberOn, s * (x + 0.008), y, z, 0.008, 0.018, 0.045)
    }
  }
  // fuel filler door on the right rear quarter
  {
    const s = 1,
      zc = (D.GW.z0 + D.GW.z2) * 0.5 + 0.15,
      yc = D.shoulderY(zc) - 0.13,
      hw = 0.06,
      hh = 0.042
    const rows = []
    for (let r = 0; r <= 2; r++) {
      const row = []
      for (let c = 0; c <= 3; c++) {
        const z = zc + lerp(-hw, hw, c / 3),
          y = yc + lerp(-hh, hh, r / 2)
        row.push([s * (D.sideX(z, y) + 0.0045), y, z])
      }
      rows.push(row)
    }
    PT.grid(rows, color, true)
    const loop = []
    for (const t of seq(0, 1, 4)) loop.push([zc - hw + t * 2 * hw, yc - hh])
    for (const t of seq(0, 1, 3)) loop.push([zc + hw, yc - hh + t * 2 * hh])
    for (const t of seq(0, 1, 4)) loop.push([zc + hw - t * 2 * hw, yc + hh])
    for (const t of seq(0, 1, 3)) loop.push([zc - hw, yc + hh - t * 2 * hh])
    const lr = seq(0, 1, 24).map((t) => {
      const i = min(loop.length - 2, Math.floor(t * (loop.length - 1)))
      const a = loop[i],
        b = loop[i + 1],
        f = t * (loop.length - 1) - i
      const z = lerp(a[0], b[0], f),
        y = lerp(a[1], b[1], f)
      return [s * (D.sideX(z, y) + 0.0015), y, z]
    })
    TR.grid(
      [
        lr.map((p) => [p[0], p[1] - 0.002, p[2]]),
        lr.map((p) => [p[0], p[1] + 0.002, p[2]]),
      ],
      C.seal,
      s < 0,
    )
  }
  // wipers
  {
    const z = D.GW.z0 + 0.025,
      y = D.topY(D.GW.z0, 0) - (D.topY(D.GW.z0, 0) - D.topY(D.GW.z0, 0.5)) * 0.3 + 0.012
    for (const [xc, len] of [
      [-0.24, 0.42],
      [0.24, 0.42],
    ]) {
      TR.box(C.black, xc, y + 0.004, z + 0.12, len, 0.012, 0.018, 0.34, 0, 0.12)
    }
  }
  // exhaust tip
  {
    const x = D.exhaustX ?? -D.HW * 0.5,
      y = D.exhaustY ?? D.ROCKER + 0.02,
      z = D.zRC + 0.1
    CH.geo(new T.CylinderGeometry(0.026, 0.03, 0.12, 8, 1, true), C.chrome, (v) => {
      v.applyEuler(new T.Euler(PI / 2, 0, 0))
      v.x += x
      v.y += y
      v.z += z
    })
  }
  // underbody floor and arch liners
  {
    const zs = [D.zFC + 0.02, D.AXF - 0.1, 0, D.AXR + 0.1, D.zRC - 0.02],
      xs = [-D.HW + 0.08, 0, D.HW - 0.08]
    TR.grid(
      zs.map((z) => xs.map((x) => [x, D.ROCKER - 0.005, z])),
      C.under,
      true,
    )
    for (const s of [-1, 1])
      for (const a of [D.AXF, D.AXR]) {
        const th0 = Math.acos(clamp(D.archHalf / D.ARCH, -1, 1)) - 0.02
        const rows = []
        for (let i = 0; i <= 7; i++) {
          const th = lerp(PI - th0, th0, i / 7)
          rows.push([
            [s * (D.HW - 0.29), D.WR + (D.ARCH - 0.004) * sin(th), a + (D.ARCH - 0.004) * cos(th)],
            [s * (D.HW - 0.07), D.WR + (D.ARCH - 0.004) * sin(th), a + (D.ARCH - 0.004) * cos(th)],
            [s * (D.HW - 0.04), D.WR + (D.ARCH + 0.004) * sin(th), a + (D.ARCH + 0.004) * cos(th)],
          ])
        }
        TR.grid(rows, C.under, s > 0)
        TR.grid(rows, C.under, s < 0)
      }
  }
  // antenna
  if (D.antenna !== false) {
    const az = D.antennaZ ?? D.GW.z2 - 0.12,
      ax = (D.antennaX ?? 0.42) * D.edgeX(az) / 0.66,
      ay = D.topY(az, 0.75)
    TR.geo(new T.CylinderGeometry(0.005, 0.009, D.antennaLen ?? 0.5, 5), C.black, (v) => {
      v.y += (D.antennaLen ?? 0.5) / 2
      v.applyEuler(new T.Euler(0.3, 0, 0))
      v.x += ax
      v.y += ay
      v.z += az
    })
  }
}

// pickup bed inner walls / tailgate trim
function addBed(parts, color, D) {
  if (!D.pickup) return
  const PT = parts.paint,
    TR = parts.trim
  const z0 = D.GW.z3 - 0.03,
    z1 = D.zRC - 0.03,
    yf = D.bedFloor ?? 0.955,
    yt = D.shoulderY((z0 + z1) / 2)
  // bed floor
  const zs = seq(z0, z1, 6),
    xs = seq(-0.72, 0.72, 6)
  PT.grid(
    zs.map((z) => xs.map((x) => [x, yf + 0.03 * abs(x / 0.72) ** 2, z])),
    C.plasticHi,
    true,
  )
  // inner bed side shields and front wall
  for (const s of [-1, 1]) {
    PT.grid(
      zs.map((z) => [
        [s * (D.HW - 0.1), yf, z],
        [s * (D.HW - 0.085), yt - 0.02, z],
      ]),
      color,
      s < 0,
    )
    // bed rail cap
    const rail = zs.map((z) => [
      [s * (D.HW - 0.105), yt, z],
      [s * (D.HW - 0.02), yt + 0.012, z],
    ])
    TR.grid(rail, C.plastic, s > 0)
  }
  // front bulkhead
  PT.grid(
    [0, 1].map((r) => xs.map((x) => [x, yf + r * (yt - yf - 0.02), z0])),
    color,
    false,
  )
  // tailgate handle and seam
  TR.box(C.plastic, 0, D.shoulderY(z1) - 0.09, D.zRC + 0.004, 0.3, 0.035, 0.035)
  TR.box(C.seal, 0, (yf + yt) / 2, D.zRC - 0.02, 0.012, yt - yf, 0.012)
}

// ============================ interior ============================
function addInterior(parts, color, D) {
  const IN = parts.interior,
    LIT = parts.lit,
    TR = parts.trim
  const dashY = D.shoulderY(D.GW.z0) + 0.09
  const zc = D.GW.z0 + 0.12
  // dashboard with soft upper pad and darker lower section
  blob(IN, C.dash, 0, dashY, zc, D.HW - 0.14, 0.1, 0.24, 0.55, 10, 5)
  IN.box(C.dashHi, 0, dashY - 0.09, zc - 0.02, D.HW * 1.5, 0.12, 0.2)
  // binnacle hood and two dials
  blob(IN, C.dash, -D.TF * 0.96, dashY + 0.06, zc - 0.03, 0.17, 0.06, 0.1, 0.6, 8, 4)
  for (const s of [-1, 1]) IN.disc(0x2a3138, -D.TF * 0.96 + s * 0.065, dashY + 0.055, zc + 0.055, 0.042, 0, 1, 1, 12)
  // centre stack with radio and vents
  IN.box(C.dashHi, 0, dashY - 0.05, zc - 0.14, 0.26, 0.2, 0.06)
  TR.box(C.black, 0, dashY - 0.025, zc - 0.172, 0.17, 0.05, 0.02)
  for (const s of [-1, 1]) IN.box(C.black, s * 0.09, dashY + 0.015, zc - 0.172, 0.1, 0.045, 0.02)
  // three-spoke steering wheel on the left side
  {
    const sx = -D.TF * 0.96,
      sy = dashY + 0.005,
      sz = zc + 0.2
    const wheel = new T.TorusGeometry(0.155, 0.019, 6, 14)
    IN.geo(wheel, C.leather, (v) => {
      v.applyEuler(new T.Euler(0.32, 0, 0))
      v.x += sx
      v.y += sy
      v.z += sz
    })
    for (const a of [0, (PI * 2) / 3, (PI * 4) / 3])
      IN.box(C.plastic, sx + cos(a) * 0.075, sy - sin(a) * 0.07 + 0.01, sz + 0.01, 0.026, 0.15, 0.018, 0.32, 0, a - PI / 2)
    IN.box(C.plastic, sx, sy - 0.005, sz + 0.01, 0.09, 0.09, 0.035, 0.32)
    IN.box(C.plastic, sx, sy - 0.01, sz + 0.09, 0.06, 0.05, 0.2, 0.42)
  }
  // front seats with separate headrests
  for (const s of [-1, 1]) {
    const x = s * (D.HW * 0.48)
    blob(IN, C.fabric, x, D.ROCKER + 0.3, D.GW.z0 + 0.62, 0.19, 0.11, 0.25, 0.55, 8, 4)
    blob(IN, C.fabric, x, D.ROCKER + 0.56, D.GW.z0 + 0.74, 0.18, 0.27, 0.1, 0.5, 8, 5, 1, new T.Euler(-0.2, 0, 0))
    blob(IN, C.leather, x, D.ROCKER + 0.89, D.GW.z0 + 0.8, 0.1, 0.09, 0.055, 0.55, 8, 4)
  }
  // rear bench
  blob(IN, C.fabric, 0, D.ROCKER + 0.3, D.GW.z0 + 1.32, D.HW * 0.78, 0.11, 0.24, 0.5, 10, 4)
  blob(IN, C.fabric, 0, D.ROCKER + 0.53, D.GW.z0 + 1.46, D.HW * 0.74, 0.23, 0.09, 0.45, 10, 4)
  for (const s of [-1, 1]) blob(IN, C.leather, s * 0.26, D.ROCKER + 0.86, D.GW.z0 + 1.47, 0.1, 0.075, 0.05, 0.55, 8, 4)
  // headliner
  {
    const zs = seq(D.GW.z1 + 0.05, D.GW.z2 - 0.06, 4),
      us = seq(-0.72, 0.72, 6)
    IN.grid(
      zs.map((z) => us.map((u) => [u * D.edgeX(z), D.topY(z, u) - 0.035, z])),
      C.headliner,
      true,
    )
  }
}

// ============================ wheels ============================
export function carWheelIntoSink(sink, side, D, style) {
  const WR = D.WR,
    R = D.RIM,
    hw = D.TW / 2
  const prof = [
    [R, -hw * 0.83],
    [R + 0.018, -hw],
    [WR - 0.03, -hw * 0.94],
    [WR, -hw * 0.6],
    [WR, hw * 0.6],
    [WR - 0.03, hw * 0.94],
    [R + 0.018, hw],
    [R, hw * 0.83],
  ].map(([r, a]) => new T.Vector2(r, a * side))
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
  const st = typeof style === 'string' ? { style } : style || { style: 'steel' }
  const spokes = st.spokes ?? 0
  // dark barrel and rim lip
  cyl(R - 0.006, R - 0.006, hw * 1.75, 0, C.darkSteel, 14)
  cyl(R + 0.003, R + 0.003, 0.02, hw * 0.86, st.lip ?? C.steel, 16)
  cyl(R * 0.72, R * 0.72, 0.024, hw * 0.28, C.darkSteel, 12, false)
  if (spokes) {
    const face = hw * 0.82
    // dark pockets behind the spokes
    cyl(R * 0.95, R * 0.95, 0.012, face - 0.022, C.black, 16, false)
    // spokes
    for (let i = 0; i < spokes; i++) {
      const a = (i / spokes) * PI * 2
      const r0 = R * 0.26,
        r1 = R - 0.014,
        len = r1 - r0
      sink.box(
        st.alloy ?? C.alloy,
        side * (face - 0.008),
        cos(a) * (r0 + len / 2),
        sin(a) * (r0 + len / 2),
        0.026,
        len,
        st.wide ? 0.062 : 0.042,
        a,
        0,
        0,
      )
      if (st.split) {
        sink.box(st.alloy ?? C.alloy, side * (face - 0.006), cos(a + 0.1) * (r0 + len / 2), sin(a + 0.1) * (r0 + len / 2), 0.018, len * 0.86, 0.026, a + 0.1, 0, 0)
      }
    }
    // centre cap and lug nuts
    cyl(0.07, 0.072, 0.022, face, st.cap ?? C.chrome, 14, false)
    cyl(0.032, 0.03, 0.012, face + 0.018, st.cap ?? C.chrome, 10, false)
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * PI * 2 + 0.4
      cyl(0.012, 0.012, 0.02, face + 0.012, C.steel, 6)
      sink.box(C.darkSteel, side * (face + 0.014), cos(a) * 0.1, sin(a) * 0.1, 0.012, 0.022, 0.022)
    }
  } else {
    // steel wheel with dome hubcap (sizes follow the rim radius)
    const cap = st.cap ?? C.rim
    const face = hw * 0.84
    const f = R / 0.1778
    cyl(0.152 * f, 0.158 * f, 0.012, face - 0.006, cap, 18, false)
    cyl(0.112 * f, 0.148 * f, 0.016, face + 0.002, cap, 18, false)
    cyl(0.07 * f, 0.114 * f, 0.012, face + 0.01, cap, 16, false)
    cyl(0.044 * f, 0.071 * f, 0.01, face + 0.017, cap, 14, false)
    cyl(0.03 * f, 0.032 * f, 0.006, face + 0.023, C.chrome, 10, false)
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * PI * 2 + 0.15
      sink.box(C.darkSteel, side * (face + 0.001), 0.133 * f * cos(a), 0.133 * f * sin(a), 0.008, 0.024, 0.012 * f, a, 0, 0)
    }
  }
}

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
function wrapTwo(a, b) {
  const chromeCols = new Set([C.alloy, C.chrome, C.rim])
  return {
    seg: a.seg,
    geo(g, col, fn) {
      ;(chromeCols.has(col) ? b : a).geo(g, col, fn)
    },
    box(col, x, y, z, w, h, d, rx, ry, rz) {
      ;(chromeCols.has(col) ? b : a).box(col, x, y, z, w, h, d, rx, ry, rz)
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

// ============================ assembly ============================
export function buildParts(D, color, o = {}) {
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
  addSide(parts, 1, color, D)
  addSide(parts, -1, color, D)
  addHood(parts, color, D)
  addFrontFace(parts, color, D)
  addGrille(parts, color, D)
  addCabin(parts, color, D)
  if (D.pickup) addBed(parts, color, D)
  addTrunk(parts, color, D)
  addRearFace(parts, color, D)
  addBumpers(parts, color, D)
  addHeadLamps(parts, color, D, blink)
  addTailLamps(parts, color, D, stop, reverse, blink)
  addDetails(parts, color, D)
  if (o.interior !== false && !o.lite) addInterior(parts, color, D)
  if (!dynamic) {
    const seg = o.lite ? 12 : 14
    for (const s of [-1, 1]) {
      for (const [axle, tx] of [
        [D.AXF, D.TF],
        [D.AXR, D.TR],
      ]) {
        const tmpT = new Part(),
          tmpC = new Part()
        carWheelIntoSink(wrapTwo(partSink(tmpT, seg), partSink(tmpC, seg)), s, D, D.wheel)
        appendShift(parts.trim, tmpT, s * tx, D.WR, axle)
        appendShift(parts.chrome, tmpC, s * tx, D.WR, axle)
      }
    }
  }
  return { parts, stop, reverse, blink }
}

// ============================ materials (one shared 7-material set) ============================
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
  mat.customProgramCacheKey = () => 'shell' + spec.join('_')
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
export const materials = { paintMat, trimMat, chromeMat, glassMat, lensMat, litMat, interiorMat }

// ============================ game wiring ============================
export function buildCarAPI(D, b, lights, id, color, w, len, dynamic, blinkBatch) {
  const api = {
    wheel: D.WR,
    axleF: D.AXF,
    axleB: D.AXR,
    belt: D.shoulderY((D.GW.z0 + D.GW.z2) / 2),
    roof: D.ROOF,
    back: D.GW.z3,
    c: D.GW.z2,
    pickup: !!D.pickup,
    soren: false,
    pride: false,
    p405: !!D.p405,
    glx: !!D.glx,
    hatch: !!D.hatch,
    hubX: [D.TF, D.TR],
    bodyHalf: D.HW,
    tail: D.tail,
    tag: D.tag,
  }
  const { parts, stop, reverse, blink } = buildParts(D, color, {
    dynamic,
    interior: !!dynamic,
    lite: !dynamic,
  })
  const wheel = D.WR
  const paintGroup = { children: [] }
  api.finish = (chassis) => {
    const add = (part, material, shadow = true) => {
      if (!part || !part.p.length) return null
      const mesh = new T.Mesh(part.geometry(), material)
      mesh.castShadow = shadow
      mesh.receiveShadow = true
      mesh.position.y = -wheel
      chassis.add(mesh)
      return mesh
    }
    const paintMesh = add(parts.paint, paintMat, true)
    if (paintMesh) paintGroup.children.push(paintMesh)
    add(parts.trim, trimMat)
    add(parts.chrome, chromeMat)
    add(parts.glass, glassMat, false)
    add(parts.lens, lensMat, false)
    add(parts.lit, litMat, false)
    add(parts.interior, interiorMat, false)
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
  api.deform = (plates) => deformable(paintGroup, plates, w, len)
  return api
}

export function carGeometry(D, color, opts = {}) {
  return buildParts(D, color, opts)
}

// Wheel for the game's wheel hub batch (models.js Batch: pos / nor / rgb / idx / box).
export function wheelFor(D, parts, side) {
  carWheelIntoSink(batchSink(parts), side, D, D.wheel)
}

// Coarse far LOD for traffic: one vertex-coloured batch mesh sized for the car.
export function farCar(D, far, color) {
  const { WR: wheel, AXF: axleF, AXR: axleB } = D
  const L = D.LH - 0.13
  const dark = 0x1c1f24,
    plastic = 0x33373d,
    edge = 0xaab3b9
  const belt = D.shoulderY(0),
    roof = D.ROOF,
    W = D.HW
  far.box(color, 0, (belt + 0.28) / 2, 0, D.W * 0.96, belt - 0.28, D.L - 0.12)
  far.box(plastic, 0, 0.28, 0, D.W * 0.94, 0.18, D.L - 0.22)
  // bonnet and boot faces
  far.face(
    color,
    [-D.XFF * 0.92, D.hoodY(D.zFC) - 0.01, D.zFC + 0.06],
    [D.XFF * 0.92, D.hoodY(D.zFC) - 0.01, D.zFC + 0.06],
    [D.topRowX(D.GW.z0), D.shoulderY(D.GW.z0), D.GW.z0],
    [-D.topRowX(D.GW.z0), D.shoulderY(D.GW.z0), D.GW.z0],
    true,
  )
  far.face(
    color,
    [-D.topRowX(D.GW.z3), D.shoulderY(D.GW.z3), D.GW.z3],
    [D.topRowX(D.GW.z3), D.shoulderY(D.GW.z3), D.GW.z3],
    [D.XFR * 0.92, D.deckY(D.zRC) - 0.01, D.zRC - 0.05],
    [-D.XFR * 0.92, D.deckY(D.zRC) - 0.01, D.zRC - 0.05],
    true,
  )
  // roof and glass
  const { z1, z2, z0, z3 } = D.GW
  far.box(color, 0, roof - 0.03, (z1 + z2) / 2, D.edgeX((z1 + z2) / 2) * 1.9, 0.05, z2 - z1 + 0.04)
  far.face(
    0x223c4e,
    [-D.edgeX(z0) * 0.85, D.shoulderY(z0) + 0.02, z0],
    [D.edgeX(z0) * 0.85, D.shoulderY(z0) + 0.02, z0],
    [D.edgeX(z1) * 0.85, D.edgeY(z1) - 0.02, z1],
    [-D.edgeX(z1) * 0.85, D.edgeY(z1) - 0.02, z1],
    true,
  )
  if (!D.pickup)
    far.face(
      0x1b3242,
      [-D.edgeX(z2) * 0.85, D.edgeY(z2) - 0.02, z2],
      [D.edgeX(z2) * 0.85, D.edgeY(z2) - 0.02, z2],
      [D.edgeX(z3) * 0.85, D.shoulderY(z3) + 0.02, z3],
      [-D.edgeX(z3) * 0.85, D.shoulderY(z3) + 0.02, z3],
      true,
    )
  for (const s of [-1, 1]) {
    far.face(
      0x1e3646,
      [s * D.topRowX(z0) * 0.96, D.shoulderY(z0) + 0.03, z0],
      [s * D.edgeX(z1) * 0.95, D.edgeY(z1) - 0.03, z1],
      [s * D.edgeX(z2) * 0.95, D.edgeY(z2) - 0.03, z2],
      [s * D.topRowX(z3) * 0.96, D.shoulderY(z3) + 0.03, z3],
      s < 0,
    )
    for (const z of [axleF, axleB]) {
      far.part('round', 0x1b1d21, s * (W - 0.045), wheel, z, wheel * 2, D.TW + 0.01, wheel * 2, 0, 0, PI / 2)
      far.part('round', D.wheel && D.wheel.spokes ? edge : D.wheel?.cap ?? edge, s * (W - 0.02), wheel, z, wheel * 1.06, 0.02, wheel * 1.06, 0, 0, PI / 2)
    }
    const lamp = D.lamp
    far.box(0x1c2230, s * lamp.x, lamp.y, D.zFC - 0.04, lamp.w, lamp.h, 0.06)
    far.box(0xe9f1f7, s * lamp.x, lamp.y, D.zFC - 0.055, lamp.w * 0.8, lamp.h * 0.7, 0.045)
    if (D.tail) {
      const t = D.tail,
        tc = (t.x0 + t.x1) / 2
      far.box(0x9a1512, s * tc, (t.y0 + t.y1) / 2, D.zRC + 0.02, t.x1 - t.x0, t.y1 - t.y0, 0.055)
      far.box(0xff3524, s * tc, (t.y0 + t.y1) / 2, D.zRC + 0.045, (t.x1 - t.x0) * 0.78, (t.y1 - t.y0) * 0.55, 0.03)
    }
  }
  if (D.grille) {
    const g = D.grille
    far.box(dark, 0, (g.bot + g.top) / 2, D.faceZ(0) - 0.02, g.hwTop * 1.5, g.top - g.bot, 0.04)
    for (let i = 0; i < (g.bars ?? 2); i++) {
      const y = lerp(g.bot, g.top, (i + 1) / ((g.bars ?? 2) + 1))
      far.box(g.barCol === 'black' ? plastic : edge, 0, y, D.faceZ(0) - 0.045, g.hwTop * 1.35, 0.008, 0.008)
    }
  }
  const bcol = D.bumper?.front === 'plastic' ? plastic : color
  far.box(bcol, 0, D.bumper?.y ?? 0.44, D.zFC - 0.022, D.W, 0.27, 0.14)
  far.box(D.bumper?.rear === 'plastic' ? plastic : color, 0, D.bumper?.y ?? 0.44, D.zRC + 0.02, D.W, 0.26, 0.14)
  far.box(plastic, 0, 0.3, D.zFC - 0.03, D.W - 0.03, 0.07, 0.1)
  far.box(0x9aa0a5, 0, 0.56, D.zFC - 0.095, 0.44, 0.115, 0.02)
  far.box(0x9aa0a5, 0, 0.655, D.zRC + 0.085, 0.44, 0.115, 0.02)
  if (D.pickup) far.box(color, 0, D.deckY(0) - 0.02, (D.GW.z3 + D.zRC) / 2, D.W * 0.94, 0.06, D.zRC - D.GW.z3)
  void L
}
