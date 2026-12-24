// Hero 07. Parts use the same metre scale, joints and -Z forward axis as the city rig.
import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
const teal = 0x036076,
  ink = 0x073040,
  cloth = 0x084859,
  glove = 0x202338,
  hair = 0x251a2c
const V = T.Vector3,
  { PI, cos, sin } = Math
const paint = new T.Color(),
  n = new V(),
  p = new V(),
  rot = new T.Euler()
export const satin = new T.MeshPhongMaterial({ vertexColors: true, specular: 0x322c40, shininess: 26 })
satin.onBeforeCompile = (shader) => {
  shader.fragmentShader = shader.fragmentShader.replace(
    '#include <opaque_fragment>',
    `
 float edgeLight=pow(1.-max(0.,dot(normal,normalize(vViewPosition))),3.);
 float dayLight=clamp(length(reflectedLight.indirectDiffuse)*3.+.16,.19,1.);
 outgoingLight+=mix(vec3(.08,.38,.68),vec3(.92,.44,.06),smoothstep(.0,.8,-normal.x))*edgeLight*dayLight*.47;
 #include <opaque_fragment>`,
  )
}
// Rounded pieces are baked into the existing bone buffers. No material per button or glove.
const rounded = new Map()
function soft(b, c, x, y, z, w, h, d, r, rz = 0, rx = 0, ry = 0) {
  const key = [w, h, d, r].join()
  if (!rounded.has(key)) rounded.set(key, new RoundedBoxGeometry(w, h, d, 1, r))
  const { position, normal } = rounded.get(key).attributes
  paint.set(c)
  rot.set(rx, ry, rz, 'YXZ')
  for (let i = 0; i < position.count; i++) {
    p.fromBufferAttribute(position, i).applyEuler(rot)
    n.fromBufferAttribute(normal, i).applyEuler(rot)
    b.idx.push(b.pos.length / 3)
    b.pos.push(p.x + x, p.y + y, p.z + z)
    b.nor.push(n.x, n.y, n.z)
    const ao = 0.88 + 0.12 * n.y
    b.rgb.push(paint.r * ao, paint.g * ao, paint.b * ao)
  }
}
// Sweep a tapered, ridged cross section along each hand-shaped lock of hair.
function sweep(b, col, points, aspect = 1, axis = [0, 0, 1], steps = 9) {
  const line = new T.CatmullRomCurve3(points.map(([x, y, z]) => new V(x, y, z)))
  const width = new T.CatmullRomCurve3(points.map((v) => new V(v[3], 0, 0)))
  const side = new V(...axis),
    base = b.pos.length / 3,
    sides = 10
  paint.set(col)
  for (let i = 0; i <= steps; i++) {
    const u = i / steps,
      t = line.getTangent(u),
      center = line.getPoint(u),
      r = Math.max(0.001, width.getPoint(u).x)
    const U = new V().crossVectors(side, t).normalize(),
      W = new V().crossVectors(t, U)
    for (let k = 0; k < sides; k++) {
      const a = ((k + 0.5) * PI * 2) / sides
      const shape = (x) => Math.sign(x) * Math.pow(Math.abs(x), 0.72)
      p.copy(center)
        .addScaledVector(U, shape(cos(a)) * r)
        .addScaledVector(W, shape(sin(a)) * r * aspect)
      n.copy(U)
        .multiplyScalar(cos(a))
        .addScaledVector(W, sin(a) / aspect)
        .addScaledVector(t, 0.19 * u)
        .normalize()
      b.pos.push(p.x, p.y, p.z)
      b.nor.push(n.x, n.y, n.z)
      const gain = 0.7 + 0.32 * u + 0.13 * n.y
      b.rgb.push(paint.r * gain, paint.g * gain, paint.b * gain)
      if (i) {
        const a = base + (i - 1) * sides + k,
          d = base + (i - 1) * sides + ((k + 1) % sides)
        b.idx.push(a, d, a + sides, d, d + sides, a + sides)
      }
    }
  }
}
const expressions = new Map()
function skinMap(mood) {
  if (expressions.has(mood)) return expressions.get(mood)
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 768
  const g = canvas.getContext('2d')
  if (!g.bezierCurveTo) return new T.MeshLambertMaterial({ color: 0xffac73 })
  g.scale(1.5, 1.5)
  const path = (d, c) => {
    g.fillStyle = c
    g.fill(new Path2D(d))
  }
  function glow(x, y, r, c) {
    const f = g.createRadialGradient(x, y, 0, x, y, r)
    f.addColorStop(0, c)
    f.addColorStop(1, '#bc451000')
    g.fillStyle = f
    g.fillRect(x - r, y - r, 2 * r, 2 * r)
  }
  function egg(x, y, w, h, c) {
    g.fillStyle = c
    g.beginPath()
    g.ellipse(x, y, w, h, 0, 0, PI * 2)
    g.fill()
  }
  const base = g.createLinearGradient(0, 0, 0, 512)
  ;[
    [0, '#a74e30'],
    [0.32, '#f89d66'],
    [0.53, '#ffb37b'],
    [0.88, '#ffae73'],
    [1, '#df7549'],
  ].forEach(([f, c]) => base.addColorStop(f, c))
  g.fillStyle = base
  g.fillRect(0, 0, 512, 512)
  glow(261, 356, 38, '#943210a0')
  for (const s of [-1, 1]) {
    g.save()
    g.translate(256, 0)
    g.scale(s, 1)
    glow(161, 329, 72, '#f24c433e')
    glow(111, 241, 108, '#b04b2b68')
    if (mood === 4) {
      path('M45 278 Q103 252 185 260 Q160 282 45 278', '#39151e')
      g.restore()
      continue
    }
    if (mood === 3) {
      g.translate(0, -53)
      g.scale(1, 1.17)
    }
    const eye =
      'M49 236 Q103 217 169 220 Q191 221 189 243 L183 291 Q181 313 155 314 L82 314 Q55 312 53 292 Z'
    path(
      'M43 235 Q94 206 168 203 Q191 206 198 220 L186 289 Q183 316 154 317 L79 317 Q49 314 47 290 Z',
      '#2a141a',
    )
    path(eye, '#fff6ee')
    g.clip(new Path2D(eye))
    const iris = g.createLinearGradient(0, 221, 0, 316)
    iris.addColorStop(0, '#180f18')
    iris.addColorStop(0.64, '#3b1b16')
    iris.addColorStop(1, '#82431f')
    egg(95, 262, 45, 65, '#201017')
    egg(95, 263, 41, 57, iris)
    egg(95, 256, 26, 40, '#160d12')
    const shade = g.createLinearGradient(0, 213, 0, 262)
    shade.addColorStop(0, '#240c16c2')
    shade.addColorStop(1, '#250d1600')
    g.fillStyle = shade
    g.fillRect(0, 190, 220, 90)
    egg(84, 261, 8, 8, '#fffdfc')
    egg(112, 292, 3, 3, '#fec48d66')
    g.restore()
  }
  if (mood === 2) path('M192 406 Q265 374 334 397 Q255 389 193 414', '#5d241d')
  else if (mood === 3) egg(256, 401, 36, 29, '#531f1e')
  else {
    glow(346, 376, 25, '#93321995')
    path('M177 389 Q269 399 351 369 Q331 429 247 429 Q198 429 177 389', '#481514')
    const enamel = g.createLinearGradient(0, 379, 0, 426)
    enamel.addColorStop(0, '#ab6352')
    enamel.addColorStop(0.64, '#fff5ee')
    enamel.addColorStop(1, '#ffd9c5')
    path('M192 395 Q276 404 338 380 Q332 398 316 405 L324 404 Q304 424 244 423 Q204 423 192 395', enamel)
    if (mood === 1) path('M212 422 Q261 444 310 415 Q262 424 212 422', '#ce5250')
  }
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  const mat = new T.MeshPhongMaterial({
    map,
    emissiveMap: map,
    emissive: 0x666666,
    specular: 0x1e0e0a,
    shininess: 18,
  })
  expressions.set(mood, mat)
  return mat
}
export function sunriseHead(chest, b, skin) {
  const neck = new T.Group(),
    group = new T.Group()
  neck.position.y = 1.53
  group.position.y = -1.53
  chest.add(neck)
  neck.add(group)
  const geo = new RoundedBoxGeometry(0.56, 0.535, 0.47, 3, 0.087),
    { position: v, uv } = geo.attributes
  for (let i = 0; i < v.count; i++) {
    const x = v.getX(i),
      y = v.getY(i),
      z = v.getZ(i)
    uv.setXY(i, z < -0.16 ? 0.5 - x / 0.56 : x < 0 ? 1 : 0, 0.5 + y / 0.535)

    v.setXYZ(
      i,
      x * (1 - 0.07 * Math.max(0, -y / 0.26)),
      y + 1.837 + 0.033 * (x / 0.28) ** 2 * Math.max(0, -y / 0.26),
      z - 0.009,
    )
  }
  // Keep the neck and side planes clear of front texture projections.
  const ix = geo.attributes.position
  for (let i = 0; i < ix.count; i += 3)
    if (ix.getZ(i) > -0.16 || ix.getZ(i + 1) > -0.16 || ix.getZ(i + 2) > -0.16)
      for (let j = 0; j < 3; j++) uv.setXY(i + j, 0.025, 0.5)

  const face = new T.Mesh(geo, skinMap(0))
  face.castShadow = face.receiveShadow = true
  group.add(face)
  let mood = 0,
    blink = false
  const brows = []
  for (const s of [-1, 1]) {
    soft(b, skin, s * 0.289, 1.785, -0.029, 0.108, 0.154, 0.118, 0.043)
    soft(b, 0xd97550, s * 0.306, 1.785, -0.084, 0.041, 0.073, 0.02, 0.01)
    soft(b, hair, s * 0.265, 1.913, -0.096, 0.055, 0.244, 0.134, 0.023, s * 0.058)
    const brow = new b.constructor()
    soft(brow, 0x261726, 0, 0, 0, 0.19, 0.05, 0.024, 0.009)
    const block = brow.finish(group, satin)
    block.position.set(s * 0.139, 1.896, -0.25)
    block.rotation.z = s * 0.326
    brows.push(block)
  }
  neck.userData.expression = (value) => {
    if (value === mood) return
    mood = value
    face.material = skinMap(mood)
    for (const [i, br] of brows.entries()) {
      br.rotation.z = (i ? 1 : -1) * [0.326, 0.12, 0.43, -0.15][mood]
      br.position.y = [1.896, 1.901, 1.875, 1.932][mood]
    }
  }
  neck.userData.blink = (t) => {
    const closed = t % 4.5 > 4.39
    if (blink !== closed) {
      blink = closed
      face.material = skinMap(closed ? 4 : mood)
    }
  }
  soft(b, 0xffa96d, 0, 1.767, -0.244, 0.047, 0.061, 0.04, 0.009, 0.0, 0.52)
  soft(b, hair, 0, 2.067, 0.012, 0.635, 0.289, 0.538, 0.127)
  soft(b, hair, 0, 1.936, 0.121, 0.579, 0.323, 0.318, 0.106)
  // Forelock, double crown, sideburns and a layered, swept-back nape.
  const locks = [
    [
      [-0.14, 2.03, -0.122, 0.13],
      [-0.15, 2.19, -0.122, 0.126],
      [-0.067, 2.29, -0.09, 0.076],
      [0.006, 2.388, -0.057, 0.001],
    ],
    [
      [-0.07, 2.065, 0.044, 0.155],
      [0.054, 2.235, 0.043, 0.144],
      [0.197, 2.282, 0.096, 0.092],
      [0.283, 2.314, 0.167, 0.001],
    ],
    [
      [0.045, 2.03, -0.058, 0.151],
      [0.236, 2.134, -0.036, 0.117],
      [0.367, 2.145, 0.017, 0.065],
      [0.458, 2.2, 0.06, 0.001],
    ],
    [
      [0.072, 2.072, -0.149, 0.113],
      [0.212, 2.085, -0.14, 0.122],
      [0.338, 2.049, -0.114, 0.083],
      [0.461, 2.063, -0.064, 0.001],
    ],
    [
      [0.18, 2.01, -0.069, 0.112],
      [0.292, 1.994, -0.058, 0.094],
      [0.393, 1.944, 0.034, 0.001],
    ],
    [
      [-0.162, 2.046, -0.032, 0.137],
      [-0.276, 2.079, -0.014, 0.102],
      [-0.365, 2.172, 0.017, 0.001],
    ],
    [
      [-0.019, 2.047, -0.176, 0.068],
      [-0.155, 2.094, -0.199, 0.079],
      [-0.257, 2.05, -0.164, 0.075],
      [-0.304, 1.925, -0.12, 0.001],
    ],
    [
      [-0.054, 2.054, -0.218, 0.069],
      [0.018, 2.17, -0.223, 0.092],
      [0.133, 2.149, -0.217, 0.104],
      [0.16, 2.036, -0.236, 0.073],
      [0.094, 1.929, -0.291, 0.001],
    ],
  ]
  locks.forEach((v, i) =>
    sweep(
      b,
      [0x302038, 0x281a2a, 0x352030, 0x302031, 0x281924, 0x352031, 0x251829, 0x382334][i],
      v,
      1.08,
    ),
  )
  for (const s of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      const y = 2.175 - i * 0.112
      sweep(
        b,
        i === 1 ? 0x302035 : hair,
        [
          [s * 0.127, y, 0.1, 0.132],
          [s * 0.244, y - 0.039, 0.197, 0.09],
          [s * 0.327, y - 0.116, 0.247, 0.001],
        ],
        1.12,
        [0, 0, 1],
        6,
      )
    }
  }
  for (let i = -2; i <= 2; i++) {
    const x = 0.091 * i
    sweep(
      b,
      i % 2 ? 0x332333 : hair,
      [
        [x, 2.106, 0.151, 0.107],
        [x, 1.991, 0.234, 0.093],
        [x + 0.037, 1.856, 0.252, 0.077],
        [x + 0.067, 1.817 + 0.025 * Math.abs(i), 0.303, 0.001],
      ],
      0.88,
      [0, 0, 1],
      7,
    )
  }
  b.finish(group, satin)
  return neck
}
export function sunriseCoat(b, jacket, skin) {
  soft(b, 0x252536, 0, 0.91, 0, 0.458, 0.177, 0.33, 0.06)
  soft(b, teal, 0, 1.483, 0.136, 0.611, 0.201, 0.32, 0.087)
  soft(b, cloth, 0, 1.208, 0, 0.498, 0.601, 0.385, 0.08)
  soft(b, ink, 0, 0.975, -0.028, 0.476, 0.078, 0.361, 0.031)
  b.part('round', skin, 0, 1.519, 0, 0.196, 0.206, 0.196)
  soft(b, jacket, 0, 1.21, 0.123, 0.57, 0.6, 0.193, 0.058)
  soft(b, teal, 0, 1.464, 0.14, 0.565, 0.267, 0.303, 0.1)
  soft(b, ink, 0, 1.435, 0.243, 0.39, 0.118, 0.143, 0.045)
  soft(b, teal, 0, 1.365, 0.254, 0.469, 0.223, 0.126, 0.062)
  soft(b, ink, 0, 1.148, 0.226, 0.143, 0.142, 0.019, 0.009, 0.785)
  for (let s of [-1, 1])
    soft(b, jacket, -s * 0.014, 1.149 + s * 0.023, 0.24, 0.024, 0.087, 0.013, 0.005, -0.73)
  soft(b, 0xe79a18, 0, 0.973, 0.209, 0.536, 0.071, 0.036, 0.014)
  for (const s of [-1, 1]) {
    soft(b, jacket, s * 0.212, 1.212, -0.036, 0.168, 0.595, 0.357, 0.055, -s * 0.035)
    soft(b, 0xd07b0c, s * 0.142, 1.186, -0.213, 0.017, 0.492, 0.016, 0.005, -s * 0.042)
    soft(b, jacket, s * 0.148, 1.188, -0.219, 0.016, 0.49, 0.016, 0.004, -s * 0.042)
    soft(b, jacket, s * 0.225, 1.274, -0.22, 0.126, 0.118, 0.035, 0.012)
    soft(b, jacket, s * 0.225, 1.321, -0.244, 0.133, 0.05, 0.026, 0.008)
    soft(b, ink, s * 0.219, 1.061, -0.217, 0.091, 0.012, 0.017, 0.006, s * 0.55)
    soft(b, jacket, s * 0.22, 0.969, -0.029, 0.159, 0.055, 0.355, 0.021)
    sweep(
      b,
      teal,
      [
        [s * 0.164, 1.516, 0.115, 0.115],
        [s * 0.249, 1.504, -0.052, 0.111],
        [s * 0.174, 1.437, -0.178, 0.071],
        [0, 1.335, -0.231, 0.012],
      ],
      0.85,
      [0, 1, 0],
    )
    soft(b, teal, s * 0.083, 1.308, -0.221, 0.032, 0.218, 0.03, 0.008, s * 0.131)
    soft(b, 0xbfb5ae, s * 0.098, 1.196, -0.225, 0.039, 0.05, 0.038, 0.007, s * 0.131)
  }
}
export function sunriseArm(a, fore, hand, s, jacket, skin) {
  soft(a, jacket, 0, -0.111, 0, 0.236, 0.387, 0.284, 0.092)
  soft(a, teal, s * 0.111, -0.059, -0.029, 0.041, 0.097, 0.135, 0.017, s * 0.21)
  soft(a, jacket, 0, -0.244, 0, 0.233, 0.108, 0.261, 0.048)
  soft(fore, jacket, 0, -0.104, 0, 0.235, 0.274, 0.25, 0.079)
  fore.part('round', 0xe59209, 0, -0.209, 0, 0.191, 0.07, 0.208)
  for (let i = 0; i < 12; i++) {
    const theta = (PI * i) / 6
    soft(fore, jacket, 0.092 * sin(theta), -0.207, 0.098 * cos(theta), 0.022, 0.056, 0.023, 0.007)
  }
  soft(hand, glove, 0, -0.024, -0.01, 0.192, 0.157, 0.211, 0.045)
  soft(hand, teal, s * 0.095, -0.008, -0.01, 0.031, 0.083, 0.162, 0.014)
  for (let i = 0; i < 4; i++) {
    const z = 0.065 - i * 0.05
    soft(hand, skin, -s * 0.028, -0.091, z, 0.114, 0.081, 0.05, 0.017)
  }
  soft(hand, skin, -s * 0.074, -0.021, -0.088, 0.083, 0.108, 0.078, 0.028, -s * 0.35)
}

// Close-range tailoring, merged with limb geometry rather than extra draws.
export function finishSleeve(arm, fore, hand, foot, s, id, skin, coat, accent, shoe) {
  const fit = id >= 3,
    width = fit ? 0.147 : 0.176
  const shadow = new T.Color(coat).multiplyScalar(0.62)
  const trim = new T.Color(coat).lerp(new T.Color(accent), id === 2 || id === 5 ? 0.35 : 0.7)
  soft(arm, coat, 0, -0.077, 0, width, 0.254, width * 1.14, 0.064)
  soft(arm, shadow, 0, -0.261, 0, width * 0.88, 0.04, width * 0.9, 0.018, -s * 0.13)
  soft(fore, shadow, 0, -0.162, 0, width * 0.94, 0.031, width * 0.94, 0.014, s * 0.06)
  soft(fore, trim, 0, -0.191, 0, width * 0.91, 0.014, width * 0.91, 0.006)
  if (id === 1 || id === 3 || id === 4) {
    soft(arm, trim, s * width * 0.47, -0.104, 0, 0.012, 0.082, 0.08, 0.006, 0, 0.14)
    soft(arm, shadow, s * width * 0.51, -0.104, 0, 0.01, 0.059, 0.059, 0.005, 0, 0.14)
    for (const v of [-1, 1])
      soft(arm, accent, s * width * 0.55, -0.104, v * 0.012, 0.006, 0.035, 0.01, 0.002, 0, 0.3)
  } else if (id === 2 || id === 5) {
    for (const j of [0, 1, 2])
      fore.ball(0xe4bb75, s * width * 0.443, -0.099 - 0.021 * j, 0.011, 0.014, 0.014, 0.014)
  }
  for (let i = 0; i < 4; i++)
    soft(hand, skin, 0, -0.057 + 0.026 * i, -0.064, fit ? 0.089 : 0.105, 0.027, 0.063, 0.012)
  const W = fit ? 0.153 : 0.185
  soft(foot, shoe, 0, 0.013, -0.089, W, 0.096, fit ? 0.214 : 0.235, 0.044)
  soft(
    foot,
    id === 2 || id === 5 ? 0x2a2330 : 0xfff0d7,
    0,
    -0.054,
    -0.048,
    W + 0.01,
    0.038,
    fit ? 0.308 : 0.344,
    0.017,
  )
  for (const i of [-1, 1])
    soft(
      foot,
      trim,
      s * W * 0.48,
      0.014,
      -0.032 + 0.023 * i,
      0.015,
      0.057,
      0.013,
      0.005,
      -s * 0.07,
      -0.41,
    )
}
