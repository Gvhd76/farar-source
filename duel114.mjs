import { chromium } from 'playwright-core'
import { strict as assert } from 'node:assert'
const browser = await chromium.launch({
  executablePath: '/usr/bin/chromium',
  args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader'],
})
const base = process.env.BASE || 'https://gvhd76.github.io/farar-city/'
const errors = []
async function user() {
  const ctx = await browser.newContext({
    hasTouch: true,
    isMobile: true,
    viewport: { width: process.env.SMALL ? 568 : 812, height: process.env.SMALL ? 320 : 375 },
    serviceWorkers: 'block',
  })
  await ctx.grantPermissions(['clipboard-write', 'clipboard-read'], { origin: new URL(base).origin })
  const p = await ctx.newPage()
  if (!process.env.LIVE && !process.env.BASE)
    await p.route(base + '**', (r) => {
      const file = new URL(r.request().url()).pathname.split('/').pop() || 'index.html'
      return /^[\w.-]+$/.test(file) ? r.fulfill({ path: 'public/' + file }) : r.abort()
    })
  p.setDefaultTimeout(75000)
  p.on('pageerror', (e) => {
    errors.push(e.message)
    console.log(e.message.slice(0, 120))
  })
  p.on('console', (m) => {
    if (m.type() === 'error') console.log(m.text().slice(0, 110))
  })
  return p
}
async function shot(p, n) {
  if (!process.env.SHOTS) return
  await p.waitForTimeout(300)
  await p.screenshot({ path: process.env.SHOTS + '/' + n + '.jpg', quality: 94, animations: 'disabled' })
}
const act = (p, k) =>
  p
    .locator('[data-act="' + k + '"]:visible')
    .first()
    .tap()
const wait = (p, t) => p.waitForFunction(t)
try {
  const a = await user()
  const frames = []
  a.on('response', async (r) => {
    if (!r.url().endsWith('/v1/room') || !r.ok()) return
    try {
      const pose = (await r.json()).group?.[0]?.[1]
      if (pose) frames.push(pose)
    } catch {}
  })
  await a.addInitScript(() => (localStorage.farar1 = JSON.stringify({ quality: 0, sound: false })))
  await a.goto(base)
  await a.waitForSelector('#home.ready')
  await shot(a, 'home')
  await a.tap('#onlineHome')
  await shot(a, 'lobby')
  await act(a, 'createCrew')
  await a.waitForSelector('#replies button')
  await act(a, 'invite')
  await wait(a, () => document.querySelector('#toast').textContent.includes('کپی'))
  const invite = await a.evaluate(() => navigator.clipboard.readText())
  assert(invite.startsWith(base + '#room=') && invite.length === base.length + 22)
  console.log('PASS create and copy invite')
  const b = await user()
  let fails = 0
  if (process.env.LEGACY) {
    await b.addInitScript(() => {
      Object.defineProperty(crypto, 'randomUUID', { value: undefined })
      Object.defineProperty(AbortSignal, 'timeout', { value: undefined })
      Object.defineProperty(CanvasRenderingContext2D.prototype, 'roundRect', { value: undefined })
      history.replaceState = () => {
        throw new DOMException('Unavailable in embedded webview', 'SecurityError')
      }
    })
    await b.route('**/v1/room', async (r) => {
      if (r.request().postDataJSON().op === 'join' && fails++ === 0) return r.abort('failed')
      return r.continue()
    })
  }
  if (process.env.FALLBACK)
    await b.route('**/v1/room', (r) => {
      if (r.request().postDataJSON().op === 'join' && !b.url().includes('/play/')) {
        fails++
        return r.abort('failed')
      }
      return r.continue()
    })
  if (!process.env.SMALL)
    await b.addInitScript(() => {
      localStorage.farar1 = JSON.stringify({
        x: 10,
        z: 17,
        heading: 3.14,
        avatar: 3,
        quality: 0,
        sound: false,
      })
    })
  if (process.env.GUEST) {
    await b.goto(process.env.GUEST)
    await b.waitForSelector('#home.ready')
    await b.tap('#onlineHome')
    await b.fill('#room', invite.split('#room=')[1].toLowerCase().match(/.{4}/g).join('-'))
  } else {
    await b.goto(invite)
    await b.waitForSelector('#room')
  }
  assert.equal((await b.inputValue('#room')).length, 19)
  await act(b, 'join')
  if (process.env.FALLBACK) {
    const link = b.locator('#crewNotice a')
    await link.waitFor({ timeout: 26000 })
    assert.equal(
      await link.getAttribute('href'),
      'https://farar-city-rooms.foggybush33.chatgpt.site/play/#room=' + invite.split('#room=')[1],
    )
    assert.equal(fails, 3)
    await link.tap()
    await b.waitForURL('**/play/#room=*')
    await b.waitForSelector('#room')
    assert.equal((await b.inputValue('#room')).replaceAll('-', ''), invite.split('#room=')[1])
    await act(b, 'join')
    console.log('PASS three blocked joins, direct route preserves original code')
  }
  await b.waitForSelector('#hud.together')
  await wait(a, () => document.querySelector('#members').children.length === 2)
  if (process.env.LEGACY) {
    assert(fails >= 2)
    console.log('PASS older embedded browser, blocked History API, successful retry after failed join')
  }
  console.log(
    process.env.GUEST
      ? 'PASS manual room code, two isolated browsers'
      : 'PASS private link, two isolated browsers',
  )
  if (process.env.EXTRA) {
    await b.keyboard.down('w')
    const start = Date.now()
    while (Date.now() - start < 15000 && !frames.some((q) => q[6] > 0.2)) await b.waitForTimeout(120)
    await b.keyboard.up('w')
    assert(
      frames.some((q) => q[6] > 0.2) &&
        frames.some((q) => Math.hypot(q[0] - frames[0][0], q[1] - frames[0][1]) > 0.03),
    )
    console.log('PASS guest walks, host receives changes to position and gait')
  }
  const message = 'بریم روی پل'
  assert.equal(await a.locator('#chatInput').count(), 0)
  await act(a, 'reply:3')
  await b.waitForSelector('.roomBubble:not(.ownTalk)', { timeout: 12000 })
  assert.equal(await b.locator('.roomBubble:not(.ownTalk)').textContent(), message)
  await b.tap('#teamChat')
  await wait(b, () => document.querySelector('#feed').textContent.includes('بریم روی پل'))
  await act(b, 'reply:1')
  await wait(a, () => document.querySelector('#feed').textContent.includes('بیا سمت من'))
  await act(a, 'back')
  await a.waitForSelector('.roomBubble:not(.ownTalk)', { timeout: 12000 })
  await shot(a, 'speech')
  await a.tap('#teamChat')
  await shot(a, 'chat')
  console.log('PASS proximity bubbles and persistent room log in both directions')
  await act(a, 'roof')
  await act(a, 'enterRoof')
  await a.waitForSelector('#roofBegin')
  await act(b, 'roof')
  await act(b, 'enterRoof')
  await a.waitForFunction(() => document.querySelector('#roofBegin')?.disabled === false)
  await shot(a, 'lobby2')
  await a.tap('#roofBegin')
  await Promise.all([a, b].map((p) => p.waitForSelector('.roofName:visible')))
  await a.waitForTimeout(3600)
  await shot(a, 'match2')
  console.log('PASS consent, synchronized 2-player cargo match and countdown')
  await a.keyboard.down('w')
  await a.waitForTimeout(1820)
  await a.keyboard.up('w')
  await a.waitForTimeout(530)
  await b.tap('#roofChat')
  await b.selectOption('#roofInput', 'صبر کن')
  await b.tap('#roofForm button[type=submit]')
  await wait(a, () =>
    [...document.querySelectorAll('#roofGame .roomBubble')].some((n) =>
      n.textContent.includes('صبر کن'),
    ),
  )
  await shot(a, 'roofBubble')
  for (let i = 0; i < 10; i++) {
    if (await a.locator('#roofDone').count()) break
    const box = await a
      .locator('.roofName:visible')
      .first()
      .boundingBox({ timeout: 2200 })
      .catch(() => null)
    if (!box) break
    await a.touchscreen.tap(box.x + box.width / 2, box.y + box.height + (process.env.SMALL ? 16 : 21))
    await a.keyboard.down('Space')
    await a.waitForTimeout(620)
    await a.keyboard.up('Space')
    console.log('opponent health', await b.locator('#roofLife').textContent())
  }
  await Promise.all([a, b].map((p) => p.waitForSelector('#roofDone')))
  assert((await a.locator('#roofDialog strong').textContent()).includes('برنده شدی'))
  assert(!(await b.locator('#roofDialog strong').textContent()).includes('برنده شدی'))
  await shot(a, 'winner')
  await Promise.all([a, b].map((p) => p.tap('#roofDone')))
  await a.tap('#teamChat')
  await wait(a, () => document.querySelector('#feed').textContent.includes('صبر کن'))
  await b.tap('#teamChat')
  await act(b, 'leave')
  await act(a, 'leave')
  assert.deepEqual(errors, [])
  console.log('PASS in-match chat, 2-player win, same room on return')
} finally {
  await browser.close()
}
