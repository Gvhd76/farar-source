import * as T from 'three'
// Low-poly bodywork. Coordinates follow the same axles and collision sizes as the city.
const { PI, sin, cos, atan2, hypot } = Math
const black = 0x171f2a,
  rubber = 0x10151d,
  chrome = 0xb3c3cf,
  steel = 0x718493,
  glass = 0x1b3447,
  red = 0xe92823,
  amber = 0xff9926,
  white = 0xffefcf
// A strip between two horizontal sections. The contour clips both bumper corners.
function shell(b, color, low, high) {
  function outline([y, w, f, r, c]) {
    return [
      [-w + c, y, f],
      [w - c, y, f],
      [w, y, f + c],
      [w, y, r - c],
      [w - c, y, r],
      [-w + c, y, r],
      [-w, y, r - c],
      [-w, y, f + c],
    ]
  }
  const a = outline(low),
    z = outline(high)
  for (let i = 0; i < 8; i++) {
    const j = (i + 1) % 8
    b.face(color, a[i], z[i], z[j], a[j])
  }
  b.face(color, z[0], z[5], z[4], z[1])
  b.face(color, z[7], z[6], z[5], z[0])
  b.face(color, z[1], z[4], z[3], z[2])
}
const tags = new Map()
// Fictional, per-model Persian plates. Baked once; the traffic keeps the inexpensive markings.
export function tagCar(parent, id, length, y, frontLength = length) {
  if (!tags.has(id)) {
    const c = document.createElement('canvas')
    c.width = 384
    c.height = 96
    const g = c.getContext('2d')
    g.fillStyle = '#efeeda'
    g.fillRect(0, 0, 384, 96)
    g.fillStyle = '#185098'
    g.fillRect(0, 0, 42, 96)
    g.fillStyle = '#fff9ea'
    g.fillRect(4, 13, 34, 21)
    g.fillStyle = '#168451'
    g.fillRect(4, 13, 34, 7)
    g.fillStyle = '#ca2737'
    g.fillRect(4, 27, 34, 7)
    g.textAlign = 'center'
    g.fillStyle = '#fff'
    g.font = 'bold 21px sans-serif'
    g.fillText('IR', 21, 81)
    g.fillStyle = '#131b26'
    g.fillRect(293, 0, 4, 96)
    g.font = '900 72px Vazir, sans-serif'
    const digits = (n) => n.toLocaleString('fa-IR')
    g.fillText(digits(21 + id * 3), 86, 74, 71)
    g.fillText('ب', 150, 61, 55)
    g.fillText(digits(361 + id * 41), 235, 74, 105)
    g.font = 'bold 31px sans-serif'
    g.fillText('ایران', 340, 28, 69)
    g.font = '900 57px sans-serif'
    g.fillText('۶۶', 340, 85, 66)
    const map = new T.CanvasTexture(c)
    map.colorSpace = T.SRGBColorSpace
    tags.set(id, new T.MeshBasicMaterial({ map }))
  }
  for (const s of [-1, 1]) {
    const label = new T.Mesh(new T.PlaneGeometry(0.507, 0.131), tags.get(id))
    label.position.set(0, s < 0 ? 0.561 : y, s * ((s < 0 ? frontLength : length) / 2 + 0.061))
    if (s < 0) label.rotation.y = PI
    parent.add(label)
  }
}
function plate(b, z, y, s, blank = false) {
  b.box(black, 0, y, z, 0.536, 0.162, 0.055)
  if (blank) return
  b.box(0xebe9d8, 0, y, z + s * 0.032, 0.507, 0.131, 0.02)
  b.box(0x255fba, s * -0.223, y, z + s * 0.045, 0.061, 0.132, 0.009)
  b.box(black, s * 0.154, y, z + s * 0.045, 0.009, 0.118, 0.008)
  for (let j = 0; j < 7; j++)
    b.box(
      black,
      s * (j < 5 ? -0.155 + j * 0.064 : 0.185 + (j - 5) * 0.032),
      y,
      z + s * 0.045,
      j === 1 ? 0.018 : 0.029,
      0.058,
      0.009,
    )
}
export function tire(b, x, y, z, s, r, pickup, soren, detail = false) {
  const at = (c, d, w, offset) => b.part('round', c, x + s * offset, y, z, d, w, d, 0, 0, PI / 2)
  at(rubber, r * 2, 0.21, 0)
  if (detail) {
    for (let i = 0; i < 5; i++) {
      const angle = (i * 2 * PI) / 5
      b.part(
        'round',
        chrome,
        x + s * 0.204,
        y + sin(angle) * r * 0.18,
        z + cos(angle) * r * 0.18,
        0.023,
        0.013,
        0.023,
        0,
        0,
        PI / 2,
      )
    }
    // Paired grooves, exposed rotor and vent notches.
    at(0x69717d, r * 1.17, 0.016, 0.149)
    for (let i = 0; i < 20; i++) {
      const a = (i * PI) / 10
      b.box(
        0x262834,
        x + s * 0.158,
        y + sin(a) * r * 0.502,
        z + cos(a) * r * 0.502,
        0.009,
        0.019,
        0.019,
        a,
      )
      for (const row of [-1, 1])
        b.box(
          0x222832,
          x + row * 0.054,
          y + sin(a) * r * 0.985,
          z + cos(a) * r * 0.985,
          0.091,
          0.022,
          0.026,
          -a,
          0,
          row * 0.19,
        )
    }
    at(0x141b25, r * 1.93, 0.038, 0.097)
    at(0x394251, r * 1.84, 0.013, 0.115)
    for (let i = 0; i < 5; i++) {
      const a = i * PI * 0.4
      b.part(
        'round',
        black,
        x + s * 0.185,
        y + sin(a) * r * 0.18,
        z + cos(a) * r * 0.18,
        0.026,
        0.014,
        0.026,
        0,
        0,
        PI / 2,
      )
      if (!pickup)
        b.box(
          0xe4f0ff,
          x + s * 0.158,
          y + sin(a) * r * 0.42,
          z + cos(a) * r * 0.42,
          0.019,
          r * 0.044,
          r * 0.45,
          -a + 0.2,
        )
    }
  }
  at(0x29303c, r * 1.78, 0.033, 0.103)
  at(chrome, r * 1.45, 0.026, 0.122)
  at(black, r * 1.28, 0.024, 0.134)
  const n = soren ? 5 : pickup ? 4 : detail ? 5 : 3
  for (let j = 0; j < n; j++)
    b.box(
      pickup ? steel : chrome,
      x + s * 0.15,
      y,
      z,
      0.02,
      r * 1.26,
      r * (soren ? 0.101 : 0.16),
      (j * PI) / n,
    )
  at(pickup ? black : steel, r * 0.48, 0.029, 0.16)
  at(chrome, r * 0.24, 0.021, 0.185)
}
// Gradient sky reflections on the four windows, batched into the shell.
function windowPane(b, lowL, lowR, highR, highL, flip, side = false) {
  function pt(u, v, offset = 0) {
    return lowL.map(
      (k, i) =>
        (k + (lowR[i] - k) * u) * (1 - v) +
        (highL[i] + (highR[i] - highL[i]) * u) * v +
        (i === (side ? 0 : 2) ? ((side ? lowL[0] : lowL[2]) > 0 ? offset : -offset) : 0),
    )
  }
  const tone = new T.Color()
  function pane(u, v, tint) {
    const from = b.pos.length
    b.face(tint, pt(0, u), pt(1, u), pt(1, v), pt(0, v), flip)
    for (let i = from; i < b.pos.length; i += 3) {
      const f = (b.pos[i + 1] - lowL[1]) / (highL[1] - lowL[1])
      tone
        .set(tint)
        .multiplyScalar(0.62 + f * 0.79)
        .toArray(b.rgb, i)
    }
  }
  pane(0, 0.27, 0x102338)
  pane(0.27, 0.56, 0x203b50)
  pane(0.56, 0.59, 0x395c75)
  pane(0.59, 0.66, 0x57849a)
  pane(0.66, 1, 0x5084a1)
  if (!side)
    for (const [x, w] of [
      [0.11, 0.095],
      [0.227, 0.017],
    ]) {
      b.face(
        0x53778c,
        pt(x, 0.11, 0.004),
        pt(x + w, 0.11, 0.004),
        pt(x + w + 0.26, 0.958, 0.004),
        pt(x + 0.26, 0.958, 0.004),
        flip,
      )
    }
}
export function localCar(b, lights, id, color, width, length, dynamic = false, indicators = null) {
  const pride = id === 0,
    pickup = id === 4,
    glx = id === 7 || id === 1,
    hatch = id === 2,
    samand = id === 3,
    soren = id === 8
  const w = width / 2,
    L = length / 2
  const hood = hatch ? 0.81 : samand ? 0.957 : pickup ? 1.09 : pride ? 0.907 : soren ? 0.978 : 0.929
  const belt = hatch ? 0.941 : samand ? 0.995 : pickup ? 1.09 : pride ? 0.93 : soren ? 1.023 : 0.965
  const roof = hatch ? 1.48 : samand ? 1.56 : pickup ? 1.82 : pride ? 1.46 : soren ? 1.52 : 1.415
  const wheel = hatch ? 0.31 : samand ? 0.343 : pickup ? 0.384 : pride ? 0.298 : soren ? 0.347 : 0.326
  const corner = pickup ? 0.066 : glx ? 0.089 : pride ? 0.116 : 0.162
  const front = hatch
      ? -1.274
      : samand
        ? -1.24
        : pickup
          ? -1.31
          : pride
            ? -0.98
            : soren
              ? -1.21
              : -1.153,
    back = hatch ? 1.814 : samand ? 1.451 : pickup ? -0.048 : pride ? 1.17 : soren ? 1.56 : 1.32
  const a =
    front + (hatch ? 0.871 : samand ? 0.691 : pickup ? 0.287 : pride ? 0.442 : soren ? 0.817 : 0.564)
  const c =
    back - (hatch ? 0.425 : samand ? 0.623 : pickup ? 0.049 : pride ? 0.361 : soren ? 0.778 : 0.492)
  const trim = soren || samand || id === 1 ? color : black
  const axleF = pickup ? -1.489 : hatch ? -1.236 : glx ? -1.326 : soren || samand ? -1.338 : -1.203
  const axleB = pickup ? 1.398 : hatch ? 1.21 : glx ? 1.332 : soren || samand ? 1.345 : 1.189
  const shadowTone = new T.Color(color).multiplyScalar(0.62)
  const lightTone = new T.Color(color).lerp(new T.Color(0xffffff), 0.15)
  const shadeSide = new T.Color(color).multiplyScalar(0.815)
  b.box(black, 0, 0.353, 0, width - 0.28, 0.246, length - 0.24)
  const sill = [pickup ? 0.346 : 0.267, w - 0.043, -L + 0.112, L - 0.104, corner]
  const shoulder = [belt - 0.096, w, -L + 0.036, L - 0.036, corner]
  shell(b, shadowTone, sill, [0.358, w - 0.005, -L + 0.061, L - 0.06, corner])
  shell(
    b,
    shadeSide,
    [0.358, w - 0.005, -L + 0.061, L - 0.06, corner],
    [0.54, w, -L + 0.058, L - 0.068, corner],
  )
  shell(b, color, [0.54, w, -L + 0.058, L - 0.068, corner], shoulder)
  shell(b, lightTone, shoulder, [belt, w - 0.054, -L + 0.075, L - 0.085, corner])
  const nose = pickup ? -L + 0.086 : -L + 0.068
  b.box(
    color,
    0,
    (belt + hood) / 2 - 0.02,
    (nose + front) / 2,
    width - 0.206,
    0.07,
    front - nose,
    -atan2(belt - hood, front - nose),
  )
  if (!pickup && !hatch)
    b.box(color, 0, belt - 0.018, (back + L - 0.083) / 2, width - 0.24, 0.08, L - back - 0.083)
  // Windshield, rear window, roof and individual side windows.
  const tw = w - (pickup ? 0.093 : pride ? 0.15 : soren ? 0.177 : 0.127),
    sw = w - 0.063
  const dy = roof - belt
  const slope = (z0, z1) => atan2(z1 - z0, dy)
  for (const [z0, z1, sign] of [
    [front, a, -1],
    [back, c, 1],
  ]) {
    const shift = 0.018 * sign
    const base = pickup && sign === 1 ? color : glass
    if (pickup && sign > 0)
      b.face(base, [-sw, belt, z0], [sw, belt, z0], [tw, roof, z1], [-tw, roof, z1])
    else windowPane(b, [-sw, belt, z0], [sw, belt, z0], [tw, roof, z1], [-tw, roof, z1], sign < 0)
    if (dynamic && sign > 0 && !pickup) {
      for (const s of [-1, 1]) {
        b.box(
          0x233145,
          s * 0.339,
          belt + dy * 0.21,
          z0 + (z1 - z0) * 0.21 + shift * 0.3,
          0.234,
          0.109,
          0.017,
          slope(z0, z1),
        )
        b.box(
          0x48677f,
          s * 0.339,
          belt + dy * 0.292,
          z0 + (z1 - z0) * 0.292 + shift * 0.3,
          0.18,
          0.011,
          0.013,
        )
      }
    }
    if (sign > 0 && !pickup)
      for (let k = 1; k < 5; k++) {
        const t = 0.1 + k * 0.132
        b.box(
          0x415b67,
          0,
          belt + dy * t,
          z0 + (z1 - z0) * t + shift * 0.5,
          2 * (sw + (tw - sw) * t) - 0.135,
          0.011,
          0.012,
        )
      }
    const slopeLen = hypot(dy, z1 - z0)
    for (const s of [-1, 1]) {
      b.box(
        color,
        (s * (sw + tw)) / 2,
        belt + dy / 2,
        (z0 + z1) / 2,
        sign === 1 && !pickup ? 0.128 : 0.087,
        slopeLen + 0.019,
        0.086,
        slope(z0, z1),
        0,
        s * atan2(sw - tw, slopeLen),
      )
    }
    if (sign < 0) {
      b.box(black, 0, belt + 0.054, z0 + ((z1 - z0) * 0.054) / dy - 0.015, width - 0.308, 0.033, 0.033)
      for (const s of [-1, 1])
        b.box(
          black,
          s * 0.295,
          belt + 0.088,
          z0 + ((z1 - z0) * 0.088) / dy - 0.015,
          0.438,
          0.019,
          0.02,
          0,
          -0.045,
          0.049,
        )
    }
  }
  shell(
    b,
    color,
    [roof - 0.025, tw + 0.027, a - 0.038, c + 0.036, 0.055],
    [roof + 0.028, tw - 0.017, a + 0.026, c - 0.028, 0.09],
  )
  shell(
    b,
    lightTone,
    [roof + 0.028, tw - 0.017, a + 0.026, c - 0.028, 0.09],
    [roof + 0.051, tw - 0.147, a + 0.112, c - 0.122, 0.102],
  )
  if (hatch) {
    b.box(color, 0, roof + 0.017, c + 0.016, tw * 2 + 0.13, 0.066, 0.24, 0.135)
    b.box(black, 0, 1.012, 1.784, 0.613, 0.024, 0.044, 0, 0, -0.061)
    b.box(black, 0, 1.049, 1.759, 0.036, 0.027, 0.077)
  }
  if (dynamic) {
    b.box(black, 0, roof + 0.061, c - 0.202, 0.079, 0.04, 0.113)
    b.part('round', black, 0, roof + 0.178, c - 0.119, 0.014, 0.282, 0.014, 0.607)
    for (const s of [-1, 1]) {
      const x = s * (w - 0.292)
      b.box(
        shadeSide,
        x,
        belt + 0.019,
        (nose + front) * 0.5,
        0.015,
        0.013,
        front - nose - 0.073,
        0,
        s * 0.044,
      )
      b.box(
        lightTone,
        x + s * 0.026,
        belt + 0.021,
        (nose + front) * 0.5,
        0.024,
        0.015,
        front - nose - 0.079,
        0,
        s * 0.044,
      )
    }
  }
  for (const s of [-1, 1]) {
    const x = s * sw,
      xt = s * tw
    windowPane(b, [x, belt, front], [x, belt, back], [xt, roof, c], [xt, roof, a], s > 0, true)
    const bpost = pickup ? back - 0.07 : (a + c) / 2 + 0.048
    const cant = s * atan2(sw - tw, dy)
    b.box(
      black,
      (x + xt) * 0.5,
      belt + dy * 0.5,
      bpost,
      0.043,
      hypot(sw - tw, dy) + 0.01,
      pickup ? 0.093 : 0.109,
      0,
      0,
      cant,
    )
    if (!pickup) {
      // The C pillar spans the cut between the slanted rear glass and the side windows.
      const rearSide = back - (hatch ? 0.29 : pride ? 0.185 : soren ? 0.376 : samand ? 0.32 : 0.227)
      const upper = c - (soren ? 0.191 : 0.135)
      b.face(
        shadeSide,
        [x + s * 0.008, belt, rearSide],
        [x + s * 0.008, belt, back + 0.023],
        [xt + s * 0.009, roof + 0.008, c + 0.012],
        [xt + s * 0.009, roof + 0.008, upper],
        s > 0,
      )
      b.box(
        black,
        (x + xt) * 0.5 + s * 0.016,
        belt + dy * 0.5,
        (rearSide + upper) * 0.5,
        0.027,
        hypot(dy, rearSide - upper),
        0.026,
        atan2(upper - rearSide, dy),
        0,
        cant,
      )
      b.box(
        black,
        (x + xt) * 0.5 + s * 0.014,
        belt + dy * 0.5,
        (front + a) * 0.5 + 0.057,
        0.029,
        hypot(dy, a - front),
        0.024,
        atan2(a - front, dy),
        0,
        cant,
      )
      b.box(black, s * (w - 0.036), belt + 0.001, (back + front) / 2, 0.046, 0.039, back - front)
      b.box(
        soren ? chrome : steel,
        s * (w - 0.051),
        roof - 0.094,
        (c + a) / 2,
        0.012,
        0.019,
        c - a - 0.081,
        0,
        0,
        cant,
      )
    }
    b.box(black, s * (w - 0.021), belt + 0.096, front + 0.174, 0.153, 0.049, 0.097)
    b.box(
      pickup || glx ? black : color,
      s * (w + 0.062),
      belt + 0.133,
      front + 0.202,
      0.184,
      0.117,
      0.127,
    )
    b.box(glass, s * (w + 0.062), belt + 0.135, front + 0.27, 0.146, 0.084, 0.013)

    for (const z of [axleF, axleB]) {
      if (!dynamic) tire(b, s * (w - 0.085), wheel, z, s, wheel, pickup, soren)
      else
        b.part(
          'round',
          rubber,
          s * (w + 0.006),
          wheel,
          z,
          wheel * 2 + 0.039,
          0.029,
          wheel * 2 + 0.039,
          0,
          0,
          PI / 2,
        )
      // Rubber arch and painted lip follow the wheel, leaving a gap at the bottom.
      for (let j = -3; j <= 3; j++) {
        const angle = j * 0.452,
          rad = wheel + 0.027
        b.box(
          pickup ? black : color,
          s * (w + 0.011),
          wheel + cos(angle) * rad,
          z + sin(angle) * rad,
          0.052,
          0.044,
          rad * 0.48,
          angle,
        )
      }
    }
    if (dynamic) {
      b.box(shadowTone, s * (w + 0.004), belt - 0.272, front + 0.16, 0.012, 0.39, 0.013, 0, 0, 0)
      b.box(shadeSide, s * (w + 0.008), belt - 0.073, (back + front) * 0.5, 0.02, 0.018, back - front)
      b.box(
        black,
        s * (w + 0.011),
        0.448,
        (axleB + axleF) / 2,
        0.019,
        0.012,
        axleB - axleF - wheel * 2 - 0.052,
      )
      b.box(steel, s * (w + 0.071), belt + 0.143, front + 0.277, 0.141, 0.064, 0.012)
      lights.box(amber, s * (w + 0.164), belt + 0.128, front + 0.2, 0.014, 0.026, 0.115)
    }
    const rearDoor = pickup ? -0.015 : axleB - 0.24
    for (const z of pickup ? [rearDoor] : [rearDoor, bpost]) {
      b.box(black, s * (w + 0.004), belt - 0.139, z - 0.145, 0.024, 0.046, 0.201)
      b.box(soren ? chrome : steel, s * (w + 0.018), belt - 0.128, z - 0.144, 0.02, 0.025, 0.147)
      b.box(0x414754, s * (w + 0.002), belt - 0.264, z, 0.008, 0.38, 0.012)
    }
    b.box(
      trim,
      s * (w + 0.008),
      pickup ? 0.772 : 0.642,
      pickup ? -0.762 : 0,
      0.033,
      pickup ? 0.037 : 0.067,
      pickup ? 1.344 : length - 0.39,
    )
    if (glx || soren) b.box(chrome, s * (w + 0.026), 0.651, 0, 0.012, 0.014, length - 0.413)
    b.box(
      pickup ? steel : trim,
      s * (w - 0.016),
      pickup ? 0.408 : 0.294,
      (axleB + axleF) / 2,
      pickup ? 0.209 : 0.05,
      0.071,
      axleB - axleF - wheel * 2 - 0.1,
    )
    if (glx) b.box(black, s * (tw - 0.056), roof + 0.04, (a + c) / 2, 0.026, 0.033, c - a)
    b.box(
      pickup ? chrome : trim,
      0,
      pickup ? 0.53 : 0.431,
      s * (L - 0.04),
      width - 0.051,
      pickup ? 0.123 : 0.183,
      0.103,
    )
    if (!pickup) b.box(soren ? black : steel, 0, 0.453, s * (L + 0.018), width - 0.102, 0.026, 0.02)
  }
  const faceZ = -L + 0.014,
    rearZ = L - 0.015
  const lightY = pickup ? 0.871 : hood - 0.117
  const grille = pickup ? 0.97 : soren ? 0.806 : pride ? 0.56 : 0.71
  b.box(black, 0, lightY, faceZ, grille, pickup ? 0.294 : 0.19, 0.08)
  for (let i = -1; i <= 1; i++)
    b.box(
      pickup ? chrome : soren ? steel : color,
      0,
      lightY + i * (pickup ? 0.079 : 0.052),
      faceZ - 0.05,
      grille - 0.035,
      0.021,
      0.023,
    )
  b.box(chrome, 0, lightY, faceZ - 0.062, 0.105, 0.114, 0.025)
  if (soren || samand) {
    b.box(chrome, 0, lightY + 0.107, faceZ - 0.051, grille + 0.061, 0.024, 0.044)
    b.box(0x1b2b39, 0, lightY, faceZ - 0.082, 0.088, 0.083, 0.013)
    b.box(chrome, 0, lightY, faceZ - 0.092, 0.042, 0.042, 0.016, 0, 0, 0.785)
    for (const s of [-1, 1]) {
      b.box(
        steel,
        s * grille * 0.465,
        lightY - 0.007,
        faceZ - 0.062,
        0.026,
        0.206,
        0.022,
        0,
        0,
        -s * 0.241,
      )
      b.box(black, s * 0.521, 0.458, faceZ - 0.035, 0.292, 0.112, 0.053, 0, 0, s * 0.188)
      b.box(0x344653, s * 0.508, 0.442, faceZ - 0.068, 0.214, 0.015, 0.022, 0, 0, s * 0.188)
    }
  }
  b.box(black, 0, 0.372, faceZ - 0.029, width * 0.536, 0.093, 0.074)
  plate(b, -L - 0.02, 0.561, -1, dynamic)
  plate(b, L + 0.01, pickup ? 0.585 : pride ? 0.608 : 0.685, 1, dynamic)
  for (const s of [-1, 1]) {
    const x = (s * (w + grille / 2 - 0.117)) / 2,
      ww = w - grille / 2 - 0.134
    if (indicators) {
      const tilt = soren ? s * 0.169 : 0
      const X = pickup ? x : s * (w - 0.128),
        Y = pickup ? 0.751 : lightY + (soren ? 0.032 : 0)
      indicators.box(
        0xff9f14,
        X,
        Y,
        faceZ - 0.077,
        pickup ? ww - 0.061 : 0.079,
        pickup ? 0.07 : 0.15,
        0.022,
      )
      indicators.box(0xffeb93, X, Y, faceZ - 0.09, pickup ? ww - 0.078 : 0.046, 0.039, 0.009)
      const rx = s * (w - (pickup ? 0.129 : 0.189))
      const ry = pickup ? 0.953 : belt - 0.117 + (glx ? 0.035 : 0.016) + (soren ? 0.019 : 0)
      indicators.box(0xff870e, rx, ry, rearZ + 0.097, 0.183, 0.081, 0.017, 0, 0, tilt)
      indicators.box(0xffeb9c, rx, ry, rearZ + 0.11, 0.141, 0.029, 0.012, 0, 0, tilt)
      indicators.box(0xffba39, s * (w + 0.177), belt + 0.128, front + 0.2, 0.023, 0.04, 0.129)
    }
    if (pickup) {
      b.box(black, x, 0.872, faceZ, ww + 0.065, 0.33, 0.079)
      lights.box(white, x, 0.913, faceZ - 0.052, ww - 0.015, 0.171, 0.035)
      lights.box(amber, x, 0.751, faceZ - 0.05, ww - 0.071, 0.062, 0.032)
    } else {
      const angle = s * (hatch ? 0.29 : soren ? 0.231 : glx ? 0.006 : 0.055)
      b.box(black, x, lightY, faceZ, ww + 0.061, 0.199, 0.085, 0, 0, angle)
      lights.box(white, x, lightY + 0.002, faceZ - 0.052, ww, 0.147, 0.037, 0, 0, angle)
      lights.box(
        amber,
        s * (w - 0.128),
        lightY + (soren ? 0.032 : 0),
        faceZ - 0.049,
        0.061,
        0.135,
        0.041,
      )
      if (dynamic) {
        for (const offset of [-0.209, 0.208]) {
          const u = offset * ww
          b.part(
            'round',
            steel,
            x + u,
            lightY + 0.002 + u * angle,
            faceZ - 0.084,
            0.133,
            0.013,
            0.133,
            PI / 2,
          )
          lights.part(
            'round',
            0xe8f5ff,
            x + u,
            lightY + 0.002 + u * angle,
            faceZ - 0.093,
            0.088,
            0.015,
            0.088,
            PI / 2,
          )
        }
        for (let j = 0; j < 7; j++)
          lights.box(
            0xffedc4,
            x + (s * (j - 3) * ww) / 8,
            lightY - 0.061 + (((j - 3) * ww) / 8) * angle * s,
            faceZ - 0.087,
            0.025,
            0.014,
            0.011,
          )
        b.box(0x728089, x, lightY, faceZ - 0.076, 0.012, 0.138, 0.011, 0, 0, angle)
        for (const pos of [-0.209, 0.208]) {
          const u = pos * ww
          lights.part(
            'round',
            0xffffff,
            x + u,
            lightY + 0.002 + u * angle,
            faceZ - 0.077,
            0.109,
            0.016,
            0.11,
            PI / 2,
          )
        }
        b.box(black, s * (w - 0.249), 0.352, faceZ - 0.033, 0.238, 0.094, 0.064)
        lights.box(white, s * (w - 0.25), 0.352, faceZ - 0.074, 0.152, 0.036, 0.031)
      }
      if (soren || glx) lights.box(white, s * (w - 0.237), 0.356, faceZ - 0.052, 0.164, 0.052, 0.042)
    }
  }
  if (pickup) {
    // Wide open load bed with pressed ribs, cab guard, tailgate and vertical lamps.
    b.box(0x273b4d, 0, belt + 0.013, 1.173, width - 0.083, 0.044, 2.218)
    for (let i = -4; i <= 4; i++) b.box(steel, i * 0.153, belt + 0.044, 1.17, 0.041, 0.018, 2.19)
    b.box(glass, 0, 1.47, -0.008, width - 0.42, 0.396, 0.023)
    for (const s of [-1, 1]) {
      b.box(color, s * (w - 0.064), 1.277, 1.177, 0.115, 0.427, 2.349)
      b.box(color, s * (w - 0.063), 1.504, 1.198, 0.149, 0.055, 2.375)
      b.box(color, s * (w - 0.116), 1.452, 0.064, 0.071, 0.891, 0.081)
      for (let i = 0; i < 4; i++)
        b.box(color, s * (w - 0.003), 1.245, 0.203 + i * 0.661, 0.044, 0.447, 0.082)
      b.box(chrome, s * (w - 0.253), 1.392, rearZ + 0.034, 0.151, 0.035, 0.04)
      b.box(black, s * (w - 0.129), 0.843, rearZ, 0.217, 0.364, 0.088)
      lights.box(red, s * (w - 0.129), 0.803, rearZ + 0.051, 0.17, 0.196, 0.03)
      lights.box(amber, s * (w - 0.129), 0.953, rearZ + 0.051, 0.17, 0.079, 0.03)
    }
    for (let i = 0; i < 4; i++) b.box(color, 0, 1.352 + i * 0.18, 0.067, width - 0.193, 0.047, 0.061)
    b.box(color, 0, 1.271, L - 0.069, width - 0.143, 0.478, 0.128)
    for (let i = 0; i < 2; i++)
      b.box(color, 0, 1.201 + i * 0.166, L + 0.007, width - 0.547, 0.048, 0.045)
  } else {
    const y = belt - 0.117
    b.box(glx ? black : color, 0, y, rearZ - 0.029, width - 0.192, 0.218, 0.087)
    b.box(chrome, 0, y - 0.011, rearZ + 0.013, 0.105, 0.061, 0.029)
    b.box(black, 0, belt + 0.037, L - 0.13, width - 0.296, 0.025, 0.038)
    for (const s of [-1, 1]) {
      const x = s * (w - 0.299),
        tilt = soren ? s * 0.169 : 0
      b.box(black, x, y, rearZ, 0.479, 0.203, 0.062, 0, 0, tilt)
      lights.box(red, x, y - 0.007, rearZ + 0.038, 0.438, 0.167, 0.032, 0, 0, tilt)
      lights.box(
        pride ? amber : 0xffe6cd,
        x,
        y + (glx ? 0.036 : 0.016),
        rearZ + 0.064,
        0.41,
        glx ? 0.053 : 0.035,
        0.013,
        0,
        0,
        tilt,
      )
      if (soren) lights.box(red, s * (w - 0.026), y + 0.031, L - 0.172, 0.059, 0.129, 0.247)
      if (pride) lights.box(white, s * (w - 0.461), y - 0.053, rearZ + 0.059, 0.079, 0.058, 0.015)
    }
    b.box(steel, 0.432, y - 0.155, rearZ, 0.145, 0.036, 0.035)
    b.part('round', black, -0.493, 0.271, L - 0.017, 0.093, 0.158, 0.093, PI / 2)
    if (dynamic) {
      // Raised badging, lens ribs and trim follow each model's belt line.
      for (const s of [-1, 1]) {
        for (let j = 0; j < 5; j++) {
          const x = s * (w - 0.315 + 0.038 * j)
          lights.box(
            j % 2 ? 0xa3202a : 0xfe6961,
            x,
            y - 0.044 + (soren ? 0.169 * (0.038 * j - 0.016) : 0),
            rearZ + 0.071,
            0.013,
            0.058,
            0.009,
            0,
            0,
            soren ? s * 0.169 : 0,
          )
        }
        b.box(0x2d3440, s * (w - 0.547), y - 0.003, rearZ + 0.025, 0.011, 0.181, 0.019)
        b.box(0x31343b, s * (w - 0.267), 0.373, rearZ + 0.026, 0.243, 0.072, 0.062)
      }
      b.box(black, 0, y + 0.004, rearZ + 0.038, 0.094, 0.069, 0.015)
      b.box(chrome, 0, y + 0.006, rearZ + 0.05, 0.044, 0.039, 0.017, 0, 0, 0.785)
      for (let j = 0; j < 6; j++)
        b.box(
          chrome,
          -0.366 + j * 0.028,
          y - 0.153,
          rearZ + 0.039,
          0.017,
          0.024 + (j % 2) * 0.011,
          0.016,
        )
      b.box(steel, 0, y + 0.112, rearZ + 0.021, width - 0.409, 0.019, 0.031)
      for (const s of [-1, 1]) {
        const x = s * (w - 0.299)
        b.box(0x9a1f2e, x, y - 0.016, rearZ + 0.067, 0.012, 0.16, 0.012, 0, 0, soren ? s * 0.169 : 0)
        lights.box(0xba1924, s * (w - 0.234), 0.402, rearZ + 0.061, 0.17, 0.034, 0.021)
        b.box(black, s * (w - 0.162), 0.453, rearZ + 0.011, 0.042, 0.035, 0.044)
      }
      b.part('round', chrome, -0.493, 0.271, L + 0.066, 0.102, 0.016, 0.102, PI / 2)
      b.part('round', black, -0.493, 0.271, L + 0.08, 0.08, 0.008, 0.08, PI / 2)
      if (soren || hatch) {
        b.part('round', chrome, 0.493, 0.271, L + 0.066, 0.102, 0.049, 0.102, PI / 2)
        b.part('round', black, 0.493, 0.271, L + 0.092, 0.08, 0.008, 0.08, PI / 2)
        for (let i = -3; i <= 3; i++) b.box(black, i * 0.091, 0.27, L + 0.014, 0.018, 0.107, 0.079, 0.26)
      }
      if (soren || hatch) b.box(black, 0, 0.313, L + 0.003, 0.719, 0.068, 0.084)
    }
    if (soren) b.box(color, 0, belt + 0.065, L - 0.121, width - 0.167, 0.073, 0.194, 0.103)
  }

  if (dynamic) {
    // Contrasting rocker panels, inset rails, shoulder creases and amber side repeaters.
    for (const s of [-1, 1]) {
      const mid = (axleB + axleF) * 0.5
      b.box(black, s * (w + 0.006), 0.334, mid, 0.037, 0.065, axleB - axleF - wheel * 2.35)
      b.box(chrome, s * (w + 0.026), 0.349, mid, 0.012, 0.014, axleB - axleF - wheel * 2.48)
      b.box(lightTone, s * (w + 0.015), belt - 0.137, mid, 0.015, 0.022, axleB - axleF + 0.47)
      lights.box(amber, s * (w + 0.027), belt - 0.163, front + 0.035, 0.018, 0.039, 0.127)
      b.box(steel, s * (tw - 0.05), roof + 0.029, (a + c) * 0.5, 0.018, 0.022, c - a + 0.045)
      // Fine bevel and reflector around each bumper inset.
      b.box(black, s * (w - 0.24), 0.4, L + 0.033, 0.259, 0.07, 0.043)
      lights.box(0xff3f29, s * (w - 0.24), 0.402, L + 0.065, 0.172, 0.028, 0.012)
      lights.box(0xffdfb5, s * (w - 0.298), 0.426, -L - 0.038, 0.177, 0.021, 0.022)
    }
    if (!pickup) {
      // A subtle boot lip on the sedans and a floating roof spoiler on the hatch.
      const sy = hatch ? roof + 0.043 : belt + (soren ? 0.122 : 0.073)
      const sz = hatch ? c + 0.048 : L - 0.102
      b.box(hatch ? black : color, 0, sy, sz, width - 0.193, 0.047, hatch ? 0.221 : 0.137, 0.045)
      b.box(black, 0, sy - 0.022, sz + 0.066, width - 0.215, 0.027, 0.02)
      b.box(chrome, 0, sy + 0.006, sz + 0.069, width - 0.306, 0.009, 0.009)
      for (const s of [-1, 1]) b.box(black, s * (w - 0.302), sy - 0.036, sz - 0.01, 0.082, 0.061, 0.092)
      b.box(black, 0, belt - 0.333, L + 0.055, 0.674, 0.031, 0.023)
    }
  }
  if (!pickup) {
    for (const batch of [b, lights, indicators]) {
      if (!batch) continue
      for (let j = 0; j < batch.pos.length; j += 3) {
        const x = batch.pos[j],
          y = batch.pos[j + 1],
          z = batch.pos[j + 2]
        if (hatch || samand || soren) {
          const curved = Math.pow(Math.max(0, Math.abs(x) / w - 0.52) / 0.48, 2)
          const rear = Math.max(0, (z - back) / (L - back))
          batch.pos[j + 2] -= rear * rear * curved * (soren ? 0.154 : 0.101)
          // Shape the rear shoulder and hood together. Move trim and lenses with the paint.
          if (y > belt - 0.37 && y < roof) {
            const r = Math.max(0, 1 - Math.abs(y - belt + 0.079) / 0.29)
            batch.pos[j] += x * 0.014 * r
          }
        }
        if (z >= front) continue
        const u = Math.min(1, (front - z) / (front + L))
        const f = Math.max(0, Math.abs(x) / w - 0.36) / 0.64
        const curve = hatch ? 0.217 : soren ? 0.199 : samand ? 0.14 : pride ? 0.064 : 0.041
        batch.pos[j + 2] += u * u * f * f * curve
        if (y > belt - 0.124) {
          const drop = (belt - hood) * u * Math.min(1, Math.max(0, (y - belt + 0.124) / 0.115))
          batch.pos[j + 1] -= drop * (hatch ? 0.74 : 0.53)
        }
      }
    }
  }
  return { wheel, axleF, axleB, belt, roof, back, c, pickup, soren, glx, hatch }
}
