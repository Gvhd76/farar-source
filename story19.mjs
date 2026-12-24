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
  // Load each destination with the real save from the previous checkpoint.
  let s = { wallet: 44000, tracked: -1, avatar: 3, heading: 0.286, quality: 0, circle: { count: 3 } }
  const visit = async (x, z, name) => {
    await open({ ...s, x, z, heading: 0.286 })
    await vis('#use')
    assert((await page.innerText('#use')).includes(name))
  }
  await visit(22, -38.7, 'مهراد')
  await act('use')
  await shot('case')
  await act('circle:listen')
  s = await read()
  assert.equal(s.circle.clues, 1)
  assert.equal(s.tracked, 15)
  console.log('PASS first clue and GPS')
  s.drawn = true
  await visit(60, -56.8, 'مانی')
  await shot('maker')
  await act('use')
  await act('safeTalk')
  await shot('choice')
  await act('evidence:private')
  s = await read()
  assert.equal(s.circle.private, true)
  assert.equal(s.drawn, false)
  assert.equal(s.tracked, 16)
  console.log('PASS watchmaker, holster and memory')
  await visit(100, -38.9, 'لاله')
  await shot('flowers')

  await act('use')
  await shot('florist')
  await act('evidence:page')
  s = await read()
  assert.equal(s.circle.clues, 3)
  assert.equal(s.tracked, 14)
  console.log('PASS page and return route')
  s.circle.delay = 0
  await visit(22, -38.7, 'مهراد')
  await act('use')
  await shot('reveal')
  await act('circle:oppose')
  s = await read()
  assert.equal(s.circle.state, 'defeated')
  assert.equal(s.wallet, 66000)
  assert.equal(s.tracked, -1)
  await page.reload()
  await page.tap('#start')
  await vis('#hud')
  await page.tap('#pause')
  await act('mehrad')
  assert.equal(await page.locator('[data-act="circle:oppose"]').count(), 0)
  assert.equal((await read()).wallet, 66000)
  assert.deepEqual(errors, [])
  console.log('PASS peaceful ending, unique reward, save and reload')
} finally {
  await browser.close()
}
