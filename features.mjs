import { chromium } from 'playwright-core'
import { strict as assert } from 'node:assert'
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
  page.setDefaultTimeout(75000)
  page.on('pageerror', (e) => {
    errors.push(e.message)
    console.error(e.message)
  })
  page.on('console', (m) => {
    if (m.type() === 'error') console.log(m.text().slice(0, 200))
  })
  const read = () => page.evaluate(() => JSON.parse(localStorage.getItem('farar1')))
  const shot = async (n) => {
    if (process.env.SHOTS)
      await page.screenshot({ path: process.env.SHOTS + '/' + n + '.jpg', quality: 94 })
  }
  const tap = (sel) => page.locator(sel).tap()
  const key = (k) => tap('[data-key="' + k + '"]')
  const act = (k) => tap('[data-act="' + k + '"]')
  const open = async (seed) => {
    await page.evaluate(
      (s) => sessionStorage.setItem('testSeed', JSON.stringify({ quality: 0, sound: false, ...s })),
      seed,
    )
    await page.reload()
    await tap('#start')
    await page.waitForSelector('#hud')
  }
  await page.addInitScript(() => {
    if (sessionStorage.testSeed) {
      localStorage.farar1 = sessionStorage.testSeed
      sessionStorage.removeItem('testSeed')
    }
  })
  await page.goto('http://127.0.0.1:3000/')
  await open({ x: -70, z: 25, health: 21, wallet: 55000, owned: [0, 1] })
  await tap('#use')
  await page.waitForSelector('.dish')
  await page.waitForTimeout(500)
  await shot('cafe')
  for (let i = 0; i < 3; i++) {
    await act('eat:' + i)
    assert.equal((await read()).health, [33, 58, 100][i])
  }
  assert.equal((await read()).wallet, 40500)
  assert(await page.locator('.dish').first().isDisabled())
  await tap('#panel .circle')
  console.log('PASS cafe, exact spending, capped healing, full health')
  await key('swap')
  await page.waitForSelector('#hud.onBike')
  assert.equal((await read()).vehicle, 6)
  await page.keyboard.down('w')
  await page.waitForFunction(() => /^[۱-۹]/.test(document.querySelector('#speed').innerText.trim()))
  await page.keyboard.up('w')
  await shot('bike')
  await tap('#pause')
  const ride = await read()
  assert(ride.riding)
  assert(ride.owned.includes(1))
  await page.reload()
  await tap('#start')
  await page.waitForSelector('#hud.onBike')
  await key('enter')
  await page.waitForSelector('#hud:not(.inCar)')
  await key('swap')
  await page.waitForSelector('#hud.inCar:not(.onBike)')
  await tap('#pause')
  assert.equal((await read()).vehicle, 0)
  console.log('PASS starter bike, ride, reload, exit, car swap')
  await act('rescue')
  await page.waitForSelector('#hud:not(.inCar)')
  await shot('walk-new')
  await key('aim')
  await key('shoot')
  await page.waitForSelector('#stars svg')
  await page.waitForSelector('#rivals div:not([data-mask])', { state: 'attached', timeout: 110000 })
  await page.waitForFunction(() => document.querySelectorAll('#rivals div:not([data-mask])').length >= 2)
  await shot('fight')
  await page.waitForFunction(() => parseFloat(document.querySelector('.health i').style.width) < 100)
  await shot('hurt')
  await page.keyboard.down('j')
  await page.waitForSelector('#focus')
  const sight = await page.locator('#focus').boundingBox()
  assert(Math.abs(sight.x + sight.width / 2 - 873 / 2) < 1)
  assert(Math.abs(sight.y + sight.height / 2 - 393 / 2) < 1)
  await page.keyboard.up('j')
  await shot('counter')
  await tap('#pause')
  const duel = await read()
  assert(duel.wanted >= 1 && duel.health < 100)
  await act('rescue')
  await page.waitForFunction(
    () =>
      !document.querySelector('#rivals div:not([data-mask])') && !document.querySelector('#stars svg'),
  )
  console.log('PASS police team arrival, damage, manual reticle and end of pursuit')
  await open({ x: -10, z: -17, heading: 1.54, health: 88, wallet: 120000 })
  await tap('#use')
  await act('arm:2')
  assert.equal((await read()).weapon, 2)
  assert.equal((await read()).wallet, 36000)
  await act('job:3')
  const quest = await read()
  assert.equal(quest.mission.id, 3)
  // Place the player in line with the three hovering targets and manually raise the view.
  await open({ ...quest, x: -7.035, z: -10, heading: 0.286, drawn: true })
  await key('aim')
  await page.waitForSelector('#focus')
  await page.mouse.move(373, 198)
  await page.mouse.down()
  await page.mouse.move(373, 184)
  await page.mouse.up()
  await page.keyboard.down('j')
  await page.waitForFunction(() => JSON.parse(localStorage.farar1).count === 1)
  await page.evaluate(async () => {
    for (let i = 0; i < 10; i++) await new Promise((resolve) => requestAnimationFrame(resolve))
  })
  await page.keyboard.up('j')
  await tap('#pause')
  const arcade = await read()
  assert.equal(arcade.wallet, 121000)
  assert.equal(arcade.wanted, 0)
  console.log('PASS shotgun purchase, drone mission and payout')
  await page.close()
  const offline = await browser.newPage({
    viewport: { width: 740, height: 360 },
    isMobile: true,
    hasTouch: true,
  })
  offline.on('pageerror', (e) => errors.push(e.message))
  await offline.context().setOffline(true)
  await offline.setContent(readFileSync('Farar.html', 'utf8'))
  await offline.tap('#start')
  await offline.tap('[data-key="swap"]')
  await offline.waitForSelector('#hud.onBike')
  await offline.tap('[data-key="shoot"]')
  await offline.waitForSelector('#stars svg')
  await offline.waitForSelector('#rivals div:not([data-mask])', { state: 'attached', timeout: 110000 })
  assert.deepEqual(errors, [])
  console.log('PASS offline motorbike and combat controls')
} finally {
  await browser.close()
}
