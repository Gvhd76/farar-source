import { chromium } from 'playwright-core'
import { strict as assert } from 'node:assert'
const browser = await chromium.launch({ executablePath: '/usr/bin/chromium' })
try {
  const page = await browser.newPage({ serviceWorkers: 'block' })
  page.on('console', (m) => {
    if (m.type() === 'error') console.log(m.text().slice(0, 160))
  })
  const base = 'https://gvhd76.github.io/farar-city/'
  await page.route(base + '**', (r) =>
    r.request().url().endsWith('socialText.js')
      ? r.fulfill({ path: 'src/socialText.js', contentType: 'text/javascript' })
      : r.request().url().endsWith('room.js')
        ? r.fulfill({ path: 'src/room.js', contentType: 'text/javascript' })
        : r.fulfill({ body: '<!doctype html><title>Rooms test</title>', contentType: 'text/html' }),
  )
  await page.goto(base)
  const result = await page.evaluate(async () => {
    const { Crew, newCode } = await import('./room.js')
    const peers = Array.from({ length: 7 }, () => new Crew())
    const code = newCode()
    let results = []
    try {
      const pose = [4, 21, 0, 0, -1, 0, 0, 0, 0]
      const wait = async (f) => {
        const t = Date.now()
        while (!f()) {
          if (Date.now() - t > 14000) throw Error('timeout ' + JSON.stringify(results))
          await new Promise((r) => setTimeout(r, 140))
        }
      }
      await peers[0].connect(code, true, pose)
      await peers[1].connect(code, false, pose)
      await wait(() => peers[0].stage === 1 && peers[1].stage === 1)
      results.push('co-op')
      if (await peers[0].send('Free text')) throw Error('Open chat must be off')
      await peers[0].send('بریم روی پل')
      await wait(() => peers[1].events.length)
      results.push(peers[1].events.at(-1).text)
      peers[0].pose = [0, -23, 0, 2, 7, 0, 0, 5, 0]
      await wait(() => peers[1].group.get(peers[0].me)?.[4] === 7)
      results.push('vehicle')
      peers[1].pose = [0, -23, 0, 1, 6, 0, 0, 0, 0]
      await wait(() => peers[0].stage === 2 && peers[1].stage === 2)
      for (let i = 0; i < 2; i++) peers[i].pose = [40, -80, 0, i, -1, 0, 0, 0, 0]
      await wait(() => peers[0].stage === 3 && peers[1].stage === 3)
      results.push('finished')
      await Promise.all(peers.slice(2, 6).map((q) => q.connect(code, false, pose)))
      try {
        await peers[6].connect(code, false, pose)
      } catch (e) {
        results.push(e.message)
      }
      await wait(() => peers[0].group.size === 5)
      for (const q of peers.slice(1)) q.leave()
      await wait(() => peers[0].group.size === 0)
      results.push('leave')
      return results
    } finally {
      for (const q of peers) q.leave()
      await new Promise((r) => setTimeout(r, 800))
    }
  })
  console.log(result)
  assert.deepEqual(result, ['co-op', 'بریم روی پل', 'vehicle', 'finished', 'full', 'leave'])
} finally {
  await browser.close()
}
