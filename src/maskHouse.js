// Local front points along +Z, corresponding to the east pavement at x = -13.
export function maskHouse(b, group, sign, rect, lit) {
  const ivory = 0xffe6bd,
    red = 0xb83349,
    indigo = 0x342540,
    sea = 0x10727c,
    gold = 0xf6b456
  const box = (...args) => b.box(...args)
  box(0xc87856, 0, 3.54, -6, 17.92, 7.08, 11.98)
  for (const x of [-7, -4, 4, 7]) {
    box(ivory, x, 3.42, 0.09, 0.31, 6.83, 0.24)
    box(sea, x, 3.26, 0.17, 0.42, 0.46, 0.31)
  }
  for (const s of [-1, 1]) {
    const x = 5.52 * s
    for (const y of [1.71, 5.21]) {
      box(indigo, x, y, 0.048, 2.38, 2.6, 0.18)
      box(0x23546a, x, y, 0.153, 2.11, 2.32, 0.08)
      for (let i = -1; i <= 1; i++)
        for (let j = 0; j < 2; j++) {
          const shade = [0xf79541, 0xaeeee3, 0xe64660, 0xfcd261][(i + j + 2) % 4]
          box(shade, x + i * 0.643, y + 0.72 - j * 0.69, 0.21, 0.56, 0.58, 0.05)
          box(sea, x + i * 0.643, y - 0.652, 0.213, 0.55, 0.585, 0.04)
        }
      for (const dir of [-1, 1]) box(sea, x + dir * 1.315, y, 0.195, 0.32, 2.58, 0.15)
      box(ivory, x, y - 1.34, 0.21, 2.93, 0.155, 0.48)
    }
    box(0x56263a, 2.42 * s, 1.51, 0.028, 1.62, 3.1, 0.14)
    for (let i = 0; i < 2; i++) box(0x17606b, 2.42 * s, 0.831 + 1.29 * i, 0.136, 0.988, 1.1, 0.16)
    box(gold, 2.42 * s, 1.445, 0.267, 0.152, 0.176, 0.085)
  }
  for (let i = 0; i < 3; i++)
    box([indigo, sea, ivory][i], 0, 6.87 + i * 0.18, 0.12, 18, 0.189, 0.39 + i * 0.24)
  box(indigo, 0, 7.36, -5.51, 18, 0.28, 12.67)
  for (let i = -19; i <= 19; i++) {
    box(0x87314b, i * 0.455, 7.661, -5.44, 0.434, 0.34, 12.58)
    box(i % 2 ? red : ivory, i * 0.42, 3.74, 0.65, 0.424, 0.19, 1.9, 0.26)
    box(i % 2 ? red : ivory, i * 0.42, 3.369, 1.56, 0.425, 0.323, 0.124)
  }
  box(indigo, 0, 5.033, 0.061, 6.97, 1.52, 0.263)
  sign(group, 'خانه و کارگاه نقاب', 0, 5.033, 0.215, 6.84, 1.402, 0, '#70263e')
  const mask = (x, y, z, sz, colour) => {
    const part = (c, dx, dy, dz, w, h, d) =>
      b.ball(c, x + dx * sz, y + dy * sz, z + dz * sz, w * sz, h * sz, d * sz)
    part(ivory, 0, 0, 0, 1.08, 1.25, 0.592)
    for (const s of [-1, 1]) {
      part(colour, s * 0.481, 0.29, 0, 0.41, 0.725, 0.593)
      part(indigo, s * 0.224, 0.145, 0.264, 0.17, 0.246, 0.12)
      box(
        red,
        x + s * 0.118 * sz,
        y - 0.25 * sz,
        z + 0.277 * sz,
        0.287 * sz,
        0.085 * sz,
        0.093 * sz,
        0,
        0,
        s * 0.394,
      )
    }
    part(0xf83252, 0, -0.041, 0.297, 0.286, 0.28, 0.291)
  }
  mask(0, 6.57, 0.533, 1.644, sea)
  box(0x301f38, 0, 1.613, 0.052, 2.97, 3.246, 0.221)
  for (let row = 0; row < 2; row++) {
    box(0x996145, 0, 1.266 + row * 0.858, 0.233, 2.979, 0.081, 0.423)
    for (let i = -1; i <= 1; i++)
      mask(i * 0.88, 1.67 + row * 0.856, 0.256, 0.512, [gold, sea, red][(i + row + 1) % 3])
  }
  box(0x8c4d39, 0, 0.48, 0.56, 2.51, 0.862, 0.986)
  box(0xe9a960, 0, 0.959, 0.62, 2.69, 0.105, 1.083)
  for (let j = 0; j < 3; j++)
    b.part('round', [red, sea, ivory][j], 0.43 + j * 0.22, 1.125, 0.82, 0.162, 0.26, 0.162)
  mask(-0.64, 1.283, 0.737, 0.393, red)
  rect(-12.396, -40, 1.19, 2.71, 1.08)
  for (let i = -8; i <= 8; i++) {
    const y = 3.118 + 0.127 * Math.sin(i * 1.22)
    box(indigo, i * 0.881, y + 0.11, 1.364, 0.039, 0.517, 0.039)
    b.ball(i % 2 ? gold : 0xff7086, i * 0.881, y, 1.366, 0.169, 0.207, 0.169)
    if (i % 4 === 0) lit(i * 0.881, y, 1.366)
  }
}
