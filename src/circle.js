import { sanctuaries as sites } from './networkRoads'
export const status = {
  scheme: 'جمع کردن پیروان',
  threaten: 'زیر نظر گرفتن تو',
  confront: 'رویارویی',
  retreat: 'پراکنده شدن',
  defeated: 'فروپاشی حلقه',
}
export function restoreCircle(raw = {}) {
  const safe = (n, m) => (Number.isFinite(n) && n >= 0 && n <= m ? n : 0)
  const state =
    typeof raw?.state === 'string' && Object.prototype.hasOwnProperty.call(status, raw.state)
      ? raw.state
      : 'scheme'
  return {
    state,
    private: raw?.private === true,
    ending: raw?.ending === 'peace' ? 'peace' : '',
    count: state === 'defeated' ? 0 : Math.floor(safe(raw?.count, 9)),
    elapsed: safe(raw?.elapsed, 180),
    delay: safe(raw?.delay, 110),
    history: ['assist', 'oppose', 'listen'].includes(raw?.history) ? raw.history : '',
    clues: Math.floor(safe(raw?.clues, 3)),
    warnings: Math.floor(safe(raw?.warnings, 99)),
  }
}
export function circleStep(c, dt, danger, distance) {
  if (c.state === 'defeated') return
  c.delay = Math.max(0, c.delay - dt)
  if (danger && distance < 19 && c.state !== 'retreat') {
    c.state = 'retreat'
    c.delay = 32
    c.count = Math.max(0, c.count - 1)
    c.elapsed = 0
    return 'مهراد دستور داد جمع پراکنده بشه.'
  }
  if (c.state === 'retreat') {
    if (c.delay || (danger && distance < 19)) return
    c.state = 'scheme'
  }
  if (distance < 7 && c.state === 'scheme') {
    c.state = 'threaten'
    c.warnings = Math.min(99, c.warnings + 1)
    return c.history === 'assist'
      ? 'مهراد • جای تو رو کنار خودم نگه داشتم.'
      : c.warnings === 1
        ? 'مهراد • دنبال کی می‌گردی؟'
        : 'مهراد • باز هم تو؟'
  }
  if (distance < 4.2) c.state = 'confront'
  else if (distance < 8 && c.state === 'confront') c.state = 'threaten'
  else if (distance > 9) c.state = 'scheme'
  if (c.state !== 'scheme' || c.delay || c.count >= 9) return
  c.elapsed += dt
  const wait =
    (c.count === 0 ? 16 : 34) + (c.history === 'oppose' ? 18 : c.history === 'assist' ? -8 : 0)
  if (c.elapsed >= wait) {
    c.elapsed = 0
    c.count++
    if (c.count % 3 === 1) return 'حلقهٔ خورشید • ' + sites[Math.floor(c.count / 3)].place + ' فعال شد'
  }
}
export function decide(c, action) {
  if (c.state !== 'confront' || c.delay > 0 || !['assist', 'oppose', 'listen'].includes(action))
    return false
  if ((action === 'listen' && c.clues !== 0) || (action === 'assist' && c.count === 9)) return false
  c.history = action
  c.elapsed = 0
  c.delay = 13
  if (action === 'assist') {
    c.count = Math.min(9, c.count + 1)
    return 'مهراد بهت اعتماد کرد. یک نفر به جمع پیوست.'
  }
  if (action === 'listen') {
    c.clues = Math.min(3, c.clues + 1)
    return 'ردّ ساعت مهراد • مانی رو کنار پل آبی پیدا کن'
  }
  c.count = Math.max(0, c.count - 2)
  c.delay = 45
  c.state = 'retreat'
  if (c.clues >= 3) {
    c.ending = 'peace'
    c.state = 'defeated'
    c.count = 0
    return 'مهراد • حتی خورشید هم غروب می‌کنه…'
  }
  return 'مهراد عقب کشید. تا ۴۵ ثانیه عضو تازه نمی‌گیره.'
}

export function evidence(c, site, action) {
  if (c.state === 'defeated' || c.clues !== site) return false
  if (site === 1 && ['private', 'signed'].includes(action)) {
    c.private = action === 'private'
    c.clues = 2
    return 'مُهر گل‌فروشی • لاله رو در شرق شهر پیدا کن'
  }
  if (site === 2 && action === 'page') {
    c.clues = 3
    return 'صفحهٔ گمشده پیدا شد • برگرد پیش مهراد'
  }
  return false
}
export const siteOpen = (c, i) => c.state !== 'defeated' && (i === 0 || c.clues >= i || c.count > 3 * i)
export const reward = (c) => (c.private ? 22000 : 18000)
export function records(c, site, line) {
  const labels = ['ساعت مهراد', 'رسید مُهردار', 'صفحهٔ دفتر']
  const title = ['مهراد • بنیان‌گذار حلقهٔ خورشید', 'مانی • ساعت‌ساز کنار پل', 'لاله • گل‌فروش محلهٔ شرق'][
    site
  ]
  const statusText = site ? 'شاهد' : status[c.state]
  const pips = labels
    .map(
      (v, i) =>
        '<span class="' +
        (c.clues > i ? 'found' : c.clues === i ? 'current' : '') +
        '">' +
        (c.clues > i ? '✓' : (i + 1).toLocaleString('fa-IR')) +
        ' ' +
        v +
        '</span>',
    )
    .join('')
  return (
    '<section class="sunfile"><div class="speakerRow"><div class="speaker" aria-hidden="true"></div><div><div class="caseTitle"><b>' +
    title +
    '</b><small>' +
    statusText +
    '　•　' +
    c.count.toLocaleString('fa-IR') +
    ' پیرو</small></div><p>«' +
    line +
    '»</p></div></div><div class="proof">' +
    pips +
    '</div></section>'
  )
}
