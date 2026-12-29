import { mountainMaterial } from './surfaces'
import { skydome } from './sky'
import { streetLight, windowGlow } from './streetLight'
import { maskHouse } from './maskHouse'
import { homeHouse } from './homeHouse'
import { streetHour } from './shared'
import { raining } from './drive'
import { district, landmarks3d } from './landscape'
import { display } from './windows'
import { bySquare, deck, isSquare, newsroom } from './networkRoads'
import * as T from 'three'
import { Batch } from './models'
import { outerCity } from './outerCity'
import { LIMIT } from './physics'
import { people, roads, state as S, clamp } from './shared'
const PI = Math.PI,
  half = PI / 2
let seed = 411
function rand() {
  seed = (seed * 16807) % 2147483647
  return seed / 2147483647
}
const pick = (a) => a[Math.floor(rand() * a.length)]
const concrete = 0xd6c6ad,
  stone = 0xb6aca3,
  ink = 0x323d4a,
  frame = 0xebe4d6,
  glass = 0x426078
const boards = [
  'لوازم خانگی',
  'نان سنگک',
  'آبمیوه بستنی',
  'کبابی شاندیز',
  'موبایل آریا',
  'سوپر محله',
  'کتاب‌فروشی',
  'کفش ملی',
  'خشکشویی',
  'سفره‌خانه',
  'ساعت‌سازی',
  'نانوایی',
  'دکوراسیون',
  'بانک شهر',
  'شیرینی‌سرا',
]
const colors = ['#aa2635', '#237066', '#185582', '#b3551f', '#313052']
const walls = [0xc9a581, 0xeccba1, 0xc57750, 0xddd4c2, 0xd5aea0, 0x939f9e, 0xf5dfbd]
const signs = new Map(),
  board = new T.PlaneGeometry(1, 1)
export function sign(parent, txt, x, y, z, w, h, ang = 0, color = '#075957') {
  let key = txt + color
  if (!signs.has(key)) {
    const c = document.createElement('canvas')
    c.width = 512
    c.height = 128
    const g = c.getContext('2d')
    g.fillStyle = color
    g.fillRect(0, 0, 512, 128)
    g.fillStyle = '#ffcf71'
    g.fillRect(0, 116, 512, 7)
    g.fillRect(0, 4, 512, 3)
    g.font = '78px Lale, sans-serif'
    g.direction = 'rtl'
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    g.fillStyle = '#fff9de'
    g.fillText(txt, 256, 61, 456)
    const map = new T.CanvasTexture(c)
    map.colorSpace = T.SRGBColorSpace
    map.anisotropy = 4
    signs.set(key, new T.MeshBasicMaterial({ map }))
  }
  let mesh = new T.Mesh(board, signs.get(key))
  mesh.position.set(x, y, z)
  mesh.rotation.y = ang
  mesh.scale.set(w, h, 1)
  parent.add(mesh)
}
export function tree(b, x, z, h = 5) {
  b.box(0x95856d, x, 0.055, z, 1.38, 0.078, 1.41)
  b.box(0x7f6d57, x, 0.095, z, 1.19, 0.031, 1.19)
  b.part('taper', 0x654333, x, h * 0.26, z, 0.43, h * 0.52, 0.42)
  const leafStart = b.pos.length
  // Low branches and small foliage clusters share the street mesh.
  for (const s of [-1, 1]) {
    b.box(0x72523b, x + 0.24 * s, h * 0.402, z + 0.095 * s, 0.156, h * 0.27, 0.15, 0.25, 0, -0.7 * s)
    b.part(
      'ico',
      s < 0 ? 0x425f36 : 0x84a848,
      x + 0.855 * s,
      h * 0.57,
      z + 0.59 * s,
      h * 0.235,
      h * 0.24,
      h * 0.178,
    )
    for (let i = 0; i < 3; i++)
      b.part(
        'ico',
        i % 2 ? 0xa9b54f : 0x649248,
        x + s * (0.49 - 0.15 * i),
        0.165,
        z + s * (0.42 + 0.06 * i),
        0.23,
        0.25,
        0.19,
      )
  }
  b.ball(pick([0x477f48, 0x57943c, 0x37804c]), x, h * 0.72, z, h * 0.67, h * 0.74, h * 0.61)
  b.ball(pick([0x97b445, 0x6daa4b, 0x92be61]), x - 0.45, h * 0.9, z + 0.25, h * 0.51, h * 0.58, h * 0.52)
  b.ball(0x619339, x - 0.918, h * 0.65, z - 0.206, h * 0.463, h * 0.467, h * 0.531)
  b.ball(0x99b342, x + 0.691, h * 0.73, z + 0.71, h * 0.376, h * 0.379, h * 0.465)
  b.ball(0x779b43, x + 0.76, h * 0.73, z - 0.61, h * 0.406, h * 0.49, h * 0.46)
  // Dappled colours and a cooler, occluded underside baked into each canopy.
  for (let i = leafStart; i < b.pos.length; i += 3) {
    const layer = clamp(b.pos[i + 1] / h, 0, 1)
    const gain = 0.49 + layer * 0.67 + 0.23 * b.nor[i + 1]
    b.rgb[i] *= gain * 0.94
    b.rgb[i + 1] *= gain
    b.rgb[i + 2] = b.rgb[i + 2] * gain + 0.015
  }
}
function lamp(b, x, z, s) {
  // Tricolour street banners with a stitched gold motif.
  for (let i = -1; i <= 1; i++)
    b.box([0xca2a36, 0xfff5df, 0x158357][i + 1], x + 0.535 * s, 5.25 + 0.428 * i, z, 1.14, 0.43, 0.042)
  b.box(0xb72d38, x + 0.54 * s, 5.25, z, 0.2, 0.205, 0.048, 0, 0, 0.785)
  b.box(0x324652, x + 0.55 * s, 5.966, z, 1.28, 0.07, 0.07)
  b.part('taper', ink, x, 3.55, z, 0.21, 7, 0.21)
  b.box(ink, x - s * 0.696, 7.16, z, 1.58, 0.129, 0.124, 0, 0, -s * 0.29)
  b.box(0x353942, x - s * 1.76, 7.36, z, 1.04, 0.245, 0.49)
  b.box(0xffedb5, x - s * 1.76, 7.22, z, 0.83, 0.09, 0.38)
  b.part('round', 0x4f706b, x, 0.59, z, 0.36, 1.16, 0.36)
}
// Local +Z points towards the street. Keep the entrance and respawn aisle clear.
function hospital(b, group, x, width) {
  const sea = 0x137a82,
    white = 0xeaf6f3,
    trim = 0x97cecc
  b.box(white, x, 1.79, -7.3, width, 3.72, 0.3)
  b.box(0xd0e7e7, x, 0.018, -3.6, width, 0.09, 7.2)
  b.box(sea, x, 0.52, -7.11, width, 0.92, 0.07)
  b.box(sea, x, 2.4, -7.08, 7.4, 1.29, 0.1)
  sign(group, 'بیمارستان مهر', x, 2.42, -7, 4.76, 1.13, 0, '#107779')
  b.box(white, x, 0.55, -5.61, 7.15, 1.02, 1.26)
  b.box(sea, x, 1.13, -5.61, 7.3, 0.16, 1.38)
  b.box(trim, x, 0.52, -4.95, 7, 0.54, 0.055)
  sign(group, 'پذیرش', x, 0.64, -4.88, 1.94, 0.57, 0, '#12626a')
  b.box(ink, x - 0.98, 1.47, -5.68, 0.78, 0.45, 0.089)
  b.box(ink, x - 0.98, 1.3, -5.68, 0.12, 0.26, 0.12)
  b.box(0x519caa, x - 0.98, 1.47, -5.63, 0.69, 0.36, 0.011)
  for (const s of [-1, 1]) {
    for (const [px, y, z, sz] of [
      [x + s * 3, 2.44, -6.99, 0.64],
      [x + s * 5.2, 3.78, 0.23, 0.87],
    ]) {
      b.box(white, px, y, z, sz * 0.32, sz, 0.093)
      b.box(white, px, y, z, sz, sz * 0.32, 0.094)
    }
    b.box(sea, x + s * 5.2, 3.77, 0.145, 1.26, 1.17, 0.071)
    b.box(white, x + s * 8.83, 1.76, -3.6, 0.295, 3.54, 7.2)
    b.box(0xc9e4e6, x + s * 1.58, 1.53, -2.36, 0.127, 3.04, 4.75)
    b.box(trim, x + s * 1.51, 1.23, -2.36, 0.027, 0.29, 4.75)
    b.box(sea, x + s * 1.48, 1.05, -2.36, 0.057, 0.12, 4.75)
    b.box(white, x + s * 1.02, 3.207, -3, 0.188, 0.064, 5.81)
    b.box(0x558895, x + s * 1.42, 0.321, -3.79, 0.16, 0.51, 0.28)
    b.box(0x16465e, x + s * 1.42, 0.61, -3.79, 0.18, 0.11, 0.29)
    for (let i = 0; i < 5; i++) {
      const a = i * 0.7
      b.box(
        0x438554,
        x + s * (1.38 + Math.sin(a) * 0.1),
        0.68 + 0.03 * i,
        -3.79,
        0.09,
        0.59,
        0.09,
        0,
        0,
        s * (i - 2) * 0.34,
      )
    }
  }
}
function apartment(b, group, x, width, floors, shop, slim) {
  let tint = pick(walls),
    height = floors * 3.16,
    depth = slim ? 9 : 12
  b.box(tint, x, height / 2 + 4.25, -depth / 2, width, height, depth)
  b.box(frame, x, height + 4.45, -depth / 2, width + 0.51, 0.45, depth + 0.57)
  b.box(0x977967, x, height + 5, -6, 4, 1.5, 3)
  b.box(0x609aa6, x + 2.6, height + 5, -2, 1.35, 1.19, 1.35)
  b.box(frame, x + 2.6, height + 5.61, -2, 1.5, 0.1, 1.5)
  if (floors > 2) {
    b.box(ink, x - 1.6, height + 6.46, -5, 0.057, 3.8, 0.057)
    for (const i of [-1, 0, 1])
      b.box(ink, x - 1.6, height + 8 + 0.27 * i, -5, 1.08 + i * 0.18, 0.04, 0.05, 0, 0.47)
    for (let j = 0; j < 4; j++)
      b.box(0x436a7b, x + 2.6, height + 4.75 + j * 0.18, -1.31, 1.08, 0.063, 0.071)
  }
  function pane(tint, x, y, z, w, h, d) {
    const l = x - w * 0.5,
      r = x + w * 0.5,
      u = y + h * 0.5,
      v = y - h * 0.5
    z += d * 0.5
    b.face(tint, [l, v, z], [r, v, z], [r, u, z], [l, u, z])
  }
  // Side facades face the corner streets.
  for (const side of [-1, 1]) {
    const sideX = x + side * (width * 0.5 + 0.026)
    for (let f = 0; f <= floors; f++) {
      const y = f * 3.18 + 2.42
      for (let j = 0; j < 2; j++) {
        const zz = -2.3 - j * 4.05
        const sidePane = (col, shift, w, h) => {
          const a = sideX + side * shift
          b.face(
            col,
            [a, y - h, zz - w],
            [a, y + h, zz - w],
            [a, y + h, zz + w],
            [a, y - h, zz + w],
            side < 0,
          )
        }
        sidePane(ink, 0.035, 1.05, 0.885)
        const corner = b.pos.length / 3
        sidePane(glass, 0.08, 0.96, 0.775)
        if ((f + j + Math.round(x)) % 2 === 0) windowGlow(b, corner, 95)
        sidePane(frame, 0.17, 0.0475, 0.825)
        b.box(concrete, sideX + side * 0.14, y - 0.94, zz, 0.32, 0.115, 2.34)
      }
    }
    b.box(0x887568, sideX, 2.04 + height / 2, -0.33, 0.18, height + 4.18, 0.27)
  }
  const n = Math.floor(width / 3.89)
  for (let row = 0; row < floors; row++) {
    let y = 5.8 + row * 3.16
    b.box(concrete, x, y - 1.42, 0.09, width, 0.21, 0.38)
    for (let col = 0; col < n; col++) {
      let xx = x + width * ((col + 0.5) / n - 0.5)
      pane(ink, xx, y, 0.059, 2.38, 1.84, 0.163)
      const windowStart = b.pos.length / 3
      pane(pick([glass, 0x607a88, 0x86979b, 0x4f676e, 0xf6c783]), xx, y, 0.173, 2.14, 1.65, 0.105)
      const litRoom = Math.abs(
        Math.sin(xx * 13.7 + row * 5.1 + group.position.x * 2.9 + group.position.z),
      )
      if (litRoom < 0.67) windowGlow(b, windowStart, 75 + 135 * litRoom)
      for (let q = 0; q < 2; q++) {
        const start = (windowStart + q) * 3
        for (let k = 0; k < 3; k++) b.rgb[start + k] *= 0.62
      }
      pane(0x344354, xx, y + 0.767, 0.261, 2.17, 0.155, 0.13)
      pane(0x97abae, xx + 0.447, y - 0.595, 0.262, 1.171, 0.227, 0.072)
      pane(frame, xx - 0.16, y, 0.233, 0.08, 1.74, 0.073)
      // Warm curtains and short reflected highlights. No extra draw calls.
      const offset = col % 2 === 0 ? -0.82 : 0.8
      pane(row % 2 ? 0xd4ad87 : 0x9ea8ae, xx + offset, y, 0.265, 0.29, 1.53, 0.03)
      pane(0xcfd6cd, xx + 0.265, y + 0.59, 0.263, 0.67, 0.046, 0.017)
      if (col === 0 || col === n - 1) {
        b.box(0x965037, xx + 0.76, y - 0.82, 1.11, 0.8, 0.29, 0.45)
        for (let j = 0; j < 3; j++)
          b.part(
            'ico',
            j === 1 ? 0xffbc53 : 0xe75656,
            xx + 0.59 + j * 0.18,
            y - 0.32 + 0.05 * (j % 2),
            1.2,
            0.175,
            0.156,
            0.18,
          )
        b.box(ink, xx, y - 0.652, 1.315, 2.95, 0.039, 0.043)
        b.box(frame, xx, y - 1.047, 0.639, 3, 0.192, 1.469)
        b.box(ink, xx, y - 0.325, 1.326, 2.94, 0.09, 0.076)
        for (let i = -1; i <= 1; i++) b.box(ink, xx + i * 1.36, y - 0.65, 1.326, 0.083, 0.73, 0.079)
        b.ball(0x537242, xx + 0.76, y - 0.611, 1.1, 0.78, 0.87, 0.61)
      }
    }
  }
  b.box(ink, x, 3.869, -depth / 2, width, 0.96, depth + 0.06)
  const hospitalShop = shop?.kind === 'health'
  const stripe = hospitalShop ? 0x168c8a : pick([0x0d7670, 0xc03c35, 0xc68624, 0x325585])
  const label = shop?.place || pick(boards)
  sign(
    group,
    label,
    x,
    3.795,
    0.109,
    Math.min(width - 0.55, 9),
    1.21,
    0,
    shop ? '#135467' : pick(colors),
  )
  if (hospitalShop) hospital(b, group, x, width)
  else if (shop) {
    b.box(0xc9b998, x, 1.68, -7.3, width, 3.65, 0.3)
    b.box(0xdac6a0, x, 0.04, -3.6, width, 0.09, 7.2)
    for (let side of [-1, 1]) {
      b.box(0xc9b998, side * (width / 2 - 0.157) + x, 1.7, -3.6, 0.295, 3.54, 7.2)
      for (let j = -2; j <= 2; j++) {
        let shelf = x + side * 5.857,
          sy = 1.48 + j * 0.51
        b.box(ink, shelf, sy, -5.69, 3.875, 0.107, 0.962)
        for (let i = 0; i < 5; i++)
          b.box(
            pick([0xefa733, 0x098575, 0x1d5482, 0xdf5d41, 0x98675d]),
            shelf + (i - 2) * 0.718,
            sy + 0.162,
            -5.69,
            0.55,
            0.3,
            0.654,
          )
      }
    }
    b.box(0x624737, x, 0.524, -5.45, 7, 1.13, 1.2)
    b.box(0xffc760, x, 1.136, -5.45, 7.1, 0.106, 1.22)
    for (let i = -2; i <= 2; i++) {
      b.box(pick([0xdf6928, 0x358a91, 0x76473f, 0x4e4e6d]), x + i * 1.07, 1.421, -5.5, 0.91, 0.51, 0.671)
      b.box(0x7e5437, x + i * 1.07, 1.08, -7, 0.14, 2.43, 0.27)
      b.box(frame, x, 1.23 + i * 0.45, -6.855, 4.78, 0.084, 0.3)
    }
    sign(group, label, x, 2.62, -7, 4.3, 0.96, 0)
  } else b.box(pick([0x7b868d, 0x748688, 0x445667]), x, 1.6, -2, width, 3.2, 3.97)
  for (let s of [-1, 1]) {
    const pane = width / 2 - 1.63
    b.box(ink, x + s * (pane / 2 + 1.53), 1.56, 0, pane, 3.17, 0.23)
    const glassStart = b.pos.length / 3
    b.box(glass, x + s * (pane / 2 + 1.53), 1.64, 0.127, pane - 0.34, 2.43, 0.14)
    windowGlow(b, glassStart, shop ? 78 : 35)
    b.box(0x93afbb, x + s * (pane / 2 + 1.53), 2.52, 0.221, pane - 0.34, 0.27, 0.11)
    b.box(frame, x + s * (width / 2 - 0.186), 1.646, 0.015, 0.384, 3.52, 0.73)
    for (const dx of [-0.65, 0.12]) {
      b.box(
        0x7197a9,
        x + s * (pane / 2 + 1.53) + dx,
        1.46,
        0.209,
        dx > 0 ? 0.48 : 0.13,
        1.98,
        0.049,
        0,
        0,
        -0.52,
      )
    }
    b.box(ink, x + s * (pane / 2 + 1.53), 0.52, 0.217, pane - 0.23, 0.22, 0.115)
    b.box(frame, x + s * (pane / 2 + 1.53), 1.551, 0.247, 0.097, 3.1, 0.107)
  }
  if (shop) {
    for (const s of [-1, 1]) {
      b.part('taper', 0xb35e3a, x + s * 3, 0.385, 0.633, 0.724, 0.677, 0.671, 0, 0, Math.PI)
      b.ball(0x3e7946, x + s * 3, 0.913, 0.633, 0.955, 0.914, 0.834)
      b.ball(0x82a646, x + s * 3, 1.228, 0.633, 0.691, 0.628, 0.681)
    }
  }
  if (shop) {
    // Recessed shop lights, tile joints, brass thresholds and shaded shelf edges.
    for (const i of [-1, 0, 1]) {
      b.box(ink, x + 2.3 * i, 3.14, -1.63, 0.036, 0.79, 0.036)
      b.part('taper', 0xb0683d, x + 2.3 * i, 2.786, -1.63, 0.563, 0.315, 0.563)
      b.part('round', 0xffdc92, x + 2.3 * i, 2.63, -1.63, 0.413, 0.055, 0.413)
      b.box(0x825c40, x + 2.3 * i, 0.091, -3.22, 0.02, 0.007, 6.45)
    }
    for (let i = 0; i < 6; i++) b.box(0xb59f82, x, 0.093, -0.54 - i * 1.065, width - 0.53, 0.009, 0.02)
    b.box(0xcaa76e, x, 0.075, 0.015, 2.845, 0.035, 0.23)
    for (let i = 0; i < 3; i++) b.box(0x9a7754, x, 0.098, -0.066 + i * 0.074, 2.68, 0.012, 0.02)
    display(b, group, x, width, shop, sign)
  }
  const nw = Math.ceil(width / 0.95)
  for (let i = 0; i < nw; i++) {
    const xx = x - width / 2 + ((i + 0.5) * width) / nw,
      c = i % 2 ? stripe : frame
    b.box(c, xx, 3, 0.631, width / nw + 0.01, 0.12, 1.34, 0.215)
    b.box(c, xx, 2.76, 1.27, width / nw + 0.01, 0.279, 0.122)
  }
}
export function buildCity(scene, plaza = false) {
  seed = 411
  const lighting = streetLight(scene)
  const solid = [],
    detail = [],
    base = []
  const lanterns = new T.Group()
  scene.add(lanterns)
  const disc = document.createElement('canvas')
  disc.width = disc.height = 64
  const dc = disc.getContext('2d'),
    halo = dc.createRadialGradient(32, 32, 1, 32, 32, 32)
  for (const [t, color] of [
    [0, '#fffae7ff'],
    [0.11, '#ffda79ba'],
    [0.35, '#ffc45052'],
    [1, '#ffb22f00'],
  ])
    halo.addColorStop(t, color)
  dc.fillStyle = halo
  dc.fillRect(0, 0, 64, 64)
  const lit = new T.SpriteMaterial({
    map: new T.CanvasTexture(disc),
    blending: T.AdditiveBlending,
    transparent: true,
    depthWrite: false,
  })
  function rect(x, z, w, d, h = 18) {
    const r = { x, z, w, d, h, l: x - w / 2, r: x + w / 2, t: z - d / 2, b: z + d / 2 }
    solid.push(r)
  }
  rect(newsroom[0].x - 2.85, newsroom[0].z - 0.68, 2.94, 1.21, 2.6)
  rect(newsroom[1].x, newsroom[1].z, 6.03, 0.65, 3.7)
  // Keep the batched street geometry. Only suppress the indices of a tree or pole
  // when it crosses the sight line from the camera to the player.
  const scenery = []
  function clearView(eye, player) {
    const vx = eye.x - player.x,
      vz = eye.z - player.z
    const distance2 = Math.max(0.001, vx * vx + vz * vz)
    for (const o of scenery) {
      const dx = o.x - player.x,
        dz = o.z - player.z
      if (!o.hidden && (Math.abs(dx) > 16 || Math.abs(dz) > 16)) continue
      const t = clamp((dx * vx + dz * vz) / distance2, 0, 1)
      const radius = o.crown && 1.4 + (eye.y - 1.4) * t > o.crown - 0.25 ? o.radius : 0.5
      const hide = t > 0.04 && (dx - vx * t) ** 2 + (dz - vz * t) ** 2 < radius * radius
      if (hide === o.hidden) continue
      const index = o.mesh.geometry.index
      if (hide) index.array.fill(0, o.start, o.end)
      else index.array.set(o.original, o.start)
      index.addUpdateRange(o.start, o.end - o.start)
      index.needsUpdate = true
      o.hidden = hide
    }
  }
  // Road surface with a fine asphalt grain.
  const c = document.createElement('canvas')
  c.width = c.height = 256
  const g = c.getContext('2d')
  for (let y = 0; y < 256; y++)
    for (let x = 0; x < 256; x++) {
      const v = 75 + rand() * 19
      g.fillStyle = 'rgb(' + v + ',' + (v + 4) + ',' + (v + 10) + ')'
      g.fillRect(x, y, 1, 1)
    }
  const tex = new T.CanvasTexture(c)
  tex.anisotropy = 2
  tex.colorSpace = T.SRGBColorSpace
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  tex.repeat.set(65, 65)
  lighting.asphalt.map = tex
  const ground = new T.Mesh(new T.PlaneGeometry(575, 575), lighting.asphalt)
  // The surface spans the whole viewport. Draw it behind the opaque blocks so depth rejection
  // can skip pixels under pavements and buildings. Keep one grain and one lamp atlas across tiers.
  ground.renderOrder = 90
  const roadLite = new T.MeshLambertMaterial({ map: tex })
  roadLite.color = lighting.asphalt.color
  roadLite.onBeforeCompile = lighting.asphalt.onBeforeCompile
  scene.userData.selectPaving = (quality) => {
    ground.material = quality === 0 ? roadLite : lighting.asphalt
  }
  ground.rotation.x = -half
  ground.position.y = -0.018
  ground.receiveShadow = true
  scene.add(ground)
  const lines = new Batch(),
    lights = new Batch()
  function flat(batch, col, x, y, z, w, h, d) {
    const l = x - w * 0.5,
      r = x + w * 0.5,
      f = z - d * 0.5,
      k = z + d * 0.5
    y += h * 0.5
    batch.face(col, [l, y, f], [l, y, k], [r, y, k], [r, y, f])
  }
  for (let p of roads) {
    for (let i = -232; i < 242; i += 40) {
      if (bySquare(p, i, 20) || bySquare(i, p, 20)) continue
      for (const orient of [0, 1]) {
        const x = orient ? p + 5.2 : i,
          z = orient ? i : p + 5.2
        lines.part('round', 0x353942, x, 0.008, z, 0.82, 0.014, 0.82)
        lines.part('round', 0x64666a, x, 0.018, z, 0.676, 0.013, 0.676)
        for (let k = -2; k <= 2; k++)
          flat(lines, ink, x, 0.028, z + 0.101 * k, 0.47 - 0.054 * Math.abs(k), 0.002, 0.039)
      }
    }
    for (let a = -260; a < 260; a += 8) {
      if (Math.abs(a - Math.round(a / 80) * 80) < 10) continue
      for (let s of [-1, 1]) {
        flat(lines, 0xe4e1ca, p + s * 4.73, 0.001, a, 0.114, 0.009, 3.8)
        flat(lines, 0xe4e1ca, a, 0.001, p + s * 4.73, 3.8, 0.009, 0.114)
        flat(lines, 0xffc462, p + s * 0.12, 0.003, a, 0.087, 0.009, 8)
        flat(lines, 0xffc462, a, 0.003, p + s * 0.12, 8, 0.009, 0.087)
      }
    }
    for (const z of roads) {
      if (isSquare(p, z)) continue
      for (let i = -4; i <= 4; i++)
        for (let s of [-1, 1]) {
          flat(lines, 0xe8e4d7, p + i * 1.48, 0.006, z + s * 9, 0.74, 0.01, 2.3)
          flat(lines, 0xe8e4d7, p + s * 9, 0.006, z + i * 1.48, 2.3, 0.01, 0.74)
        }
      for (let s of [-1, 1]) {
        let tx = p + s * 7.9,
          tz = z + s * 8.15
        rect(tx, tz, 0.18, 0.18, 2.9)
        lights.box(ink, tx, 2.33, tz, 0.123, 4.66, 0.123)
        lights.box(ink, tx, 4.21, tz, 0.501, 1.36, 0.512)
        flat(lines, 0xf4eee2, p + s * 3.48, 0.006, z + s * 10.86, 6.52, 0.01, 0.217)
        flat(lines, 0xf4eee2, p + s * 10.86, 0.006, z - s * 3.48, 0.217, 0.01, 6.52)
        for (let j = -1; j < 2; j++) {
          const col = [0x4a262a, 0x443425, 0x133733][j + 1],
            y = 4.21 - j * 0.413
          lights.ball(col, tx, y, tz + s * 0.262, 0.34, 0.34, 0.19)
          lights.ball(col, tx - s * 0.262, y, tz, 0.19, 0.34, 0.34)
          lights.box(ink, tx, y + 0.184, tz + s * 0.351, 0.402, 0.034, 0.215)
          lights.box(ink, tx - s * 0.351, y + 0.184, tz, 0.215, 0.034, 0.402)
        }
      }
    }
  }
  landmarks3d(scene, rect, sign)
  lines.finish(scene, lighting.paving, false).receiveShadow = true
  lights.finish(scene)
  for (let cx = -200; cx <= 200; cx += 80)
    for (let cz = -200; cz <= 200; cz += 80) {
      if (plaza && cx === 40 && cz === -200) continue
      const b = new Batch(),
        park = cx === 40 && cz === -40,
        gas = cx === -120 && cz === 40
      const objects = []
      function addTree(x, z, h) {
        if (bySquare(x, z, 17) || (x > 13 && x < 67 && Math.abs(z + 80) < 10)) return
        const start = b.idx.length
        tree(b, x, z, h)
        lighting.stamp(x, z, 1.55, 1.55, 0.52)
        lighting.stamp(x + 0.61, z + 0.78, h * 0.56, h * 0.47, 0.28)
        objects.push({ x, z, crown: h * 0.35, radius: h * 0.36, start, end: b.idx.length })
        rect(x, z, 0.58, 0.58, 2.8)
      }
      if (!district(b, cx, cz, addTree, rect) && !outerCity(b, cx, cz, addTree, rect, sign, scene)) {
        b.box(0xbab4ac, cx, -0.056, cz, 65, 0.154, 65)
        for (let s of [-1, 1]) {
          for (let j = 0; j < 4; j++) {
            flat(b, 0x9e9488, cx + s * (28.28 + j * 1.19), 0.023, cz, 0.021, 0.004, 64.7)
            flat(b, 0x9e9488, cx, 0.023, cz + s * (28.28 + j * 1.19), 64.7, 0.004, 0.021)
          }
          b.box(0x766f64, cx + s * 32.916, 0.011, cz, 0.55, 0.032, 64.7)
          b.box(0x766f64, cx, 0.011, cz + s * 32.916, 64.7, 0.032, 0.55)
          for (let i = -16; i <= 16; i++) {
            let tint = i % 2 ? 0x14796e : 0xf9efdb
            if (!bySquare(cx + s * 32.48, cz + i * 1.96, 15))
              b.box(tint, cx + s * 32.48, 0.101, cz + i * 1.96, 0.29, 0.238, 1.96)
            if (!bySquare(cx + i * 1.96, cz + s * 32.48, 15))
              b.box(tint, cx + i * 1.96, 0.101, cz + s * 32.48, 1.96, 0.238, 0.29)
          }
          for (let q = -30; q <= 30; q += 5) {
            flat(b, 0x938f8a, cx + s * 29.5, 0.023, cz + q, 5.6, 0.004, 0.044)
            flat(b, 0x938f8a, cx + q, 0.023, cz + s * 29.5, 0.044, 0.004, 5.6)
          }
          const start = b.idx.length
          lamp(b, cx - s * 31.49, cz + 3, s)
          lighting.stamp(cx - s * 31.49, cz + 3, 1.22, 1.22, 0.55)
          lighting.stamp(cx - s * 33.25, cz + 3, 9.3, 10.6, 0.89, 1)
          objects.push({ x: cx - s * 31.49, z: cz + 3, start, end: b.idx.length })
          rect(cx - s * 31.49, cz + 3, 0.32, 0.32, 2.9)
          const light = new T.Sprite(lit)
          light.position.set(cx - s * 33.25, 7.145, cz + 3)
          light.scale.setScalar(5.5)
          lanterns.add(light)
          for (let dz of [-27, -11, 14, 28]) {
            let x = cx - s * 31.24,
              z = cz + dz
            if (!people.some((p) => Math.hypot(p.x - x, p.z - z) < 3)) {
              addTree(x, z, 4.45 + rand() * 2.2)
            }
            addTree(cx + dz, cz + s * 31, 5.6)
          }
          for (let q of [-21, 21]) {
            let bx = cx - s * 31.15,
              bz = cz + q
            if (people.some((p) => Math.hypot(p.x - bx, p.z - bz) < 3)) continue
            for (let i = 0; i < 3; i++) {
              b.box(0x9d542d, bx + 0.22 * i * s, 0.554, bz, 0.18, 0.091, 2.58)
              b.box(0xb36a37, bx - s * 0.146, 0.776 + 0.191 * i, bz, 0.083, 0.162, 2.58)
            }
            for (let j of [-1, 1]) {
              b.box(ink, bx + 0.174 * s, 0.29, bz + 0.958 * j, 0.47, 0.525, 0.124)
              b.box(ink, bx - s * 0.173, 0.804, bz + 0.958 * j, 0.12, 0.87, 0.113)
            }
            rect(bx + 0.14 * s, bz, 0.68, 2.53, 1.2)
            lighting.stamp(bx + 0.14 * s, bz, 1.22, 2.38, 0.67)
          }
          for (let i = 0; i < 3; i++) {
            b.box(0xcfc5ae, cx - s * 31.32, 0.236, cz - 1.42 - i * 1.36, 1.32, 0.438, 1.38)
            b.ball(
              i === 0 ? 0x729535 : 0x527e45,
              cx - s * 31.32,
              0.649,
              cz - 1.42 - i * 1.36,
              1.52,
              1.06,
              1.99,
            )
          }
          rect(cx - s * 31.32, cz - 2.78, 1.32, 4.1, 0.99)
          rect(cx - s * 31, cz + 6, 0.76, 0.76, 1.3)
          b.box(0x1d615b, cx - s * 31, 0.6, cz + 6, 0.756, 1.2, 0.754)
          b.box(ink, cx - s * 31, 1.221, cz + 6, 0.812, 0.13, 0.81)
          for (let face = 0; face < 2; face++) {
            if ((gas || park) && face) continue
            const group = new T.Group(),
              chunk = new Batch(),
              x = face ? cx : cx - s * 27,
              z = face ? cz - s * 27 : cz
            group.position.set(x, 0, z)
            group.rotation.y = face ? (s === -1 ? 0 : PI) : -s * half
            const count = face ? 2 : 3,
              width = face ? 15 : 18
            for (let i = 0; i < count; i++) {
              let local = (i - (count - 1) / 2) * width,
                px = face ? cx - s * local : x,
                pz = face ? z : cz + local * s
              const npc = !face && people.find((p) => Math.abs(p.x - px) < 5 && Math.abs(p.z - pz) < 9)
              if ((gas || park) && !npc) continue
              const floors = park || gas ? 1 : 1 + Math.floor(rand() * 4)
              const buildingX = px - (face ? 0 : s * 0.28),
                buildingZ = pz - (face ? s * 0.28 : 0)
              lighting.stamp(buildingX, buildingZ, face ? width : 4.7, face ? 4.7 : width, 0.48)
              // Small-radius occlusion at each building return onto the pavement.
              for (const side of [-0.49, 0.49])
                lighting.stamp(
                  buildingX + (face ? side * width : 0),
                  buildingZ + (face ? 0 : side * width),
                  2.65,
                  2.65,
                  0.55,
                )
              lighting.stamp(
                px - (face ? 0 : s * 1.6),
                pz - (face ? s * 1.6 : 0),
                face ? 7 : 4.4,
                face ? 4.4 : 7,
                npc ? 0.86 : 0.33,
                1,
              )
              if (!face && px === -13 && pz === -40) {
                maskHouse(chunk, group, sign, rect, (x, y, z) => {
                  const light = new T.Sprite(lit)
                  light.position.set(-13 + z, y, -40 - x)
                  light.scale.setScalar(1.7)
                  lanterns.add(light)
                })
              } else if (!face && px === -13 && pz === 40) {
                homeHouse(chunk, group, sign, rect, (x, y, z) => {
                  const light = new T.Sprite(lit)
                  light.position.set(-13 + z, y, 40 - x)
                  light.scale.setScalar(1.9)
                  lanterns.add(light)
                })
              } else apartment(chunk, group, local, width, floors, npc, face)
              if (npc) {
                // A recessed accessible shop with an open central doorway.
                npc.door = { x: px - s * 1.5, z: pz, sign: s }
                rect(px + s * 8.45, pz, 7.1, 18)
                for (let j of [-1, 1]) rect(px + s * 2.47, pz + j * 5.25, 4.95, 7.5)
              } else if (!face && px === -13 && pz === -40) rect(-19, -40, 12, 18, 7.88)
              else if (!face && px === -13 && pz === 40) rect(-19, 40, 12, 18, 8.2)
              else
                rect(
                  px + (face ? 0 : s * 6),
                  pz + (face ? s * 4.5 : 0),
                  face ? width : 12,
                  face ? 9 : width,
                )
            }
            if (chunk.pos.length) {
              lighting.finishFacade(chunk, group)
              scene.add(group)
              detail.push({ x, z, group })
            }
          }
        }
        if (park) {
          b.box(0x90b663, cx, 0.019, cz, 52, 0.03, 15)
          b.box(0x90b663, cx, 0.019, cz, 27, 0.03, 52)
          for (let i = -2; i <= 2; i++)
            for (let j of [-1, 1]) {
              addTree(cx + i * 5, cz + j * 19, 6 + rand() * 3)
              b.box(0x537d3e, cx + i * 5, 0.44, cz + j * 15, 4.98, 0.8, 1.4)
            }
          for (let s of [-1, 1]) {
            b.box(0xcea984, cx, 0.042, cz + s * 10, 26, 0.046, 4.6)
            rect(cx, cz + s * 11, 4, 0.87, 0.8)
            rect(cx, cz + s * 15, 25, 1.4, 0.85)
            b.box(0x9c5e33, cx, 0.63, cz + s * 11, 4, 0.21, 0.87)
            for (let j of [-1, 1]) b.box(ink, cx + j * 1.4, 0.29, cz + s * 11, 0.112, 0.6, 0.62)
          }
          b.part('round', frame, cx, 0.43, cz, 10, 0.79, 10)
          b.part('round', 0x31c7cc, cx, 0.85, cz, 9, 0.12, 9)
          b.part('taper', 0x8be4dd, cx, 2.08, cz, 1.9, 2.5, 1.9)
          rect(cx, cz, 8.7, 8.7, 1)
        } else if (gas) {
          b.box(frame, cx, 5.38, cz, 28, 0.77, 24)
          b.box(0xc1352f, cx, 5.52, cz, 28.16, 0.44, 24.16)
          sign(scene, 'پمپ بنزین', cx, 5.59, cz + 12.17, 8, 1.25, 0, '#ba3530')
          for (let i of [-1, 1])
            for (let j of [-1, 1]) {
              b.box(frame, cx + i * 8, 2.68, cz + j * 7, 0.67, 5.25, 0.67)
              b.box(0xe44427, cx + i * 8, 1.05, cz + j * 7, 1.28, 2.1, 1.77)
              b.box(ink, cx + i * 8, 1.48, cz + j * 7, 1.3, 0.6, 1.8)
              rect(cx + i * 8, cz + j * 7, 1.4, 1.8, 5)
            }
        } else {
          b.box(0xb4a69e, cx, 3, cz, 31, 6, 36)
          rect(cx, cz, 30, 36, 6)
        }
      }
      const m = b.finish(scene, lighting.paving)
      m.receiveShadow = true
      for (const o of objects) {
        o.mesh = m
        o.original = m.geometry.index.array.slice(o.start, o.end)
        o.hidden = false
        scenery.push(o)
      }
      base.push({ x: cx, z: cz, group: m })
    }
  const skyline = new Batch(),
    tower = new Batch()
  for (let s of [-1, 1])
    for (let i = -13; i <= 13; i++) {
      const h = 7 + rand() * 14
      for (const k of [-1, 1]) {
        let x = k < 0 ? i * 20 : s * 267,
          z = k < 0 ? s * 267 : i * 20
        if (Math.abs(x) < 4 && z < 0) continue
        skyline.box(pick(walls), x, h * 0.5, z, 19, h, 18)
        rect(x, z, 19, 18)
        for (let j = 1; j < h * 0.295; j++)
          skyline.box(0x667587, x, j * 3, z, k < 0 ? 16 : 19.1, 1.56, k < 0 ? 18.1 : 15)
      }
    }
  // The world is square. Even the innermost face must clear its diagonal
  // plus the longest camera boom and the chord between adjacent samples.
  const ridgeBase = Math.ceil(Math.SQRT2 * LIMIT) + 22
  // Layered ridgelines with per-face light and broken snow caps.
  skyline.finish(scene, undefined, false)
  const granite = mountainMaterial(scene)
  for (let layer = 0; layer < 2; layer++) {
    const ring = [],
      verts = [],
      cols = []
    for (let i = 0; i < 164; i++) {
      const a = (PI * i) / 82,
        r = ridgeBase + 39 + layer * 55 + rand() * 19
      const h = 37 + layer * 54 + 14 * Math.sin(a * 7) + 12 * Math.sin(a * 21) + rand() * 15
      const point = (d, y, shift) => [Math.sin(a + shift) * d, y, Math.cos(a + shift) * d]
      ring.push([
        point(r, h, 0),
        point(r - 12, h * 0.76 + rand() * 11, 0.014),
        point(r - 34, h * 0.51 + rand() * 10, -0.01),
        point(r - 39, -8, 0.013),
      ])
    }
    function facet(a, b, c, tint) {
      verts.push(...a, ...b, ...c)
      const color = new T.Color(tint)
      for (let j = 0; j < 3; j++) cols.push(color.r, color.g, color.b)
    }
    for (let i = 0; i < ring.length; i++) {
      const a = ring[i],
        b = ring[(i + 1) % ring.length]
      for (let j = 0; j < 3; j++) {
        const hue = layer ? (j === 0 ? 0xffeadc : 0x736284) : 0x63577a
        const shade = layer ? (j === 0 ? 0xc1bdd0 : 0x584e75) : 0x47405e
        facet(a[j], a[j + 1], b[j], i % 3 ? hue : shade)
        facet(a[j + 1], b[j + 1], b[j], i % 2 ? shade : hue)
      }
    }
    const geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.Float32BufferAttribute(verts, 3))
    geo.setAttribute('color', new T.Float32BufferAttribute(cols, 3))
    geo.computeVertexNormals()
    const uv = []
    for (let i = 0; i < verts.length; i += 9) {
      const theta = Math.atan2(verts[i], verts[i + 2])
      for (let j = i; j < i + 9; j += 3) {
        let angle = Math.atan2(verts[j], verts[j + 2])
        if (angle - theta > PI) angle -= 2 * PI
        if (angle - theta < -PI) angle += 2 * PI
        uv.push((angle * 27) / PI, verts[j + 1] / 51)
      }
    }
    geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
    const ridge = new T.Mesh(geo, granite)
    ridge.name = 'mountain-ridge'
    scene.add(ridge)
  }
  for (let j = 0; j < 6; j++) {
    const w = j * 0.99
    tower.part('round', 0xe8cda9, 1, 55.25 + w, -278, 11 + w * 1.61, 0.26, 11 + w * 1.61)
  }
  tower.box(0xad9280, 1, 29, -274, 1.36, 53, 0.81)
  tower.part('taper', 0xe8daca, 1, 28, -278, 6, 56, 6)
  for (let i = 0; i < 5; i++)
    tower.part('round', i % 2 ? 0x344351 : 0xeee3d7, 1, 52 + i * 1.7, -278, 12 + i, 1.7, 12 + i)
  tower.part('taper', 0xddd2bb, 1, 62, -278, 9, 4, 9)
  tower.part('taper', 0xd1cdc9, 1, 71, -278, 2, 20, 2)
  const monument = tower.finish(scene, undefined, false)
  monument.scale.y = 1.16
  // These blocks never move. Avoid rebuilding their transforms in each scene pass.
  for (const item of [...detail, ...base]) {
    item.group.updateMatrixWorld(true)
    item.group.traverse((o) => {
      o.matrixAutoUpdate = false
      o.matrixWorldAutoUpdate = false
    })
  }
  return { solid, detail, base, lanterns, clearView, asphalt: ground.material }
}
export function environment(scene, camera, renderer, plaza = false) {
  const sun = new T.DirectionalLight(0xffdfac, 2.14)
  const hemi = new T.HemisphereLight(0xcce8ff, 0xe1b298, 1.64)
  scene.add(sun, sun.target, hemi)
  sun.layers.enable(6)
  hemi.layers.enable(6)
  Object.assign(sun.shadow.camera, { left: -38, right: 38, top: 38, bottom: -38, near: 1, far: 175 })
  sun.shadow.mapSize.set(1024, 1024)
  sun.shadow.normalBias = 0.045
  sun.shadow.bias = -0.00034
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFSoftShadowMap
  renderer.shadowMap.autoUpdate = false
  const sky = skydome(scene)
  const drops = new Float32Array(900 * 6)
  for (let i = 0; i < drops.length; i += 6) {
    drops[i] = rand() * 28 - 14
    drops[i + 1] = rand() * 28 - 14
    drops[i + 2] = rand() * 28 - 14
    drops[i + 3] = drops[i] - 0.033
    drops[i + 4] = drops[i + 1] + 0.16
    drops[i + 5] = drops[i + 2] + 0.012
  }
  const rainGeo = new T.BufferGeometry()
  rainGeo.setAttribute('position', new T.BufferAttribute(drops, 3).setUsage(T.DynamicDrawUsage))
  const rain = new T.LineSegments(
    rainGeo,
    new T.LineBasicMaterial({ color: 0xb5dcff, depthWrite: false, transparent: true, opacity: 0.31 }),
  )
  scene.add(rain)
  // Short-lived rings on the pavement make rain read as touching the ground.
  const ripples = [],
    rippleMax = 48,
    rippleMesh = new T.InstancedMesh(
      new T.RingGeometry(0.5, 0.8, 10).rotateX(-PI / 2),
      new T.MeshBasicMaterial({ color: 0xb9dcff, transparent: true, opacity: 0.3, depthWrite: false }),
      rippleMax,
    ),
    rippleTurn = new T.Quaternion(),
    rippleMatrix = new T.Matrix4(),
    ripplePos = new T.Vector3(),
    rippleScale = new T.Vector3()
  rippleMesh.frustumCulled = false
  rippleMesh.count = 0
  scene.add(rippleMesh)
  let splash = 0
  scene.fog = new T.FogExp2(0xffe6c6, 0.0044)
  const warm = new T.Color(0xffa45b),
    moonlight = new T.Color(0xa6c9ff),
    groundDay = new T.Color(0xf0c4ae),
    groundNight = new T.Color(0xc08982)
  let last = -1,
    shadowTime = -1,
    shadowX = NaN,
    shadowZ = NaN
  const cold = new T.Color(0xcce3ff)
  return (pos, dt, t) => {
    if (!plaza) S.hour = (S.hour + dt * 0.031) % 24
    let hour = plaza ? 15.6 : streetHour(S),
      light = clamp(0.65 + Math.cos(((hour - 12) * PI) / 12) * 1.44, 0.05, 1)
    const dusk = clamp(1 - Math.abs(Math.abs(hour - 12) - 5.9) * 0.58, 0, 1)
    const wet = !plaza && raining(S.weather, S.hour)
    if (scene.userData.streetNight)
      scene.userData.streetNight.value = Math.max(
        wet ? 0.34 : 0,
        1 - T.MathUtils.smoothstep(light, 0.04, 0.99),
      )
    sky(camera, light, dusk, wet, t, S.quality === 0)
    hemi.intensity = 1.09 + light * 0.85
    hemi.color.set(0x899ff8).lerp(cold, light)
    hemi.groundColor.copy(groundNight).lerp(groundDay, light)
    sun.intensity = (light * 2.35 + 0.43 + 1.15 * dusk) * (wet ? 0.36 : 1)
    sun.color
      .set(0xffefce)
      .lerp(warm, dusk)
      .lerp(moonlight, 1 - T.MathUtils.smoothstep(light, 0.04, 0.55))
    const sx = Math.round(pos.x / 6) * 6,
      sz = Math.round(pos.z / 6) * 6
    const air = scene.userData.air
    if (air) {
      air.sun.value.set(-0.31, 0.118 + (0.59 * light + 0.123 * (1 - light)) * (1 - dusk), -1).normalize()
      air.light.value = light
      air.dusk.value = dusk
      air.samples.value = plaza ? 2 : [2, 4, 7][S.quality]
      sun.position.copy(air.sun.value).multiplyScalar(76)
      sun.position.x += sx
      sun.position.z += sz
    } else sun.position.set(sx - 18, 54 - 41 * dusk, sz - 52)
    if (scene.userData.road) scene.userData.road.wet.value = wet ? 1 : 0
    sun.target.position.set(sx, 0, sz)
    sun.castShadow = S.quality > 0
    if (
      S.quality !== last ||
      (S.quality > 0 &&
        (shadowX !== sx || shadowZ !== sz || t - shadowTime > (S.quality === 2 ? 0.052 : 0.13)))
    ) {
      if (S.quality !== last) scene.userData.selectPaving?.(S.quality)
      shadowX = sx
      shadowZ = sz
      last = S.quality
      shadowTime = t
      renderer.shadowMap.needsUpdate = true
    }
    rain.visible = wet
    if (wet) {
      rain.position.copy(camera.position)
      const count = S.quality === 0 ? 300 : S.quality === 1 ? 600 : 900
      rainGeo.setDrawRange(0, count * 2)
      for (let i = 1; i < count * 6; i += 6) {
        drops[i] -= 16 * dt
        if (drops[i] < -14) drops[i] += 28
        drops[i + 3] = drops[i] + 0.148 + 0.017 * (i % 7)
      }
      const positions = rainGeo.attributes.position
      positions.clearUpdateRanges()
      positions.addUpdateRange(0, count * 6)
      positions.needsUpdate = true
      splash += dt * (S.quality === 0 ? 16 : S.quality === 1 ? 26 : 40)
      while (splash >= 1) {
        splash -= 1
        if (ripples.length >= rippleMax) continue
        const a = Math.random() * PI * 2,
          r = Math.sqrt(Math.random()) * 11,
          x = camera.position.x + Math.cos(a) * r,
          z = camera.position.z + Math.sin(a) * r
        ripples.push({ x, z, y: deck(x, z) + 0.042, age: 0, ttl: 0.34, size: 0.16 + Math.random() * 0.2 })
      }
      for (let i = ripples.length - 1; i >= 0; i--)
        if ((ripples[i].age += dt) >= ripples[i].ttl) ripples.splice(i, 1)
      rippleMesh.count = ripples.length
      for (let i = 0; i < ripples.length; i++) {
        const r = ripples[i]
        ripplePos.set(r.x, r.y, r.z)
        rippleScale.setScalar(r.size * (0.3 + r.age / r.ttl))
        rippleMesh.setMatrixAt(i, rippleMatrix.compose(ripplePos, rippleTurn, rippleScale))
      }
      if (rippleMesh.count) rippleMesh.instanceMatrix.needsUpdate = true
    } else if (ripples.length || rippleMesh.count) {
      ripples.length = splash = 0
      rippleMesh.count = 0
    }
    return hour
  }
}
