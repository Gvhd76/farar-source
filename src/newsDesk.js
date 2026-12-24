import * as T from 'three'
import { $, state as S, dist, num, clamp, mixAngle, isBike } from './shared'
import { newsroom } from './networkRoads'
import { Batch, character, unlit } from './models'
import { marker } from './streets'
import { headline, fare } from './report'

const [desk, wall] = newsroom
const { PI, sin, cos } = Math
function printed(parent, label, fg, bg, x, y, z, w, h) {
  const canvas = document.createElement('canvas')
  canvas.width = 512
  canvas.height = 128
  const ctx = canvas.getContext('2d')
  ctx.fillStyle = bg
  ctx.fillRect(0, 0, 512, 128)
  ctx.fillStyle = fg
  ctx.font = '900 78px Vazir'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.direction = 'rtl'
  ctx.fillText(label, 256, 58, 453)
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  const mesh = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map }))
  mesh.position.set(x, y, z)
  parent.add(mesh)
}
function kiosk(scene) {
  const group = new T.Group(),
    b = new Batch(),
    red = 0xc54332,
    navy = 0x143049,
    cream = 0xffefce
  group.position.set(desk.x - 2.85, 0.035, desk.z - 0.68)
  scene.add(group)
  b.box(navy, 0, 0.49, 0, 2.77, 0.98, 1.12)
  b.box(0x282e37, 0, 0.096, 0, 2.95, 0.16, 1.21)
  b.box(0xc5915c, 0, 0.994, 0, 2.9, 0.09, 1.18)
  b.box(0x335a6b, 0, 1.6, -0.46, 2.67, 1.36, 0.1)
  for (const s of [-1, 1]) {
    b.box(navy, s * 1.32, 1.6, 0, 0.078, 1.48, 1.06)
    b.box(red, s * 1.34, 1.6, 0.529, 0.099, 1.48, 0.105)
  }
  for (let r = 0; r < 3; r++) {
    b.box(0xb67848, 0, 1.025 + r * 0.41, -0.169, 2.66, 0.067, 0.494)
    for (let j = 0; j < 8; j++) {
      const x = (j - 3.5) * 0.303,
        y = 1.228 + r * 0.41,
        ink = [red, 0x378181, 0xe29d3f, navy, 0x9a3e62][(j + 2 * r) % 5]
      b.box(cream, x, y, -0.132, 0.275, 0.361, 0.056, -0.19)
      b.box(ink, x, y + 0.122, -0.077, 0.255, 0.061, 0.018)
      b.box(ink, x + 0.049, y - 0.019, -0.094, 0.139, 0.149, 0.021, -0.19)
      for (let n = 0; n < 3; n++)
        b.box(navy, x - 0.081, y + 0.019 - n * 0.04, -0.093 - n * 0.005, 0.072, 0.014, 0.017)
    }
  }
  b.box(red, 0, 2.38, 0, 2.88, 0.34, 1.36)
  for (let j = -5; j <= 5; j++) {
    b.box(j % 2 ? red : cream, j * 0.271, 2.14, 0.704, 0.272, 0.058, 0.708, 0.256)
    b.box(j % 2 ? red : cream, j * 0.271, 1.982, 1.033, 0.271, 0.156, 0.054)
  }
  for (const s of [-1, 1])
    for (let n = 0; n < 7; n++)
      b.box(n % 2 ? cream : 0x9f907c, s * 0.84, 1.069 + n * 0.024, 0.343, 0.561, 0.024, 0.353)
  b.finish(group)
  printed(group, 'صبحِ محله', '#fff3d4', '#c54332', 0, 2.39, 0.689, 1.53, 0.302)
  printed(group, 'روزنامه و مجله', '#ffeed4', '#153249', 0, 0.54, 0.572, 2.07, 0.518)
  return group
}
function mural(scene) {
  const group = new T.Group(),
    b = new Batch(),
    light = new Batch()
  group.position.set(wall.x, 0.03, wall.z)
  group.rotation.y = PI
  scene.add(group)
  b.box(0x584959, 0, 1.78, 0, 5.76, 3.54, 0.324)
  for (const s of [-1, 1]) {
    b.box(0x233d50, s * 2.9, 1.824, 0, 0.237, 3.649, 0.566)
    b.box(0xe4ae6a, s * 2.9, 3.67, 0, 0.383, 0.146, 0.72)
  }
  for (let i = 0; i < 15; i++)
    for (let j = 0; j < 11; j++)
      b.box(
        [0x9a624d, 0x835548, 0xb47358, 0xb57254][(i + j * i + 3 * j) % 4],
        (j - 5) * 0.518 + (i % 2 ? 0.084 : -0.084),
        0.135 + i * 0.231,
        0.168,
        0.505,
        0.217,
        0.066,
      )
  b.box(0x2a233e, 0, 1.78, 0.23, 4.573, 2.94, 0.053)
  for (const side of [-1, 1]) {
    b.box(0xd89635, side * 2.205, 1.78, 0.27, 0.029, 2.825, 0.02)
    b.box(0xd89635, 0, 1.78 + side * 1.395, 0.27, 4.44, 0.029, 0.02)
  }
  for (let j = 0; j < 20; j++) {
    const a = (j * PI) / 10
    light.box(
      j % 2 ? 0xd26939 : 0xffae35,
      sin(a) * 0.727,
      2.14 + cos(a) * 0.727,
      0.291,
      0.106,
      j % 2 ? 0.309 : 0.48,
      0.042,
      0,
      0,
      -a,
    )
  }
  light.part('round', 0xfebb51, 0, 2.14, 0.324, 1.03, 0.041, 1.03, PI / 2)
  light.part('round', 0x34254a, 0.106, 2.215, 0.361, 0.843, 0.043, 0.843, PI / 2)
  for (let j = 0; j < 14; j++) {
    const s = j % 2 ? 1 : -1
    b.box(
      j % 3 ? 0x8c3752 : 0xb4484c,
      s * (1.105 + (j >> 1) * 0.153),
      1.195,
      0.299,
      0.142,
      0.27 + 0.844 * Math.abs(sin(j * 2.2)),
      0.036,
    )
  }
  b.box(0x46455a, 0, 3.545, 0, 6.12, 0.166, 0.621)
  b.finish(group)
  light.finish(group, unlit, false)
  printed(group, 'حلقهٔ خورشید', '#ffe0ac', '#322345', 0, 0.768, 0.295, 2.99, 0.64)
  return group
}
const photoKey = 'farar.report.photo'
let savedPhoto = ''
function getPhoto() {
  if (savedPhoto) return savedPhoto
  try {
    const src = localStorage.getItem(photoKey)
    if (/^data:image\/jpeg;base64,[a-zA-Z0-9+/=]+$/.test(src || '')) savedPhoto = src
  } catch {}
  return savedPhoto
}
function capture(canvas) {
  const c = document.createElement('canvas')
  c.width = 640
  c.height = 360
  const w = Math.min(canvas.width * 0.79, canvas.height * 1.36),
    h = (w * 9) / 16
  c.getContext('2d').drawImage(
    canvas,
    (canvas.width - w) / 2,
    (canvas.height - h) / 2,
    w,
    h,
    0,
    0,
    c.width,
    c.height,
  )
  savedPhoto = c.toDataURL('image/jpeg', 0.84)
  try {
    localStorage.setItem(photoKey, savedPhoto)
  } catch {}
}
export function newsDesk(scene, p) {
  const q = S.report
  const stand = kiosk(scene),
    wallArt = mural(scene)
  const reporter = character(5, 3, false, 'press')
  const flag = marker('!', '#ff9868')
  scene.add(reporter, flag)
  const kit = new Batch()
  for (const s of [-1, 1])
    kit.box(0x313442, s * 0.066, 1.35, -0.197, 0.02, 0.332, 0.023, 0, 0, -s * 0.382)
  kit.box(0x182338, 0, 1.201, -0.232, 0.244, 0.154, 0.101)
  kit.part('round', 0x8d97a6, 0, 1.207, -0.312, 0.115, 0.092, 0.115, Math.PI / 2)
  kit.part('round', 0x172840, 0, 1.207, -0.363, 0.096, 0.02, 0.096, Math.PI / 2)
  kit.box(0x354158, 0.079, 1.289, -0.229, 0.063, 0.029, 0.062)
  kit.finish(reporter.userData.joints.spine)
  const dot = new T.Vector3(),
    spot = new T.Vector3(wall.x, 2.14, wall.z - 0.36)
  const frame = $('#lens'),
    hint = $('#lensHint'),
    take = $('#takeShot')
  let photoMode = false,
    ready = false,
    boarding = 0
  function update(dt, t, danger, car, viewing) {
    stand.visible = dist(p, desk) < 76
    wallArt.visible = dist(p, wall) < 83
    const target = q.step >= 2 && q.step < 4 ? wall : desk
    const d = dist(p, target)
    const pos = reporter.position
    const wait = q.step !== 1
    const alarm = danger && d < 19
    const atWall = target === wall
    const a = atWall ? wall.x + 2.07 : desk.x,
      z = atWall ? wall.z - 1.42 : desk.z + 0.12
    if (boarding > 0) boarding = Math.max(0, boarding - dt)
    reporter.visible = d < 44 && (wait || boarding > 0)
    flag.visible = reporter.visible && !alarm && q.step < 4 && wait && !viewing
    if (!reporter.visible) return
    if (Math.hypot(pos.x - a, pos.z - z) > 24) pos.set(a, 0.034, z)
    const xGoal = boarding ? car.x + cos(car.yaw) * 1.13 : a + (alarm ? 1.95 : 0)
    const zGoal = boarding ? car.z + sin(car.yaw) * 1.13 : z + (alarm ? (atWall ? -1.4 : -0.72) : 0)
    const dx = xGoal - pos.x,
      dz = zGoal - pos.z,
      travel = Math.hypot(dx, dz)
    const step = travel > 0.06 ? Math.min(1, (dt * (boarding ? 6.8 : alarm ? 4.7 : 1.55)) / travel) : 0
    pos.x += dx * step
    pos.z += dz * step
    const yaw = step
      ? Math.atan2(-dx, -dz)
      : d < 17
        ? Math.atan2(pos.x - p.x, pos.z - p.z)
        : atWall
          ? 0
          : PI
    reporter.rotation.y = mixAngle(reporter.rotation.y, yaw, 1 - Math.exp(-dt * 9))
    reporter.userData.animate(
      t * (boarding || alarm ? 13 : 8),
      step ? (boarding || alarm ? 1 : 0.6) : 0,
      false,
      0,
      false,
      0,
      -1,
      0,
      0,
      0,
      t,
    )
    const { neck, arms, elbows } = reporter.userData.joints
    neck.userData.expression(alarm ? 3 : q.step === 4 ? 1 : q.impacts > 1 ? 2 : 0)
    if (!step) {
      arms[1].rotation.x = 0.29
      elbows[1].rotation.x = 1.45
      if (d < 9 && !alarm && !viewing) {
        arms[0].rotation.z = -0.49
        elbows[0].rotation.x = 1.69 + 0.36 * sin(t * 3)
      }
    }
    flag.position.set(pos.x, 2.52 + 0.08 * sin(3 * t), pos.z)
  }
  function lens(on) {
    photoMode = on
    ready = false
    frame.hidden = !on
    $('#hud').classList.toggle('reporting', on)
  }
  function focus(camera) {
    camera.updateMatrixWorld()
    dot.copy(spot).project(camera)
    const d = dist(p, wall),
      front = p.z < wall.z - 1
    const cx = Math.abs(dot.x) * Math.max(1, camera.aspect / (16 / 9)),
      cy = Math.abs(dot.y) * Math.max(1, 16 / 9 / camera.aspect)
    ready = front && d > 3.1 && d < 14 && dot.z > 0 && dot.z < 1 && cx < 0.17 && cy < 0.22
    const msg = ready
      ? 'کادر آماده‌ست'
      : !front
        ? 'برو سمت خیابون، جلوی دیوار'
        : d <= 3.1
          ? 'کمی عقب برو'
          : d >= 14
            ? 'به دیوار نزدیک‌تر شو'
            : 'نشان خورشید رو وسط کادر بذار'
    if (hint.textContent !== msg) hint.textContent = msg
    frame.classList.toggle('ready', ready)
    take.disabled = !ready
  }
  function story(btn, canRide, closeEnough, unsafe, routeId) {
    const photo = q.step >= 3 && getPhoto()
    if (q.step >= 3 && photo) {
      const result = q.step === 4
      return (
        '<section class="newsprint"><div><b>صبحِ محله</b><span>' +
        (result ? (q.edition === 'paper' ? 'نسخهٔ امروز' : 'ویژه‌نامهٔ اهالی') : 'پیش‌نویس') +
        '</span></div><img src="' +
        photo +
        '" alt="عکس خودت از دیوار خورشید"><strong>' +
        headline(q, S.circle) +
        '</strong><p>' +
        (result
          ? q.edition === 'neighbors'
            ? 'عکس به دست اهالی رسید. نسخهٔ اصلی به کتابخانهٔ محله رفت.'
            : 'سایه گزارش رو چاپ کرد. نام شاهدها محرمانه موند.'
          : 'سایه می‌پرسه «عکس رو بدون اسم شاهدها چاپ کنیم یا فقط به دست اهالی برسونیم؟»') +
        '</p></section>' +
        (result
          ? btn('back', 'برگشت به شهر', 'Play', 'gold', num(q.earned) + ' تومان')
          : btn(
              'publish:paper',
              'چاپ بدون نام شاهدها',
              'Check',
              'gold',
              num(fare(q) + (S.circle.ending === 'peace' ? 3000 : 0)) + ' تومان',
            ) +
            btn('publish:neighbors', 'تحویل به اهالی محله', 'Users') +
            (closeEnough && !unsafe ? btn('pressCam', 'عکس دوباره', 'Camera') : ''))
      )
    }
    const line =
      q.step === 4
        ? 'گزارشت ثبت شده. ممنون که کنارم بودی.'
        : q.step >= 2
          ? 'از سمت خیابون، نشان خورشید روی دیوار رو توی کادر بگیر. با کشیدن روی تصویر دوربین رو بچرخون.'
          : q.step === 1 && isBike(S.vehicle)
            ? 'کنار ماشین منتظرم. با دکمهٔ فراخوان، برگرد به ماشین تا بریم غرب شهر.'
            : q.step === 1
              ? 'سمت غرب شهر برو. کنار دیوار خورشید توقف کن تا ازش عکس بگیریم.'
              : S.circle.state === 'defeated'
                ? 'می‌گن حلقه از هم پاشیده. پس این نشان تازه روی دیوار چیه؟ با ماشین می‌رسونیم غرب شهر؟'
                : 'روی یه دیوار توی غرب شهر نشان مهراد رو کشیدن. یه عکس برای گزارش می‌خوام. با ماشین می‌رسونیم؟'
    const progress = ['دکه', 'سفر', 'عکس']
      .map(
        (l, i) =>
          '<span class="' +
          (q.step > i ? 'found' : q.step === i ? 'current' : '') +
          '">' +
          l +
          '</span>',
      )
      .join('')
    const html =
      '<section class="sunfile reporter"><div class="speakerRow"><div class="speaker"></div><div><div class="caseTitle"><b>سایه • خبرنگار</b><small>صبحِ محله</small></div><p>«' +
      line +
      '»</p></div></div><div class="proof">' +
      progress +
      '</div></section>'
    if (q.step === 4) return html + btn('back', 'برگشت به شهر', 'Play', 'gold', num(q.earned) + ' تومان')
    let out =
      html +
      '<p>دستمزد پایه ۲۴٬۰۰۰ تومان و پاداش رانندگی سالم ' +
      num((3 - q.impacts) * 3000) +
      ' تومان است.</p>'
    if (q.step === 1 && isBike(S.vehicle) && !unsafe)
      return out + btn('swap', 'برگشت به ماشین', 'Car', 'gold')
    if (unsafe) out += '<p>بعد از رفع خطر برگرد.</p>'
    else if (!q.step && closeEnough && canRide)
      return out + btn('pickup', 'سایه رو سوار کن', 'Car', 'gold')
    else if (!q.step && closeEnough) out += '<p>با ماشین جلوی دکه توقف کن و دکمهٔ زرد رو بزن.</p>'
    else if (q.step >= 2 && closeEnough) return out + btn('pressCam', 'دوربین خبری', 'Camera', 'gold')
    return out + btn('route:' + routeId, 'مسیر ' + newsroom[Number(q.step > 0)].place, 'MapPin', 'gold')
  }
  function avoidCamera(eye) {
    if (dist(eye, reporter.position) < 2.85) flag.visible = false
    if (dist(eye, reporter.position) < 1.02) reporter.visible = false
    if (dist(eye, stand.position) < 1.79) stand.visible = false
  }
  return {
    update,
    story,
    lens,
    focus,
    capture,
    avoidCamera,
    board: () => {
      boarding = clamp(dist(p, desk) / 6.7, 0.45, 1.65)
    },
    get active() {
      return photoMode
    },
    get ready() {
      return ready
    },
  }
}
