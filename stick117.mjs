import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
const browser = await chromium.launch({
  executablePath: process.env.CHROME || '/usr/bin/chromium',
  args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader'],
})
const p = await browser.newPage({
  viewport: { width: 812, height: 375 },
  hasTouch: true,
  isMobile: true,
  serviceWorkers: 'block',
})
p.setDefaultTimeout(28000)
const cdp = await p.context().newCDPSession(p),
  errors = []
p.on('pageerror', (e) => errors.push(e.message))
const touch = (type, ...touchPoints) =>
  cdp.send('Input.dispatchTouchEvent', { type: 'touch' + type, touchPoints })
const wait = (ms) => p.waitForTimeout(ms)
const thumb = (sel) => p.locator(sel + ' i').evaluate((n) => n.style.transform)
const center = async (sel) => {
  const r = await p.locator(sel).boundingBox()
  return { x: r.x + r.width / 2, y: r.y + r.height / 2, id: 1 }
}
const tap = (a) => p.tap('[data-s="' + a + '"]')
await p.addInitScript(() => (localStorage.farar1 = JSON.stringify({ quality: 0, sound: false })))
async function test(sel, rotated = false) {
  const point = (x, y, id = 1) => (rotated ? { x: 375 - y, y: x, id } : { x, y, id })
  const origin = await center(sel),
    left = point(217, 180),
    right = point(536, 152, 2)
  await touch('Start', origin)
  await touch('Move', { x: origin.x + (rotated ? 118 : 0), y: origin.y - (rotated ? 0 : 118), id: 1 })
  await wait(300)
  const far = await thumb(sel)
  await touch('End')
  await wait(160)
  await touch('Start', left)
  await touch('Move', point(311, 178))
  await wait(300)
  const blank = await thumb(sel)
  console.log(sel, rotated ? 'rotated' : 'landscape', { far, blank })
  if (!process.env.BEFORE) {
    assert.match(far, /translate\([^,]+,\s*-/)
    assert.match(blank, /translate\([1-9]/)
  }
  await touch('Move', point(605, 165))
  const cross = await thumb(sel)
  await touch('Cancel')
  await wait(120)
  assert.equal(await thumb(sel), '')
  if (!process.env.BEFORE) assert.match(cross, /translate/)
  await touch('Start', origin, right)
  await touch(
    'Move',
    { ...origin, x: origin.x + (rotated ? 20 : 0), y: origin.y - (rotated ? 0 : 20) },
    point(592, 155, 2),
  )
  await wait(170)
  assert.match(await thumb(sel), /translate/)
  await touch('End')
  await wait(120)
  assert.equal(await thumb(sel), '')
}
try {
  await p.goto(process.env.URL || 'http://localhost:3000/')
  await p.tap('#socialHome')
  await p.waitForSelector('#padBase')
  await test('#padBase')
  await p.setViewportSize({ width: 375, height: 812 })
  await wait(800)
  await test('#padBase', true)
  await p.setViewportSize({ width: 812, height: 375 })
  await wait(700)
  await tap('home')
  await p.tap('#start')
  await p.waitForSelector('#stick')
  await test('#stick')
  await p.tap('#pause')
  await p.tap('[data-act=home]')
  await p.tap('#quickRoof')
  await p.tap('[data-act=botRoof]')
  await p.waitForFunction(() => document.querySelector('#roofBell')?.textContent === '')
  await test('#roofStick')
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
