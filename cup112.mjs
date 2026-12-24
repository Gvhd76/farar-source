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
  const base = 'http://127.0.0.1:3000/'
  const url = process.env.LIVE ? 'https://gvhd76.github.io/farar-city/' : base
  if (!process.env.LIVE) {
    await page.route('**/*', (r) => {
      const file = r.request().url().slice(base.length) || 'index.html'
      return r.request().url().startsWith(base) && /^[a-zA-Z0-9.]+$/.test(file)
        ? r.fulfill({ path: 'public/' + file })
        : r.abort()
    })
  }
  await page.goto(url)
  await page.evaluate(
    () =>
      (sessionStorage.seed = JSON.stringify({
        quality: 0,
        sound: false,
        wallet: 111000,
        day: 2,
        driveView: 0,
      })),
  )
  await page.reload()
  await page.tap('#start')
  await vis('#hud')
  await page.tap('#pause')
  const before = await read()
  await act('cup')
  await vis('#panel.cupPanel')
  await shot('menu')
  await act('startCup')
  await vis('#hud.racing')
  await shot('grid')
  await page.keyboard.down('w')
  await page.waitForFunction(
    () =>
      document.querySelector('#cupCount').textContent === '' &&
      document.querySelector('#cupTime').textContent.length > 0,
  )
  await page.waitForFunction(
    () =>
      parseInt(
        document.querySelector('#speed').textContent.replace(/[۰-۹]/g, (c) => '۰۱۲۳۴۵۶۷۸۹'.indexOf(c)),
      ) > 17,
  )
  await shot('go')
  await page.keyboard.up('w')
  await key('enter')
  await page.waitForFunction(() => document.querySelector('#cupGuide').textContent.includes('بازگشت'))
  await page.tap('#pause')
  await act('restartCup')
  await vis('#hud.racing')
  await hidden('#overlay')
  await page.tap('#pause')
  await act('finishTrial')
  await hidden('#hud.racing')
  await page.tap('#pause')
  const after = await read()
  for (const k of ['wallet', 'vehicle', 'health', 'damage', 'riding', 'wanted', 'x', 'z'])
    assert.deepEqual(after[k], before[k], k)
  console.log('PASS car race, controls, checkpoint reset, pause and exit with no save leak')
  await act('cup')
  await act('course:1')
  await act('mount:1')
  await act('assist')
  await shot('east')
  await act('startCup')
  await vis('#hud.racing.onBike')
  await key('camera')
  await vis('#hud.cockpit')
  await shot('motor')
  await page.tap('#pause')
  await act('finishTrial')
  await hidden('#hud.racing')
  const saved = await read()
  assert.equal(saved.cup.assist, false)
  assert.equal(saved.cup.course, 1)
  assert.equal(saved.cup.bike, true)
  assert.equal(saved.driveView, 0)
  console.log('PASS bike race and saved preferences, original camera restored')
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
