import { chromium } from 'playwright-core'
import { mkdirSync } from 'node:fs'
import { strict as assert } from 'node:assert'
const dir = process.env.SHOTS || '../scratch/v120/'
mkdirSync(dir, { recursive: true })
const browser = await chromium.launch({
  executablePath: '/usr/bin/chromium',
  args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader'],
})
try {
  const page = await browser.newPage({
    viewport: { width: 980, height: 458 },
    isMobile: true,
    hasTouch: true,
    serviceWorkers: 'block',
    deviceScaleFactor: 1.5,
  })
  page.setDefaultTimeout(75000)
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') {
      errors.push(m.text())
      console.log(m.text().slice(0, 800))
    }
  })
  await page.addInitScript(() => {
    if (sessionStorage.sample) localStorage.farar1 = sessionStorage.sample
  })
  await page.route('**/*', (r) => {
    const resource = new URL(r.request().url()).pathname.slice(1) || 'index.html'
    if (!/^[a-z0-9.]+$/.test(resource)) return r.abort()
    return r.fulfill({ path: (process.env.BUILD || 'public/') + resource })
  })
  await page.goto('http://localhost:3000/')
  for (let [name, day, quality, at] of [
    ['evening', 2, 1, {}],
    ['night', 3, 2, {}],
    ['noon', 1, 2, { x: 1, z: 31, heading: -0.23 }],
    ['rain', 3, 1, { weather: 2 }],
    ['park', 1, 0, { x: 32, z: -36, heading: 0.66 }],
    ['drive', 2, 2, {}],
  ]) {
    if (process.env.ONLY && !process.env.ONLY.split(',').includes(name)) continue
    const sample = {
      avatar: 0,
      sound: false,
      quality,
      weather: 1,
      started: true,
      vehicle: 7,
      owned: [0, 7],
      day,
      ...at,
    }
    await page.evaluate((s) => (sessionStorage.sample = JSON.stringify(s)), sample)
    await page.reload()
    await page.tap('#start')
    await page.waitForSelector('#stick')
    if (name === 'drive') {
      await page.tap('[data-key="enter"]')
      await page.waitForSelector('[data-key="forward"]')
    }
    await page.waitForTimeout(540)
    await page.screenshot({ path: dir + name + '.jpg', quality: 94 })
    assert.deepEqual(errors, [])
    console.log('PASS', name)
  }
} finally {
  await browser.close()
}
