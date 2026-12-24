import { readFile } from 'node:fs/promises'
import { build } from 'esbuild'
import { chromium } from 'playwright-core'
import { strict as assert } from 'node:assert'
// Exercise a complete lap with the game’s driving rules. Only the test bundle has a
// steering controller. Time advances in fixed steps, rendering one frame per batch.
const bundle = await build({
  entryPoints: ['src/main.js'],
  bundle: true,
  format: 'esm',
  write: false,
  plugins: [
    {
      name: 'testDriver',
      setup(build) {
        build.onLoad({ filter: /\/game\.js$/ }, async ({ path }) => {
          const code = (await readFile(path, 'utf8'))
            .replace(
              'const k = controls.get()',
              `
   const k=controls.get()
   if(trial?.race){
     const r=trial.race
     const dest=r.course.at(r.progress+Math.max(4,Math.min(10,speed*.45)),1.6)
     if(r.course.total-r.progress<3){dest.z-=8}
     const delta=wrap(Math.atan2(dest.x-p.x,p.z-dest.z)-p.yaw)
     k.y=1
     k.x=clamp(delta*3.65,-1,1)
     if(r.elapsed>15&&r.stationary>3)throw Error('Driver stuck '+JSON.stringify([r.step,p,r.offset,r.progress,speed]))
   }
  `,
            )
            .replace(
              'function step(now) {',
              `function step(now) {
    if(active && trial?.race){
     const dt=1/45
     for(let i=0;i<130;i++){
      t+=dt
      motion(dt)
      updateCup(trial.race,dt)
      if(!active)return
     }
     view(dt)
     frameID=requestAnimationFrame(step)
     return
    }`,
            )
          return { contents: code, loader: 'js' }
        })
      },
    },
  ],
})
const browser = await chromium.launch({
  executablePath: '/usr/bin/chromium',
  args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader'],
})
try {
  const page = await browser.newPage({
    viewport: { width: 812, height: 375 },
    hasTouch: true,
    isMobile: true,
    serviceWorkers: 'block',
  })
  page.setDefaultTimeout(75000)
  const errors = []
  page.on('console', (m) => {
    if (m.type() === 'error') console.log(m.text().slice(0, 200))
  })
  page.on('pageerror', (e) => {
    errors.push(e.message)
    console.log(e.message)
  })
  const url = 'http://127.0.0.1:3000/'
  await page.route('**/*', (r) => {
    const file = r.request().url().slice(url.length) || 'index.html'
    if (file === 'app.js')
      return r.fulfill({
        body: Buffer.from(bundle.outputFiles[0].contents),
        contentType: 'text/javascript',
      })
    return /^[a-zA-Z0-9.]+$/.test(file) ? r.fulfill({ path: 'public/' + file }) : r.abort()
  })
  await page.goto(url)
  const act = (k) =>
    page
      .locator('[data-act="' + k + '"]')
      .first()
      .tap()
  const shot = async (n) => {
    if (process.env.SHOTS)
      await page.screenshot({
        path: process.env.SHOTS + '/' + n + '.jpg',
        quality: 94,
        animations: 'disabled',
      })
  }
  await page.waitForSelector('#home.ready')
  await page.evaluate(() => document.fonts.ready)
  await shot('start')
  await page.tap('#quickCup')
  await page.waitForSelector('#panel.cupPanel')
  const read = () => page.evaluate(() => JSON.parse(localStorage.farar1))
  const initial = await read()
  for (const [course, bike] of [
    [0, 0],
    [1, 1],
    [0, 1],
    [1, 0],
  ]) {
    await act('mount:' + bike)
    await act('course:' + course)
    await act('startCup')
    await page.waitForSelector('#hud.racing')
    await page.waitForSelector('#panel.podium')
    await shot('result' + course + bike)
    const v = await read()
    console.log('Finished', course, bike, v.cup.best, v.cup.wins, v.wallet)
    assert(v.cup.best[2 * course + bike] > 0)
    assert.equal(v.vehicle, initial.vehicle)
    assert.equal(v.riding, initial.riding)
    assert.equal(v.x, initial.x)
    assert.equal(v.z, initial.z)
    await act('cup')
  }
  const save = await read()
  assert.equal(save.cup.finishes, 4)
  assert.equal(save.wallet, initial.wallet + 2 * 65000 + 2 * 105000)
  assert.deepEqual(errors, [])
  console.log('PASS four physical laps, arch sequence, payouts and city restore')
} finally {
  await browser.close()
}
