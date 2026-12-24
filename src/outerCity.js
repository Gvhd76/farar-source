// The outer blocks keep an open north/south alley and two entrances.
// Walls, stalls and freight all share their footprints with city collisions.
export function outerCity(b, cx, cz, tree, rect, sign, scene) {
  if (Math.abs(cx) !== 200 && Math.abs(cz) !== 200) return false
  const area = cz === 200 ? 'cargo' : cz === -200 ? 'garden' : cx === 200 ? 'market' : 'west'
  const idx = ((cx + 200) / 80 + (2 * (cz + 200)) / 80) % 4
  const trim = [0x14767d, 0xbd603d, 0x34659b, 0x906148][idx]
  const stone = 0xefe1c5,
    iron = 0x334553,
    glass = 0x416174
  const box = (c, x, y, z, w, h, d) => b.box(c, cx + x, y, cz + z, w, h, d)
  const solid = (c, x, z, w, h, d) => {
    box(c, x, h / 2, z, w, h, d)
    rect(cx + x, cz + z, w, d, h)
  }
  const title = (txt, x, y, z, w, col) => sign(scene, txt, cx + x, y, cz + z, w, w * 0.214, 0, col)
  box(area === 'garden' ? 0x84a06b : area === 'cargo' ? 0x908d88 : 0xbaa890, 0, -0.055, 0, 65, 0.144, 65)
  box(0xbab5a5, 0, 0.012, 0, 9, 0.036, 65)
  box(0xbab5a5, 0, 0.012, 0, 65, 0.036, 9)
  // Pavement joins, ground paint, drains and market lights.
  for (let i = -9; i <= 9; i++) {
    box(0x958875, 0, 0.032, i * 3.35, 8.94, 0.008, 0.036)
    box(0x958875, i * 3.35, 0.032, 0, 0.036, 0.008, 8.94)
    if (i % 2 === 0)
      for (let q of [-1, 1])
        box(area === 'cargo' ? 0xe9b745 : stone, q * 3.9, 0.042, i * 3.35, 0.13, 0.01, 2.7)
  }
  for (const s of [-1, 1]) {
    for (let i = -7; i <= 7; i++) {
      box(0x8e8379, 4.55 * s, 0.028, i * 4.22, 0.15, 0.022, 4.17)
      if (Math.abs(i) > 1) box(0x9b9180, 0, 0.022, i * 4.22, 57, 0.007, 0.043)
    }
    for (const z of [-6.4, 6.4]) {
      const x = s * 6.4
      solid(iron, x, z, 0.15, 5.4, 0.15)
      box(iron, x - s * 0.66, 5.37, z, 1.52, 0.14, 0.15)
      box(0xffde90, x - s * 1.14, 5.26, z, 0.79, 0.146, 0.34)
      if (area === 'market' || area === 'west') {
        box(iron, 0, 5.1, z, 12.84, 0.045, 0.045)
        for (let i = 0; i < 5; i++) {
          const color = [0xe9a52d, 0xc84841, 0x21736f, 0x35659b][(idx + i) % 4]
          box(color, (i + 0.5) * 1.14 * s, 4.8, z, 0.64, 0.59, 0.071)
          box(stone, (i + 0.5) * 1.14 * s, 4.57, z, 0.6, 0.05, 0.083)
        }
      }
    }

    for (let i = -11; i <= 11; i++) {
      if (Math.abs(i) < 2) continue
      const color = i % 2 ? stone : 0x13796c
      box(color, 32.45 * s, 0.11, i * 2.82, 0.33, 0.23, 2.81)
      box(color, i * 2.82, 0.11, 32.45 * s, 2.81, 0.23, 0.33)
    }
    for (const z of [-25, -9, 9, 25]) tree(cx + s * 30, cz + z, 4.7 + idx * 0.38)
    for (const z of [-1, 1]) {
      const x = 17 * s,
        v = 17 * z
      if (area === 'garden') {
        box(0x567947, x, 0.095, v, 19, 0.17, 18)
        for (const q of [-1, 1]) {
          tree(cx + x + q * 7, cz + v + 6, 5.5 + q * 0.5)
          tree(cx + x + q * 7, cz + v - 6, 5.8)
        }
        if (s === z) {
          solid(0xdbbf8d, x, v, 9, 0.55, 7)
          box(0x3eafbb, x, 0.56, v, 8.52, 0.05, 6.52)
          b.part('round', stone, cx + x, 0.88, cz + v, 1.58, 0.81, 1.58)
          b.part('taper', 0x67c9de, cx + x, 1.81, cz + v, 0.7, 1.43, 0.7)
        } else {
          for (const d of [-1, 1])
            for (const q of [-1, 1]) solid(iron, x + d * 4, v + q * 3, 0.3, 3.8, 0.3)
          box(trim, x, 3.9, v, 10, 0.4, 8)
          box(stone, x, 4.14, v, 8, 0.17, 6)
          for (let j = 0; j < 4; j++) box(0xb6623c, x - 1.6 + j, 1.04, v, 0.92, 0.14, 5.4)
          rect(cx + x, cz + v, 4, 5.4, 1.1)
        }
      } else if (area === 'cargo' && z === 1) {
        for (const q of [-1, 1]) {
          const tint = q > 0 ? trim : 0x925141,
            xx = x + q * 4.4,
            h = q > 0 ? 5.8 : 2.9
          solid(tint, xx, v, 4.8, h, 16)
          for (let i = -7; i <= 7; i++) box(tint, xx, h / 2, v + i * 0.99, 4.94, h - 0.1, 0.21)
          for (const y of [0.13, h - 0.14]) box(iron, xx, y, v, 5, 0.24, 16.2)
          for (const side of [-1, 1])
            box(stone, xx + side * 0.8, h * 0.5, v + 8.08, 0.07, h - 0.26, 0.115)
        }
      } else if (area === 'market' && z === 1) {
        for (let i = -1; i <= 1; i++) {
          const xx = x + i * 6.32
          solid(0x8c503b, xx, v, 5.2, 0.96, 4.32)
          for (let k = -2; k <= 2; k++) {
            box(k % 2 === 0 ? 0xeedebc : trim, xx + k * 1.1, 3.33, v, 1.1, 0.28, 5.64)
            for (const q of [-1, 1])
              b.part(
                'ico',
                k % 2 ? 0xc75333 : 0xffc15a,
                cx + xx + k,
                1.12,
                cz + v + q * 1.38,
                1.06,
                0.53,
                1.48,
              )
          }
          for (const q of [-1, 1]) box(iron, xx + q * 2.43, 1.72, v, 0.14, 3.42, 0.14)
        }
      } else {
        const depot = area === 'cargo',
          h = depot ? 7.4 : 10 + ((idx + s * 2 + z + 4) % 4) * 3
        solid(depot ? 0x9e8d79 : [0xb88a77, 0xe3c39c, 0xbaa38a, 0xd1bb93][idx], x, v, 20, h, 18)
        box(stone, x, h + 0.13, v, 20.44, 0.32, 18.42)
        box(trim, x, 4.5, v, 20.14, 0.47, 18.14)
        box(iron, x + s * 4, h + 1.05, v, 3, 2, 4.8)
        if (!depot) b.part('round', 0x80a1b3, cx + x - s * 5, h + 1.04, cz + v, 2.46, 2.08, 2.46)
        for (const q of [-1, 1]) {
          for (let y = 6; y < h; y += 2.95) {
            for (let k = -2; k <= 2; k++) {
              const shade = (k + q + idx) % 4 === 0 ? 0xe8c089 : glass
              box(shade, x + k * 3.65, y, v + q * 9, 2.44, 1.68, 0.125)
              box(shade, x + q * 10, y, v + k * 3.44, 0.132, 1.65, 2.32)
            }
            box(stone, x, y - 0.94, v + q * 9, 19.5, 0.15, 0.65)
          }
          box(iron, x, 1.74, v + q * 9, 16.4, 3.41, 0.2)
          for (const k of [-1, 0, 1]) {
            box(depot ? 0x626e74 : glass, x + k * 5.36, 1.73, v + q * 9.15, 5.13, 3.18, 0.15)
            for (let j = 0; j < 4; j++)
              box(depot ? iron : 0x82a1a1, x + 5.36 * k, 1 + j * 0.73, v + q * 9.24, 5.06, 0.055, 0.05)
          }
          box(trim, x, 3.6, v + q * 9.5, 17, 0.19, 1.36)
          box(iron, x + q * 10, 1.73, v, 0.2, 3.46, 10)
          for (const k of [-1, 1]) box(glass, x + q * 10.14, 1.62, v + k * 2.42, 0.16, 2.94, 4.42)
        }
        for (const q of [-1, 1]) {
          for (let k = -2; k <= 2; k++) {
            const t = k % 2 ? stone : trim
            box(t, x + q * 10.65, 3.54, v + k * 2.13, 1.52, 0.24, 2.12)
            box(0x659199, x + q * 10.27, 2.57, v + k * 2.11, 0.12, 0.65, 1.88)
            box(iron, x + q * 10.23, 1.58, v + k * 2.11, 0.12, 3, 0.07)
          }
          if (!depot) {
            for (let f = 0; f < 3; f++) {
              box(0x789244, x + q * 6 + f * 0.42, 4.05, v + 9.62, 0.65, 0.52, 0.62)
              box(0xa34d38, x + q * 6 + f * 0.42, 3.8, v + 9.62, 0.65, 0.29, 0.68)
            }
          }
        }
        const names = depot
          ? ['باربری موج', 'گمرک جنوب']
          : area === 'market'
            ? ['تیمچهٔ شرق', 'بازار شب']
            : ['باشگاه غرب', 'گاراژ البرز']
        title(
          names[s > 0 ? 1 : 0],
          x,
          4.48,
          v + 9.32,
          7.36,
          depot ? '#9c462e' : area === 'market' ? '#066962' : '#284576',
        )
      }
    }
  }
  return true
}
