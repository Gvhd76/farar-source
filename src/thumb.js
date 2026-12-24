// Stage-local axes, including the CSS landscape fallback in portrait WebViews.
const portrait = matchMedia('(orientation: portrait)')
export function axes(dx, dy) {
  return portrait.matches ? [dy, -dx] : [dx, dy]
}
export function leftHalf(e, field) {
  const b = field.getBoundingClientRect()
  return portrait.matches ? e.clientY < b.top + b.height / 2 : e.clientX < b.left + b.width / 2
}
// Keep the base fixed. Off-pad touches use their own starting point, so
// pressing a blank patch of pavement never teleports the knob to an edge.
export function thumb(e, pad) {
  const direct = pad?.contains(e.target)
  const r = pad?.getBoundingClientRect()
  const x = direct ? r.left + r.width / 2 : e.clientX,
    y = direct ? r.top + r.height / 2 : e.clientY
  const radius = r?.width ? r.width * 0.32 : Math.max(46, Math.min(innerWidth, innerHeight) * 0.16)
  const dead = Math.max(3, radius * 0.105)
  return (event) => {
    const [u, v] = axes(event.clientX - x, event.clientY - y)
    const length = Math.hypot(u, v)
    if (length <= dead) return [0, 0]
    const magnitude = Math.min(1, (length - dead) / (radius - dead))
    return [(u * magnitude) / length, (v * magnitude) / length]
  }
}
export function showThumb(knob, x, y) {
  if (!knob) return
  knob.style.transform = x || y ? 'translate(' + x * 69 + '%,' + y * 69 + '%)' : ''
}
