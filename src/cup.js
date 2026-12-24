import * as T from 'three'
import { $, num, icon, cars } from './shared'
import { Batch, unlit, automobile, disposeModel } from './models'
import { deck, slope } from './networkRoads'
import { courses } from './sprint'
const { sin, cos } = Math
const teal = 0x44ffdb,
  gold = 0xffc634,
  ink = 0x122238,
  coral = 0xff5634
export const cupColor = 0x1e9be8
const digits = (n) =>
  String(n)
    .padStart(2, '0')
    .replace(/[0-9]/g, (c) => '۰۱۲۳۴۵۶۷۸۹'[+c])
const clock = (ms) =>
  '<bdi dir="ltr">' +
  digits(Math.floor(ms / 60000)) +
  ':' +
  digits(Math.floor(ms / 1000) % 60) +
  '٫' +
  digits(Math.floor(ms / 10) % 100) +
  '</bdi>'
function preview(course) {
  const path = course.line
    .filter((q, i) => i % 3 === 0 || i === course.line.length - 1)
    .map((q) => q.x.toFixed(1) + ',' + q.z.toFixed(1))
    .join(' ')
  let roads = ''
  for (let i = -160; i <= 160; i += 80) roads += '<path d="M-180 ' + i + 'h400M' + i + ' -180v390"/>'
  return (
    '<div class="cupMap"><svg viewBox="' +
    (course === courses[0] ? '-75 -113 245 225' : '-45 -115 273 310') +
    '" aria-hidden="true"><g stroke="#365268" stroke-width="9">' +
    roads +
    '</g><g stroke-linecap="round" fill="none" stroke-linejoin="round"><polyline stroke="#081b2c" stroke-width="14" points="' +
    path +
    '"/><polyline stroke="#53f9dd" stroke-width="5.6" points="' +
    path +
    '"/></g>' +
    course.gates
      .map(
        (q, i) =>
          '<circle cx="' +
          q.x +
          '" cy="' +
          q.z +
          '" r="4.3" stroke="#152336" stroke-width="1.6" fill="' +
          (i === course.gates.length - 1 ? 'white' : '#ffce42') +
          '"/>',
      )
      .join('') +
    '<path d="M8 -88L27 -80L8 -72L12 -80Z" fill="#fff" stroke="#162b39" stroke-width="1.4"/><path d="M0 -55 v-20h-17v12H0" stroke="#f6f7f9" stroke-width="2" fill="#f3f5ff"/></svg><div>' +
    num(course.total) +
    ' متر　•　' +
    num(course.turns.length) +
    ' پیچ　•　' +
    num(course.gates.length) +
    ' دروازه</div></div>'
  )
}
export function cupMenu(ui, cup) {
  const c = courses[cup.course],
    index = cup.course * 2 + Number(cup.bike)
  function choose(key, values, selected) {
    return (
      '<div class="cupOptions">' +
      values
        .map(
          (label, i) =>
            '<button data-act="' +
            key +
            ':' +
            i +
            '" aria-pressed="' +
            (i === selected) +
            '">' +
            label +
            '</button>',
        )
        .join('') +
      '</div>'
    )
  }
  ui.modal(
    'cup',
    'رقابت با آرین',
    '<div class="cupGrid"><section>' +
      choose(
        'course',
        courses.map((q) => q.name),
        cup.course,
      ) +
      choose('mount', [icon('Car') + ' پژو ۴۰۵', icon('Motorbike') + ' موتور سنگین'], +cup.bike) +
      '<button class="assist" data-act="assist" aria-pressed="' +
      cup.assist +
      '"><i></i>ترمز کمکی سر پیچ</button>' +
      '<div class="cupBest">بهترین زمان <b>' +
      (cup.best[index] ? clock(cup.best[index]) : 'هنوز ثبت نشده') +
      '</b></div>' +
      '<div class="cupBest">جایزهٔ اول <b>' +
      num(c.purse) +
      ' تومان</b></div>' +
      ui.btn('startCup', 'شروع مسابقه', 'Flag', 'gold') +
      '</section><section>' +
      preview(c) +
      '<div class="cupNote">سطح آرین ' +
      num(cup.form[index] + 1) +
      ' از ۵　•　' +
      num(cup.wins) +
      ' برد</div></section></div>' +
      '<div class="cupHelp">وسیله قرضیه. از دروازه‌ها به‌ترتیب رد شو. هر بازگشت به مسیر ۳ ثانیه زمان می‌بره.</div>',
    'cupPanel',
  )
}
export function cupResult(ui, r, result) {
  const name = result?.won ? 'اول شدی!' : result ? 'دوم شدی' : 'وقت تموم شد'
  ui.modal(
    'podium',
    name,
    '<div class="cupFinish">' +
      icon('Flag') +
      ' ' +
      r.course.name +
      '　•　' +
      cars[r.id] +
      '</div>' +
      (result
        ? '<div class="cupBest">زمان تو <b>' +
          clock(result.record) +
          '</b></div>' +
          '<div class="cupBest">آرین <b>' +
          (r.rival.time ? clock(r.rival.time * 1000) : 'هنوز به خط پایان نرسیده') +
          '</b></div>' +
          '<div class="cupBest">جایزه' +
          (result.better ? ' • رکورد جدید' : '') +
          '<b>' +
          num(result.prize) +
          ' تومان</b></div>'
        : '<p>از نقشه و فلش‌های روی آسفالت کمک بگیر. اگه پیچ رو رد کردی، دکمهٔ بازگشت تو رو به آخرین دروازه می‌بره.</p>') +
      '<div class="grid">' +
      ui.btn('startCup', 'تلاش دوباره', 'RotateCcw', 'gold') +
      ui.btn('cup', 'تغییر مسیر', 'Map') +
      '</div>' +
      ui.btn('back', 'برگشت به شهر', 'Play'),
    'podium',
  )
}
function arch(parent, finish) {
  const b = new Batch(),
    lit = finish ? teal : gold
  for (const x of [-6.91, 6.91]) {
    b.box(ink, x, 2.38, 0, 0.36, 4.76, 0.43)
    b.box(lit, x, 2.41, 0.234, 0.19, 4.61, 0.043)
    b.box(lit, x, 2.41, -0.234, 0.19, 4.61, 0.043)
    for (let j = 0; j < 4; j++) b.box(j % 2 ? 0xf7f6ec : ink, x, 0.18 + j * 0.32, 0, 0.67, 0.316, 0.66)
    for (let j = 0; j < 3; j++) {
      const y = 2.15 + j * 0.78,
        s = Math.sign(x)
      for (const k of [-1, 1])
        b.box(lit, x - s * 0.61, y + k * 0.154, 0.175, 0.589, 0.113, 0.11, 0, 0, s * k * 0.618)
    }
  }
  b.box(ink, 0, 4.82, 0, 14.18, 0.54, 0.42)
  b.box(lit, 0, 4.54, 0, 14.24, 0.088, 0.47)
  if (finish) {
    for (let i = 0; i < 42; i++)
      for (let j = 0; j < 2; j++)
        b.box(
          (i + j) % 2 ? 0xffffff : ink,
          (i - 20.5) * 0.331,
          4.69 + j * 0.282,
          0.224,
          0.333,
          0.285,
          0.032,
        )
  } else {
    for (let i = -3; i <= 3; i++) b.box(lit, i * 0.38, 4.817, 0.231, 0.179, 0.379, 0.03, 0, 0, -0.39)
  }
  return b.finish(parent, unlit, false)
}
function position(m, q, h = 0.03) {
  m.position.set(q.x, deck(q.x, q.z) + h, q.z)
  m.rotation.set(slope(q.x, q.z, q.yaw), -q.yaw, 0, 'YXZ')
}
export function cupScene(scene, r, multiplayer = false) {
  const root = new T.Group(),
    c = r.course,
    a = r.rival
  scene.add(root)
  a.m = automobile(8, 0xff5524, false, true)
  root.add(a.m)
  const decoration = new Batch()
  decoration.box(ink, 0, 1.21, 2.083, 1.76, 0.081, 0.271)
  for (const x of [-0.566, 0.566]) {
    decoration.box(ink, x, 1.105, 2.093, 0.055, 0.201, 0.137)
    decoration.box(0xfffffa, x, 1.214, 2.088, 0.057, 0.086, 0.275)
  }
  decoration.finish(a.m, undefined, false)
  const road = new Batch()
  const last = c.gates.at(-1)
  // Flat direction marks follow the bridge deck. Alternating thin lines show the braking zone.
  for (let s = 5; s < c.total - 5; s += 7.6) {
    const q = c.at(s),
      turn = c.turns.find((t) => t.end > s)
    const col = turn && turn.start - s < 16 ? gold : multiplayer ? 0xeeeeff : teal
    for (const k of [-1, 1]) {
      const point = (lane, forward) => {
        const x = q.x + cos(q.yaw) * k * lane + sin(q.yaw) * forward,
          z = q.z + sin(q.yaw) * k * lane - cos(q.yaw) * forward
        return [x, deck(x, z) + 0.074, z]
      }
      road.face(col, point(0, 0.61), point(1, -0.05), point(1, -0.465), point(0, 0.195), k > 0)
    }
  }
  for (const v of [c.at(0), last]) {
    for (let i = -12; i < 12; i++)
      for (let j = 0; j < 2; j++) {
        const q = c.at(v.s, (i + 0.5) * 0.56)
        road.box(
          (i + j) % 2 ? 0xffffff : ink,
          q.x + sin(q.yaw) * j * 0.55,
          deck(q.x, q.z) + 0.058,
          q.z - cos(q.yaw) * j * 0.55,
          0.556,
          0.022,
          0.552,
          0,
          -q.yaw,
        )
      }
  }
  for (const t of c.turns) {
    for (let i = 0; i < 4; i++) {
      const q = c.at(t.start + ((i + 1) * (t.end - t.start)) / 5, -5.95 * t.sign)
      const x = q.x,
        z = q.z
      road.box(ink, x, 0.86, z, 0.99, 1.41, 0.19, 0, -q.yaw - t.sign * 0.56)
      for (const k of [-1, 1])
        road.box(
          gold,
          x - 0.14 * sin(q.yaw),
          0.88 + k * 0.21,
          z + 0.14 * cos(q.yaw),
          0.755,
          0.17,
          0.19,
          0,
          -q.yaw - t.sign * 0.56,
          -k * t.sign * 0.69,
        )
    }
  }
  road.finish(root, unlit, false)
  const gate = arch(root, false),
    finish = arch(root, true)
  position(finish, last)
  const marker = new Batch()
  for (const k of [-1, 1]) marker.box(coral, k * 0.252, 2.51, 0, 0.684, 0.137, 0.14, 0, 0, k * 0.642)
  const tag = marker.finish(root, unlit, false)
  let prev = 0
  function update(p) {
    position(a.m, a)
    const wheelTravel = a.s + (a.time == null ? 0 : Math.min(10, (r.elapsed - a.time) * 10))
    a.m.userData.roll(wheelTravel - prev, a.steer || 0, a.braking)
    prev = wheelTravel
    tag.position.copy(a.m.position)
    tag.rotation.y = -p.yaw
    tag.visible = a.time == null && Math.hypot(a.x - p.x, a.z - p.z) < 74
    if (multiplayer) a.m.visible = tag.visible = false
    gate.visible = r.step < c.gates.length - 1
    if (gate.visible) position(gate, c.gates[r.step])
  }
  update(r.start)
  return { root, update, remove: () => disposeModel(root) }
}
export function scoreboard(r) {
  const box = $('#cupTime'),
    count = $('#cupCount'),
    guide = $('#cupGuide')
  const c = r.course,
    d = r.progress - r.rival.s
  const left = r.limit - r.elapsed
  const timer = clock((left < 12 ? left : r.elapsed) * 1000)
  const score =
    '<em>' +
    (d >= 0 ? 'اول' : 'دوم') +
    '</em><span>' +
    num(r.step) +
    ' از ' +
    num(c.gates.length) +
    '</span><strong' +
    (left < 12 ? ' class="urgent"' : '') +
    '>' +
    timer +
    '</strong>'
  if (box._score !== score) {
    box._score = score
    box.innerHTML = score
  }
  const value =
    r.countdown > 0
      ? num(Math.ceil(r.countdown))
      : r.recovery > 0
        ? num(Math.ceil(r.recovery))
        : r.elapsed < 0.65
          ? 'برو!'
          : ''
  if (count.textContent !== value) count.textContent = value
  const turn = c.turns.find((t) => t.end > r.progress),
    gap = turn ? turn.start - r.progress : Infinity
  const hint =
    r.recovery > 0
      ? 'بازگشت به مسیر'
      : r.wrong
        ? 'مسیر رو گم کردی؟ دکمهٔ بازگشت'
        : gap < 36
          ? (turn.sign > 0 ? 'پیچ راست ↱' : '↰ پیچ چپ') + (gap > 1 ? ' • ' + num(gap) + ' متر' : '')
          : r.rival.time
            ? 'آرین رسید • تا پایان ادامه بده'
            : r.step === c.gates.length - 1
              ? 'خط پایان'
              : r.stationary > 3
                ? 'برای حرکت گاز رو نگه دار'
                : ''
  if (guide.textContent !== hint) guide.textContent = hint
  guide.classList.toggle('warn', r.wrong || gap < 16)
}
