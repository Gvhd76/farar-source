// Run the same room handler and SQL with a local save for local multiplayer playtests.
import { DatabaseSync } from 'node:sqlite'
import { readFileSync } from 'node:fs'
import worker from './worker/index.js'

const sqlite = new DatabaseSync(process.env.FARAR_DB || '.farar-local.sqlite')
sqlite.exec(readFileSync(new URL('./drizzle/0000_guests.sql', import.meta.url), 'utf8'))
sqlite.exec(readFileSync(new URL('./drizzle/0001_roof.sql', import.meta.url), 'utf8'))
const DB = {
  prepare(sql) {
    return {
      bind:
        (...args) =>
        () => ({ results: sqlite.prepare(sql).all(...args) }),
    }
  },
  batch(queries) {
    sqlite.exec('BEGIN')
    try {
      const results = queries.map((q) => q())
      sqlite.exec('COMMIT')
      return results
    } catch (e) {
      sqlite.exec('ROLLBACK')
      throw e
    }
  },
}
export async function localRoom(req, res) {
  if (
    req.method !== 'POST' ||
    (req.headers.origin && new URL(req.headers.origin).host !== req.headers.host)
  ) {
    res.writeHead(403)
    res.end()
    return
  }
  let bytes = 0,
    parts = []
  for await (const part of req) {
    bytes += part.length
    if (bytes > 2048) {
      res.writeHead(413)
      res.end()
      return
    }
    parts.push(part)
  }
  const request = new Request('http://localhost' + req.url, {
    method: 'POST',
    body: Buffer.concat(parts),
  })
  const reply = await worker.fetch(request, { DB })
  res.writeHead(reply.status, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' })
  res.end(await reply.text())
}
