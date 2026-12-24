import { chromium } from 'playwright-core'
import { strict as assert } from 'node:assert'
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM || '/usr/bin/chromium',
  args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader'],
})
try {
  const errors = []
  const page = await browser.newPage({
    viewport: { width: 873, height: 393 },
    isMobile: true,
    hasTouch: true,
    serviceWorkers: 'block',
  })
  page.setDefaultTimeout(45000)
  page.on('pageerror', (e) => {
    errors.push(e.message)
    console.log(e.message)
  })
  page.on('console', (m) => {
    if (m.type() === 'error') console.log(m.text().slice(0, 200))
  })
  const tap = (sel) => page.locator(sel).first().tap()
  const act = (k) => tap('[data-act="' + k + '"]')
  const shot = async (n) => {
    if (process.env.SHOTS) {
      await page.waitForTimeout(340)
      await page.screenshot({ path: process.env.SHOTS + '/' + n + '.jpg', quality: 94 })
    }
  }
  const read = () => page.evaluate(() => JSON.parse(localStorage.farar1))
  await page.goto('http://127.0.0.1:3000/')
  await tap('#start')
  await page.waitForSelector('#hud')
  await tap('#pause')
  await act('studio:face')
  for (let i = 0; i < 6; i++) {
    await act('detail:' + i)
    await shot('face' + i)
  }
  await act('pose')
  await shot('pose')
  await act('wearFace:5')
  assert.equal((await read()).avatar, 5)
  console.log('PASS six portraits and avatar swap')
  await tap('#pause')
  await act('studio:arms')
  for (let i = 0; i < 3; i++) {
    await act('detail:' + i)
    await shot('weapon' + i)
    await act('pose')
    await shot('pose' + i)
    await act('pose')
  }
  await act('detail:1')
  await act('take:1')
  await page.waitForSelector('#draw.drawn')
  assert.equal((await read()).weapon, 1)
  assert.equal((await read()).wallet, 13000)
  await shot('walking')
  await page.waitForSelector('#focus', { state: 'hidden' })
  await tap('[data-key="aim"]')
  await page.keyboard.down('w')
  await page.waitForFunction(() => !document.querySelector('#focus').hidden)
  await page.waitForTimeout(700)
  await page.keyboard.up('w')
  await tap('#draw')
  await page.waitForSelector('#focus', { state: 'hidden' })
  await tap('#draw')
  await page.waitForSelector('#focus', { state: 'hidden' })
  await tap('[data-key="aim"]')
  await page.waitForSelector('#focus')
  await tap('#pause')
  const saved = await read()
  assert(saved.drawn && saved.z < 25)
  console.log('PASS weapon detail, purchase, armed walking, holster and draw')
  await page.reload()
  await tap('#start')
  await page.waitForSelector('#draw.drawn')
  await page.waitForSelector('#focus', { state: 'hidden' })
  await tap('[data-key="aim"]')
  await page.waitForSelector('#focus')
  await tap('[data-key="shoot"]')
  await page.waitForSelector('#stars svg')
  await page.waitForSelector('#rivals div', { state: 'attached', timeout: 110000 })
  await shot('assault')
  await tap('#pause')
  await act('rescue')
  await tap('#pause')
  await act('garage')
  await act('inspect:8')
  await act('trial:8')
  await page.waitForSelector('#hud.inCar')
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
