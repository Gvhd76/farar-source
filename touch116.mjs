import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
const dir = process.env.SHOTS || '/tmp/rally/'
await mkdir(dir, { recursive: true })
const b = await chromium.launch({
  executablePath: process.env.CHROME || '/usr/bin/chromium',
  args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader'],
})
const p = await b.newPage({
  viewport: { width: 740, height: 360 },
  hasTouch: true,
  isMobile: true,
  serviceWorkers: 'block',
})
p.setDefaultTimeout(28000)
const snap = async (n) => p.screenshot({ path: dir + n + '.jpg' })
let last
const errors = []
p.on('pageerror', (e) => errors.push(e.message))
p.on('response', async (r) => {
  if (!r.url().includes('v1/rally')) return
  try {
    const x = await r.json()
    if (x.room) last = x.room.players[0]
  } catch {}
})
await p.addInitScript(() => (localStorage.farar1 = JSON.stringify({ quality: 0, sound: false })))
const cdp = await p.context().newCDPSession(p)
const touch = (type, ...touchPoints) =>
  cdp.send('Input.dispatchTouchEvent', { type: 'touch' + type, touchPoints })
const center = async (sel, id = 1) => {
  const a = await p.locator(sel).boundingBox()
  return { x: a.x + a.width / 2, y: a.y + a.height / 2, id }
}
const tap = (a) => p.tap('[data-s="' + a + '"]')
const until = async (f) => {
  for (let i = 0; i < 70; i++) {
    if (f()) return
    await p.waitForTimeout(100)
  }
  throw Error('timeout ' + JSON.stringify([last?.keys, last?.s, last?.v, errors]))
}
try {
  await p.goto(process.env.URL || 'http://localhost:3000/')
  await p.tap('#socialHome')
  await p.waitForSelector('#padBase')
  const stick = await center('#padBase'),
    look = { x: 390, y: 155, id: 2 }
  await touch('Start', stick, look)
  await touch('Move', { ...stick, y: stick.y - 24 }, { ...look, x: 460 })
  await p.waitForTimeout(960)
  assert.match(await p.locator('#padKnob').getAttribute('style'), /translate/)
  await snap('walk')
  await touch('Cancel')
  await p.waitForFunction(() => !document.querySelector('#padKnob').style.transform)
  await tap('gate')
  await tap('practice')
  await p.waitForSelector('#sunStatus')
  const gas = await center('[data-bit="1"]'),
    left = await center('[data-bit="4"]', 2)
  await touch('Start', gas, left)
  await until(() => last?.keys === 5)
  await touch('Move', { ...gas, y: gas.y - 163 }, left)
  await until(() => last.keys === 4)
  await touch('End')
  await until(() => !last.keys)
  await touch('Start', gas)
  await until(() => last.keys === 1)
  await p.evaluate(() => document.querySelector('[data-s="pause"]').click())
  await until(() => !last.keys)
  await touch('End')
  await tap('close')
  await touch('Start', gas)
  await until(() => last.keys === 1)
  await p.evaluate(() => document.dispatchEvent(new Event('visibilitychange')))
  await until(() => !last.keys)
  await touch('End')
  await p.keyboard.down('w')
  await until(() => last.v >= 3)
  await p.keyboard.up('w')
  await p.keyboard.down('s')
  await until(() => last.v < 0)
  await p.keyboard.up('s')
  await tap('reset')
  await until(() => last.s === 0 && last.v === 0)
  console.log(
    'PASS walk + turn, cancel, gas + left, slide out, lift, menu, synthetic visibility event, reverse, reset',
  )
  await p.keyboard.down('w')
  await until(() => last.v > 15)
  const hand = await center('[data-bit="16"]')
  await touch('Start', hand, left)
  await until(() => last.skid && last.keys === 21)
  await snap('hand')
  await touch('End')
  await until(() => !last.skid && last.keys === 1)
  await p.keyboard.up('w')
  await tap('reset')
  await until(() => last.s === 0 && last.v === 0)
  await p.keyboard.down('w')
  await p.waitForTimeout(6200)
  await snap('newRace')
  if (process.env.LAP) {
    await p.waitForSelector('[data-s="claim"]', { timeout: 95000 })
    await p.keyboard.up('w')
    await tap('claim')
    await p.waitForSelector('[data-s="reward"]')
    await tap('again')
    await p.waitForSelector('#sunStatus')
    await tap('pause')
    await tap('back')
    console.log('PASS practice + replay', await p.evaluate(() => localStorage['rally.metrics']))
  } else {
    await tap('pause')
    await tap('back')
  }
  await p.context().setOffline(true)
  await tap('gate')
  await tap('practice')
  await p.waitForSelector('#sunNet:not([hidden])')
  await p.keyboard.down('w')
  await p.waitForTimeout(5500)
  await snap('offline')
  assert.equal(await p.locator('#sunNet').innerText(), 'تمرین آفلاین • بدون پاداش')
  assert.deepEqual(errors, [])
  console.log('PASS offline start')
} finally {
  await b.close()
}
