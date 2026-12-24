import { chromium } from 'playwright-core'
import { strict as assert } from 'node:assert'
import { readFileSync } from 'node:fs'

const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM || '/usr/bin/chromium',
  args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader'],
})
try {
  const page = await browser.newPage({
    viewport: { width: 393, height: 738 },
    isMobile: true,
    hasTouch: true,
    deviceScaleFactor: 1,
  })
  const errors = []
  page.on('pageerror', (e) => {
    errors.push(e.message)
    console.error(e.message)
  })
  const cdp = await page.context().newCDPSession(page)
  const tap = (sel) => page.locator(sel).tap()
  const saveShot = async (name) => {
    if (process.env.SHOTS)
      await page.evaluate(
        () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))),
      )
    if (process.env.SHOTS)
      await page.screenshot({ path: process.env.SHOTS + '/' + name + '.jpg', quality: 90 })
  }
  // Inspect the browser's composited picture, since reading the WebGL buffer
  // after presentation can return black even when the frame is visible.
  const checkPicture = async () => {
    const { width, height } = page.viewportSize()
    const image = await page.screenshot({
      clip: { x: Math.floor(width / 2) - 48, y: Math.floor(height / 2) - 48, width: 96, height: 96 },
    })
    const contrast = await page.evaluate(async (data) => {
      const input = new Image()
      input.src = 'data:image/png;base64,' + data
      await input.decode()
      const ctx = document.createElement('canvas').getContext('2d')
      ctx.drawImage(input, 0, 0)
      const pixels = ctx.getImageData(0, 0, 96, 96).data
      const light = []
      for (let i = 0; i < pixels.length; i += 4) light.push(pixels[i] + pixels[i + 1] + pixels[i + 2])
      return Math.max(...light) - Math.min(...light)
    }, image.toString('base64'))
    assert(contrast > 35, 'city remains visible after rotating the screen')
  }
  const center = async (sel) => {
    const box = await page.locator(sel).boundingBox()
    return { x: box.x + box.width / 2, y: box.y + box.height / 2 }
  }
  const touch = (type, ...points) =>
    cdp.send('Input.dispatchTouchEvent', { type, touchPoints: points.map((p, id) => ({ ...p, id })) })
  const checkView = async () => {
    await page.waitForFunction(() => {
      const stage = document.querySelector('#stage'),
        canvas = document.querySelector('#world')
      const bounds = stage.getBoundingClientRect()
      return (
        stage.clientWidth > stage.clientHeight &&
        Math.abs(canvas.width / canvas.height - stage.clientWidth / stage.clientHeight) < 0.015 &&
        Math.abs(bounds.x) < 1 &&
        Math.abs(bounds.y) < 1 &&
        Math.abs(bounds.width - innerWidth) < 1 &&
        Math.abs(bounds.height - innerHeight) < 1
      )
    })
    const buttons = await page.evaluate(() =>
      [
        ...document.querySelectorAll(
          '#stick:not([hidden]), #actions button, #pause, #radar, #use:not([hidden])',
        ),
      ].map((e) => {
        const r = e.getBoundingClientRect()
        return [e.dataset.key || e.id, r.left, r.top, r.right, r.bottom]
      }),
    )
    const { width, height } = page.viewportSize()
    for (const [key, l, t, r, b] of buttons) {
      assert(l >= 0 && t >= 0 && r <= width && b <= height, key + ' inside viewport')
      assert(r - l >= 42 && b - t >= 42, key + ' is large enough')
    }
  }
  await page.addInitScript(() => {
    // Simulate an Android in-app browser with no native fullscreen or lock.
    window.calls = []
    Element.prototype.requestFullscreen = async () => {
      window.calls.push('fullscreen')
      throw Error('disabled')
    }
    screen.orientation.lock = async (mode) => {
      window.calls.push(mode)
      throw Error('disabled')
    }
  })
  await page.goto('http://127.0.0.1:3000/')
  await page.evaluate(() => document.fonts.ready)
  await saveShot('portrait-menu')
  await tap('#pick')
  await page.waitForTimeout(300)
  await saveShot('portrait-picker')
  await tap('[data-act="choose:3"]')
  await tap('[data-act="confirm"]')
  await page.waitForSelector('#hud')
  assert.deepEqual(await page.evaluate(() => window.calls), ['fullscreen', 'landscape'])
  await checkView()
  await page.waitForSelector('#use')
  await saveShot('portrait-town')
  const joy = await center('#stick')
  const run = await center('[data-key="run"]')
  assert(joy.y < 170 && run.y > 550, 'stick on left, buttons on right')
  await touch('touchStart', joy)
  const forward = { x: joy.x + 38, y: joy.y }
  await touch('touchMove', forward)
  await touch('touchStart', forward, run)
  await page.waitForFunction(
    () =>
      document.querySelector('#stick i').style.transform.includes('-') &&
      document.querySelector('[data-key="run"]').classList.contains('active'),
  )
  const moved = await page.locator('#stick i').boundingBox()
  assert(moved.x + moved.width / 2 > joy.x + 20, 'logical forward')
  await touch('touchEnd')
  // A horizontal camera swipe in game coordinates changes compass heading.
  const heading = async () => page.locator('#objective svg').evaluate((e) => e.style.transform)
  const oldAngle = await heading()
  await touch('touchStart', { x: 200, y: 485 })
  await touch('touchMove', { x: 200, y: 625 })
  await touch('touchEnd')
  await page.waitForFunction(
    (v) => document.querySelector('#objective svg').style.transform !== v,
    oldAngle,
  )
  await tap('#pause')
  await page.waitForTimeout(350)
  await saveShot('portrait-pause')
  await tap('[data-act="rescue"]')
  await tap('[data-key="enter"]')
  await page.waitForSelector('#hud.inCar')
  await checkView()
  await saveShot('portrait-driving')
  await page.setViewportSize({ width: 873, height: 393 })
  await checkView()
  await checkPicture()
  await saveShot('landscape-driving')
  const gas = await center('[data-key="forward"]')
  const right = await center('[data-key="right"]')
  assert(gas.x > 650 && right.x < 200)
  await touch('touchStart', gas, right)
  await page.waitForFunction(
    () =>
      document.querySelectorAll('.control.active').length === 2 &&
      /^[۱-۹]/.test(document.querySelector('#speed').innerText.trim()),
  )
  await touch('touchEnd')
  await page.setViewportSize({ width: 393, height: 873 })
  await checkView()
  await checkPicture()
  await page.waitForFunction(() => document.querySelectorAll('.control.active').length === 0)
  assert.deepEqual(errors, [])
  console.log('PASS rotated controls, multitouch, camera, driving, layout and both orientation changes')
  await page.close()
  const offline = await browser.newPage({
    viewport: { width: 360, height: 800 },
    isMobile: true,
    hasTouch: true,
  })
  await offline.context().setOffline(true)
  await offline.setContent(readFileSync('Farar.html', 'utf8'))
  await offline.waitForSelector('#start')
  assert.deepEqual(
    await offline.locator('#stage').evaluate((s) => [s.clientWidth, s.clientHeight]),
    [800, 360],
  )
  await offline.tap('#pick')
  await offline.waitForSelector('#confirmPick')
  console.log('PASS offline layout and touch')
} finally {
  await browser.close()
}
