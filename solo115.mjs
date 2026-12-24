import { chromium } from 'playwright-core'
import { strict as assert } from 'node:assert'
const browser = await chromium.launch({
  executablePath: '/usr/bin/chromium',
  args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader'],
})
try {
  const p = await browser.newPage({
    hasTouch: true,
    isMobile: true,
    viewport: process.env.SMALL ? { width: 568, height: 320 } : { width: 852, height: 393 },
    serviceWorkers: 'block',
  })
  p.setDefaultTimeout(38000)
  const errors = []
  p.on('pageerror', (e) => {
    errors.push(e.message)
    console.log(String(e.stack).slice(0, 320))
  })
  p.on('console', (m) => {
    if (m.type() === 'error') console.log(m.text().slice(0, 210))
  })
  await p.addInitScript(() => (localStorage.farar1 = JSON.stringify({ quality: 0, sound: false })))
  const shot = async (n) =>
    p.screenshot({ path: (process.env.SHOTS || '../scratch/v115') + '/' + n + '.jpg', quality: 94 })
  await p.goto(process.env.BASE || 'http://localhost:3045/')
  await p.waitForSelector('#home.ready')
  await shot('home')
  await p.tap('#quickRoof')
  await p.waitForTimeout(380)
  await shot('menu')
  await p.tap('[data-act=botRoof]')
  await p.waitForSelector('.roofName:visible')
  await p.waitForTimeout(3100)
  await shot('arena')
  assert.equal(await p.locator('.roofName:visible').count(), 1)
  console.log('PASS solo arena and AI opponent')
  await p.tap('#roofShield')
  await p.tap('#roofGun')
  await p.waitForFunction(() => document.querySelector('#roofGun').textContent.includes('ام‌فور'))
  const rivalX = async () => Math.round((await p.locator('.roofName:visible').first().boundingBox()).x)
  const before = await rivalX()
  await p.tap('#roofStick')
  await p.waitForTimeout(210)
  await p.keyboard.down('d')
  await p.waitForTimeout(525)
  await p.keyboard.up('d')
  await shot('guard')
  await p.waitForFunction(
    (x) =>
      Math.abs(
        [...document.querySelectorAll('.roofName')]
          .find((n) => n.offsetWidth > 0)
          .getBoundingClientRect().x - x,
      ) > 7,
    before,
    { timeout: 8500 },
  )
  console.log('PASS AI sidestep', before, '->', await rivalX())
  for (let i = 0; i < 13; i++) {
    if (await p.locator('#roofAgain').count()) break
    const t = await p
      .locator('.roofName:visible')
      .first()
      .boundingBox({ timeout: 2600 })
      .catch(() => null)
    if (!t) break
    const x = t.x + t.width / 2,
      y = t.y + t.height + (process.env.SMALL ? 15 : 19)
    await p.touchscreen.tap(x, y)
    await p.keyboard.down('Space')
    await p.waitForTimeout(620)
    await p.keyboard.up('Space')
  }
  await shot('score')
  console.log(
    'stats',
    await p
      .locator('#roofGame')
      .textContent()
      .then((x) => x.slice(-180)),
  )
  await p.waitForSelector('#roofDone')
  await p.tap('#roofDone')
  await p.waitForSelector('#home.ready')
  assert.equal(await p.locator('#roofGame').count(), 0)
  assert.deepEqual(errors, [])
  console.log('PASS gun swap, strafe, aim, game result and clean return')
} finally {
  await browser.close()
}
