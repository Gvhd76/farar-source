import { chromium } from 'playwright-core'
import { strict as assert } from 'node:assert'
const browser = await chromium.launch({
  executablePath: '/usr/bin/chromium',
  args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader'],
})
const base = process.env.BASE || 'http://localhost:3045/',
  errors = []
const shots = process.env.SHOTS || '../scratch/v115'
try {
  for (const [x, z, role] of [
    [200, -27, 'dealer'],
    [-200, 53, 'panther'],
    [40, 213, 'wolf'],
    [-40, -187, 'hunter'],
    [10, 25, 'contract'],
  ]) {
    const p = await browser.newPage({
      hasTouch: true,
      isMobile: true,
      viewport: { width: 816, height: 376 },
      serviceWorkers: 'block',
    })
    p.setDefaultTimeout(50000)
    p.on('pageerror', (e) => {
      errors.push(e.message)
      console.log(String(e.stack).slice(0, 200))
    })
    await p.addInitScript((s) => (localStorage.farar1 = JSON.stringify(s)), {
      quality: 0,
      sound: false,
      x,
      z,
      heading: 0,
      tracked: -1,
      wanted: role === 'contract' ? 6 : 0,
    })
    await p.goto(base)
    await p.tap('#start')
    await p.waitForSelector('#hud')
    await p.waitForSelector('#rivals [data-faction="' + (role === 'contract' ? 'hunter' : role) + '"]', {
      state: 'attached',
      timeout: 14500,
    })
    await p.waitForTimeout(470)
    const count = await p.locator('#rivals [data-faction]').count()
    assert.equal(count, ['hunter', 'contract'].includes(role) ? 2 : 3)
    console.log('PASS', role, count, 'NPCs', await p.locator('#intel').textContent())
    await p.screenshot({ path: shots + '/' + role + '.jpg', quality: 94 })
    if (role === 'dealer') {
      await p.tap('#radar')
      await p.waitForSelector('#cityMap')
      await p.waitForTimeout(400)
      await p.screenshot({ path: shots + '/city.jpg', quality: 94 })
      await p.getByRole('button', { name: /گاراژ غرب/ }).tap()
      await p.waitForFunction(() => document.querySelector('#objective').textContent.includes('گاراژ'))
      console.log('PASS map and directions to new gang district')
    }
    if (role === 'panther') {
      await p.waitForFunction(
        () =>
          document.querySelector('#clock')?.textContent.length > 0 ||
          document.querySelector('#intel').textContent.includes('اعتبار'),
      )
      await p.waitForTimeout(5100)
      assert.match(await p.innerText('#intel'), /اعتبار/)
      console.log('PASS peaceful visit')
    }
    await p.close()
  }
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
