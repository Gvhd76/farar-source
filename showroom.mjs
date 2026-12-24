import { chromium } from 'playwright-core'
import { strict as assert } from 'node:assert'
import { vehicles, isBike } from './src/vehicles.js'
import { readFileSync } from 'node:fs'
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
    console.error(e.message)
  })
  page.on('console', (m) => {
    if (m.type() === 'error') console.log(m.text().slice(0, 200))
  })
  const tap = (sel) => page.locator(sel).first().tap()
  const act = (key) => tap('[data-act="' + key + '"]')
  const key = (k) => tap('[data-key="' + k + '"]')
  const shot = async (n) => {
    if (process.env.SHOTS) {
      await page.waitForTimeout(330)
      await page.screenshot({ path: process.env.SHOTS + '/' + n + '.jpg', quality: 94 })
    }
  }
  const read = () => page.evaluate(() => JSON.parse(localStorage.farar1))
  await page.goto('http://127.0.0.1:3000/')
  await page.evaluate(
    () =>
      (localStorage.farar1 = JSON.stringify({
        x: -10,
        z: 25,
        quality: 0,
        sound: false,
        wallet: 1500000,
        vehicle: 1,
        owned: [0, 1, 6],
        damage: 27,
      })),
  )
  await page.reload()
  await tap('#start')
  await page.waitForSelector('#use')
  await tap('#use')
  await page.waitForSelector('#bay #world')
  const initial = await read()
  for (const id of [7, 8, 0, 4, 9, 10]) {
    await act('inspect:' + id)
    assert.equal(await page.innerText('#bay strong'), vehicles[id].name)
    await shot('car' + id)
    if (id === 7) {
      const r = await page.locator('#bay').boundingBox()
      await page.mouse.move(r.x + r.width * 0.16, r.y + r.height * 0.54)
      await page.mouse.down()
      await page.mouse.move(r.x + r.width * 0.85, r.y + r.height * 0.54, { steps: 5 })
      await page.mouse.up()
      await shot('turned')
    }
  }
  console.log('PASS dealership preview all six models')
  await act('trial:10')
  await page.waitForSelector('#hud.onBike')
  await page.keyboard.down('w')
  await page.waitForFunction(() => /^[۱-۹]/.test(document.querySelector('#speed').innerText.trim()))
  await page.keyboard.up('w')
  await shot('trial')
  await tap('#pause')
  await act('finishTrial')
  await page.waitForSelector('#bay #world')
  const returned = await read()
  for (const field of [
    'wallet',
    'owned',
    'vehicle',
    'damage',
    'lastBike',
    'lastCar',
    'health',
    'x',
    'z',
    'riding',
  ])
    assert.deepEqual(returned[field], initial[field], field)
  console.log('PASS trial, pause, recovery and original save')
  await act('buycar:10')
  await page.waitForSelector('#hud.onBike')
  await shot('trail')
  await page.reload()
  await tap('#start')
  await page.waitForSelector('#hud.onBike')
  assert.equal((await read()).vehicle, 10)
  await key('enter')
  await tap('#pause')
  await act('garage')
  await act('inspect:9')
  await act('buycar:9')
  await page.waitForSelector('#hud.onBike')
  await key('enter')
  await tap('#pause')
  await act('garage')
  await act('inspect:8')
  await act('buycar:8')
  await page.waitForSelector('#hud.inCar:not(.onBike)')
  await shot('soren')
  await tap('#pause')
  await act('garage')
  await page.setViewportSize({ width: 360, height: 720 })
  await shot('garage-rotated')
  await act('buycar:7')
  await page.waitForSelector('#hud.inCar:not(.onBike)')
  const final = await read()
  assert.equal(final.vehicle, 7)
  assert.equal(final.wallet, initial.wallet - [7, 8, 9, 10].reduce((n, i) => n + vehicles[i].price, 0))
  for (const i of [1, 6, 7, 8, 9, 10]) assert(final.owned.includes(i))
  assert.equal(final.lastBike, 9)
  assert.equal(final.damageByVehicle[1], 27)
  console.log('PASS buying and boarding, save reload, garage after rotation, balance and damage')
  await page.close()
  const offline = await browser.newPage({
    viewport: { width: 640, height: 320 },
    deviceScaleFactor: 2,
    isMobile: true,
    hasTouch: true,
  })
  offline.on('pageerror', (e) => errors.push(e.message))
  await offline.context().setOffline(true)
  await offline.setContent(readFileSync('Farar.html', 'utf8'))
  await offline.tap('#start')
  await offline.tap('#pause')
  await offline.tap('[data-act="garage"]')
  await offline.waitForSelector('#bay #world')
  const startingCash = await offline.innerText('.panelTitle small')
  await offline.tap('[data-act="buycar:7"]')
  assert.equal(await offline.innerText('.panelTitle small'), startingCash)
  assert(await offline.isVisible('#bay #world'))
  if (process.env.SHOTS) {
    await offline.setViewportSize({ width: 920, height: 432 })
    await offline.waitForSelector('#toast', { state: 'hidden' })
    for (const id of [7, 8, 0, 4, 9, 10]) {
      await offline
        .locator('[data-act="inspect:' + id + '"]')
        .first()
        .tap()
      await offline.waitForTimeout(360)
      await offline.screenshot({ path: process.env.SHOTS + '/stock-' + id + '.jpg', quality: 94 })
    }
    await offline.locator('[data-act="inspect:7"]').first().tap()
    await offline.setViewportSize({ width: 640, height: 320 })
  }
  await offline.tap('[data-act="trial:7"]')
  await offline.waitForSelector('#hud.inCar')
  await offline.tap('[data-key="enter"]')
  await offline.waitForSelector('#bay #world')
  await offline.tap('#panel .circle')
  await offline.waitForSelector('#hud:not(.inCar)')
  assert.deepEqual(errors, [])
  console.log('PASS standalone garage and GLX trial with no network')
} finally {
  await browser.close()
}
