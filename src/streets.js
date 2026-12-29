import { lane, links, isSquare, deck, slope } from './networkRoads'
import { carList } from './vehicles.js'
import { insideVehicle } from './physics'
import * as T from 'three'
import { setCarRange, automobile, character, Batch } from './models'
import { paints, roads, people, dist, poiColor, state as S, clamp, mixAngle } from './shared'

export function marker(symbol, col) {
  const c = document.createElement('canvas')
  c.width = c.height = 128
  const ctx = c.getContext('2d')
  ctx.fillStyle = col
  ctx.beginPath()
  if (ctx.roundRect) ctx.roundRect(16, 8, 96, 92, 27)
  else ctx.rect(16, 8, 96, 92)
  ctx.fill()
  ctx.beginPath()
  ctx.moveTo(40, 93)
  ctx.lineTo(64, 123)
  ctx.lineTo(88, 93)
  ctx.fill()
  ctx.strokeStyle = '#182331'
  ctx.lineWidth = 7
  ctx.stroke()
  ctx.fillStyle = col
  ctx.fillRect(38, 77, 52, 22)
  ctx.fillStyle = '#132133'
  ctx.font = 'bold 76px Arial'
  ctx.textAlign = 'center'
  ctx.fillText(symbol, 64, 81)
  const map = new T.CanvasTexture(c)
  map.colorSpace = T.SRGBColorSpace
  const sprite = new T.Sprite(new T.SpriteMaterial({ map, transparent: true, depthWrite: false }))
  sprite.scale.setScalar(1.12)
  return sprite
}
// Swept footprint check: a fast car cannot pass through a pedestrian between two frames.
export const HIT_SPEED = 2.2
export function carStrikes(from, to, yaw, id, x, z, r = 0.42) {
  const dx = to.x - from.x,
    dz = to.z - from.z,
    n = Math.max(1, Math.ceil(Math.hypot(dx, dz) / 0.33))
  for (let i = 0; i <= n; i++) {
    const t = i / n
    if (insideVehicle(x, z, { x: from.x + dx * t, z: from.z + dz * t, yaw }, id, r)) return true
  }
  return false
}
export function knockPedestrian(a, yaw, speed) {
  const dir = Math.sign(speed) || 1
  a.dead = true
  a.hp = 0
  a.fall = 0
  a.knockX = Math.sin(yaw) * dir
  a.knockZ = -Math.cos(yaw) * dir
  return true
}
// Pick a side only when the vehicle's projected path crosses the pavement near this walker.
export function evade(w, car, speed) {
  const v = Math.abs(speed)
  if (v < 1.6) return 0
  const dx = w.x - car.x,
    dz = w.z - car.z,
    c = Math.cos(car.yaw),
    s = Math.sin(car.yaw)
  const ahead = (dx * s - dz * c) * Math.sign(speed),
    side = dx * c + dz * s
  if (ahead < -0.85 || ahead > Math.min(17, 3.2 + v * 0.78) || Math.abs(side) > 2.38) return 0
  return Math.sign(side || w.dir || 1)
}
// Yield before entering the path of a siren, including cross traffic at intersections.
export function yieldToUnit(a, c) {
  if (c.parked || c.speed < 3) return false
  const x = a.x - c.x,
    z = a.z - c.z
  if (x * x + z * z > 28 * 28) return false
  const dx = Math.sin(c.yaw),
    dz = -Math.cos(c.yaw)
  const forward = x * dx + z * dz
  if (forward < 1 || forward > c.speed * 1.7 + 6) return false
  const across = x * dz - z * dx
  const closing = Math.sin(a.yaw) * dz + Math.cos(a.yaw) * dx
  if (Math.abs(closing) < 0.49) return Math.abs(across) < 4.4 ? 'side' : false
  if (Math.abs(across) < 4 || across * closing >= 0) return false
  return Math.abs(across) < a.speed * 1.45 + 5 ? 'wait' : false
}
// One second of clearance after yellow. Neighbouring junctions start at different times.
export function lightTime(t, vertical, x, z) {
  const phase = t + (x + z) * 0.0875 + (vertical ? 0 : 10)
  return phase - 20 * Math.floor(phase / 20)
}
export function trafficLight(t, vertical, x = 0, z = 0) {
  const phase = lightTime(t, vertical, x, z)
  return phase < 7 ? 'green' : phase < 9 ? 'amber' : 'red'
}
export function signalLimit(a, t) {
  if (a.path || a.loop) return Infinity
  for (const r of roads) {
    const d = (r - a.a) * a.dir
    if (d < 10.75 || d > 28) continue
    const x = a.vertical ? a.road : r,
      z = a.vertical ? r : a.road
    if (isSquare(x, z)) continue
    const light = trafficLight(t, a.vertical, x, z)
    const gap = d - 13.35
    // A car already too close on yellow may finish crossing.
    if (light === 'green' || (light === 'amber' && a.speed > 2 && gap < (a.speed * a.speed) / 18))
      continue
    return Math.sqrt(Math.max(0, 14 * gap))
  }
  return Infinity
}
export function streets(scene, solid) {
  const traffic = [],
    walkers = [],
    merchants = [],
    lights = []
  for (let i = 0; i < people.length; i++) {
    const p = people[i],
      m = character([1, 4, 2, 3, 0, 5, 1, 2, 4][i], 0, true)
    const flag = marker([0, 4].includes(i) ? '!' : '+', poiColor(i))
    scene.add(m, flag)
    merchants.push({ p, m, flag, x: p.x, z: p.z, role: 'vendor', hp: 58, max: 58 })
    m.position.set(p.x, 0.03, p.z)
    m.rotation.y = (p.door.sign * Math.PI) / 2
  }
  for (let i = 0; i < 48 + links.length; i++) {
    const vertical = i % 2 === 0,
      dir = (i >> 1) % 2 ? -1 : 1,
      road = roads[(i >> 2) % roads.length],
      id = carList[i % carList.length],
      paint = id === 4 ? 1 : [0, 5, 0, 4, 1, 2, 3, 0, 3][i % 9],
      m = automobile(id, paints[paint])
    scene.add(m)
    let a = ((i * 67) % 150) - 147 + (i >= 20 ? 168 : 0)
    traffic.push({
      m,
      id,
      paint,
      traffic: true,
      speed: 5,
      path: links[i - 48]?.points,
      progress: 14,
      vertical,
      dir,
      road,
      a,
      rate: 7.6 + 1.3 * (i % 4),
      x: 320,
      z: 320,
    })
  }
  for (let i = 0; i < 42; i++) {
    const m = character(i % 6, i % 5, true),
      size = [1, 0.94, 1.05, 0.89, 1.02, 0.8, 0.97][i % 7],
      r = roads[i % roads.length],
      s = i % 3 === 0 ? -1 : 1
    // Different heights, including a few children, break up the repeated silhouettes.
    m.scale.setScalar(size)
    scene.add(m)
    const origin = Math.floor(i / 7) * 80 - 200
    walkers.push({
      m,
      role: 'walker',
      hp: 52,
      max: 52,
      origin,
      x: r + s * 11.37,
      z: origin + ((i * 11) % 44) - 22,
      dir: i % 2 ? 1 : -1,
      size,
    })
  }
  // Two evening footpaths past the workshop. Story contacts never become victims.
  for (const z of [-32, -55]) {
    const m = character(z === -32 ? 3 : 1, 0, true)
    scene.add(m)
    walkers.push({
      m,
      role: 'walker',
      max: 52,
      hp: 52,
      origin: -40,
      x: -10.24,
      z,
      dir: z === -32 ? -1 : 1,
    })
  }
  const civilians = merchants.concat(walkers)
  let fear = null,
    alarm = 0
  function frighten(p, duration = 5) {
    fear = { x: p.x, z: p.z }
    alarm = duration
  }
  function removeCar(a) {
    const i = traffic.indexOf(a)
    if (i === -1) return
    traffic.splice(i, 1)
    a.m.removeFromParent()
  }
  const clear = (x, z) =>
    !solid.some((b) => x > b.l - 0.32 && x < b.r + 0.32 && z > b.t - 0.32 && z < b.b + 0.32)
  for (const w of walkers) {
    w.base = w.x
    w.phase = 0
    if (!clear(w.x, w.z))
      for (let i = -20; i <= 20; i++)
        if (clear(w.x, w.origin + i)) {
          w.z = w.origin + i
          break
        }
  }
  function fallen(a, dt, combat) {
    if (!a.dead) return false
    a.fall += dt
    if (!combat && a.fall > (a.maskVictim ? 45 : 5) && (!a.maskVictim || !a.m.visible)) {
      if (a.maskVictim) {
        a.z = a.origin + 22
        a.maskVictim = false
      }
      a.dead = false
      a.hp = a.max
      a.knockX = a.knockZ = 0
      a.m.rotation.x = 0
      return false
    }
    if (a.knockX || a.knockZ) {
      const slide = Math.max(0, 1 - a.fall / 0.44) * 5.6 * dt
      const nx = a.x + a.knockX * slide,
        nz = a.z + a.knockZ * slide
      if (clear(nx, nz)) {
        a.x = nx
        a.z = nz
      }
    }
    const progress = Math.min(1, a.fall * 2.15)
    a.m.visible = a.fall < 4.2
    a.m.position.set(a.x, 0.03 + progress * 0.21 - Math.max(0, a.fall - 3.5), a.z)
    a.m.rotation.order = 'YXZ'
    a.m.rotation.x = Math.PI * 0.5 * progress
    if (a.flag) a.flag.visible = false
    return true
  }
  const debris = new Batch()
  for (let p of roads)
    for (let origin of [-200, -120, -40, 40, 120, 200]) {
      for (let j of [-1, 1]) {
        const x = p + 7.86 * j
        for (let i = 0; i < 3; i++) debris.box(0x47424b, x, 6.91 - i * 0.21, origin, 0.028, 0.033, 79.7)
        debris.box(0x56493f, x, 3.54, origin - 25, 0.152, 7.44, 0.152)
        debris.box(0x534743, x, 6.82, origin - 25, 1.21, 0.163, 0.137)
      }
    }
  debris.finish(scene, undefined, false)
  // At each pole one signal faces the vertical road, the other the horizontal road.
  for (const x of roads)
    for (const z of roads)
      if (!isSquare(x, z))
        for (const s of [-1, 1])
          for (const vertical of [true, false]) {
            lights.push({
              x,
              z,
              vertical,
              tx: x + s * (vertical ? 7.9 : 7.585),
              tz: z + s * (vertical ? 8.465 : 8.15),
            })
          }
  const bulbs = new T.InstancedMesh(
    new T.SphereGeometry(0.171, 10, 7),
    new T.MeshBasicMaterial(),
    lights.length,
  )
  bulbs.frustumCulled = false
  const transform = new T.Matrix4(),
    tint = new T.Color()
  bulbs.setColorAt(0, tint)
  scene.add(bulbs)
  function showSignals(t, p, range) {
    let n = 0
    for (const m of lights) {
      if (Math.abs(m.tx - p.x) + Math.abs(m.tz - p.z) > range + 17) continue
      const light = trafficLight(t, m.vertical, m.x, m.z)
      const y = light === 'red' ? 4.623 : light === 'amber' ? 4.21 : 3.797
      transform.makeScale(m.vertical ? 1 : 0.56, 1, m.vertical ? 0.56 : 1).setPosition(m.tx, y, m.tz)
      bulbs.setMatrixAt(n, transform)
      bulbs.setColorAt(
        n++,
        tint.setHex(light === 'red' ? 0xff2411 : light === 'amber' ? 0xffbc00 : 0x22ff7d),
      )
    }
    bulbs.count = n
    bulbs.instanceMatrix.needsUpdate = bulbs.instanceColor.needsUpdate = true
  }
  let drove = null
  function update(
    dt,
    t,
    p,
    parkedPlayerCar,
    returnPoint,
    combat,
    driving = false,
    patrol = [],
    speed = 0,
    closed = false,
    vehicle = S.vehicle,
    onHit = null,
  ) {
    alarm = Math.max(0, alarm - dt)
    const range = [58, 87, 115][S.quality]
    showSignals(t, p, range)
    const pace = Math.abs(speed)
    const hits = driving && pace >= HIT_SPEED
    const from = drove && hits && dist(drove, p) < 18 ? drove : p
    const to = { x: p.x, z: p.z }
    const strike = (a) => {
      knockPedestrian(a, p.yaw, speed)
      hit(a, dt)
    }
    function hit(a, dt) {
      onHit?.(a, vehicle, pace)
      fallen(a, dt, combat)
    }
    for (const vendor of merchants) {
      if (fallen(vendor, dt, combat)) continue
      const { m, flag, p: npc } = vendor
      const d = dist(npc, p)
      if (hits && d < 16 && carStrikes(from, to, p.yaw, vehicle, npc.x, npc.z)) {
        strike(vendor)
        continue
      }
      vendor.flinch = Math.max(0, (vendor.flinch || 0) - dt * 4.6)
      m.rotation.x = vendor.flinch * 0.21
      m.position.y = 0.03
      m.visible = flag.visible = d < [36, 50, 68][S.quality]
      if (m.visible) {
        flag.scale.setScalar(clamp(d * 0.095, 0.69, 2.1))
        flag.position.set(npc.x, 2.5 + 0.05 * Math.sin(t * 2) + Math.min(1, d * 0.05), npc.z)
        if (d < 6) m.rotation.y = mixAngle(m.rotation.y, Math.atan2(npc.x - p.x, npc.z - p.z), dt * 4)
        const nervous = alarm && dist(fear, npc) < 19
        if (nervous)
          m.rotation.y = mixAngle(m.rotation.y, Math.atan2(npc.x - fear.x, npc.z - fear.z), dt * 6)
        m.userData.animate(t * 1.1, 0.033, false, 0, false, 0, -1, 0, 0, 0, t, 0, nervous ? 0.93 : 0)
      }
    }
    for (const w of walkers) {
      if (fallen(w, dt, combat)) continue
      const d = dist(w, p)
      if (hits && d < 16 && carStrikes(from, to, p.yaw, vehicle, w.x, w.z)) {
        strike(w)
        continue
      }
      const panic = alarm && dist(w, fear) < 22
      if (panic) w.dir = w.z > fear.z ? 1 : -1
      else if (Math.abs(w.z - w.origin) > 24) w.dir = Math.sign(w.origin - w.z)
      const dodge = driving && d < 18 && evade(w, p, speed)
      if (dodge) {
        w.stepAside = 0.53
        w.sideX = dodge * Math.cos(p.yaw)
        w.sideZ = dodge * Math.sin(p.yaw)
      } else w.stepAside = Math.max(0, (w.stepAside || 0) - dt)
      if (w.stepAside && Math.abs(w.sideZ) > 0.38) w.dir = Math.sign(w.sideZ)
      const wait = !panic && !driving && d < 2.1
      w.flinch = Math.max(0, (w.flinch || 0) - dt * 4.6)
      const pace = w.flinch || wait ? 0 : panic || w.stepAside ? 4.6 : 1.28
      const nx = w.stepAside ? w.x + w.sideX * dt * 4.3 : w.x + clamp(w.base - w.x, -dt, dt)
      const nz = w.z + (w.stepAside ? w.sideZ : w.dir) * dt * pace
      // Only test solid boxes in a small precomputed lane corridor.
      if (!w.blocks)
        w.blocks = solid.filter(
          (b) => w.x > b.l - 3.1 && w.x < b.r + 3.1 && w.origin > b.t - 32 && w.origin < b.b + 32,
        )
      const free = (x, z) =>
        !w.blocks.some((b) => x > b.l - 0.31 && x < b.r + 0.31 && z > b.t - 0.31 && z < b.b + 0.31)
      if (Math.abs(nx - w.base) < 2.47 && free(nx, w.z)) w.x = nx
      if (Math.abs(nz - w.origin) < 28 && free(w.x, nz)) w.z = nz
      else w.dir = -w.dir
      w.m.visible = d < range * 0.65
      if (!w.m.visible) continue
      w.phase += (dt * pace * 3.33) / (w.size || 1)
      w.m.position.set(w.x, 0.032, w.z)
      w.m.rotation.y = mixAngle(
        w.m.rotation.y,
        wait
          ? Math.atan2(w.x - p.x, w.z - p.z)
          : w.stepAside
            ? Math.atan2(-w.sideX, -w.sideZ)
            : w.dir > 0
              ? Math.PI
              : 0,
        1 - Math.exp(-dt * 9),
      )
      w.m.rotation.x = w.flinch * 0.211
      w.m.userData.animate(w.phase, pace > 3 ? 1 : pace ? 0.53 : 0)
    }
    drove = driving ? { x: p.x, z: p.z, yaw: p.yaw } : null
    if (closed) return
    for (const a of traffic) {
      let blocked = false
      const at = (s) => {
        if (!a.path) return lane(a.vertical, a.road, s, a.dir)
        const i = Math.max(0, Math.min(a.path.length - 2, Math.floor(s))),
          A = a.path[i],
          B = a.path[i + 1],
          f = s - i
        const dx = B.x - A.x,
          dz = B.z - A.z,
          q = (a.dir * 2.35) / Math.hypot(dx, dz)
        return { x: A.x + f * dx - q * dz, z: A.z + f * dz + q * dx }
      }
      const u = a.path ? a.progress : a.a
      // Follow a semicircle into the opposite lane at a boulevard's end.
      const turnPoint = (t) => {
        const { x, z, dx, dz } = a.loop
        return {
          x: x + 2.35 * (dx * Math.sin(t) - dz * Math.cos(t)),
          z: z + 2.35 * (dz * Math.sin(t) + dx * Math.cos(t)),
        }
      }
      const here = a.loop ? turnPoint(a.loop.t) : at(u),
        next = a.loop ? turnPoint(a.loop.t + 0.043) : at(u + (a.path ? 0.25 : 0.84) * a.dir)
      a.x = here.x
      a.z = here.z
      a.yaw = Math.atan2(next.x - a.x, a.z - next.z)
      const dx = Math.sin(a.yaw),
        dz = -Math.cos(a.yaw)
      let pull = false,
        wait = false
      for (const unit of patrol) {
        const decision = yieldToUnit(a, unit)
        pull ||= decision === 'side'
        wait ||= decision === 'wait'
      }
      if (pull) a.yieldTime = 1.09
      else a.yieldTime = Math.max(0, (a.yieldTime || 0) - dt)
      const shoulder = a.yieldTime && !a.loop ? 1.19 : 0
      a.shift = (a.shift || 0) + clamp(shoulder - (a.shift || 0), -dt * 1.1, dt * 1.9)
      a.x -= dz * a.shift
      a.z += dx * a.shift
      const approaching = (other, gap, lateral) => {
        if (!other) return false
        const x = other.x - a.x,
          z = other.z - a.z,
          along = x * dx + z * dz
        return along > 0 && along < gap && Math.abs(z * dx - x * dz) < lateral
      }
      for (const b of traffic) {
        if (a === b || !approaching(b, 7.2, 1.96)) continue
        if (Math.cos(a.yaw - b.yaw) > 0.42 || (!a.vertical && b.vertical) || (a.path && !b.path)) {
          blocked = true
          break
        }
      }
      const near =
        approaching(p, 6.45, 2.1) ||
        approaching(parkedPlayerCar, 6.2, 2.95) ||
        approaching(returnPoint, 6, 2.1) ||
        patrol.some((c) => approaching(c, 8, 2.51))
      a.stall = Math.max(0, (a.stall || 0) - dt)
      const stop = a.stall > 0 || wait || near || blocked
      const goal = stop
        ? 0
        : Math.min(
            signalLimit(a, t),
            a.yieldTime ? 2.45 : a.rate * (alarm && dist(a, fear) < 28 ? 1.22 : 1),
          )
      a.speed += clamp(goal - a.speed, -dt * 27, dt * 5)
      if (near || blocked) a.speed = 0
      if (a.loop) {
        a.speed = Math.min(a.speed, 4.5)
        a.loop.t += (dt * Math.min(4.5, a.speed)) / 2.35
        if (a.loop.t >= Math.PI) {
          a.loop = null
          a.dir *= -1
        }
      } else if (a.path) {
        a.progress += (dt * a.speed * a.dir * 0.25) / Math.max(0.05, dist(here, next))
        if (a.progress <= 1.7 || a.progress >= a.path.length - 2.7) {
          a.progress = clamp(a.progress, 1.7, a.path.length - 2.7)
          const pivot = at(a.progress)
          a.loop = { x: pivot.x + dz * 2.35, z: pivot.z - dx * 2.35, dx, dz, t: 0 }
        }
      } else {
        a.a += a.speed * a.dir * dt
        if (Math.abs(a.a) > 254) a.a = -a.dir * 253.98
      }
      const distance = dist(a, p)
      a.m.visible = distance < range
      if (!a.m.visible) continue
      setCarRange(a.m, distance, S.quality)
      a.m.position.set(a.x, 0.029 + deck(a.x, a.z), a.z)
      a.m.rotation.set(
        slope(a.x, a.z, a.yaw),
        -a.yaw - clamp(shoulder - a.shift, -1, 1) * 0.118,
        0,
        'YXZ',
      )
    }
  }
  function avoidCamera(eye) {
    for (const w of walkers) if (w.m.visible && dist(w, eye) < 0.95) w.m.visible = false
    for (const { m, p, flag } of merchants) if (dist(p, eye) < 0.95) m.visible = flag.visible = false
  }
  return { update, traffic, avoidCamera, civilians, merchants, frighten, removeCar }
}
