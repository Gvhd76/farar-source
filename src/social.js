import { transmission } from './drive'
import { vehicles } from './vehicles'
import { $, icon, names, cars, num, paints, outfits, clamp, state as S, wrap, toast } from './shared'
import { drive, unlock, tone } from './audio'
import { endpoint } from './room'
import { L } from './socialText'
import { socialScene } from './socialScene'
import { socialInput } from './socialInput'
import {
  advance,
  car,
  limit,
  ranking,
  reset,
  route,
  allowedModels,
  codeOf,
  boosts,
} from '../relay/worker/track'

const read = (k) => {
  try {
    return JSON.parse(localStorage.getItem('rally.' + k))
  } catch {
    return null
  }
}
const save = (k, v) => {
  try {
    localStorage.setItem('rally.' + k, JSON.stringify(v))
  } catch {}
}
const record = (name) => {
  const counts = read('metrics') || {}
  counts[name] = (counts[name] || 0) + 1
  save('metrics', counts)
}
const button = (act, txt, ico = '', css = '', disabled = false) =>
  '<button data-s="' +
  act +
  '" ' +
  (!txt ? 'aria-label="' + (L[act] || L.cancel) + '"' : '') +
  ' class="' +
  css +
  '" ' +
  (disabled ? 'disabled' : '') +
  '>' +
  (ico ? icon(ico) : '') +
  txt +
  '</button>'
const clock = (ms) =>
  new Date(Math.max(0, ms))
    .toISOString()
    .slice(14, 22)
    .replace(/\d/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[d])
const nickname = (p) =>
  '<bdi dir="auto">' +
  names[p.avatar] +
  ' <bdi dir="ltr">IR-' +
  String(p.suffix).padStart(2, '0') +
  '</bdi></bdi>'

const actions = (...a) => '<div class="sRow">' + a.join('') + '</div>'
const update = (el, html) => {
  if (el._last !== html) {
    el._last = html
    el.innerHTML = html
  }
}
const keygen = () =>
  Array.from(crypto.getRandomValues(new Uint8Array(32)), (b) => b.toString(16).padStart(2, '0')).join('')
export function social(enterLandscape) {
  const root = $('#social')
  root.innerHTML =
    '<canvas id="sunView" data-touch="look"></canvas><div id="sunTags"></div><div id="sunHud"></div><div id="sunOverlay" hidden><div id="sunPanel"></div></div><div id="sunNet" hidden role="status"></div><div id="sunNote" hidden role="status"></div>'
  const hud = $('#sunHud'),
    panel = $('#sunPanel'),
    layer = $('#sunOverlay')
  let token = read('guest'),
    style,
    preview,
    scene,
    view = '',
    room = null,
    id = '',
    player,
    wallet = { points: 0, gold: false },
    busy = false,
    offline = false,
    near = 'gate',
    lastSync = 0,
    stamp = 0,
    serverTime = 0,
    next = 0,
    generation = 0,
    polling = false,
    run = '',
    lastFrame = 0,
    walk = 0,
    lastKeys = 0,
    inputSeq = 0,
    inFlight = 0,
    pendingReset = false,
    lastGate = 0,
    lastCount = '',
    noteTimer,
    network = '',
    lastMessages = 0
  const pose = { x: 40, z: -194, yaw: 0 }
  const muted = new Set(read('mute') || [])
  const controls = socialInput(
    root,
    () => !root.hidden && !view,
    act,
    () => {
      if (isRace() && !offline && !player?.out && !player?.finish) sync()
    },
  )
  const isRace = () => room?.phase === 'race'
  const now = () => (offline ? performance.now() : serverTime + performance.now() - stamp)
  const points = () =>
    '<span class="sPoints">' + icon('Star') + num(wallet.points) + ' ' + L.pts + '</span>'
  const raceHelp = () => '<p>' + L.help + '</p>'
  function note(text, ms = 2600) {
    const el = $('#sunNote')
    el.textContent = text
    el.hidden = false
    clearTimeout(noteTimer)
    noteTimer = setTimeout(() => (el.hidden = true), ms)
  }
  function net(txt = '') {
    if (txt === network) return
    network = txt
    $('#sunNet').hidden = !txt
    $('#sunNet').textContent = txt
  }
  function page(v) {
    controls.release()
    view = v
    if (v === 'garage' || v === 'closet') preview = { ...style }
    layer.className = v === 'garage' || v === 'closet' ? 'store' : ''
    layer.hidden = !v
    hud.hidden = !!v
    if (v === 'pause') drive(null)
    if (!v) drawHud()
    else {
      panel.scrollTop = 0
      dialog()
    }
  }
  function drawHud() {
    if (isRace()) {
      const pedal = (n, key, ico) =>
        '<button aria-label="' + key + '" data-bit="' + n + '">' + icon(ico) + '</button>'
      update(
        hud,
        '<div class="sTop">' +
          button('pause', '', 'Pause') +
          '<div id="sunStatus"></div>' +
          button('reset', L.reset, 'RotateCcw') +
          '</div><div id="sunCount"></div><div class="sDrive sLeft">' +
          pedal(4, '←', 'ArrowBigLeft') +
          pedal(8, '→', 'ArrowBigRight') +
          '</div><div class="sDrive sRight">' +
          pedal(16, L.hand, 'CircleParking') +
          pedal(2, L.brake, 'ArrowBigDown') +
          pedal(1, L.gas, 'ArrowBigUp') +
          '</div><div id="sunTurn"></div><div id="sunDash"></div>',
      )
      return
    }
    const join = room ? button('room', room.code, 'Users', 'sInvite') : button('home', '', 'LogOut')
    update(
      hud,
      '<div class="sTop"><div class="sPlace">' +
        icon('MapPin') +
        L.title +
        '<small>' +
        L.shield +
        '</small></div>' +
        actions(points(), join) +
        '</div><div data-touch="pad" id="padBase"><i id="padKnob"></i></div><div class="sDest">' +
        actions(button('closet', L.closet, 'Shirt'), button('garage', L.garage, 'Car')) +
        button(room ? 'room' : 'gate', room ? L.room : L.gate, 'Flag', 'sunny') +
        '</div><div id="sNearby"></div>' +
        (wallet.pending
          ? '<div class="sPending">' + button('claim', L.claim, 'Star', 'mint') + '</div>'
          : ''),
    )
  }
  function lineup(results) {
    const rows = (results ? ranking(room.players) : room.players)
      .map((p, i) => {
        const self = p.id === id,
          mute = muted.has(p.id)
        const status = results
          ? p.finish
            ? clock(p.finish)
            : p.left
              ? L.left
              : L.out
          : now() - p.seen > 8000
            ? L.away
            : p.ready
              ? L.ready
              : L.waiting
        return (
          '<div class="sPlayer ' +
          (self ? 'me' : '') +
          '"><strong>' +
          num(i + 1) +
          '</strong>' +
          nickname(p) +
          '<small>' +
          (self ? L.you : '') +
          (p.id === room.host && !room.solo ? ' ★ ' + L.host : '') +
          '</small><b class="' +
          ((results ? p.finish : p.ready) ? 'ok' : '') +
          '">' +
          status +
          '</b>' +
          (self
            ? ''
            : button(
                'mute:' + p.id,
                mute ? L.unmute : L.mute,
                mute ? 'VolumeX' : 'Volume2',
                mute ? 'muted' : '',
              )) +
          '</div>'
        )
      })
      .join('')
    if (room.solo) return rows
    const m = room.messages
      .filter((m) => !muted.has(m.id) && room.players.some((a) => a.id === m.id))
      .at(-1)
    return (
      rows +
      '<div id="sunFeed" role="log">' +
      (m ? nickname(room.players.find((p) => p.id === m.id)) + '  ◂  ' + L.quick[m.msg] : L.quiet) +
      '</div>' +
      actions(...L.quick.map((q, i) => button('quick:' + i, q, i === 0 ? 'MessageCircle' : '')))
    )
  }
  function dialog() {
    let title = '',
      html = '',
      close = 'close',
      ico = 'Flag'
    if (view === 'gate') {
      title = L.tour
      html =
        '<div class="sRibbon">' +
        L.map +
        '<small>' +
        L.details +
        '</small></div>' +
        raceHelp() +
        actions(button('create', L.create, 'Users', 'sunny'), button('practice', L.practice, 'Car')) +
        '<form class="sRow" id="sunJoin"><input id="sunCode" autocomplete="off" dir="ltr" spellcheck="false" maxlength="12" placeholder="' +
        L.hint +
        '" aria-label="' +
        L.code +
        '">' +
        button('join', L.join, 'ChevronsLeft', 'mint') +
        '</form>'
    } else if (view === 'room') {
      ico = 'Users'
      title = L.room + ' • ' + num(room.players.length) + ' / ۴'
      const host = room.host === id,
        ready = room.players.length >= 2 && room.players.every((p) => p.ready && now() - p.seen < 8000)
      html =
        '<div class="sCode"><span>' +
        (room.players.length < 2 ? L.invite : ready ? L.waitHost : L.all) +
        '</span><bdi dir="ltr" id="invite">' +
        room.code +
        '</bdi>' +
        button('copy', '', 'Copy') +
        button('link', L.inviteLink, 'Navigation') +
        '</div>' +
        lineup(false) +
        actions(
          button('ready', player.ready ? L.unready : L.ready, 'Check', player.ready ? '' : 'mint'),
          host ? button('start', L.start, 'Flag', 'sunny', !ready) : '',
        ) +
        actions(button('close', L.walk, 'Footprints'), button('back', L.leave, 'LogOut', 'sExit'))
    } else if (view === 'results') {
      title = L.report
      close = ''
      html = lineup(true)
      if (!player.finish) html += '<p>' + (now() - room.start >= limit ? L.timeout : L.dropped) + '</p>'
      else if (offline) html += '<p>' + L.offline + '</p>'
      else if (read('lastClaim') === room.run)
        html += actions(points(), button('reward', L.garage + ' • ' + L.gold, 'Palette', 'mint'))
      else html += actions(points(), button('claim', L.claim, 'Star', 'mint'))
      html += actions(
        button('again', player.again ? L.vote : L.again, 'RotateCcw', 'sunny', player.again),
        button('back', L.back, 'House'),
      )
    } else if (view === 'pause') {
      title = L.live
      html =
        raceHelp() +
        actions(button('close', L.resume, 'Play', 'sunny'), button('back', L.exit, 'LogOut', 'sExit'))
    } else if (view === 'garage' || view === 'closet') {
      const garage = view === 'garage'
      title = garage ? L.garage : L.closet
      ico = garage ? 'Car' : 'Shirt'
      const options = (arr, key, fn) =>
        '<div class="sOptions">' +
        arr.map((k) => button(key + ':' + k, fn(k), '', k === preview[key] ? 'picked' : '')).join('') +
        '</div>'
      const locked = garage && preview.paint === 4 && !wallet.gold
      html = garage
        ? options(allowedModels, 'model', (k) => cars[k]) +
          '<div class="sLabel">' +
          L.preview +
          ' • ' +
          L.colors[preview.paint] +
          points() +
          '</div><div class="sSwatches">' +
          paints
            .map(
              (n, k) =>
                '<button aria-label="' +
                L.colors[k] +
                '" class="' +
                (k === preview.paint ? 'picked' : '') +
                '" data-s="paint:' +
                k +
                '" style="--paint:#' +
                n.toString(16).padStart(6, '0') +
                '">' +
                (k === 4 ? icon('Star') : '') +
                '</button>',
            )
            .join('') +
          '</div>'
        : options(
            names.map((_, i) => i),
            'avatar',
            (k) => names[k],
          ) +
          options([0, 1, 2, 3, 4], 'outfit', (k) => outfits[k]) +
          actions(button('number:-1', '−'), nickname(preview), button('number:1', '+'))
      html +=
        '<p>' +
        (locked ? L.prize : garage && preview.paint === 4 ? L.received : garage ? L.free : L.nameHint) +
        '</p>' +
        button(locked ? 'buy' : 'wear', locked ? L.take : L.wear, locked ? 'Star' : 'Check', 'sunny')
    }
    if (!title) return
    const scroll = panel.scrollTop
    update(
      panel,
      '<header>' +
        icon(ico) +
        '<h2>' +
        title +
        '</h2>' +
        (close ? button(close, '', 'X') : '') +
        '</header>' +
        html,
    )
    panel.scrollTop = scroll
  }
  function setRoom(r) {
    const old = room
    room = r
    player = r?.players.find((p) => p.id === id)
    if (!r || !player) {
      room = null
      drive(null)
      net()
      page('')
      return
    }
    if (r.phase === 'race' && run !== room.run) {
      run = r.run
      inputSeq = player.inputSeq || 0
      lastKeys = 0
      next = 0
      lastGate = 0
      lastCount = ''
      pendingReset = false
      record('start')
      page('')
    } else if (r.phase === 'lobby' && old?.phase !== 'lobby') {
      if (!old) {
        pose.x = player.x
        pose.z = player.z
      }
      run = ''
      lastMessages = r.seq
      page('room')
    } else if (r.phase === 'results' && old?.phase !== 'results') {
      if (player.finish) record('finish')
      drive(null)
      tone(720, 0.28)
      page('results')
    } else if (view === 'room' || view === 'results') dialog()
    if (r.seq > lastMessages) {
      const m = r.messages.at(-1),
        who = r.players.find((p) => p.id === m?.id)
      if (who && !view && !muted.has(m.id)) note(names[who.avatar] + ' • ' + L.quick[m.msg])
      lastMessages = r.seq
    }
  }
  async function send(op, extra = {}) {
    const ctl = new AbortController(),
      timeout = setTimeout(() => ctl.abort(), 4800)
    const begin = performance.now(),
      g = generation
    try {
      const data = { token, op, code: room?.code, run: room?.run, ...style, ...extra }
      const response = await fetch(endpoint.replace('/room', '/rally'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
        signal: ctl.signal,
      })
      const body = await response.json()
      if (g !== generation) return null
      if (body.error) throw Error(body.error)
      if (!body.id) throw Error('net')
      const end = performance.now()
      id = body.id
      if (body.wallet) {
        wallet = body.wallet
        if (!wallet.gold && style.paint === 4) style.paint = 1
      }
      if (op === 'join' && (!body.room || !body.room.players?.some((p) => p.id === body.id)))
        throw Error('net')
      if (body.room && op !== 'leave') {
        if (room && room.code === body.room.code && body.room.revision < room.revision) return null
        stamp = lastSync = end
        serverTime = body.now + Math.min(600, (end - begin) / 2)
        if (network === L.retry) note(L.on)
        net(end - begin > 850 ? L.lag : '')
        setRoom(body.room)
      }
      return body
    } finally {
      clearTimeout(timeout)
    }
  }
  function practice() {
    offline = true
    id = 'local'
    const p = { ...style, ...car(), id }
    const start = performance.now() + 3300
    setRoom({ solo: true, phase: 'race', run: keygen(), players: [p], start, last: start, seq: 0 })
    net(L.offline)
  }
  function localTick() {
    const t = performance.now()
    const to = Math.min(t, room.start + limit)
    if (to < room.last) return
    const extra = advance(player, (to - room.last) / 1000, controls.keys)
    player.keys = controls.keys
    room.last = to
    if (extra !== null) player.finish = Math.round(to - extra * 1000 - room.start)
    if (t - room.start >= limit || player.finish) {
      if (!player.finish) player.out = true
      setRoom({ ...room, phase: 'results' })
    }
  }
  async function leave() {
    const old = room
    generation++
    if (old && !offline) {
      fetch(endpoint.replace('/room', '/rally'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        keepalive: true,
        body: JSON.stringify({ token, op: 'leave', code: old.code }),
      }).catch(() => {})
    }
    if (player?.finish && !offline && read('lastClaim') !== room.run) wallet.pending = room.run
    offline = false
    run = ''
    setRoom(null)
  }
  async function act(cmd) {
    if (busy || root.hidden) return
    let [a, b] = cmd.split(':')
    if (a === 'near') {
      if (!view) a = room && near === 'gate' ? 'room' : near
      else return
    }
    if (a === 'escape')
      a = view === 'results' ? 'back' : view ? 'close' : isRace() ? 'pause' : room ? 'room' : 'home'
    if (a === 'reset' && isRace()) {
      if (offline) reset(player, performance.now())
      else {
        pendingReset = true
        sync()
      }
      return
    }
    tone()
    if (a === 'close') return page('')
    if (['gate', 'garage', 'closet', 'pause', 'room'].includes(a)) return page(a)
    if (['paint', 'outfit', 'avatar', 'model', 'number'].includes(a)) {
      if (a === 'number') preview.suffix = (preview.suffix + Number(b) + 100) % 100
      else preview[a] = Number(b)
      return dialog()
    }
    if (a === 'mute') {
      if (muted.has(b)) muted.delete(b)
      else muted.add(b)
      save('mute', Array.from(muted).slice(-200))
      return dialog()
    }
    if (a === 'copy' || a === 'link') {
      const value = a === 'copy' ? room.code : location.origin + location.pathname + '#race=' + room.code
      try {
        await navigator.clipboard.writeText(value)
        note(a === 'copy' ? L.copied : L.linkCopied)
      } catch {
        if (a === 'link') window.prompt(L.inviteLink, value)
        else getSelection().selectAllChildren($('#invite'))
      }
      return
    }
    if (a === 'home') {
      generation++
      root.hidden = true
      controls.release()
      $('#home').hidden = false
      net()
      drive(null)
      return
    }
    busy = true
    try {
      if (polling) await polling
      if (a === 'back' || a === 'reward') {
        await leave()
        if (a === 'reward') {
          page('garage')
          preview.paint = 4
          dialog()
        }
        return
      }
      if (a === 'buy' || a === 'wear') {
        if (a === 'buy') {
          if (wallet.points < 100) return note(L.locked)
          await send('buy')
        }
        style = { ...preview }
        save('style', style)
        if (room) await send('wear')
        page('')
        note(a === 'buy' ? L.bought : L.chosen)
        return
      }
      if (a === 'claim') {
        const award = view === 'results' ? room.run : wallet.pending
        await send('claim', { run: award })
        save('lastClaim', award)
        note(L.received)
        if (view) dialog()
        else drawHud()
        return
      }
      if (a === 'again') {
        if (player.finish && !offline && read('lastClaim') !== room.run) wallet.pending = room.run
        record('again')
        if (offline) return practice()
        await send('again')
        return
      }
      if (a === 'join') {
        const code = codeOf($('#sunCode').value)
        if (!/^[A-HJ-NP-Z2-9]{6}$/.test(code)) return note(L.errors.invalidCode)
        await send('join', { code })
        return
      }
      if (a === 'practice' && (!navigator.onLine || location.protocol === 'file:')) return practice()
      await send(a, a === 'ready' ? { ready: !player.ready } : a === 'quick' ? { msg: Number(b) } : {})
    } catch (e) {
      if (a === 'practice' && !L.errors[e.message]) return practice()
      note(L.errors[e.message] || (e.name === 'AbortError' ? L.errors.timeout : L.errors.net))
    } finally {
      busy = false
    }
  }
  function sync() {
    if (!room || root.hidden || busy || offline || document.hidden) return
    const racing = isRace(),
      bits = view ? 0 : controls.keys
    const urgent = racing && (bits !== lastKeys || pendingReset)
    if (!urgent && (polling || performance.now() < next)) return
    if (inFlight >= 4 || (!racing && polling)) return
    if (pendingReset && inFlight) return
    lastKeys = bits
    const reset = pendingReset
    pendingReset = false
    const g = generation
    next = performance.now() + (racing ? 150 : view ? 790 : 360)
    inFlight++
    const task = send(
      racing ? 'drive' : 'poll',
      racing ? { keys: bits, reset, inputSeq: ++inputSeq } : { pose: [pose.x, pose.z, pose.yaw] },
    )
      .catch((e) => {
        if (g !== generation) return
        if (['code', 'gone'].includes(e.message)) {
          setRoom(null)
          note(L.errors[e.message])
        } else {
          net(L.retry)
          next = performance.now() + 850
        }
      })
      .finally(() => {
        inFlight--
        if (polling === task) polling = false
      })
    polling = task
  }
  function raceHud() {
    if (view) return
    const elapsed = now() - room.start,
      remaining = Math.ceil(-elapsed / 1000)
    const msg = player.out
      ? L.dropped
      : player.finish
        ? L.waitFinish
        : remaining > 0
          ? num(Math.min(3, remaining))
          : elapsed < 860
            ? L.go
            : ''
    if (msg && msg !== lastCount) tone(elapsed < 0 ? 390 : 850, 0.16)
    lastCount = msg
    if (player.step > lastGate) {
      lastGate = player.step
      tone(565, 0.13)
    }
    $('#sunCount').classList.toggle('long', msg.length > 5)
    update($('#sunCount'), msg)
    const rank = ranking(room.players).indexOf(player) + 1
    update(
      $('#sunStatus'),
      '<b>' +
        L.rank +
        ' ' +
        num(rank) +
        ' / ' +
        num(room.players.length) +
        '</b><bdi dir="ltr">' +
        clock(player.finish || elapsed) +
        '</bdi><span>' +
        L.checkpoint +
        ' ' +
        num(player.step) +
        ' / ۱۴</span><i style="width:' +
        (100 * player.s) / route.total +
        '%"></i>',
    )
    const corner = route.turns.find((t) => t.end > player.s)
    const gap = corner ? corner.start - player.s : Infinity
    const next = boosts[player.pad],
      distance = next ? next.s - player.s : Infinity
    const showTurn = gap < Math.max(28, player.v * 2.7) && !player.finish && !player.out && elapsed > 0
    const cue = $('#sunTurn')
    cue.hidden = !showTurn
    if (showTurn) {
      cue.classList.toggle('now', gap < 8)
      update(
        cue,
        icon(corner.sign > 0 ? 'ArrowBigRight' : 'ArrowBigLeft') +
          (gap > 5 ? num(gap) + ' ' + L.meter : corner.sign > 0 ? L.rightTurn : L.leftTurn),
      )
    }
    const keys = controls.keys
    const gear = transmission(vehicles[7], player.v)
    const hint =
      keys & 16
        ? L.hand
        : player.boost > 0
          ? L.accel
          : player.edge
            ? L.slow
            : distance < 43
              ? icon(next.lane < 0 ? 'ArrowBigLeft' : 'ArrowBigRight') + L.turbo
              : route.total - player.s < 60
                ? L.finish
                : ''
    update(
      $('#sunDash'),
      '<strong>' +
        gear.gear +
        '</strong><b>' +
        num(Math.abs(player.v * 3.6)) +
        '</b><small>' +
        L.speed +
        '</small>' +
        (hint ? '<span>' + hint + '</span>' : ''),
    )
    if (document.hidden) return drive(null)
    drive(player.v, false, player.model, gear.rpm, !!(keys & 1), !!(keys & 18), player.skid, player.slip)
  }
  function frame(t) {
    if (root.hidden) return
    const dt = Math.max(0.001, Math.min(0.11, (t - lastFrame) / 1000))
    lastFrame = t
    if (room && !offline && performance.now() - lastSync > 2500) net(L.retry)
    if (isRace()) {
      if (offline) localTick()
      if (isRace()) raceHud()
    } else if (!view) {
      const k = controls.keys,
        yaw = controls.yaw,
        x = controls.x + !!(k & 8) - !!(k & 4),
        z = -controls.y + !!(k & 1) - !!(k & 2),
        mag = Math.hypot(x, z)
      walk = Math.min(1, mag)
      if (walk > 0.08) {
        pose.yaw = wrap(Math.atan2(x, z) + yaw)
        const nx = clamp(pose.x + Math.sin(pose.yaw) * dt * walk * 4.9, 28.7, 51.3)
        const nz = clamp(pose.z - Math.cos(pose.yaw) * dt * walk * 4.9, -204.35, -189.7)
        if (Math.hypot(nx - 49, nz + 203.6) > 3.38) {
          pose.x = nx
          pose.z = nz
        }
      }
      near = pose.x < 35 ? 'closet' : pose.x > 45 ? 'garage' : 'gate'
      const at = pose.z < -199.6
      update(
        $('#sNearby'),
        at ? button(room && near === 'gate' ? 'room' : near, L[near], 'MapPin', 'mint') : '',
      )
    }
    const tags = scene.frame(
      {
        room,
        player,
        id,
        style: layer.className === 'store' ? preview : style,
        view,
        pose,
        yaw: controls.yaw,
        walk: view ? 0 : walk,
        age: offline ? 0 : (now() - Math.max(serverTime, room?.start || 0)) / 1000,
        keys: controls.keys,
      },
      dt,
      t / 1000,
    )
    const namesLayer = $('#sunTags')
    update(
      namesLayer,
      view
        ? ''
        : tags
            .map(
              (tag) =>
                '<span style="left:' + tag.x + '%;top:' + tag.y + '%">' + nickname(tag.p) + '</span>',
            )
            .join(''),
    )
    requestAnimationFrame(frame)
  }
  root.addEventListener('click', (e) => {
    const button = e.target.closest('[data-s]')
    if (button) {
      e.preventDefault()
      act(button.dataset.s)
    }
  })
  root.addEventListener('submit', (e) => {
    e.preventDefault()
    act('join')
  })
  document.addEventListener('visibilitychange', () => {
    if (!root.hidden && document.hidden) {
      drive(null)
      if (isRace() && !offline) {
        const body = JSON.stringify({
          token,
          op: 'drive',
          run: room.run,
          code: room.code,
          keys: 0,
          inputSeq: ++inputSeq,
        })
        fetch(endpoint.replace('/room', '/rally'), {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          keepalive: true,
          body,
        }).catch(() => {})
      }
    }
  })
  setInterval(sync, 45)
  const inviteRaw = location.hash.match(/^#race=([^&]+)/)?.[1] || ''
  let inviteDecoded = inviteRaw
  try {
    inviteDecoded = decodeURIComponent(inviteRaw)
  } catch {}
  const invite = /^[A-HJ-NP-Z2-9]{6}$/.test(codeOf(inviteDecoded)) ? codeOf(inviteDecoded) : ''
  if (invite)
    queueMicrotask(() => {
      $('#socialHome span').textContent = L.invited
    })
  let invited = invite
  return async () => {
    if (!root.hidden) return
    unlock()
    if (matchMedia('(pointer:coarse)').matches) enterLandscape()
    root.hidden = false
    $('#home').hidden = true
    note(L.loading, 1500)
    await new Promise((resolve) => requestAnimationFrame(resolve))
    try {
      if (!token) {
        token = keygen()
        save('guest', token)
      }
      style = read('style') || {
        model: 7,
        paint: 1,
        avatar: S.avatar,
        outfit: 0,
        suffix: Math.floor(Math.random() * 100),
      }
      scene ??= socialScene($('#sunView'))
      controls.yaw = 0
      Object.assign(pose, { x: 40, z: -194, yaw: 0 })
      page('')
      $('#sunNote').hidden = true
      if (invited) {
        page('gate')
        $('#sunCode').value = invited
        $('#socialHome span').textContent = L.title
        invited = ''
        try {
          history.replaceState(null, '', location.pathname + location.search)
        } catch {}
      }
      frame(performance.now())
      if (location.protocol !== 'file:')
        send('profile')
          .then((resp) => {
            if (resp && !view && !room) drawHud()
          })
          .catch(() => {})
    } catch (e) {
      root.hidden = true
      $('#home').hidden = false
      console.error(e)
      toast(L.errors.webgl)
    }
  }
}
