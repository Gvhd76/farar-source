// Bundle a same-origin client with the room Worker for WebViews that block cross-origin requests.
// Pre-compress text. The Worker only unpacks a requested asset, never on a room update.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { gzipSync } from 'node:zlib'
import { build } from 'esbuild'
import { resolve } from 'node:path'
const out = resolve(process.argv[2] || '../scratch/v117/relay')
mkdirSync(out, { recursive: true })
const files = {}
for (const [name, type] of Object.entries({
  'index.html': 'text/html;charset=utf-8',
  'app.js': 'text/javascript;charset=utf-8',
  'style.css': 'text/css;charset=utf-8',
  'app.webmanifest': 'application/manifest+json',
  'city.webp': 'image/webp',
  'people.webp': 'image/webp',
  'icon.svg': 'image/svg+xml',
  'licenses.txt': 'text/plain;charset=utf-8',
  'sw.js': 'text/javascript',
  'title.woff2': 'font/woff2',
  'text.woff2': 'font/woff2',
})) {
  let data = readFileSync('public/' + name)
  if (name === 'index.html')
    data = Buffer.from(
      data
        .toString('utf8')
        .replace(
          '</title>',
          '</title><link rel="canonical" href="https://farar-city-rooms.foggybush33.chatgpt.site/play/">',
        ),
    )
  files[name] = { type, body: gzipSync(data, { level: 9 }).toString('base64') }
}
const entry = `
import service from './relay/worker/index.js'
const files=${JSON.stringify(files)}
export default {
  async fetch(req,env){
    const url=new URL(req.url)
    if(!url.pathname.startsWith('/play/'))return service.fetch(req,env)
    const key=url.pathname.slice(6)||'index.html'
    if(!Object.prototype.hasOwnProperty.call(files,key))return new Response('Not found',{status:404})
    const {type,body}=files[key]
    const stream=req.method==='HEAD'?null:new Response(Uint8Array.from(atob(body),c=>c.charCodeAt(0))).body.pipeThrough(new DecompressionStream('gzip'))
    return new Response(stream,{headers:{'Content-Type':type,'Cache-Control':'no-cache','Referrer-Policy':'no-referrer','X-Content-Type-Options':'nosniff'}})
  }
}`
await build({
  stdin: { contents: entry, resolveDir: process.cwd() },
  bundle: true,
  format: 'esm',
  platform: 'browser',
  minify: true,
  outfile: out + '/index.js',
})
