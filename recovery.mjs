import { chromium } from 'playwright-core'
import { strict as assert } from 'node:assert'
import { readFileSync } from 'node:fs'
import { insideVehicle } from './src/physics.js'

const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM || '/usr/bin/chromium',
  args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader'],
})
try {
  const errors = []
  const open = async () => {
    const page = await browser.newPage({
      viewport: { width: 720, height: 360 },
      isMobile: true,
      hasTouch: true,
      serviceWorkers: 'block',
    })
    page.setDefaultTimeout(45000)
    page.on('pageerror', (err) => {
      console.error(err.message)
      errors.push(err.message)
    })
    return page
  }
  const page = await open()
  const read = () => page.evaluate(() => JSON.parse(localStorage.getItem('farar1')))
  await page.goto('http://127.0.0.1:3000/')
  await page.evaluate(() => {
    localStorage.setItem('farar1', '{broken')
    localStorage.setItem(
      'farar1-backup',
      JSON.stringify({
        started: true,
        quality: 0,
        avatar: 2,
        wallet: 120000,
        owned: [0, 1],
        vehicle: 1,
        damage: 46,
        mission: { id: 2, time: 90, step: 6 },
      }),
    )
  })
  await page.reload()
  await page.tap('#start')
  await page.waitForSelector('#hud')
  const s = await read()
  assert.equal(s.avatar, 2)
  assert.equal(s.wallet, 120000)
  assert.deepEqual(s.owned, [0, 1, 6])
  assert.equal(s.damageByVehicle[1], 46)
  assert.equal(s.mission.step, 5)
  assert.match(await page.innerText('#objective'), /دروازه ۶/)
  await page.tap('#radar')
  await page.tap('[data-act="cancel"]')
  assert.equal((await read()).mission, null)
  console.log('PASS recovery from malformed primary save and interrupted race')
  const supported = await page.evaluate(() => {
    window.loss = document
      .getElementById('world')
      .getContext('webgl2')
      .getExtension('WEBGL_lose_context')
    window.loss?.loseContext()
    return !!window.loss
  })
  if (supported) {
    await page.waitForSelector('#panel [data-act="reload"]')
    await page.waitForTimeout(300)
    await page.evaluate(() => window.loss.restoreContext())
    await page.waitForSelector('#panel [data-act="home"]')
    await page.tap('#panel .flat[data-act="back"]')
    await page.waitForSelector('#overlay', { state: 'hidden' })
    console.log('PASS simulated WebGL context loss, restore and resume')
  } else console.log('SKIP WebGL loss extension unavailable')
  // Pause in the same event loop turn to exercise the 320 ms boarding animation.
  await page.evaluate(() => {
    window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyF', key: 'f' }))
    document.getElementById('pause').click()
  })
  const seat = await read()
  assert(seat.riding && seat.z === seat.car.z && seat.x === seat.car.x)
  await page.reload()
  await page.tap('#start')
  await page.waitForSelector('#hud.inCar')
  await page.tap('[data-key="enter"]')
  await page.waitForSelector('#hud:not(.inCar)')
  const exited = await read()
  assert(!exited.riding && !insideVehicle(exited.x, exited.z, exited.car, exited.vehicle))
  assert.equal(exited.wallet, 120000)
  assert.equal(exited.damage, 46)
  console.log('PASS save while boarding, driving after reload, stable damage and safe exit')
  await page.close()
  const offline = await open()
  await offline.context().setOffline(true)
  await offline.setContent(readFileSync('Farar.html', 'utf8'))
  await offline.tap('#start')
  await offline.waitForSelector('#use')
  await offline.tap('#use')
  await offline.waitForSelector('[data-act="job:0"]')
  assert.deepEqual(errors, [])
  console.log('PASS standalone HTML without network, city loaded and NPC interaction available')
} finally {
  await browser.close()
}
