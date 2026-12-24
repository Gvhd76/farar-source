import { strict as assert } from 'node:assert'
import { cameraAt, point } from './relay/worker/match.js'
import { randomUUID, randomBytes } from 'node:crypto'
const endpoint = process.env.LIVE
  ? 'https://farar-city-rooms.foggybush33.chatgpt.site/v1/room'
  : 'http://localhost:3045/v1/room'
const room = randomBytes(32).toString('hex')
const clients = Array.from({ length: 5 }, (_, i) => ({
  room,
  v: 15,
  pose: [14, 21, 0, i, -1, 0, 0, 0, 0],
  token: randomUUID(),
}))
const sleep = (n) => new Promise((r) => setTimeout(r, n)),
  times = []
async function call(i, op, extra = {}) {
  let start = performance.now()
  let reply = await fetch(endpoint, {
    method: 'POST',
    headers: { origin: process.env.LIVE ? 'https://gvhd76.github.io' : 'http://localhost:3045' },
    body: JSON.stringify({ ...clients[i], op, ...extra }),
  })
  let j = await reply.json()
  times.push(Math.round(performance.now() - start))
  if (j.error) throw Error(j.error)
  if (j.me) clients[i].id = j.me
  return j
}
let game
const cmd = (i, action, extra = {}) => call(i, 'duel', { match: game, action, ...extra })
try {
  await call(0, 'create')
  await Promise.all([1, 2, 3, 4].map((i) => call(i, 'join')))
  game = (await cmd(0, 'join')).state.id
  await Promise.all([1, 2, 3].map((i) => cmd(i, 'join')))
  const lobby = await call(4, 'sync')
  assert.equal(lobby.roof.ids.length, 4)
  await assert.rejects(cmd(4, 'join'), /capacity/)
  await assert.rejects(cmd(3, 'begin'), /host/)
  const info = await cmd(0, 'begin')
  const [a, b] = info.state.players
  let victim = clients.findIndex((c) => c.id === b.id)
  const pos = point(b.slot, 0),
    o = cameraAt(a),
    u = [pos.x - o.x, 1.22 - o.y, pos.z - o.z],
    ray = u.map((k) => k / Math.hypot(...u))
  const fire = (seq) => cmd(0, 'fire', { seq, ray })
  assert.equal((await fire(1)).state.serial, 0)
  console.log('PASS 4 concurrent seats, invitation, rejected #5, leader and countdown')
  await sleep(3600)
  await cmd(victim, 'guard', { seq: 1 })
  const x = await fire(2)
  assert(x.state.shots[0].guard)
  assert.equal((await fire(2)).state.serial, 1)
  await sleep(1300)
  for (let i = 3; i < 7; i++) {
    await fire(i)
    await sleep(355)
  }
  const final = (await cmd(victim, 'poll')).state
  assert.equal(final.players[1].hp, 0)
  assert.equal(final.players[0].kills, 1)
  await Promise.all([1, 2, 3].filter((k) => k !== victim).map((i) => cmd(i, 'quit')))
  const end = (await cmd(0, 'poll')).state
  assert.equal(end.phase, 'end')
  assert.equal(end.winner, a.id)
  console.log('PASS shield, deduplication, elimination and mutually consistent winner')
  const next = (await cmd(0, 'join')).state
  assert.notEqual(next.id, game)
  game = next.id
  await cmd(1, 'join')
  await cmd(0, 'begin')
  await cmd(1, 'quit')
  assert.equal((await cmd(0, 'poll')).state.winner, a.id)
  console.log('PASS new 2-player match and forfeit, elapsed request ms', JSON.stringify(times))
} finally {
  await Promise.allSettled(clients.map((_, i) => call(i, 'leave')))
}
