import * as T from 'three'
// Free roam angles are in radians. Recovery is per second, falloff is a fraction of reach.
// The multiplayer arena has its own server-authoritative weapon definitions.
export const arms = [
  {
    vertical: 0.016,
    horizontal: 0.0024,
    recovery: 25,
    cameraKick: 0.063,
    sway: 0.0034,
    hip: 0.009,
    ads: 0.0015,
    movement: 0.018,
    falloff: 0.55,
    minPower: 0.69,
    muzzle: 0.131,
    audio: 0,
    automatic: false,
    name: 'کلت',
    capacity: 12,
    duration: 1.29,
    interval: 0.34,
    reach: 47,
    power: 34,
    pellets: 1,
    length: 0.35,
    cost: 0,
    tag: 'کمری',
  },
  {
    vertical: 0.012,
    horizontal: 0.0033,
    recovery: 16,
    cameraKick: 0.049,
    sway: 0.004,
    hip: 0.014,
    ads: 0.0021,
    movement: 0.021,
    falloff: 0.51,
    minPower: 0.65,
    muzzle: 0.16,
    audio: 1,
    automatic: true,
    name: 'ام‌فور',
    capacity: 30,
    duration: 1.68,
    interval: 0.132,
    reach: 67,
    power: 26,
    pellets: 1,
    length: 0.84,
    cost: 42000,
    tag: 'رگبار',
  },
  {
    vertical: 0.044,
    horizontal: 0.005,
    recovery: 12,
    cameraKick: 0.135,
    sway: 0.006,
    hip: 0.052,
    ads: 0.034,
    movement: 0.02,
    falloff: 0.3,
    minPower: 0.34,
    muzzle: 0.245,
    audio: 2,
    automatic: false,
    name: 'شاتگان',
    capacity: 6,
    duration: 0.56,
    interval: 0.83,
    reach: 24,
    power: 19,
    pellets: 7,
    length: 0.91,
    cost: 84000,
    tag: 'ساچمه‌ای',
  },
  {
    vertical: 0.008,
    horizontal: 0.0038,
    recovery: 20,
    cameraKick: 0.034,
    sway: 0.0048,
    hip: 0.022,
    ads: 0.005,
    movement: 0.024,
    falloff: 0.41,
    minPower: 0.53,
    muzzle: 0.107,
    audio: 3,
    automatic: true,
    name: 'تندر',
    capacity: 32,
    duration: 1.41,
    interval: 0.091,
    reach: 35,
    power: 17,
    pellets: 1,
    length: 0.58,
    cost: 53000,
    tag: 'مسلسل سبک',
  },
  {
    vertical: 0.022,
    horizontal: 0.0042,
    recovery: 18,
    cameraKick: 0.078,
    sway: 0.0038,
    hip: 0.012,
    ads: 0.002,
    movement: 0.019,
    falloff: 0.54,
    minPower: 0.67,
    muzzle: 0.174,
    audio: 4,
    automatic: true,
    name: 'آذر',
    capacity: 24,
    duration: 1.88,
    interval: 0.175,
    reach: 59,
    power: 37,
    pellets: 1,
    length: 0.89,
    cost: 92000,
    tag: 'هجومی',
  },
  {
    vertical: 0.037,
    horizontal: 0.003,
    recovery: 11,
    cameraKick: 0.106,
    sway: 0.002,
    hip: 0.016,
    ads: 0.00038,
    movement: 0.027,
    falloff: 0.75,
    minPower: 0.81,
    muzzle: 0.198,
    audio: 5,
    automatic: false,
    name: 'شاهین‌چشم',
    capacity: 8,
    duration: 2.08,
    interval: 0.72,
    reach: 92,
    power: 79,
    pellets: 1,
    length: 1.07,
    cost: 135000,
    tag: 'دوربین‌دار',
  },
]
export function refillCount(id, loaded) {
  return Math.min(arms[id].capacity, id === 2 ? loaded + 1 : arms[id].capacity)
}
const ease = (u, start, end) => T.MathUtils.smoothstep(u, start, end)
export const present = (t) => ease(t, 0, 0.24) * (1 - ease(t, 0.76, 1))
// Stylized props in local model space. The origin is at the gripping hand.
export function weaponMesh(Batch, id) {
  let b = new Batch(),
    gun = new T.Group()
  const dark = 0x141b27,
    iron = 0x323d4d,
    grey = 0x586579,
    edge = 0x97a6b0,
    gold = 0xffb934,
    stock = 0xaa5128,
    tan = 0xc99a60
  const base = b,
    slide = new Batch(),
    mag = new Batch()
  const bar = (c, y, z, w, h, d, r = 0, x = 0) => b.box(c, x, y, z, w, h, d, r)
  const barrel = (c, y, z, r, d) => b.part('round', c, 0, y, z, r, d, r, Math.PI / 2)
  const rim = (y, z, r) => {
    barrel(grey, y, z, r, 0.038)
    barrel(0x080c16, y, z - 0.022, r * 0.65, 0.009)
  }
  bar(dark, -0.004, 0.012, 0.084, 0.219, 0.104, -0.245)
  bar(iron, -0.101, 0.035, 0.092, 0.032, 0.107, -0.245)
  bar(dark, 0.009, -0.092, 0.028, 0.022, 0.111)
  bar(dark, 0.04, -0.144, 0.029, 0.081, 0.017)
  bar(grey, 0.053, -0.08, 0.015, 0.056, 0.018, 0.27)
  if (id === 0) {
    bar(iron, 0.088, -0.106, 0.102, 0.069, 0.38)
    b = slide
    bar(edge, 0.142, -0.107, 0.11, 0.08, 0.398)
    bar(grey, 0.18, -0.116, 0.083, 0.012, 0.37)
    bar(dark, 0.201, 0.056, 0.088, 0.035, 0.036)
    bar(gold, 0.195, -0.275, 0.024, 0.022, 0.025)
    bar(iron, 0.14, -0.111, 0.116, 0.048, 0.083)
    for (const s of [-1, 1]) {
      b = base
      bar(stock, -0.013, 0.014, 0.014, 0.141, 0.108, -0.24, s * 0.044)
      bar(gold, -0.039, 0.02, 0.018, 0.027, 0.024, 0, s * 0.044)
      b = slide
      for (let j = 0; j < 5; j++)
        bar(iron, 0.142, 0.065 - 0.021 * j, 0.008, 0.063, 0.01, -0.21, s * 0.057)
    }
    b = mag
    bar(iron, -0.061, 0.026, 0.076, 0.152, 0.083, -0.245)
    bar(iron, -0.125, 0.04, 0.085, 0.033, 0.098, -0.245)
    b = base
    barrel(dark, 0.145, -0.31, 0.066, 0.059)
    rim(0.145, -0.34, 0.073)
  } else if (id === 1) {
    bar(iron, 0.104, -0.095, 0.118, 0.128, 0.401)
    bar(dark, 0.17, -0.11, 0.124, 0.049, 0.4)
    b = slide
    bar(grey, 0.128, -0.123, 0.125, 0.043, 0.11)
    b = base
    bar(dark, 0.055, -0.214, 0.101, 0.082, 0.107)
    b = mag
    bar(grey, -0.042, -0.228, 0.092, 0.183, 0.105, 0.145)
    bar(iron, -0.162, -0.258, 0.092, 0.089, 0.111, 0.319)
    bar(tan, -0.19, -0.268, 0.096, 0.041, 0.117, 0.319)
    for (const s of [-1, 1])
      for (let i = 0; i < 3; i++)
        bar(0x875531, -0.142, -0.222 - i * 0.031, 0.008, 0.112, 0.009, 0.29, s * 0.05)
    b = base
    barrel(iron, 0.139, 0.149, 0.073, 0.27)
    bar(tan, 0.108, 0.237, 0.104, 0.145, 0.213)
    bar(tan, 0.047, 0.276, 0.109, 0.115, 0.138, 0.3)
    bar(dark, 0.076, 0.348, 0.12, 0.233, 0.04)
    bar(tan, 0.133, -0.439, 0.118, 0.114, 0.317)
    for (let i = 0; i < 8; i++) {
      bar(iron, 0.14, -0.306 - i * 0.037, 0.122, 0.042, 0.019)
      bar(grey, 0.205, -0.269 - i * 0.039, 0.109, 0.018, 0.021)
    }
    barrel(iron, 0.142, -0.693, 0.049, 0.247)
    barrel(dark, 0.142, -0.794, 0.073, 0.085)
    rim(0.142, -0.834, 0.079)
    bar(dark, 0.232, -0.572, 0.036, 0.13, 0.033)
    bar(iron, 0.228, -0.096, 0.084, 0.064, 0.125)
    barrel(dark, 0.286, -0.084, 0.111, 0.159)
    barrel(0x28b7b9, 0.286, -0.084, 0.071, 0.165)
    bar(gold, 0.128, -0.028, 0.13, 0.027, 0.083)
  } else if (id >= 3) {
    const short = id === 3,
      scope = id === 5,
      paint = short ? 0x167481 : scope ? 0x63765a : 0xbf5b2b
    const end = arms[id].length
    bar(iron, 0.108, -0.113, 0.124, 0.131, 0.41)
    bar(paint, 0.177, -0.104, 0.126, 0.055, 0.377)
    bar(dark, 0.215, -0.097, 0.087, 0.022, 0.344)
    b = slide
    bar(edge, 0.134, -0.101, 0.129, 0.033, 0.128)
    bar(dark, 0.125, -0.108, 0.178, 0.024, 0.044)
    b = base
    const butt = short ? 0.16 : 0.301
    bar(paint, 0.095, 0.105 + butt / 2, 0.095, short ? 0.049 : 0.107, butt)
    bar(dark, 0.066, 0.094 + butt, 0.104, 0.182, 0.042)
    if (!short) bar(paint, 0.04, 0.055 + butt, 0.096, 0.088, 0.084, 0.25)
    barrel(iron, 0.146, -(end + 0.27) / 2, 0.048, end - 0.27)
    barrel(dark, 0.146, -end + 0.066, scope ? 0.094 : 0.07, scope ? 0.184 : 0.115)
    rim(0.146, -end + 0.019, scope ? 0.102 : 0.076)
    const fore = short ? 0.146 : scope ? 0.352 : 0.25
    bar(paint, 0.114, -0.303 - fore / 2, 0.109, 0.108, fore)
    for (let i = 0; i < 6; i++)
      bar(short ? dark : iron, 0.131, -0.315 - (i * fore) / 6, 0.115, 0.038, 0.013)
    bar(dark, 0.078, -0.229, 0.106, 0.086, 0.117)
    if (scope) {
      for (const z of [0.034, -0.174]) bar(dark, 0.248, z, 0.09, 0.092, 0.057)
      barrel(dark, 0.298, -0.08, 0.099, 0.411)
      for (const z of [0.139, -0.289]) {
        barrel(iron, 0.298, z, 0.14, 0.123)
        barrel(0x44e8e4, 0.298, z, 0.095, 0.127)
      }
      bar(grey, 0.358, -0.083, 0.076, 0.044, 0.067)
    } else {
      bar(dark, 0.237, -0.408, 0.024, 0.107, 0.041)
      bar(edge, 0.24, 0.051, 0.056, 0.055, 0.051)
      bar(gold, 0.289, -0.408, 0.016, 0.02, 0.025)
    }
    b = mag
    for (let k = 0; k < (scope ? 2 : 4); k++)
      bar(
        k === 3 ? paint : dark,
        0.023 - k * 0.065,
        -0.229 - (short ? -0.008 * k : 0.007 * k * k),
        0.083,
        0.081,
        short ? 0.073 : 0.109,
        short ? -0.13 : 0.154 * k,
      )
    b = base
  } else {
    bar(stock, 0.034, 0.176, 0.102, 0.106, 0.315, -0.26)
    bar(stock, -0.012, 0.33, 0.111, 0.156, 0.175)
    bar(dark, -0.012, 0.424, 0.129, 0.19, 0.035)
    bar(iron, 0.106, -0.119, 0.115, 0.128, 0.361)
    bar(edge, 0.119, -0.121, 0.119, 0.047, 0.143)
    bar(grey, 0.165, -0.128, 0.104, 0.044, 0.39)
    barrel(dark, 0.145, -0.58, 0.079, 0.634)
    barrel(grey, 0.066, -0.573, 0.065, 0.569)
    rim(0.145, -0.893, 0.087)
    b = slide
    bar(stock, 0.061, -0.491, 0.115, 0.099, 0.302)
    for (let i = 0; i < 9; i++) bar(0x70381f, 0.058, -0.388 - i * 0.028, 0.124, 0.093, 0.014)
    b = base
    for (let i = 0; i < 4; i++) {
      bar(0xc0342a, 0.092, -0.041 - i * 0.05, 0.039, 0.127, 0.039, 0, 0.074)
      bar(gold, 0.155, -0.041 - i * 0.05, 0.04, 0.027, 0.041, 0, 0.074)
    }
    bar(0xff7140, 0.192, -0.846, 0.025, 0.023, 0.034)
  }
  b = base
  for (const s of [-1, 1]) {
    for (let i = 0; i < 6; i++)
      bar(iron, -0.071 + 0.018 * i, 0.028 - 0.004 * i, 0.01, 0.006, 0.064, -0.18, 0.052 * s)
    for (let j = 0; j < 3; j++)
      b.part(
        'round',
        dark,
        s * (id ? 0.063 : 0.053),
        0.096,
        0.036 - j * 0.088,
        0.018,
        0.009,
        0.018,
        0,
        0,
        Math.PI / 2,
      )
  }
  if (id === 1) for (let i = 0; i < 6; i++) bar(grey, 0.19, -0.166 - i * 0.019, 0.114, 0.021, 0.011)
  // Small exterior parts retain silhouette as each prop turns in the viewer.
  const rivet = (x, y, z, diameter, c) =>
    b.part('round', c, x, y, z, diameter, 0.009, diameter, 0, 0, Math.PI / 2)
  if (id === 1) {
    barrel(grey, 0.142, -0.637, 0.065, 0.016)
    barrel(iron, 0.142, -0.728, 0.065, 0.021)
    for (const z of [-0.013, -0.156]) {
      barrel(iron, 0.286, z, 0.127, 0.019)
      barrel(grey, 0.286, z, 0.131, 0.006)
    }
    b.part('round', grey, 0, 0.343, -0.071, 0.058, 0.032, 0.058)
    b.part('round', dark, 0, 0.363, -0.071, 0.061, 0.013, 0.061)
    bar(iron, 0.214, -0.539, 0.028, 0.143, 0.024, -0.48)
    bar(grey, 0.273, -0.568, 0.052, 0.014, 0.025)
    bar(iron, 0.067, 0.201, 0.104, 0.047, 0.155, 0.31)
    bar(iron, 0.146, 0.271, 0.109, 0.024, 0.122)
    for (const side of [-1, 1]) {
      bar(0x513927, 0.092, 0.259, 0.009, 0.061, 0.107, 0.24, side * 0.057)
      bar(0x211e21, 0.093, 0.259, 0.011, 0.036, 0.082, 0.24, side * 0.058)
      bar(0x665034, 0.027, 0.29, 0.011, 0.019, 0.072, 0.15, side * 0.059)
      bar(0xb79262, 0.134, 0.238, 0.012, 0.011, 0.133, 0, side * 0.055)
      bar(grey, 0.065, -0.127, 0.011, 0.012, 0.236, 0, side * 0.063)
      bar(dark, 0.171, -0.108, 0.008, 0.017, 0.333, 0, side * 0.065)
      bar(iron, 0.128, -0.179, 0.012, 0.049, 0.037, 0, side * 0.066)
      rivet(side * 0.066, 0.104, 0.034, 0.033, grey)
      rivet(side * 0.068, 0.104, 0.034, 0.022, dark)
      rivet(side * 0.069, 0.104, 0.034, 0.009, edge)
      rivet(side * 0.065, 0.29, -0.082, 0.04, grey)
      for (let j = 0; j < 4; j++)
        bar(0x0b141f, 0.144, -0.764 - j * 0.014, 0.005, 0.034, 0.008, 0.14, side * 0.037)
      for (let j = 0; j < 8; j++) {
        bar(0x735b40, 0.14, -0.305 - j * 0.037, 0.009, 0.026, 0.014, 0, side * 0.061)
        bar(0x594330, 0.104, -0.304 - j * 0.037, 0.009, 0.006, 0.02, 0, side * 0.061)
      }
    }
  } else if (!id) {
    b = slide
    for (const side of [-1, 1]) {
      bar(0x253140, 0.152, -0.128, 0.01, 0.011, 0.131, 0, side * 0.056)
      for (let i = 0; i < 4; i++)
        bar(0x596674, 0.14, -0.236 - i * 0.017, 0.011, 0.054, 0.008, -0.25, side * 0.054)
      bar(0xf6e4aa, 0.206, 0.075, 0.013, 0.01, 0.004, 0, 0.031 * side)
      b = base
      bar(grey, 0.076, -0.023, 0.014, 0.025, 0.071, 0.18, side * 0.056)
      rivet(side * 0.056, 0.054, 0.012, 0.029, dark)
      rivet(side * 0.057, 0.054, 0.012, 0.013, edge)
      for (let j = 0; j < 6; j++) bar(grey, 0.05, -0.178 - j * 0.019, 0.095, 0.013, 0.012)
      b = slide
    }
    b = base
  } else if (id === 2) {
    for (const z of [-0.717, -0.755]) barrel(iron, 0.145, z, 0.093, 0.028)
    bar(iron, 0.102, -0.734, 0.071, 0.082, 0.047)
    for (let i = 0; i < 10; i++) bar(grey, 0.193, -0.315 - i * 0.052, 0.044, 0.009, 0.034)
    for (const s of [-1, 1]) {
      b.box(0x783822, s * 0.055, 0.006, 0.309, 0.008, 0.054, 0.155, -0.215)
      b.box(0xc67637, s * 0.059, 0.014, 0.31, 0.006, 0.009, 0.121, -0.215)
      rivet(0.061 * s, 0.024, 0.36, 0.018, gold)
      bar(dark, 0.152, -0.124, 0.011, 0.011, 0.226, 0, s * 0.061)
    }
  }
  base.finish(gun)
  const move = slide.finish(gun),
    clip = mag.pos.length ? mag.finish(gun) : null
  let shell
  if (id === 2) {
    b = new Batch()
    barrel(0xb72d1e, 0, 0, 0.048, 0.095)
    barrel(0xd0a457, 0, 0.046, 0.054, 0.022)
    shell = b.finish(gun)
    shell.visible = false
  }
  gun.userData.clip = clip
  gun.userData.shell = shell
  gun.userData.cycle = (fire, t, empty = true) => {
    const rack = ease(t, 0.74, 0.84) * (1 - ease(t, 0.85, 0.96))
    move.position.z =
      id === 2
        ? 0.114 * Math.sin(Math.PI * fire)
        : 0.083 * Math.sin(Math.PI * fire) + (empty ? 0.07 : 0) * rack
    if (clip) {
      const drop = ease(t, 0.22, 0.48) * (1 - ease(t, 0.53, 0.74))
      clip.position.set(-0.047 * drop, -drop * (id ? 0.194 : 0.15), drop * (id ? -0.036 : 0.048))
    }
    if (shell) {
      const insert = ease(t, 0.32, 0.71)
      shell.visible = t > 0.24 && t < 0.725
      shell.position.set(-0.149 * (1 - insert), -0.205 + 0.258 * insert, -0.097 - 0.083 * insert)
    }
    return id === 2 ? move.position.z : 0
  }
  const tip = new T.Object3D()
  tip.position.set(0, 0.146, -arms[id].length)
  gun.add(tip)
  gun.userData.tip = tip
  return gun
}
export function readyPose(Batch, body, id, rider) {
  const grip = new T.Group(),
    gun = weaponMesh(Batch, id)
  grip.position.set(0, 1.414, 0)
  gun.position.set(0.103, -0.058, id === 0 ? -0.456 : -0.248)
  grip.add(gun)
  body.add(grip)
  grip.userData = { id, rider, gun }
  return grip
}
const down = new T.Vector3(0, -1, 0),
  line = new T.Vector3(),
  elbow = new T.Vector3(),
  pole = new T.Vector3(),
  inv = new T.Quaternion(),
  lower = new T.Quaternion()
// Two bone IK, in chest coordinates. Lengths match the upper arm and wrist pivots.
export function hold(arm, fore, hand, grip, i, pump, t) {
  const { id, gun } = grip.userData
  const grab = ease(t, 0.03, 0.225) * (1 - ease(t, 0.76, 0.985))
  line.set(0, 0, 0)
  if (!i) {
    if (id === 0) line.set(-0.073, -0.03, -0.034)
    else line.set(-0.032, 0.04, (id === 1 || id === 3 ? -0.243 : -0.338) + pump)
    if (id === 2) pole.set(-0.04, -0.055, 0.019).add(gun.userData.shell.position)
    else pole.set(-0.046, id ? -0.148 : -0.139, id ? -0.238 : 0.04).add(gun.userData.clip.position)
    line.lerp(pole, grab)
    line.x -= 0.056 * Math.sin(grab * Math.PI)
  }
  line.add(gun.position).applyQuaternion(grip.quaternion).add(grip.position).sub(arm.position)
  solve(arm, fore, hand, i, grip.quaternion)
  if (!i) {
    hand.rotateZ((id ? -0.91 : 0) * (1 - grab) - 0.45 * grab)
    hand.rotateX(-0.32 * grab)
  }
}
// Bike controls are fixed to the chassis. Work backwards through the spine to place each hand.
const level = new T.Quaternion()
export function handlebar(arm, fore, hand, pivot, scale, i) {
  const side = i ? 1 : -1
  const lift = scale < 0.94 ? 0.252 : 0.207
  line.set(side * 0.35, 1.207 - lift, -0.78).divideScalar(scale)
  line.sub(pivot.position).applyQuaternion(inv.copy(pivot.quaternion).invert())
  line.y += 0.964
  line.sub(arm.position)
  solve(arm, fore, hand, i, level)
  hand.rotateZ(-side * 1.35)
}
function solve(arm, fore, hand, i, orientation) {
  const s = i ? 1 : -1
  const l = line.length()
  line.normalize()
  const push = Math.min(0.135, Math.max(0, l - 0.556))
  arm.position.addScaledVector(line, push)
  const d = T.MathUtils.clamp(l - push, 0.025, 0.572)
  pole.set(s * 0.48, -1, 0.19)
  pole.addScaledVector(line, -pole.dot(line)).normalize()
  const along = (d * d + 0.291 ** 2 - 0.282 ** 2) / (2 * d)
  elbow
    .copy(line)
    .multiplyScalar(along)
    .addScaledVector(pole, Math.sqrt(Math.max(0, 0.291 ** 2 - along ** 2)))
  line.multiplyScalar(d).sub(elbow)
  arm.quaternion.setFromUnitVectors(down, elbow.normalize())
  lower.setFromUnitVectors(down, line.normalize())
  fore.quaternion.copy(inv.copy(arm.quaternion).invert()).multiply(lower)
  hand.quaternion.copy(inv.copy(lower).invert()).multiply(orientation)
}
