import { axes, leftHalf, thumb, showThumb } from './thumb'
export function socialInput(root, canMove, action, change) {
  const fingers = new Map(),
    keyboard = new Set()
  const controls = { x: 0, y: 0, yaw: 0, keys: 0, release }
  const keys = {
    Space: 16,
    KeyW: 1,
    ArrowUp: 1,
    KeyS: 2,
    ArrowDown: 2,
    KeyA: 4,
    ArrowLeft: 4,
    KeyD: 8,
    ArrowRight: 8,
  }
  function update() {
    let mask = 0
    for (const key of keyboard) mask |= keys[key]
    for (const f of fingers.values()) mask |= f.bit
    for (const e of root.querySelectorAll('[data-bit]'))
      e.classList.toggle('held', !!(mask & e.dataset.bit))
    if (controls.keys !== mask) {
      controls.keys = mask
      change()
    }
  }
  function release() {
    fingers.clear()
    keyboard.clear()
    controls.x = controls.y = 0
    const knob = root.querySelector('#padKnob')
    if (knob) knob.style.transform = ''
    update()
  }
  function up(e) {
    const f = fingers.get(e.pointerId)
    if (!f) return
    if (f.stick) {
      controls.x = controls.y = 0
      showThumb(f.knob, 0, 0)
    }
    fingers.delete(e.pointerId)
    update()
  }
  function move(e) {
    const f = fingers.get(e.pointerId)
    if (!f) return
    if (f.stick) {
      const [x, y] = f.stick(e)
      if (f.knob) {
        controls.x = x
        controls.y = y
        showThumb(f.knob, x, y)
      } else {
        // Swiping on the left during a race operates the steering as well.
        f.bit = x < -0.22 ? 4 : x > 0.22 ? 8 : 0
        update()
      }
    } else if (f.kind === 'look') {
      controls.yaw += axes(e.clientX - f.x, e.clientY - f.y)[0] * 0.007
      f.x = e.clientX
      f.y = e.clientY
    } else {
      const hit = document.elementFromPoint(e.clientX, e.clientY)?.closest('[data-bit]')
      const bit = Number(hit?.dataset.bit) || 0
      f.bit = f.family.includes(bit) ? bit : 0
      update()
    }
  }
  root.addEventListener('pointerdown', (e) => {
    if (!canMove()) return
    const el = e.target.closest('[data-bit],[data-touch]')
    if (!el) return
    let kind = el.dataset.touch
    const pad = root.querySelector('#padBase')
    if (kind === 'look' && leftHalf(e, root)) kind = 'pad'
    if (kind === 'look' && !pad) return
    if (kind && Array.from(fingers.values()).some((f) => f.kind === kind)) return
    const bit = Number(el.dataset.bit) || 0
    const f = {
      kind,
      bit,
      x: e.clientX,
      y: e.clientY,
      family: [4, 8].includes(bit) ? [4, 8] : [1, 2, 16],
    }
    if (kind === 'pad') {
      f.stick = thumb(e, pad)
      f.knob = pad?.firstElementChild
    }
    el.setPointerCapture(e.pointerId)
    fingers.set(e.pointerId, f)
    move(e)
    update()
  })
  root.addEventListener('pointermove', move)
  for (const name of ['pointerup', 'pointercancel', 'lostpointercapture'])
    root.addEventListener(name, up)
  window.addEventListener('keydown', (e) => {
    if (root.hidden) return
    if (e.code === 'Escape' && !e.repeat) action('escape')
    if (!canMove()) return
    if (e.code === 'KeyX' && !e.repeat) action('reset')
    if (e.code === 'KeyE' && !e.repeat) action('near')
    if (keys[e.code]) {
      e.preventDefault()
      keyboard.add(e.code)
      update()
    }
  })
  window.addEventListener('keyup', (e) => {
    if (keyboard.delete(e.code)) update()
  })
  for (const ev of ['blur', 'pagehide', 'resize']) window.addEventListener(ev, release)
  document.addEventListener('visibilitychange', release)
  return controls
}
