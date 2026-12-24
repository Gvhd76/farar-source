// Merchandise is batched with the building, hidden with its street at a distance.
export function display(b, group, x, width, shop, sign) {
  const kind = shop.kind,
    ink = 0x202c3b,
    cream = 0xffecc5,
    brass = 0xc9833e
  const title = {
    jobs: 'ارسال فوری',
    clothes: 'پوشاک ایرانی',
    cars: 'خرید و فروش',
    arcade: 'بازی و سرگرمی',
    race: 'باشگاه سرعت',
    market: 'قهوه • کیک',
    fruit: 'میوهٔ تازه',
    garage: 'سرویس و تعمیر',
    health: 'شبانه‌روزی',
  }
  const wood = 0x865638
  for (const s of [-1, 1]) {
    const u = x + s * (width * 0.25 + 0.8)
    b.box(ink, u, 1.51, 0.305, 5.86, 2.14, 0.11)
    b.box(kind === 'market' ? 0x714832 : 0x234453, u, 1.54, 0.369, 5.61, 1.92, 0.05)
    b.box(cream, u, 2.51, 0.477, 5.67, 0.074, 0.25)
    b.box(wood, u, 0.512, 0.565, 6.01, 0.22, 0.84)
    b.box(brass, u, 0.651, 0.58, 6.07, 0.099, 0.89)
    if (kind === 'clothes') {
      b.box(brass, u, 2.28, 0.6, 5.37, 0.078, 0.078)
      for (let j = -2; j <= 2; j++) {
        const h = u + 1.04 * j,
          c = [0xead6ab, 0xe3754a, 0x4ea491, 0x923548, 0xb4c4e3][j + 2]
        b.box(cream, h, 2.14, 0.56, 0.05, 0.31, 0.05)
        b.box(c, h, 1.54, 0.587, 0.58, 1.1, 0.19)
        for (const q of [-1, 1]) b.box(c, h + 0.354 * q, 1.84, 0.59, 0.22, 0.46, 0.188, 0, 0, q * 0.41)
        b.box(cream, h, 2.03, 0.69, 0.19, 0.09, 0.04)
      }
    } else if (['cars', 'garage', 'race'].includes(kind)) {
      for (let i = -1; i <= 1; i++) {
        const h = u + i * 1.72
        b.part('round', 0x181b27, h, 1.49, 0.561, 1.43, 0.37, 1.43, Math.PI / 2)
        b.part('round', 0x778698, h, 1.49, 0.773, 0.99, 0.08, 0.99, Math.PI / 2)
        for (let j = 0; j < 4; j++)
          b.box(i === 0 ? 0xffba39 : 0xe6e1d6, h, 1.49, 0.824, 0.104, 0.99, 0.052, 0, 0, j * 0.785)
      }
    } else if (kind === 'arcade') {
      for (let j = -1; j <= 1; j++) {
        const h = u + 1.65 * j,
          c = [0xf8549b, 0x27e5c4, 0xffae33][j + 1]
        b.box(c, h, 1.5, 0.51, 1.11, 1.58, 0.33)
        b.box(ink, h, 1.62, 0.76, 0.98, 0.69, 0.28)
        b.box(c, h, 1.6, 0.911, 0.32, 0.3, 0.06, 0, 0, 0.785)
        b.box(0x5c4674, h, 1.13, 0.77, 1.04, 0.15, 0.57)
      }
    } else {
      for (let row = 0; row < 2; row++) {
        const y = 0.76 + row * 0.86
        b.box(wood, u, y, 0.529, 5.51, 0.085, 0.74)
        for (let j = -2; j <= 2; j++) {
          const h = u + j * 1.053
          if (kind === 'fruit') {
            b.box(0xca823a, h, y + 0.124, 0.582, 0.95, 0.23, 0.6)
            for (let k = 0; k < 4; k++)
              b.ball(
                [0xc3ca41, 0xe43d29, 0xff9920, 0x9aca35, 0xdb2746][(j + 2 + row) % 5],
                h + 0.236 * (k - 1.5),
                y + 0.311 + 0.13 * (k % 2),
                0.689,
                0.311,
                0.34,
                0.31,
              )
          } else if (kind === 'market') {
            if (row) {
              b.part('taper', cream, h, y + 0.24, 0.62, 0.44, 0.41, 0.42, 0, 0, Math.PI)
              b.part('round', 0x48261d, h, y + 0.454, 0.62, 0.392, 0.026, 0.39)
              b.ball(cream, h + 0.206, y + 0.255, 0.62, 0.174, 0.176, 0.08)
            } else {
              b.part('round', 0xe59258, h, y + 0.229, 0.611, 0.786, 0.35, 0.69)
              b.part('round', cream, h, y + 0.438, 0.611, 0.79, 0.09, 0.7)
              b.ball(0xcf252b, h, y + 0.548, 0.612, 0.208, 0.18, 0.21)
            }
          } else {
            b.box(kind === 'health' ? 0xf1efdc : 0xb97844, h, y + 0.32, 0.53, 0.9, 0.51, 0.42)
            b.box(kind === 'health' ? 0x38bba4 : 0xfad682, h, y + 0.32, 0.75, 0.19, 0.51, 0.025)
          }
        }
      }
    }
    for (const i of [-1, 1]) b.box(ink, u + i * 2.821, 1.57, 0.72, 0.09, 1.9, 0.12)
  }
  sign(group, title[kind], x, 2.76, 0.39, 2.77, 0.62, 0, '#343045')
}
