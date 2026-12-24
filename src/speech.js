import { Vector3 } from 'three'
import { crew } from './room'

// Anchor HTML in the same landscape coordinates as the renderer. The room log
// is independent of distance and never inherits the bubble's short lifetime.
export function speechLayer(host) {
  const point = new Vector3(),
    nodes = new Map()
  const area = document.createElement('div')
  area.className = 'speechLayer'
  host.append(area)
  const placed = []
  function paint(camera, positions) {
    const now = performance.now()
    placed.length = 0
    for (const [id, node] of nodes) node.used = false
    if (crew.active && crew.speech?.size) {
      camera.updateMatrixWorld()
      const w = host.clientWidth,
        h = host.clientHeight
      for (const [id, msg] of crew.speech) {
        if (now >= msg.until || crew.muted.has(id)) {
          crew.speech.delete(id)
          continue
        }
        const p = positions(id)
        if (!p) continue
        point.set(p.x, p.y, p.z).project(camera)
        if (point.z > 1 || point.z < 0 || Math.abs(point.x) > 1 || Math.abs(point.y) > 1) continue
        let n = nodes.get(id)
        if (!n) {
          n = document.createElement('div')
          n.className = 'roomBubble' + (id === crew.me ? ' ownTalk' : '')
          n.dir = 'auto'
          area.append(n)
          nodes.set(id, n)
        }
        n.used = true
        if (n.textContent !== msg.text) {
          n.textContent = msg.text
          n.w = 0
        }
        if (!n.w || n.screen !== w) {
          n.w = n.offsetWidth
          n.h = n.offsetHeight
          n.screen = w
        }
        const x = Math.min(w - n.w - 6, Math.max(6, ((point.x + 1) * w) / 2 - n.w / 2))
        let y = Math.max(5, ((1 - point.y) * h) / 2 - n.h - 8)
        for (const q of placed)
          if (x + n.w > q.x && x < q.x + q.w && y + n.h + 5 > q.y && y < q.y + q.h + 5)
            y = Math.max(5, q.y - n.h - 7)
        placed.push({ x, y, w: n.w, h: n.h })
        n.style.transform = 'translate3d(' + Math.round(x) + 'px,' + Math.round(y) + 'px,0)'
        n.style.opacity = Math.min(1, (msg.until - now) / 500)
      }
    }
    for (const [id, n] of nodes)
      if (!n.used) {
        n.remove()
        nodes.delete(id)
      }
  }
  return paint
}
