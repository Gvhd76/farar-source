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
  page.setDefaultTimeout(130000)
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
  const ride = (x, z, yaw = 0) => ({
    x,
    z,
    car: { x, z, yaw },
    vehicle: 0,
    riding: true,
    heading: yaw + 0.286,
  })
  await open({
    ...ride(35, -5.7),
    hour: 15,
    quality: 1,
    health: 36,
    circle: { state: 'defeated', ending: 'peace', clues: 3 },
  })
  await vis('#hud.inCar')
  await shot('desk')
  await page.keyboard.down('u')
  await shot('rear')
  await page.keyboard.up('u')
  await vis('#use')
  await act('use')
  await shot('brief')
  await act('pickup')
  await hidden('#overlay')
  await page.waitForFunction(() => JSON.parse(localStorage.farar1).report.helped)
  let s = await read()
  assert.equal(s.health, 61)
  assert.equal(s.tracked, 18)
  console.log('PASS car pickup, GPS, assistance after injury')
  await open({ ...s, ...ride(-100, 5.7, Math.PI), quality: 1 })
  await vis('#hud.inCar')
  await shot('wall')
  await act('use')
  await page.waitForSelector('#hud.inCar', { state: 'hidden' })
  await vis('#use')
  assert.equal((await read()).report.step, 2)
  await act('use')
  await vis('#lens')
  await shot('viewfinder')
  await vis('#takeShot:enabled')
  await act('shutter')
  await vis('.newsprint img')
  await shot('proof')
  assert((await page.locator('.newsprint img').evaluate((img) => img.naturalWidth)) === 640)
  await act('publish:paper')
  await shot('paper')
  s = await read()
  assert.equal(s.report.step, 4)
  assert.equal(s.wallet, 91000)
  console.log('PASS stop, photo, local newspaper and one payment')
  await page.reload()
  await page.tap('#start')
  await vis('#hud')
  await page.tap('#pause')
  await act('press')
  await vis('.newsprint img')
  assert.equal(await page.locator('[data-act="publish:paper"]').count(), 0)
  assert.equal((await read()).wallet, 91000)
  assert.deepEqual(errors, [])
  console.log('PASS reopening saved edition')
} finally {
  await browser.close()
}
