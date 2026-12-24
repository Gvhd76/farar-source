import { advance, car, codeOf, reset, limit, allowedModels } from './track.js'
const validCode = /^[A-HJ-NP-Z2-9]{6}$/
const pick = () =>
  Array.from(
    crypto.getRandomValues(new Uint8Array(6)),
    (i) => 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[i % 32],
  ).join('')
const index = (x, n) => (Number.isInteger(x) && x >= 0 && x < n ? x : 0)
function appearance(m, gold) {
  return {
    avatar: index(m.avatar, 7),
    outfit: index(m.outfit, 5),
    model: allowedModels.includes(m.model) ? m.model : 7,
    paint: m.paint === 4 && !gold ? 1 : index(m.paint, 6),
    suffix: index(m.suffix, 100),
  }
}
function start(r, now) {
  Object.assign(r, { phase: 'race', run: crypto.randomUUID(), start: now + 3800 })
  const lanes = [[0], [-1.85, 1.85], [-3, 0, 3], [-3.72, -1.24, 1.24, 3.72]][r.players.length - 1]
  r.players.forEach((p, i) =>
    Object.assign(p, car(lanes[i]), {
      finish: 0,
      out: false,
      again: false,
      inputSeq: 0,
      stamp: r.start,
      seen: now,
    }),
  )
}
function simulate(r, now) {
  for (const p of r.players) {
    if (p.finish || p.out) continue
    const to = Math.min(now, r.start + limit)
    const active = Math.min(to, p.seen + 1700)
    for (const [until, keys] of [
      [active, p.keys],
      [to, 0],
    ]) {
      if (until <= p.stamp) continue
      const extra = advance(p, (until - p.stamp) / 1000, keys)
      p.stamp = until
      if (extra !== null) {
        p.finish = Math.round(until - extra * 1000 - r.start)
        break
      }
    }
    if (!p.finish && (now - r.start >= limit || now - p.seen > 12000)) {
      p.out = true
      p.v = 0
    }
  }
  if (r.players.every((p) => p.finish || p.out)) r.phase = 'results'
}
function prune(r, now) {
  if (r.phase === 'race') simulate(r, now)
  if (r.phase === 'lobby') r.players = r.players.filter((p) => now - p.seen < 90000)
  if (!r.players.find((p) => p.id === r.host && !p.out && !p.left))
    r.host = r.players.find((p) => !p.out && !p.left)?.id || r.players.find((p) => !p.left)?.id
}
// The deployed SQLite/D1 store already has a versioned state table (roof).
// Legacy match IDs are 64 hexadecimal characters. Use disjoint keys here.
// Ledger entries have no TTL. The primary key prevents duplicate settlements.
const permanent = 8640000000000000
const ledger = (id) => 'social:account:' + id + ':'
const roomKey = (code) => 'social:race:' + code
const funds = '(SELECT COALESCE(SUM(CAST(state AS INTEGER)),0) FROM roof WHERE room GLOB ?)'
export async function rally(db, m, send) {
  const fail = (error) => send({ error }, 400)
  if (!m || typeof m.token !== 'string' || !/^[a-f0-9]{64}$/.test(m.token)) return fail('invalid')
  const id = Array.from(
    new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(m.token))),
    (v) => v.toString(16).padStart(2, '0'),
  )
    .join('')
    .slice(0, 32)
  const { op } = m
  const Q = (sql, ...args) => db.prepare(sql).bind(...args)
  const first = async (...args) => (await db.batch([Q(...args)]))[0].results[0]
  const account = ledger(id)
  const profile = () =>
    first(
      'SELECT ' +
        funds +
        " AS points, EXISTS(SELECT 1 FROM roof WHERE room=?) AS gold, (SELECT substr(room,-36) FROM roof WHERE room GLOB ? AND state='0' LIMIT 1) AS pending",
      account + '*',
      account + 'gold',
      account + '*',
    )
  const reply = (r, extra = {}) => send({ id, room: r, now: Date.now(), ...extra })
  if (['profile', 'buy', 'claim'].includes(op)) {
    if (op === 'claim') {
      if (typeof m.run !== 'string' || m.run.length !== 36) return fail('reward')
      const key = account + m.run
      const row = await first(
        "UPDATE roof SET state='100',rev=rev+1 WHERE room=? AND state='0' RETURNING rev",
        key,
      )
      if (!row && !(await first('SELECT 1 FROM roof WHERE room=?', key))) return fail('reward')
      return reply(null, { wallet: await profile(), credited: !!row })
    }
    if (op === 'buy') {
      await first(
        "INSERT OR IGNORE INTO roof(room,rev,stamp,state) SELECT ?,0,?,'-100' WHERE " + funds + '>=100',
        account + 'gold',
        permanent,
        account + '*',
      )
    }
    const wallet = await profile()
    return op === 'buy' && !wallet.gold ? fail('funds') : reply(null, { wallet })
  }
  if (
    ![
      'create',
      'practice',
      'join',
      'drive',
      'ready',
      'start',
      'quick',
      'again',
      'poll',
      'leave',
      'wear',
    ].includes(op)
  )
    return fail('invalid')
  const wardrobe = ['create', 'practice', 'join', 'wear'].includes(op) ? await profile() : null
  const person = () => ({
    id,
    ...appearance(m, wardrobe.gold),
    ready: false,
    seen: Date.now(),
    x: 40,
    z: -194,
    yaw: 0,
  })
  if (op === 'create' || op === 'practice') {
    const now = Date.now()
    const r = {
      phase: 'lobby',
      host: id,
      solo: op === 'practice',
      players: [person()],
      seq: 0,
      messages: [],
    }
    if (r.solo) start(r, now)
    await first("DELETE FROM roof WHERE stamp<? AND room GLOB 'social:race:*'", now - 600000)
    for (let i = 0; i < 5; i++) {
      r.code = pick()
      if (
        await first(
          'INSERT OR IGNORE INTO roof(room,rev,state,stamp) VALUES(?,0,?,?) RETURNING rev',
          roomKey(r.code),
          JSON.stringify(r),
          now,
        )
      )
        return reply(r, { wallet: wardrobe })
    }
    return fail('busy')
  }
  const code = codeOf(m.code)
  if (!validCode.test(code)) return fail('code')
  for (let i = 0; i < 10; i++) {
    const row = await first(
      'SELECT rev,state AS data FROM roof WHERE room=? AND stamp>?',
      roomKey(code),
      Date.now() - 600000,
    )
    if (!row) return fail('code')
    const r = JSON.parse(row.data),
      now = Date.now()
    prune(r, now)
    let p = r.players.find((p) => p.id === id && !p.left)
    if (op === 'join' && !p) {
      if (!r.players.length || r.solo) return fail('code')
      if (r.phase !== 'lobby') return fail('running')
      if (r.players.length >= 4) return fail('full')
      p = person()
      const slot = [37, 43, 35, 45, 40].find((x) => !r.players.some((b) => Math.abs(x - b.x) < 1.4))
      p.x = slot ?? 40
      p.z = -196
      r.players.push(p)
    }
    if (!p) return fail('gone')
    p.seen = now
    if (op === 'quick') {
      if (![0, 1, 2].includes(m.msg) || r.phase === 'race') return fail('invalid')
      if (now - (p.sent || 0) < 1200) return fail('slow')
      p.sent = now
      r.messages = [...r.messages, { id, msg: m.msg, seq: ++r.seq }].slice(-8)
    }
    if (op === 'leave') {
      if (r.phase === 'lobby') r.players = r.players.filter((a) => a !== p)
      else {
        p.left = true
        if (!p.finish) p.out = true
      }
      prune(r, now)
    }
    if (r.phase === 'lobby') {
      if (op === 'ready') p.ready = m.ready === true
      if (op === 'wear') Object.assign(p, appearance(m, wardrobe.gold))
      if (Array.isArray(m.pose)) {
        const [x, z, yaw] = m.pose
        if (
          [x, z, yaw].every(Number.isFinite) &&
          x >= 28 &&
          x <= 52 &&
          z >= -206 &&
          z <= -189 &&
          Math.abs(yaw) < 7
        )
          Object.assign(p, { x, z, yaw })
      }
      if (op === 'start') {
        if (
          id !== r.host ||
          r.players.length < 2 ||
          !r.players.every((a) => a.ready && now - a.seen < 8000)
        )
          return fail('wait')
        start(r, now)
      }
    } else if (op === 'start' || op === 'ready') return fail('running')
    if (op === 'drive' && r.phase === 'race' && !p.out && !p.finish && m.run === r.run) {
      // A quick release can reach us before the preceding steering packet.
      const seq = Number.isSafeInteger(m.inputSeq) ? m.inputSeq : 0
      if (seq > (p.inputSeq || 0) || (!seq && !p.inputSeq)) {
        if (m.reset === true && now >= r.start) reset(p, now)
        p.keys = index(m.keys, 32)
        p.inputSeq = seq
      }
    }
    if (op === 'again') {
      if (r.phase !== 'results' || m.run !== r.run) return fail('wait')
      p.again = true
    }
    if (r.phase === 'results' && r.players.some((a) => a.again && !a.left)) {
      const active = r.players.filter((a) => !a.left && now - a.seen < 12000)
      if (active.length && active.every((a) => a.again)) {
        r.players = active
        if (!active.some((a) => a.id === r.host)) r.host = active[0].id
        if (r.solo) start(r, now)
        else {
          r.phase = 'lobby'
          for (const a of active) Object.assign(a, { ready: false, finish: 0, out: false, again: false })
        }
      }
    }
    // A finish receipt is keyed by player and run. Commit it with the
    // compare-and-swap, including when a finisher immediately leaves.
    r.revision = row.rev + 1
    const writes = [
      Q(
        'UPDATE roof SET rev=rev+1,state=?,stamp=? WHERE room=? AND rev=? RETURNING rev',
        JSON.stringify(r),
        now,
        roomKey(code),
        row.rev,
      ),
    ]
    const previous = JSON.parse(row.data)
    if (r.phase === 'results' || r.phase === 'race')
      for (const a of r.players) {
        const prev = previous.players.find((b) => b.id === a.id)
        if (a.finish && !prev?.finish)
          writes.push(
            Q(
              "INSERT OR IGNORE INTO roof(room,rev,stamp,state) SELECT ?,0,?,'0' WHERE EXISTS (SELECT 1 FROM roof WHERE room=? AND rev=? AND state=?)",
              ledger(a.id) + r.run,
              permanent,
              roomKey(code),
              row.rev + 1,
              JSON.stringify(r),
            ),
          )
      }
    if ((await db.batch(writes))[0].results.length) return reply(r, wardrobe ? { wallet: wardrobe } : {})
  }
  return fail('busy')
}
