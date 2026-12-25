// Local +Z points to the street. The house fills the west row beside the start.
export function homeHouse(b, group, sign, rect, lit) {
  const X = 0,
    wall = 0xf0dcc0,
    trim = 0xfff3df,
    brick = 0xb0624a,
    teal = 0x1b7a72,
    wood = 0x6d4129,
    tile = 0xb24a3c,
    shade = 0xc55f4d,
    gold = 0xffc65c
  const box = (...args) => b.box(...args)
  // Plaster upper floors on a brick base.
  box(wall, X, 3.58, -5.68, 15.9, 7.16, 11.66)
  box(brick, X, 0.66, -5.62, 16.08, 1.32, 11.9)
  box(trim, X, 3.74, 0.22, 16.05, 0.24, 0.36)
  for (const dx of [-7.72, 7.72]) box(trim, X + dx, 3.66, 0.2, 0.36, 7.3, 0.34)
  // Pitched terracotta roof with tile seams and a chimney.
  for (const s of [-1, 1]) {
    box(tile, X, 8.42, s > 0 ? -2.68 : -8.68, 16.55, 0.26, 7.16, s * 0.39)
    for (let i = 0; i < 9; i++)
      box(shade, X - 7.5 + i * 1.875, 8.64, s > 0 ? -2.68 : -8.68, 0.14, 0.13, 7.0, s * 0.39)
  }
  box(trim, X, 9.83, -5.68, 16.7, 0.3, 0.4)
  box(brick, X + 4.9, 9.5, -8.4, 1.05, 2.6, 1.05)
  box(trim, X + 4.9, 10.86, -8.4, 1.25, 0.22, 1.25)
  const pane = (x, y, w, h, curtains = 0) => {
    box(trim, x, y, 0.26, w + 0.56, h + 0.52, 0.2)
    box(0x33506a, x, y, 0.34, w, h, 0.14)
    box(0x8fb6c4, x - w * 0.2, y + h * 0.18, 0.42, w * 0.28, h * 0.36, 0.04)
    box(teal, x, y, 0.35, 0.11, h, 0.1)
    box(trim, x, y - h * 0.5 - 0.2, 0.44, w + 0.78, 0.16, 0.38)
    for (const s of [-1, 1]) box(teal, x + s * (w / 2 + 0.38), y, 0.36, 0.34, h + 0.44, 0.2)
    if (curtains)
      for (const s of [-1, 1]) box(curtains, x + s * w * 0.33, y, 0.41, w * 0.26, h * 0.92, 0.05)
  }
  // Ground and upper windows, with flower boxes under the upper row.
  for (const dx of [-5.15, 5.15]) pane(X + dx, 2.02, 2.5, 2.02, dx < 0 ? 0xd4ad87 : 0x9ea8ae)
  for (const dx of [-5.2, 0, 5.2]) {
    pane(X + dx, 5.58, 2.3, 1.86, dx > 0 ? 0xd4ad87 : dx < 0 ? 0x9ea8ae : 0)
    box(wood, X + dx, 4.56, 0.58, 2.55, 0.26, 0.42)
    box(0x567b3b, X + dx, 4.78, 0.58, 2.35, 0.22, 0.34)
    for (let i = -2; i <= 2; i++)
      b.ball(i % 2 ? 0xf4b23e : 0xe25757, X + dx + i * 0.46, 4.99, 0.58, 0.3, 0.28, 0.3)
  }
  // Entrance: teal frame, timber door and bright brass handle.
  box(trim, X, 1.86, 0.18, 3.36, 3.72, 0.3)
  box(teal, X, 1.72, 0.25, 2.56, 3.24, 0.18)
  box(wood, X, 1.64, 0.31, 2.08, 2.94, 0.16)
  for (let i = 0; i < 4; i++) box(0x7d4d31, X - 0.75 + i * 0.5, 1.64, 0.4, 0.28, 2.6, 0.05)
  box(0x3a5266, X, 2.5, 0.42, 1.15, 0.95, 0.06)
  box(trim, X, 2.5, 0.46, 0.1, 0.95, 0.04)
  box(gold, X + 0.78, 1.55, 0.48, 0.18, 0.18, 0.12)
  box(trim, X, 3.5, 0.36, 3.62, 0.28, 0.66)
  // Porch steps and doormat out to the pavement.
  box(0xcaa76e, X, 0.13, 0.72, 3.5, 0.2, 1.1)
  box(0xd9bc8b, X, 0.09, 1.42, 3.9, 0.12, 0.72)
  box(0x8c4d39, X, 0.19, 1.36, 2.3, 0.05, 0.8)
  // Striped awning over the door.
  for (let i = 0; i < 9; i++)
    box(i % 2 ? trim : teal, X - 1.84 + i * 0.46, 2.93, 0.55, 0.42, 0.1, 1.28, 0.24)
  // Two warm porch lamps.
  for (const s of [-1, 1]) {
    box(0x3a4654, X + s * 1.78, 2.55, 0.28, 0.16, 0.44, 0.16)
    box(0xffe09b, X + s * 1.78, 2.55, 0.39, 0.24, 0.3, 0.08)
    lit(X + s * 1.78, 2.55, 0.47)
  }
  sign(group, 'خانهٔ من', X, 4.35, 0.34, 5.8, 1.28, 0, '#1c6b62')
}
