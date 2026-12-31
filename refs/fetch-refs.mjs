// Fetch real reference photos (Wikimedia Commons, free licences) into refs/<model>/.
// Writes refs/<model>/sources.json with file page, licence and artist for each photo.
import fs from 'node:fs'
import { execFileSync } from 'node:child_process'

const list = {
  p206: { q: 'Peugeot 206 5-door hatchback', n: 4 },
  samand: { q: 'IKCO Samand sedan', n: 4 },
  pickup: { q: 'Nissan Junior pickup Zamyad', n: 4 },
  classic: { q: 'Paykan sedan Iran Khodro', n: 4 },
  p405glx: { q: 'Peugeot 405 Iran', n: 4 },
  cg125: { q: 'Honda CG125', n: 4 },
  cb125: { q: 'Honda CB125', n: 4 },
  cb400: { q: 'Honda CB400 Super Four', n: 4 },
  xl125: { q: 'Honda XL125', n: 4 },
}
const strip = (s) => (s || '').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim()
const since = new Date().toISOString().slice(0, 10)
for (const [key, { q, n }] of Object.entries(list)) {
  const dir = `refs/${key}`
  fs.mkdirSync(dir, { recursive: true })
  const api =
    'https://commons.wikimedia.org/w/api.php?action=query&format=json&generator=search' +
    `&gsrsearch=${encodeURIComponent(q)}&gsrnamespace=6&gsrlimit=${n * 3}` +
    '&prop=imageinfo&iiprop=url|extmetadata|size&iiurlwidth=1200'
  let data
  try {
    data = JSON.parse(execFileSync('curl', ['-s', '-m', '30', '-A', 'FararVehicleRefs/1.0 (local reference collection)', api]).toString())
  } catch (e) {
    console.log(key, 'API failed')
    continue
  }
  const pages = Object.values(data?.query?.pages || {})
  const picked = []
  for (const p of pages) {
    const ii = p.imageinfo?.[0]
    if (!ii) continue
    const title = p.title
    if (/\.(svg|ogg|webm|gif)$/i.test(title)) continue
    const meta = ii.extmetadata || {}
    const lic = strip(meta.LicenseShortName?.value)
    const artist = strip(meta.Artist?.value)
    const url = ii.thumburl || ii.url
    const file = `${dir}/${String(picked.length + 1).padStart(2, '0')}-${title.replace(/^File:/, '').replace(/[^A-Za-z0-9._-]+/g, '-').replace(/-+/g, '-').toLowerCase()}`.slice(0, 120)
    try {
      execFileSync('curl', ['-s', '-L', '-m', '45', '-A', 'FararVehicleRefs/1.0 (local reference collection)', '-o', file, url])
      const size = fs.statSync(file).size
      if (size < 4000) {
        fs.unlinkSync(file)
        continue
      }
      picked.push({ file, title, page: ii.descriptionurl, licence: lic, artist, width: ii.thumbwidth || ii.width, height: ii.thumbheight || ii.height })
    } catch (e) {
      /* skip */
    }
    if (picked.length >= n) break
  }
  fs.writeFileSync(`${dir}/sources.json`, JSON.stringify({ query: q, fetched: since, source: 'Wikimedia Commons', files: picked }, null, 2))
  console.log(key, picked.length, picked.map((p) => p.title).join(' | '))
}
