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
const file = join(out, 'index.html')
const index = readFileSync(file, 'utf8').replace(
  '</title>',
  `</title>
<link rel="canonical" href="${origin.href}">
<meta name="description" content="در میدان آفتاب برای دو تا چهار نفر اتاق خصوصی بساز، با دوستات مسابقه بده و با امتیاز مسابقه رنگ ماشینت رو عوض کن. بازی سه‌بعدی فارسی برای موبایل.">
<meta property="og:title" content="فرار از واقعیت">
<meta property="og:type" content="website">
<meta property="og:locale" content="fa_IR">
<meta property="og:image" content="${origin.href}city.webp">`,
)
writeFileSync(file, index)
for (const [, url] of index.matchAll(/(?:src|href)="([^"]+)"/g))
  if (!url.includes('://')) assert(readFileSync(join(out, url)).length)
