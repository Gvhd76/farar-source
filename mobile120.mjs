import { chromium } from 'playwright-core'
import { strict as assert } from 'node:assert'
import { mkdirSync } from 'node:fs'
const root = process.env.URL || 'http://127.0.0.1:3000/'
const dir = process.env.SHOTS || '../scratch/v120/qa/'
mkdirSync(dir, { recursive: true })
const browser = await chromium.launch({
  executablePath: '/usr/bin/chromium',
  args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader', '--enable-precise-memory-info'],
})
const page = await browser.newPage({
  viewport: { width: 812, height: 375 },
  hasTouch: true,
  isMobile: true,
  serviceWorkers: 'block',
})
page.setDefaultTimeout(75000)
const errors = []
page.on('pageerror', (e) => {
  errors.push(e.message)
  console.log(String(e.stack).slice(0, 320))
})
page.on('console', (m) => {
  if (m.type() === 'error' || /GL_INVALID|shader error/i.test(m.text())) {
    errors.push(m.text().slice(0, 180))
    console.log(errors.at(-1))
  }
})
const shot = (name) => page.screenshot({ path: dir + name + '.jpg', quality: 94 })
const tap = (s) => page.tap(s)
const act = (s) => tap('[data-act="' + s + '"]:visible')
const key = (s) => tap('[data-key="' + s + '"]')
const until = (s) => page.waitForSelector(s)
const cdp = await page.context().newCDPSession(page)
const touch = (type, ...touchPoints) =>
  cdp.send('Input.dispatchTouchEvent', { type: 'touch' + type, touchPoints })
const read = () => page.evaluate(() => JSON.parse(localStorage.farar1))
const wait = (ms) => page.waitForTimeout(ms)
const at = async (selector, id) => {
  const b = await page.locator(selector).boundingBox()
  return { x: b.x + b.width / 2, y: b.y + b.height / 2, id }
}
const hold = async (s, ms) => {
  await touch('Start', await at('[data-key=' + s + ']', 1))
  await wait(ms)
  await touch('End')
}
const base = {
  avatar: 0,
  vehicle: 7,
  owned: [0, 7],
  wallet: 51000,
  quality: 0,
  day: 1,
  sound: true,
  music: false,
  started: true,
  arms: [0, 1, 2, 3, 4, 5],
  drawn: true,
  rounds: [2, 30, 6, 32, 24, 8],
}
async function start(opts = {}) {
  await page.evaluate((s) => (sessionStorage.seed = JSON.stringify(s)), { ...base, ...opts })
  await page.reload()
  await tap('#start')
  await until('#stick')
}
const memory = async () => {
  await cdp.send('HeapProfiler.collectGarbage')
  const m = await cdp.send('Runtime.getHeapUsage')
  const gpu = await page.evaluate(() => window.gpuCounts)
  return { heapMiB: +(m.usedSize / 1048576).toFixed(2), ...gpu }
}
try {
  await page.addInitScript(() => {
    // The outgoing game saves on pagehide. Apply the scenario only in the new document.
    if (sessionStorage.seed) {
      localStorage.farar1 = sessionStorage.seed
      sessionStorage.removeItem('seed')
    }
    window.gpuCounts = {}
    for (const name of ['Buffer', 'Texture', 'Program', 'Framebuffer']) {
      const proto = WebGL2RenderingContext.prototype
      window.gpuCounts[name] = 0
      for (const action of ['create', 'delete']) {
        const fn = proto[action + name]
        proto[action + name] = function (...args) {
          const o = fn.apply(this, args)
          if (action === 'create' ? o : args[0]) window.gpuCounts[name] += action === 'create' ? 1 : -1
          return o
        }
      }
    }
  })
  await page.goto(root)
  if (process.env.STRESS) {
    await start({ weapon: 3, day: 3, sound: false, autoFire: false })
    await key('aim')
    await until('#focus')
    await page.keyboard.down('j')
    const begin = Date.now(),
      samples = []
    for (let i = 0; i < 5; i++) {
      await wait(i ? 31500 : 4900)
      const s = await memory()
      samples.push(s)
      console.log('stress', Math.round((Date.now() - begin) / 1000), s)
      assert.equal(errors.length, 0)
    }
    await page.keyboard.up('j')
    await shot('stress')
    await tap('#pause')
    console.log(
      'PASS sustained fire',
      Date.now() - begin,
      'ms',
      await read().then((s) => s.rounds),
      errors,
    )
  } else {
    await start()
    await until('#hipDot')
    const stick = await at('#stick', 1),
      look = { x: 508, y: 85, id: 2 }
    await touch('Start', stick, look)
    await touch('Move', { ...stick, y: stick.y - 52 }, { ...look, x: 565, y: 309 })
    await wait(650)
    assert.match(await page.locator('#stick i').evaluate((n) => n.style.transform), /translate/)
    await touch('End')
    await wait(350)
    await shot('overhead')
    await tap('#pause')
    let s = await read()
    assert(Math.hypot(s.x - 10, s.z - 25) > 0.02)
    assert.equal(s.wallet, 51000)
    console.log('PASS mobile launch + simultaneous touch', s.x, s.z, s.heading)
    await start()
    await key('enter')
    await until('[data-key=forward]')
    await wait(800)
    await key('enter')
    await until('#stick')
    console.log('PASS enter and exit car')
    await start()
    await key('shoot')
    await page.waitForFunction(() => document.querySelector('#magazine b')?.textContent.includes('۱ /'))
    await key('shoot')
    await page.waitForFunction(() => document.querySelector('#magazine b')?.textContent.includes('٪'))
    await key('shoot')
    await page.waitForFunction(() => document.querySelector('#magazine b')?.textContent.includes('۱۲ /'))
    console.log('PASS empty reload and fire lock')
    await tap('#pause')
    await act('prefs')
    for (const m of [
      'shakeLevel:0',
      'autoFire:0',
      'stabilizer:1',
      'lookRate:2',
      'quality:1',
      'quality:0',
    ])
      await act('set:' + m)
    s = await read()
    assert(!s.autoFire && s.stabilizer && s.lookRate === 2 && s.shakeLevel === 0 && s.quality === 0)
    console.log('PASS preferences')
    await page.reload()
    await tap('#start')
    await until('#hipDot')
    for (let id = 0; id < 6; id++) {
      await page.keyboard.press('Digit' + (id + 1))
      await key('aim')
      await until('#focus')
      await wait(350)
      if (id === 1) await hold('shoot', 950)
      else await key('shoot')
      await wait(235)
      if (id === 1 || id === 5) await shot('ads' + id)
      await key('aim')
      await until('#hipDot')
      await tap('#pause')
      const s = await read()
      assert.equal(s.weapon, id)
      assert(s.rounds[id] < [12, 29, 6, 32, 24, 8][id])
      console.log('PASS weapon', id, s.rounds[id])
      await act('back')
    }
    await start({ drawn: false, weapon: 0 })
    await tap('#pause')
    assert.equal((await read()).wanted, 0)
    await act('spar')
    await until('#hud.boxing')
    const pad = await at('#stick', 1),
      shield = await at('[data-key=guard]', 2)
    await touch('Start', pad, shield)
    await touch('Move', { ...pad, x: pad.x + 60 }, shield)
    await until('#stamina')
    await touch('End')
    console.log(
      'PASS dodge stamina',
      await page.locator('#stamina i').evaluate((i) => i.style.transform),
    )
    await shot('spar')
    await tap('#pause')
    await act('finishSpar')
    await until('#hud:not(.boxing) #stick')
    assert.deepEqual(errors, [])
    console.log('PASS no page or GL errors')
  }
} catch (e) {
  await shot('failure-mobile').catch(() => {})
  throw e
} finally {
  await browser.close()
}
