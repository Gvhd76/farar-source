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
  const shot = async (n) =>
    p.screenshot({
      path: (process.env.SHOTS || '../scratch/v115') + '/' + n + '.jpg',
      quality: 94,
      animations: 'disabled',
    })
  await p.addInitScript(() => (localStorage.farar1 = JSON.stringify({ quality: 0, sound: false })))
  const act = (k) =>
    p
      .locator('[data-act="' + k + '"]:visible')
      .first()
      .tap()
  await p.goto(base)
  await p.waitForSelector('#home.ready')
  await shot('compact')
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
    window.testers = [1, 2, 3].map(() => new Crew())
    await Promise.all(
      testers.map((c, i) => c.connect(code, false, [i * 1.6 + 9, 16, 3, [4, 2, 5][i], -1, 0, 0, 0, 0])),
    )
  }, code)
  await p.bringToFront()
  await p.waitForFunction(() => document.querySelector('#members').children.length === 4)
  await shot('compactRoom')
  await act('roof')
  await shot('compactMenu')
  await act('enterRoof')
  await p.waitForSelector('#roofBegin')
  await clients.evaluate(async () => {
    await Promise.all(
      testers.map(async (c) => {
        const s = await c.request('duel', { action: 'join' })
        c.onRoof = true
        c.game = s.state.id
        const tick = async () => {
          if (!c.active) return
          try {
            const r = await c.request('duel', { match: c.game, action: 'poll' })
            c.last = r.state
          } catch {}
          c.timer2 = setTimeout(tick, 500)
        }
        tick()
      }),
    )
  })
  await p.waitForFunction(() => document.querySelectorAll('.roofList span').length === 4)
  await shot('ready4')
  await p.tap('#roofBegin')
  await p.waitForFunction(
    () =>
      document.querySelectorAll('.roofName').length === 4 &&
      document.querySelectorAll('.roofName:not([hidden])').length > 0,
  )
  await p.waitForTimeout(3800)
  await shot('four')
  const tags = await p.locator('.roofName:visible').evaluateAll((ns) =>
    ns.map((n) => {
      const b = n.getBoundingClientRect()
      return [Math.round(b.x + b.width / 2), Math.round(b.bottom)]
    }),
  )
  console.log('PASS four combatants joined, visible target on mobile', tags)
  // The new camera only shows enemies outside cover and in the view cone.
  // Aim down the central passage, away from the stick and radar.
  const target = tags.find(([x, y]) => Math.abs(x - 284) < 58 && y > 35 && y < 270)
  assert(target, 'opposite spawn in the central passage')
  await p.touchscreen.tap(target[0], target[1] + 16)
  for (let i = 0; i < 2; i++) {
    await p.tap('#roofFire')
    await p.waitForTimeout(700)
  }
  await clients.waitForFunction(() => testers.some((c) => c.last?.players[0]?.damage > 0), undefined, {
    timeout: 15000,
  })
  await shot('fourHit')
  await clients.evaluate(async () => {
    for (const c of testers) clearTimeout(c.timer2)
    await Promise.all(testers.map((c) => c.request('duel', { action: 'quit', match: c.game })))
  })
  await p.waitForSelector('#roofDone')
  await shot('fourEnd')
  assert((await p.locator('#roofDialog strong').textContent()).includes('برنده شدی'))
  await p.tap('#roofDone')
  await clients.evaluate(() => testers.forEach((c) => c.leave()))
  await p.tap('#teamChat')
  await act('leave')
  assert.deepEqual(errors, [])
  console.log('PASS mobile aimed shot, all players left and winner returned to the city')
} finally {
  await browser.close()
}
