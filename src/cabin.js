import * as T from 'three'
import { Batch, unlit } from './models'
import { skinTones } from './faces'
import { styles, dyes, clamp, num, paints } from './shared'
import { isBike, vehicles } from './vehicles.js'
import { windscreen } from './windscreen'
const { sin, cos, PI } = Math
const black = 0x10151d,
  rubber = 0x242833,
  metal = 0xa3b0bb,
  leather = 0x29303c,
  split = 0x090f17
const surface = new T.MeshPhongMaterial({ vertexColors: true, specular: 0x262a34, shininess: 26 })
const tint = (col, f) => new T.Color(col).multiplyScalar(f)

export function drivingLens(id) {
  return {
    height: id === 4 ? 1.69 : isBike(id) ? 1.78 : id === 8 || id === 3 ? 1.31 : 1.234,
    side: isBike(id) ? 0 : -vehicles[id].size[0] * 0.193,
  }
}
export function clusterState(id, speed, rev) {
  const max = id === 4 || id === 0 ? 160 : isBike(id) ? 200 : 220
  return {
    kmh: Math.round(Math.abs(speed) * 3.6),
    speed: clamp((Math.abs(speed) * 3.6) / max, 0, 1),
    rev: clamp(rev, 0, 1),
    max,
  }
}
function display(group, w, h, x, y, z, width, height) {
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  map.generateMipmaps = false
  map.minFilter = T.LinearFilter
  const plane = new T.Mesh(new T.PlaneGeometry(width, height), new T.MeshBasicMaterial({ map }))
  plane.position.set(x, y, z)
  group.add(plane)
  return { g: canvas.getContext('2d'), map }
}
function panel(b, col, x, y, z, w, h, cut = 0.03) {
  const pts = [
    [-w / 2, -h / 2],
    [w / 2, -h / 2],
    [w / 2, h / 2 - cut],
    [w / 2 - cut, h / 2],
    [-w / 2 + cut, h / 2],
    [-w / 2, h / 2 - cut],
  ]
  for (let i = 0; i < 6; i++)
    b.face(
      col,
      [x, y, z],
      [x + pts[i][0], y + pts[i][1], z],
      [x + pts[(i + 1) % 6][0], y + pts[(i + 1) % 6][1], z],
      [x, y, z],
    )
}
function stripe(b, col, x, y, z, X, Y, w, d = 0.015) {
  b.box(col, (x + X) / 2, (y + Y) / 2, z, Math.hypot(X - x, Y - y), w, d, 0, 0, Math.atan2(Y - y, X - x))
}
function wheelPart(b, col, x, y, z, r, d) {
  b.part('round', col, x, y, z, r * 2, d, r * 2, PI / 2)
}
function rim(b, x, y, z, r, thick, c, car = true) {
  const point = (a, j) => [
    x + cos(a) * (r + thick * cos(j)),
    y + sin(a) * (r + thick * cos(j)),
    z + thick * sin(j),
  ]
  const N = car ? 60 : 34
  for (let i = 0; i < N; i++) {
    const a = (2 * PI * i) / N,
      e = (2 * PI * (i + 1)) / N
    for (let h = 0; h < 8; h++) {
      const u = (h * PI) / 4,
        v = u + PI / 4
      b.face(
        car && Math.abs(i - N / 4) < 0.8 ? 0xffab29 : c,
        point(a, u),
        point(e, u),
        point(e, v),
        point(a, v),
      )
    }
    if (car && sin(a) > 0.14) {
      const x0 = point(a, PI * 0.75),
        x1 = point(a + 0.053, PI * 0.75)
      stripe(b, 0x92755e, x0[0], x0[1], z + 0.055, x1[0], x1[1], 0.005)
    }
  }
}
function vent(b, x, y, w, h, accent) {
  panel(b, 0x526071, x, y, 0.169, w + 0.024, h + 0.021)
  panel(b, split, x, y, 0.171, w, h)
  for (let i = -2; i <= 2; i++)
    b.box(0x282f39, x, y + i * h * 0.163, 0.185, w - 0.02, 0.012, 0.021, -0.29)
  b.box(accent, x - 0.032, y, 0.198, 0.071, 0.02, 0.018)
}
function drawDials(g, id, accent) {
  const max = clusterState(id, 0, 0).max
  g.fillStyle = '#0a111c'
  g.fillRect(0, 0, 640, 248)
  const at = (f) => PI * (0.755 + 1.49 * f)
  for (const i of [0, 1]) {
    const x = i ? 481 : 159
    const gradient = g.createRadialGradient(x, 125, 16, x, 125, 118)
    gradient.addColorStop(0, '#1b2b3a')
    gradient.addColorStop(1, '#07111d')
    g.fillStyle = gradient
    g.beginPath()
    g.arc(x, 125, 119, 0, 2 * PI)
    g.fill()
    const marks = i ? max / 20 : 8
    for (let n = 0; n <= marks * 5; n++) {
      const a = at(n / (marks * 5)),
        major = n % 5 === 0,
        hot = i ? n >= marks * 4.45 : n > 29
      g.strokeStyle = hot ? '#ff634e' : major ? '#f5f8ee' : accent
      g.lineWidth = major ? 5 : 2
      g.beginPath()
      g.moveTo(x + cos(a) * 111, 125 + sin(a) * 111)
      g.lineTo(x + cos(a) * (major ? 94 : 104), 125 + sin(a) * (major ? 94 : 104))
      g.stroke()
      if (major) {
        g.font = '800 20px Arial'
        g.fillStyle = hot ? '#ff7657' : '#f2f7ff'
        g.textAlign = 'center'
        g.fillText(String((n / 5) * (i ? 20 : 1)), x + cos(a) * 77, 132 + sin(a) * 77)
      }
    }
    g.fillStyle = accent
    g.font = 'bold 17px Arial'
    g.fillText(i ? 'km/h' : 'x1000', x, 190)
    g.fillRect(x - 25, 200, 50, 3)
  }
}
function buildCar(root, id, color, accent) {
  const b = new Batch(),
    low = id === 4 || id === 7 || id === 0 || id === 1
  const trim = low ? 0x505b66 : 0x5c697d
  // Hood, folded edges and leading seam seen through the windscreen.
  b.face(
    tint(color, 1.05),
    [-2.8, -0.52, -0.65],
    [3.1, -0.52, -0.65],
    [1.68, -0.325, -0.65],
    [-1.31, -0.325, -0.65],
  )
  stripe(b, tint(color, 1.2), -1.3, -0.325, -0.63, 1.67, -0.325, 0.012)
  for (const side of [-1, 1]) {
    const x = 0.16 + side * 1.15
    stripe(b, tint(color, 0.54), x, -0.33, -0.62, x + side * 0.49, -0.51, 0.018)
    stripe(b, tint(color, 1.34), x + side * 0.023, -0.33, -0.62, x + side * 0.52, -0.51, 0.018)
  }
  b.box(black, 0, -0.8, 0, 7, 0.665, 0.13)
  b.box(0x354151, 0, -0.494, 0.09, 7, 0.053, 0.17)
  b.box(leather, 0, -0.59, 0.08, 7, 0.136, 0.11)
  b.box(trim, 0, -0.663, 0.144, 6.6, 0.022, 0.012)
  b.box(0x080c14, 0, -0.708, 0.147, 6.6, 0.06, 0.02)
  b.box(accent, 0, -0.696, 0.16, 6.6, 0.008, 0.013)
  b.box(0x161b22, 0, -0.479, -0.036, 6.61, 0.045, 0.044)
  for (let j = 0; j < 20; j++) b.box(black, 0.65 + j * 0.051, -0.494, 0.18, 0.036, 0.009, 0.012)
  panel(b, 0x454e5c, 0, -0.799, 0.201, 1.124, 0.69, low ? 0.105 : 0.167)
  panel(b, 0x1a222e, 0, -0.813, 0.215, 1.105, 0.69, low ? 0.102 : 0.158)
  panel(b, split, 0, -0.836, 0.239, 0.983, 0.626, 0.127)
  panel(b, 0x070d15, 0, -0.754, 0.255, 0.844, 0.398, 0.065)
  vent(b, -0.78, -0.644, 0.31, 0.2, metal)
  vent(b, 0.772, -0.627, 0.328, 0.193, metal)
  vent(b, 1.17, -0.627, 0.328, 0.193, metal)
  panel(b, 0x1e2331, 0.96, -0.933, 0.197, 0.788, 0.391, 0.019)
  panel(b, split, 0.96, -0.927, 0.22, 0.746, 0.335, 0.021)
  for (let i = -1; i <= 1; i += 2) {
    wheelPart(b, metal, 0.96 + i * 0.316, -0.876, 0.24, 0.046, 0.006)
    wheelPart(b, black, 0.96 + i * 0.316, -0.876, 0.251, 0.04, 0.007)
    b.box(accent, 0.96 + i * 0.316, -0.851, 0.26, 0.006, 0.02, 0.012)
  }
  for (let i = 0; i < 9; i++) b.box(trim, 0.72 + i * 0.06, -1.013, 0.259, 0.052, 0.044, 0.032)
  b.finish(root, surface, false)
  const screen = display(root, 640, 248, 0, -0.726, 0.27, 0.831, 0.322)
  drawDials(screen.g, id, '#70f6e2')
  const pointers = []
  for (const x of [-0.209, 0.209]) {
    const n = new Batch()
    n.box(0xfe4825, 0.063, 0, 0, 0.17, 0.011, 0.011)
    n.box(0xffcd6b, 0.065, 0, 0.006, 0.157, 0.003, 0.006)
    wheelPart(n, 0x48576a, 0, 0, 0.015, 0.022, 0.012)
    wheelPart(n, 0xbecdd5, 0, 0, 0.024, 0.009, 0.008)
    const needle = n.finish(root, unlit, false)
    needle.position.set(x, -0.728, 0.29)
    pointers.push(needle)
  }
  const wh = new T.Group()
  root.add(wh)
  wh.position.set(0, -1.019, 0.564)
  const u = new Batch()
  rim(u, 0, 0, 0, 0.523, 0.065, 0x141923)
  for (const s of [-1, 1]) {
    stripe(u, 0x151b26, 0.113 * s, 0.026, -0.025, 0.48 * s, 0.147, 0.122, 0.069)
    stripe(u, low ? 0x4c5563 : metal, 0.139 * s, 0.059, 0.02, 0.439 * s, 0.15, 0.035)
    stripe(u, 0x0d1218, 0.162 * s, 0.036, 0.026, 0.354 * s, 0.097, 0.054)
    for (let j = 0; j < 3; j++)
      u.box(
        0x667488,
        s * (0.204 + j * 0.044),
        0.053 + 0.014 * j,
        0.044,
        0.031,
        0.019,
        0.015,
        0,
        0,
        s * 0.3,
      )
  }
  panel(u, 0x383e47, 0, 0, 0.041, 0.417, 0.294, 0.064)
  panel(u, 0x1e242e, 0, -0.012, 0.052, 0.413, 0.291, 0.07)
  for (let i = -1; i <= 1; i++) u.box(0xfac25e, i * 0.032, 0.051, 0.07, 0.019, 0.061, 0.012, 0, 0, -0.37)
  u.finish(wh, surface, false)
  return { wheel: wh, pointers, lcd: display(root, 384, 146, 0.96, -0.882, 0.269, 0.518, 0.199) }
}
function buildBike(root, color, accent) {
  const b = new Batch()
  b.ball(color, 0, -1.197, 0.02, 1.264, 0.676, 0.28)
  panel(b, black, 0, -0.843, 0.16, 0.834, 0.606, 0.127)
  panel(b, 0x495368, 0, -0.845, 0.19, 0.785, 0.549, 0.113)
  panel(b, split, 0, -0.831, 0.201, 0.741, 0.486, 0.091)
  for (const s of [-1, 1]) {
    stripe(b, metal, s * 0.19, -1.01, 0.24, s * 0.597, -0.798, 0.068, 0.064)
    stripe(b, leather, s * 0.547, -0.817, 0.261, s * 0.813, -0.785, 0.099, 0.074)
    stripe(b, metal, s * 0.587, -0.73, 0.272, s * 0.864, -0.709, 0.016)
    stripe(b, metal, s * 0.465, -0.782, 0.133, s * 0.856, -0.44, 0.028)
    b.box(black, s * 0.87, -0.419, 0.151, 0.353, 0.176, 0.088, 0.16, 0, 0.11 * s)
    b.box(0x475c71, s * 0.87, -0.411, 0.203, 0.323, 0.144, 0.012, 0, 0, 0.11 * s)
    b.box(0x98b7ca, s * 0.873, -0.379, 0.213, 0.306, 0.046, 0.008, 0, 0, 0.11 * s)
    b.box(0x2d3747, s * 0.501, -0.767, 0.232, 0.119, 0.149, 0.106, 0, 0, 0.12 * s)
    b.box(0xe63c26, s * 0.504, -0.758, 0.293, 0.059, 0.03, 0.021)
    b.box(accent, s * 0.504, -0.819, 0.283, 0.053, 0.019, 0.017)
  }
  b.finish(root, surface, false)
  return { lcd: display(root, 384, 146, 0, -0.766, 0.245, 0.627, 0.239) }
}
function instrument(lcd, read, gear, name, accent, dirty, sliding, blinking, bike, way) {
  const { g, map } = lcd
  g.fillStyle = '#061826'
  g.fillRect(0, 0, 384, 146)
  g.fillStyle = '#102e3e'
  g.fillRect(0, 0, 384, 31)
  g.fillStyle = accent
  for (let j = 0; j < 25; j++) {
    g.fillStyle = read.rev * 25 > j ? (j >= 21 ? '#fa6540' : accent) : '#284659'
    g.fillRect(11 + j * 14.6, 6, 11, 19)
  }
  g.textAlign = 'center'
  g.fillStyle = '#f6fbf7'
  g.font = '900 83px Arial'
  g.fillText(String(read.kmh), 103, 108)
  g.fillStyle = '#b9ccdc'
  g.font = 'bold 21px Arial'
  g.fillText('km/h', 105, 133)
  g.fillStyle = accent
  g.font = 'bold 68px Arial'
  g.fillText(gear, 225, 96)
  if (way) {
    g.save()
    g.translate(321, 74)
    g.rotate(way.turn)
    g.fillStyle = '#ffc142'
    g.beginPath()
    g.moveTo(0, -32)
    g.lineTo(24, 22)
    g.lineTo(0, 11)
    g.lineTo(-24, 22)
    g.closePath()
    g.fill()
    g.restore()
  } else {
    g.fillStyle = accent
    for (let j = -1; j < 2; j++) {
      g.save()
      g.translate(320 + 16 * j, 70)
      g.rotate(0.345)
      g.fillRect(-5, -19, 10, 38)
      g.restore()
    }
  }
  g.fillStyle = dirty || sliding ? '#ff8147' : blinking ? '#ffdb5b' : '#9de2ed'
  g.font = '800 26px Vazir'
  g.fillText(
    sliding ? 'دریفت' : dirty ? 'تعمیرگاه' : blinking ? 'ترمز' : way ? num(way.d) + ' متر' : name,
    278,
    130,
    194,
  )
  map.needsUpdate = true
}
function hands(root, wheel, bike, skin, jacket) {
  const grips = []
  for (const s of [-1, 1]) {
    const b = new Batch()
    const shade = tint(skin, 0.77)
    // Four curled fingers wrapping around the rim, palm, thumb and wrist.
    b.ball(skin, 0, 0, 0.089, 0.163, 0.222, 0.122)
    b.ball(skin, 0.029 * s, -0.067, 0.073, 0.117, 0.153, 0.12)
    for (let j = 0; j < 4; j++) {
      const y = 0.078 - 0.046 * j
      b.ball(shade, -0.041 * s, y, -0.027, 0.1, 0.047, 0.059)
      b.ball(skin, 0.054 * s, y, 0.014, 0.078, 0.052, 0.113)
      b.ball(skin, 0.028 * s, y, 0.077, 0.098, 0.054, 0.096)
    }
    b.ball(shade, -0.053 * s, -0.012, 0.115, 0.077, 0.136, 0.07)
    b.ball(skin, -0.072 * s, 0.013, 0.126, 0.069, 0.132, 0.066)
    b.ball(tint(skin, 1.27), -0.078 * s, 0.049, 0.153, 0.033, 0.039, 0.013)
    const m = b.finish(bike ? root : wheel, surface, false)
    if (bike) {
      m.position.set(s * 0.679, -0.784, 0.312)
      m.rotation.z = -s * 1.443
    } else {
      m.position.set(s * 0.473, 0.222, 0.056)
      m.rotation.z = 0.461 * s
    }
    const arm = new Batch()
    arm.box(skin, 0, 0, 0, 0.116, 0.21, 0.122)
    arm.box(tint(jacket, 0.58), 0.006 * s, -0.086, 0, 0.168, 0.104, 0.158)
    arm.box(jacket, 0.012 * s, -0.25, 0, 0.206, 0.265, 0.194)
    arm.box(tint(jacket, 1.62), 0.006 * s, -0.099, 0.082, 0.155, 0.014, 0.009)
    if (s === -1) {
      arm.box(0x222836, 0, -0.041, 0.082, 0.163, 0.055, 0.021)
      wheelPart(arm, metal, 0, -0.041, 0.093, 0.052, 0.018)
      wheelPart(arm, 0x243849, 0, -0.041, 0.105, 0.044, 0.017)
      stripe(arm, 0xffcb70, 0, -0.04, 0.119, 0.012, -0.015, 0.007, 0.002)
      stripe(arm, 0xf5ebd2, 0, -0.04, 0.119, -0.026, -0.036, 0.005, 0.002)
    }
    const sleeve = arm.finish(root, surface, false)
    grips.push({ s, m, sleeve })
  }
  return (angle) => {
    if (wheel) wheel.rotation.z = angle
    for (const { m, s, sleeve } of grips) {
      const x = wheel ? m.position.x * cos(angle) - m.position.y * sin(angle) : m.position.x
      const y = wheel
        ? m.position.y * cos(angle) + m.position.x * sin(angle) + wheel.position.y
        : m.position.y
      const turn = Math.atan2(s * 0.949 - x, Math.max(0.5, y + 1.57))
      const length = Math.max(1.11, 4.1 * (1.15 + y))
      sleeve.scale.y = length
      sleeve.rotation.z = turn
      sleeve.position.set(
        x + sin(turn) * 0.104 * length,
        y - cos(turn) * 0.104 * length,
        wheel ? 0.671 : 0.312,
      )
    }
  }
}
function create(id, color, person, outfit) {
  const root = new T.Group()
  const bike = isBike(id)
  const amber = [0, 1, 4, 7].includes(id),
    accent = amber ? 0xffbe55 : 0x74f4e3
  const { lcd, wheel, pointers } = bike
    ? buildBike(root, color, accent)
    : buildCar(root, id, color, accent)
  const grip = hands(root, wheel, bike, skinTones[person], dyes[outfit] || styles[person])
  let time = -1
  const sides = new T.Group()
  if (!bike) {
    for (const s of [-1, 1]) {
      const b = new Batch()
      stripe(b, black, -s * 0.14, -0.558, 0.272, s * 0.32, 1.15, 0.282)
      stripe(b, 0x464e59, -s * 0.16, -0.558, 0.291, s * 0.3, 1.15, 0.196)
      stripe(b, 0x666d73, -s * 0.188, -0.56, 0.312, s * 0.27, 1.15, 0.024)
      b.finish(sides, surface, false).userData.side = s
    }
  }
  return {
    root,
    sides,
    update(v, aspect) {
      const read = clusterState(id, v.speed, v.rpm)
      if (v.t - time > 0.102 || v.t < time) {
        instrument(
          lcd,
          read,
          v.gear,
          vehicles[id].name,
          amber ? '#ffc04f' : '#52efdf',
          v.damage >= 75,
          v.slide,
          v.braking,
          bike,
          v.way,
        )
        time = v.t
      }
      const bob = Math.min(1, Math.abs(v.speed) / 30) * 0.003 * Math.sin(v.t * 27)
      root.position.y = 0.024 + bob + v.load * 0.84 - v.tilt
      root.position.x = -v.look * 0.89 - (bike ? 0 : Math.max(0, 2.035 - aspect) * 0.55)
      root.rotation.z = bike ? -v.steer * 0.044 : v.roll * 0.38
      for (const side of sides.children)
        side.position.x = side.userData.side * (aspect - 0.059) - v.look * 0.42
      if (pointers) {
        pointers[0].rotation.z = -PI * (0.755 + 1.49 * read.rev)
        pointers[1].rotation.z = -PI * (0.755 + 1.49 * read.speed)
      }
      grip(-v.steer * 0.95)
    },
  }
}
// The interior shares the city's context. Only one cabin and its instruments reside on the GPU.
export function cabin(renderer) {
  const scene = new T.Scene(),
    lens = new T.OrthographicCamera(-2, 2, 1, -1, 0.1, 10)
  lens.position.z = 4
  const fill = new T.HemisphereLight(0xfff8ec, 0x52667e, 1.32),
    key = new T.DirectionalLight(0xffe6c6, 1.51)
  key.position.set(-2, 3, 2)
  scene.add(fill, key)
  let last = '',
    model,
    glass
  function render(v) {
    const code = [v.id, v.color, v.avatar, v.outfit].join('/')
    if (code !== last) {
      if (model)
        for (const obj of [model.root, model.sides]) {
          obj.removeFromParent()
          obj.traverse((m) => {
            if (!m.isMesh) return
            m.geometry.dispose()
            if (m.material.map) {
              m.material.map.dispose()
              m.material.dispose()
            }
          })
        }
      model = create(v.id, v.color, v.avatar, v.outfit)
      scene.add(model.root, model.sides)
      last = code
    }
    if (lens.right !== v.aspect) {
      lens.right = v.aspect
      lens.left = -v.aspect
      lens.updateProjectionMatrix()
    }
    fill.intensity = v.dark ? 0.61 : 1.55
    key.intensity = v.dark ? 0.55 : v.rain ? 1.09 : 1.76
    model.update(v, v.aspect)
    if (!glass && v.rain) glass = windscreen(scene)
    if (glass) glass(v)
    const prev = renderer.autoClear
    try {
      renderer.autoClear = false
      renderer.clearDepth()
      renderer.render(scene, lens)
    } finally {
      renderer.autoClear = prev
    }
  }
  return { render }
}
