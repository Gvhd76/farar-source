import { chromium } from 'playwright-core'
import { strict as assert } from 'node:assert'
const browser = await chromium.launch({
  executablePath: '/usr/bin/chromium',
  args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader'],
})
try {
  const p = await browser.newPage({
    hasTouch: true,
    isMobile: true,
    viewport: { width: 720, height: 344 },
  })
  p.setDefaultTimeout(45000)
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  await p.addInitScript(() => (localStorage.farar1 = JSON.stringify({ quality: 0, sound: false })))
  await p.goto(process.env.BASE || 'http://localhost:3045/')
  await p.waitForSelector('#home.ready')
  await p.tap('#quickRoof')
  await p.tap('[data-act=botRoof]')
  await p.waitForSelector('.roofName:visible')
  await p.waitForFunction(() => document.querySelector('#roofBell').textContent === '')
  const player = () =>
    p.evaluate(() => {
      const c = document.querySelector('#combatRadar'),
        data = c.getContext('2d').getImageData(0, 0, c.width, c.height).data
      let x = 0,
        y = 0,
        n = 0
      for (let i = 0; i < data.length; i += 4)
        if (data[i] === 255 && data[i + 1] === 220 && data[i + 2] === 96) {
          x += (i / 4) % c.width
          y += Math.floor(i / 4 / c.width)
          n++
        }
      return { x: x / n, y: y / n }
    })
  const session = await p.context().newCDPSession(p)
  const touch = async (type, x, y) =>
    session.send('Input.dispatchTouchEvent', {
      type,
      touchPoints: type === 'touchEnd' ? [] : [{ x, y, id: 1 }],
    })
  const stick = await p.locator('#roofStick').boundingBox()
  const start = await player()
  await touch('touchStart', stick.x + stick.width / 2, stick.y + 6)
  await p.waitForTimeout(1400)
  await touch('touchEnd')
  await p.waitForTimeout(300)
  const end = await player()
  assert(start.y > end.y + 5, 'touch movement on radar')
  console.log('PASS touch movement', start, end)
  await touch('touchStart', 401, 162)
  await touch('touchMove', 692, 162)
  await touch('touchEnd')
  await p.waitForSelector('.roofName:visible', { state: 'hidden', timeout: 4500 })
  console.log('PASS camera drag rotates away from opponent')
  await p.tap('#roofExit')
  await p.tap('#roofForfeit')
  await p.waitForSelector('#home.ready')
  assert.deepEqual(errors, [])
  console.log('PASS clean exit to home')
} finally {
  await browser.close()
}
