import { leftHalf, thumb, showThumb } from './thumb'
import { legacyQuick } from './socialText'
import { $, state as S, num, names, icon, clamp, toast } from './shared'
import { crew } from './room'
import { arms } from './arms'
import { tone, mechanism } from './audio'
import {
  match,
  join,
  begin,
  command,
  advance,
  guns,
  cameraAt,
  clear,
  fits,
  control,
} from '../relay/worker/match'
import { playerName, stage } from './roofStage'

const note = {
  update: 'نسخهٔ جدید بازی رو باز کن.',
  capacity: 'چهار جای مبارزه پر شده.',
  playing: 'این دور شروع شده. برای دور بعد دوباره بیا.',
  gone: 'از اتاق خارج شدی.',
  closed: 'این مسابقه بسته شد.',
  wait: 'منتظر نفر دوم بمون.',
  host: 'میزبان مسابقه رو شروع می‌کنه.',
}
const describe = (e) => note[e.message] || 'ارتباط برقرار نشد. دوباره امتحان کن.'
function rival(state) {
  const [human, bot] = state.players
  let next = state.start + 1800,
    decision = 0,
    seq = 0,
    aim = null,
    turn = 1,
    shots = 0,
    goal = null
  return (now) => {
    if (now < state.start || state.phase !== 'play' || !bot.hp || !human.hp) return ''
    const dx = human.x - bot.x,
      dz = human.z - bot.z,
      d = Math.hypot(dx, dz) || 0.01
    bot.yaw = Math.atan2(dx, -dz)
    const sight = clear(bot, human)
    if (!sight && aim) {
      aim = null
      next = now + 570
    }
    if (aim) {
      bot.vx = bot.vz = 0
      if (now < next) return 'آرین نشونه گرفته • پناه بگیر'
      const origin = cameraAt(bot),
        off = (Math.random() - 0.5) * (now - state.start > 20000 ? 1.12 : 1.55)
      const ray = [aim.x - origin.x - (off * dz) / d, 1.18 - origin.y, aim.z - origin.z + (off * dx) / d]
      command(
        state,
        bot,
        { action: 'fire', seq: ++seq, ray: ray.map((k) => k / Math.hypot(...ray)) },
        now,
      )
      aim = null
      shots++
      next = now + 920 + Math.random() * 800
      decision = 0
    }
    if (now >= next && sight) {
      if (bot.guardReady <= now && bot.hp <= 69 && bot.hurt > now - 1800) {
        command(state, bot, { action: 'guard', seq: ++seq }, now)
        turn = -turn
        next = now + 1420
        decision = 0
      } else if (!bot.refill) {
        const weapon = d < 6 ? 2 : shots > 3 ? 1 : 0
        if (weapon !== bot.gun) command(state, bot, { action: 'swap', gun: weapon, seq: ++seq }, now)
        aim = { x: human.x, z: human.z }
        bot.vx = bot.vz = 0
        next = now + (now - state.start > 17500 ? 630 : 890)
        return 'آرین نشونه گرفته • جابه‌جا شو'
      }
    }
    if (now >= decision) {
      if (sight) {
        if (Math.random() < 0.36) turn = -turn
        const reach = d > 11 ? 0.76 : d < 5 ? -0.44 : 0.07
        goal = {
          x: bot.x + (reach * dx) / d - (turn * 0.46 * dz) / d,
          z: bot.z + (reach * dz) / d + (turn * 0.46 * dx) / d,
        }
        decision = now + 620
      } else {
        // Search around real obstacles instead of firing through them.
        const queue = [{ x: Math.round(bot.x), z: Math.round(bot.z) }],
          seen = new Set()
        let found
        for (let i = 0; i < queue.length && i < 900; i++) {
          const cell = queue[i]
          if (cell.first && clear(cell, human) && Math.hypot(cell.x - human.x, cell.z - human.z) < 18) {
            found = cell.first
            break
          }
          for (const [u, v] of [
            [1, 0],
            [0, 1],
            [-1, 0],
            [0, -1],
          ]) {
            const x = cell.x + u,
              z = cell.z + v,
              k = x + z * 40
            if (seen.has(k) || !fits(x, z, 0.44)) continue
            seen.add(k)
            queue.push({ x, z, first: cell.first || { x, z } })
          }
        }
        goal = found || human
        decision = now + 305
      }
      const a = goal.x - bot.x,
        b = goal.z - bot.z,
        length = Math.hypot(a, b) || 1
      const scale = sight ? Math.min(length, 0.88) : 0.8
      bot.vx = (scale * a) / length
      bot.vz = (scale * b) / length
      if (!fits(bot.x + bot.vx * 0.6, bot.z + bot.vz * 0.6)) {
        turn = -turn
        bot.vx = (-dz / d) * 0.62 * turn
        bot.vz = (dx / d) * 0.62 * turn
      }
    }
    return bot.blocked > now ? 'آرین دفاع کرده' : ''
  }
}

export function rooftop({ modal, btn, close, enterLandscape }) {
  let session,
    joining = false
  function menu() {
    if (session || joining) return
    const room = crew.active
    const duel = room
      ? btn(
          'enterRoof',
          crew.roof?.phase === 'lobby' ? 'پیوستن به مبارزه' : 'مبارزه با دوستان',
          'Users',
          'gold',
        )
      : btn('online', 'ساخت یا ورود به اتاق', 'Users', 'duelEntry')
    modal(
      'roof',
      'مبارزه',
      '<section class="roofIntro"><div><b>بارانداز • آخرین بازمانده</b><p>تا ۷۰ ثانیه دوام بیار. اگه چند نفر موندن، سلامت بیشتر برنده می‌شه. بعدش تعداد حذف‌ها و آسیب واردشده حساب می‌شه.</p>' +
        '<p>با جوی‌استیک حرکت کن، با کشیدن سمت راست بچرخ و پشت کانتینرها سنگر بگیر. برای نشانه‌گیری روی هدف بزن و دکمهٔ زرد رو نگه دار.</p></div>' +
        '<div><strong>' +
        (room ? 'اتاق دوستان • ۲ تا ۴ نفر' : 'تنها بازی می‌کنی؟') +
        '</strong>' +
        btn('botRoof', 'مبارزه با آرین', 'Crosshair', room ? 'duelEntry' : 'gold') +
        duel +
        '<small id="roofStatus">' +
        (room
          ? 'همه از «مبارزه» وارد بشن. نفر اول شروع رو می‌زنه.'
          : 'مبارزه روی پول و مهمات شهر اثری نداره.') +
        '</small></div></section>',
      'roofMenu',
    )
  }
  async function start(solo) {
    if (joining || session) return
    if (!solo && !crew.active) return
    joining = true
    if (matchMedia('(pointer:coarse)').matches && !document.fullscreenElement) enterLandscape()
    const msg = $('#roofStatus')
    msg.textContent = 'آماده‌سازی بام…'
    try {
      await document.fonts.ready
      let data
      if (solo) {
        const t = Date.now(),
          state = match('solo')
        join(state, 'local', S.avatar, S.outfit, t)
        join(state, 'bot', S.avatar === 1 ? 2 : 1, 1, t)
        begin(state, t)
        data = { now: t, state }
      } else data = await crew.request('duel', { action: 'join' })
      if (!msg.isConnected || $('#overlay').hidden) {
        if (!solo) crew.request('duel', { match: data.state.id, action: 'quit' }).catch(() => {})
        return
      }
      session = play(data, solo)
    } catch (e) {
      msg.textContent = describe(e)
      $('#roofGame')?.remove()
      console.error(e.message)
    } finally {
      joining = false
    }
  }
  function play(initial, solo) {
    const me = solo ? 'local' : crew.me,
      matchId = initial.state.id
    let state = initial.state,
      skew = initial.now - Date.now(),
      seq = 0,
      busy = false,
      pending,
      holding = false,
      stopped = false,
      frame = 0,
      last = 0,
      strafe = 0,
      forward = 0,
      yaw = 0,
      pitch = 0.105,
      moveSince = 0,
      stopAt = 0,
      moveSent = true,
      nextFire = 0,
      lastN = state.serial,
      infoUntil = 0,
      serial = 0,
      showLobby = '',
      nextPoll = 0,
      failures = 0,
      menuAt = 0,
      x = 0.5,
      y = 0.5,
      pointer,
      scene,
      prevCount = -1,
      lastFeed = -1,
      previousGun = 0,
      delay = 0
    const self = () => state.players.find((p) => p.id === me)
    seq = self().seq
    yaw = self().yaw
    let bot
    const el = document.createElement('section')
    el.id = 'roofGame'
    el.innerHTML =
      '<canvas aria-label="مبارزه"></canvas><div class="roofShade"></div><div id="roofAim" aria-hidden="true"><i></i></div>' +
      '<div id="roofHeading"><b>مبارزه</b><span id="roofTime"></span></div>' +
      '<div id="roofStats"><span id="roofLife"></span><i><b></b></i></div>' +
      '<div id="roofBell"></div><div id="roofHint"></div><div id="roofEvent"></div>' +
      '<button class="roofButton" id="roofExit" aria-label="خروج از مبارزه">' +
      icon('LogOut') +
      '</button>' +
      '<div id="roofStick" role="application" aria-label="حرکت آزاد"><i></i></div><canvas id="combatRadar" width="172" height="172" aria-label="نقشهٔ مبارزه"></canvas>' +
      '<button class="roofButton" id="roofFire" aria-label="شلیک">' +
      icon('Flame') +
      '</button>' +
      '<button class="roofButton" id="roofShield" aria-label="دفاع">' +
      icon('Shield') +
      '<span></span></button>' +
      '<button class="roofButton" id="roofGun" aria-label="تعویض سلاح">' +
      icon('ArrowLeftRight') +
      '<span></span></button>' +
      '<button class="roofButton" id="roofAmmo" aria-label="پر کردن خشاب">' +
      icon('RotateCcw') +
      '<span></span></button>' +
      (solo
        ? ''
        : '<button class="roofButton" id="roofChat" aria-label="چت اتاق">' +
          icon('MessageCircle') +
          '</button><form hidden id="roofForm"><div></div><select id="roofInput">' +
          legacyQuick.map((txt) => '<option>' + txt + '</option>').join('') +
          '</select><button type="submit">' +
          icon('Navigation') +
          '</button></form>') +
      '<div id="roofCover" hidden><div id="roofDialog"></div></div>'
    $('#stage').append(el)
    const get = (id) => el.querySelector('#' + id)
    const cover = get('roofCover'),
      dialog = get('roofDialog'),
      canvas = el.querySelector('canvas'),
      ret = get('roofAim'),
      form = get('roofForm')
    const show = (id, text) => {
      const a = get(id)
      if (a.textContent !== text) a.textContent = text
    }
    const signal = new AbortController(),
      on = (node, event, handler) => node.addEventListener(event, handler, { signal: signal.signal })
    function time() {
      return Date.now() + skew
    }
    function announce(text, msec = 880) {
      show('roofEvent', text)
      infoUntil = time() + msec
    }
    function exit(restart = false) {
      if (stopped) return
      stopped = true
      signal.abort()
      cancelAnimationFrame(frame)
      if (!solo && crew.active && state.phase !== 'end')
        crew.request('duel', { match: matchId, action: 'quit' }).catch(() => {})
      crew.onRoof = false
      scene?.dispose()
      el.remove()
      session = null
      if (restart) {
        menu()
        start(solo)
      } else close()
    }
    function dialogButton(id, title, gold = false) {
      const b = document.createElement('button')
      b.className = 'flat ' + (gold ? 'gold' : 'duelEntry')
      b.id = id
      b.textContent = title
      dialog.append(b)
      return b
    }
    function prompt(title, msg) {
      resetInputs()
      cover.hidden = false
      dialog.replaceChildren()
      const h = document.createElement('strong')
      h.textContent = title
      dialog.append(h)
      const p = document.createElement('p')
      p.textContent = msg
      dialog.append(p)
    }
    function quit() {
      if (!cover.hidden) {
        if (menuAt) {
          cover.hidden = true
          menuAt = 0
          return
        }
        return exit()
      }
      if (form && !form.hidden) {
        form.hidden = true
        return
      }
      if (!self()?.hp) return exit()
      menuAt = time()
      holding = false
      strafe = forward = 0
      prompt('خروج از مبارزه؟', 'با خروج، از این دور حذف می‌شی. مسابقه در جریان می‌مونه.')
      dialogButton('roofStay', 'ادامهٔ مبارزه', true).onclick = () => {
        cover.hidden = true
        menuAt = 0
      }
      dialogButton('roofForfeit', 'خروج').onclick = () => exit()
    }
    function result() {
      menuAt = 0
      const player = self(),
        won = state.winner === me,
        winner = state.players.find((a) => a.id === state.winner)
      const status = won ? 'برنده شدی!' : winner ? 'برنده • ' + playerName(winner) : 'مساوی شد'
      prompt(
        status,
        (solo && won ? 'آرین • دمت گرم، این دست مال تو! ' : '') +
          'حذف‌ ' +
          num(player.kills) +
          '　 آسیب واردشده ' +
          num(player.damage) +
          '　 سلامت ' +
          num(player.hp),
      )
      tone(won ? 651 : 237, 0.38, 0.2, 'sine', won ? 989 : 155)
      dialogButton('roofAgain', 'دور بعد', true).onclick = () => exit(true)
      dialogButton('roofDone', $('#home').hidden ? 'برگشت به شهر' : 'صفحهٔ اصلی').onclick = () => exit()
    }
    function lobby() {
      const first = state.players[0].id === me
      const sig = state.players.map((p) => p.id).join('-')
      if (sig === showLobby) return
      showLobby = sig
      prompt(
        'مبارزه • ' + num(state.players.length) + ' از ۴ نفر',
        first
          ? 'دوستات از «گفت‌وگو» روی «مبارزه» و «پیوستن به مبارزه» بزنن.'
          : 'منتظر شروع از طرف میزبان…',
      )
      const list = document.createElement('div')
      list.className = 'roofList'
      dialog.append(list)
      for (const a of state.players) {
        const tag = document.createElement('span')
        tag.textContent = playerName(a) + (a.id === me ? ' • شما' : '')
        list.append(tag)
      }
      if (first) {
        const b = dialogButton('roofBegin', 'شروع مبارزه', true)
        b.disabled = state.players.length < 2
        b.onclick = () => queue('begin')
      }
      dialogButton('roofCancel', 'انصراف').onclick = () => exit()
    }
    async function poll() {
      if (stopped || busy || solo || state.phase === 'end') return
      busy = true
      const action = pending || { action: 'poll' },
        t0 = Date.now()
      pending = null
      try {
        if (!crew.active || crew.me !== me) throw Error('gone')
        moveSent = true
        const data = await crew.request('duel', { match: matchId, move: motion(), ...action })
        if (stopped) return
        state = data.state
        delay = Date.now() - t0
        skew = data.now - Date.now() + Math.min(delay / 2, 360)
        failures = 0
        nextPoll = performance.now() + Math.max(8, (state.phase === 'lobby' ? 570 : 128) - delay)
      } catch (e) {
        if (stopped) return
        if (note[e.message] || ++failures > 5) {
          exit()
          toast(describe(e))
          return
        }
        if (!pending && action.action !== 'poll') pending = action
        nextPoll = performance.now() + Math.min(1900, failures * 380)
        announce('در حال اتصال دوباره…')
      } finally {
        busy = false
      }
    }
    function queue(action, extra = {}) {
      const p = self(),
        now = time()
      if (!p || stopped || !p.hp) return
      if (action !== 'begin' && (state.phase !== 'play' || now < state.start || !cover.hidden)) return
      const item = { seq: ++seq, action, ...extra }
      if (action === 'fire') {
        if (p.refill || now < p.blocked || now < p.fireAt || now < nextFire || pending) return
        item.ray = scene.ray(x, y)
        nextFire = now + guns[p.gun].delay
        ret.classList.remove('pop')
        void ret.offsetWidth
        ret.classList.add('pop')
      }
      if (solo) command(state, p, { move: motion(), ...item }, now)
      else {
        pending = item
        poll()
      }
    }
    function bindHold(id, start, end) {
      const b = get(id)
      on(b, 'pointerdown', (e) => {
        b.setPointerCapture(e.pointerId)
        e.preventDefault()
        start()
      })
      on(b, 'lostpointercapture', end)
      on(b, 'pointercancel', end)
    }
    const stick = get('roofStick'),
      knob = stick.firstChild,
      keys = new Set()
    let stickFinger = null,
      readStick
    function motion() {
      const c = Math.cos(yaw),
        s = Math.sin(yaw)
      return [c * strafe + s * forward, s * strafe - c * forward, yaw]
    }
    function step(u = 0, v = 0) {
      const size = Math.max(1, Math.hypot(u, v))
      if (u || v) {
        if (!strafe && !forward) moveSince = performance.now()
        strafe = u / size
        forward = v / size
        stopAt = 0
        moveSent = false
      } else if (strafe || forward) stopAt = Math.max(moveSince + (solo ? 95 : 125), performance.now())
      showThumb(knob, u / size, -v / size)
      nextPoll = 0
    }
    function coords(e, node) {
      const r = node.getBoundingClientRect(),
        u = (e.clientX - r.left) / r.width,
        v = (e.clientY - r.top) / r.height
      return matchMedia('(orientation:portrait)').matches ? [v, 1 - u] : [u, v]
    }
    function walk(e) {
      if (e.pointerId !== stickFinger) return
      const [u, v] = readStick(e)
      step(u, -v)
    }
    function startStick(e) {
      if (stickFinger != null || !cover.hidden) return
      e.preventDefault()
      stickFinger = e.pointerId
      readStick = thumb(e, stick)
      e.currentTarget.setPointerCapture(stickFinger)
      walk(e)
    }
    function releaseFinger(e) {
      if (stickFinger === e.pointerId) {
        stickFinger = null
        step()
      }
      if (pointer === e.pointerId) pointer = null
    }
    on(stick, 'pointerdown', startStick)
    on(stick, 'pointermove', walk)
    for (const n of [stick, canvas]) {
      for (const ev of ['pointercancel', 'lostpointercapture']) on(n, ev, releaseFinger)
    }
    on(stick, 'pointerup', releaseFinger)
    function keyStep() {
      const k = (a, b) => Number(keys.has(a) || keys.has(b))
      step(
        k('ArrowRight', 'KeyD') - k('ArrowLeft', 'KeyA'),
        k('ArrowUp', 'KeyW') - k('ArrowDown', 'KeyS'),
      )
    }
    const firing = () => {
      holding = true
      queue('fire')
    }
    bindHold('roofFire', firing, () => (holding = false))
    const swap = () => queue('swap', { gun: (self().gun + 1) % 3 })
    get('roofShield').onclick = () => queue('guard')
    get('roofGun').onclick = swap
    get('roofAmmo').onclick = () => queue('reload')
    get('roofExit').onclick = quit
    if (form) {
      get('roofChat').onclick = () => {
        form.hidden = !form.hidden
        resetInputs()
        if (!form.hidden) get('roofInput').focus()
      }
      form.onsubmit = async (e) => {
        e.preventDefault()
        const field = get('roofInput')
        if (await crew.send(field.value)) {
          field.selectedIndex = 0
          field.blur()
          form.hidden = true
        }
      }
    }
    let anchor,
      turning = false
    on(canvas, 'pointerdown', (e) => {
      if (form && !form.hidden) {
        form.hidden = true
        return
      }
      if (leftHalf(e, canvas)) return startStick(e)
      if (pointer != null) return
      pointer = e.pointerId
      canvas.setPointerCapture(pointer)
      anchor = coords(e, canvas)
      turning = false
    })
    on(canvas, 'pointermove', (e) => {
      if (e.pointerId === stickFinger) return walk(e)
      if (e.pointerId !== pointer) return
      const q = coords(e, canvas),
        du = q[0] - anchor[0],
        dv = q[1] - anchor[1]
      if (!turning && Math.hypot(du, dv) < 0.012) return
      turning = true
      yaw = (yaw + du * 4.12) % (Math.PI * 2)
      pitch = clamp(pitch + dv * 0.89, -0.38, 0.73)
      x = y = 0.5
      anchor = q
    })
    on(canvas, 'pointerup', (e) => {
      if (pointer !== e.pointerId || turning) return
      const q = coords(e, canvas)
      x = clamp(q[0], 0.02, 0.98)
      y = clamp(q[1], 0.04, 0.96)
    })
    on(canvas, 'pointerup', releaseFinger)
    function resetInputs() {
      pointer = stickFinger = null
      holding = false
      keys.clear()
      step()
      strafe = forward = stopAt = 0
    }
    for (const event of ['blur', 'pagehide', 'resize']) on(window, event, resetInputs)
    on(document, 'visibilitychange', resetInputs)
    const arrow = /^(Key[WASD]|Arrow(Left|Right|Up|Down))$/
    on(window, 'keydown', (e) => {
      if (e.repeat || !cover.hidden || e.target.tagName === 'INPUT') return
      keys.add(e.code)
      if (arrow.test(e.code)) keyStep()
      if (['Space', 'KeyJ'].includes(e.code)) {
        e.preventDefault()
        firing()
      }
      if (e.code === 'KeyG') queue('guard')
      if (e.code === 'KeyR') queue('reload')
      if (e.code === 'KeyV') swap()
    })
    on(window, 'keyup', (e) => {
      keys.delete(e.code)
      if (arrow.test(e.code)) keyStep()
      if (['Space', 'KeyJ'].includes(e.code)) holding = false
    })
    function update(ms) {
      if (stopped) return
      const dt = clamp((ms - last) / 1000, 0.001, 0.1)
      last = ms
      if (keys.has('KeyQ') || keys.has('KeyE')) {
        yaw += (keys.has('KeyQ') ? -1 : 1) * dt * 2.7
        x = y = 0.5
      }
      if (stopAt && ms >= stopAt && moveSent) {
        strafe = forward = 0
        stopAt = 0
        nextPoll = 0
      }
      if (!solo && ms >= nextPoll) poll()
      const p = self(),
        now = time()
      if (!p) {
        exit()
        return
      }
      if (state.phase === 'lobby') lobby()
      else {
        if (!scene) {
          cover.hidden = true
          scene = stage(el, p)
          if (solo) {
            state.start = Date.now() + 3200
            state.finish = state.start + 70000
            bot = rival(state)
          }
        }
        if (solo) {
          // There is no network heartbeat locally. Both characters are still live.
          for (const actor of state.players) actor.seen = now
          control(p, motion())
          moveSent = true
          advance(state, now)
          const warn = bot(now)
          show('roofHint', warn || (now < state.start + 1950 ? 'برای چرخیدن سمت راست بکش' : ''))
        } else {
          show(
            'roofHint',
            !p.hp
              ? 'حذف شدی • تماشای ادامهٔ مسابقه'
              : now < state.start + 1700
                ? 'برای چرخیدن سمت راست بکش'
                : '',
          )
          if (form && !form.hidden && lastFeed !== crew.events.at(-1)?.seq) {
            lastFeed = crew.events.at(-1)?.seq
            const log = form.firstChild
            log.replaceChildren()
            for (const e of crew.events.filter((e) => !crew.muted.has(e.id)).slice(-8)) {
              const row = document.createElement('p')
              row.textContent =
                (e.id === crew.me ? 'شما' : names[e.who] + ' · ' + e.id.slice(0, 4).toUpperCase()) +
                '  ' +
                e.text
              log.append(row)
            }
            log.scrollTop = log.scrollHeight
          }
        }
        if (holding && p.hp) queue('fire')
        const count = Math.ceil((state.start - now) / 1000)
        if (count !== prevCount && count >= 0) {
          tone(count === 0 ? 810 : 475, 0.11, 0.14)
          prevCount = count
        }
        show('roofBell', count > 0 ? num(Math.min(count, 4)) : now - state.start < 470 ? 'شروع!' : '')
        show('roofTime', num(Math.ceil(clamp((state.finish - now) / 1000, 0, 70))) + ' ثانیه')
        show(
          'roofLife',
          num(p.hp) +
            '  •  ' +
            (solo ? 'مقابل آرین' : num(state.players.filter((q) => q.hp).length) + ' نفر در بازی'),
        )
        get('roofStats').lastChild.firstChild.style.transform = 'scaleX(' + p.hp / 100 + ')'
        const showText = (id, text) => {
          const a = get(id).querySelector('span')
          if (a.textContent !== text) a.textContent = text
        }
        showText('roofGun', arms[p.gun].name)
        showText(
          'roofAmmo',
          p.refill ? 'تعویض خشاب' : num(p.ammo[p.gun]) + ' / ' + num(guns[p.gun].capacity),
        )
        showText('roofShield', p.guardReady > now ? num(Math.ceil((p.guardReady - now) / 1000)) : '')
        get('roofShield').classList.toggle('protected', p.blocked > now)
        if (previousGun !== p.gun) {
          previousGun = p.gun
          mechanism(true)
        }
        el.classList.toggle('roofHurt', now - p.hurt < 250)
        if (now > infoUntil) show('roofEvent', '')
        for (const s of state.shots) {
          if (s.n <= lastN) continue
          lastN = s.n
          if (s.from === me) {
            if (s.guard) announce('دفاع حریف')
            else if (s.damage) {
              announce((s.down ? 'حذف! ' : s.head ? 'ضربهٔ دقیق  ' : 'اصابت  ') + num(s.damage))
              tone(s.down ? 799 : 561, 0.11, 0.12, 'sine', 370)
              ret.classList.add('landed')
              serial = ms + 215
            }
            y = clamp(y - [0.009, 0.006, 0.02][p.gun], 0.04, 0.96)
          } else if (s.to === me && s.guard) announce('دفاع موفق')
        }
        if (ms > serial) ret.classList.remove('landed')
        ret.hidden = !p.hp
        ret.style.left = x * 100 + '%'
        ret.style.top = y * 100 + '%'
        scene.render(state, now, dt, yaw, pitch, solo ? 0 : Math.min(185, delay / 2), motion())
        if (state.phase === 'end') {
          result()
          return
        }
      }
      frame = requestAnimationFrame(update)
    }
    crew.onRoof = !solo
    on(window, 'pagehide', () => exit())
    frame = requestAnimationFrame(update)
    return { quit }
  }
  function action(key) {
    if (session) {
      if (key === 'back') session.quit()
      return true
    }
    if (joining) return true
    if (key === 'roof') menu()
    else if (key === 'botRoof' || key === 'enterRoof') start(key === 'botRoof')
    else return false
    return true
  }
  return action
}
