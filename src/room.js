import { legacyQuick } from './socialText.js'
// The invite is passed in the link fragment. Only a separate room identifier,
// short-lived game poses and sealed messages go to the relay.
const hosted = ['gvhd76.github.io', 'farar-city.foggybush33.chatgpt.site'].includes(
  globalThis.location?.hostname,
)
export const endpoint = hosted ? 'https://farar-city-rooms.foggybush33.chatgpt.site/v1/room' : '/v1/room'
// Diagnostics never include the room code, room hash, token or message text.
function diagnose(op, status, error) {
  try {
    console.warn('[Farar room]', {
      op,
      host: globalThis.location?.hostname || '',
      status: status || 0,
      error: String(error || 'network').slice(0, 40),
    })
  } catch {}
}
// Some embedded Android browsers expose Web Crypto without randomUUID or AbortSignal.timeout.
const unique = () =>
  Array.from(crypto.getRandomValues(new Uint8Array(18)), (b) => b.toString(16).padStart(2, '0')).join('')
const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
const encoder = new TextEncoder()
const decoder = new TextDecoder()
export const meetings = [
  { x: 3, z: 22, r: 12, name: 'خیابان بهار' },
  { x: 0, z: -23, r: 10, name: 'کنار پوریا' },
  { x: 40, z: -80, r: 10, name: 'وسط پل آبی' },
]
export const newCode = () =>
  Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => alphabet[b & 31]).join('')
export function parseCode(raw) {
  let input = String(raw)
    .replace(/[\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g, '')
    .trim()
  try {
    input = decodeURIComponent(input)
  } catch {}
  const match = input.match(/#room=([a-z0-9۰-۹-]{16,19})/i)
  const s = (match?.[1] || input)
    .toUpperCase()
    .replace(/[\s-]/g, '')
    .replace(/[۰-۹]/g, (c) => '۰۱۲۳۴۵۶۷۸۹'.indexOf(c))
  return s.length === 16 && Array.from(s).every((c) => alphabet.includes(c)) ? s : ''
}
export const pretty = (code) => code.match(/.{4}/g)?.join('-') || ''
export const chatText = (text) =>
  Array.from(
    String(text)
      .replace(/[\u0000-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/g, ' ')
      .replace(/\s+/gu, ' ')
      .trim(),
  )
    .slice(0, 140)
    .join('')
async function hash(text) {
  return await crypto.subtle.digest('SHA-256', encoder.encode(text))
}
async function seal(key, text) {
  const iv = crypto.getRandomValues(new Uint8Array(12))
  const bytes = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, encoder.encode(text))
  return btoa(String.fromCharCode(...iv, ...new Uint8Array(bytes)))
}
async function open(key, message) {
  const bytes = Uint8Array.from(atob(message), (c) => c.charCodeAt(0))
  return chatText(
    decoder.decode(
      await crypto.subtle.decrypt({ name: 'AES-GCM', iv: bytes.slice(0, 12) }, key, bytes.slice(12)),
    ),
  )
}
export class Crew {
  constructor() {
    this.active = false
    this.speech = new Map()
    this.group = new Map()
    this.events = []
    this.notify = () => {}
  }
  async connect(code, create, pose) {
    if (this.active) this.leave()
    if (!parseCode(code)) throw Error('code')
    this.pose = pose
    this.code = parseCode(code)
    this.room = Array.from(new Uint8Array(await hash('farar/room/' + this.code)), (n) =>
      n.toString(16).padStart(2, '0'),
    ).join('')
    this.key = await crypto.subtle.importKey(
      'raw',
      await hash('farar/chat/' + this.code),
      'AES-GCM',
      false,
      ['encrypt', 'decrypt'],
    )
    this.token = unique()
    this.events = []
    this.muted = new Set()
    this.roof = null
    this.speech.clear()
    this.group.clear()
    this.pending = []
    this.stage = 0
    this.since = 0
    this.me = ''
    this.fails = 0
    this.state = 'joining'
    this.active = true
    await this.poll(create ? 'create' : 'join')
    // A join is only successful after the server confirmed this player.
    if (this.state !== 'ready' || !this.me) {
      this.active = false
      this.code = ''
      this.group.clear()
      throw Error('server')
    }
  }
  async request(op, extra = {}) {
    const data = {
      op,
      v: 15,
      room: this.room,
      token: this.token,
      pose: this.pose,
      stage: this.stage,
      since: this.since,
      ...extra,
    }
    const joining = op === 'join' || op === 'create'
    for (let i = 0; ; i++) {
      const controller = new AbortController()
      const timer = setTimeout(() => controller.abort(), joining ? 11000 : 8500)
      try {
        const res = await fetch(endpoint, {
          method: 'POST',
          credentials: 'omit',
          cache: 'no-store',
          referrerPolicy: 'no-referrer',
          signal: controller.signal,
          body: JSON.stringify(data),
          keepalive: op === 'leave',
        })
        const json = await res.json().catch(() => null)
        if (!res.ok || !json || json.error) {
          const error = Error(json?.error || (res.status === 403 ? 'origin' : 'server'))
          error.permanent = res.status >= 400 && res.status < 500 && ![408, 429].includes(res.status)
          error.status = res.status
          throw error
        }
        if (joining && !json.me) throw Error('server')
        return json
      } catch (e) {
        const reason = controller.signal.aborted ? 'timeout' : e.message || 'network'
        if (e.permanent) {
          diagnose(op, e.status, reason)
          throw e
        }
        if (!joining || i >= 2 || !this.active || data.token !== this.token) {
          const code = controller.signal.aborted
            ? 'timeout'
            : e.message === 'server'
              ? 'server'
              : 'network'
          diagnose(op, e.status, code === 'network' ? reason : code)
          throw Error(code)
        }
        diagnose(op, e.status, reason)
        this.onRetry?.(i + 2)
        await new Promise((resolve) => setTimeout(resolve, 420 * (i + 1)))
      } finally {
        clearTimeout(timer)
      }
    }
  }
  async poll(op = 'sync') {
    const token = this.token
    if (!this.active || this.busy === token) return
    this.busy = token
    clearTimeout(this.timer)
    const start = performance.now()
    const item = this.pending[0]
    try {
      let response
      try {
        response = await this.request(op, item)
      } catch (e) {
        if (op === 'sync' && e.message === 'gone' && this.active && token === this.token)
          response = await this.request('join', item)
        else throw e
      }
      if (!this.active || this.token !== token) return
      if (item && response.ack) this.pending.shift()
      const oldStage = this.stage
      this.roof = response.roof
      this.stage = response.stage
      this.me = response.me
      this.group = new Map(response.group)
      if (op !== 'sync') this.joiningPeers = response.group.map((pair) => pair[1])
      this.time = performance.now()
      this.state = 'ready'
      this.fails = 0
      const fresh = []
      for (const ev of response.events) {
        if (ev.seq <= this.since) continue
        this.since = ev.seq
        if (this.muted.has(ev.pid)) continue
        try {
          const text = await open(this.key, ev.msg)
          if (!legacyQuick.includes(text)) continue
          if (token !== this.token || !this.active) return
          if (text && op === 'sync') {
            const age = Math.max(0, (response.now || 0) - (ev.stamp || 0))
            if (age < 8000) this.speech.set(ev.pid, { text, until: performance.now() + 8000 - age })
          }
          if (text) fresh.push({ id: ev.pid, who: ev.who, text, seq: ev.seq })
        } catch {}
      }
      this.events = this.events.concat(fresh).slice(-45)
      this.notify({ fresh, advance: this.stage > oldStage && op === 'sync' })
    } catch (e) {
      if (token !== this.token || !this.active) return
      if (op !== 'sync') {
        this.active = false
        this.code = ''
        throw e
      }
      if (['gone', 'full'].includes(e.message)) {
        this.leave()
        this.notify({ error: e.message })
        return
      }
      this.fails++
      this.state = 'retry'
      this.notify({})
    } finally {
      if (this.busy === token) this.busy = null
      if (this.active && this.token === token) {
        const ms = this.fails
          ? Math.min(7000, 800 * this.fails)
          : this.pending.length
            ? 300
            : this.onRoof
              ? 900
              : this.group.size
                ? 260
                : 1100
        this.timer = setTimeout(() => this.poll(), Math.max(100, ms - (performance.now() - start)))
      }
    }
  }
  async send(text) {
    if (!legacyQuick.includes(text)) return false
    text = chatText(text)
    if (!text || !this.active || this.pending.length >= 4) return false
    const token = this.token
    const msg = await seal(this.key, text)
    if (!this.active || this.token !== token) return false
    this.pending.push({ msg, uid: unique() })
    this.notify({})
    this.poll()
    return true
  }
  leave() {
    if (!this.active) return
    clearTimeout(this.timer)
    this.active = false
    this.request('leave').catch(() => {})
    this.code = ''
    this.token = ''
    this.key = null
    this.pending = []
    this.roof = null
    this.speech.clear()
    this.group.clear()
    this.joiningPeers = null
    this.events = []
    this.notify({ left: true })
  }
}
export const crew = new Crew()
