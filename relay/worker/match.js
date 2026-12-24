// Shared authoritative arena for both online matches and solo play.
export const guns = [
  { capacity: 9, delay: 345, reload: 1090, damage: 31, head: 46 },
  { capacity: 18, delay: 172, reload: 1510, damage: 17, head: 24 },
  { capacity: 4, delay: 835, reload: 1710, damage: 47, head: 55 },
]
export const duration = 70000
export const limit = 14.1
const clamp = (x, a, b) => Math.max(a, Math.min(x, b))
export const yawOf = (slot) => [0, Math.PI, Math.PI / 2, -Math.PI / 2][slot]
export function point(slot, side, z = 10.4) {
  const a = yawOf(slot),
    c = Math.cos(a),
    s = Math.sin(a)
  return { x: c * side - s * z, z: s * side + c * z }
}
// 4 rotationally equivalent routes. The central crossing and outer ring connect every spawn.
export const obstacles = []
for (let slot = 0; slot < 4; slot++) {
  for (const [x, z, w, d, h, kind] of [
    [4.6, 3.8, 4.8, 1.96, 2.52, 'cargo'],
    [-3.4, 8.35, 2.72, 1.5, 1.65, 'crate'],
    [8.55, 9.82, 5.25, 2.15, 2.7, 'cargo'],
    [8.75, 6.6, 1.55, 1.55, 1.46, 'crate'],
    [2.4, 12.75, 1.9, 1.5, 1.22, 'crate'],
  ]) {
    const q = point(slot, x, z)
    obstacles.push({ ...q, w: slot < 2 ? w : d, d: slot < 2 ? d : w, h, kind, slot })
  }
}
export function fits(x, z, r = 0.37) {
  return (
    Math.max(Math.abs(x), Math.abs(z)) <= limit &&
    !obstacles.some((b) => Math.abs(x - b.x) < b.w / 2 + r && Math.abs(z - b.z) < b.d / 2 + r)
  )
}
export function moveActor(p, vx, vz, ms) {
  const n = Math.max(1, Math.ceil(ms / 45)),
    speed = ((4.65 / 1000) * ms) / n / Math.max(1, Math.hypot(vx, vz))
  for (let i = 0; i < n; i++) {
    const x = p.x + vx * speed,
      z = p.z + vz * speed
    if (fits(x, p.z)) p.x = x
    if (fits(p.x, z)) p.z = z
  }
}
// Slab intersections along a finite ray, using the same boxes as the renderer.
export function clip(o, dx, dy, dz, max = 42, pad = 0) {
  for (const b of obstacles) {
    let near = 0,
      far = max
    for (const [pos, v, low, high] of [
      [o.x, dx, b.x - b.w * 0.5 - pad, b.x + b.w * 0.5 + pad],
      [o.z, dz, b.z - b.d * 0.5 - pad, b.z + b.d * 0.5 + pad],
      [o.y, dy, 0, b.h + pad],
    ]) {
      if (Math.abs(v) < 0.00001) {
        if (pos < low || pos > high) far = -1
      } else {
        const a = (low - pos) / v,
          c = (high - pos) / v
        near = Math.max(near, Math.min(a, c))
        far = Math.min(far, Math.max(a, c))
      }
      if (near > far) break
    }
    if (near <= far) max = near
  }
  return max
}
export function clear(a, b) {
  return clip({ x: a.x, y: 1.43, z: a.z }, b.x - a.x, 0, b.z - a.z, 1) >= 1
}
export function cameraAt(p, yaw = p.yaw) {
  const c = Math.cos(yaw),
    s = Math.sin(yaw)
  const dx = -s * 3.48 + c * 0.54,
    dz = c * 3.48 + s * 0.54,
    dy = 1.09
  const o = { x: p.x, z: p.z, y: 1.59 }
  const t = Math.max(0.025, clip(o, dx, dy, dz, 1, 0.13) - 0.035)
  return { x: o.x + dx * t, y: o.y + dy * t, z: o.z + dz * t, zoom: t }
}
export function control(p, move) {
  if (!Array.isArray(move) || move.length !== 3 || !move.every(Number.isFinite)) return
  p.vx = clamp(move[0], -1, 1)
  p.vz = clamp(move[1], -1, 1)
  p.yaw = move[2] % (Math.PI * 2)
}
export function match(id) {
  return {
    version: 15,
    id,
    phase: 'lobby',
    start: 0,
    finish: 0,
    players: [],
    shots: [],
    serial: 0,
    winner: '',
  }
}
export function join(s, id, avatar, outfit, now) {
  if (s.players.some((p) => p.id === id)) return
  if (s.phase !== 'lobby') throw Error('playing')
  if (s.players.length >= 4) throw Error('capacity')
  const slot = [0, 1, 2, 3].find((i) => !s.players.some((p) => p.slot === i))
  s.players.push({
    id,
    avatar,
    outfit,
    slot,
    seen: now,
    at: now,
    ...point(slot, 0),
    yaw: yawOf(slot),
    vx: 0,
    vz: 0,
    gun: 0,
    hp: 100,
    ammo: guns.map((g) => g.capacity),
    damage: 0,
    kills: 0,
    fireAt: 0,
    blocked: 0,
    guardReady: 0,
    refill: 0,
    seq: 0,
    hurt: 0,
  })
}
export function begin(s, now) {
  if (s.phase !== 'lobby' || s.players.length < 2) throw Error('wait')
  s.phase = 'play'
  s.start = now + 3500
  s.finish = s.start + duration
}
export function advance(s, now, live) {
  if (s.phase === 'end') return
  for (const p of s.players) {
    if (live && (!live.has(p.id) || now - p.seen > 15000)) {
      p.hp = 0
      p.out = true
    }
    if (!p.hp || s.phase !== 'play' || now < s.start) continue
    const dt = clamp(Math.min(now, p.seen + 550, s.finish) - Math.max(p.at, s.start), 0, 550)
    moveActor(p, p.vx, p.vz, dt)
    p.at = now
    if (p.refill && now >= p.refill) {
      p.ammo[p.gun] = guns[p.gun].capacity
      p.refill = 0
    }
  }
  if (s.phase === 'lobby') s.players = s.players.filter((p) => !p.out)
  else {
    const alive = s.players
      .filter((p) => p.hp)
      .sort((a, b) => b.hp - a.hp || b.kills - a.kills || b.damage - a.damage)
    if (alive.length <= 1 || now >= s.finish) {
      s.phase = 'end'
      s.ended = now
      const [a, b] = alive
      s.winner = a && (!b || a.hp !== b.hp || a.damage !== b.damage || a.kills !== b.kills) ? a.id : ''
    }
  }
}
export function command(s, p, a, now) {
  if (s.phase !== 'play' || !p.hp || now < s.start || now >= s.finish) return
  control(p, a.move)
  if (!Number.isSafeInteger(a.seq) || a.seq <= p.seq) return
  p.seq = a.seq
  if (a.action === 'guard' && p.guardReady <= now) {
    p.blocked = now + 1280
    p.guardReady = now + 5400
    return
  }
  if (a.action === 'swap' && [0, 1, 2].includes(a.gun) && a.gun !== p.gun) {
    p.refill = 0
    p.gun = a.gun
    p.fireAt = Math.max(p.fireAt, now + 230)
  }
  const gun = guns[p.gun]
  if (!p.refill && p.ammo[p.gun] < gun.capacity && (a.action === 'reload' || !p.ammo[p.gun]))
    p.refill = now + gun.reload
  if (a.action !== 'fire' || p.blocked > now || p.fireAt > now || p.refill) return
  const ray = a.ray
  if (
    !Array.isArray(ray) ||
    ray.length !== 3 ||
    !ray.every(Number.isFinite) ||
    Math.abs(Math.hypot(...ray) - 1) > 0.01
  )
    return
  const [dx, dy, dz] = ray,
    o = cameraAt(p)
  p.fireAt = now + gun.delay
  if (!--p.ammo[p.gun]) p.refill = now + gun.reload
  let distance = clip(o, dx, dy, dz),
    target = null,
    head = false,
    scale = 1
  const shot = { n: ++s.serial, from: p.id, at: now, gun: p.gun, damage: 0 }
  for (const q of s.players) {
    if (q === p || !q.hp) continue
    const pos = q
    const d = ((pos.x - o.x) * dx + (pos.z - o.z) * dz) / (dx * dx + dz * dz || 1)
    if (d <= 0 || d >= distance) continue
    const offset = Math.hypot(o.x + dx * d - pos.x, o.z + dz * d - pos.z),
      h = o.y + dy * d
    const wide = p.gun === 2
    if (h < -0.08 || h > 2.02 || offset > (wide ? 0.91 : 0.49)) continue
    head = h > 1.48 && offset < 0.32
    scale =
      (wide ? clamp(1.15 - offset * 0.86, 0.35, 1) : h < 0.57 ? 0.78 : 1) * (wide && d > 12 ? 0.84 : 1)
    distance = d
    target = q
  }
  // The reticle can see over a box that is still in front of the weapon.
  const muzzle = { x: p.x, y: 1.36, z: p.z },
    mx = o.x + dx * distance - p.x,
    my = o.y + dy * distance - 1.36,
    mz = o.z + dz * distance - p.z
  const stop = clip(muzzle, mx, my, mz, 1)
  if (target && stop >= 0.999) {
    shot.to = target.id
    shot.head = head
    shot.guard = target.blocked > now
    if (!shot.guard) {
      shot.damage = Math.min(target.hp, Math.round((head ? gun.head : gun.damage) * scale))
      target.hp -= shot.damage
      target.hurt = now
      p.damage += shot.damage
      if (!target.hp) {
        shot.down = true
        p.kills++
      }
    }
  }
  shot.end = [p.x + mx * stop, Math.max(0, 1.36 + my * stop), p.z + mz * stop]
  s.shots.push(shot)
  if (s.shots.length > 14) s.shots.shift()
  advance(s, now)
}
