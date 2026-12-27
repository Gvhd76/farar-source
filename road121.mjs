import { chromium } from 'playwright-core'
import { mkdirSync } from 'node:fs'
import assert from 'node:assert/strict'
const dir = process.env.SHOTS || '../scratch/v121/'
mkdirSync(dir, { recursive: true })
const browser = await chromium.launch({
  executablePath: '/usr/bin/chromium',
  args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader'],
})
try {
  const page = await browser.newPage({
    viewport: { width: 960, height: 448 },
    isMobile: true,
    hasTouch: true,
    serviceWorkers: 'block',
  })
  page.setDefaultTimeout(48000)
  const errors = []
  page.on('pageerror', (e) => {
    errors.push(e.message)
    console.log(String(e.stack).slice(0, 320))
  })
  page.on('console', (m) => {
    if (m.type() === 'error' || /GL_INVALID|shader error|framebuffer incomplete/i.test(m.text())) {
      errors.push(m.text())
      console.log(m.text().slice(0, 825))
    }
  })
  await page.addInitScript(() => {
    if (sessionStorage.sample) localStorage.farar1 = sessionStorage.sample
    const gl = WebGL2RenderingContext.prototype,
      view = gl.viewport
    window.buffers = {}
    gl.viewport = function (x, y, w, h) {
      window.buffers[w + 'x' + h] = (window.buffers[w + 'x' + h] || 0) + 1
      return view.apply(this, arguments)
    }
  })
  await page.route('**/*', (r) => {
    const resource = new URL(r.request().url()).pathname.slice(1) || 'index.html'
    if (resource === 'Farar.html')
      return r.fulfill({ path: 'Farar.html', contentType: 'text/html; charset=utf-8' })
    if (!/^[a-z0-9.]+$/.test(resource)) return r.abort()
    return r.fulfill({ path: 'public/' + resource })
  })
  await page.goto('http://localhost:3000/')
  for (const [name, q, day, weather, opts] of [
    ['sunset', 2, 2, 2, {}],
    ['ridge', 2, 2, 1, { car: { x: 2, z: -235, yaw: -0.31 } }],
    ['flames', 2, 3, 2, { damage: 90 }],
    ['low', 0, 1, 1, {}],
    ['classic', 1, 2, 2, { vehicle: 7 }],
    ['dry', 2, 2, 1, {}],
  ]) {
    if (process.argv[2] && !process.argv.slice(2).includes(name)) continue
    await page.evaluate((s) => (sessionStorage.sample = JSON.stringify(s)), {
      sound: false,
      started: true,
      quality: q,
      vehicle: 11,
      owned: [0, 7, 11],
      weather,
      day,
      car: { x: 2, z: 33, yaw: 0 },
      riding: true,
      ...opts,
    })
    if (name === 'dry') await page.goto('http://localhost:3000/Farar.html')
    else await page.reload()
    await page.tap('#start')
    await page.waitForSelector('[data-key="forward"]')
    await page.waitForTimeout(600)
    const snapshot = async (n) => {
      await page.screenshot({ path: dir + n + '.jpg', quality: 94 })
      assert.equal(errors.length, 0)
    }
    await snapshot(name)
    console.log('PASS', name, await page.evaluate(() => window.buffers))
    if (name === 'sunset') {
      await page.keyboard.down('w')
      await page.waitForTimeout(2400)
      await snapshot('motion')
      await page.keyboard.up('w')
      await page.tap('#pause')
      const saved = await page.evaluate(() => JSON.parse(localStorage.farar1))
      assert.equal(saved.vehicle, 11)
      assert(saved.car.z < 32.8, 'Peykan moved')
      console.log('PASS Peykan controls', saved.car.z)
      await page.tap('[data-act=garage]')
      await page.tap('[data-act="inspect:11"]')
      await page.waitForTimeout(380)
      await snapshot('garage')
      console.log('PASS showroom')
    }
  }
} finally {
  await browser.close()
}
