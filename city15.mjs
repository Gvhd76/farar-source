import { chromium } from 'playwright-core'
import { strict as assert } from 'node:assert'
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM || '/usr/bin/chromium',
  args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader'],
})
try {
  const page = await browser.newPage({
    viewport: { width: 876, height: 394 },
    hasTouch: true,
    isMobile: true,
    serviceWorkers: 'block',
  })
  const errors = []
  page.on('pageerror', (e) => {
    errors.push(e.message)
    console.log(e.message)
  })
  page.on('console', (m) => {
    if (m.type() === 'error') console.log(m.text().slice(0, 160))
  })
  page.setDefaultTimeout(135000)
  const shot = async (n) => {
    if (process.env.SHOTS) {
      await page.waitForTimeout(330)
      await page.screenshot({ path: process.env.SHOTS + '/' + n + '.jpg', quality: 94 })
    }
  }
  const act = (k) =>
    page
      .locator('[data-act="' + k + '"]')
      .first()
      .tap()
  const key = (k) => page.tap('[data-key="' + k + '"]')
  const read = () => page.evaluate(() => JSON.parse(localStorage.farar1))
  const vis = (sel) => page.waitForSelector(sel)
  const hidden = (sel) => page.waitForSelector(sel, { state: 'hidden' })
  await page.addInitScript(() => {
    if (sessionStorage.seed) {
      localStorage.farar1 = sessionStorage.seed
      sessionStorage.removeItem('seed')
    }
  })
  await page.goto('http://127.0.0.1:3000/')
  const open = async (seed) => {
    await page.evaluate((s) => (sessionStorage.seed = JSON.stringify(s)), {
      quality: 0,
      sound: false,
      ...seed,
    })
    await page.reload()
    await page.tap('#start')
    await vis('#hud')
  }
  const ride = (vehicle, x, z, damage = 0) => ({
    x,
    z,
    vehicle,
    car: { x, z, yaw: 0 },
    owned: [0, 6, vehicle],
    riding: true,
    health: 79,
    wallet: 48000,
    damage,
  })
  if (process.env.ONLY !== 'world') {
    await open({ arms: [0, 1, 2], weapon: 1, avatar: 3, drawn: true })
    await vis('#draw.drawn')
    await hidden('#focus')
    await shot('carry15')
    await key('aim')
    await vis('#focus')
    await shot('aim15')
    assert.equal((await read()).wanted, 0)
    await page.tap('#nextGun')
    await vis('#focus.wide')
    assert.equal((await read()).weapon, 2)
    await key('aim')
    await hidden('#focus')
    await page.tap('#nextGun')
    assert.equal((await read()).weapon, 0)
    await hidden('#focus')
    await page.tap('#draw')
    await hidden('#draw.drawn')
    await key('aim')
    await vis('#focus')
    await key('shoot')
    await vis('#stars svg')
    await key('aim')
    await hidden('#focus')
    await page.tap('#pause')
    await act('rescue')
    console.log('PASS carrying without sights, switch, aim toggle, separate fire')
    await page.tap('#pause')
    await act('studio:face')
    for (const n of [3, 4, 5]) {
      await act('detail:' + n)
      await shot('portrait15-' + n)
    }
    await act('studio:arms')
    await act('detail:1')
    await act('pose')
    await shot('low15')
    for (const i of [1, 2, 3, 0]) {
      await act('demo:' + i)
      assert.equal(await page.getAttribute('[data-act="demo:' + i + '"]', 'aria-pressed'), 'true')
      await shot('move-' + i)
    }
    await act('detail:2')
    await shot('shotgun-low')
    console.log('PASS portraits and armed preview')
  }
  if (process.env.ONLY !== 'controls') {
    await open({ health: 1, wanted: 1, wallet: 52100, avatar: 4, arms: [0, 1], drawn: true, weapon: 1 })
    await page.waitForFunction(() => JSON.parse(localStorage.farar1).wallet === 42100)
    await shot('hospital15')
    let result = await read()
    assert(
      result.health === 100 &&
        result.wanted === 0 &&
        result.wallet === 42100 &&
        !result.riding &&
        !result.drawn,
    )
    assert(Math.abs(result.z + 40) < 1 && result.x < -93)
    await page.reload()
    await page.tap('#start')
    await vis('#hud')
    await hidden('#focus')
    result = await read()
    assert.equal(result.wallet, 42100)
    assert(result.x < -93)
    console.log('PASS hospital, one bill, healthy, saved outside pursuit')
    for (const id of [0, 10]) {
      await open(ride(id, 32, 5.6))
      await vis('#hud.inCar')
      await page.keyboard.down('w')
      await page.waitForFunction(() => JSON.parse(localStorage.farar1).damage > 0)
      await page.keyboard.up('w')
      if (id === 0) await shot('impact19')
      await page.tap('#pause')
      const hit = await read()
      assert(hit.damage > 0 && hit.wanted === 0 && hit.health === 79 && hit.wallet === 48000)
      console.log('PASS impact', id, hit.damage)
      await open({ ...ride(id, 85.6, 35, hit.damage), damageByVehicle: hit.damageByVehicle })
      await vis('#use')
      await page.tap('#use')
      await vis('.workshop')
      await shot('repair15-' + id)
      await act('fix')
      await vis('#hud.inCar')
      const repaired = await read()
      assert.equal(repaired.damage, 0)
      assert.equal(repaired.health, 79)
      assert.equal(repaired.wallet, 40000)
      assert.equal(repaired.wanted, 0)
      console.log('PASS full repair', id)
    }
  }
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
