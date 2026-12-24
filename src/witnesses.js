import { state as S, dist, mixAngle, num } from './shared'
import { Batch, character, unlit } from './models'
import { sanctuaries as sites } from './networkRoads'
import { records, siteOpen } from './circle'
const { sin, cos, PI } = Math

function stall(scene, florist) {
  const b = new Batch(),
    wood = 0x9d5533,
    gold = 0xfcc46a,
    green = 0x328671
  for (const s of [-1, 1]) {
    b.box(wood, 0.51 * s, 0.403, 0, 0.083, 0.814, 0.14)
    b.box(0x724a3a, 0.51 * s, 0.066, 0, 0.099, 0.085, 0.671)
  }
  b.box(wood, 0, 0.64, 0, 1.31, 0.349, 0.507)
  b.box(florist ? green : 0x203755, 0, 0.64, 0.26, 1.18, 0.251, 0.022)
  b.box(0xe4aa74, 0, 0.81, 0, 1.38, 0.059, 0.61)
  for (const s of [-1, 1]) b.box(gold, s * 0.43, 0.636, 0.277, 0.169, 0.026, 0.008)
  b.box(gold, 0, 0.64, 0.277, 0.103, 0.103, 0.012, 0, 0, 0.785)
  if (florist) {
    for (let i = 0; i < 3; i++) {
      const x = (i - 1) * 0.417
      b.part('taper', i === 1 ? 0x317d87 : 0xbb6342, x, 0.977, 0, 0.323, 0.318, 0.323, PI)
      b.part('round', 0xfadba8, x, 1.084, 0, 0.329, 0.037, 0.329)
      for (let j = 0; j < 7; j++) {
        const a = j * 2.39,
          h = 1.28 + 0.063 * cos(a * 3 + i),
          xx = x + 0.129 * cos(a),
          z = 0.126 * sin(a)
        b.box(0x398059, xx, 1.17, z, 0.022, 0.28, 0.022, 0, 0, 0.12 * cos(a))
        b.ball([0xee536b, 0xffcf5a, 0xfff0cc][i], xx, h, z, 0.146, 0.119, 0.133)
        b.ball(0xeb963f, xx, h + 0.023, z + 0.05, 0.064, 0.037, 0.062)
      }
    }
  } else {
    b.box(0x542a22, 0, 0.942, 0, 0.604, 0.193, 0.173)
    for (const [color, z, r] of [
      [0x562e2a, 0, 0.754],
      [gold, 0.059, 0.707],
      [0xffefcf, 0.081, 0.651],
    ])
      b.part('round', color, 0, 1.28, z, r, 0.082, r, PI / 2)
    for (let j = 0; j < 12; j++) {
      const a = (j * PI) / 6
      b.box(
        0x5c362a,
        0.268 * sin(a),
        1.28 + 0.268 * cos(a),
        0.131,
        0.02,
        j % 3 === 0 ? 0.077 : 0.042,
        0.019,
        0,
        0,
        -a,
      )
    }
    b.box(0x1e3448, 0, 1.39, 0.141, 0.02, 0.22, 0.02)
    b.box(0x1e3448, 0.079, 1.28, 0.14, 0.164, 0.027, 0.02)
    b.ball(gold, 0, 1.28, 0.155, 0.069, 0.069, 0.029)
    for (const s of [-1, 1]) b.box(0x2b5269, 0.48 * s, 0.915, 0, 0.193, 0.164, 0.224)
  }
  const m = b.finish(scene)
  m.position.set(sites[florist ? 2 : 1].x - 1.026, 0.03, sites[florist ? 2 : 1].z + 0.541)
  return m
}
function symbol(scene) {
  const b = new Batch()
  b.box(0x52ecd8, 0, 0, 0, 0.425, 0.425, 0.067, 0, 0, PI / 4)
  b.box(0x142440, 0, 0.045, 0, 0.061, 0.17, 0.082)
  b.box(0x142440, 0, -0.091, 0, 0.062, 0.054, 0.084)
  return b.finish(scene, unlit, false)
}
export function witnesses(scene, p, c) {
  const witnesses = [1, 2].map((i) => {
    const v = sites[i]
    const m = i === 1 ? character(1, 2, false, 'maker') : character(4, 4, false, 'florist')
    scene.add(m)
    const w = {
      m,
      site: i,
      x: v.x + 0.25,
      z: v.z + 0.144,
      angle: PI,
      stand: stall(scene, i === 2),
      icon: symbol(scene),
      scare: 0,
    }
    m.visible = w.stand.visible = w.icon.visible = false
    return w
  })
  function update(dt, t, danger) {
    for (const w of witnesses) {
      const i = w.site,
        v = sites[i],
        d = dist(w, p)
      w.stand.visible = siteOpen(c, i) && d < 48
      w.m.visible = w.stand.visible && d < 35
      w.icon.visible = w.m.visible && c.clues === i && d < 32
      w.scare = danger && d < 15 ? 5 : Math.max(0, w.scare - dt)
      if (!w.m.visible) continue
      const x = v.x + (w.scare ? 1.79 : 0.25),
        z = v.z + (w.scare ? -2.4 : 0.144)
      const delta = Math.hypot(x - w.x, z - w.z),
        walk = delta > 0.05
      const k = walk ? Math.min(1, (dt * (w.scare ? 3.7 : 1.55)) / delta) : 0
      w.x += (x - w.x) * k
      w.z += (z - w.z) * k
      const look = walk ? { x, z } : d < 6 ? p : w.stand.position
      w.angle = mixAngle(w.angle, Math.atan2(look.x - w.x, w.z - look.z), 1 - Math.exp(-7 * dt))
      w.m.position.set(w.x, 0.03, w.z)
      w.m.rotation.y = -w.angle
      w.m.userData.animate(
        t * (w.scare ? 12 : 8),
        walk ? (w.scare ? 1 : 0.64) : 0,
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
      w.m.userData.joints.neck.userData.expression(w.scare ? 3 : c.clues > i || i === 2 ? 1 : 0)
      if (!walk) {
        const { arms, elbows } = w.m.userData.joints
        arms[0].rotation.x = 0.32 + 0.1 * sin(t * 2)
        elbows[0].rotation.x = d < 6 ? 1.28 + 0.25 * sin(t * 3) : 0.75
      }
      w.icon.visible &&= !w.scare
      w.icon.position.set(w.x, 2.38 + 0.06 * sin(t * 3), w.z)
      w.icon.rotation.y = Math.atan2(p.x - w.x, p.z - w.z)
    }
  }
  const near = () =>
    witnesses.find((w) => w.m.visible && !w.scare && dist(w, p) < 4.25 && siteOpen(c, w.site))?.site || 0
  function story(i, btn, offset, armed) {
    const current = c.clues === i
    const greet =
      i === 1
        ? 'ساعت مهراد روی سه ایستاده بود. لای قابش یه رسید پیدا کردم. مُهر گل‌فروشی لاله روشه. می‌شه اسمم پیش خودت بمونه؟'
        : 'این رسید مال همون روزه. دفتر رو لای گلدون‌ها جا گذاشتن. این صفحه نشون می‌ده پول محله کجا رفته.'
    const known = c.clues > i
    const quote = known
      ? i === 1
        ? c.private
          ? 'ممنون که اسمم رو جایی نبردی.'
          : 'امضام پای رسید هست. هنوز سر حرفم هستم.'
        : 'برگه رو پیش خودت نگه دار. وقتشه برگردی بوستان.'
      : !current
        ? 'اول برو بوستان و از مهراد دربارهٔ دفتر بپرس.'
        : armed
          ? 'با این وضع نمی‌تونم حرف بزنم. اول سلاحت رو کنار بذار.'
          : greet
    let html = records(c, i, quote)
    if (current) {
      if (armed) return html + btn('safeTalk', 'سلاح رو غلاف کن', 'Hand', 'gold')
      if (i === 1)
        return (
          html +
          btn('evidence:private', 'رسید رو بدون اسم مانی بگیر', 'Shield', 'gold') +
          btn('evidence:signed', 'از مانی رسید امضاشده بخواه', 'Check')
        )
      return html + btn('evidence:page', 'صفحهٔ گمشده رو بگیر', 'Check', 'gold')
    }
    const next = c.clues % 3
    return (
      html +
      btn(
        'route:' + (offset + next),
        'مسیر ' + sites[next].place,
        'MapPin',
        'gold',
        num(dist(p, sites[next])) + ' متر',
      )
    )
  }
  return { update, near, story }
}
