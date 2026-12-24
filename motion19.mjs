import { chromium } from 'playwright-core'
import { strict as assert } from 'node:assert'
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM || '/usr/bin/chromium',
  args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader'],
})
try {
  const page = await browser.newPage({
    viewport: { width: 876, height: 394 },
    hasTouch: true,
    isMobile: true,
    serviceWorkers: 'block',
  })
  const errors = []
  page.on('pageerror', (e) => {
    errors.push(e.message)
    console.log(e.message)
  })
  page.on('console', (m) => {
    if (m.type() === 'error') console.log(m.text().slice(0, 160))
  })
  page.setDefaultTimeout(135000)
  const shot = async (n) => {
    if (process.env.SHOTS) {
      await page.waitForTimeout(330)
      await page.screenshot({
        path: process.env.SHOTS + '/' + n + '.jpg',
        animations: 'disabled',
        quality: 96,
      })
    }
  }
  const act = (k) =>
    page
      .locator('[data-act="' + k + '"]')
      .first()
      .tap()
  const key = (k) => page.tap('[data-key="' + k + '"]')
  const read = () => page.evaluate(() => JSON.parse(localStorage.farar1))
  const vis = (sel) => page.waitForSelector(sel)
  const hidden = (sel) => page.waitForSelector(sel, { state: 'hidden' })
  await page.addInitScript(() => {
    if (sessionStorage.seed) {
      localStorage.farar1 = sessionStorage.seed
      sessionStorage.removeItem('seed')
    }
  })
  const local = 'http://127.0.0.1:3000/'
  if (process.env.LOCAL) {
    // Serve only the bytes of the offline build and prohibit any network fetches.
    await page.route('**/*', (r) =>
      r.request().url() === local
        ? r.fulfill({ path: 'Farar.html', contentType: 'text/html; charset=utf-8' })
        : r.abort(),
    )
  }
  await page.goto(local)
  const open = async (seed) => {
    await page.evaluate((s) => (sessionStorage.seed = JSON.stringify(s)), {
      quality: 0,
      sound: false,
      ...seed,
    })
    await page.reload()
    await page.tap('#start')
    await vis('#hud')
  }
  await open({
    x: 18,
    z: 18,
    avatar: 3,
    arms: [0, 1, 2],
    weapon: 2,
    drawn: true,
    rounds: [12, 7, 2],
    quality: 0,
  })
  await vis('#magazine')
  await act('magazine')
  await page.waitForFunction(() => JSON.parse(localStorage.farar1).rounds[2] === 3)
  await key('shoot')
  await page.tap('#pause')
  await vis('#overlay')
  const s = await read()
  assert(s.rounds[2] >= 2 && s.rounds[2] < 5 && s.wanted > 0, JSON.stringify([s.rounds, s.wanted]))
  console.log('PASS shotgun shell inserted and reload interrupted by fire', s.rounds)
  await act('studio:face')
  await act('detail:3')
  for (const i of [0, 1, 2, 3]) {
    await act('mood:' + i)
    assert.equal(await page.getAttribute('[data-act="mood:' + i + '"]', 'aria-pressed'), 'true')
    await shot('raha-' + i)
  }
  await act('detail:0')
  await act('mood:2')
  await shot('arad')
  console.log('PASS face preview with four expressions')
  const id = 9,
    x = 32,
    z = 5.6
  await open({
    x,
    z,
    vehicle: id,
    car: { x, z, yaw: 0 },
    owned: [0, 6, id],
    riding: true,
    avatar: 3,
    quality: 1,
  })
  await vis('#hud.inCar')
  await page.keyboard.down('w')
  await page.waitForFunction(() => /^[۱-۹]/.test(document.querySelector('#speed').innerText.trim()))
  await page.keyboard.up('w')
  await shot('ride')
  assert.deepEqual(errors, [])
  console.log('PASS bike controls')
} finally {
  await browser.close()
}
