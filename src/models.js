import { peykan, peykanWheel } from './peykan'
import { soren as sorenCar, sorenWheel, sorenFar } from './soren.js'
import { pride as prideCar, prideWheel, prideFar } from './pride.js'
import { p405 as p405Car, p405Wheel, p405Far } from './p405.js'
import { p206 as p206Car, p206Wheel, p206Far } from './p206.js'
import { samand as samandCar, samandWheel, samandFar } from './samand.js'
import { pickup as pickupCar, pickupWheel, pickupFar } from './pickup.js'
import { classic as classicCar, classicWheel, classicFar } from './classic.js'
import { p405glx as glxCar, p405glxWheel as glxWheel, p405glxFar as glxFar } from './p405glx.js'
import { cg125 } from './cg125.js'
import { cb125 } from './cb125.js'
import { cb400 } from './cb400.js'
import { xl125 } from './xl125.js'
import { blows, reachAt } from './boxing'
import { finishSleeve, sunriseHead, sunriseCoat, sunriseArm, satin } from './sunrise'
import { deformable } from './impact'
import { cinemaHead } from './cinema'
import { tailor, details } from './wardrobe'
import { form } from './portraits'
import { sculptFace, skinTones, hairTones } from './faces'
import { readyPose, hold, handlebar, present } from './arms'
import { localCar, tire, tagCar } from './body'
import { sizes } from './physics'
import * as T from 'three'
import { styles, dyes, isBike } from './shared'
const PI = Math.PI,
  cube = new T.BoxGeometry(),
  icosa = new T.IcosahedronGeometry(0.5, 0),
  rock = new T.DodecahedronGeometry(0.5, 0)
const cylinder = new T.CylinderGeometry(0.5, 0.5, 1, 10, 1),
  point = new T.CylinderGeometry(0.3, 0.5, 1, 8)
const shapes = { box: cube, rock, ico: icosa, round: cylinder, taper: point }
const tmp = new T.Vector3(),
  rot = new T.Euler(),
  tint = new T.Color()
export const matte = new T.MeshLambertMaterial({ vertexColors: true })
export const unlit = new T.MeshBasicMaterial({ vertexColors: true })
// Merge repeated primitives directly into one indexed, vertex-coloured buffer per chunk.
export class Batch {
  constructor() {
    this.pos = []
    this.nor = []
    this.rgb = []
    this.idx = []
  }
  face(col, a, b, c, d, flip = false) {
    const base = this.pos.length / 3,
      verts = flip ? [a, d, c, b] : [a, b, c, d]
    const normal = new T.Vector3().fromArray(verts[1]).sub(tmp.fromArray(verts[0]))
    normal.cross(tmp.set(c[0] - a[0], c[1] - a[1], c[2] - a[2])).normalize()
    tint.set(col)
    for (const v of verts) {
      this.pos.push(...v)
      this.nor.push(normal.x, normal.y, normal.z)
      this.rgb.push(tint.r, tint.g, tint.b)
    }
    this.idx.push(base, base + 1, base + 2, base, base + 2, base + 3)
    return this
  }
  part(kind, col, x, y, z, w, h, d, rx = 0, ry = 0, rz = 0) {
    const g = shapes[kind],
      { position: p, normal: n } = g.attributes,
      base = this.pos.length / 3,
      rotate = rx || ry || rz
    if (rotate) rot.set(rx, ry, rz)
    tint.set(col)
    for (let i = 0; i < p.count; i++) {
      tmp.set(p.getX(i) * w, p.getY(i) * h, p.getZ(i) * d)
      if (rotate) tmp.applyEuler(rot)
      this.pos.push(tmp.x + x, tmp.y + y, tmp.z + z)
      tmp.set(n.getX(i) / w, n.getY(i) / h, n.getZ(i) / d).normalize()
      if (rotate) tmp.applyEuler(rot)
      this.nor.push(tmp.x, tmp.y, tmp.z)
      this.rgb.push(tint.r, tint.g, tint.b)
    }
    if (g.index) for (const i of g.index.array) this.idx.push(i + base)
    else for (let i = 0; i < p.count; i++) this.idx.push(i + base)
    return this
  }
  box(...args) {
    return this.part('box', ...args)
  }
  ball(...args) {
    return this.part('rock', ...args)
  }
  finish(parent, material = matte, shadow = true) {
    const g = new T.BufferGeometry()
    for (const [key, data] of [
      ['position', this.pos],
      ['normal', this.nor],
      ['color', this.rgb],
    ])
      g.setAttribute(key, new T.Float32BufferAttribute(data, 3))
    g.setIndex(this.idx)
    const mesh = new T.Mesh(g, material)
    mesh.castShadow = shadow
    mesh.receiveShadow = material === matte
    parent.add(mesh)
    return mesh
  }
}
export function disposeModel(obj) {
  if (!obj) return
  obj.removeFromParent()
  obj.traverse((m) => {
    if (m.geometry && !m.userData.shared && !m.userData.pooled) m.geometry.dispose()
  })
}
let blobMaterial
const plane = new T.PlaneGeometry()
export function shadow(parent, w, d) {
  if (!blobMaterial) {
    const c = document.createElement('canvas')
    c.width = c.height = 64
    const ctx = c.getContext('2d'),
      g = ctx.createRadialGradient(32, 32, 1, 32, 32, 32)
    g.addColorStop(0, '#090927a6')
    g.addColorStop(0.55, '#080d2685')
    g.addColorStop(1, '#0c112200')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, 64, 64)
    blobMaterial = new T.MeshBasicMaterial({
      map: new T.CanvasTexture(c),
      transparent: true,
      depthWrite: false,
    })
  }
  const mesh = new T.Mesh(plane, blobMaterial)
  mesh.userData.shared = true
  mesh.rotation.x = -PI / 2
  mesh.scale.set(w, d, 1)
  mesh.position.y = 0.038
  parent.add(mesh)
}
export function character(id, outfit = 0, simple = false, role = '') {
  const nova = id === 6
  if (nova) simple = false
  const root = new T.Group(),
    body = new T.Group(),
    b = new Batch(),
    woman = id >= 3 && !nova
  const factionTone = {
    clown: 0x168890,
    hunter: 0x202c42,
    dealer: 0x734790,
    guard: 0x412c64,
    wolf: 0x9d4c22,
    panther: 0x982334,
  }[role]
  const jacket =
      factionTone ||
      (role === 'cult'
        ? 0x392343
        : role === 'follower'
          ? 0x4f415e
          : role === 'boss'
            ? 0x381e41
            : role === 'police'
              ? 0x206656
              : role === 'rival'
                ? 0x912339
                : dyes[outfit] || styles[id]),
    skin = skinTones[id]
  const hair = hairTones[id],
    pants = id === 1 ? 0x425674 : 0x252634,
    white = 0xf6edd8,
    accent = [0xffb019, 0x68ccc9, 0x67708b, 0x86d3d4, 0xb52135, 0xfbefe3, 0x087587][id]
  root.add(body)
  const pivot = new T.Group(),
    chest = new T.Group()
  body.add(pivot)
  pivot.add(chest)
  pivot.position.y = 0.964
  chest.position.y = -0.964
  const fitted = woman && !simple
  const hero = !simple && (!role || role === 'cult' || role === 'maker' || role === 'florist')
  const head = !simple ? new Batch() : b
  let neck

  if (nova) sunriseCoat(b, jacket, skin)
  else if (fitted) {
    const seam = id === 3 ? 0x0e5669 : id === 4 ? 0x946142 : 0x895945
    const lapel = id === 3 ? 0x69dfcd : id === 4 ? 0xc3384d : 0xf9f4ed
    const base = id === 3 ? 0x273342 : id === 4 ? 0xffead5 : 0x364459
    form(b, pants, [
      [0.799, 0.142, 0.098],
      [0.858, 0.219, 0.147],
      [0.921, 0.218, 0.153],
      [0.997, 0.191, 0.132],
    ])
    form(b, jacket, [
      [0.915, 0.227, 0.162],
      [1.045, 0.187, 0.134],
      [1.124, 0.175, 0.133],
      [1.27, 0.214, 0.167],
      [1.377, 0.243, 0.148],
      [1.445, 0.244, 0.117],
      [1.502, 0.105, 0.097],
    ])
    // Layered jacket, raised collar, waist band and individual seams.
    form(
      b,
      base,
      [
        [1.27, 0.121, 0.143],
        [1.477, 0.121, 0.122],
        [1.51, 0.086, 0.093],
      ],
      12,
    )
    const lining = [
      [0.946, 0.042, -0.17],
      [1.13, 0.061, -0.147],
      [1.279, 0.077, -0.179],
      [1.381, 0.095, -0.16],
      [1.482, 0.107, -0.133],
    ]
    for (let i = 1; i < lining.length; i++) {
      const [y0, x0, z0] = lining[i - 1],
        [y1, x1, z1] = lining[i]
      b.face(base, [-x0, y0, z0], [-x1, y1, z1], [x1, y1, z1], [x0, y0, z0])
    }
    for (const dir of [-1, 1]) {
      const P = (x, y, z) => [x * dir, y, z]
      b.face(
        lapel,
        P(0.047, 1.182, -0.186),
        P(0.095, 1.484, -0.14),
        P(0.176, 1.44, -0.103),
        P(0.146, 1.333, -0.174),
        dir < 0,
      )
      b.face(
        jacket,
        P(0.039, 0.917, -0.177),
        P(0.04, 1.182, -0.177),
        P(0.156, 1.348, -0.16),
        P(0.185, 0.934, -0.094),
        dir < 0,
      )
      b.box(seam, dir * 0.137, 1.036, -0.104, 0.094, 0.018, 0.036, 0, -dir * 0.46, dir * 0.29)
      b.box(lapel, dir * 0.133, 1.396, 0.101, 0.027, 0.154, 0.034, 0, 0, -dir * 0.42)
      b.box(base, dir * 0.104, 1.211, 0.148, 0.019, 0.266, 0.013, 0, dir * 0.27, dir * 0.18)
      b.ball(jacket, dir * 0.21, 1.4, 0, 0.139, 0.149, 0.209)
    }
    form(b, seam, [
      [0.934, 0.227, 0.165],
      [0.975, 0.217, 0.161],
    ])
    b.box(0xe4b361, 0, 0.955, -0.178, 0.088, 0.05, 0.024)
    for (let i = 0; i < 3; i++) b.ball(0xebbf75, 0.028, 1.04 + 0.085 * i, -0.168, 0.021, 0.022, 0.021)
    if (id === 3) {
      b.box(seam, 0, 1.263, 0.155, 0.209, 0.242, 0.051)
      for (let j = 0; j < 3; j++)
        b.box(lapel, (j - 1) * 0.059, 1.277, 0.186, 0.033, 0.115, 0.013, 0, 0, -0.4)
    }
    if (id === 4) {
      b.ball(accent, 0, 1.446, 0.122, 0.493, 0.228, 0.255)
      b.box(accent, 0.142, 1.301, -0.159, 0.087, 0.363, 0.041, 0.09, 0, -0.129)
    }
    b.part('round', skin, 0, 1.526, 0.005, 0.154, 0.178, 0.149)
    details(b, id, jacket, accent)
  } else if (hero) {
    tailor(b, id, jacket, skin, pants, accent)
  } else {
    b.ball(pants, 0, 0.91, 0, 0.46, 0.34, 0.33)
    b.part('taper', jacket, 0, 1.215, 0, woman ? 0.55 : 0.61, 0.62, 0.4, 0, 0, PI)
    b.box(jacket, 0, 1.06, 0, woman ? 0.36 : 0.415, 0.26, 0.293)
    b.box(id === 3 ? pants : white, 0, 1.24, -0.17, 0.197, 0.49, 0.055)
    b.box(pants, 0, 0.991, -0.01, 0.432, 0.075, 0.32)
    b.box(0xd0a76e, 0, 0.991, -0.18, 0.091, 0.052, 0.025)
    b.part('round', skin, 0, 1.541, 0, 0.175, 0.2, 0.17)
    if (simple) sculptFace(b, id, accent, role, simple)
    for (const s of [-1, 1]) b.box(accent, 0.118 * s, 1.382, -0.172, 0.057, 0.27, 0.059, 0, 0, -s * 0.35)
  }
  if (!simple) {
    neck = nova ? sunriseHead(chest, head, skin) : cinemaHead(chest, head, id, skin, hair, accent, role)
  }
  if (id === 0) {
    b.box(accent, 0, 1.239, 0.172, 0.315, 0.18, 0.025)
    for (let j of [-1, 0, 1]) b.box(jacket, j * 0.078, 1.238, 0.189, 0.038, 0.124, 0.012, 0, 0, -0.44)
    b.box(accent, 0, 1.06, 0.153, 0.273, 0.022, 0.021)
    if (hero) {
      form(b, accent, [
        [1.452, 0.161, 0.097, 0.142],
        [1.488, 0.133, 0.094, 0.133],
      ])
    } else b.box(accent, 0, 1.499, 0.118, 0.415, 0.04, 0.16)
  }
  if ((id === 1 && !hero) || (id === 4 && !fitted)) b.ball(accent, 0, 1.47, 0.112, 0.555, 0.267, 0.36)
  if (id === 3 && !fitted) {
    b.box(jacket, 0, 1.293, 0.179, 0.31, 0.267, 0.043)
    b.box(accent, 0, 1.411, 0.204, 0.31, 0.016, 0.018)
  }
  if (id === 2 && !hero) b.box(0xae2634, 0, 1.26, -0.212, 0.049, 0.35, 0.02)
  if (role === 'clown') {
    for (let i = 0; i < 10; i++) {
      const a = (i * PI) / 5
      b.ball(
        i % 2 ? 0xffae33 : 0xfff3d9,
        0.235 * Math.sin(a),
        1.487,
        0.213 * Math.cos(a),
        0.183,
        0.115,
        0.152,
      )
    }
    for (const y of [1.124, 1.286, 1.407]) b.ball(0xeb3156, 0, y, -0.217, 0.092, 0.094, 0.085)
    for (const s of [-1, 1]) b.box(0x681b47, s * 0.116, 1.24, 0.177, 0.104, 0.151, 0.039, 0, 0, 0.785)
  }
  if (role === 'police') {
    b.box(0xffd065, 0.135, 1.36, -0.19, 0.079, 0.095, 0.023)
    b.box(0xe4ddbc, 0, 1.283, 0.19, 0.38, 0.088, 0.035)
  } else if (factionTone) {
    const tint =
      role === 'hunter'
        ? 0xffc246
        : role === 'wolf'
          ? 0xff9f40
          : role === 'panther'
            ? 0xff6253
            : 0xd9abff
    for (const s of [-1, 1]) {
      b.box(tint, s * 0.116, 1.29, 0.201, 0.06, 0.254, 0.035, 0, 0, s * 0.57)
      b.box(tint, s * 0.166, 1.391, -0.188, 0.083, 0.05, 0.029)
    }
    if (role === 'wolf' || role === 'panther') {
      const wolf = role === 'wolf'
      b.box(0x291e2c, 0, 1.259, 0.223, 0.149, 0.149, 0.027, 0, 0, 0.785)
      if (wolf) {
        b.ball(0xffe6cf, 0, 1.26, 0.247, 0.111, 0.111, 0.018)
        b.ball(0xd63730, 0, 1.26, 0.256, 0.072, 0.072, 0.013)
      } else
        for (const i of [-1, 0, 1])
          b.box(0xffb350, 0.033 * i, 1.254, 0.245, 0.016, 0.091, 0.01, 0, 0, -0.38)
    }
    if (role === 'hunter' || role === 'guard') {
      b.box(0x151d27, 0, 1.278, -0.187, 0.35, 0.29, 0.066)
      b.box(tint, 0, 1.304, -0.226, 0.267, 0.026, 0.016)
      for (let q = -1; q <= 1; q++) b.box(0x484548, 0.103 * q, 1.182, -0.224, 0.09, 0.126, 0.041)
    } else {
      b.box(factionTone, 0, 1.797, 0.012, 0.368, 0.114, 0.395)
      b.box(tint, 0, 1.765, -0.18, 0.34, 0.029, 0.236)
    }
  } else if (role === 'boss') {
    for (const s of [-1, 1]) {
      b.box(0xf8b733, s * 0.119, 1.308, -0.204, 0.052, 0.32, 0.052, 0, 0, -s * 0.59)
      b.box(0xffc752, s * 0.092, 1.299, 0.204, 0.062, 0.27, 0.042, 0, 0, s * 0.77)
    }
    b.ball(0xefbd51, 0, 1.145, -0.223, 0.13, 0.14, 0.064)
  } else if (role === 'rival') {
    b.box(0x282133, 0, 1.596, -0.151, 0.255, 0.119, 0.074)
    b.part('round', 0xeb4837, 0, 1.827, 0, 0.363, 0.053, 0.384)
  }
  b.finish(chest)
  const arms = [],
    legs = [],
    folded = [],
    elbows = [],
    wrists = [],
    knees = [],
    ankles = []
  let helmet, emitter
  const shoe = id === 2 ? hair : id === 3 ? 0x172b3b : id === 4 ? 0x782538 : 0x303443
  for (const s of [-1, 1]) {
    const a = new Batch(),
      l = new Batch(),
      fore = simple ? a : new Batch(),
      shin = simple ? l : new Batch(),
      foot = simple ? l : new Batch()
    const sleeve = fitted ? 0.155 : 0.186
    const hand = simple ? fore : new Batch()
    if (nova) sunriseArm(a, fore, hand, s, jacket, skin)
    else {
      a.ball(jacket, 0, -0.131, 0, sleeve, 0.396, fitted ? 0.18 : 0.223)
      a.ball(jacket, 0, -0.291, 0, sleeve * 0.86, 0.159, sleeve * 0.9)
      if (id === 0) {
        for (const z of [-0.043, 0.028]) {
          a.box(accent, s * 0.075, -0.148, z, 0.034, 0.287, 0.026)
          fore.box(accent, s * 0.073, -0.098, z, 0.018, 0.156, 0.025)
        }
      }
      const ay = simple ? -0.291 : 0
      fore.part('taper', jacket, 0, ay - 0.097, 0, sleeve, 0.251, sleeve, Math.PI)
      fore.part('round', accent, 0, ay - 0.201, 0, sleeve * 0.82, 0.04, sleeve * 0.82)
      const wy = simple ? ay - 0.282 : 0
      hand.ball(skin, 0, wy, -0.016, fitted ? 0.127 : 0.158, 0.185, 0.146)
      hand.ball(skin, -s * 0.052, wy + 0.012, -0.058, 0.064, 0.107, 0.079)
      if (hero) {
        if (id === 1 || id === 2 || id === 5) {
          fore.part('round', 0x22243c, 0, -0.214, 0, sleeve * 0.855, 0.029, sleeve * 0.855)
          if (s < 0) {
            fore.part(
              'round',
              0xd1a369,
              -sleeve * 0.435,
              -0.211,
              0,
              0.081,
              0.017,
              0.081,
              0,
              0,
              Math.PI / 2,
            )
            fore.part(
              'round',
              0x14293b,
              -sleeve * 0.5,
              -0.211,
              0,
              0.062,
              0.015,
              0.062,
              0,
              0,
              Math.PI / 2,
            )
          }
        }
        if (id === 3) {
          a.box(accent, s * sleeve * 0.417, -0.123, -0.034, 0.022, 0.171, 0.023)
          fore.box(accent, s * sleeve * 0.376, -0.093, -0.012, 0.025, 0.165, 0.027)
        }
        for (let j = 0; j < 3; j++) hand.ball(skin, 0, -0.034 + j * 0.028, -0.069, 0.093, 0.041, 0.067)
      }
    }
    const ky = simple ? -0.439 : 0,
      fy = simple ? -0.852 : 0
    if (fitted) {
      form(
        l,
        pants,
        [
          [-0.446, 0.07, 0.084],
          [-0.286, 0.081, 0.099],
          [-0.122, 0.096, 0.124],
          [0.043, 0.103, 0.119],
        ],
        10,
      )
      form(
        shin,
        pants,
        [
          [-0.419, 0.057, 0.063],
          [-0.232, 0.068, 0.084],
          [-0.127, 0.081, 0.091],
          [0.008, 0.071, 0.081],
        ],
        10,
      )
      shin.part('round', shoe, 0, -0.388, 0, 0.139, 0.116, 0.163)
    } else if (hero) {
      form(
        l,
        pants,
        [
          [-0.46, 0.079, 0.098],
          [-0.335, 0.092, 0.109],
          [-0.246, 0.096, 0.119],
          [-0.123, 0.104, 0.134],
          [0.031, 0.109, 0.138],
        ],
        10,
      )
      form(
        shin,
        pants,
        [
          [-0.424, 0.076, 0.085],
          [-0.31, 0.077, 0.081],
          [-0.161, 0.086, 0.102],
          [-0.083, 0.089, 0.101],
          [0.019, 0.083, 0.101],
        ],
        10,
      )
      shin.part('round', shoe, 0, -0.367, 0, 0.166, 0.081, 0.178)
      if (id === 0) l.box(0x323445, s * 0.093, -0.222, 0.008, 0.03, 0.148, 0.156)
    } else {
      l.box(pants, 0, -0.211, 0, 0.177, 0.444, 0.228)
      shin.box(pants, 0, ky - 0.198, 0.006, 0.153, 0.416, 0.176)
    }
    l.ball(pants, 0, -0.431, 0, fitted ? 0.148 : 0.18, 0.166, fitted ? 0.172 : 0.211)
    foot.box(shoe, 0, fy - 0.004, -0.047, fitted ? 0.152 : 0.183, 0.122, fitted ? 0.293 : 0.33)
    foot.box(white, 0, fy - 0.055, -0.047, fitted ? 0.157 : 0.188, 0.035, fitted ? 0.301 : 0.337)
    foot.box(accent, 0, fy + 0.045, -0.109, 0.112, 0.026, 0.057, -0.22)
    if (hero) {
      foot.ball(shoe, 0, fy + 0.01, -0.133, fitted ? 0.159 : 0.194, 0.111, 0.154)
      foot.box(accent, 0, 0.016, 0.099, fitted ? 0.112 : 0.138, 0.032, 0.016)
      for (let j = 0; j < 3; j++)
        foot.box(white, 0, 0.063 - j * 0.003, -0.077 - 0.024 * j, 0.117, 0.012, 0.008)
    }
    if (hero && !nova) finishSleeve(a, fore, hand, foot, s, id, skin, jacket, accent, shoe)
    const arm = a.finish(chest),
      leg = l.finish(body)
    arm.position.set(s * (fitted ? 0.242 : woman ? 0.258 : nova ? 0.322 : 0.286), 1.416, 0)
    leg.position.set(s * (fitted ? 0.105 : 0.115), 0.895, 0)
    arms.push(arm)
    legs.push(leg)
    if (!simple) {
      const elbow = fore.finish(arm),
        knee = shin.finish(leg),
        ankle = foot.finish(knee)
      const wrist = hand.finish(elbow)
      wrist.position.y = -0.282
      wrists.push(wrist)
      arm.userData.home = arm.position.clone()
      elbow.position.y = -0.291
      knee.position.y = -0.439
      ankle.position.y = -0.413
      elbows.push(elbow)
      knees.push(knee)
      ankles.push(ankle)
    }
  }
  root.userData.joints = {
    knees,
    ankles,
    elbows,
    pivot,
    arms,
    neck,
    wrists,
    hips: body,
    spine: chest,
    legs,
  }
  function ridingGear() {
    const b = new Batch()
    b.ball(0x1d2634, 0, 1.86, 0.015, 0.69, 0.76, 0.742)
    b.ball(0x284959, 0, 1.818, -0.155, 0.688, 0.408, 0.609)
    b.box(0x7ab5dc, 0, 1.918, -0.402, 0.308, 0.038, 0.06)
    b.box(0xffc42c, 0, 2.18, 0.068, 0.12, 0.068, 0.37, -0.24)
    b.box(0xffc42c, 0, 1.881, 0.348, 0.12, 0.302, 0.044)
    b.box(0xffc42c, 0, 1.702, 0.322, 0.32, 0.052, 0.04)
    for (const s of [-1, 1]) {
      b.part('round', 0x9ba5b3, s * 0.329, 1.825, -0.04, 0.141, 0.04, 0.141, 0, 0, PI / 2)
      const l = new Batch()
      l.box(pants, 0, -0.11, -0.174, 0.2, 0.468, 0.222, 0.98)
      l.ball(pants, 0, -0.242, -0.364, 0.217, 0.238, 0.218)
      l.box(pants, 0, -0.431, -0.302, 0.162, 0.443, 0.185, -0.29)
      l.box(0x242c3c, 0, -0.697, -0.31, 0.184, 0.146, 0.35)
      l.box(white, 0, -0.77, -0.31, 0.19, 0.04, 0.354)
      const k = l.finish(body)
      k.position.set(s * 0.279, 0.914, 0)
      folded.push(k)
    }
    for (let i = 0; i < b.pos.length; i += 3)
      if (b.pos[i + 1] > 1.5) {
        b.pos[i] *= 0.744
        b.pos[i + 1] = 1.763 + (b.pos[i + 1] - 1.86) * 0.76
        b.pos[i + 2] *= 0.74
      }
    helmet = b.finish(body)
    helmet.position.set(0, -0.116, -0.422)
  }
  root.scale.setScalar(woman ? 0.929 : 0.97)
  if (hero || role === 'clown')
    root.traverse((m) => {
      if (m.material === matte) m.material = satin
    })
  shadow(root, 1.38, 1.09)
  root.userData.animate = (
    t,
    walk = 0,
    jump = false,
    punch = 0,
    rider = false,
    firing = 0,
    weapon = firing ? 0 : -1,
    tilt = 0,
    aimYaw = 0,
    lift = 1,
    clock = t,
    combo = 0,
    guard = 0,
    flinch = 0,
    reload = 0,
    motion = {},
  ) => {
    if (rider && !helmet) ridingGear()
    if (helmet) {
      helmet.visible = rider
      for (const leg of folded) leg.visible = rider
    }
    const armed = weapon >= 0 && !punch && !guard
    if (armed && (emitter?.userData.id !== weapon || emitter.userData.rider !== rider)) {
      disposeModel(emitter)
      emitter = readyPose(Batch, chest, weapon, rider)
      root.userData.tip = emitter.userData.gun.userData.tip
    }
    const pace = rider || jump ? 0 : walk
    const run = Math.max(0, (pace - 0.63) / 0.37)
    const sw = Math.sin(t) * pace,
      side = Math.cos(t) * pace
    const breathe = Math.sin(clock * 2.35 + id) * 0.004 * (1 - pace)
    const idle = rider || jump ? 0 : 1 - pace
    const weight = Math.sin(clock * 1.52 + id) * 0.021 * idle
    const settle = (motion.landing || 0) * 0.112
    const lean = rider ? -0.596 : jump ? -0.13 : -pace * 0.075 - run * 0.105
    body.position.set(
      rider ? 0 : side * 0.026 + weight,
      rider ? 0 : -0.005 - settle - 0.054 * sw * sw + run * (0.045 - 0.063 * sw * sw),
      0,
    )
    body.rotation.y = sw * 0.081 + weight * 0.83
    pivot.rotation.set(
      lean + breathe,
      -sw * (armed ? 0.088 : 0.216) + (motion.turnLean || 0) * 0.68 - weight,
      side * (armed ? 0.028 : 0.061) - weight - (motion.dodge || 0) * 0.34,
      'YXZ',
    )
    pivot.position.y = 0.964 + (rider ? 0 : breathe + 0.012 * side * side)
    const spec = blows[combo] || blows[0],
      hook = spec.hook,
      hand = spec.side
    const reach = reachAt(combo, punch)
    const stance = rider ? 0 : punch ? 1 : guard
    if (stance) {
      body.position.z -= reach * (combo === 5 ? 0.265 : hook ? 0.222 : 0.154)
      body.rotation.y += hand * reach * 0.17
      body.position.x += hand * reach * 0.044
      body.position.y -= 0.036 * stance + (combo === 4 ? -0.027 : 0.027) * reach
      pivot.rotation.x -= 0.106 * reach
      pivot.rotation.y += hand * (reach * (hook ? 0.84 : 0.56) - 0.16 * stance)
      pivot.rotation.z += hand * (hook ? 0.137 : 0.064) * reach
    }
    pivot.rotation.x += flinch * 0.28
    pivot.rotation.z += flinch * 0.145 * (motion.hitSide || 1)
    pivot.rotation.x -= settle * 0.9 + present(reload) * 0.07
    if (neck) {
      neck.visible = !rider
      neck.userData.blink?.(clock)
      const look = armed ? aimYaw * 0.4 : Math.sin(clock * 0.96 + id) * 0.099 * (1 - pace)
      neck.rotation.set(
        -lean * 0.74 - (armed ? tilt * 0.61 * lift : 0) + breathe * 2.7 + 0.091 * flinch,
        look - pivot.rotation.y * 0.7,
        -pivot.rotation.z * 0.58,
        'YXZ',
      )
    }
    let pump = 0
    const load = present(reload)
    if (emitter) {
      emitter.visible = armed
      const recoil = Math.max(0, firing - 0.44) * (weapon === 2 ? 0.29 : 0.16)
      const low = (weapon === 0 ? 0.97 : 0.635) + 0.072 * run + 0.035 * sw
      emitter.rotation.set(
        -lean - (tilt * lift + low * (1 - lift)) * (1 - load) + recoil - 0.19 * load,
        aimYaw + (motion.sway || 0) * Math.sin(clock * 2.35) * (1 - 0.6 * lift),
        0.37 * load,
        'YXZ',
      )
      emitter.position.z = recoil * 0.39 + load * (weapon === 0 ? 0.139 : 0.084)
      emitter.position.x = -0.04 * load
      pump = emitter.userData.gun.userData.cycle(firing, reload, motion.reloadEmpty)
    }
    for (let i = 0; i < 2; i++) {
      const dir = i ? 1 : -1
      legs[i].visible = !rider
      if (!simple) {
        arms[i].position.copy(arms[i].userData.home)
        if (!armed) arms[i].position.y += breathe * 1.6
        elbows[i].rotation.set(0, 0, 0)
        wrists[i].rotation.set(0.08 * pace * dir * sw, 0, dir * 0.037)
        legs[i].rotation.z = dir * 0.03 - side * 0.038
        ankles[i].rotation.z = side * 0.038 - dir * 0.03
      }
      const step = dir * sw
      legs[i].rotation.y = stance && dir === hand ? hand * 0.32 * reach : 0
      const swing = Math.max(0, dir * Math.cos(t))
      if (!simple) {
        // Solve two connected leg segments for a planted foot and a bent recovery step.
        const forward = step * 0.479
        const rise = pace * swing * swing * (0.125 + 0.206 * run)
        const drop = 0.895 + body.position.y - 0.05 - rise
        const bend = Math.acos(
          T.MathUtils.clamp(
            (forward * forward + drop * drop - 0.439 ** 2 - 0.413 ** 2) / (2 * 0.439 * 0.413),
            -1,
            1,
          ),
        )
        const hip =
          Math.atan2(forward, drop) + Math.atan2(0.413 * Math.sin(bend), 0.439 + 0.413 * Math.cos(bend))
        legs[i].rotation.x = jump ? 0.47 + dir * 0.54 : hip
        knees[i].rotation.x = jump ? -1.03 + dir * 0.44 : -bend
        ankles[i].rotation.x = jump ? -0.28 : bend - hip - 0.36 * swing * pace + 0.12 * step
        elbows[i].rotation.x = rider
          ? 0.36
          : punch
            ? 0.09
            : 0.19 + pace * 0.26 + run * 0.68 - 0.145 * step
      } else legs[i].rotation.x = jump ? dir * 0.49 : step * 0.75
      arms[i].rotation.x = rider
        ? 0.94
        : (i === 0 ? punch * 1.77 : 0) - (jump ? dir * 0.65 : step * 0.72 + pace * 0.13 + run * 0.26)
      arms[i].rotation.z = dir * (rider ? 0.16 : jump ? 0.8 : 0.105 + 0.041 * pace)
      arms[i].rotation.y = 0
      if (stance) {
        const hit = dir === hand ? reach : 0
        const guardAngle = 0.343 + hit * (combo === 4 ? 1.279 : hook ? 0.875 : 1.04)
        arms[i].rotation.set(
          T.MathUtils.lerp(arms[i].rotation.x, guardAngle, stance),
          dir * (0.28 + hit * (hook ? 0.31 : 0.029)) * stance,
          T.MathUtils.lerp(arms[i].rotation.z, dir * (0.174 + hit * (hook ? 0.585 : -0.146)), stance),
          'YXZ',
        )
        if (!simple)
          elbows[i].rotation.x = T.MathUtils.lerp(
            elbows[i].rotation.x,
            1.792 - hit * (combo === 4 ? 0.65 : hook ? 0.898 : 1.66),
            stance,
          )
        legs[i].rotation.x -= dir * 0.235 * (1 - pace) * stance
      }
      if (armed && !(rider && i === 0 && weapon === 0)) {
        if (!simple) hold(arms[i], elbows[i], wrists[i], emitter, i, pump, reload)
        else arms[i].rotation.set(1.38 + emitter.rotation.x, -dir * 0.43, 0, 'YXZ')
      } else if (rider && !simple) handlebar(arms[i], elbows[i], wrists[i], pivot, root.scale.x, i)
    }
  }
  return root
}
const dark = 0x1c2230,
  glass = 0x284959,
  edge = 0x899aa7,
  silver = 0xdce1df
const enamel = new T.MeshPhongMaterial({ vertexColors: true, specular: 0x5d6570, shininess: 48 })
// Reflected sky and building bands in view space, without extra scene passes.
const clearcoat = enamel.clone()
clearcoat.shininess = 76
clearcoat.onBeforeCompile = (shader) => {
  shader.fragmentShader = shader.fragmentShader.replace(
    '#include <opaque_fragment>',
    `
    vec3 mirrored = inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix);
    float skyline=.16+.18*step(.45,fract(3.0*mirrored.x+4.0*mirrored.z));
    float horizon=smoothstep(skyline-.055,skyline+.055,mirrored.y);
    float glint=1.-abs(dot(normal,normalize(vViewPosition)));
    float glass=smoothstep(.011,.064,diffuseColor.b-diffuseColor.r);
    float film=glint*glint*.245+.034+glass*.095;
    float skyStrip=1.-smoothstep(.0,.125,abs(mirrored.y-.42));
    vec3 sheen=mix(vec3(.025,.037,.075),vec3(.41,.69,1.),horizon)+skyStrip*vec3(.61,.47,.29);
    float daylight=clamp(length(ambientLightColor)+length(reflectedLight.indirectDiffuse)*2.3,.16,1.);
    float band=1.-smoothstep(.017,.036,abs(mirrored.y-skyline));
    sheen+=vec3(.39,.55,.69)*band*glass;
    outgoingLight=mix(outgoingLight,sheen*(.22+min(1.,length(outgoingLight)))*(.61+daylight*.42),film);
    #include <opaque_fragment>
  `,
  )
}
const stock = new Map()
// One mesh beyond the near zone. Keep the same wheelbase, glass and lamps.
export function setCarRange(model, distance, quality) {
  if (!model.userData.townCar) return
  const [chassis, shadow, far] = model.children
  // Small hysteresis band avoids swapping back and forth at the threshold.
  const limit = [18, 30, 45][quality] + (far.visible ? -1 : 1)
  chassis.visible = distance < limit
  far.visible = !chassis.visible
  shadow.visible = distance < limit + 12
}
// Share the merged, two-batch background cars. Only the player's car needs independent wheels.
export function automobile(id, color, police = false, driveable = false) {
  const root = new T.Group()
  const [w, len] = sizes[id],
    L = len / 2,
    W = w / 2
  if (isBike(id)) {
    const bikes = { 5: cb125, 6: cg125, 9: cb400, 10: xl125 }
    return bikes[id] ? bikes[id](root, id, color) : motorcycle(root, id, color, w, len)
  }
  const key = id + ':' + color
  if (!driveable && !police && stock.has(key)) return stock.get(key).clone()
  const b = new Batch(),
    lights = new Batch(),
    indicators = driveable ? new Batch() : null
  const builders = {
    0: prideCar,
    1: p405Car,
    8: sorenCar,
    2: p206Car,
    3: samandCar,
    4: pickupCar,
    11: classicCar,
    7: glxCar,
  }
  const shape = (builders[id] || (id === 11 ? peykan : localCar))(b, lights, id, color, w, len, driveable, indicators)
  const { wheel, axleF, axleB, belt, roof, back, c, pickup, soren, glx, hatch } = shape
  if (police) {
    const PW = shape.bodyHalf ?? W
    for (const s of [-1, 1]) {
      b.box(0x078a70, s * (PW + 0.012), 0.702, 0, 0.026, 0.172, len - 0.3)
      b.box(0xfaf2db, s * (PW + 0.03), 0.699, -0.402, 0.015, 0.119, 0.242)
    }
    b.box(dark, 0, roof + 0.072, 0, 0.894, 0.059, 0.197)
    lights.box(0xff2020, 0.205, roof + 0.157, 0, 0.4, 0.14, 0.18)
    lights.box(0x208bff, -0.205, roof + 0.157, 0, 0.4, 0.14, 0.18)
  }
  const chassis = new T.Group()
  chassis.position.y = wheel
  root.add(chassis)
  if (b.pos.length) {
    const shell = b.finish(chassis, driveable ? clearcoat : matte)
    shell.receiveShadow = true
    shell.position.y = -wheel
  }
  shape.finish?.(chassis)
  if (lights.pos.length) lights.finish(chassis, unlit, false).position.y = -wheel
  shadow(root, w * 1.93, len * 1.44)
  root.userData.size = { w, len }
  if (driveable) {
    const plates = new T.Group()
    plates.position.y = -wheel
    chassis.add(plates)
    tagCar(
      plates,
      id,
      id === 0 ? 3.735 : id === 1 ? 4.32 : id === 8 ? 4.245 : len,
      id === 8 ? 0.7 : id === 0 ? 0.706 : id === 1 ? 0.655 : id === 11 ? 0.602 : pickup ? 0.585 : 0.685,
      id === 0 ? 3.788 : id === 1 ? 4.34 : id === 8 ? 4.395 : len,
    )
    const wheels = [],
      stop = new Batch(),
      reverse = new Batch()
    for (const side of [-1, 1]) {
      for (const axle of [axleF, axleB]) {
        const hub = new T.Group(),
          parts = new Batch()
        hub.position.set(side * (shape.hubX ? shape.hubX[side < 0 ? 0 : 1] : W - 0.085), wheel, axle)
        root.add(hub)
        if (id === 8) sorenWheel(parts, side)
        else if (id === 0) prideWheel(parts, side)
        else if (id === 1) p405Wheel(parts, side)
        else if (id === 2) p206Wheel(parts, side)
        else if (id === 3) samandWheel(parts, side)
        else if (id === 4) pickupWheel(parts, side)
        else if (id === 7) glxWheel(parts, side)
        else if (id === 11) classicWheel(parts, side)
        else tire(parts, 0, 0, 0, side, wheel, pickup, soren || hatch, true)
        const rim = parts.finish(hub, enamel)
        wheels.push({ hub, rim, side, front: axle < 0 })
      }
      if (shape.dynamic) continue
      const x = side * (W - (pickup ? 0.129 : 0.299))
      const y = pickup ? 0.801 : belt - 0.117
      const tilt = soren ? side * 0.169 : 0
      stop.box(
        0xff3332,
        x,
        y - 0.048,
        L + 0.064,
        pickup ? 0.168 : 0.426,
        pickup ? 0.089 : 0.06,
        0.021,
        0,
        0,
        tilt,
      )
      stop.box(0xffc19b, x, y - 0.044, L + 0.078, pickup ? 0.104 : 0.344, 0.017, 0.007, 0, 0, tilt)
      reverse.box(
        0xfff9d8,
        x - side * (pickup ? 0 : 0.139),
        y + (pickup ? 0.057 : glx ? 0.035 : 0.016),
        L + 0.081,
        0.112,
        0.054,
        0.018,
        0,
        0,
        tilt,
      )
    }
    if (!pickup && !shape.dynamic) {
      const blend = hatch ? 0.881 : 0.106
      stop.box(
        0xff3120,
        0,
        belt + blend * (roof - belt),
        back + blend * (c - back) + 0.032,
        0.429,
        0.043,
        0.039,
      )
    }
    const brake = shape.dynamic ? shape.dynamic.brake : stop.finish(chassis, unlit, false),
      backup = shape.dynamic ? shape.dynamic.backup : reverse.finish(chassis, unlit, false)
    const flash = indicators.finish(chassis, unlit, false)
    flash.position.y = -wheel
    root.userData.hazards = flash
    flash.visible = brake.visible = backup.visible = false
    if (!shape.dynamic) brake.position.y = backup.position.y = -wheel
    root.userData.deform = shape.deform ? shape.deform(plates) : deformable(chassis, plates, w, len)
    root.userData.chassis = chassis
    root.userData.wheels = wheels
    root.userData.brakeLight = brake
    root.userData.roll = (
      travel,
      steer = 0,
      braking = false,
      backing = false,
      load = 0,
      lean = 0,
      locked = false,
      hazard = false,
    ) => {
      for (const { rim, hub, front, side } of wheels) {
        if (front || !locked) rim.rotation.x = (rim.rotation.x - travel / wheel) % (PI * 2)
        if (front) hub.rotation.y = -steer * (0.387 + side * steer * 0.041)
      }
      flash.visible = hazard
      brake.visible = braking
      backup.visible = backing
      chassis.rotation.set(load, 0, lean, 'ZXY')
    }
  } else if (!police) {
    const far = new Batch()
    const center = pickup ? -0.68 : hatch ? 0.264 : 0.061
    const front = pickup ? -1.31 : -1.19
    const a = front + (pickup ? 0.287 : hatch ? 0.82 : 0.562)
    const dy = roof - belt
    if (![0, 1, 2, 3, 4, 7, 8, 11].includes(id)) {
      far.box(color, 0, (belt + 0.266) / 2, 0, w, belt - 0.266, len - 0.086)
      far.box(dark, 0, 0.276, 0, w - 0.22, 0.18, len - 0.427)
      far.box(color, 0, roof, (a + c) * 0.5, w - 0.27, 0.072, c - a + 0.09)
      far.face(
        0x244452,
        [-W + 0.065, belt, front],
        [W - 0.065, belt, front],
        [W - 0.15, roof, a],
        [-W + 0.15, roof, a],
        true,
      )
      far.face(
        0x244452,
        [-W + 0.065, belt, back],
        [W - 0.065, belt, back],
        [W - 0.15, roof, c],
        [-W + 0.15, roof, c],
      )
      if (pickup) far.box(color, 0, 1.271, 1.17, w, 0.449, 2.38)
      for (const s of [-1, 1]) {
        const x = s * (W - 0.065),
          u = s * (W - 0.15)
        far.face(0x223c4e, [x, belt, front], [u, roof, a], [u, roof, c], [x, belt, back], s < 0)
        far.box(dark, s * (W - 0.091), belt + dy * 0.5, center, 0.068, dy, 0.114)
        for (const z of [axleF, axleB]) {
          far.part(
            'round',
            0x1d212b,
            s * (W - 0.042),
            wheel,
            z,
            wheel * 2,
            0.184,
            wheel * 2,
            0,
            0,
            PI / 2,
          )
          far.part(
            'round',
            edge,
            s * (W + 0.053),
            wheel,
            z,
            wheel * 1.12,
            0.024,
            wheel * 1.12,
            0,
            0,
            PI / 2,
          )
        }
        far.box(0xff3524, s * (W - 0.277), belt - 0.131, L - 0.022, 0.439, 0.17, 0.072)
        far.box(0xffefcf, s * (W - 0.277), belt - 0.138, -L + 0.022, 0.453, 0.15, 0.082)
        far.box(dark, 0, 0.393, s * L, w - 0.059, 0.149, 0.04)
      }
    } else if (id === 8) sorenFar(far, color, shape)
    else if (id === 0) prideFar(far, color, shape)
    else if (id === 1) p405Far(far, color, shape)
    else if (id === 2) p206Far(far, color, shape)
    else if (id === 3) samandFar(far, color, shape)
    else if (id === 4) pickupFar(far, color, shape)
    else if (id === 7) glxFar(far, color, shape)
    else classicFar(far, color, shape)
    const distant = far.finish(root, matte, false)
    distant.visible = false
    root.userData.townCar = true
    root.traverse((m) => {
      if (m.geometry) m.userData.pooled = true
    })
    stock.set(key, root.clone())
  }
  return root
}

// Both wheel hubs rotate around their own axle. Frame and rider lean as one.
function motorcycle(root, id, color, w, len) {
  const b = new Batch(),
    lamps = new Batch(),
    wheels = [],
    sport = id === 5,
    heavy = id === 9,
    trail = id === 10,
    lift = trail ? 0.13 : 0
  const rim = heavy ? 0xba3541 : trail ? 0xf9b730 : sport ? 0xfb633f : 0xeac380
  for (const s of [-1, 1]) {
    const r = trail ? (s < 0 ? 0.399 : 0.366) : heavy ? 0.348 : 0.334
    const z = s * (len / 2 - r),
      wh = new Batch(),
      width = heavy ? (s === 1 ? 0.293 : 0.21) : trail ? 0.14 : 0.184
    const hub = (col, d, w) => wh.part('round', col, 0, 0, 0, d, w, d, 0, 0, PI / 2)
    hub(0x141925, r * 2 - (trail ? 0.056 : 0.006), width)
    hub(rim, r * 1.48, width + 0.011)
    hub(dark, r * 1.28, width + 0.017)
    hub(edge, r * 0.57, width + 0.045)
    const n = trail ? 10 : heavy ? 5 : 4
    for (let i = 0; i < n; i++)
      wh.box(
        heavy ? edge : silver,
        0,
        0,
        0,
        width + 0.026,
        r * 1.28,
        trail ? 0.012 : 0.029,
        (i * PI) / n,
      )
    if (trail)
      for (let j = 0; j < 20; j++) {
        const a = (j * PI) / 10
        wh.box(
          0x23252d,
          0,
          Math.cos(a) * (r - 0.025),
          Math.sin(a) * (r - 0.025),
          width + 0.034,
          0.05,
          0.077,
          a,
        )
      }
    const wheel = wh.finish(root)
    wheel.position.set(0, r, z)
    wheel.userData.radius = r
    wheels.push(wheel)
    b.box(
      heavy || trail ? 0xfbbe54 : edge,
      0.141 * s,
      0.66 - lift / 2,
      -0.583 - (trail || heavy ? 0.042 : 0),
      0.057,
      0.803 + lift,
      0.066,
      trail || heavy ? 0.319 : 0.235,
    )
    b.box(
      dark,
      0.141 * s,
      0.434 - lift,
      -0.638 - (trail || heavy ? 0.066 : 0),
      0.082,
      0.338,
      0.084,
      0.235,
    )
    b.box(dark, 0.133 * s, 0.375, 0.385, 0.066, 0.087, 0.629, 0.114)
    b.box(silver, 0.139 * s, 0.541, 0.422, 0.052, 0.47, 0.057, -0.69)
    b.box(dark, s * 0.35, 1.207, -0.458, 0.208, 0.058, 0.063)
    b.box(dark, 0.29 * s, 1.286, -0.489, 0.022, 0.224, 0.022, 0, 0, -s * 0.43)
    b.ball(dark, 0.36 * s, 1.391, -0.5, 0.186, 0.104, 0.083)
    b.box(glass, 0.36 * s, 1.39, -0.461, 0.13, 0.06, 0.02)
    b.box(edge, 0.24 * s, 0.32, -0.087, 0.209, 0.057, 0.089)
    if (!trail) {
      const offset = heavy ? 0.071 : 0
      b.box(0xc3cfce, (0.218 + offset) * s, 0.486, 0.439, 0.115 + offset, 0.129 + offset, 0.538, -0.234)
      b.box(0x3a4049, (0.218 + offset) * s, 0.553, 0.702, 0.089 + offset, 0.092 + offset, 0.03)
    }
    if (heavy) {
      b.ball(color, s * 0.181, 0.707, -0.282, 0.392, 0.719, 0.723, -0.25)
      b.box(0x232537, s * 0.33, 0.756, -0.344, 0.042, 0.262, 0.315, 0.38)
      for (let j = 0; j < 3; j++)
        b.box(0x70767e, s * 0.355, 0.69 + j * 0.063, -0.351 + j * 0.025, 0.02, 0.018, 0.201, -0.25)
      b.box(color, s * 0.29, 0.529, -0.213, 0.097, 0.225, 0.686, 0.41)
      b.box(0xffffff, s * 0.346, 0.563, -0.244, 0.018, 0.044, 0.542, 0.41)
      b.box(color, s * 0.157, 1.033, -0.655, 0.277, 0.206, 0.385, 0.24, 0.31 * s)
      lamps.box(0xeaffff, s * 0.145, 1.041, -0.862, 0.203, 0.053, 0.092, 0.17, 0.32 * s, 0.29 * s)
      b.box(dark, s * 0.14, 0.917, 0.647, 0.114, 0.064, 0.59, -0.193)
    }
    if (trail) {
      b.box(0xfaf1db, s * 0.204, 0.753, 0.347, 0.082, 0.211, 0.523, -0.209)
      for (let i = 0; i < 2; i++)
        b.box(0x161b23, s * 0.25, 0.744, 0.363 + i * 0.078, 0.015, 0.136, 0.045, -0.237)
      b.box(color, s * 0.168, 0.729, -0.256, 0.121, 0.189, 0.496, 0.396)
      b.box(dark, s * 0.163, 0.345, -0.057, 0.039, 0.127, 0.62, 0)
      b.box(0xffbf22, s * 0.413, 1.215, -0.549, 0.238, 0.116, 0.085, 0, -s * 0.411)
    }
    b.box(silver, 0.14 * s, 0.8, -0.215, 0.049, 0.374, 0.39, 0.39)
    lamps.box(0xff9421, 0.2 * s, 0.811, 0.803, 0.072, 0.054, 0.084)
  }
  b.ball(
    color,
    0,
    trail ? 0.81 : heavy ? 0.681 : 0.625,
    trail ? -0.759 : -0.674,
    0.302,
    0.158,
    trail ? 0.727 : 0.647,
  )
  if (heavy) {
    b.box(glass, 0, 1.215, -0.646, 0.41, 0.321, 0.083, 0.695)
    b.ball(color, 0, 0.941, -0.273, 0.628, 0.479, 0.695)
    b.box(color, 0, 0.953, 0.632, 0.443, 0.142, 0.613, -0.259)
    lamps.box(0xf82e22, 0, 1.001, 0.932, 0.353, 0.059, 0.059)
  }
  if (trail) {
    b.box(color, 0, 0.969, 0.699, 0.271, 0.075, 0.751, -0.133)
    b.box(0xe4e9e9, 0, 1.097, -0.638, 0.386, 0.327, 0.067, 0.256)
    b.part('round', edge, 0.173, 0.789, 0.569, 0.128, 0.541, 0.128, 1.42)
    b.box(dark, 0, 0.822, -0.677, 0.198, 0.069, 0.407, 0.057)
    b.box(color, 0, 0.886, -0.839, 0.215, 0.059, 0.522, 0.117)
  }
  b.box(dark, 0, 0.548, 0, 0.385, 0.341, 0.572)
  for (let i = 0; i < 4; i++) b.box(edge, 0, 0.418 + 0.072 * i, -0.126, 0.429, 0.026, 0.267)
  b.box(dark, 0, 0.81, 0.197, 0.439, 0.149, 1.14, -0.095)
  b.ball(color, 0, 0.823, -0.198, 0.534, 0.474, 0.758)
  b.box(color, 0, 0.81, 0.574, 0.461, 0.169, 0.575, 0.105)
  b.box(dark, 0, 0.92, 0.35, trail ? 0.297 : 0.414, 0.112, 0.745, 0.077)
  b.box(dark, 0, 1.178, -0.473, 0.7, 0.057, 0.055)
  b.box(edge, 0, 1.029, -0.478, 0.103, 0.337, 0.1, 0.152)
  b.ball(color, 0, 1.002, -0.605, 0.43, 0.393, 0.384)
  if (sport) {
    b.box(glass, 0, 1.196, -0.588, 0.331, 0.31, 0.069, 0.481)
    b.ball(color, 0, 0.69, -0.314, 0.523, 0.506, 0.422)
  }
  b.box(silver, 0, 0.684, 0.821, 0.203, 0.141, 0.039, 0.18)
  b.box(0x21314b, 0, 0.69, 0.848, 0.141, 0.023, 0.013)
  if (!heavy) lamps.ball(0xfff3b1, 0, 1.015, -0.746, 0.294, 0.215, 0.124)
  lamps.box(0xff332d, 0, 0.841, 0.873, 0.301, 0.084, 0.035)
  b.finish(root).position.y = lift
  lamps.finish(root, unlit, false).position.y = lift
  shadow(root, 1.42, 2.77)
  root.userData.size = { w, len }
  root.userData.roll = (distance, lean) => {
    root.rotation.z = lean
    for (const wh of wheels) wh.rotation.x = (wh.rotation.x - distance / wh.userData.radius) % (PI * 2)
  }
  return root
}
export function seatRider(model, vehicle, lean = 0, id) {
  const lift = (model.scale.x < 0.94 ? 0.252 : 0.207) + (id === 10 ? 0.03 : 0)
  model.rotation.set(0, -vehicle.yaw, lean, 'YXZ')
  model.position.set(
    vehicle.x - Math.cos(vehicle.yaw) * Math.sin(lean) * lift,
    lift,
    vehicle.z - Math.sin(vehicle.yaw) * Math.sin(lean) * lift,
  )
  model.translateZ(0.322)
  model.rotation.z = lean
}
