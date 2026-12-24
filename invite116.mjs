import { chromium } from 'playwright-core'
import { strict as assert } from 'node:assert'
const origin = process.env.URL || 'http://localhost:3000/'
const browser = await chromium.launch({
  executablePath: process.env.CHROME || '/usr/bin/chromium',
  args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader'],
})
const errors = []
async function open(url) {
  const p = await browser.newPage({
    viewport: { width: 812, height: 375 },
    isMobile: true,
    hasTouch: true,
    serviceWorkers: 'block',
  })
  p.setDefaultTimeout(28000)
  await p
    .context()
    .grantPermissions(['clipboard-read', 'clipboard-write'], { origin: new URL(url).origin })
  p.on('pageerror', (e) => errors.push(e.message))
  await p.addInitScript(() => (localStorage.farar1 = JSON.stringify({ quality: 0, sound: false })))
  await p.goto(url)
  await p.tap('#socialHome')
  return p
}
const tap = (p, a) => p.tap('[data-s="' + a + '"]')
try {
  const a = await open(origin)
  await tap(a, 'gate')
  await tap(a, 'create')
  const code = await a.locator('#invite').innerText()
  await tap(a, 'link')
  const link = await a.evaluate(() => navigator.clipboard.readText())
  assert.equal(link, origin + '#race=' + code)
  const z = await open(link)
  await z.waitForSelector('#sunCode')
  assert.equal(await z.locator('#sunCode').inputValue(), code)
  await tap(z, 'join')
  await a.waitForSelector('[data-s^="mute:"]')
  await tap(a, 'close')
  await tap(z, 'close')
  await a.waitForSelector('#sunTags span')
  assert.match(await a.locator('#sunTags span').innerText(), /IR-/)
  await Promise.all(
    [a, z].map(async (p) => {
      await tap(p, 'room')
      await tap(p, 'back')
      await p.waitForSelector('[data-s="gate"]')
    }),
  )
  assert.deepEqual(errors, [])
  console.log('PASS invitation link, prefilled code, both players in plaza and clean exit')
} finally {
  await browser.close()
}
