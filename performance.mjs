import { chromium } from 'playwright-core'
import { strict as assert } from 'node:assert'
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM || '/usr/bin/chromium',
  args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader'],
})
try {
  const p = await browser.newPage({
    viewport: { width: 876, height: 394 },
    isMobile: true,
    hasTouch: true,
    serviceWorkers: 'block',
  })
  p.setDefaultTimeout(45000)
  const errors = []
  p.on('pageerror', (err) => {
    errors.push(err.message)
    console.error(err.message)
  })
  p.on('console', (m) => {
    if (m.type() === 'error') console.error(m.text().slice(0, 200))
  })
  const act = (k) =>
    p
      .locator('[data-act="' + k + '"]:visible')
      .first()
      .tap()
  const wait = (s) => p.waitForSelector(s)
  const shot = async (n) => {
    if (process.env.SHOTS)
      await p.screenshot({ path: process.env.SHOTS + '/' + n + '.jpg', quality: 94 })
  }
  const read = () => p.evaluate(() => JSON.parse(localStorage.farar1))
  const touch = await p.context().newCDPSession(p)
  const down = async (k) => {
    const b = await p.locator('[data-key="' + k + '"]').boundingBox()
    await touch.send('Input.dispatchTouchEvent', {
      type: 'touchStart',
      touchPoints: [{ x: b.x + b.width / 2, y: b.y + b.height / 2 }],
    })
  }
  const up = () => touch.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
  await p.goto(process.env.URL || 'http://127.0.0.1:3000/')
  await p.evaluate(
    () =>
      (localStorage.farar1 = JSON.stringify({
        health: 67,
        avatar: 0,
        quality: 0,
        day: 2,
        drawn: true,
        sound: false,
        wallet: 75000,
        weapon: 1,
        arms: [0, 1],
      })),
  )
  await p.reload()
  await p.tap('#start')
  await wait('#draw.drawn')
  await p.tap('#pause')
  const before = await read()
  await act('spar')
  await wait('#hud.boxing')
  assert(!(await p.isVisible('[data-key="shoot"]')))
  await down('guard')
  await wait('#rivals .open')
  await shot('guard')
  await up()
  assert.equal(await p.locator('.health i').evaluate((e) => e.style.width), '100%')
  await down('hit')
  await p.waitForFunction(() => document.querySelector('#hits').textContent.includes('هوک'))
  await shot('combo')
  await wait('[data-act="spar"]')
  await up()
  await shot('won')
  assert((await p.innerText('.panelTitle')).includes('بردی'))
  const check = async () => {
    const now = await read()
    for (const k of ['health', 'wallet', 'wanted', 'x', 'z', 'drawn', 'weapon', 'vehicle', 'riding']) {
      assert.equal(now[k], before[k], k)
    }
  }
  await check()
  console.log('PASS guard, counter, three-hit combo, win and preservation of save')
  await act('spar')
  await p.waitForFunction(() => document.querySelector('.health i').style.width === '86%')
  await p.tap('#pause')
  await act('finishSpar')
  await wait('#hud:not(.boxing) #draw.drawn')
  await p.tap('#pause')
  await check()
  await act('prefs')
  await act('set:aimRate:0')
  await act('set:steerRate:2')
  const prefs = await read()
  assert.equal(prefs.aimRate, 0)
  assert.equal(prefs.steerRate, 2)
  console.log('PASS retry, damage, exit mid-practice, steering and aim preferences')
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
