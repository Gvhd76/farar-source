import { state as S, dist, num, mixAngle } from './shared'
import { Batch, character, unlit } from './models'
import { sanctuaries as sites } from './networkRoads'
import { form } from './portraits'
const { cos, sin, PI } = Math
import { records, reward, siteOpen, circleStep } from './circle'
import { witnesses } from './witnesses'
function sign(scene, point) {
  const b = new Batch()
  for (let j = 0; j < 12; j++) {
    const a = (j * PI) / 6
    b.box(j % 2 ? 0xffbe38 : 0xffe6a8, sin(a) * 0.249, cos(a) * 0.249, 0, 0.033, 0.115, 0.033, 0, 0, -a)
  }
  b.ball(0xffcc46, 0, 0, 0, 0.333, 0.333, 0.077)
  const m = b.finish(scene, unlit, false)
  m.position.set(point.x, 2.52, point.z)
  return m
}
export function buildCircle(scene, player, civilians) {
  const c = S.circle
  const contacts = witnesses(scene, player, c)
  const actors = []
  function actor(i) {
    const leader = i < 0
    const site = leader ? 0 : Math.floor(i / 3),
      home = sites[site]
    const m = leader
      ? character(2, 0, false, 'cult')
      : character([4, 1, 0, 3, 2, 5][i % 6], 0, true, 'follower')
    m.visible = false
    const a = {
      m,
      site,
      role: leader ? 'mehrad' : 'follower',
      hp: leader ? 110 : 52,
      x: home.x,
      z: home.z,
      angle: PI,
      index: i,
      phase: 0,
    }
    if (!leader) {
      const sash = new Batch()
      for (const s of [-1, 1])
        sash.box(0xd09942, 0.09 * s, 1.346, -0.221, 0.023, 0.276, 0.012, 0, 0, -s * 0.55)
      sash.ball(0xffc857, 0, 1.218, -0.223, 0.08, 0.08, 0.034)
      sash.finish(m.userData.joints.spine)
    }
    if (leader) {
      const b = new Batch()
      form(b, 0x3c214f, [
        [0.632, 0.32, 0.214],
        [0.91, 0.261, 0.183],
        [1.26, 0.235, 0.205],
        [1.418, 0.298, 0.205],
        [1.493, 0.19, 0.177],
      ])
      for (const s of [-1, 1])
        b.box(0xd79c3a, s * 0.14, 1.365, -0.183, 0.04, 0.356, 0.025, 0, 0, -s * 0.55)
      b.ball(0xffc64a, 0, 1.223, -0.222, 0.104, 0.104, 0.053)
      for (let i = 0; i < 10; i++) {
        const a = (i * PI) / 5
        b.box(0xffce73, 0.074 * sin(a), 1.223 + 0.074 * cos(a), -0.223, 0.013, 0.032, 0.012, 0, 0, -a)
      }
      for (const s of [-1, 1]) {
        b.box(0xcc8f43, s * 0.022, 0.928, -0.219, 0.014, 0.565, 0.018)
        b.box(0x986c40, s * 0.14, 0.689, -0.19, 0.238, 0.024, 0.021, 0, s * 0.31)
      }
      b.finish(m.userData.joints.spine)
    }
    scene.add(m)
    actors.push(a)
    civilians.push(a)
  }
  actor(-1)
  const markers = sites.map((site) => sign(scene, site))
  const near = () => dist(player, actors[0]) < 4.2 && c.state === 'confront' && !actors[0].dead
  function update(dt, time, danger, notify) {
    if (actors[0].dead && c.state !== 'defeated') {
      c.state = 'defeated'
      c.count = 0
      notify('با شکست مهراد، حلقهٔ خورشید از هم پاشید.')
    }
    const alarm = actors.some((a) => a.m.visible && (a.flinch > 0 || (danger && dist(player, a) < 16)))
    const msg = circleStep(
      c,
      dt,
      alarm || danger,
      alarm ? Math.min(16, dist(player, actors[0])) : dist(player, actors[0]),
    )
    if (msg) notify(msg)
    contacts.update(dt, time, danger)
    for (let i = 0; i < markers.length; i++) {
      const m = markers[i]
      m.visible =
        c.state !== 'defeated' &&
        c.state !== 'retreat' &&
        (!i || (c.count > 3 * i && c.clues !== i)) &&
        dist(player, sites[i]) < 48
      m.rotation.y = time * 1.1
      m.position.y = 2.52 + 0.08 * sin(time * 3)
    }
    while (actors.length <= c.count) actor(actors.length - 1)
    for (const a of actors) {
      const { m, index: i, site } = a,
        leader = i < 0,
        home = sites[site]
      if (a.dead) {
        a.fall += dt
        m.rotation.z = Math.min(1.57, a.fall * 3)
        m.position.y = 0.03 + Math.min(0.24, a.fall * 0.55)
        m.visible = a.fall < 3
        if (!leader && a.fall > 3) {
          a.dead = false
          a.hp = 52
          a.fall = 0
          c.count = Math.max(0, c.count - 1)
          a.flinch = 0
          a.x = home.x + 3
          a.z = home.z
        }
        continue
      }
      a.flinch = Math.max(0, (a.flinch || 0) - dt * 2)
      const leaving = c.state === 'defeated' || c.state === 'retreat' || i >= c.count
      if ((leaving && !a.present) || dist(home, player) > 56) {
        m.visible = false
        continue
      }
      const angle = leader ? PI : (i % 3) * 2.094 + (site ? 0.84 : 0.55)
      const radius = leaving ? 3.46 : leader ? 0 : 1.75 + 0.16 * cos(time * 0.75 + i)
      const x = home.x + radius * sin(angle),
        z = home.z + radius * cos(angle)
      if (!a.present) {
        a.x = leader ? x : home.x + sin(angle) * 3.34
        a.z = leader ? z : home.z + cos(angle) * 3.34
      }
      a.present = true
      const d = Math.hypot(x - a.x, z - a.z),
        step = Math.min(dt * (leaving ? 3.6 : 1.28), d)
      if (leaving && d < 0.15) {
        m.visible = a.present = false
        continue
      }
      const walking = d > 0.127
      if (walking) {
        a.x += ((x - a.x) * step) / d
        a.z += ((z - a.z) * step) / d
        a.phase += step * 6
      }
      const focus = walking
        ? { x, z }
        : leader
          ? dist(player, a) < 8
            ? player
            : { x: a.x + sin(0.58 * time), z: a.z + 1 }
          : home
      a.angle = mixAngle(a.angle, Math.atan2(focus.x - a.x, a.z - focus.z), 1 - Math.exp(-dt * 8))
      m.visible = true
      m.position.set(a.x, 0.03, a.z)
      m.rotation.set(0, -a.angle, 0)
      m.userData.animate(a.phase, walking ? 0.68 : 0, false, 0, false, 0, -1, 0, 0, 0, time)
      if (leader)
        m.userData.joints.neck.userData.expression(
          c.state === 'retreat' ? 3 : c.clues === 3 ? 2 : c.history === 'assist' ? 1 : 0,
        )
      if (leader && !walking) {
        const { arms, elbows } = m.userData.joints
        arms[1].rotation.x = 0.64 + 0.29 * sin(time * 2.2)
        elbows[1].rotation.x = 1.36 + 0.45 * sin(time * 1.8)
      }
    }
  }
  function dossier(btn, canTalk, offset) {
    const quote =
      c.state === 'defeated'
        ? c.ending === 'peace'
          ? 'دفتر رو که دیدن، یکی‌یکی رفتن. دیگه کسی به جلسه نمیاد.'
          : 'از حلقه فقط نشان خورشید باقی مونده.'
        : c.state === 'retreat'
          ? 'تا وقتی اینجا امن نشده، کسی جمع نمی‌شه.'
          : c.clues === 3
            ? c.private
              ? 'هیچ اسمی روی رسید نیست. ولی این دست‌خط خودمه…'
              : 'مانی زیر رسید رو امضا کرده؟ فکر نمی‌کردم حرف بزنه.'
            : c.clues === 2
              ? 'مُهر لاله رو شناختی؟ گل‌فروش شرق شهر رو از کجا می‌شناسی؟'
              : c.clues === 1
                ? 'ساعت از سه جلوتر نمی‌رفت. بردمش پیش مانی، کنار پل آبی.'
                : c.history === 'assist'
                  ? 'قولت رو یادمه. به دوست‌هام گفتم می‌شه بهت اعتماد کرد.'
                  : c.history === 'oppose'
                    ? 'یادم نرفته کی جلسه رو به هم زد. این بار چی می‌خوای؟'
                    : 'همه می‌خوان دیده بشن. من فقط یه جا براشون نگه می‌دارم.'
    let html = records(c, 0, quote)
    if (c.state === 'defeated') return html + btn('back', 'برگشت به شهر', 'Play', 'gold')
    const next = c.clues % 3
    function route(i) {
      return btn(
        'route:' + (offset + i),
        'مسیر ' + sites[i].place,
        'MapPin',
        i === next ? 'gold' : '',
        num(dist(player, sites[i])) + ' متر',
      )
    }
    if (c.delay)
      html += '<p>تا گفت‌وگوی بعدی با مهراد ' + num(Math.ceil(c.delay)) + ' ثانیه در شهر بگذره.</p>'
    if (next) html += route(next)
    if (canTalk && near() && !c.delay) {
      if (!c.clues) html += btn('circle:listen', 'ردّ حرف‌هاش رو بگیر', 'MessageCircle', 'gold')
      if (c.clues === 3)
        html += btn(
          'circle:oppose',
          'مدارک رو نشون بده و حلقه رو منحل کن',
          'Shield',
          'gold',
          num(reward(c)) + ' تومان',
        )
      if (c.count < 9) html += btn('circle:assist', 'به جمعش کمک کن', 'Users')
      if (c.clues !== 3) html += btn('circle:oppose', 'جلسه رو به هم بزن', 'Shield')
    } else {
      if (!next) html += route(0)
      html +=
        '<p>پیاده به نشان ' +
        (next ? 'فیروزه‌ای شاهد' : 'خورشید در بوستان') +
        ' نزدیک شو و گفت‌وگو کن.</p>'
      sites.forEach((v, i) => {
        if (i !== next && siteOpen(c, i)) html += route(i)
      })
    }
    return html
  }
  return { near, update, dossier, actors, contacts }
}
