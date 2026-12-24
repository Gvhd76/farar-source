import { chromium } from 'playwright-core'
import { strict as assert } from 'node:assert'
import { readFile } from 'node:fs/promises'
import { createServer } from 'node:http'
import { extname } from 'node:path'
const url = 'https://gvhd76.github.io/farar-city/'
const pages = new URL(url)
const types = {
  '.html': 'text/html;charset=utf-8',
  '.js': 'application/javascript',
  '.css': 'text/css',
  '.woff2': 'font/woff2',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.webmanifest': 'application/manifest+json',
}
const server = createServer(async (req, res) => {
  try {
    const path = new URL(req.url, 'http://localhost').pathname
    if (!/^\/farar-city\/[a-z0-9.-]*$/.test(path)) throw Error()
    let filename = path.split('/').pop() || 'index.html'
    const bytes = await readFile('../github/farar-city/' + filename)
    res.writeHead(200, { 'Content-Type': types[extname(filename)] || 'text/plain' }).end(bytes)
  } catch {
    res.writeHead(404).end()
  }
})
const live = !!process.env.LIVE
if (!live) await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
const target = live ? url : 'http://127.0.0.1:' + server.address().port + pages.pathname
const browser = await chromium.launch({
  executablePath: '/usr/bin/chromium',
  args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader'],
})
try {
  const c = await browser.newContext({
    viewport: { width: 876, height: 394 },
    hasTouch: true,
    isMobile: true,
  })
  const p = await c.newPage()
  const errors = []
  p.setDefaultTimeout(75000)
  p.on('pageerror', (e) => errors.push(e.message))
  p.on('response', (r) => {
    if (r.status() >= 400) errors.push([r.status(), r.url()])
  })
  await c.grantPermissions(['clipboard-write', 'clipboard-read'], { origin: new URL(target).origin })
  await p.goto(target)
  await p.waitForSelector('#home.ready')
  await p.tap('#prefs')
  await p.tap('[data-act=copyGame]')
  await p.waitForFunction(() => !document.getElementById('toast').hidden)
  assert.equal(await p.evaluate(() => navigator.clipboard.readText()), url)
  console.log('PASS home screen, copy game URL')
  await p.tap('[data-act=back]')
  await p.tap('#start')
  await p.waitForSelector('#hud')
  await p.waitForFunction(() => document.querySelector('#world').width > 100)
  console.log('PASS landscape start')
  const scope = await p.evaluate(async () => (await navigator.serviceWorker.ready).scope)
  assert.equal(scope, target)
  await c.setOffline(true)
  await p.reload({ waitUntil: 'domcontentloaded' })
  await p.waitForSelector('#home.ready')
  console.log('PASS offline reload')
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
  if (!live) server.close()
}
