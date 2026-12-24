import { chromium } from 'playwright-core'
import { strict as assert } from 'node:assert'
const browser = await chromium.launch({
  executablePath: '/usr/bin/chromium',
  args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader'],
})
try {
  const ctx = await browser.newContext({
    hasTouch: true,
    isMobile: true,
    viewport: { width: 568, height: 320 },
    serviceWorkers: 'block',
  })
  const p = await ctx.newPage()
  const base = process.env.BASE || 'https://gvhd76.github.io/farar-city/'
  if (!process.env.LIVE)
    await p.route(base + '**', (r) => {
      const file = new URL(r.request().url()).pathname.split('/').pop() || 'index.html'
      return /^[\w.-]+$/.test(file) ? r.fulfill({ path: 'public/' + file }) : r.abort()
    })
  const errors = []
  p.on('pageerror', (e) => {
    errors.push(e.message)
    console.log(String(e.stack).slice(0, 160))
  })
  p.setDefaultTimeout(75000)
  await p.addInitScript(() => (localStorage.farar1 = JSON.stringify({ quality: 0, sound: false })))
  const act = (k) =>
    p
      .locator('[data-act="' + k + '"]:visible')
      .first()
      .tap()
  await p.goto(base)
  await p.waitForSelector('#home.ready')
  await p.tap('#onlineHome')
  await act('createCrew')
  await p.waitForSelector('#copyCode')
  const code = await p.locator('#copyCode').textContent()
  const clients = await ctx.newPage()
  await clients.route(base + '**', (r) =>
    r.request().url().endsWith('socialText.js')
      ? r.fulfill({ path: 'src/socialText.js', contentType: 'text/javascript' })
      : r.request().url().endsWith('room.js')
        ? r.fulfill({ path: 'src/room.js', contentType: 'text/javascript' })
        : r.fulfill({ body: '<!doctype html><title>Test</title>', contentType: 'text/html' }),
  )
  await clients.goto(base)
  await clients.evaluate(async (code) => {
    const { Crew } = await import('./room.js')
    window.guest = new Crew()
    await guest.connect(code, false, [10, 5, 3.14, 3, -1, 0, 0, 0, 0])
  }, code)
  await p.bringToFront()
  await p.waitForSelector('#members button')
  const say = async (text) => clients.evaluate((text) => guest.send(text), text)
  const bubble = p.locator('.roomBubble:not(.ownTalk)')
  await act('back')
  await say('بیا سمت من')
  await p.waitForFunction(() => document.querySelector('#teamPeek')?.textContent.includes('بیا سمت من'))
  await p.waitForTimeout(700)
  assert.equal(await bubble.count(), 0)
  await p.tap('#teamChat')
  assert.match(await p.locator('#feed').textContent(), /بیا سمت من/)
  console.log('PASS chat received at 20m, no distant bubble')
  await clients.evaluate(() => (guest.pose[1] = 17))
  await act('back')
  await say('من رسیدم')
  await p.waitForFunction(
    () => document.querySelector('.roomBubble')?.textContent === 'من رسیدم',
    null,
    { timeout: 8300 },
  )
  await bubble.waitFor({ state: 'detached', timeout: 11500 })
  await p.tap('#teamChat')
  assert.match(await p.locator('#feed').textContent(), /من رسیدم/)
  console.log('PASS speech at 8m, expiry, persistent room history')
  await p.tap('#members button')
  await act('back')
  await say('صبر کن')
  await clients.waitForFunction(() => guest.events.some((e) => e.text === 'صبر کن'))
  await p.waitForTimeout(1600)
  assert.equal(await bubble.count(), 0)
  await p.tap('#teamChat')
  assert.doesNotMatch(await p.locator('#feed').textContent(), /صبر کن/)
  await clients.evaluate(() => guest.leave())
  assert.deepEqual(errors, [])
  console.log('PASS mute covers chat and speech bubbles')
} finally {
  await browser.close()
}
