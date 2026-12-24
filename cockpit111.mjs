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
  const ride = (vehicle, weather = 1, driveView = 0) => ({
    x: 3,
    z: 58,
    vehicle,
    car: { x: 3, z: 58, yaw: 0 },
    owned: [0, 6, vehicle],
    riding: true,
    weather,
    day: 2,
    hour: 15,
    avatar: 3,
    quality: 1,
    driveView,
    tracked: 4,
  })
  await open(ride(8))
  await vis('#hud.inCar')
  await key('camera')
  await vis('#hud.cockpit')
  assert.equal((await read()).driveView, 1)
  await hidden('#toast')
  await shot('soren')
  await page.keyboard.down('w')
  await page.waitForFunction(() => /^[۱-۹]/.test(document.querySelector('#speed').textContent.trim()))
  await page.keyboard.down('d')
  await shot('turn')
  await page.keyboard.up('d')
  await page.keyboard.up('w')
  await page.keyboard.down('u')
  await hidden('#hud.cockpit')
  await shot('back')
  await page.keyboard.up('u')
  await vis('#hud.cockpit')
  for (const n of [2, 3, 0]) {
    await key('camera')
    assert.equal((await read()).driveView, n)
  }
  console.log('PASS car, turn, rear view, camera preference')
  await open({ ...ride(7, 2, 1), day: 3 })
  await vis('#hud.cockpit')
  await hidden('#toast')
  await shot('rain')
  await open({ ...ride(9, 1, 1), day: 1 })
  await vis('#hud.cockpit')
  await hidden('#toast')
  await shot('bike')
  await key('aim')
  await vis('#focus')
  await hidden('#hud.cockpit')
  await key('aim')
  await vis('#hud.cockpit')
  assert.deepEqual(errors, [])
  console.log('PASS weather, motorbike and aiming')
} finally {
  await browser.close()
}
