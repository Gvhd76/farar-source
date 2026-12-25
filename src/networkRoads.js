// Centre lines are shared by the road builder, traffic, dispatch and navigation.
export const squares = [
  { x: 0, z: -80, place: 'میدان سپهر' },
  { x: -80, z: 80, place: 'میدان انار' },
]
export const isSquare = (x, z) => squares.some((c) => c.x === x && c.z === z)
export const bySquare = (x, z, r = 16) => squares.some((c) => (x - c.x) ** 2 + (z - c.z) ** 2 < r * r)
export const sanctuaries = [
  { x: 22, z: -42, place: 'مهراد در بوستان' },
  { x: 60, z: -60, place: 'مانی کنار پل' },
  { x: 100, z: -42, place: 'لاله در شرق شهر' },
]
export const newsroom = [
  { x: 35, z: -12, place: 'دکهٔ سایه' },
  { x: -100, z: 16, place: 'دیوار خورشید' },
]
export const territories = [
  {
    x: -200,
    z: 40,
    place: 'گاراژ غرب • گنگسترها',
    title: 'پلنگ‌های غرب',
    role: 'panther',
    color: '#ff6856',
    symbol: 'گ',
  },
  {
    x: 200,
    z: -40,
    place: 'بازار شب • موادفروش‌ها',
    title: 'شب‌گردها',
    role: 'dealer',
    color: '#b498ff',
    symbol: 'ش',
  },
  {
    x: 40,
    z: 200,
    place: 'گمرک جنوب • یاکوزا',
    title: 'یاکوزای بارانداز',
    role: 'wolf',
    color: '#ff9746',
    symbol: 'گ',
  },
  {
    x: -40,
    z: -200,
    place: 'باغ شمال • جایزه‌بگیرها',
    title: 'سایه‌های شمال',
    role: 'hunter',
    color: '#ffcc59',
    symbol: 'ج',
  },
]
export const maskHome = { x: -10.8, z: -40, place: 'خانه و کارگاه نقاب', maskHome: true }
// The protagonist's safe house, on the west pavement across from the start.
export const playerHome = {
  x: -11.5,
  z: 40,
  place: 'خانهٔ من',
  home: true,
  door: { x: -11.5, z: 40, sign: -1 },
}
export const landmarks = [
  { x: 0, z: -70, place: squares[0].place },
  { x: 40, z: -80, place: 'پل آبی' },
  { x: -80, z: 90, place: squares[1].place },
  { x: 120, z: -40, place: 'بلوار سرو' },
  { x: -40, z: 120, place: 'باغ‌راه جنوب' },
  ...sanctuaries,
  ...newsroom,
  ...territories,
  maskHome,
  playerHome,
]
export function deck(x, z) {
  if (Math.abs(z + 80) > 7.55 || x < 14 || x > 66) return 0
  const t = Math.min(1, (26 - Math.abs(x - 40)) / 21)
  return 3.66 * t * t * (3 - 2 * t)
}
export function slope(x, z, yaw) {
  const dx = Math.sin(yaw),
    dz = -Math.cos(yaw)
  return Math.atan((deck(x + dx, z + dz) - deck(x - dx, z - dz)) / 2)
}
export const axes = [-240, -160, -80, 0, 80, 160, 240]
const lerp = (a, b, t) => a + (b - a) * t
// Broad curved radial links replace six enclosed blocks. The straight streets still
// serve their original shop entrances, race gates, and older saved positions.
export const links = [
  [-160, -80, -80, -160, 15],
  [-240, -160, -160, -240, -10],
  [160, -240, 240, -160, 10],
  [-240, 160, -160, 240, 10],
  [160, 240, 240, 160, -10],
  [80, -160, 160, -80, -15],
  [-160, 80, -80, 160, -15],
  [80, 160, 160, 80, 15],
  [80, -80, 160, 0, 0],
  [-80, 160, 0, 80, 0],
].map(([x, z, X, Z, bend]) => {
  const points = []
  const sign = Math.sign(Z - z)
  for (let i = 0; i <= 28; i++) {
    const t = i / 28
    const q = bend ? Math.sin(Math.PI * t) * bend : 7.5 * Math.sin(Math.PI * 2 * t)
    points.push({ x: lerp(x, X, t) + q, z: lerp(z, Z, t) - sign * q })
  }
  return { x: (x + X) / 2, z: (z + Z) / 2, points }
})
export function lane(vertical, road, a, dir) {
  let h = 2.7
  for (const c of squares) {
    if (road !== (vertical ? c.x : c.z)) continue
    const delta = Math.abs(a - (vertical ? c.z : c.x))
    if (delta < 15) h += 5.76 * (0.5 + 0.5 * Math.cos((Math.PI * delta) / 15))
  }
  return vertical ? { x: road - dir * h, z: a } : { x: a, z: road + dir * h }
}
