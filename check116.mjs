import { strict as assert } from 'node:assert'
import { DatabaseSync } from 'node:sqlite'
import { readFileSync } from 'node:fs'
import worker from './relay/worker/index.js'
import { advance, car, route, codeOf, normalize, reset } from './relay/worker/track.js'
const sql = new DatabaseSync(':memory:')
sql.exec(readFileSync('relay/drizzle/0001_roof.sql', 'utf8'))
sql.exec("INSERT INTO roof VALUES('abc',3,123,'legacy')")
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
let t = Date.now(),
  code,
  run
Date.now = () => t
async function api(i, op, extra = {}) {
  const res = await worker.fetch(
    new Request('https://localhost/v1/rally', {
      method: 'POST',
      headers: { origin: 'https://gvhd76.github.io' },
      body: JSON.stringify({ token: String(i).padStart(64, 'a'), op, code, run, ...extra }),
    }),
    { DB },
  )
  return res.json()
}
assert.equal(normalize('مي‌كنم'), normalize('میکنم'))
assert.equal(codeOf('xa-۵٣-a2'), 'XA53A2')
const p = car()
advance(p, 3, 1)
const f = p.s
advance(p, 2, 2)
assert(p.v < 0 && p.s < f + 6)
advance(p, 9, 1)
assert(p.step)
reset(p, t)
assert.equal(p.s, route.gates[p.step - 1].s)
assert.equal(p.v, 0)
assert.equal((await api(2, 'join', { code: 'X' })).error, 'code')
assert.equal((await api(2, 'join', { code: 'XXXX22' })).error, 'code')
const host = await api(1, 'create', { paint: 4, avatar: 6 })
assert.equal(host.room.players[0].paint, 1)
assert.equal(host.room.players[0].avatar, 6)
code = host.room.code
assert.equal((await api(1, 'start')).error, 'wait')
for (let i = 2; i <= 4; i++) assert.equal((await api(i, 'join')).room.players.length, i)
assert.equal((await api(5, 'join')).error, 'full')
assert.equal((await api(2, 'quick', { msg: 'نوشته' })).error, 'invalid')
assert.equal((await api(2, 'quick', { msg: 1 })).room.seq, 1)
assert.equal((await api(2, 'quick', { msg: 2 })).error, 'slow')
const promoted = await api(1, 'leave')
assert.equal(promoted.room.host, (await api(2, 'poll')).id)
await api(5, 'join')
for (let i = 2; i <= 5; i++) await api(i, 'ready', { ready: true })
assert.equal((await api(3, 'start')).error, 'wait')
const start = await api(2, 'start')
run = start.room.run
assert.equal((await api(6, 'join')).error, 'running')
assert.equal((await api(2, 'claim')).error, 'reward')
assert.equal((await api(2, 'drive', { finish: 5, s: 735, step: 14, keys: 1 })).room.players[0].s, 0)
// A delayed press must not overtake a later release.
await api(4, 'drive', { keys: 21, inputSeq: 5 })
await api(4, 'drive', { keys: 0, inputSeq: 7 })
const late = await api(4, 'drive', { keys: 17, inputSeq: 6 })
assert.equal(late.room.players[2].keys, 0)
t += 4800
await api(4, 'leave')
let r
for (let n = 0; n < 73; n++) {
  t += 1000
  r = await api(2, 'drive', { keys: 1 })
  await api(3, 'drive', { keys: 1 })
}
assert.equal(r.room.phase, 'results')
assert(r.room.players[0].finish >= 60000 && r.room.players[0].finish <= 90000)
assert.equal(r.room.players[0].step, route.gates.length)
assert(r.room.players[2].out && r.room.players[3].out)
assert.equal((await api(5, 'claim')).error, 'reward')
assert.equal((await api(1, 'claim')).error, 'reward')
const claims = await Promise.all([api(2, 'claim'), api(2, 'claim')])
assert.equal(claims.filter((x) => x.credited).length, 1)
assert.equal((await api(2, 'profile')).wallet.points, 100)
await Promise.all([api(2, 'buy'), api(2, 'buy')])
assert.equal((await api(2, 'profile')).wallet.points, 0)
assert.equal((await api(2, 'profile')).wallet.gold, 1)
assert.equal((await api(2, 'claim')).wallet.points, 0)
assert.equal((await api(5, 'buy')).error, 'funds')
await api(2, 'again')
const lobby = (await api(3, 'again')).room
assert.equal(lobby.players.length, 2)
assert.equal(lobby.phase, 'lobby')
assert(lobby.players.every((p) => !p.ready))
assert.equal((await api(3, 'profile')).wallet.pending, run)
const solo = await api(6, 'practice')
code = solo.room.code
run = solo.room.run
assert.equal((await api(7, 'join')).error, 'code')
for (let i = 0; i < 75; i++) {
  t += 1000
  r = await api(6, 'drive', { keys: 1 })
}
assert.equal(r.room.phase, 'results')
assert.equal((await api(6, 'claim')).wallet.points, 100)
assert.notEqual((await api(6, 'again')).room.run, run)
console.log(
  'PASS rooms, four seats, host migration, countdown, input validation, disconnection, rematch, practice, receipts and cosmetics',
)

assert.equal(sql.prepare("SELECT state FROM roof WHERE room='abc'").get().state, 'legacy')
