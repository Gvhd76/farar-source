import { cpSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { strict as assert } from 'node:assert'
const out = resolve(process.argv[2])
const origin = new URL(process.argv[3])
assert.equal(origin.protocol, 'https:')
// GitHub Pages publishes project sites under /<repository>/.
assert.equal(origin.href, origin.origin + origin.pathname)
assert.match(origin.pathname, /^\/(?:[A-Za-z0-9._-]+\/)*$/)
assert.equal(out.split('/').pop(), 'dist')
mkdirSync(out, { recursive: true })
cpSync('public', out, { recursive: true })
for (const name of ['app.js', 'errors.js', 'sw.js', 'samples.bin', 'sunrise.jpg'])
  assert(readFileSync(join(out, name)).length, name + ' must be built before publishing')
const file = join(out, 'index.html')
let index = readFileSync(file, 'utf8')
index = index.replace(
  /<link rel="canonical" href="[^"]*">/,
  `<link rel="canonical" href="${origin.href}">`,
)
index = index.replace(
  /<meta property="og:image" content="[^"]*">/,
  `<meta property="og:image" content="${origin.href}city.webp">`,
)
writeFileSync(file, index)
for (const [, url] of index.matchAll(/(?:src|href)="([^"]+)"/g))
  if (!url.includes('://')) assert(readFileSync(join(out, url)).length)
