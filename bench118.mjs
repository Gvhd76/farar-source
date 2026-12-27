import { chromium } from 'playwright-core'
const b = await chromium.launch({
  executablePath: '/usr/bin/chromium',
  args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader'],
})
try {
  const p = await b.newPage({
    viewport: { width: 812, height: 375 },
    hasTouch: true,
    isMobile: true,
    serviceWorkers: 'block',
  })
  p.on('pageerror', (e) => console.log(e.message))
  await p.addInitScript(() => {
    localStorage.farar1 = JSON.stringify({ quality: 0, vehicle: 7, owned: [0, 7], sound: false })
    let proto = WebGL2RenderingContext.prototype
    window.draws = 0
    for (let key of ['drawElements', 'drawArrays', 'drawArraysInstanced', 'drawElementsInstanced']) {
      let fn = proto[key]
      proto[key] = function (...args) {
        window.draws++
        return fn.apply(this, args)
      }
    }
  })
  if (process.env.BUILD) {
    const base = process.env.URL
    await p.route('**/*', (route) => {
      const target = route.request().url()
      const name = target.slice(base.length) || 'index.html'
      return target.startsWith(base) && /^[\w.-]+$/.test(name)
        ? route.fulfill({ path: process.env.BUILD + name })
        : route.abort()
    })
  }
  await p.goto(process.env.URL || 'http://localhost:3000/')
  await p.tap('#start')
  await p.waitForSelector('#stick')
  for (let stage of ['walk', 'drive']) {
    if (stage === 'drive') {
      await p.tap('[data-key="enter"]')
      await p.waitForSelector('[data-key="forward"]')
    }
    console.log(
      stage,
      await p.evaluate(async () => {
        let m = [],
          d = [],
          a = 0
        for (let i = 0; i < 36; i++) {
          let t = await new Promise(requestAnimationFrame)
          if (i > 5) {
            m.push(t - a)
            d.push(window.draws)
          }
          window.draws = 0
          a = t
        }
        const canvas = document.querySelector('#world')
        return [
          m.sort((a, b) => a - b)[15],
          d.sort((a, b) => a - b)[15],
          m[27],
          canvas.width,
          canvas.height,
        ]
      }),
    )
    await p.screenshot({ path: (process.env.SHOTS || '../scratch/v118/') + stage + '.jpg' })
  }
} finally {
  await b.close()
}
