import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
const base = process.env.URL || 'http://localhost:3000/'
const dir = process.env.SHOTS || '/tmp/rally/'
await mkdir(dir, { recursive: true })
const b = await chromium.launch({
  executablePath: process.env.CHROME || '/usr/bin/chromium',
  args: [
    '--enable-unsafe-swiftshader',
    '--use-angle=swiftshader',
    '--disable-background-timer-throttling',
    '--disable-renderer-backgrounding',
  ],
})
const all = [],
  errors = [],
  log = (...a) => console.log(new Date().toISOString().slice(11, 19), ...a)
const sel = (a) => '[data-s="' + a + '"]'
const tap = (p, a) => p.tap(sel(a))
const snap = async (p, a) => p.screenshot({ path: dir + a + '.jpg', quality: 90 })
const both = (f) => Promise.all(all.map(f))
const wait = (ms) => new Promise((r) => setTimeout(r, ms))
async function setup(i) {
  const ctx = await b.newContext({
    viewport: { width: 812, height: 375 },
    hasTouch: true,
    isMobile: true,
    serviceWorkers: 'block',
  })
  const p = await ctx.newPage()
  all.push(p)
  p.setDefaultTimeout(28000)
  p.on('pageerror', (e) => {
    errors.push(e.message)
    console.log(e.stack?.slice(0, 320))
  })
  p.on('response', async (r) => {
    if (r.url().includes('/v1/rally'))
      try {
        const data = await r.json()
        if (data.error) log('bad', i, data.error)
        if (data.room) {
          p.last = data.room
          p.me = data.room.players.find((a) => a.id === data.id)
        }
      } catch {}
  })
  await p.addInitScript(
    (i) => (localStorage.farar1 = JSON.stringify({ quality: 0, sound: false, avatar: i * 3 })),
    i,
  )
  await p.goto(base)
  await p.tap('#socialHome')
  await p.waitForSelector(sel('gate'))
  if (i === 1) {
    await tap(p, 'closet')
    await tap(p, 'avatar:4')
    await tap(p, 'number:1')
    await tap(p, 'wear')
  }
  await tap(p, 'gate')
  return p
}
async function ready(a, z) {
  await both((p) => tap(p, 'ready'))
  await a.waitForSelector(sel('start') + ':enabled')
  await tap(a, 'start')
  await both((p) => p.waitForSelector('#sunStatus:not(:empty)'))
}
try {
  const a = await setup(0)
  await tap(a, 'create')
  const code = await a.locator('#invite').innerText()
  const z = await setup(1)
  await z.fill(
    '#sunCode',
    code.toLowerCase().replace(/\d/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[+d]),
  )
  await tap(z, 'join')
  await z.waitForSelector(sel('ready'))
  await a.waitForSelector('[data-s^="mute:"]')
  await a.tap('[data-s^="mute:"]')
  await tap(z, 'quick:2')
  await wait(1500)
  assert(!(await a.locator('#sunFeed').innerText()).includes('آفرین'))
  await a.tap('[data-s^="mute:"]')
  await a.waitForFunction(() => document.querySelector('#sunFeed')?.textContent.includes('آفرین'))
  await snap(a, 'lobby')
  await ready(a, z)
  await a.keyboard.down('w')
  const cdp = await z.context().newCDPSession(z)
  const gas = await z.locator('[data-bit="1"]').boundingBox()
  await cdp.send('Input.dispatchTouchEvent', {
    type: 'touchStart',
    touchPoints: [{ x: gas.x + gas.width / 2, y: gas.y + gas.height / 2, id: 1 }],
  })
  log('start')
  await snap(a, 'count')
  for (let i = 0; i < 20; i++) {
    await wait(4800)
    log(...all.map((p) => [p.last?.phase, p.me?.step, Math.round(p.me?.s || 0), p.me?.keys, p.me?.out]))
    if (i === 2) await snap(z, 'drive')
    if (i === 6) await snap(a, 'street')
    if (all.every((p) => p.last?.phase === 'results')) break
  }
  await a.keyboard.up('w')
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
  await both((p) => p.waitForSelector(sel('claim')))
  log('finish', a.me.finish, z.me.finish)
  assert.equal(
    await a
      .locator('.sPlayer b')
      .allTextContents()
      .then((x) => x.join()),
    await z
      .locator('.sPlayer b')
      .allTextContents()
      .then((x) => x.join()),
  )
  await snap(z, 'results')
  await both((p) => tap(p, 'claim'))
  await both((p) => p.waitForSelector(sel('reward')))
  await both((p) => tap(p, 'reward'))
  await both((p) => tap(p, 'buy'))
  await both((p) => p.waitForSelector(sel('gate')))
  await wait(2500)
  await snap(z, 'reward')
  for (const p of all)
    assert.equal(await p.evaluate(() => JSON.parse(localStorage['rally.style']).paint), 4)
  log('reward x2 applied')
  await both((p) => tap(p, 'gate'))
  await tap(a, 'create')
  const code2 = await a.locator('#invite').innerText()
  await z.fill('#sunCode', code2)
  await tap(z, 'join')
  await ready(a, z)
  await both((p) => p.keyboard.down('w'))
  await wait(5200)
  await z.context().setOffline(true)
  await z.waitForSelector('#sunNet:not([hidden])')
  await snap(z, 'lost')
  await wait(13600)
  assert(a.last.players.some((p) => p.out))
  log(
    'offline',
    await z.locator('#sunNet').innerText(),
    a.last.players.map((p) => p.out),
  )
  await z.context().setOffline(false)
  await z.waitForFunction(() => document.querySelector('#sunCount')?.textContent.includes('ناتمام'))
  await snap(z, 'recovered')
  await both((p) => p.keyboard.up('w'))
  await both((p) => tap(p, 'pause'))
  await both((p) => tap(p, 'back'))
  await both((p) => p.waitForSelector(sel('gate')))
  assert.deepEqual(errors, [])
  log('passed')
} finally {
  await b.close()
}
