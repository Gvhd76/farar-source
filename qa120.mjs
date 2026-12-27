import { spawn } from 'node:child_process'
import { mkdirSync, openSync, closeSync } from 'node:fs'
import { once } from 'node:events'
const dir = '../scratch/v120/qa/'
mkdirSync(dir, { recursive: true })
const server = spawn(process.execPath, ['server.js'], {
  stdio: 'inherit',
  env: { ...process.env, PORT: '3197', FARAR_TEST: '1' },
})
const cases = {
  single: ['portrait119', { SINGLE: '1' }],
  mobile: ['mobile120'],
  boxing: ['performance'],
  controls: ['stick117'],
  arena: ['solo115'],
  baseline: ['bench118', { BUILD: '../scratch/v120/before/public/', SHOTS: dir + 'before-' }],
  bench: ['bench118'],
  repeatOld: ['bench118', { BUILD: '../scratch/v120/before/public/', SHOTS: dir + 'second-old-' }],
  repeatNew: ['bench118', { SHOTS: dir + 'second-new-' }],
  rain: ['lighting120', { ONLY: 'rain' }],
  party: ['party113'],
  hair: ['hair120'],
  lights: ['lighting120'],
  stress: ['mobile120', { STRESS: '1' }],
}
try {
  await new Promise((r) => setTimeout(r, 850))
  if (server.exitCode !== null) throw Error('Local test server failed to start')
  if (!(await fetch('http://127.0.0.1:3197/')).ok) throw Error('server')
  for (const [name, [task, opts]] of Object.entries(cases)) {
    if (
      !process.argv[2] &&
      ['baseline', 'single', 'rain', 'party', 'repeatOld', 'repeatNew'].includes(name)
    )
      continue
    if (process.argv[2] && !process.argv.slice(2).includes(name)) continue
    const fd = openSync(dir + name + '.log', 'w')
    const child = spawn(process.execPath, [task + '.mjs'], {
      env: {
        ...process.env,
        BASE: 'http://127.0.0.1:3197/',
        URL: 'http://127.0.0.1:3197/',
        SHOTS: dir,
        ...opts,
      },
      stdio: ['ignore', fd, fd],
    })
    const limit = setTimeout(() => child.kill(), 260000)
    const [status] = await once(child, 'close')
    closeSync(fd)
    clearTimeout(limit)
    console.log(name, status)
    if (status !== 0) process.exitCode = 1
  }
} finally {
  server.kill()
}
