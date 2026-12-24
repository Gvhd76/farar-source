import { chromium } from 'playwright-core'
import { strict as assert } from 'node:assert'
import { mkdirSync } from 'node:fs'
const root = process.env.URL || 'http://localhost:3000/'
const dir = process.env.SHOTS || '../scratch/v119/plays/'
mkdirSync(dir, { recursive: true })
const browser = await chromium.launch({
  executablePath: '/usr/bin/chromium',
  args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader'],
})
const page = await browser.newPage({
  isMobile: true,
  hasTouch: true,
  viewport: { width: 980, height: 458 },
  serviceWorkers: 'block',
})
page.setDefaultTimeout(180000)
const errors = []
page.on('pageerror', (e) => {
  errors.push(e.message)
  console.log(e.message)
})
page.on('console', (m) => {
  if (m.type() === 'error') {
    errors.push(m.text())
    console.log(m.text().slice(0, 200))
  }
})
async function scene(opts, label, selector, text) {
  await page.evaluate((s) => (sessionStorage.scenario = JSON.stringify(s)), {
    x: 1,
    z: -41,
    heading: -1.22,
    tracked: 23,
    avatar: 6,
    quality: 2,
    started: true,
    sound: false,
    ...opts,
  })
  await page.reload()
  await page.tap('#start')
  await page.waitForSelector('#hud')
  if (label === 'patrol')
    await page.waitForSelector('[data-faction=panther]', { state: 'attached', timeout: 12000 })
  await page.waitForFunction(
    ([selector, text]) =>
      [...document.querySelectorAll(selector)].some((e) => e.textContent.includes(text)),
    [selector, text],
  )
  await page.waitForTimeout(label === 'patrol' ? 6000 : 500)
  await page.screenshot({ path: dir + label + '.jpg', quality: 96 })
  console.log(
    label,
    await page.locator('#rivals').textContent(),
    await page.locator('#stars').textContent(),
  )
  await page.tap('#pause')
  const s = await page.evaluate(() => JSON.parse(localStorage.farar1))
  assert.equal(s.avatar, 6)
  assert.equal(s.wanted, opts.wanted || 0)
}
try {
  await page.addInitScript(() => {
    if (sessionStorage.scenario) {
      localStorage.farar1 = sessionStorage.scenario
      delete sessionStorage.scenario
    }
  })
  await page.goto(root)
  if (!process.env.STREET) {
    await scene({ day: 1, x: -5, z: -37, heading: -1.03 }, 'shop', '#rivals [data-mask]', 'سرِ کار')
    await scene({ day: 3, x: -4, z: -37, heading: -1.06 }, 'moon', '#rivals [data-mask]', 'تعقیب')
  }
  if (!process.env.BRIEF) {
    if (!process.env.STREET)
      await scene(
        { day: 1, wanted: 6, x: 0, z: 30, heading: 0.26, tracked: -1 },
        'pursuit',
        '#rivals',
        'پلیس',
      )
    await scene(
      { day: 1, quality: 0, x: -74, z: -21, heading: 0.53, tracked: -1 },
      'patrol',
      '#rivals',
      'پلیس',
    )
  }
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
