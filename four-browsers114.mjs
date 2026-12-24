import { chromium } from 'playwright-core'
import { strict as assert } from 'node:assert'
const browser = await chromium.launch({
  executablePath: '/usr/bin/chromium',
  args: [
    '--enable-unsafe-swiftshader',
    '--use-angle=swiftshader',
    '--disable-backgrounding-occluded-windows',
    '--disable-renderer-backgrounding',
    '--disable-background-timer-throttling',
  ],
})
const base = process.env.BASE || 'https://gvhd76.github.io/farar-city/'
const pages = [],
  errors = []
async function user() {
  const ctx = await browser.newContext({
    hasTouch: true,
    isMobile: true,
    viewport: { width: 640, height: 360 },
  })
  await ctx.grantPermissions(['clipboard-write', 'clipboard-read'], { origin: new URL(base).origin })
  const p = await ctx.newPage()
  await p.addInitScript(
    (avatar) => (localStorage.farar1 = JSON.stringify({ quality: 0, sound: false, avatar })),
    pages.length,
  )
  p.setDefaultTimeout(75000)
  p.on('pageerror', (e) => errors.push(e.message))
  pages.push(p)
  return p
}
const act = (p, k) =>
  p
    .locator('[data-act="' + k + '"]:visible')
    .first()
    .tap()
try {
  const a = await user()
  await a.goto(base)
  await a.waitForSelector('#home.ready')
  await a.tap('#onlineHome')
  await act(a, 'createCrew')
  await a.waitForSelector('#replies button')
  await act(a, 'invite')
  await a.waitForFunction(() => document.querySelector('#toast').textContent.includes('کپی'))
  const invite = await a.evaluate(() => navigator.clipboard.readText())
  assert(invite.startsWith(base + '#room='))
  await act(a, 'roof')
  await act(a, 'enterRoof')
  await a.waitForSelector('#roofBegin')
  console.log('PASS host waiting in the cargo arena')
  for (let i = 1; i < 4; i++) {
    const p = await user()
    await p.goto(invite)
    await p.waitForSelector('#room')
    await act(p, 'join')
    await p.waitForSelector('#hud.together')
    await p.tap('#teamChat')
    await act(p, 'roof')
    await act(p, 'enterRoof')
    await p.waitForSelector('.roofList')
    await a.waitForFunction(
      (count) => document.querySelectorAll('.roofList span').length === count,
      i + 1,
    )
    console.log('PASS separate mobile session', i + 1, 'joined the lobby')
  }
  await a.bringToFront()
  await a.tap('#roofBegin')
  await Promise.all(
    pages.map((p) =>
      p.waitForFunction(
        () =>
          document.querySelectorAll('.roofName').length === 4 &&
          document.querySelectorAll('.roofName:not([hidden])').length > 0,
      ),
    ),
  )
  await a.waitForTimeout(3600)
  console.log('PASS four rendered arena sessions with visible enemies and shared roster')
  if (process.env.SHOTS) await a.screenshot({ path: process.env.SHOTS + '/publicFour.jpg', quality: 94 })
  const names = await a.locator('.roofName:visible').evaluateAll((ns) =>
    ns.map((n) => {
      const b = n.getBoundingClientRect()
      return [Math.round(b.x + b.width / 2), Math.round(b.bottom)]
    }),
  )
  assert(names.length >= 1)
  for (const [x, y] of names) {
    if (await a.locator('#roofDone').count()) break
    await a.touchscreen.tap(x, y + 17)
    await a.keyboard.down('Space')
    await a.waitForTimeout(3020)
    await a.keyboard.up('Space')
  }
  const scores = await Promise.all(
    pages.map(async (p) => {
      await p.waitForSelector('#roofDone', { timeout: 85000 })
      const status = await p.locator('#roofDialog strong').textContent()
      const text = await p.locator('#roofDialog p').textContent()
      console.log('result', status, text)
      return status
    }),
  )
  assert.equal(scores.filter((s) => s.includes('برنده شدی')).length, 1)
  assert.equal(new Set(scores).size, 2)
  await Promise.all(
    pages.map(async (p) => {
      await p.tap('#roofDone')
      await p.waitForSelector('#hud.together')
    }),
  )
  assert.deepEqual(errors, [])
  console.log('PASS identical winner in four browsers and all back in city')
} finally {
  await browser.close()
}
