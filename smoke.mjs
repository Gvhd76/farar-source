import { chromium } from 'playwright-core'
import { strict as assert } from 'node:assert'
import WebSocket from 'ws'
import { once } from 'node:events'
const host = '127.0.0.1:3000'
const makeClient = async (room) => {
  const ws = new WebSocket('ws://' + host + '/street?room=' + room)
  await once(ws, 'open')
  return ws
}
const a = await makeClient(582411),
  b = await makeClient(582411),
  other = await makeClient(312061)
let leaked = false
other.on('message', () => (leaked = true))
const state = [-16, 42, 1.3, 1, 10, 2, 1],
  packet = once(b, 'message')
a.send(JSON.stringify(state))
assert.deepEqual(JSON.parse((await packet)[0].toString())[1], state)
const gone = once(b, 'message')
a.close()
assert.equal(JSON.parse((await gone)[0].toString())[1], null)
b.close()
other.close()
assert.equal(leaked, false)
console.log('PASS room isolation, pose sync and exit')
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
    deviceScaleFactor: 1,
  })
  page.on('pageerror', (err) => {
    errors.push(err.message)
    console.error(err.message)
  })
  page.on('console', (m) => {
    if (m.type() === 'error') console.warn(m.text())
  })
  const read = () => page.evaluate(() => JSON.parse(localStorage.getItem('farar1')))
  const tap = (act) => page.locator('[data-act="' + act + '"]').tap()
  await page.goto('http://' + host)
  await tap('prefs')
  await tap('set:quality:0')
  await tap('back')
  await tap('pick')
  await tap('choose:3')
  await tap('confirm')
  await page.waitForSelector('#hud')
  assert.equal((await read()).avatar, 3)
  await tap('use')
  await tap('job:0')
  assert.equal((await read()).mission.id, 0)
  await tap('map')
  await page.waitForSelector('#cityMap')
  await tap('cancel')
  assert.equal((await read()).mission, null)
  await page.locator('[data-key="enter"]').tap()
  await page.waitForSelector('#hud.inCar')
  const parked = await read()
  assert(parked.riding && parked.z === parked.car.z, 'save at boarding')
  await page.keyboard.down('w')
  await page.waitForFunction(() => /^[۱-۹]/.test(document.getElementById('speed').innerText.trim()))
  await page.keyboard.up('w')
  await tap('pause')
  assert((await read()).riding)
  assert((await read()).z < parked.z, 'car advanced after accelerating')
  console.log('PASS drive position', parked.z, 'to', (await read()).z)
  await tap('home')
  await page.reload()
  assert((await page.locator('#start').innerText()).includes('ادامه'))
  assert.equal((await read()).avatar, 3)
  await page.evaluate(() => navigator.serviceWorker.ready)
  await page.context().setOffline(true)
  await page.reload()
  await page.waitForSelector('#start svg')
  assert.equal(errors.length, 0)
  console.log('PASS mobile menu, avatar, quests, map, driving, pause, save/reload and offline startup')
} finally {
  await browser.close()
}
