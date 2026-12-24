// Packs the base64 PCM bank in src/samples.js into one binary file, public/samples.bin:
// 4-byte little-endian JSON header length, JSON {name: [offset, byteLength]}, padding to
// a 4-byte boundary, then the raw 16-bit mono PCM at 24 kHz for each sample.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'

const source = readFileSync(new URL('../src/samples.js', import.meta.url), 'utf8')
const bank = JSON.parse(source.slice(source.indexOf('=') + 1))
const index = {}
const chunks = []
let offset = 0
for (const [name, b64] of Object.entries(bank)) {
  const raw = Buffer.from(b64, 'base64')
  if (raw.length % 2) throw new Error('odd sample length: ' + name)
  index[name] = [offset, raw.length]
  chunks.push(raw)
  offset += raw.length
}
const head = Buffer.from(JSON.stringify(index), 'utf8')
const pad = (4 - ((4 + head.length) % 4)) % 4
const out = Buffer.concat([Buffer.alloc(4), head, Buffer.alloc(pad), ...chunks])
out.writeUInt32LE(head.length, 0)
mkdirSync(new URL('../public/', import.meta.url), { recursive: true })
writeFileSync(new URL('../public/samples.bin', import.meta.url), out)
console.log('public/samples.bin ' + out.length + ' bytes, ' + Object.keys(index).length + ' sounds')
