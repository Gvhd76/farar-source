import { axes as localDelta, leftHalf, thumb, showThumb } from './thumb'
import { crew, meetings } from './room'
import { atlas, placesLayer } from './atlas'
import { routePoints } from './navigation'
import { $, icon, num, state as S, clamp, isBike } from './shared'
export function inputs(doAction, isActive, rotate) {
  const portrait = matchMedia('(orientation: portrait)')
  let fingers = {},
    keys = {},
    looking = null,
    lx = 0,
    ly = 0,
    sx = 0,
    sy = 0,
    joystick = null,
    readStick
  const look = $('#look'),
    stick = $('#stick'),
    actions = $('#actions')
  const map = {
    Space: 'jump',
    KeyE: 'use',
    KeyF: 'enter',
    KeyH: 'horn',
    KeyC: 'camera',
    KeyQ: 'hit',
    KeyJ: 'shoot',
    KeyR: 'draw',
    KeyV: 'nextGun',
    KeyL: 'magazine',
    KeyT: 'aim',
    KeyB: 'swap',
    KeyM: 'map',
    KeyX: 'rejoin',
  }
  function release() {
    fingers = {}
    keys = {}
    looking = joystick = null
    sx = sy = 0
    stick.firstChild.style.transform = ''
    actions.querySelectorAll('.active').forEach((el) => el.classList.remove('active'))
  }
  window.addEventListener('keydown', (e) => {
    if (!isActive()) return
    keys[e.code] = true
    if (e.code === 'Space' || e.code.startsWith('Arrow')) e.preventDefault()
    if (!e.repeat && /^Digit[1-6]$/.test(e.code)) doAction('selectArm', Number(e.code[5]) - 1)
    if (!e.repeat && map[e.code]) doAction(map[e.code])
  })
  window.addEventListener('keyup', (e) => (keys[e.code] = false))
  window.addEventListener('blur', release)
  document.addEventListener('visibilitychange', release)
  portrait.addEventListener('change', release)
  window.addEventListener('pagehide', release)
  window.addEventListener('resize', release)
  function startMove(e) {
    if (joystick !== null || !isActive()) return
    joystick = e.pointerId
    readStick = thumb(e, stick.hidden ? null : stick)
    e.currentTarget.setPointerCapture(joystick)
    joystickMove(e)
  }
  function joystickMove(e) {
    if (joystick !== e.pointerId) return
    const [x, y] = readStick(e)
    sx = x
    sy = stick.hidden ? 0 : y
    showThumb(stick.firstChild, sx, sy)
  }
  function stop(e) {
    if (joystick === e.pointerId) {
      joystick = null
      sx = sy = 0
      showThumb(stick.firstChild, 0, 0)
    }
    if (looking === e.pointerId) looking = null
  }
  for (const node of [look, stick]) {
    node.onpointerup = node.onpointercancel = node.onlostpointercapture = stop
  }
  stick.onpointerdown = startMove
  stick.onpointermove = joystickMove
  look.onpointerdown = (e) => {
    if (leftHalf(e, look)) return startMove(e)
    if (looking !== null || !isActive()) return
    looking = e.pointerId
    look.setPointerCapture(looking)
    lx = e.clientX
    ly = e.clientY
  }
  look.onpointermove = (e) => {
    if (joystick === e.pointerId) return joystickMove(e)
    if (looking === e.pointerId) {
      const [dx, dy] = localDelta(e.clientX - lx, e.clientY - ly)
      rotate(dx * 0.0053, dy * 0.0046)
      lx = e.clientX
      ly = e.clientY
    }
  }
  actions.onpointerdown = (e) => {
    const button = e.target.closest('button')
    if (!button || !isActive()) return
    const key = button.dataset.key
    fingers[e.pointerId] = key
    button.setPointerCapture(e.pointerId)
    button.classList.add('active')
    if ((key === 'shoot' || key === 'aim') && looking === null) {
      looking = e.pointerId
      lx = e.clientX
      ly = e.clientY
    }
    doAction(key)
  }
  actions.onpointermove = (e) => {
    const key = fingers[e.pointerId]
    if (key === 'shoot' || key === 'aim') look.onpointermove(e)
    const owner = e.target.closest('button')
    if (!owner?.hasPointerCapture(e.pointerId)) return
    const base = owner.dataset.key
    const family = ['left', 'right'].includes(base) ? ['left', 'right'] : ['forward', 'brake', 'reverse']
    if (!family.includes(base)) return
    const next = document.elementFromPoint(e.clientX, e.clientY)?.closest('[data-key]')
    const other = next?.dataset.key
    if (!family.includes(other)) return actions.onpointerup(e)
    if (other === key) return
    fingers[e.pointerId] = other
    if (key && !touch(key)) actions.querySelector('[data-key="' + key + '"]')?.classList.remove('active')
    next.classList.add('active')
  }
  actions.onpointerup =
    actions.onpointercancel =
    actions.onlostpointercapture =
      (e) => {
        const key = fingers[e.pointerId]
        if (!key) return
        if (looking === e.pointerId) looking = null
        delete fingers[e.pointerId]
        if (!touch(key)) actions.querySelector('[data-key="' + key + '"]')?.classList.remove('active')
      }
  const touch = (action) => Object.values(fingers).includes(action)
  const down = (key, code1, code2) => !!(touch(key) || keys[code1] || keys[code2])
  function layout(driving, trialId) {
    release()
    $('#stick').hidden = driving
    $('#hud').classList.toggle('inCar', driving)
    const bike = isBike(trialId ?? S.vehicle)
    $('#hud').classList.toggle('onBike', driving && bike)
    const buttons = driving
      ? [
          ['left', 'ArrowBigLeft', 'چپ', 0.25, 0, 'left'],
          ['right', 'ArrowBigRight', 'راست', 1.53, 0, 'left'],
          ['forward', 'ArrowBigUp', 'گاز', 0, 0.1, 'big'],
          ['reverse', 'ArrowBigDown', 'ترمز و عقب', 1.47, 0],
          ['brake', 'CircleParking', bike ? 'ترمز' : 'ترمز دستی', 1.3, 1.3, 'handbrake'],
          ['horn', 'Megaphone', 'بوق', 0.04, 1.64],
          ['rear', 'View', 'برای دیدن پشت سر نگه دار', 2.68, 1.38, 'left rear'],
          ['camera', 'Camera', 'دوربین', 0.12, 1.38, 'left'],
          ['enter', 'LogOut', trialId == null ? 'پیاده شدن' : 'پایان تست', 1.43, 1.38, 'left'],
        ]
      : [
          ['jump', 'MoveUp', 'پرش', 0.05, 0.17, 'big'],
          ['run', 'Footprints', 'دویدن', 1.53, 0],
          ['enter', bike ? 'Motorbike' : 'Car', 'سوار شدن', 0.11, 1.66],
          ['hit', 'Fist', 'مشت', 1.43, 1.28, 'punch'],
          ['guard', 'Shield', 'دفاع', 3.09, 0.29, 'left guard'],
          [
            'swap',
            bike ? 'Car' : 'Motorbike',
            bike ? 'فراخوان ماشین' : 'فراخوان موتور',
            2.42,
            1.72,
            'left swap',
          ],
        ]
    if (trialId == null && (!driving || bike))
      buttons.push(
        ['aim', 'Crosshair', 'نشانه‌گیری', 2.7, 1.62, 'aim'],
        ['shoot', 'Flame', 'شلیک', 2.76, 0.18, 'fire'],
      )
    actions.innerHTML = buttons
      .map(
        ([k, img, label, x, y, cls]) =>
          '<button data-key="' +
          k +
          '" style="--x:' +
          x +
          ';--y:' +
          y +
          '" aria-label="' +
          label +
          '" class="control ' +
          (cls || '') +
          '">' +
          icon(img) +
          '</button>',
      )
      .join('')
  }
  return {
    release,
    layout,
    get() {
      return {
        x: clamp(sx + down('right', 'KeyD', 'ArrowRight') - down('left', 'KeyA', 'ArrowLeft'), -1, 1),
        y: clamp(-sy + down('forward', 'KeyW', 'ArrowUp') - down('reverse', 'KeyS', 'ArrowDown'), -1, 1),
        fire: down('shoot', 'KeyJ'),
        melee: down('hit', 'KeyQ'),
        guard: down('guard', 'KeyG'),
        run: down('run', 'ShiftLeft', 'ShiftRight'),
        brake: down('brake', 'Space'),
        looking: looking !== null,
        rear: down('rear', 'KeyU'),
      }
    },
  }
}
// Only roads and blocks are static. Actors, mission lines and labels remain live.
let roadTile
function radarBase(ctx) {
  if (!roadTile) {
    roadTile = document.createElement('canvas')
    roadTile.width = roadTile.height = 1104
    const base = roadTile.getContext('2d')
    base.translate(552, 552)
    base.scale(2, 2)
    atlas(base, false)
  }
  ctx.drawImage(roadTile, -276, -276, 552, 552)
}
export function drawMap(
  canvas,
  player,
  yaw,
  car,
  target,
  police,
  peers,
  large = false,
  report = null,
  race = null,
) {
  const ctx = canvas.getContext('2d'),
    n = canvas.width,
    k = large ? n / 552 : n / 114
  ctx.save()
  ctx.fillStyle = '#13222f'
  ctx.fillRect(0, 0, n, n)
  ctx.translate(n / 2, n / 2)
  ctx.scale(k, k)
  if (!large) {
    ctx.rotate(-yaw)
    ctx.translate(-player.x, -player.z)
  }
  if (large) atlas(ctx, true)
  else radarBase(ctx)
  if (report && !report.visible) {
    ctx.save()
    ctx.beginPath()
    ctx.arc(report.x, report.z, large ? 11 : 8, 0, Math.PI * 2)
    ctx.fillStyle = '#ffae2c42'
    ctx.fill()
    ctx.lineWidth = large ? 1.38 : 0.92
    ctx.strokeStyle = '#ffbe56'
    ctx.setLineDash([2.5, 1.55])
    ctx.stroke()
    ctx.restore()
  }
  if (race) {
    ctx.save()
    ctx.strokeStyle = '#36f6d4'
    ctx.lineWidth = 2.1
    ctx.beginPath()
    for (const q of race.course.line) {
      if (q.s < race.progress - 7 || q.s > race.progress + 101) continue
      ctx.lineTo(q.x, q.z)
    }
    ctx.stroke()
    ctx.restore()
  }
  if (target && !race) {
    ctx.strokeStyle = '#ffce31'
    ctx.lineWidth = large ? 2.36 : 1.26
    ctx.setLineDash([3, 1.7])
    ctx.beginPath()
    ctx.moveTo(player.x, player.z)
    for (const waypoint of routePoints(player, target)) ctx.lineTo(waypoint.x, waypoint.z)
    ctx.stroke()
    ctx.setLineDash([])
  }
  const dot = (p, r, c, label) => {
    ctx.beginPath()
    ctx.arc(p.x, p.z, r, 0, Math.PI * 2)
    ctx.fillStyle = c
    ctx.fill()
    ctx.strokeStyle = '#101727'
    ctx.lineWidth = 1
    ctx.stroke()
    if (label) {
      ctx.save()
      ctx.translate(p.x, p.z)
      ctx.rotate(large ? 0 : yaw)
      ctx.font = '900 ' + r * 1.52 + 'px Vazir'
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillStyle = '#061425'
      ctx.fillText(label, 0, 0.33)
      ctx.restore()
    }
  }
  if (race) dot(race.rival, 4.35, '#ff6243')
  else placesLayer(dot, large)
  if (car) dot(car, large ? 4 : 2.37, '#a8c7ff')
  police.forEach((p) =>
    dot(
      p,
      p.boss ? 4.8 : 2.75,
      p.faction?.color || (p.boss ? '#ffd366' : p.gang ? '#ee72bd' : '#ff4245'),
      p.boss ? 'ش' : '',
    ),
  )
  if (crew.active && !race) {
    const goal = meetings[crew.stage]
    if (goal) {
      ctx.beginPath()
      ctx.arc(goal.x, goal.z, goal.r, 0, Math.PI * 2)
      ctx.fillStyle = '#cc6eff42'
      ctx.fill()
      ctx.strokeStyle = '#e291ff'
      ctx.lineWidth = 1.36
      ctx.stroke()
      dot(goal, large ? 4 : 2.5, '#ffbaff')
    }
    for (let peer of peers.values()) dot(peer, large ? 4.5 : 3.26, '#e486ff')
  }
  if (target) {
    ctx.strokeStyle = '#ffd03d'
    ctx.lineWidth = large ? 2.3 : 1.19
    ctx.beginPath()
    ctx.arc(target.x, target.z, large ? 9 : 5.74, 0, Math.PI * 2)
    ctx.stroke()
  }
  ctx.translate(player.x, player.z)
  ctx.rotate(yaw)
  ctx.beginPath()
  ctx.moveTo(0, -7)
  ctx.lineTo(4.55, 5)
  ctx.lineTo(0, 3)
  ctx.lineTo(-4.55, 5)
  ctx.closePath()
  ctx.fillStyle = 'white'
  ctx.fill()
  ctx.strokeStyle = '#142239'
  ctx.lineWidth = 1.3
  ctx.stroke()
  ctx.restore()
}
