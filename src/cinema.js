import * as T from 'three'
import { form, lock } from './portraits'
const { sin, cos, PI, abs, exp } = Math
const portraits = new Map()
// Paint only the diffuse layer. Nose, lips, eye sockets, cheek planes and jaw are geometry.
// Coordinates match the frontal projection of the head, not the screen.
function paint(id) {
  if (portraits.has(id)) return portraits.get(id)
  const c = document.createElement('canvas')
  c.width = c.height = 512
  const g = c.getContext('2d')
  if (!g.bezierCurveTo) return new T.MeshLambertMaterial({ color: 0xd08b67 })
  const lady = id >= 3,
    beard = id === 0 || id === 2,
    ink = ['#211825', '#472324', '#25202a', '#271a26', '#6b342f', '#352130'][id]
  g.fillStyle = ['#c9845b', '#de976b', '#bd7857', '#e8a079', '#f7b990', '#e9a47e'][id]
  g.fillRect(0, 0, 512, 512)
  g.translate(256, 0)
  const oval = (x, y, w, h, t) => {
    g.fillStyle = t
    g.beginPath()
    g.ellipse(x, y, w, h, 0, 0, PI * 2)
    g.fill()
  }
  const path = (p, col, stroke = 0) => {
    const a = new Path2D(p)
    if (!stroke) {
      g.fillStyle = col
      g.fill(a)
    } else {
      g.strokeStyle = col
      g.lineWidth = stroke
      g.stroke(a)
    }
  }
  const blend = (x, y, w, h, t) => {
    g.save()
    g.translate(x, y)
    g.scale(w, h)
    const a = g.createRadialGradient(0, 0, 0, 0, 0, 1)
    a.addColorStop(0, t)
    a.addColorStop(1, t.slice(0, 7) + '00')
    oval(0, 0, 1, 1, a)
    g.restore()
  }
  blend(0, 288, 219, 218, '#ffdea366')
  blend(0, 95, 215, 145, '#6e292977')
  if (beard) {
    const a = g.createLinearGradient(0, 290, 0, 484)
    a.addColorStop(0, ink + '65')
    a.addColorStop(1, ink + 'fa')
    g.globalAlpha = id === 0 ? 1 : 0.66
    path(
      'M-235 175 Q-177 250 -177 289 Q-165 327 -85 355 Q0 399 85 355 Q165 327 177 289 L235 175 L236 512 H-236Z',
      a,
    )
    g.globalAlpha = 1
  }
  let seed = id + 171
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  for (const s of [-1, 1]) {
    g.save()
    g.scale(s, 1)
    blend(121, 311, 85, 56, lady ? '#cc34495c' : '#a7402844')
    blend(130, 285, 48, 17, '#ffe7bc55')
    blend(89, 229, 107, 55, '#70202e8e')
    blend(98, 246, 85, 26, lady ? '#80314288' : '#55273049')
    blend(91, 270, 77, 32, '#69252d56')
    blend(84, 281, 55, 9, '#ffdfb966')
    if (id === 1 || id === 4)
      for (let k = 0; k < 57; k++)
        oval(16 + rnd() * 142, 285 + rnd() * 30, 0.6 + rnd() * 2, 1.8, '#853b2943')
    if (beard)
      for (let k = 0; k < 840; k++) {
        const x = rnd() * 180,
          y = 375 - x * x * 0.0016 + rnd() * 113
        if (y < 410 && x < 70) continue
        path('M' + x + ' ' + y + 'l-2 6', ink + '47', 1.6)
      }
    g.save()
    g.translate(0, [0, 3, -4, -1, 3, 1][id])
    if (!lady) {
      g.translate(0, 62)
      g.scale(1, 0.76)
    }
    path('M27 259 Q67 199 146 236 Q94 209 27 259', '#6d302cbb')
    path('M31 260 Q77 207 144 241 Q112 291 45 264Z', '#3c1b27')
    const eye = new Path2D('M33 259 Q78 213 141 240 Q107 281 46 263Z')
    g.save()
    g.clip(eye)
    g.fillStyle = '#ffefe0'
    g.fillRect(19, 190, 154, 104)
    oval(86, 245, 26, 27, '#281a23')
    oval(86, 245, 22, 23, ['#844323', '#985634', '#804634', '#3c8888', '#a05b23', '#61783d'][id])
    // A dark outer limbal ring and fine radial fibres keep the iris legible in the portrait.
    for (let i = 0; i < 28; i++) {
      const a = (i * PI) / 14
      const x = 86 + cos(a) * 15,
        y = 245 + sin(a) * 16
      path(
        'M' + x + ' ' + y + 'l' + cos(a) * 6 + ' ' + sin(a) * 6,
        i % 2 ? '#ffde8670' : '#3b17297a',
        1.25,
      )
    }
    oval(86, 248, 14, 18, '#211622')
    blend(86, 263, 15, 7, '#ffd472a1')
    path('M26 262 Q74 224 155 245 L164 200 H25Z', '#4a202b55')
    blend(78, 238, 12, 10, '#fff5edc7')
    oval(78, 237, 6, 6, '#fffafa')
    oval(95, 252, 3, 3, '#fff7dd')
    g.restore()
    path(
      lady
        ? 'M26 264 Q77 201 140 231 L171 215 Q159 239 122 257 L137 240 Q86 216 26 264'
        : 'M27 261 Q69 211 154 236 L133 245 Q86 217 27 261',
      '#2b1420',
    )
    if (lady)
      for (let k = 0; k < 5; k++) path('M' + (108 + 7 * k) + ' 232q15 -3 20 -15q-3 15 -14 19', '#2b1721')
    g.restore()
    g.translate(0, [0, 4, 10, 5, 0, 2][id])
    path(
      lady
        ? 'M30 204 Q36 190 58 189 L127 174 Q150 173 173 206 Q145 186 129 188 L42 207Z'
        : 'M24 194 Q46 191 122 172 Q145 168 174 200 L134 191 Q111 191 48 216 Q32 217 24 194',
      ink,
    )
    for (let j = 0; j < 20; j++) {
      const x = 51 + j * 4.2
      path('M' + x + ' ' + (lady ? 201 - j * 0.87 : 210 - j * 1.12) + 'l8 -15', '#ffdda539', 1.3)
    }
    for (let k = 0; k < 9; k++) path('M' + (26 + k * 3) + ' 204 l-5 -15', ink + 'ab', 1.8)
    blend(24, 299, 14, 36, '#9b463047')
    blend(16, 336, 27, 10, '#92332e77')
    path('M9 335 Q21 324 30 330 Q28 337 9 335', '#662f2a')
    if (beard) path('M1 345 Q74 346 84 402 Q60 374 1 373Z', ink + 'db')
    g.restore()
  }
  blend(0, 311, 19, 15, '#ffefcc99')
  blend(0, 404, 58, 14, '#74293166')
  blend(0, 428, 49, 22, beard ? '#36262a88' : '#fff0c04a')
  path(
    'M-75 373 Q-51 375 -17 363 Q0 361 0 367 Q10 360 22 364 Q51 375 75 373 Q0 403 -75 373',
    lady ? (id === 3 ? '#8f213a' : '#ae3f48') : '#843e39',
  )
  path('M-67 375 Q0 390 67 375 Q0 420 -67 375', lady ? '#cb4c56' : '#b46349')
  path('M-73 373 Q-36 382 -14 377 Q0 381 14 377 Q36 382 73 373 Q0 392 -73 373', '#571f2b')
  blend(0, 390, 37, 5, '#ffcbafa6')
  if (id === 3) oval(127, 337, 4, 4, '#59252e')
  if (id === 1) path('M-122 185L-111 210L-127 189', '#fac592', 3)
  if (id === 0 || id === 2) {
    path('M-26 405Q-1 397 23 405L12 424L-9 425Z', ink + '76')
    path('M-73 365 Q-64 373 -55 387M71 365Q64 377 56 385', ink + '8d', 5)
  }
  const map = new T.CanvasTexture(c)
  map.colorSpace = T.SRGBColorSpace
  const mat = new T.MeshPhongMaterial({
    map,
    specular: 0x080606,
    shininess: 17,
    emissiveMap: map,
    emissive: 0x626262,
  })
  portraits.set(id, mat)
  return mat
}
function face(group, id) {
  const lady = id >= 3,
    W = [0.158, 0.148, 0.154, 0.143, 0.15, 0.142][id],
    H = [0.371, 0.36, 0.374, 0.365, 0.36, 0.367][id]
  const pos = [],
    uv = [],
    idx = [],
    N = 64,
    R = 54
  const profile = [
    0.172,
    lady ? 0.46 : 0.541,
    lady ? 0.648 : id === 0 ? 0.81 : 0.692,
    id === 0 ? 0.857 : 0.786,
    0.899,
    0.964,
    0.974,
    0.987,
    1,
    0.985,
    0.94,
    0.838,
    0.71,
    0.535,
    0.05,
  ]
  const lump = (x, y, w, h) => exp(-((x / w) ** 2 + (y / h) ** 2))
  for (let i = 0; i <= R; i++) {
    const t = i / R,
      v = (profile.length - 1) * t,
      j = Math.min(profile.length - 2, Math.floor(v))
    const width = T.MathUtils.lerp(profile[j], profile[j + 1], v - j)
    for (let k = 0; k < N; k++) {
      const a = (k * 2 * PI) / N,
        c = cos(a),
        x = sin(a) * width,
        X = abs(x),
        y = 1.556 + H * t
      let z = -0.158 * c * width
      if (c > 0) {
        const shape =
          0.022 * lump(X, t - 0.45, 0.079, 0.185) +
          0.034 * lump(X, t - 0.37, 0.111, 0.056) +
          0.011 * lump(X - 0.106, t - 0.36, 0.062, 0.032) +
          0.008 * lump(X, t - 0.26, 0.203, 0.031) +
          0.009 * lump(X, t - 0.228, 0.189, 0.026) +
          0.011 * lump(X, t - 0.118, 0.24, 0.071) +
          0.011 * lump(X - 0.461, t - 0.403, 0.258, 0.081) -
          0.014 * lump(X - 0.345, t - 0.51, 0.211, 0.066) +
          0.01 * lump(X - 0.37, t - 0.608, 0.28, 0.05)
        z = -0.163 * c ** 0.65 * (1 - 0.37 * exp(-t * 28) - 0.8 * exp((t - 1) * 17)) - shape
      } else z -= 0.101 * exp(-t * 10)
      pos.push(x * W, y, z)
      uv.push(c > 0 ? 0.5 + x * 0.5 : x < 0 ? 0 : 1, c > 0 ? t : 0.63)
      const b = i * N + k,
        d = i * N + ((k + 1) % N)
      if (i) idx.push(b - N, b, d, b - N, d, d - N)
    }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geo.setIndex(idx)
  geo.computeVertexNormals()
  const model = new T.Mesh(geo, paint(id))
  model.receiveShadow = true
  group.add(model)
  // Localized facial expressions. Bake offsets lazily and upload only on a change of expression.
  let expression = 0,
    regions
  group.userData.expression = (mood) => {
    if (expression === mood) return
    if (!regions) {
      regions = []
      for (let v = 0; v < pos.length / 3; v++) {
        const j = v * 3
        if (pos[j + 2] > -0.058) continue
        const x = pos[j] / W,
          X = abs(x),
          y = uv[v * 2 + 1]
        if (y > 0.79 || y < 0.09 || X > 0.806) continue
        const lips = lump(X - 0.272, y - 0.263, 0.149, 0.063),
          mouth = lump(X, y - 0.236, 0.203, 0.07)
        const brow = lump(X - 0.283, y - 0.609, 0.283, 0.052),
          cheek = lump(X - 0.407, y - 0.394, 0.254, 0.104)
        const eye = lump(X - 0.362, y - 0.542, 0.211, 0.041)
        regions.push({ j, lips, mouth, brow, cheek, eye, x })
      }
    }
    const attr = geo.attributes.position
    for (const { j, lips, mouth, brow, cheek, eye, x } of regions) {
      const sign = Math.sign(x)
      let dx = 0,
        dy = 0,
        dz = 0
      if (mood === 1) {
        dx = sign * 0.004 * lips
        dy = 0.0128 * lips + 0.005 * cheek + 0.002 * brow - 0.0015 * eye
        dz = -0.0045 * cheek + 0.002 * lips
      } else if (mood === 2) {
        dy = -0.006 * lips + 0.025 * (abs(x) - 0.482) * brow - 0.0027 * eye
        dz = -0.0038 * brow
      } else if (mood === 3) {
        dy = 0.019 * brow + 0.0035 * eye - 0.009 * mouth
        dx = -sign * 0.006 * lips
        dz = -0.004 * mouth
      }
      attr.array[j] = pos[j] + dx
      attr.array[j + 1] = pos[j + 1] + dy
      attr.array[j + 2] = pos[j + 2] + dz
    }
    attr.needsUpdate = true
    geo.computeVertexNormals()
    expression = mood
  }
  // Blink by narrowing the UV band around the eyelid. No new texture upload per frame.
  if (id !== 0) {
    const points = []
    for (let j = 0; j < uv.length; j += 2) {
      const u = uv[j],
        y = (1 - uv[j + 1]) * 512,
        x = Math.abs(u - 0.5) * 512
      if (x > 31 && x < 151 && y > 207 && y < 288) points.push([j, y, 254 - (x - 64) * 0.095])
    }
    let prev = 0
    group.userData.blink = (t) => {
      const phase = (t + id * 0.489) % 4.7
      const amount = Math.max(0, 1 - Math.abs(phase - 3.85) / 0.111)
      if (!amount && !prev) return
      const layer = geo.attributes.uv
      for (const [j, y, mid] of points) {
        const drift = Math.sign(y - mid) * Math.max(0, 1 - Math.abs(y - mid) / 40) * amount * 27
        layer.array[j + 1] = 1 - (y + drift) / 512
      }
      layer.needsUpdate = true
      prev = amount
    }
  }
}
function curls(b, tone, points, depth) {
  const curve = new T.CatmullRomCurve3(points.map(([x, y, z]) => new T.Vector3(x, y, z)))
  const n = points.length - 1
  lock(
    b,
    tone,
    curve
      .getPoints(n * 3)
      .map((v, i) => [
        ...v.toArray(),
        T.MathUtils.lerp(
          points[Math.floor(i / 3)][3],
          points[Math.min(n, Math.ceil(i / 3))][3],
          (i % 3) / 3,
        ),
      ]),
    depth,
  )
}
function edge(b, color, a, c, r) {
  const v = new T.Vector3(...a),
    w = new T.Vector3(...c)
  const diff = w.clone().sub(v),
    length = diff.length()
  const q = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), diff.normalize())
  const e = new T.Euler().setFromQuaternion(q)
  const center = v.lerp(w, 0.5)
  b.box(color, center.x, center.y, center.z, r, length + 0.002, r, e.x, e.y, e.z)
}
export function cinemaHead(chest, b, id, skin, hair, accent, role) {
  const lady = id >= 3,
    shade = id === 0,
    shine = [0x563441, 0x844439, 0x454451, 0x513344, 0xb85a43, 0x603842][id],
    gold = 0xeaa552
  const neck = new T.Group(),
    group = new T.Group()
  chest.add(neck)
  neck.add(group)
  if (!role) neck.scale.setScalar(1.075)
  neck.position.y = 1.526
  group.position.y = -1.545
  face(group, id)
  neck.userData.blink = group.userData.blink
  neck.userData.expression = group.userData.expression
  for (const s of [-1, 1]) {
    b.ball(skin, 0.15 * s, 1.719, -0.001, 0.056, 0.091, 0.069)
    b.ball(0xaa5944, 0.163 * s, 1.718, -0.018, 0.024, 0.056, 0.032)
    if (lady) {
      b.ball(gold, s * 0.16, 1.682, -0.114, 0.021, 0.022, 0.021)
      if (id === 3)
        for (let i = 0; i < 16; i++) {
          const a = (i * PI) / 8,
            ring = (t) => [s * (0.16 + 0.023 * sin(t)), 1.646 + 0.033 * cos(t), -0.115]
          edge(b, i > 8 ? gold : 0xffdd8f, ring(a), ring(a + PI / 8), 0.007)
        }
      else b.ball(id === 4 ? accent : 0xfff0cc, s * 0.16, 1.666, -0.114, 0.023, 0.032, 0.022)
    }
    if (shade || id === 5 || role === 'maker') {
      const r = shade ? 0.055 : 0.042,
        metal = shade ? gold : role === 'maker' ? 0xbc8947 : 0x442335
      const lens = (a, z) => [
        s * (0.065 + r * cos(a) * (1 + 0.19 * sin(a))),
        1.74 + (shade ? 0.04 : 0.034) * sin(a) + 0.004 * cos(a),
        z + 0.009 * cos(a),
      ]
      for (let i = 0; i < 28; i++) {
        const a = (i * PI) / 14,
          c = ((i + 1) * PI) / 14,
          l = lens(a, -0.187)
        edge(b, metal, l, lens(c, -0.187), shade ? 0.006 : 0.008)
        if (shade) {
          const x = [s * 0.065, 1.74, -0.186],
            tint = sin(a) > 0.28 ? 0x364058 : sin(a) < -0.3 ? 0x542a24 : 0x181523
          b.face(tint, x, lens(s > 0 ? c : a, -0.186), lens(s > 0 ? a : c, -0.186), x)
        }
      }
      b.box(metal, 0.132 * s, 1.75, -0.088, 0.007, 0.008, 0.181, 0, 0.224 * s)
      if (shade) b.box(0xd38845, 0.081 * s, 1.752, -0.193, 0.039, 0.004, 0.004, 0, 0.17 * s, 0.07 * s)
    }
  }
  if (shade || id === 5 || role === 'maker') b.box(gold, 0, 1.747, -0.19, 0.056, 0.006, 0.007)
  if (shade) b.box(gold, 0, 1.763, -0.19, 0.056, 0.005, 0.006)
  const long = id === 4 || id === 5
  form(
    b,
    hair,
    [
      [long ? 1.513 : 1.6, 0.129, 0.012, 0.142, 0, 0.042],
      [1.706, 0.156, 0.033, 0.178],
      [1.801, 0.16, 0.118, 0.18],
      [1.85, 0.158, 0.191, 0.163],
      [1.917, 0.118, 0.165, 0.129],
      [1.949, 0.025, 0.021, 0.05],
    ],
    24,
    true,
  )
  if (id === 3) {
    b.ball(hair, -0.034, 1.92, 0.109, 0.213, 0.178, 0.217)
    b.part('round', gold, -0.044, 1.919, 0.177, 0.129, 0.031, 0.127, 1.19)
    for (let j = 0; j < 10; j++) {
      const h = (j - 5) * 0.014
      curls(b, j % 3 ? hair : 0x392636, [
        [-0.04, 1.94, 0.17, 0.051],
        [h - 0.085, 1.955, 0.237, 0.063],
        [h - 0.172, 1.836, 0.239, 0.062],
        [h - 0.186, 1.677, 0.189, 0.05],
        [h - 0.222, 1.565, 0.182, 0.033],
        [h - 0.199, 1.464 + j * 0.011, 0.171, 0.002],
      ])
    }
  }
  const part = [-0.085, 0.057, -0.106, 0.094, -0.031, 0.098][id]
  if (id === 5) b.ball(hair, 0, 1.825, 0.153, 0.245, 0.21, 0.17)
  if (id === 4)
    for (const s of [-1, 1])
      for (let j = 0; j < 4; j++) {
        const u = j * 0.018
        curls(b, j % 2 ? hair : 0x773438, [
          [s * 0.113, 1.833, -0.089, 0.023],
          [s * (0.147 + u), 1.726, -0.037, 0.031],
          [s * (0.153 + u), 1.593, -0.046, 0.029],
          [s * (0.162 + u), 1.484, -0.089, 0.028],
          [s * (0.096 + u), 1.389 + j * 0.018, -0.153, 0.001],
        ])
      }
  if (role === 'cult') {
    for (const s of [-1, 1])
      for (let j = 0; j < 5; j++) {
        const x = 0.136 + j * 0.003
        curls(b, j % 2 ? 0xa9a2a3 : 0x747080, [
          [x * s, 1.858, -0.094, 0.008],
          [(x + 0.012) * s, 1.824, -0.086, 0.008],
          [(x + 0.01) * s, 1.771, -0.067, 0.006],
          [x * s, 1.74, -0.051, 0.002],
        ])
      }
    b.box(gold, -0.067, 1.744, -0.174, 0.112, 0.006, 0.007)
  }

  for (const s of [-1, 1]) {
    const tall = s * part < 0
    for (let j = 0; j < 8; j++) {
      const o = j * 0.009,
        top =
          1.894 +
          (tall ? [0.054, 0.031, 0.023, 0.047, 0.045, 0.033][id] : 0.009) +
          o * (shade ? 0.74 : 0.53)
      const points = [
        [part - s * 0.01, 1.828 + o, -0.136 + o, 0.016],
        [part + s * 0.039, top - 0.021, -0.177 + o, 0.034],
        [s * 0.078, top, -0.151 + o, 0.041],
        [s * 0.136, top - 0.051, -0.104 + o, 0.038],
        [s * 0.152, 1.785 + o, -0.055 + o, 0.026],
        [s * 0.147, 1.739 + o, -0.018 + o, 0.004],
      ]
      curls(b, j % 3 ? hair : new T.Color(hair).lerp(new T.Color(shine), 0.26), points, 1.25)
      if (j % 2 === 0)
        curls(
          b,
          shine,
          points.map(([x, y, z, r], i) => [
            x,
            y + r * 0.48,
            z - r * 1.09,
            i === 0 || i === 5 ? 0.0002 : 0.0017,
          ]),
        )
    }
    if (tall && (id === 1 || id === 3 || id === 0))
      for (let j = 0; j < 3; j++) {
        const y = j * 0.009
        curls(b, j === 1 ? new T.Color(hair).lerp(new T.Color(shine), 0.43) : hair, [
          [part, 1.883 + y, -0.174, 0.013],
          [s * 0.006, 1.886 - y, -0.198, 0.011],
          [s * 0.084, 1.865 - y, -0.189, 0.012],
          [s * 0.129, 1.873 - y, -0.142, 0.006],
          [s * 0.153, 1.893 - y, -0.129, 0.001],
        ])
      }
    if (lady)
      for (let j = 0; j < (long ? 6 : 2); j++) {
        const u = j * 0.011
        curls(b, j % 4 ? hair : new T.Color(hair).lerp(new T.Color(shine), 0.23), [
          [part, 1.858, -0.16, 0.007],
          [s * 0.103, 1.84 + u, -0.146 + u, 0.018],
          [s * (0.155 + u * 0.36), 1.767, -0.092 + u, 0.018],
          [s * 0.128, 1.693, -0.077 + u, 0.014],
          [s * (0.168 + u * 0.36), 1.634, -0.077 + u, 0.011],
          [s * (0.139 + u * 0.46), long ? 1.483 + u : 1.589, -0.069 + u, 0.001],
        ])
      }
  }
  if (role === 'press') {
    b.ball(0x193354, 0, 1.914, 0.005, 0.417, 0.197, 0.43)
    b.part('round', 0x13233f, 0, 1.895, -0.156, 0.428, 0.03, 0.254, 0.128)
    b.box(0xd84427, 0, 1.943, -0.201, 0.15, 0.062, 0.015, -0.22)
    for (const k of [-1, 0, 1])
      b.box(0xfff0db, k * 0.033, 1.943, -0.214, 0.015, 0.037, 0.006, -0.22, 0, -0.32)
    b.ball(0x15213c, 0.172, 1.735, -0.017, 0.041, 0.067, 0.05)
    edge(b, 0x24314a, [0.174, 1.734, -0.018], [0.129, 1.668, -0.182], 0.006)
    b.ball(0x141627, 0.122, 1.668, -0.184, 0.031, 0.023, 0.023)
  }
  if (role === 'florist') {
    for (let j = 0; j < 7; j++) {
      const a = (j * PI * 2) / 7
      b.ball(
        j % 2 ? 0xf66c68 : 0xff9a87,
        0.142 + 0.024 * cos(a),
        1.839 + 0.024 * sin(a),
        -0.125,
        0.035,
        0.034,
        0.029,
      )
    }
    b.ball(gold, 0.142, 1.839, -0.144, 0.034, 0.033, 0.026)
  }
  if (role === 'police' || role === 'boss') {
    const hat = role === 'police' ? 0x132940 : 0x311d30
    for (let j = 1; j < b.pos.length; j += 3)
      if (b.pos[j] > 1.871) b.pos[j] = 1.871 + (b.pos[j] - 1.871) * 0.42
    b.part('round', hat, 0, 1.931, 0, 0.389, 0.136, 0.407)
    b.part('round', 0xe8bc68, 0, 1.904, 0, 0.397, 0.022, 0.415)
    if (role === 'boss') b.part('round', hat, 0, 1.879, 0, 0.569, 0.038, 0.562)
    else {
      b.box(hat, 0, 1.882, -0.167, 0.317, 0.028, 0.186)
      b.ball(0xffcd46, 0, 1.945, -0.2, 0.068, 0.071, 0.022)
    }
  }
  if (role === 'clown') {
    // A hand-painted porcelain mask and a split-colour harlequin headdress.
    b.ball(0xfff5dc, 0, 1.738, -0.122, 0.392, 0.425, 0.287)
    for (const s of [-1, 1]) {
      const col = s === 1 ? 0xea2857 : 0xff9f24
      for (let j = 0; j < 4; j++)
        b.ball(col, s * (0.168 + 0.033 * sin(j)), 1.796 + j * 0.056, 0.015, 0.192, 0.172, 0.252)
      b.box(0x271c36, s * 0.074, 1.772, -0.247, 0.064, 0.073, 0.028, 0, 0, 0.785)
      b.ball(0x14e3e1, s * 0.074, 1.77, -0.266, 0.021, 0.022, 0.018)
      b.box(0xc32952, s * 0.079, 1.835, -0.215, 0.084, 0.021, 0.021, 0, 0, s * 0.39)
      b.ball(0xff5b51, s * 0.117, 1.703, -0.223, 0.049, 0.043, 0.018)
      b.box(0xbf0e49, s * 0.051, 1.666, -0.241, 0.096, 0.028, 0.03, 0, 0, s * 0.42)
    }
    b.ball(0xee2240, 0, 1.723, -0.267, 0.101, 0.092, 0.084)
    b.part('round', 0x351e42, 0.032, 2.035, 0.035, 0.231, 0.156, 0.223, 0, 0, -0.196)
    b.part('round', 0xffc749, 0.026, 1.984, 0.035, 0.252, 0.038, 0.248, 0, 0, -0.196)
    b.part('round', 0x351e42, 0.02, 1.965, 0.035, 0.34, 0.026, 0.338, 0, 0, -0.196)
  }
  b.finish(group)
  return neck
}
