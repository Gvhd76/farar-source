import { match, join, begin, advance, command } from './match.js'
export async function roof(db, Q, m, send) {
  const { room, token } = m
  for (let retry = 0; retry < 7; retry++) {
    const now = Date.now()
    const [accounts, data] = await db.batch([
      Q('SELECT pid,pose,token=? AS own FROM guests WHERE room=? AND seen>?', token, room, now - 35000),
      Q('SELECT rev,state,stamp FROM roof WHERE room=?', room),
    ])
    const me = accounts.results.find((a) => a.own)
    if (!me) return send({ error: 'gone' }, 409)
    const live = new Set(accounts.results.map((a) => a.pid)),
      row = data.results[0]
    let s = row && row.stamp > now - 95000 ? JSON.parse(row.state) : null
    if (s?.version !== 15) s = null
    const finished = s?.phase === 'end'
    if (s) advance(s, now, live)
    if (m.action === 'join' && (!s || s.phase === 'end' || !s.players.length))
      s = match(crypto.randomUUID())
    if (!s || (m.action !== 'join' && s.id !== m.match)) return send({ error: 'closed' }, 409)
    const pose = JSON.parse(me.pose)
    try {
      if (m.action === 'join') {
        if (s.phase === 'end') return send({ error: 'closed' }, 409)
        join(s, me.pid, pose[3], pose[5], now)
      }
      const p = s.players.find((a) => a.id === me.pid)
      if (!p || p.out) return send({ error: 'closed' }, 409)
      if (finished && s.phase === 'end') return send({ state: s, now })
      p.seen = now
      if (m.action === 'quit') {
        p.out = true
        p.hp = 0
        advance(s, now, live)
      } else if (m.action === 'begin') {
        if (p !== s.players[0]) return send({ error: 'host' }, 403)
        if (s.phase === 'lobby') begin(s, now)
      } else command(s, p, m, now)
    } catch (e) {
      return send({ error: e.message }, 409)
    }
    const json = JSON.stringify(s)
    const query = row
      ? Q(
          'UPDATE roof SET rev=rev+1,state=?,stamp=? WHERE room=? AND rev=? RETURNING rev',
          json,
          now,
          room,
          row.rev,
        )
      : Q(
          'INSERT OR IGNORE INTO roof(room,rev,state,stamp) VALUES(?,1,?,?) RETURNING rev',
          room,
          json,
          now,
        )
    if ((await db.batch([query]))[0].results.length) return send({ state: s, now })
  }
  return send({ error: 'retry' }, 503)
}
