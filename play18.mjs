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
    x: 22,
    z: -38.8,
    heading: 0,
    tracked: 14,
    arms: [0, 1, 2],
    weapon: 1,
    avatar: 3,
    quality: 1,
    circle: { count: 5 },
    rounds: [12, 7, 5],
    drawn: false,
  })
  await vis('#use')
  await shot('sun')
  await page.tap('#use')
  await vis('[data-act="circle:listen"]')
  await shot('dossier')
  await act('circle:listen')
  await hidden('#overlay')
  assert.equal((await read()).circle.clues, 1)
  await act('draw')
  await vis('#magazine')
  await shot('ammo')
  await act('magazine')
  await page.waitForFunction(() => JSON.parse(localStorage.farar1).rounds[1] === 30)
  await key('aim')
  await shot('sight')
  await key('shoot')
  await page.waitForTimeout(500)
  await page.tap('#pause')
  await vis('#overlay')
  const s = await read()
  assert(s.rounds[1] < 30)
  assert.equal(s.circle.clues, 1)
  await act('mehrad')
  await vis('.sunfile')
  await act('back')
  await page.tap('#pause')
  await act('studio:arms')
  await act('detail:1')
  await shot('m4')
  await act('pose')
  await act('demo:4')
  await shot('shooting')
  await act('demo:5')
  await shot('reload')
  await act('pose')
  await act('detail:2')
  await shot('pump')
  await act('detail:0')
  await shot('colt')
  assert.deepEqual(errors, [])
  console.log('PASS circle conversation, magazine refill, aim, shoot, save', s.rounds)
} finally {
  await browser.close()
}
