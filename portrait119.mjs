import { chromium } from 'playwright-core'
import { mkdirSync } from 'node:fs'
import assert from 'node:assert/strict'
const dir = process.env.SHOTS || '../scratch/v119/'
mkdirSync(dir, { recursive: true })
const browser = await chromium.launch({
  executablePath: '/usr/bin/chromium',
  args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader'],
})
const page = await browser.newPage({
  viewport: { width: 980, height: 458 },
  deviceScaleFactor: 1,
  hasTouch: true,
  isMobile: true,
  serviceWorkers: 'block',
})
page.setDefaultTimeout(85000)
const errors = []
page.on('pageerror', (e) => {
  errors.push(e.message)
  console.log(e.message)
})
page.on('console', (m) => {
  if (m.type() === 'error') console.log(m.text().slice(0, 250))
})
const tap = (s) => page.tap(s),
  act = (s) => tap('[data-act="' + s + '"]'),
  snap = async (s) => {
    await page.waitForTimeout(330)
    await page.screenshot({ path: dir + s + '.jpg', quality: 94 })
    console.log(s)
  }
try {
  await page.addInitScript(() => {
    localStorage.farar1 = JSON.stringify({ started: true, x: 10, z: 25, sound: false, quality: 1 })
  })
  if (process.env.SINGLE) {
    await page.route('**/*', (r) =>
      r.request().url() === 'http://localhost:3000/Farar.html'
        ? r.fulfill({ path: 'Farar.html', contentType: 'text/html; charset=utf-8' })
        : r.abort(),
    )
  }
  await page.goto(
    process.env.SINGLE
      ? 'http://localhost:3000/Farar.html'
      : process.env.URL || 'http://localhost:3000/',
  )
  await tap('#pick')
  await act('choose:6')
  await snap('picker')
  await act('confirm')
  await page.waitForSelector('#hud')
  await snap('player')
  await tap('#pause')
  await act('studio:face')
  await snap('studio')
  if (process.env.PORTRAIT) {
    await page.addStyleTag({
      content:
        '#bay {width:856px!important;height:856px!important;position:fixed!important;top:0!important;left:0!important} #bay>*:not(canvas){display:none!important}',
    })
    await page.setViewportSize({ width: 980, height: 890 })
    await page.waitForTimeout(500)
    await page.locator('#bay canvas').screenshot({ path: dir + 'big.jpg', quality: 97 })
    await page.evaluate(() => document.head.lastElementChild.remove())
    await page.setViewportSize({ width: 980, height: 458 })
  }
  await act('mood:2')
  await act('pose')
  await act('demo:2')
  await snap('running')
  await act('pose')
  await act('detail:3')
  await snap('other')
  await act('detail:6')
  await act('wearFace:6')
  assert.equal(await page.evaluate(() => JSON.parse(localStorage.farar1).avatar), 6)
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
