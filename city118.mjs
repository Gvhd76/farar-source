import { chromium } from 'playwright-core'
import { strict as assert } from 'node:assert'
import { mkdirSync } from 'node:fs'
const root = process.env.URL || 'http://localhost:3000/'
const dir = process.env.SHOTS || '../scratch/v118/'
mkdirSync(dir, { recursive: true })
const b = await chromium.launch({
  executablePath: process.env.CHROME || '/usr/bin/chromium',
  args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader'],
})
const p = await b.newPage({
  viewport: { width: 812, height: 375 },
  hasTouch: true,
  isMobile: true,
  serviceWorkers: 'block',
})
p.setDefaultTimeout(22000)
const errors = []
p.on('pageerror', (e) => {
  errors.push(e.message)
  console.log(e.message.slice(0, 200))
})
p.on('console', (m) => {
  if (m.type() === 'error') console.log(m.text().slice(0, 500))
})
const tap = (s) => p.tap(s),
  act = (s) => tap('[data-act="' + s + '"]'),
  snap = async (n) => {
    await p.waitForTimeout(380)
    await p.screenshot({ path: dir + n + '.jpg', quality: 92 })
  }
const read = () => p.evaluate(() => JSON.parse(localStorage.farar1))
async function load(data) {
  const seed = { quality: 0, sound: false, tracked: -1, heading: 0, started: true, ...data }
  await p.evaluate((s) => (sessionStorage.nextSave = JSON.stringify(s)), seed)
  await p.reload()
  await tap('#start')
  await p.waitForSelector('#hud')
}
const use = async (re) => {
  await p.waitForFunction(
    (re) =>
      !document.querySelector('#use').hidden && document.querySelector('#use').textContent.includes(re),
    re,
  )
  await tap('#use')
}
try {
  await p.addInitScript(() => {
    if (sessionStorage.nextSave) {
      localStorage.farar1 = sessionStorage.nextSave
      sessionStorage.removeItem('nextSave')
    }
  })
  await p.goto(root)
  if (process.env.CHAPTERS) {
    const steps = [
      [1, 0, 90, 33, 'پرونده'],
      [1, 1, 39, -78, 'روی پل', true],
      [1, 2, 90, 33, 'نمونه'],
      [2, 0, 200, -35, 'بازار'],
      [2, 1, -80, 91, 'جعبه'],
      [2, 2, -70, 25, 'جعبه'],
      [3, 1, 35, -9, 'سایه'],
    ]
    for (const [chapter, step, x, z, word, riding = false] of steps) {
      if (process.env.BRIDGE && !riding) continue
      await load({
        x,
        z,
        riding,
        car: riding ? { x, z, yaw: Math.PI / 2 } : null,
        book: { chapter, job: { id: 0, step } },
      })
      await use(word)
      const result = (await read()).book
      assert.equal(result.job ? result.job.step : result.chapter, result.job ? step + 1 : chapter + 1)
      if (riding) {
        await p.waitForSelector('#toast')
        await p.waitForTimeout(300)
        const msg = await p.locator('#toast').boundingBox(),
          speed = await p.locator('#speed').boundingBox()
        assert(msg.y + msg.height < speed.y, 'notice should leave the speedometer clear')
        console.log('PASS bridge HUD clearance', Math.floor(speed.y - msg.y - msg.height))
      }
      if (!result.job || riding) await snap('scene' + chapter + '-' + step)
      console.log('PASS scene', chapter + 1, step + 1)
    }
  }
  if (!process.env.ARMS && !process.env.CHAPTERS) {
    await load({ x: -70, z: 25 })
    await tap('#pause')
    await act('chapters')
    await snap('case')
    await act('acceptJob:0')
    await use('بلیت')
    let s = await read()
    assert.equal(s.book.job.step, 1)
    await load({ ...s, x: 9, z: 19 })
    await use('نیما')
    await p.waitForSelector('.nightCard')
    s = await read()
    assert.equal(s.book.chapter, 1)
    assert.equal(s.wallet, 79000)
    console.log('PASS first chapter, saved route, reward')
    await load({ x: 40, z: 206, book: s.book })
    await p.waitForSelector('#rivals [data-faction=wolf]', { state: 'attached' })
    await p.waitForTimeout(5000)
    await snap('crew')
    assert.match(await p.innerText('#intel'), /اعتبار/)
    await use('کار برای')
    await act('acceptJob:3')
    s = await read()
    assert.equal(s.book.job.id, 3)
    await load({ ...s, x: 10, z: 34 })
    await use('پاکت')
    s = await read()
    assert.equal(s.book.job.step, 1)
    await load({ ...s, x: 40, z: 206 })
    await use('بازگشت')
    await p.waitForSelector('.nightCard')
    s = await read()
    assert.equal(s.book.rep[2], 1)
    assert.equal(s.wallet, 82000)
    console.log('PASS neutral gang and Yakuza job with persistent reputation')
    await load({ x: -5, z: -33, heading: -0.44, day: 1, book: { chapter: 3, job: { id: 0, step: 0 } } })
    await p.waitForSelector('#rivals [data-mask]')
    await snap('clown')
    await use('چهره')
    assert.equal((await read()).book.job.step, 1)
    console.log('PASS roaming clown and evidence')
    await load({ x: 10, z: 25, wanted: 6 })
    await p.waitForSelector('#rivals [data-faction=hunter]', { state: 'attached' })
    await tap('#pause')
    s = await read()
    assert(s.bounty)
    assert.equal(s.wanted, 6)
    await load({ ...s, wanted: 0, x: 81, z: 50 })
    await p.waitForSelector('#rivals [data-faction=hunter]', { state: 'attached' })
    console.log('PASS six-star contract and hunters outside home district after stars reset')
  }
  if (!process.env.STORY && !process.env.CHAPTERS) {
    await load({ wallet: 500000, arms: [0, 1, 2], sound: true })
    for (const i of [3, 4, 5]) {
      await tap('#pause')
      await act('studio:arms')
      await act('detail:' + i)
      await snap('arm' + i)
      await act('take:' + i)
      await p.waitForSelector('#hipDot')
      assert(!(await p.isVisible('#focus')))
      await tap('[data-key=aim]')
      await p.waitForSelector('#focus')
      assert(!(await p.isVisible('#hipDot')))
      await tap('[data-key=shoot]')
      await p.waitForTimeout(220)
      await tap('[data-key=aim]')
      await p.waitForSelector('#hipDot')
      await tap('#pause')
      let s = await read()
      assert.equal(s.weapon, i)
      assert(s.rounds[i] < [12, 30, 6, 32, 24, 8][i])
      console.log('PASS weapon', i, s.rounds[i])
      await act('back')
    }
    await tap('#nextGun')
    await tap('#pause')
    assert.equal((await read()).weapon, 0)
  }
  assert.deepEqual(errors, [])
} catch (e) {
  await snap('failure' + (process.env.ARMS ? 'arms' : ''))
  throw e
} finally {
  await b.close()
}
