import { rally } from './rally.js'
import { roof } from './roof.js'
const origins = [
  'https://farar-city-rooms.foggybush33.chatgpt.site',
  'https://gvhd76.github.io',
  'https://farar-city.foggybush33.chatgpt.site',
]
const capacity = 6
// Hide stale avatars quickly, but retain an invitation while the host
// switches to a messaging app. Explicit Leave still deletes the seat.
const age = 35000
const invitation = 600000
const zones = [
  [3, 22, 12],
  [0, -23, 10],
  [40, -80, 10],
]
const hex = /^[0-9a-f]{64}$/
const uuid = /^[a-f0-9-]{36}$/
function okPose(p) {
  return (
    Array.isArray(p) &&
    p.length === 9 &&
    p.every(Number.isFinite) &&
    Math.abs(p[0]) < 257 &&
    Math.abs(p[1]) < 257 &&
    Math.abs(p[2]) < 7 &&
    p.slice(3, 6).every((n, i) => Number.isInteger(n) && n >= [0, -1, 0][i] && n <= [6, 10, 4][i]) &&
    p[6] >= 0 &&
    p[6] <= 1 &&
    Number.isInteger(p[7]) &&
    p[7] >= 0 &&
    p[7] <= 5 &&
    p[8] >= 0 &&
    p[8] < 6
  )
}
export default {
  async fetch(req, env) {
    const origin = req.headers.get('origin') || ''
    const headers = {
      'Cache-Control': 'no-store',
      'Access-Control-Allow-Origin': origins.includes(origin) ? origin : origins[0],
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
      Vary: 'Origin',
      'Content-Type': 'application/json; charset=utf-8',
    }
    const send = (data, status = 200) => new Response(JSON.stringify(data), { status, headers })
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers })
    const path = new URL(req.url).pathname
    if (path === '/') return Response.redirect('https://gvhd76.github.io/farar-city/', 302)
    if ((path !== '/v1/rally' && path != '/v1/room') || req.method !== 'POST')
      return send({ error: 'route' }, 404)
    if (origin && !origins.includes(origin)) return send({ error: 'origin' }, 403)
    if (Number(req.headers.get('content-length')) > 2048) return send({ error: 'size' }, 413)
    let m
    try {
      const raw = await req.text()
      if (raw.length > 2048) throw Error()
      m = JSON.parse(raw)
    } catch {
      return send({ error: 'data' }, 400)
    }

    if (path === '/v1/rally') return rally(env.DB, m, send)
    if (
      !m ||
      typeof m.room !== 'string' ||
      !hex.test(m.room) ||
      typeof m.token !== 'string' ||
      !uuid.test(m.token) ||
      !['create', 'join', 'sync', 'leave', 'duel'].includes(m.op)
    )
      return send({ error: 'data' }, 400)
    const { room, token, op, pose, msg, uid } = m
    if (op !== 'leave' && !okPose(pose)) return send({ error: 'pose' }, 400)
    if (
      msg &&
      (typeof msg !== 'string' ||
        !/^[a-zA-Z0-9+/=]{40,960}$/.test(msg) ||
        typeof uid !== 'string' ||
        !uuid.test(uid))
    )
      return send({ error: 'message' }, 400)
    const now = Date.now(),
      cut = now - age
    const db = env.DB,
      Q = (sql, ...args) => db.prepare(sql).bind(...args)
    if (op === 'duel') return m.v === 15 ? roof(db, Q, m, send) : send({ error: 'update' }, 409)
    if (op === 'leave') {
      await db.batch([
        Q('DELETE FROM guests WHERE room=? AND token=?', room, token),
        Q(
          'DELETE FROM events WHERE room=? AND NOT EXISTS (SELECT 1 FROM guests WHERE room=? AND seen>?)',
          room,
          room,
          cut,
        ),
      ])
      return send({ left: true })
    }
    const xyz = [JSON.stringify(pose), pose[0], pose[1], now]
    const arriving = op === 'join' || op === 'create'
    const batch = []
    if (arriving) {
      batch.push(
        Q('DELETE FROM guests WHERE seen<=?', now - invitation),
        Q('DELETE FROM events WHERE stamp<=?', now - 120000),
      )
      const condition = op === 'create' ? 'COUNT(*)=0' : 'COUNT(*)>0 AND SUM(seen>?)<?'
      batch.push(
        Q(
          'INSERT OR IGNORE INTO guests(room,token,pid,pose,x,z,seen,stage) SELECT ?,?,?,?,?,?,?,COALESCE(MAX(stage),0) FROM guests WHERE room=? AND seen>? HAVING ' +
            condition,
          room,
          token,
          crypto.randomUUID().slice(0, 8),
          ...xyz,
          room,
          now - invitation,
          ...(op === 'create' ? [] : [cut, capacity]),
        ),
      )
    }
    const restore = op === 'join'
    batch.push(
      Q(
        'UPDATE guests SET pose=?,x=?,z=?,seen=? WHERE room=? AND token=? AND seen<=? AND (seen>?' +
          (restore ? ' OR (SELECT COUNT(*) FROM guests WHERE room=? AND seen>?)<?' : '') +
          ')',
        ...xyz,
        room,
        token,
        now - 90,
        cut,
        ...(restore ? [room, cut, capacity] : []),
      ),
    )
    if (msg) {
      batch.push(
        Q(
          'INSERT OR IGNORE INTO events(room,pid,who,msg,uid,stamp) SELECT room,pid,?,?,?,? FROM guests g WHERE room=? AND token=? AND seen>? AND NOT EXISTS (SELECT 1 FROM events e WHERE e.room=g.room AND e.pid=g.pid AND e.stamp>?)',
          pose[3],
          msg,
          uid,
          now,
          room,
          token,
          cut,
          now - 650,
        ),
      )
      batch.push(
        Q(
          'SELECT seq FROM events WHERE room=? AND uid=? AND pid=(SELECT pid FROM guests WHERE room=? AND token=?)',
          room,
          uid,
          room,
          token,
        ),
      )
    }
    if (Number.isInteger(m.stage) && m.stage >= 0 && m.stage < 3) {
      const [x, z, r] = zones[m.stage]
      if ((pose[0] - x) ** 2 + (pose[1] - z) ** 2 <= r * r) {
        batch.push(
          Q(
            'UPDATE guests SET stage=stage+1 WHERE room=? AND stage=? AND (SELECT COUNT(*) FROM guests WHERE room=? AND seen>? AND stage=? AND (x-?)*(x-?)+(z-?)*(z-?)<=?)>=2 AND EXISTS(SELECT 1 FROM guests WHERE room=? AND token=? AND seen>?)',
            room,
            m.stage,
            room,
            now - 5000,
            m.stage,
            x,
            x,
            z,
            z,
            r * r,
            room,
            token,
            cut,
          ),
        )
      }
    }
    batch.push(
      Q(
        'SELECT pid,pose,stage,token=? AS own FROM guests WHERE room=? AND seen>? ORDER BY pid LIMIT 6',
        token,
        room,
        cut,
      ),
    )
    const since = Number.isSafeInteger(m.since) && m.since >= 0 ? m.since : 0
    batch.push(
      Q(
        'SELECT seq,pid,who,msg,stamp FROM events WHERE room=? AND seq>? AND stamp>? ORDER BY seq DESC LIMIT 20',
        room,
        since,
        now - 120000,
      ),
    )
    if (arriving)
      batch.push(Q("DELETE FROM roof WHERE stamp<? AND room NOT GLOB 'social:*'", now - 100000))
    if (m.v === 15) batch.push(Q('SELECT state FROM roof WHERE room=? AND stamp>?', room, now - 16000))
    const list = await db.batch(batch)
    const duel = m.v === 15 ? list.pop().results[0]?.state : null
    if (arriving) list.pop()
    const found = duel && JSON.parse(duel)
    const arena = found?.version === 15 ? found : null
    const active = arena?.phase !== 'end' && arena?.players.filter((p) => !p.out && p.seen > now - 15000)
    const group = list.at(-2).results
    const self = group.find((q) => q.own)
    if (!self)
      return send(
        {
          error: group.length >= capacity ? 'full' : op === 'create' ? 'exists' : 'gone',
        },
        409,
      )
    const ack = msg ? list[arriving ? 5 : 2].results[0]?.seq : null
    return send({
      now,
      me: self.pid,
      roof: active?.length ? { id: arena.id, phase: arena.phase, ids: active.map((p) => p.id) } : null,
      stage: self.stage,
      group: group.filter((q) => !q.own).map((q) => [q.pid, JSON.parse(q.pose)]),
      events: list.at(-1).results.reverse(),
      ack: ack ?? null,
    })
  },
}
