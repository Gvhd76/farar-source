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
  if (!process.env.SMALL)
    await b.addInitScript(() => {
      localStorage.farar1 = JSON.stringify({ x: 10, z: 17, avatar: 3, quality: 0, sound: false })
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
  await b.waitForSelector('#hud.together')
  await wait(a, () => document.querySelector('#members').children.length === 2)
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
  await wait(b, () => document.querySelector('#teamPeek').textContent.includes('بریم روی پل'))
  await b.tap('#teamChat')
  await wait(b, () => document.querySelector('#feed').textContent.includes('بریم روی پل'))
  await act(b, 'reply:1')
  await wait(a, () => document.querySelector('#feed').textContent.includes('بیا سمت من'))
  await shot(a, 'chat')
  if (process.env.EXTRA) {
    await b.context().setOffline(true)
    await wait(b, () => document.querySelector('#crewStatus').textContent.includes('تلاش'))
    await act(b, 'reply:0')
    await b.waitForTimeout(230)
    await b.context().setOffline(false)
    await wait(a, () => document.querySelector('#feed').textContent.includes('من رسیدم'))
    assert.equal(await a.locator('#feed .theirs').count(), 2)
    console.log('PASS temporary network loss, reconnected with one copy per queued message')
  }
  await act(a, 'back')
  await a.waitForSelector('#teamChat')
  await shot(a, 'team')
  await act(b, 'reply:2')
  await wait(a, () => document.querySelector('#teamPeek').textContent.includes('صبر کن'))
  assert.equal(await a.locator('#teamPeek img').count(), 0)
  console.log('PASS quick replies and no free-text input')
  await a.tap('#teamChat')
  await wait(a, () => document.querySelector('#feed').textContent.includes('صبر کن'))
  await a.locator('#members button').first().tap()
  await wait(a, () => !document.querySelector('#feed').textContent.includes('صبر کن'))
  await act(b, 'leave')
  await wait(a, () => document.querySelector('#members').children.length === 1)
  await act(a, 'leave')
  await a.waitForSelector('#hud.together', { state: 'hidden' })
  assert.deepEqual(errors, [])
  console.log('PASS mute and room exit')
} finally {
  await browser.close()
}
