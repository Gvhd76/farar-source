import { chapters, clans, task, progress, contract } from './casebook'
import { state as S, num, toast, dist, icon, isBike } from './shared'
import { places } from './atlas'
import { territories } from './networkRoads'
import { tone } from './audio'

const maskBadge = `<svg class="caseArt" viewBox="0 0 124 110" aria-hidden="true">
<circle cx="61" cy="55" r="48" fill="#221d35" stroke="#fdd57b" stroke-width="1.5" stroke-dasharray="3 5"/>
<g transform="rotate(-10 61 53)">
<path d="M25 67 19 52 24 30 39 25 48 53z" fill="#fcb332"/><path d="m85 19 17 10 5 19-9 17-17-20z" fill="#ec395e"/>
<path d="m35 32 28-11 27 13-2 29-8 15-17 13-19-11-8-19z" fill="#fff1cd"/>
<path d="m63 21 27 13-2 29-8 15-17 13z" fill="#d6b3a5"/>
<path d="m48 33 8 14-7 12-7-13zm28 0 8 13-8 13-7-12z" fill="#352441"/>
<path d="m45 45 9 2-6 2zm27 2 9-2-4 4z" fill="#5cf1df"/>
<path d="M44 62 Q62 76 81 62 Q64 91 44 62" fill="#bc2244"/>
<circle cx="62" cy="56" r="7" fill="#ef3554"/><circle cx="60" cy="53" r="2" fill="#ffb5a2"/>
<path d="m37 30 11-2 1-19 28 3 2 16 11 2v4H37z" fill="#14192c" stroke="#f5b859" stroke-width="2"/>
<path d="M48 22h30v5H48z" fill="#ffba45"/><path d="M62 88 47 83l-1 14 16-5 16 5-1-14z" fill="#1ddfc9"/></g></svg>`
const rank = (n) => (n >= 6 ? 'محرم راز' : n >= 3 ? 'معتمد' : n ? 'آشنا' : 'تازه‌وارد')
export function story(ui, battle, p, persist, clearRoute) {
  const { btn, modal, close } = ui,
    b = S.book
  function page(title, line, buttons, tag, kind = '') {
    modal(
      'chapters',
      title,
      '<article class="nightCard ' +
        kind +
        '">' +
        (kind ? '' : maskBadge) +
        '<header>' +
        icon(kind ? 'Users' : 'Moon') +
        tag +
        '</header><p>' +
        line +
        '</p></article>' +
        buttons,
      'nightBook',
    )
  }
  const step = () => task(b)?.path[b.job.step]
  function goal() {
    const t = step()
    if (!t) return null
    const to = t[0] === -1 ? battle.mask.position : places[t[0]]
    return { x: to.x, z: to.z, place: t[1] }
  }
  function contact() {
    return territories
      .slice(0, 3)
      .findIndex(
        (zone) =>
          battle.district.nearby === zone &&
          !battle.district.active &&
          dist(zone, p) < 9 &&
          battle.foes.some((a) => a.faction === zone && !a.dead && dist(a, p) < 8),
      )
  }
  function journal() {
    const current = task(b),
      c = current || chapters[b.chapter]
    const rows = clans
      .map((f, i) =>
        btn('visitClan:' + i, f.title, 'MapPin', '', rank(b.rep[i]) + ' • ' + num(b.rep[i])),
      )
      .join('')
    const contractInfo = S.bounty
      ? 'جایزه‌بگیرها نشونت کردن. حتی بعد از پایان تعقیب، با دیدنت حمله می‌کنن.'
      : 'با رسیدن به شش ستاره، جایزه‌بگیرها برای همیشه دنبالت می‌مونن.'
    page(
      c?.title || 'پایان پرونده',
      c?.line || 'گزارش سایه منتشر شد. مأموریت‌های محلی هنوز ادامه دارن.',
      (current
        ? btn('back', step()[1], 'Navigation', 'gold', num(dist(p, goal())) + ' متر') +
          btn('dropJob', 'لغو مأموریت', 'X')
        : c
          ? btn(
              'acceptJob:0',
              'شروع فصل ' + num(b.chapter + 1),
              'Play',
              'gold',
              num(c.reward) + ' تومان',
            )
          : '') +
        '<div class="clanList"><b>اعتبار محله‌ها</b><small>برای کار، کنار اعضای گروه پیاده شو. هر تحویل موفق یک امتیاز اعتبار می‌دهد.</small>' +
        rows +
        '<small>' +
        contractInfo +
        '</small></div>',
      current
        ? 'مرحلهٔ ' + num(b.job.step + 1) + ' از ' + num(c.path.length)
        : 'پروندهٔ ماسک خندان  •  ' + num(b.chapter) + ' از ' + num(chapters.length),
    )
  }
  function offer(i) {
    const c = contract(b, i)
    page(
      c.title,
      c.line,
      btn('acceptJob:' + (i + 1), 'قبول کار', 'Check', 'gold', num(c.reward) + ' تومان') +
        btn('back', 'بعداً میام', 'ChevronLeft'),
      clans[i].title + ' • ' + rank(b.rep[i]) + ' • ' + num(b.rep[i]),
      'crew',
    )
  }
  function nearby(driving) {
    const t = step()
    if (!t) {
      const id = contact()
      return !S.mission && !driving && id >= 0 ? 'کار برای ' + clans[id].contact : ''
    }
    if (dist(p, goal()) > (t[0] === -1 ? 16 : t[0] >= 19 ? 9 : 6.5)) return ''
    if (driving && !t[2]) return 'پیاده شو • ' + t[1]
    if (t[2] && (!driving || isBike(S.vehicle))) return 'با ماشین بیا'
    return t[1]
  }
  function use(driving, speed) {
    const t = step()
    if (!t) return offer(contact())
    if (t[2]) {
      if (!driving || isBike(S.vehicle)) return toast('برای این قسمت با ماشین بیا')
      if (Math.abs(speed) > 2.7) return toast('سرعت رو کم کن و کنار علامت توقف کن')
    } else if (driving) return toast('پیاده شو تا ادامه بدی')
    if (t[0] === -1 && !battle.mask.canRecord()) return toast('دید مستقیم به دلقک لازم داری')
    if (t[0] >= 19 && contact() !== t[0] - 19) return toast('وقتی اوضاع آروم شد کنار گروه بیا')
    const id = b.job.id,
      done = progress(b)
    if (!done) {
      persist()
      toast(t[1] + ' ✓  •  ' + step()[1], 3500)
      tone(780, 0.12, 0.13)
      return
    }
    S.wallet += done.reward
    S.count++
    persist()
    tone(740, 0.32, 0.19, 'sine', 1120)
    page(
      done.title,
      done.end,
      btn('back', 'برگشت به شهر', 'Play', 'gold') +
        btn('chapters', id ? 'اعتبار محله‌ها' : 'ادامهٔ داستان', 'Moon'),
      '+' +
        num(done.reward) +
        ' تومان' +
        (id ? '  •  اعتبار ' + num(b.rep[id - 1]) + '  •  ' + rank(b.rep[id - 1]) : '  •  فصل کامل شد'),
      id ? 'crew' : '',
    )
  }
  function action(key, value, driving) {
    if (key === 'chapters') journal()
    else if (key === 'dropJob') {
      b.job = null
      persist()
      journal()
    } else if (key === 'acceptJob' || key === 'visitClan') {
      if (b.job || S.mission) {
        toast('اول مأموریت فعلی رو تمام یا لغو کن')
        return true
      }
      if (key === 'visitClan') {
        clearRoute(19 + Number(value))
        persist()
        close()
        return true
      }
      const id = Number(value)
      if (id === 0 ? !chapters[b.chapter] : !clans[id - 1] || driving || contact() !== id - 1) {
        toast('کنار اعضای گروه برو')
        return true
      }
      b.job = { id, step: 0 }
      clearRoute(-1)
      persist()
      close()
      toast(step()[1], 3000)
    } else return false
    return true
  }
  return { goal, nearby, use, action }
}
