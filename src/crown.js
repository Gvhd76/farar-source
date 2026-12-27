import { Color, Vector3 } from 'three'
import { form } from './portraits'

// Close the very same perimeter as the last ring. The triangles face upward.
// Keep the cap in the head buffer so it follows every animation, including head tilt.
function seal(b, count, tint, centre) {
  const end = b.pos.length / 3
  const c = new Color(tint)
  b.pos.push(...centre)
  b.nor.push(0, 1, 0)
  b.rgb.push(c.r, c.g, c.b)
  for (let i = 0; i < count; i++) b.idx.push(end - count + i, end, end - count + ((i + 1) % count))
}

export function crown(b, id, hair, shine, long, role) {
  const steps = 28
  form(
    b,
    hair,
    [
      [long ? 1.513 : 1.6, 0.129, 0.012, 0.142, 0, 0.042],
      [1.706, 0.156, 0.033, 0.178],
      [1.801, 0.16, 0.118, 0.18],
      [1.85, 0.158, 0.191, 0.163],
      [1.9, 0.139, 0.178, 0.147],
      [1.93, 0.108, 0.145, 0.116],
      [1.949, 0.064, 0.077, 0.075],
      [1.955, 0.026, 0.032, 0.036],
    ],
    steps,
    true,
  )
  seal(b, steps, hair, [0, 1.957, 0])
  if (['police', 'press', 'boss', 'clown'].includes(role)) return
  // Curved sections run from the temples to the nape, gathering at the hair tie.
  const part = [-0.085, 0.057, -0.106, 0.094, -0.031, 0.098][id]
  const tied = id === 3 || id === 5,
    sweep = [0.037, -0.029, 0.025, -0.031, 0.022, -0.033][id]
  const colour = new Color(),
    base = new Color(hair),
    highlight = new Color(shine)
  const tangent = new Vector3(),
    cross = new Vector3(),
    normal = new Vector3()
  const rows = 12,
    columns = 5
  const offset = b.pos.length / 3
  for (let j = 0; j < 9; j++) {
    const side = (j - 4) * 0.22
    const tone = [0.16, 0.06, 0.22, 0.1, 0.18, 0.07, 0.17, 0.12, 0.19][j]
    for (let i = 0; i <= rows; i++) {
      const t = i / rows,
        arc = t * Math.PI
      const angle = -0.96 + 2.68 * t + 0.12 * Math.abs(side) + 0.055 * Math.sin(j * 3.4)
      const wave = Math.sin(arc)
      const flow = side * (tied ? 1 - 0.69 * t ** 3 : 1)
      const x = 0.162 * flow + (sweep * wave + part * 0.22 * (1 - t)) * (1 - side * side)
      const length = Math.sqrt(1 - flow * flow * 0.88)
      const height = (0.125 + (0.032 + 0.005 * Math.sin(j * 2.7 + id)) * wave) * length
      const thick = (0.02 + 0.98 * wave ** 0.6) * (tied ? 1 - 0.42 * t : 1)
      for (let k = 0; k <= columns; k++) {
        const w = (k / columns) * 2 - 1
        const rise = (1 - w * w) * 0.012 * thick
        const bend = side * w * thick * 0.028
        const y = 1.811 + (height + rise - bend) * Math.cos(angle)
        const z = ((0.145 + 0.035 * wave) * length + rise - bend * 0.52) * Math.sin(angle)
        b.pos.push(x + w * 0.024 * thick, y, z)
        colour.copy(base).lerp(highlight, tone * (1 - w * w) * (0.3 + 0.7 * wave))
        b.rgb.push(colour.r, colour.g, colour.b)
        if (i && k) {
          const n = b.pos.length / 3 - 1,
            prev = n - columns - 1
          b.idx.push(prev - 1, n - 1, n, prev - 1, n, prev)
        }
      }
    }
  }
  // Compute smooth normals only across each lock, leaving narrow grooves at the edges.
  const point = new Vector3()
  for (let v = offset; v < b.pos.length / 3; v++) {
    const u = (v - offset) % ((rows + 1) * (columns + 1)),
      i = Math.floor(u / (columns + 1)),
      k = u % (columns + 1)
    const stride = columns + 1
    tangent
      .fromArray(b.pos, (v + (i < rows ? stride : 0)) * 3)
      .sub(point.fromArray(b.pos, (v - (i ? stride : 0)) * 3))
    cross
      .fromArray(b.pos, (v + (k < columns ? 1 : 0)) * 3)
      .sub(point.fromArray(b.pos, (v - (k ? 1 : 0)) * 3))
    normal.crossVectors(tangent, cross).normalize()
    if (!i || i === rows) normal.set(0, 0.3, i ? 1 : -1).normalize()
    b.nor.push(normal.x, normal.y, normal.z)
  }
}

// Pedestrians keep an inexpensive, closed angular cut, including the corners of the wider head.
export function streetCrown(b, hair, crest, sections, id) {
  const tint = new Color(hair),
    glint = new Color(crest)
  const count = sections[4].length
  const start = b.pos.length / 3
  const lean = [0.035, -0.015, 0.022, -0.029, 0, -0.013][id]
  for (let j = 0; j < 4; j++)
    for (let k = 0; k < count; k++) {
      const [x, , z] = sections[4][k]
      const scale = [1.012, 1.088, 0.891, 0.446][j]
      b.pos.push(
        x * scale + lean * j * 0.23,
        [1.846, 1.921, 2.016, 2.066][j] + (j ? lean * x : 0),
        z * scale + 0.018 * j,
      )
      const normal = new Vector3(x, [0.01, 0.069, 0.245, 0.47][j], z).normalize()
      b.nor.push(normal.x, normal.y, normal.z)
      const col = tint.clone().lerp(glint, j * 0.073 + (k % 3 === 0 ? 0.12 : 0))
      b.rgb.push(col.r, col.g, col.b)
      const n = start + j * count + k,
        next = start + j * count + ((k + 1) % count)
      if (j) b.idx.push(n - count, n, next, n - count, next, next - count)
    }
  seal(b, count, hair, [lean, 2.079, 0.054])
}
