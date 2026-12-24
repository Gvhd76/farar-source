import { strict as assert } from 'node:assert'
import { DatabaseSync } from 'node:sqlite'
import { readFileSync } from 'node:fs'
import worker from './relay/worker/index.js'
import {
  fits,
  moveActor,
  advance,
  begin,
  join,
  match,
  command,
  clip,
  clear,
  cameraAt,
  obstacles,
} from './relay/worker/match.js'
import { parseCode } from './src/room.js'
const sql = new DatabaseSync(':memory:')
for (const name of ['0000_guests', '0001_roof'])
  sql.exec(readFileSync('relay/drizzle/' + name + '.sql', 'utf8'))
const DB = {
  prepare(sqlText) {
    return {
      bind:
        (...args) =>
        () => ({ results: sql.prepare(sqlText).all(...args) }),
    }
  },
  batch(q) {
    return q.map((k) => k())
  },
}
const room = 'a'.repeat(64),
  tokens = Array.from({ length: 8 }, () => crypto.randomUUID())
const send = async (i, op) => {
  const req = new Request('https://farar-city-rooms.foggybush33.chatgpt.site/v1/room', {
    method: 'POST',
    headers: { origin: 'https://gvhd76.github.io' },
    body: JSON.stringify({
      room,
      op,
      token: tokens[i],
      v: 15,
      pose: [248, -236, 0, i === 0 ? 6 : 1, -1, 0, 0, 1, 0],
    }),
  })
  return (await worker.fetch(req, { DB })).json()
}
const now = Date.now
let time = now()
Date.now = () => time
try {
  const host = await send(0, 'create')
  assert.equal((await send(0, 'create')).me, host.me)
  time += 128000
  const guest = await send(1, 'join')
  assert(guest.me)
  assert.equal(guest.group.length, 0)
  assert.equal((await send(0, 'sync')).error, 'gone')
  assert.equal((await send(0, 'join')).me, host.me)
  assert.equal((await send(1, 'sync')).group[0][1][3], 6)
  assert.equal((await send(1, 'sync')).group.length, 1)
  console.log('PASS invitation valid after 128s background, no ghost host, same identity on resume')
  for (let i = 2; i < 6; i++) assert((await send(i, 'join')).me)
  assert.equal((await send(6, 'join')).error, 'full')
  time += 600001
  assert.equal((await send(7, 'join')).error, 'gone')
  assert((await send(7, 'create')).me)
  await send(7, 'leave')
  assert.equal((await send(0, 'join')).error, 'gone')
  console.log('PASS six guests max, 10min inactivity expiry, explicit last exit closes room')
} finally {
  Date.now = now
}
assert.equal(parseCode('https://example.org/#room=ABCD-EFGH-JKLM-NPQR&foo=a'), 'ABCDEFGHJKLMNPQR')
const s = match('arena')
for (let i = 0; i < 4; i++) join(s, '' + i, 0, 0, 0)
begin(s, 0)
const [a, b] = s.players
for (const p of s.players) assert(fits(p.x, p.z))
const fire = (seq, t) => {
  const o = cameraAt(a),
    u = [b.x - o.x, 1.26 - o.y, b.z - o.z]
  for (const p of s.players) p.seen = t
  command(s, a, { action: 'fire', seq, ray: u.map((v) => v / Math.hypot(...u)) }, t)
}
a.x = b.x = 4
a.z = 6.5
b.z = -1
assert(!clear(a, b))
fire(1, 3700)
assert.equal(b.hp, 100)
moveActor(a, 0, -1, 1500)
assert(a.z > 5 && a.z < 5.5)
moveActor(a, -1, 0, 860)
assert(Math.abs(a.x) < 0.1)
b.x = 0
assert(clear(a, b))
fire(2, 4500)
assert(b.hp < 100)
console.log('PASS projectile and movement blocked, damage after flanking')
const cells = [[0, 0]],
  seen = new Set(['0,0'])
for (let i = 0; i < cells.length; i++) {
  const [x, z] = cells[i]
  for (const [a, b] of [
    [x + 1, z],
    [x, z + 1],
    [x - 1, z],
    [x, z - 1],
  ])
    if (fits(a, b) && !seen.has([a, b].join())) {
      seen.add([a, b].join())
      cells.push([a, b])
    }
}
for (let x = -14; x <= 14; x++)
  for (let z = -14; z <= 14; z++) if (fits(x, z)) assert(seen.has([x, z].join()))
console.log(
  'PASS every open grid point reachable',
  cells.length,
  'cells',
  obstacles.length,
  'cover objects',
)
