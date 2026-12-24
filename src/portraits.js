import { Color } from 'three'
const { cos, sin, PI } = Math
// Horizontal, softly shaded rings. A rounded front keeps the facial planes continuous in profile.
export function form(b, tint, levels, steps = 14, soft = false, blush) {
  const offset = b.pos.length / 3,
    base = new Color(tint)
  const color = new Color(),
    shape = soft ? 0.61 : 1
  for (let k = 0; k < levels.length; k++) {
    const [y, w, f, back = f, cx = 0, cz = 0] = levels[k]
    const lo = levels[Math.max(0, k - 1)],
      hi = levels[Math.min(levels.length - 1, k + 1)]
    for (let i = 0; i < steps; i++) {
      const a = (i * PI * 2) / steps,
        c = cos(a),
        s = sin(a)
      const x = w * s,
        z = c > 0 ? -f * c ** shape : -back * c
      b.pos.push(cx + x, y, cz + z)
      const nx = c > 0 ? f * shape * s : w * s,
        nz = c > 0 ? -w * c ** (2 - shape) : -w * c
      const ny = -(nx * s * (hi[1] - lo[1]) - nz * c * (hi[2] - lo[2])) / (hi[0] - lo[0])
      const norm = 1 / Math.hypot(nx, ny, nz)
      b.nor.push(nx * norm, ny * norm, nz * norm)
      color.copy(base)
      if (blush && c > 0) {
        const shade = Math.exp(-((y - 1.719) ** 2 / 0.00094 + (Math.abs(x) - 0.122) ** 2 / 0.0019))
        color.lerp(blush, 0.51 * shade)
      }
      b.rgb.push(color.r, color.g, color.b)
      if (k) {
        const h = offset + k * steps + i,
          j = offset + k * steps + ((i + 1) % steps)
        b.idx.push(h - steps, h, j, h - steps, j, j - steps)
      }
    }
  }
}
// Layer hair in tapered locks with a highlight following the curve.
export function lock(b, tone, points, depth = 1) {
  const n = 6
  const offset = b.pos.length / 3,
    c = new Color(tone)
  for (let i = 0; i < points.length; i++) {
    const [x, y, z, r] = points[i],
      a = points[Math.max(0, i - 1)],
      d = points[Math.min(points.length - 1, i + 1)]
    const dx = d[0] - a[0],
      dy = d[1] - a[1],
      len = Math.hypot(dx, dy) || 1
    for (let j = 0; j < n; j++) {
      const w = (j * 2 * PI) / n,
        nx = (-dy / len) * cos(w),
        ny = (dx / len) * cos(w),
        nz = sin(w)
      b.pos.push(x + r * nx, y + r * ny, z + r * depth * nz)
      b.nor.push(nx, ny, nz)
      b.rgb.push(c.r, c.g, c.b)
      if (i) {
        const h = offset + i * n + j,
          k = offset + i * n + ((j + 1) % n)
        b.idx.push(h - n, k - n, h, k - n, k, h)
      }
    }
  }
}
