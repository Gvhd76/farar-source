// Shared curved-shell motorcycle kit for the Farar bike rebuild.
// Same Part builder and 7-material set as the cars (interior stays empty on a bike),
// spoked wheels with their own hubs, head lamp / tail lamp / brake / indicator layers,
// baked ground-shadow plane and the same roll(distance, lean) contract as the old bikes.
// Metres, x across, y up, front is -z, ground at y = 0. No badges, names or plate text.
import { Part, blob, C, materials, seq, lerp, clamp, sstep } from './shellkit.js'
import * as T from 'three'

const { PI, sin, cos, abs, min, max, sqrt, atan2, hypot } = Math

function tube(part, col, x, y0, z0, y1, z1, r0, r1 = r0, seg = 8) {
  const dy = y1 - y0,
    dz = z1 - z0,
    len = hypot(dy, dz) || 0.001
  const rx = atan2(dz, dy)
  const g = new T.CylinderGeometry(r1, r0, len, seg, 1)
  part.geo(new T.BufferGeometry().copy(g), col, (v) => {
    v.applyEuler(new T.Euler(rx, 0, 0))
    v.x += x
    v.y += (y0 + y1) / 2
    v.z += (z0 + z1) / 2
  })
  g.dispose()
}
function tube2(part, col, x0, y0, z0, x1, y1, z1, r, seg = 8) {
  const dx = x1 - x0,
    dy = y1 - y0,
    dz = z1 - z0,
    len = Math.hypot(dx, dy, dz) || 0.001
  const g = new T.CylinderGeometry(r, r, len, seg, 1)
  const q = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), new T.Vector3(dx / len, dy / len, dz / len))
  part.geo(g, col, (v) => {
    v.applyQuaternion(q)
    v.x += (x0 + x1) / 2
    v.y += (y0 + y1) / 2
    v.z += (z0 + z1) / 2
  })
}

// curved mudguard / fender over a wheel, centred at z = cz, axle at y = cy
function fender(part, col, cy, cz, r, a0, a1, w, n = 10) {
  const rows = []
  for (let i = 0; i <= n; i++) {
    const th = lerp(a0, a1, i / n)
    const row = []
    for (const u of [-1, -0.5, 0, 0.5, 1]) {
      row.push([u * w * 0.5, cy + r * cos(th) - 0.012 * u * u, cz + r * sin(th)])
    }
    rows.push(row)
  }
  part.grid(rows, col, true)
}

// ============================ wheel ============================
function bikeWheel(D, front) {
  const { tr, ch, r } = bikeWheelParts(D, front)
  const g = new T.Group()
  const tm = tr.finish(g, materials.trimMat),
    cm = ch.finish(g, materials.chromeMat)
  tm.receiveShadow = true
  cm.receiveShadow = true
  g.position.set(0, r, front ? D.zF : D.zR)
  g.userData.radius = r
  return g
}
function bikeWheelParts(D, front) {
  const r = front ? D.rF : D.rR,
    w = front ? D.wF : D.wR,
    rim = front ? D.rimF : D.rimR
  const n = D.spokes ?? 24
  const tr = new Part(),
    ch = new Part()
  // tyre (lathe around X)
  const hw = w / 2
  const prof = [
    [rim, -hw * 0.72],
    [rim + 0.012, -hw],
    [r - 0.028, -hw * 0.95],
    [r, -hw * 0.55],
    [r, hw * 0.55],
    [r - 0.028, hw * 0.95],
    [rim + 0.012, hw],
    [rim, hw * 0.72],
  ].map(([rr, a]) => new T.Vector2(rr, a))
  tr.geo(new T.LatheGeometry(prof, 18), C.rubber, (v) => {
    const x = v.y,
      y = -v.x
    v.x = x
    v.y = y
  })
  const cyl = (part, r0, r1, len, xc, col, segs = 18, open = true) =>
    part.geo(new T.CylinderGeometry(r0, r1, len, segs, 1, open), col, (v) => {
      const x = v.y
      v.y = -v.x
      v.x = x + xc
    })
  // rim, hub, brake drum
  cyl(ch, rim, rim, w * 0.62, 0, D.rimCol ?? C.chrome, 20, true)
  cyl(ch, rim + 0.004, rim + 0.004, 0.012, hw * 0.34, D.rimCol ?? C.chrome, 20, true)
  cyl(ch, rim + 0.004, rim + 0.004, 0.012, -hw * 0.34, D.rimCol ?? C.chrome, 20, true)
  cyl(tr, 0.062, 0.062, w * 0.5, 0, C.darkSteel, 12, false)
  cyl(ch, 0.032, 0.032, w * 0.62, 0, C.steel, 10, false)
  cyl(tr, r * 0.3, r * 0.3, 0.03, hw * 0.36, C.darkSteel, 14, false) // brake drum / disc
  // spokes crossing from hub flange to the rim, alternating sides
  const inner = 0.06,
    outer = rim - 0.008,
    len = outer - inner
  for (let i = 0; i < n; i++) {
    const a = (i / n) * PI * 2
    const side = i % 2 ? 1 : -1
    const mid = inner + len / 2
    const spoke = new T.CylinderGeometry(0.0028, 0.0028, len, 4, 1)
    ch.geo(spoke, C.chrome, (v) => {
      v.applyEuler(new T.Euler(a, side * 0.17, 0))
      v.x += side * (w * 0.16)
      v.y += cos(a) * mid
      v.z += sin(a) * mid
    })
  }
  // axle nut
  cyl(ch, 0.014, 0.014, w * 0.9, 0, C.steel, 8, false)
  return { tr, ch, r }
}

export function defineBike(o) {
  const D = { ...o }
  D.len = D.length
  D.zF = D.zF ?? -(D.len / 2 - D.rF)
  D.zR = D.zR ?? D.len / 2 - D.rR
  return D
}

// ============================ body ============================
export function makeBikeParts(D, color) {
  const paint = new Part(),
    trim = new Part(),
    chrome = new Part(),
    glass = new Part(),
    lens = new Part(),
    lit = new Part(),
    interior = new Part()
  const P = { paint, trim, chrome, glass, lens, lit, interior }
  const hy = D.headY,
    hz = D.headZ
  const kx = D.forkX ?? 0.105
  // ---- front fork, triple clamps, steering stem ----
  for (const s of [-1, 1]) {
    const fTop = { y: hy + 0.02, z: hz + 0.01 },
      fBot = { y: D.rF, z: D.zF }
    const col = s === 1 && D.forkRight ? C.alloy : C.chrome
    tube(chrome, col, s * kx, fTop.y, fTop.z, fBot.y, fBot.z, D.forkR ?? 0.021, D.forkR ?? 0.021, 10)
    // rubber dust seal + lower slider (darker)
    const m = 0.36
    tube(trim, D.forkSlider ?? C.darkSteel, s * kx, lerp(fTop.y, fBot.y, m), lerp(fTop.z, fBot.z, m), fBot.y, fBot.z, (D.forkR ?? 0.021) * 1.55, (D.forkR ?? 0.021) * 1.55, 10)
    // axle plate at the bottom
    trim.box(C.darkSteel, s * kx, D.rF, D.zF + 0.012, 0.03, 0.07, 0.05)
  }
  tube2(trim, C.darkSteel, 0, hy + 0.1, hz, 0, D.rF + 0.02, D.zF + 0.02, 0.03, 8) // steering stem
  trim.box(C.darkSteel, 0, hy + 0.075, hz, kx * 2 + 0.06, 0.035, 0.075, 0.32) // top clamp
  trim.box(C.darkSteel, 0, hy - 0.055, hz + 0.045, kx * 2 + 0.05, 0.035, 0.07, 0.32) // bottom clamp
  // ---- front mudguard ----
  const ff = D.fenderF ?? {}
  {
    const part = ff.col === 'body' ? paint : ff.col === 'black' ? trim : chrome
    const col = ff.col === 'body' ? color : ff.col === 'black' ? C.plastic : C.chrome
    const lift = ff.lift ?? 0.045
    fender(part, col, D.rF, D.zF, D.rF + lift, ff.a0 ?? -1.15, ff.a1 ?? 0.85, D.wF + 0.075)
  }
  // ---- handlebar, grips, levers, mirrors ----
  {
    const by = hy + (D.barY ?? 0.13),
      bz = hz + (D.barZ ?? 0.03),
      bw = D.barW ?? 0.68
    if (D.clipon) {
      for (const s of [-1, 1])
        tube2(chrome, C.darkSteel, s * 0.1, by - 0.02, bz, s * (bw / 2), by - 0.09, bz + 0.17, 0.015, 8)
    } else {
      // bar: two swept sides
      for (const s of [-1, 1])
        tube2(chrome, C.darkSteel, 0, by, bz, s * (bw / 2), by + (D.barRise ?? 0.03), bz + 0.11, 0.014, 8)
    }
    for (const s of [-1, 1]) {
      const gx = s * (bw / 2 + 0.01),
        gy = by + (D.clipon ? -0.09 : D.barRise ?? 0.03) - 0.005,
        gz = bz + (D.clipon ? 0.17 : 0.11)
      tube2(trim, C.rubber, gx - s * 0.06, gy, gz, gx + s * 0.025, gy, gz, 0.019, 8)
      // brake / clutch lever
      tube2(chrome, C.alloy, gx - s * 0.05, gy + 0.015, gz - 0.02, gx - s * 0.01, gy + 0.02, gz - 0.135, 0.006, 6)
      // switch housing
      trim.box(C.black, gx - s * 0.055, gy, gz, 0.04, 0.045, 0.05, 0, 0, s * 0.2)
      if (D.mirrors !== false) {
        tube2(chrome, C.darkSteel, gx - s * 0.05, gy + 0.02, gz, gx - s * 0.01, gy + 0.16, gz + 0.01, 0.007, 6)
        blob(trim, C.black, gx - s * 0.005, gy + 0.18, gz + 0.012, 0.055, 0.036, 0.014, 0.5, 8, 3)
        blob(glass, C.mirror, gx - s * 0.005, gy + 0.18, gz + 0.0, 0.046, 0.03, 0.006, 0.5, 8, 3)
      }
    }
  }
  // ---- head lamp and instruments ----
  const L = D.lamp ?? {}
  {
    const ly = L.y ?? hy - 0.1,
      lz = hz - 0.16
    if (L.style === 'square') {
      trim.box(C.black, 0, ly, lz + 0.02, 0.2, 0.16, 0.1)
      chrome.box(C.chrome, 0, ly, lz - 0.02, 0.17, 0.13, 0.025)
      lit.box(C.reflectorHi, 0, ly, lz - 0.036, 0.15, 0.11, 0.012)
      lit.box(C.lampWarm, 0, ly - 0.045, lz - 0.042, 0.13, 0.018, 0.006)
      lens.box(0xdfeaf0, 0, ly, lz - 0.052, 0.155, 0.115, 0.012)
      paint.box(color, 0, ly, lz + 0.03, 0.21, 0.17, 0.08)
    } else {
      const r = L.r ?? 0.1
      // bucket (chrome on classic bikes, body colour on sport bikes)
      const bowl = L.bowl === 'body' ? paint : chrome
      const bcol = L.bowl === 'body' ? color : C.chrome
      blob(bowl, bcol, 0, ly, lz + 0.07, r * 0.92, r * 0.92, 0.09, 0.75, 12, 6)
      // bezel, reflector, bulb, warm strip and clear lens
      chrome.disc(C.chrome, 0, ly, lz - 0.012, r + 0.012, 0, -1, 1, 18)
      lit.disc(C.reflectorHi, 0, ly, lz - 0.016, r * 0.9, 0, -1, 1, 18)
      lit.disc(C.reflector, 0, ly, lz - 0.02, r * 0.98, 0, -1, 1, 18)
      lit.disc(C.lampWarm, 0, ly, lz - 0.024, r * 0.42, 0, -1, 1, 12)
      lens.disc(0xdfeaf0, 0, ly, lz - 0.03, r, 0, -1, 1, 18)
    }
    // speedometer / tacho pods
    if (L.cowl === 'fairing') {
      // small sport fairing around the lamp with a tinted screen
      paint.box(color, 0, ly + 0.02, lz + 0.11, 0.3, 0.22, 0.14, -0.2)
      blob(glass, C.glassLight, 0, ly + 0.14, lz + 0.09, 0.15, 0.11, 0.012, 0.6, 10, 3, 1, new T.Euler(-0.55, 0, 0))
      for (const s of [-1, 1]) trim.box(C.black, s * 0.09, ly - 0.02, lz - 0.01, 0.07, 0.05, 0.03)
    } else {
      for (const [dx, rr] of D.dials ?? [
        [-0.06, 0.048],
        [0.06, 0.048],
      ]) {
        trim.box(C.black, dx, hy + 0.075, hz - 0.055, rr * 2 + 0.02, rr * 1.3, 0.06, 0.25)
        lit.box(0x1e2a30, dx, hy + 0.078, hz - 0.088, rr * 1.6, rr * 0.8, 0.008, 0.25)
        chrome.box(C.steel, dx, hy + 0.065, hz - 0.09, rr * 1.7, 0.008, 0.01, 0.25)
      }
    }
    // front indicators
    if (D.indicators !== false)
      for (const s of [-1, 1]) {
        const ix = s * (L.r ? L.r + 0.11 : 0.17),
          iy = ly - (D.indDrop ?? 0.02)
        chrome.box(C.chrome, ix, iy, lz + 0.02, 0.045, 0.02, 0.03)
        lit.box(C.amberOn, ix + s * 0.03, iy, lz + 0.02, 0.03, 0.036, 0.04)
        lens.box(0xd88a1e, ix + s * 0.035, iy, lz + 0.02, 0.03, 0.034, 0.036)
      }
  }
  // ---- frame tubes ----
  {
    const sy = D.seatY ?? 0.78
    // main spine from the head down to the seat knee area
    const tz = (D.tank?.z ?? -0.06) + 0.24
    tube2(trim, C.black, 0, hy - 0.05, hz + 0.02, 0, sy - 0.12, tz, 0.026, 8)
    tube2(trim, C.black, 0, sy - 0.12, tz, 0, sy - 0.04, D.seatZ1 ?? 0.42, 0.024, 8)
    // down tube and under-engine cradle
    for (const s of [-1, 1]) {
      tube2(trim, C.black, s * 0.03, hy - 0.09, hz + 0.04, s * 0.07, D.engineY - 0.06, D.engineZ - 0.18, 0.022, 8)
      tube2(trim, C.black, s * 0.07, D.engineY - 0.06, D.engineZ - 0.18, s * 0.08, D.engineY - 0.1, D.engineZ + 0.22, 0.02, 8)
      // rear subframe rail up to the seat
      tube2(trim, C.black, s * 0.08, sy - 0.1, D.engineZ + 0.2, s * 0.09, sy - 0.02, D.zR - 0.24, 0.018, 8)
    }
  }
  // ---- engine ----
  {
    const ey = D.engineY,
      ez = D.engineZ
    const single = D.cylinders !== 4
    // crankcase
    blob(trim, C.darkSteel, 0, ey - 0.02, ez, single ? 0.13 : 0.19, 0.115, 0.2, 0.5, 10, 5)
    trim.box(C.alloy ?? 0x8c949a, 0, ey - 0.02, ez + 0.02, single ? 0.26 : 0.36, 0.05, 0.28)
    if (single) {
      // finned cylinder tilted slightly forward and the head on top
      const cy0 = ey + 0.08,
        cy1 = ey + 0.24,
        cz0 = ez - 0.06,
        cz1 = ez - 0.12
      tube2(trim, C.alloy ?? 0x9aa1a6, 0, cy0, cz0, 0, cy1, cz1, 0.075, 10)
      for (let i = 0; i < 5; i++) {
        const f = i / 5,
          y = lerp(cy0, cy1, f) + 0.012,
          z = lerp(cz0, cz1, f)
        trim.box(C.steel, 0, y, z, 0.2, 0.011, 0.19, -0.45)
      }
      trim.box(C.darkSteel, 0, cy1 + 0.025, cz1 - 0.005, 0.2, 0.05, 0.2, -0.45)
      chrome.box(C.alloy, 0, cy1 + 0.01, cz1 - 0.1, 0.06, 0.05, 0.02)
    } else {
      // inline four: wide finned block and four chrome header pipes
      tube2(trim, C.alloy ?? 0x9aa1a6, 0, ey + 0.1, ez - 0.05, 0, ey + 0.24, ez - 0.11, 0.1, 12)
      for (let i = 0; i < 6; i++)
        trim.box(C.steel, 0, ey + 0.09 + i * 0.028, ez - 0.05 - i * 0.011, 0.37 - (i > 3 ? 0.04 : 0), 0.012, 0.21, -0.45)
      trim.box(C.darkSteel, 0, ey + 0.28, ez - 0.14, 0.33, 0.055, 0.2, -0.45)
      for (let i = 0; i < 4; i++) {
        const x = lerp(-0.13, 0.13, i / 3)
        tube2(chrome, C.chrome, x, ey + 0.25, ez - 0.22, x * 0.85, ey - 0.08, ez - 0.3, 0.019, 8)
      }
    }
    // gearbox / clutch cover on the right side
    chrome.disc(C.alloy, 0.145, ey - 0.03, ez - 0.06, 0.085, 1, 0, 1, 14)
    chrome.disc(C.alloy, 0.145, ey - 0.03, ez + 0.11, 0.065, 1, 0, 1, 14)
    // foot pegs and gear lever
    for (const s of [-1, 1]) {
      tube2(chrome, C.darkSteel, s * 0.14, ey - 0.1, ez + 0.02, s * 0.23, ey - 0.1, ez + 0.02, 0.013, 6)
      trim.box(C.rubber, s * 0.21, ey - 0.1, ez + 0.02, 0.065, 0.026, 0.03)
    }
    tube2(chrome, C.steel, 0.16, ey - 0.1, ez + 0.04, 0.2, ey - 0.14, ez - 0.11, 0.008, 6)
    trim.box(C.rubber, 0.2, ey - 0.14, ez - 0.12, 0.02, 0.02, 0.07)
  }
  // ---- exhaust ----
  {
    const ex = D.exhaust ?? {}
    const side = ex.side ?? 1
    if (singleExhaust(D)) {
      // header from the cylinder head down and back, then the muffler
      tube2(chrome, C.chrome, side * 0.045, D.engineY + 0.24, D.engineZ - 0.13, side * 0.1, D.engineY - 0.02, D.engineZ - 0.24, 0.019, 8)
      tube2(chrome, C.chrome, side * 0.1, D.engineY - 0.02, D.engineZ - 0.24, side * 0.115, D.engineY - 0.1, D.engineZ - 0.12, 0.019, 8)
      if (ex.style === 'high') {
        tube2(chrome, C.chrome, side * 0.115, D.engineY - 0.1, D.engineZ - 0.12, side * 0.135, (D.seatY ?? 0.78) + 0.06, D.zR - 0.48, 0.019, 8)
        const m = { y: (D.seatY ?? 0.78) + 0.1, z: D.zR - 0.32 }
        tube2(chrome, C.chrome, side * 0.15, m.y, m.z - 0.24, side * 0.165, m.y + 0.03, m.z + 0.26, 0.035, 12)
        trim.box(C.plastic, side * 0.165, m.y + 0.035, m.z + 0.14, 0.075, 0.075, 0.11, 0.06)
        chrome.disc(C.darkSteel, side * 0.165, m.y + 0.03, m.z + 0.275, 0.022, 0, 1, 1, 8)
      } else {
        tube2(chrome, C.chrome, side * 0.115, D.engineY - 0.1, D.engineZ - 0.12, side * 0.155, D.engineY - 0.12, D.zR - 0.62, 0.019, 8)
        tube2(chrome, C.chrome, side * 0.165, D.engineY - 0.1, D.zR - 0.62, side * 0.185, D.engineY - 0.06, D.zR - 0.14, 0.042, 12)
        trim.box(C.plastic, side * 0.185, D.engineY - 0.07, D.zR - 0.16, 0.082, 0.082, 0.07, -0.08)
        chrome.disc(C.darkSteel, side * 0.185, D.engineY - 0.045, D.zR - 0.105, 0.026, 0, 1, 1, 8)
      }
    } else {
      // four-into-one collector under the engine
      tube2(chrome, C.chrome, 0.11, D.engineY - 0.08, D.engineZ - 0.2, 0.17, D.engineY - 0.12, D.zR - 0.5, 0.028, 10)
      tube2(chrome, C.chrome, 0.17, D.engineY - 0.08, D.zR - 0.5, 0.2, D.engineY - 0.02, D.zR - 0.14, 0.048, 12)
      trim.box(C.plastic, 0.2, D.engineY - 0.03, D.zR - 0.16, 0.094, 0.094, 0.075, -0.1)
      chrome.disc(C.darkSteel, 0.2, 0.0 + D.engineY - 0.005, D.zR - 0.1, 0.03, 0, 1, 1, 10)
    }
  }
  // ---- swingarm, chain guard, rear shocks ----
  {
    const sy = (D.seatY ?? 0.78) - 0.1
    for (const s of [-1, 1])
      tube2(trim, C.darkSteel, s * 0.11, D.engineY - 0.08, D.engineZ + 0.18, s * (D.chainSide === -1 && s === 1 ? 0.1 : 0.12), D.rR, D.zR, 0.026, 8)
    trim.box(C.plastic, D.chainSide === -1 ? -0.12 : 0.12, (D.engineY + D.rR) / 2 + 0.02, (D.engineZ + D.zR) / 2 + 0.06, 0.03, 0.09, abs(D.zR - D.engineZ) * 0.62, 0.06)
    // chain runs
    trim.box(C.darkSteel, 0.12, D.rR + 0.12, D.zR - 0.18, 0.012, 0.022, 0.3, 0.2)
    for (const s of [-1, 1]) {
      const tx = s * 0.135
      tube2(chrome, C.chrome, tx, sy + 0.02, D.zR - 0.34, tx, D.rR + 0.04, D.zR - 0.03, 0.016, 8)
      // coil spring
      for (let i = 0; i < 5; i++) {
        const f = (i + 0.5) / 5
        const y = lerp(sy + 0.02, D.rR + 0.04, f),
          z = lerp(D.zR - 0.34, D.zR - 0.03, f)
        chrome.disc(s === 1 ? C.chrome : C.steel, tx, y, z, 0.034, 0, 1, 1, 10)
      }
    }
  }
  // ---- tank, side covers, seat, tail ----
  {
    const tk = D.tank ?? { y: 0.82, z: -0.08, rx: 0.15, ry: 0.115, rz: 0.27 }
    blob(paint, color, 0, tk.y, tk.z, tk.rx, tk.ry, tk.rz, tk.e ?? 0.55, 14, 7)
    // knee indents (darker shade on the sides)
    for (const s of [-1, 1]) blob(paint, color, s * tk.rx * 0.82, tk.y - 0.02, tk.z + 0.03, tk.rx * 0.34, tk.ry * 0.62, tk.rz * 0.42, 0.6, 10, 5, 0.88)
    // tank cap and trim strip
    chrome.disc(C.chrome, 0, tk.y + tk.ry * 0.92, tk.z - 0.04, 0.035, 0, 0.3, -1, 12)
    if (D.tankStripe !== false) {
      for (const s of [-1, 1]) blob(paint, D.tankStripeColor ?? C.plasticHi, s * tk.rx * 0.5, tk.y + tk.ry * 0.6, tk.z, tk.rx * 0.36, tk.ry * 0.22, tk.rz * 0.9, 0.6, 8, 4, 0.9)
    }
    // side covers under the seat
    for (const s of [-1, 1]) {
      blob(paint, color, s * 0.115, (D.seatY ?? 0.78) - 0.16, (D.seatZ0 ?? 0) + 0.36, 0.028, 0.1, 0.17, 0.6, 10, 5)
      trim.box(C.black, s * 0.1, (D.seatY ?? 0.78) - 0.23, (D.seatZ0 ?? 0) + 0.3, 0.09, 0.1, 0.2)
    }
    // seat
    const sy = D.seatY ?? 0.78
    if (D.seatStyle === 'cowl') {
      blob(trim, C.leather, 0, sy - 0.01, D.seatZ0 + 0.2, 0.125, 0.05, 0.24, 0.55, 12, 5)
      blob(paint, color, 0, sy + 0.04, D.seatZ1 - 0.1, 0.115, 0.075, 0.2, 0.6, 12, 5)
    } else if (D.seatStyle === 'stepped') {
      blob(trim, C.leather, 0, sy, D.seatZ0 + 0.1, 0.14, 0.055, 0.26, 0.55, 12, 5)
      blob(trim, C.leather, 0, sy + 0.07, D.seatZ0 + 0.42, 0.13, 0.06, 0.16, 0.55, 12, 5)
    } else {
      blob(trim, C.leather, 0, sy, (D.seatZ0 + D.seatZ1) / 2, D.seatW ?? 0.125, 0.048, (D.seatZ1 - D.seatZ0) / 2, 0.5, 14, 5)
    }
    // rear mudguard and tail lamp
    const rr = D.rR,
      rise = D.fenderR?.lift ?? 0.055
    const rf = D.fenderR ?? {}
    const rpart = rf.col === 'body' ? paint : rf.col === 'black' ? trim : chrome
    const rcol = rf.col === 'body' ? color : rf.col === 'black' ? C.plastic : C.chrome
    fender(rpart, rcol, rr, D.zR, rr + rise, rf.a0 ?? -0.95, rf.a1 ?? 1.35, D.wR + 0.075, 10)
    // tail lamp on the mudguard end
    const ty = rr + rise + 0.02,
      tz = D.zR + (rr + rise) * 0.96
    trim.box(C.black, 0, ty, tz + 0.01, 0.13, 0.055, 0.07)
    lit.box(C.tailOn, 0, ty, tz + 0.048, 0.1, 0.034, 0.02)
    lens.box(0xb03a2c, 0, ty, tz + 0.058, 0.105, 0.038, 0.012)
    // blank plate holder
    trim.box(C.plate, 0, ty - 0.13, tz + 0.04, 0.19, 0.1, 0.016, 0.2)
    // rear indicators
    if (D.indicators !== false)
      for (const s of [-1, 1]) {
        const ix = s * 0.16
        trim.box(C.black, ix - s * 0.03, ty - 0.02, tz - 0.06, 0.06, 0.022, 0.022)
        lit.box(C.amberOn, ix + s * 0.035, ty - 0.02, tz - 0.06, 0.036, 0.04, 0.045)
        lens.box(0xd88a1e, ix + s * 0.04, ty - 0.02, tz - 0.06, 0.034, 0.038, 0.042)
      }
    // luggage rack on commuter bikes
    if (D.rack) {
      for (const s of [-1, 1]) tube2(chrome, C.chrome, s * 0.115, sy - 0.03, D.seatZ1 - 0.12, s * 0.115, sy + 0.02, D.seatZ1 + 0.2, 0.011, 6)
      for (let i = 0; i < 4; i++)
        chrome.box(C.chrome, 0, sy + 0.02, D.seatZ1 - 0.08 + i * 0.075, 0.25, 0.014, 0.016)
    }
  }
  // ---- finish the material meshes in buildBike ----
  return P
}

export function buildBike(D, color, target) {
  const root = target ?? new T.Group()
  const P = makeBikeParts(D, color)
  const { paint, trim, chrome, glass, lens, lit, interior } = P
  const meshes = {}
  const add = (part, mat, shadow = true) => {
    if (!part.p.length) return null
    const m = new T.Mesh(part.geometry(), mat)
    m.castShadow = shadow
    m.receiveShadow = mat === materials.trimMat || mat === materials.paintMat || mat === materials.interiorMat
    root.add(m)
    return m
  }
  meshes.paint = add(paint, materials.paintMat)
  meshes.trim = add(trim, materials.trimMat)
  meshes.chrome = add(chrome, materials.chromeMat)
  meshes.glass = add(glass, materials.glassMat, false)
  meshes.lens = add(lens, materials.lensMat, false)
  meshes.lit = add(lit, materials.litMat, false)
  meshes.interior = add(interior, materials.interiorMat, false)
  const wheels = [bikeWheel(D, true), bikeWheel(D, false)]
  for (const w of wheels) root.add(w)
  // baked ground-shadow plane (same look as the car shadow)
  if (typeof document !== 'undefined') {
    const shadow = makeShadow()
    shadow.scale.set(D.shadowW ?? 1.42, D.shadowL ?? 2.77, 1)
    root.add(shadow)
  }
  root.userData.size = { w: D.width, len: D.len }
  root.userData.roll = (distance, lean = 0) => {
    root.rotation.z = lean
    for (const w of wheels) w.rotation.x = (w.rotation.x - distance / w.userData.radius) % (PI * 2)
  }
  return root
}

function singleExhaust(D) {
  return D.cylinders !== 4
}

let blobMat
function makeShadow() {
  if (!blobMat) {
    const c = document.createElement('canvas')
    c.width = c.height = 64
    const ctx = c.getContext('2d'),
      g = ctx.createRadialGradient(32, 32, 1, 32, 32, 32)
    g.addColorStop(0, '#090927a6')
    g.addColorStop(0.55, '#080d2685')
    g.addColorStop(1, '#0c112200')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, 64, 64)
    blobMat = new T.MeshBasicMaterial({ map: new T.CanvasTexture(c), transparent: true, depthWrite: false })
  }
  const m = new T.Mesh(new T.PlaneGeometry(), blobMat)
  m.userData.shared = true
  m.rotation.x = -PI / 2
  m.position.y = 0.038
  return m
}

// geometry for offline checks / renders (no DOM); wheels are baked into trim/chrome
function appendPart(dst, src, dx, dy, dz) {
  const base = dst.p.length / 3
  for (let i = 0; i < src.p.length; i += 3) {
    dst.p.push(src.p[i] + dx, src.p[i + 1] + dy, src.p[i + 2] + dz)
    dst.c.push(src.c[i], src.c[i + 1], src.c[i + 2])
  }
  for (const i of src.i) dst.i.push(i + base)
}
export function bikeGeometry(D, color) {
  const P = makeBikeParts(D, color)
  for (const front of [true, false]) {
    const { tr, ch } = bikeWheelParts(D, front)
    const z = front ? D.zF : D.zR,
      y = front ? D.rF : D.rR
    appendPart(P.trim, tr, 0, y, z)
    appendPart(P.chrome, ch, 0, y, z)
  }
  return { parts: P, stop: null, reverse: null, blink: null }
}
export { clamp, sstep, seq, lerp, min, max, abs }
