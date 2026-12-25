import { siteOpen } from './circle'
import { axes, links, territories, sanctuaries, newsroom, landmarks, squares } from './networkRoads'
import { state as S, people, num, poiColor } from './shared'
export const places = [...people, ...landmarks]
export function atlas(c, large) {
  c.save()
  c.lineJoin = c.lineCap = 'round'
  const rect = (x, z, w, h, color) => {
    c.fillStyle = color
    c.fillRect(x, z, w, h)
  }
  const circle = (x, z, r, color) => {
    c.fillStyle = color
    c.beginPath()
    c.arc(x, z, r, 0, Math.PI * 2)
    c.fill()
  }
  for (const x of [-200, -120, -40, 40, 120, 200])
    for (const z of [-200, -120, -40, 40, 120, 200]) {
      const park = links.some((l) => l.x === x && l.z === z) || z === -200 || (x === 40 && z < 0)
      rect(x - 37, z - 37, 74, 74, park ? '#225248' : '#172f3d')
      if (!park && large) {
        for (const i of [-1, 1])
          for (const j of [-1, 1]) rect(x + i * 15 - 13, z + j * 15 - 13, 26, 26, '#213e4d')
      }
    }
  const stroke = (color, width) => {
    c.strokeStyle = color
    c.lineWidth = width
    c.stroke()
  }
  c.beginPath()
  for (const i of axes) {
    c.moveTo(i, -256)
    c.lineTo(i, 256)
    c.moveTo(-256, i)
    c.lineTo(256, i)
  }
  for (const l of links) {
    c.moveTo(l.points[0].x, l.points[0].z)
    for (const p of l.points) c.lineTo(p.x, p.z)
  }
  stroke('#102534', 16.6)
  stroke('#496270', 14)
  if (large) stroke('#758c90', 0.7)
  for (const { x, z } of squares) {
    circle(x, z, 14, '#496270')
    circle(x, z, 6.6, '#ebc982')
    circle(x, z, 5.6, '#158978')
    c.beginPath()
    c.arc(x, z, 10.5, 0, Math.PI * 2)
    stroke('#aec1be', 0.71)
  }
  rect(31, -152, 18, 89, '#167da1')
  rect(14, -87, 52, 14, '#55727e')
  for (const s of [-1, 1]) rect(14, -81 + s * 6.66, 52, 2, '#c7e9ed')
  for (const p of territories) {
    circle(p.x, p.z, 17, p.color + '30')
    c.strokeStyle = p.color
    c.lineWidth = 0.94
    c.setLineDash([2.2, 2.2])
    c.stroke()
    c.setLineDash([])
  }
  if (large) {
    c.textAlign = 'center'
    c.font = 'bold 8px Vazir'
    c.fillStyle = '#cee5d7'
    for (const [x, z, name] of [
      [-40, -179, 'باغ شمال'],
      [40, 220, 'گمرک جنوب'],
      [-200, 60, 'گاراژ غرب'],
      [200, -20, 'بازار شب'],
      [-120, -117, 'کوهسار'],
      [120, 124, 'آفتاب'],
      [40, -39, 'پارک'],
      [-120, 42, 'پمپ بنزین'],
      [40, 132, 'بهارستان'],
      [122, -125, 'نارون'],
    ])
      c.fillText(name, x, z)
  }
  c.restore()
}
export function placesLayer(dot, large) {
  places.forEach((p, i) => {
    if (p.maskHome) return dot(p, large ? 8 : 4.15, '#ff577b', large ? num(i + 1) : 'ن')
    if (p.home) return dot(p, large ? 8 : 4.2, '#7cf0b0', large ? num(i + 1) : 'خ')
    if (territories.includes(p)) return dot(p, large ? 10 : 4.7, p.color, large ? num(i + 1) : p.symbol)
    const local = i >= people.length
    const news = newsroom.indexOf(p)
    if (news >= 0) {
      if (news === 1 && !S.report.step) return
      if (!large && (S.report.step === 4 || news !== Number(S.report.step > 0))) return
      return dot(p, large ? 7.34 : 4.16, '#ff9870', large ? num(i + 1) : 'خ')
    }
    const site = sanctuaries.indexOf(p)
    if (site >= 0) {
      if (!siteOpen(S.circle, site)) return
      if (site > 0 && S.circle.clues === site)
        return dot(p, large ? 7.34 : 4.2, '#50e5d7', large ? num(i + 1) : '!')
      return dot(p, large ? 7.34 : 3.58, '#ffb934', large ? num(i + 1) : site ? '•' : 'م')
    }
    if (local && !large) return
    dot(
      p,
      large ? 7.34 : 3.58,
      local ? '#ffab69' : poiColor(i),
      large ? num(i + 1) : i === 0 || i === 4 ? '!' : '',
    )
  })
}
