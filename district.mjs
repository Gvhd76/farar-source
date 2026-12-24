import { chromium } from 'playwright-core'
import { strict as assert } from 'node:assert'
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM || '/usr/bin/chromium',
  args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader'],
})
const p = await browser.newPage({
  viewport: { width: 854, height: 384 },
  hasTouch: true,
  isMobile: true,
  serviceWorkers: 'block',
})
p.setDefaultTimeout(155000)
const errors = []
p.on('pageerror', (err) => {
  errors.push(err.message)
  console.log(err.message)
})
const act = (k) => p.tap('[data-act="' + k + '"]')
const shot = async (n) => {
  if (process.env.SHOTS)
    await p.screenshot({
      animations: 'disabled',
      path: process.env.SHOTS + '/' + n + '.jpg',
      quality: 94,
    })
}
const read = () => p.evaluate(() => JSON.parse(localStorage.farar1))
const open = async (seed) => {
  await p.evaluate((s) => (sessionStorage.seed = JSON.stringify(s)), {
    quality: 0,
    tracked: -1,
    day: 1,
    music: false,
    ...seed,
  })
  await p.reload()
  await p.tap('#start')
  await p.waitForSelector('#hud')
}
await p.addInitScript(() => {
  if (sessionStorage.seed) {
    localStorage.farar1 = sessionStorage.seed
    delete sessionStorage.seed
  }
  const start = AudioBufferSourceNode.prototype.start
  window.samples = []
  AudioBufferSourceNode.prototype.start = function (...args) {
    if (this.buffer?.sampleRate === 24000) window.samples.push([this.buffer.length, this.loop])
    return start.apply(this, args)
  }
})
try {
  await p.goto('http://127.0.0.1:3000/')
  if (process.env.ONLY !== 'gang') {
    await open({ x: -7.9, z: 54, heading: 1.75, owned: [0, 1, 6], lastCar: 1, vehicle: 1, damage: 14 })
    await p.waitForSelector('#use.steal')
    assert.match(await p.innerText('#use'), /سرقت/)
    await shot('steal')
    await p.tap('#use')
    await p.waitForSelector('#hud.inCar')
    await p.waitForSelector('#stars svg')
    let state = await read()
    assert.equal(state.vehicle, 8)
    assert.equal(state.theft.original, 1)
    assert.equal(state.damageByVehicle[1], 14)
    assert(!state.owned.includes(8))
    assert.equal(await p.locator('#rivals div').count(), 0)
    assert.equal(await p.evaluate(() => samples.filter((a) => a[1]).length), 5)
    await p.tap('#pause')
    await act('call')
    await p.waitForSelector('#hud:not(.inCar)')
    state = await read()
    assert.equal(state.theft, null)
    assert.equal(state.vehicle, 1)
    assert.equal(state.damage, 14)
    console.log(
      'PASS theft button, temporary ownership, stars, returning personal vehicle, engine audio',
    )
    await open({ x: 10, z: 25, heading: 0.286 })
    await p.tap('#radar')
    await p.waitForSelector('#cityMap')
    await shot('atlas')
    await act('route:10')
    await p.waitForSelector('#objective')
    assert.match(await p.innerText('#objective'), /پل آبی/)
    await p.tap('[data-key="shoot"]')
    await p.waitForSelector('#stars svg')
    assert(await p.evaluate(() => samples.some((a) => a[0] === 24000 && !a[1])))
    assert.equal(await p.locator('#rivals div').count(), 0)
    await p.mouse.move(160, 177)
    await p.mouse.down()
    await p.mouse.move(803, 177, { steps: 5 })
    await p.mouse.up()
    await p.waitForFunction(() => document.querySelectorAll('#rivals div').length === 1)
    await shot('patrol')
    await p.waitForFunction(() => document.querySelectorAll('#rivals div').length === 2)
    await shot('patrol2')
    console.log('PASS map destination, gun sample, officers leave the vehicle one after the other')
  }
  if (process.env.ONLY !== 'police') {
    await open({ x: 10, z: 25, heading: -2.44, quality: 1 })
    await p.tap('#pause')
    await act('shahin')
    await p.waitForSelector('[data-act=challenge]')
    await shot('profile')
    await act('challenge')
    await p.waitForFunction(() => document.querySelectorAll('#rivals div').length === 3)
    assert.equal(await p.locator('#stars svg').count(), 0)
    assert.equal(await p.locator('#rivals [data-boss]').count(), 1)
    await p.tap('#radar')
    await shot('gangmap')
    await act('route:9')
    await p.waitForFunction(() => parseFloat(document.querySelector('.health i').style.width) < 100)
    await shot('boss')
    await p.tap('#pause')
    assert.equal((await read()).shahin.encounters, 1)
    console.log('PASS Shahin case file, recruitment, attack without police stars and saved encounter')
  }
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
