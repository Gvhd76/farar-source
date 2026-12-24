import { legacyQuick as say } from './socialText'
import { crew, meetings, newCode, pretty, parseCode } from './room'
import { $, state as S, icon, names, num, toast, dist, cars } from './shared'
const title = (pid, who) => names[who] + ' · ' + pid.slice(0, 4).toUpperCase()

const problem = {
  server: 'سرویس اتاق پاسخ درست نداد. دوباره تلاش کن.',
  origin: 'این مرورگر دسترسی به اتاق رو محدود کرده. لینک رو در Chrome باز کن.',
  timeout: 'پاسخ سرویس اتاق طول کشید. دوباره تلاش کن.',
  network: 'مرورگر به سرویس اتاق دسترسی نداره. لینک رو در Chrome یا از مسیر مستقیم باز کن.',
  pose: 'موقعیت بازیکن معتبر نیست. به شهر برگرد و دوباره امتحان کن.',
  full: 'اتاق پر شده. حداکثر ۶ نفر می‌تونن وارد بشن.',
  gone: 'اتاق پیدا نشد یا بسته شده. کد رو از دوستت بگیر.',

  code: 'کد ۱۶ کاراکتری یا لینک دعوت رو وارد کن.',
  exists: 'کد تکراریه، دوباره اتاق بساز.',
}
export function friends({ modal, btn, play, close, enterLandscape }) {
  const home = $('#home'),
    hud = $('#hud'),
    roomButton = $('#teamChat')
  let busy = false,
    unread = 0,
    peekTimer,
    oldSignature = ''
  let advertised
  let invite = location.hash.startsWith('#room=') ? parseCode(location.hash) : ''
  const lobbyOpen = () => !$('#overlay').hidden && $('#panel').classList.contains('crewPanel')
  function show() {
    if (crew.active) return chat()
    if (!['https:', 'http:'].includes(location.protocol) || !globalThis.crypto?.subtle) {
      modal(
        'online',
        'بازی گروهی',
        '<p>برای بازی با دوستات، نسخهٔ اینترنتی رو باز کن.</p><a class="flat gold" href="https://gvhd76.github.io/farar-city/">ورود به نسخهٔ آنلاین</a>',
      )
      if (invite && location.protocol === 'https:') {
        const link = $('#panel a')
        if (link) {
          link.href = 'https://farar-city-rooms.foggybush33.chatgpt.site/play/#room=' + invite
          link.textContent = 'باز کردن مستقیم دعوت در مرورگر'
        }
      }
      return
    }
    modal(
      'online',
      'بازی با دوستان',
      '<div class="joinGrid"><section><div class="crewSymbol">' +
        icon('Users') +
        '</div><strong>شهر مشترک</strong><p>برای ۲ تا ۶ نفر اتاق بساز و لینک دعوت رو فقط به دوستات بده.</p>' +
        btn('createCrew', 'ساخت اتاق', 'Users', 'gold') +
        '</section><section><strong>دعوت شدی؟</strong><label for="room">کد اتاق یا لینک دعوت</label><input id="room" type="text" autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="230" placeholder="XXXX-XXXX-XXXX-XXXX">' +
        btn('join', 'ورود به اتاق', 'Play', 'joinNow') +
        '</section></div><div id="crewNotice" role="status">با هم به سه نقطهٔ بنفش برسید. پول، وسایل، مأموریت‌های شخصی و ترافیک هر بازیکن جداست.</div>',
      'joinPanel',
    )
    const field = $('#room')
    field.value = pretty(invite)
    field.onkeydown = (e) => {
      if (e.key === 'Enter' && !e.isComposing) {
        e.preventDefault()
        connect(false)
      }
    }
    field.onfocus = () => field.select()
  }
  async function connect(create) {
    if (busy || crew.active) return
    const code = create ? newCode() : parseCode($('#room').value)
    if (!code) {
      $('#crewNotice').textContent = problem.code
      return
    }
    busy = true
    $('#room').blur()
    if (matchMedia('(pointer:coarse)').matches && !document.fullscreenElement) enterLandscape()
    const msg = $('#crewNotice')
    msg.textContent = 'در حال وصل شدن به شهر…'
    const buttons = Array.from($('#panel').querySelectorAll('button'))
    buttons.forEach((b) => (b.disabled = true))
    let connected = false
    crew.onRetry = (n) => {
      msg.textContent = 'تلاش دوباره برای اتصال • ' + num(n) + ' از ۳'
    }
    try {
      await crew.connect(code, create, [
        S.x,
        S.z,
        S.heading,
        S.avatar,
        S.riding ? S.vehicle : -1,
        S.outfit,
        0,
        S.colors[S.vehicle],
        0,
      ])
      if (!crew.active) return
      connected = true
      try {
        if (location.hash.startsWith('#room='))
          history.replaceState(null, '', location.pathname + location.search)
      } catch {}
      invite = ''
      if (!home.hidden) await play()
      else close()
      if (!home.hidden) {
        crew.leave()
        return
      }
      if (create) chat()
      else toast('وارد اتاق شدی • گفت‌وگو زیر نقشه‌ست')
    } catch (e) {
      if (connected && crew.active) crew.leave()
      msg.textContent = connected
        ? 'شهر بارگذاری نشد. بازی رو در Chrome باز کن.'
        : problem[e.message] || 'این مرورگر امکان ورود امن رو نداره. لینک رو در Chrome باز کن.'
      if (
        !connected &&
        !['full', 'gone', 'exists', 'code', 'pose'].includes(e.message) &&
        location.hostname !== 'farar-city-rooms.foggybush33.chatgpt.site' &&
        location.protocol === 'https:'
      ) {
        const alt = document.createElement('a')
        alt.href =
          'https://farar-city-rooms.foggybush33.chatgpt.site/play/' + (create ? '' : '#room=' + code)
        alt.textContent = create ? 'ساخت از مسیر مستقیم' : 'ورود از مسیر مستقیم'
        alt.rel = 'noreferrer'
        msg.append(' ', alt)
      }
    } finally {
      crew.onRetry = null
      busy = false
      buttons.forEach((b) => (b.disabled = false))
    }
  }
  const url = () => new URL('./', location.href).href + '#room=' + crew.code
  async function copy(value) {
    try {
      await navigator.clipboard.writeText(value)
      toast('کپی شد', 1200)
    } catch {
      const field = $('#crewAddress')
      if (field) {
        field.hidden = false
        field.value = value
        field.focus()
        field.select()
      }
    }
  }
  function chat() {
    if (!crew.active) return show()
    unread = 0
    oldSignature = ''
    $('#teamPeek').hidden = true
    modal(
      'chat',
      'گفت‌وگوی اتاق',
      '<div class="crewGrid"><section class="crewInfo"><div id="crewStatus"></div><button id="copyCode" data-act="copyCode" dir="ltr" aria-label="کپی کد اتاق">' +
        pretty(crew.code) +
        ' ' +
        icon('Copy') +
        '</button>' +
        btn('invite', 'کپی لینک دعوت', 'Copy', 'invite') +
        '<input id="crewAddress" aria-label="لینک اتاق" readonly hidden><div id="members"></div><button data-act="leave" class="exitCrew">' +
        icon('LogOut') +
        ' خروج از اتاق</button></section>' +
        '<section class="textChat"><div id="feed" role="log" aria-live="polite"></div><div id="replies">' +
        say.map((s, i) => '<button data-act="reply:' + i + '">' + s + '</button>').join('') +
        '</div>' +
        '</section></div>' +
        '<footer class="crewFooter"><span id="teamTask"></span>' +
        btn('roof', 'مبارزه', 'Crosshair', 'duelEntry') +
        btn('back', 'برگشت به شهر', 'Play', 'gold') +
        '</footer>',
      'crewPanel',
    )
    refresh({})
  }
  async function send(text) {
    if (!(await crew.send(text))) {
      toast('چند لحظه صبر کن و دوباره بفرست')
      return
    }
  }
  function append(parent, tag, text, cls = '') {
    const el = document.createElement(tag)
    el.textContent = text
    el.className = cls
    parent.append(el)
    return el
  }
  function renderMessages() {
    const feed = $('#feed'),
      bottom = feed.scrollHeight - feed.clientHeight - feed.scrollTop < 52
    const key = crew.events.at(-1)?.seq + ' ' + [...crew.muted].join()
    if (feed.dataset.key === key) return
    feed.dataset.key = key
    feed.replaceChildren()
    for (const ev of crew.events) {
      if (crew.muted.has(ev.id)) continue
      const mine = ev.id === crew.me
      const bubble = append(feed, 'div', '', mine ? 'mine' : 'theirs')
      append(bubble, 'small', mine ? 'شما' : title(ev.id, ev.who))
      const text = append(bubble, 'div', ev.text)
      text.dir = 'auto'
    }
    if (!feed.childNodes.length)
      append(
        feed,
        'div',
        'اینجا با هم‌تیمی‌ها حرف بزن. برای بی‌صدا کردن پیام‌های یک نفر روی اسمش بزن.',
        'firstNote',
      )
    if (bottom || crew.events.at(-1)?.id === crew.me) feed.scrollTop = feed.scrollHeight
  }
  function refresh({ fresh = [], advance, error, left }) {
    hud.classList.toggle('together', crew.active)
    if (left) {
      unread = 0
      $('#teamPeek').hidden = true
      $('#teamPeek').textContent = ''
      if (lobbyOpen()) $('#panel').replaceChildren()
    }
    if (error) {
      if (lobbyOpen()) close()
      toast(problem[error] || 'اتصال به گروه قطع شد')
      return
    }
    if (!crew.active) return
    const members = crew.group.size + 1,
      stage = crew.stage,
      place = meetings[stage]
    const online = crew.state === 'ready',
      open = lobbyOpen()
    if (
      crew.roof?.phase === 'lobby' &&
      crew.roof.id !== advertised &&
      !crew.roof.ids.includes(crew.me)
    ) {
      advertised = crew.roof.id
      toast('دعوت به مبارزه • از گفت‌وگو وارد شو', 4000)
    }
    const incoming = fresh.filter((q) => q.id !== crew.me && !crew.muted.has(q.id))
    if (!open && incoming.length) {
      unread += incoming.length
      const ev = incoming.at(-1)
      const peek = $('#teamPeek')
      peek.textContent = title(ev.id, ev.who) + '　' + ev.text
      peek.hidden = false
      clearTimeout(peekTimer)
      peekTimer = setTimeout(() => (peek.hidden = true), 4700)
    }
    if (advance)
      toast(place ? 'قرار بعدی • ' + place.name : 'سه قرار کامل شد! با هم به پل آبی رسیدید.', 2850)
    const tag = online ? 'گفت‌وگو • ' + num(members) : 'اتصال مجدد…'
    $('#crewCount').textContent = tag
    $('#crewUnread').textContent = unread ? num(unread) : ''
    if (!open) return
    $('#crewStatus').textContent = online
      ? num(members) + ' از ۶ نفر' + (crew.pending.length ? ' • در حال ارسال…' : ' • متصل')
      : 'تلاش برای اتصال…'
    $('#teamTask').textContent =
      crew.roof?.phase === 'lobby'
        ? 'مبارزه در انتظار • ' + num(crew.roof.ids.length) + ' از ۴ نفر'
        : place
          ? 'قرار ' + num(stage + 1) + ' از ۳ • دو نفر به «' + place.name + '» برسید.'
          : 'هر سه قرار کامل شد!'
    const sig =
      [...crew.group].map(([id, q]) => id + '/' + q[3] + '/' + q[4]).join('|') +
      ':' +
      [...crew.muted].join()
    if (sig !== oldSignature) {
      oldSignature = sig
      const roster = $('#members')
      roster.replaceChildren()
      append(roster, 'div', title(crew.me, S.avatar) + ' • شما')
      for (const [id, q] of crew.group) {
        const el = append(
          roster,
          'button',
          title(id, q[3]) + ' • ' + (crew.muted.has(id) ? 'بی‌صدا' : cars[q[4]] || 'پیاده'),
        )
        el.onclick = () => {
          if (crew.muted.has(id)) crew.muted.delete(id)
          else crew.muted.add(id)
          refresh({})
        }
      }
    }
    renderMessages()
  }
  function actions(action, a) {
    switch (action) {
      case 'online':
        show()
        break
      case 'join':
        connect(false)
        break
      case 'createCrew':
        connect(true)
        break
      case 'leave':
        crew.leave()
        close()
        toast('از اتاق بیرون اومدی')
        break
      case 'invite':
        copy(url())
        break
      case 'copyCode':
        copy(crew.code)
        break
      case 'reply':
        send(say[+a])
        break
      default:
        return false
    }
    return true
  }
  crew.notify = refresh
  // Mobile browsers often suspend the page while an invitation is being shared.
  const resume = () => {
    if (crew.active && !document.hidden) crew.poll()
  }
  window.addEventListener('pageshow', resume)
  document.addEventListener('visibilitychange', resume)
  window.addEventListener('online', resume)
  $('#teamChat').innerHTML =
    icon('MessageCircle') + '<span id="crewCount"></span><b id="crewUnread"></b>'
  const refreshHash = () => {
    if (crew.active || !location.hash.startsWith('#room=')) return
    invite = parseCode(location.hash)
    show()
  }
  window.addEventListener('hashchange', refreshHash)
  if (invite) queueMicrotask(refreshHash)
  return { actions, busy: () => busy }
}
export function groupGuide(p, yaw) {
  if (!crew.active) return
  const q = meetings[crew.stage]
  const el = $('#teamNav')
  if (!q) {
    if (el.dataset.hint !== 'done') {
      el.dataset.hint = 'done'
      el.textContent = 'هر سه قرار کامل شد'
    }
    return
  }
  const d = dist(q, p)
  const hint = d <= q.r ? 'منتظر هم‌تیمی…' : q.name + ' • ' + num(d) + ' متر'
  if (el.dataset.hint !== hint) {
    el.dataset.hint = hint
    el.innerHTML = icon('Navigation') + '<span></span>'
    el.lastChild.textContent = hint
  }
  if (el.firstElementChild)
    el.firstElementChild.style.transform =
      'rotate(' + (Math.atan2(q.x - p.x, p.z - q.z) - yaw - Math.PI / 4) + 'rad)'
}
