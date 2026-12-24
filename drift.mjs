import { chromium } from 'playwright-core'
import { readFileSync } from 'node:fs'
import { strict as assert } from 'node:assert'
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM || '/usr/bin/chromium',
  args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader'],
})
try {
  const p = await browser.newPage({
    viewport: { width: 812, height: 375 },
    hasTouch: true,
    isMobile: true,
  })
  const errors = []
  p.on('pageerror', (e) => {
    errors.push(e.message)
    console.log(e.message)
  })
  await p.context().setOffline(true)
  await p.setContent(readFileSync('Farar.html', 'utf8'))
  await p.tap('#start')
  await p.tap('#draw')
  await p.waitForSelector('#focus', { state: 'hidden' })
  await p.tap('[data-key="aim"]')
  await p.waitForSelector('#focus')
  await p.tap('#pause')
  await p.tap('[data-act="garage"]')
  await p.tap('[data-act="inspect:8"]')
  await p.tap('[data-act="trial:8"]')
  await p.waitForSelector('#hud.inCar')
  await p.keyboard.down('w')
  await p.waitForFunction(() => /^[۵۶۷۸۹][۰-۹]/.test(document.querySelector('#speed').innerText.trim()))
  await p.keyboard.down('a')
  await p.keyboard.down('Space')
  await p.waitForSelector('#speed.sliding')
  await p.evaluate(async () => {
    for (let i = 0; i < 4; i++) await new Promise((r) => requestAnimationFrame(r))
  })
  if (process.env.SHOTS) await p.screenshot({ path: process.env.SHOTS + '/drift.jpg', quality: 94 })
  await p.keyboard.up('Space')
  await p.keyboard.up('a')
  await p.keyboard.up('w')
  await p.waitForSelector('#speed:not(.sliding)')
  assert.deepEqual(errors, [])
  console.log('PASS offline startup, reticle, Soren high speed trial, handbrake drift and release')
} finally {
  await browser.close()
}
