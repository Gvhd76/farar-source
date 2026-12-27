import { vehicles } from './src/vehicles.js'
import http from 'node:http'
import { readFile } from 'node:fs/promises'
import { WebSocketServer } from 'ws'
import { randomUUID } from 'node:crypto'
const types = {
  js: 'text/javascript',
  html: 'text/html',
  css: 'text/css',
  svg: 'image/svg+xml',
  woff2: 'font/woff2',
  webp: 'image/webp',
  webmanifest: 'application/manifest+json',
  txt: 'text/plain',
}
const server = http.createServer(async (req, res) => {
  const raw = req.url.split('?')[0],
    file = raw === '/' ? 'index.html' : raw.slice(1)
  try {
    if (raw === '/v1/room' || raw === '/v1/rally') {
      const { localRoom } = await import('./relay/local.js')
      return await localRoom(req, res)
    }
    if (!/^[a-z0-9._-]+$/i.test(file)) throw Error()
    const bytes = await readFile(new URL('./public/' + file, import.meta.url))
    res.writeHead(200, {
      'Content-Type': (types[file.split('.').pop()] || 'application/octet-stream') + '; charset=utf-8',
      'Cache-Control': 'no-cache',
    })
    res.end(bytes)
  } catch {
    res.writeHead(404)
    res.end()
  }
})
// Legacy protocol for older 1.x clients. Current clients use /v1/room.
const wss = new WebSocketServer({ server, path: '/street', maxPayload: 512 })
wss.on('connection', (ws, req) => {
  const room = new URL(req.url, 'http://local').searchParams.get('room')
  if (!/^\d{6}$/.test(room) || Array.from(wss.clients).filter((p) => p.room === room).length >= 8)
    return ws.close(1008)
  ws.room = room
  ws.id = randomUUID().slice(0, 8)
  function broadcast(state) {
    const packet = JSON.stringify([ws.id, state])
    for (const peer of wss.clients)
      if (peer !== ws && peer.room === room && peer.readyState === 1 && peer.bufferedAmount < 2048)
        peer.send(packet)
  }
  ws.on('error', () => ws.terminate())
  ws.on('message', (data) => {
    if (Date.now() - ws.last < 65) return
    ws.last = Date.now()
    try {
      const pose = JSON.parse(data)
      if (
        !Array.isArray(pose) ||
        pose.length !== 7 ||
        pose.some((v) => !Number.isFinite(v) || Math.abs(v) > 500)
      )
        return
      if (
        ![...pose.slice(3, 6)].every(
          (v, i) =>
            Number.isInteger(v) && v >= (i === 1 ? -1 : 0) && v <= [5, vehicles.length - 1, 4][i],
        )
      )
        return
      broadcast(pose)
    } catch {}
  })
  ws.on('close', () => broadcast(null))
})
server.listen(Number(process.env.PORT) || 3000, process.env.FARAR_TEST ? '127.0.0.1' : '0.0.0.0')
