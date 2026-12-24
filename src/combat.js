import { streetWatch } from './skirmish'
import { maskedWalker } from './mask'
import { factions } from './factions'
import { withinView, searchPoint } from './patrol'
import { syndicate } from './shahin'
import { deck } from './networkRoads'
import { routePoints } from './navigation'
import { boxStep, blows, ring, insideRing } from './fighting'
import * as T from 'three'
import { $, state as S, dist, isBike, mixAngle, num } from './shared'
import { Batch, unlit, character, disposeModel } from './models'
import { tone, gunSound, punchSound } from './audio'
import { arms } from './arms'
import { shotRay, trace } from './aim'

const { sin, cos, atan2, PI } = Math
const heading = (a, b) => atan2(b.x - a.x, a.z - b.z)
// Both sides use the same test for a clear path through the low-poly scenery.
export function clearPath(nearby, a, b) {
  const n = Math.ceil(dist(a, b) / 0.32),
    floor = deck(a.x, a.z),
    rise = deck(b.x, b.z) - floor
  for (let i = 1; i < n; i++) {
    const x = a.x + ((b.x - a.x) * i) / n,
      z = a.z + ((b.z - a.z) * i) / n
    if (stopsLight(nearby, x, z, 1.22 + floor + (rise * i) / n)) return false
  }
  return true
}
function stopsLight(nearby, x, z, y) {
  return (
    deck(x, z) > y ||
    nearby(x, z).some(
      (r) => r.h > y && x > r.l - 0.06 && x < r.r + 0.06 && z > r.t - 0.06 && z < r.b + 0.06,
    )
  )
}
export function combat(
  scene,
  world,
  player,
  drones,
  onDrone,
  onInjury,
  civilians = [],
  vehicles = () => [],
  policeSees = (a, p) => clearPath(world.nearby, a, p),
) {
  const { blocked, nearby } = world,
    foes = [],
    pool = [],
    sparks = []
  const marker = $('#focus'),
    labels = $('#rivals'),
    injury = $('#injury')
  const point = new T.Vector3(),
    tip = new T.Vector3()
  // Single short-lived result label per trigger pull, including multi-pellet hits.
  const impactLabel = document.createElement('span')
  impactLabel.id = 'strikeReadout'
  impactLabel.hidden = true
  $('#hud').appendChild(impactLabel)
  let hitTTL = 0,
    precision = 0
  function reportHit(amount, label = '') {
    hitTTL = 0.57
    impactLabel.textContent = (label ? label + '  ' : '') + num(amount)
    impactLabel.hidden = false
    impactLabel.className = label ? 'cleanHit' : ''
  }
  let sting = 0,
    confirm = 0,
    firing = 0,
    down = 0
  const watch = streetWatch(scene, world, player, foes, removeActors)
  const district = factions(world, player, spawn, removeActors, (a, b) => clearPath(nearby, a, b))
  const mask = maskedWalker(player, spawn, removeActors, (a, b) => clearPath(nearby, a, b), civilians)
  const gang = syndicate(world, player, spawn, removeActors, (a, b) => clearPath(nearby, a, b))
  const targets = () =>
    drones.concat(
      foes.filter((a) => !a.seated),
      civilians,
    )
  const streaks = []
  let pattern = 0
  function practice() {
    clear()
    const boxer = spawn('rival', ring.x, ring.z - 1.6, 0)
    boxer.spar = true
    boxer.hp = boxer.max = 140
    boxer.angle = PI
    boxer.mode = 'approach'
    boxer.wait = 0.28
    return boxer
  }
  function spawn(role, x, z, order, light = false) {
    const cop = role === 'police'
    const boss = role === 'boss'
    const m = character(
      cop
        ? 2
        : boss
          ? 0
          : role === 'hunter'
            ? order
              ? 2
              : 4
            : role === 'panther'
              ? [0, 1, 2][order % 3]
              : role === 'wolf'
                ? [1, 2, 0][order % 3]
                : order % 2
                  ? 1
                  : 2,
      0,
      light,
      role,
    )
    if (boss) m.scale.setScalar(1.075)
    m.position.set(x, deck(x, z) + 0.03, z)
    scene.add(m)
    const label = document.createElement('div')
    if (boss) label.setAttribute('data-boss', '')
    const name = cop ? 'پلیس' : boss ? 'شاهین' : order ? 'یار شاهین' : 'رقیب'
    label.innerHTML = '<span>' + name + '</span><i></i>'
    labels.appendChild(label)
    const hp = boss ? 154 : cop ? 90 : 64
    const foe = {
      m,
      role,
      name,
      x,
      z,
      label,
      hp,
      max: hp,
      dead: false,
      cool: 1.55 + order * 0.39,
      angle: 0,
      flash: 0,
      phase: 0,
      order,
    }
    foes.push(foe)
    return foe
  }
  function deploy(wanted, patrol) {
    for (const c of patrol) {
      if (!wanted && !c.incident) continue
      if (!c.parked || c.recall || c.door < 0.28) continue
      for (let i = 0; i < 2; i++) {
        if (c.door < 0.28 + 0.37 * i) break
        const original = c.crew[i]
        if (original?.dead || (original && !original.seated)) continue
        const side = i ? 1 : -1,
          dx = cos(c.yaw) * side,
          dz = sin(c.yaw) * side
        const spot = [1.92, 1.72, 1.54]
          .map((d) => ({ x: c.x + d * dx, z: c.z + d * dz }))
          .find((q) => !blocked(q.x, q.z, 0.35))
        if (!spot) continue
        const a = original || spawn('police', spot.x, spot.z, i, c.unit > 1)
        Object.assign(a, spot, {
          squad: c,
          exit: { left: 0.68, dx, dz },
          seated: false,
          entry: 0,
          refresh: 0,
          path: null,
          sweepGoal: null,
          cool: 1.55 + i * 0.39,
          state: null,
        })
        a.angle = heading(a, a.report || player)
        c.crew[i] = a
        break
      }
    }
  }
  function returnToCar(a, dt) {
    const c = a.squad
    if (!a.entry) {
      const offset = cos(c.yaw) * (a.x - c.x) + sin(c.yaw) * (a.z - c.z)
      const side = Math.abs(offset) < 0.3 ? (a.order ? 1 : -1) : Math.sign(offset)
      const door = { x: c.x + cos(c.yaw) * side * 1.78, z: c.z + sin(c.yaw) * side * 1.78 }
      const gap = dist(a, door)
      if (gap < 0.65) {
        a.entry = 0.65
      } else {
        a.pathLeft = (a.pathLeft || 0) - dt
        const direct = clearPath(nearby, a, door)
        if (!direct && a.pathLeft <= 0) {
          a.backPath = routePoints(a, c)
          a.pathLeft = 0.75
        }
        while (a.backPath?.length && dist(a, a.backPath[0]) < 1.6) a.backPath.shift()
        const goal = direct ? door : a.backPath?.[0] || door
        for (const offset of [0, 0.48, -0.48, 1, -1, 1.5, -1.5]) {
          const angle = heading(a, goal) + offset,
            step = Math.min(gap, dt * 5.4)
          const x = a.x + sin(angle) * step,
            z = a.z - cos(angle) * step
          if (blocked(x, z, 0.35) || Math.hypot(x - c.x, z - c.z) < 1.36) continue
          a.x = x
          a.z = z
          a.angle = mixAngle(a.angle, angle, 1 - Math.exp(-dt * 13))
          break
        }
        a.m.rotation.set(0, -a.angle, 0, 'YXZ')
        a.m.position.set(a.x, deck(a.x, a.z) + 0.03, a.z)
        a.m.userData.animate((a.phase += dt * 12), 0.96)
        if (a.state !== 'recall') {
          a.state = 'recall'
          a.label.querySelector('span').textContent = 'برگشت به گشت'
          a.label.className = ''
        }
        return
      }
    }
    a.entry = Math.max(0, a.entry - dt)
    const f = 1 - a.entry / 0.65
    a.m.rotation.set(0.37 * f, -heading(a, c), 0, 'YXZ')
    a.m.position.set(
      a.x + (c.x - a.x) * 0.75 * f,
      0.03 + deck(a.x, a.z) + f * 0.27,
      a.z + (c.z - a.z) * 0.75 * f,
    )
    a.m.userData.animate((a.phase += dt * 6), 0.33)
    if (!a.entry) {
      a.seated = true
      a.m.visible = false
      a.label.hidden = true
    }
  }
  function removeActors(test) {
    for (let i = foes.length - 1; i >= 0; i--) {
      const a = foes[i]
      if (test(a)) {
        a.label.remove()
        disposeModel(a.m)
        foes.splice(i, 1)
      }
    }
  }
  function clearPolice() {
    removeActors((a) => a.role === 'police')
  }
  // Light trails and impact stars are recycled, including across wanted cycles.
  function effect(key, color, burst = false) {
    let m = pool.find((m) => m.userData.key === key && !m.visible)
    if (!m) {
      const b = new Batch()
      if (key === 'brass' || key === 'shell') {
        b.part('round', color, 0, 0, 0, 0.027, 0.077, 0.027)
        b.part('round', 0xffd88f, 0, -0.038, 0, 0.032, 0.016, 0.032)
      } else if (key === 'haze') {
        b.ball(0xbbb5b3, 0, 0, 0, 0.068, 0.084, 0.085)
      } else if (burst) {
        for (let i = 0; i < 8; i++) {
          const a = (i * PI) / 4
          b.box(i % 2 ? color : 0xffffff, sin(a) * 0.53, cos(a) * 0.53, 0, 0.056, 0.39, 0.056, 0, 0, -a)
        }
      } else {
        b.box(color, 0, 0, -0.5, 0.015, 0.015, 1)
      }
      m = b.finish(scene, unlit, false)
      if (key === 'haze')
        m.material = new T.MeshBasicMaterial({
          vertexColors: true,
          transparent: true,
          opacity: 0.27,
          depthWrite: false,
        })
      m.userData.key = key
      pool.push(m)
    }
    m.visible = true
    m.scale.setScalar(1)
    return m
  }
  function spark(x, y, z, hostile) {
    const m = effect(hostile ? 'hurt' : 'star', hostile ? 0xff483a : 0xffcc47, true)
    m.position.set(x, y, z)
    sparks.push({ m, time: 0 })
  }
  let pendingDamage = 0
  function trail(from, to, incoming) {
    const len = from.distanceTo(to)
    if (len < 0.08) return
    const m = effect(incoming ? 'hostile' : 'tracer', incoming ? 0xff9563 : 0xffe6a1)
    m.position.copy(from)
    m.lookAt(to)
    m.rotateY(PI)
    m.scale.set(1, 1, len)
    streaks.push({ m, ttl: 0.069 })
  }
  function enemyShot(origin, amount, owner, driving, height) {
    owner.attacked = true
    const gap = dist(player, owner)
    owner.volley = (owner.volley || 0) + 1
    const angle = (owner.volley + owner.order) * 2.39996
    const error = (0.06 + 0.042 * gap) * (0.35 + 0.65 * Math.abs(sin(angle * 3)))
    const target = new T.Vector3(
      player.x + cos(angle) * error,
      1.12 + deck(player.x, player.z) + sin(angle) * error,
      player.z + sin(angle) * error,
    )
    const dir = target.clone().sub(origin)
    const length = dir.length()
    const ray = new T.Ray(origin.clone(), dir.normalize())
    const cars = vehicles().filter((v) => v !== owner.squad)
    const cover = trace(ray, length, nearby, [], cars)
    const end = ray.at(cover.distance, new T.Vector3())
    trail(origin, end, true)
    gunSound(owner.role === 'police' ? 0 : 1, 0.3)
    const protectedCar = driving && !isBike(S.vehicle)
    const hits =
      cover.distance >= length - 0.015 &&
      dist(end, player) < (protectedCar ? 1.18 : 0.53) &&
      end.y > deck(player.x, player.z) + height + 0.12
    if (hits && sting <= 0.18)
      pendingDamage = Math.max(pendingDamage, protectedCar ? Math.ceil(amount * 0.4) : amount)
    else if (cover.distance < length - 0.015) spark(end.x, end.y, end.z, true)
  }
  // Fire only at the first visible surface under the player's own sight.
  function retaliate(camera, height) {
    if (!foes.some((a) => a.attacked && !a.dead && !a.seated && (a.engage || a.role === 'police')))
      return false
    const ray = shotRay(camera, {
      x: player.x,
      z: player.z,
      y: 1.46 + height + deck(player.x, player.z),
    })
    const walls = vehicles()
    const hit = trace(ray, arms[S.weapon].reach, nearby, targets(), walls)
    const a = hit.actor
    if (!a?.attacked || a.spar || a.squad?.recall || !(a.engage || a.role === 'police')) return false
    const base = new T.Vector3(player.x, 1.36 + height + deck(player.x, player.z), player.z)
    const dir = ray.at(hit.distance, new T.Vector3()).sub(base)
    const length = dir.length()
    return trace(new T.Ray(base, dir.normalize()), length, nearby, [], walls).distance >= length - 0.01
  }
  function crossfire(a, target, origin) {
    const end = new T.Vector3(target.x, deck(target.x, target.z) + 1.27, target.z)
    const dir = end.clone().sub(origin),
      length = dir.length()
    const ray = new T.Ray(origin.clone(), dir.normalize())
    const hit = trace(ray, length, nearby, [], vehicles())
    const stop = ray.at(hit.distance, new T.Vector3())
    trail(origin, stop, true)
    if (dist(a, player) < 40) gunSound(a.role === 'police' ? 0 : 1, 0.16)
    if (hit.distance < length - 0.025) {
      spark(stop.x, stop.y, stop.z, false)
      return
    }
    a.volley = (a.volley || 0) + 1
    if ((a.volley + a.order) % 4 !== 0) {
      spark(stop.x, stop.y, stop.z, true)
      strike(target, a.role === 'police' ? 27 : 19, false)
    }
  }
  function strike(foe, power, byPlayer = true) {
    if (!foe || foe.dead) return
    if (byPlayer) confirm = 0.19
    if (drones.includes(foe)) return onDrone(foe)
    if (byPlayer) foe.provoked = true
    foe.flinch = 1
    foe.hp = Math.max(0, foe.hp - power)
    if (foe.label) foe.label.querySelector('i').style.transform = 'scaleX(' + foe.hp / foe.max + ')'
    if (foe.hp) return
    foe.dead = true
    foe.fall = foe.flash = 0
    if (byPlayer) down = 0.48
    if (foe.label) {
      foe.label.classList.add('defeated')
      foe.label.hidden = true
    }
  }
  function attack(melee, avatar, yaw, driving, height, camera, combo = 0, practice = false) {
    const list = targets()
    height += deck(player.x, player.z)
    if (melee) {
      const blow = blows[combo]
      let foe,
        best = Infinity
      for (const a of list) {
        if (a.dead || !a.role || !a.m?.visible || (practice && !a.spar)) continue
        const d = dist(player, a),
          center = cos(heading(player, a) - yaw)
        if (d > blow.reach || center < 0.369 || !clearPath(nearby, player, a)) continue
        const score = d + 0.7 * (1 - center)
        if (score < best) {
          best = score
          foe = a
        }
      }
      if (!foe) {
        punchSound('miss')
        return false
      }
      const angle = heading(player, foe)
      const riposte = foe.mode === 'counter' && foe.wait > 0
      const power = riposte ? Math.ceil(blow.damage * 1.52) : blow.damage
      reportHit(Math.min(power, foe.hp), riposte ? 'ضدحمله' : combo === 2 ? 'هوک' : '')
      strike(foe, power)
      if (riposte) tone(535, 0.13, 0.16, 'sine', 820)
      spark(foe.x - 0.22 * sin(angle), 1.39 + deck(foe.x, foe.z), foe.z + 0.22 * cos(angle), false)
      punchSound(combo === 2 ? 'hook' : 'hit')
      if (foe.label && !foe.dead) {
        const x = foe.x + sin(angle) * blow.push * (riposte ? 1.32 : 1),
          z = foe.z - cos(angle) * blow.push * (riposte ? 1.32 : 1)
        if (!blocked(x, z, 0.35) && (!foe.spar || insideRing(x, z))) {
          foe.x = x
          foe.z = z
        }
        foe.mode = 'stagger'
        foe.wait = combo === 2 ? 0.37 : 0.163
        foe.cool = Math.max(foe.cool, 0.451)
      }
      return true
    }
    firing = 1
    const gear = arms[S.weapon],
      walls = vehicles()
    avatar.userData.tip.getWorldPosition(tip)
    gunSound(S.weapon)
    const shell = effect(S.weapon === 2 ? 'shell' : 'brass', S.weapon === 2 ? 0xb83724 : 0xd19a45)
    const brass = new T.Vector3(cos(yaw) * 1.95, 1.56, sin(yaw) * 1.95)
    shell.position.copy(tip).addScaledVector(camera.getWorldDirection(point), -0.72 * gear.length)
    streaks.push({ m: shell, ttl: 0.88, v: brass })
    const haze = effect('haze', 0xcebeb2)
    haze.position.copy(tip)
    streaks.push({ m: haze, ttl: 0.24, smoke: true })
    pattern = (pattern + 2.4) % (2 * PI)
    const flare = effect('muzzle', 0xffba39, true)
    flare.position.copy(tip)
    flare.quaternion.copy(camera.quaternion)
    flare.scale.setScalar(S.weapon === 2 ? 0.228 : 0.138)
    streaks.push({ m: flare, ttl: 0.091 })
    const base = new T.Vector3(player.x, 1.36 + height, player.z)
    const path = new T.Ray(base, tip.clone().sub(base).normalize())
    const bump = trace(path, base.distanceTo(tip), nearby, [], walls)
    if (bump.distance < base.distanceTo(tip) - 0.001) {
      path.at(bump.distance, point)
      spark(point.x, point.y, point.z, false)
      return false
    }
    let person = false,
      damage = 0,
      clean = false
    for (let i = 0; i < gear.pellets; i++) {
      const a = (i * Math.PI) / 3 + pattern
      const spread = (marker.hidden ? 0.046 : 0.033) + 0.007 * cos(a * 3 + pattern)
      const ray = shotRay(
        camera,
        { ...player, y: 1.46 + height },
        i ? spread * cos(a) : 0,
        i ? spread * sin(a) : 0,
      )
      const hit = trace(ray, gear.reach, nearby, list, walls)
      const to = ray.at(hit.distance, new T.Vector3())
      const direction = to.clone().sub(tip),
        length = direction.length()
      if (length > 0.01) {
        // The shoulder view cannot be used to shoot through a corner.
        const barrel = new T.Ray(tip, direction.normalize())
        const cover = trace(barrel, length, nearby, [], walls)
        if (cover.distance < length - 0.012) {
          barrel.at(cover.distance, to)
          hit.actor = null
        }
      }
      if (hit.actor) {
        if (hit.actor.role) person = true
        const actor = hit.actor
        let power = gear.power
        if (Number.isFinite(actor.hp) && !actor.dead) {
          const high = to.y - (actor.m || actor.model).position.y > 1.45
          const falloff = Math.max(0.65, 1 - Math.max(0, hit.distance / gear.reach - 0.52) * 0.7)
          clean = clean || high
          power = Math.round(power * (high ? 1.53 : 1) * falloff)
          damage += Math.min(power, actor.hp)
        }
        strike(actor, power)
      }
      trail(tip, to, false)
      if (hit.distance < gear.reach && (!i || hit.actor)) spark(to.x, to.y, to.z, false)
    }
    if (damage > 0) {
      if (clean) precision = 0.25
      reportHit(damage, clean ? 'ضربهٔ دقیق' : '')
    }
    if (person) tone(down ? 712 : 986, 0.086, 0.102, 'sine', down ? 325 : 624)
    return person
  }
  function update(dt, wanted, patrol, yaw, driving, height, guarding = false) {
    if (hitTTL > 0) {
      hitTTL -= dt
      impactLabel.hidden = hitTTL <= 0
      impactLabel.style.transform = 'translate(-50%,' + (-31 - (0.57 - hitTTL) * 40) + 'px)'
      impactLabel.style.opacity = Math.min(1, hitTTL * 5)
    }
    precision = Math.max(0, precision - dt)
    firing = Math.max(0, firing - dt * 6.4)
    down = Math.max(0, down - dt)
    for (let i = streaks.length - 1; i >= 0; i--) {
      const e = streaks[i]
      if (e.v) {
        e.v.y -= dt * 9.81
        e.m.position.addScaledVector(e.v, dt)
        e.m.rotation.z += dt * 20
        e.m.rotation.x += dt * 9
        const base = deck(e.m.position.x, e.m.position.z) + 0.053
        if (e.m.position.y < base) {
          e.m.position.y = base
          e.v.y = Math.abs(e.v.y) * 0.33
          e.v.x *= 0.57
          e.v.z *= 0.57
        }
      }
      if (e.smoke) {
        e.m.position.y += dt * 0.81
        e.m.material.opacity = e.ttl * 1.22
        e.m.scale.setScalar(1 + (0.24 - e.ttl) * 16)
      }
      if ((streaks[i].ttl -= dt) <= 0) {
        streaks[i].m.visible = false
        streaks.splice(i, 1)
      }
    }
    confirm = Math.max(0, confirm - dt)
    sting = Math.max(0, sting - dt)
    if (sting || injury.style.opacity !== '0') injury.style.opacity = String(Math.min(1, sting * 2.7))
    deploy(wanted, patrol, yaw)
    for (const a of foes) {
      const d = dist(a, player),
        cop = a.role === 'police'
      if (a.seated) continue
      a.m.visible = d < 56
      a.flinch = Math.max(0, (a.flinch || 0) - dt * 4.6)
      a.flash = Math.max(0, a.flash - dt * 5)
      let moving = false
      if (a.dead) {
        a.fall += dt
        const progress = Math.min(1, a.fall * 2.15)
        a.m.rotation.set(progress * PI * 0.5, -a.angle, 0, 'YXZ')
        a.m.position.y = 0.03 + deck(a.x, a.z) + 0.21 * progress - Math.max(0, a.fall - 3.5)
        a.m.visible = a.fall < 4.2 && d < 56
        a.m.userData.animate(0)
        continue
      }
      if (a.exit) {
        a.exit.left -= dt
        const part = Math.max(0, a.exit.left / 0.68)
        a.m.position.set(
          a.x - 0.96 * part * a.exit.dx,
          deck(a.x, a.z) + 0.03 + 0.29 * part,
          a.z - 0.96 * part * a.exit.dz,
        )
        a.m.rotation.set(0.26 * part, -a.angle, 0, 'YXZ')
        a.m.userData.animate((a.phase += dt * 8), 0.53, false, 0, false, 0, -1)
        if (part <= 0) a.exit = null
        continue
      }
      if (cop && a.squad?.recall) {
        returnToCar(a, dt)
        continue
      }
      if ((a.rival || a.squad?.incident) && !wanted && !a.engage) {
        // This exchange has a separate target and never feeds player damage,
        // automatic retaliation, crime level, or hit feedback.
        const q = a.rival
        const hasTarget = q && !q.dead
        const armed = hasTarget && dist(a, q) < 26 && clearPath(nearby, a, q)
        a.duelDelay = Math.max(0, (a.duelDelay || 0) - dt)
        if (hasTarget) {
          const turn = heading(a, q)
          a.angle = mixAngle(a.angle, turn, 1 - Math.exp(-dt * 12))
          const side = a.order % 2 ? 1 : -1
          const lane = patrol.some((c) => inLane(a, q, c, 1.26))
          if (lane || !armed || dist(a, q) > 15) {
            const dir = turn + (lane ? 1.46 : armed ? 0.32 : 0.93) * side
            const x = a.x + sin(dir) * dt * 2.35,
              z = a.z - cos(dir) * dt * 2.35
            if (
              !blocked(x, z, 0.43) &&
              !patrol.some((c) => Math.hypot(x - c.x, z - c.z) < 1.56) &&
              Math.hypot(x - player.x, z - player.z) > 0.94
            ) {
              a.x = x
              a.z = z
              moving = true
              a.phase += dt * 8
            }
          }
          if (armed && !a.duelDelay && !lane && a.flinch < 0.5) {
            a.flash = 1
            a.duelDelay = (cop ? 0.91 : 1.17) + 0.17 * (a.order % 3)
          }
        }
        a.m.position.set(a.x, 0.03 + deck(a.x, a.z), a.z)
        a.m.rotation.set(0, -a.angle, 0, 'YXZ')
        a.m.userData.animate(
          a.phase,
          moving ? 0.65 : 0,
          false,
          0,
          false,
          a.flash,
          armed ? (cop ? 0 : 1) : -1,
          0,
          0,
          1,
          a.phase,
          0,
          0,
          a.flinch,
        )
        if (armed && a.flash === 1) {
          a.m.userData.tip.getWorldPosition(tip)
          if (clearPath(nearby, a, tip)) crossfire(a, q, tip)
        }
        continue
      }
      const boxing =
        (a.masked && a.engage) || a.spar || (a.engage && !driving && d < (a.close ? 3.77 : 2.8))
      a.close = boxing
      if (wanted || a.spar || a.gang || a.faction) {
        const clear =
          d < 24 &&
          (cop ? withinView(a, player, 24) && policeSees(a, player) : clearPath(nearby, a, player))
        if (clear && cop) a.sweepGoal = null
        const lost = cop && !clear && a.report
        const intent = lost ? searchPoint(a, a.report, blocked) : player
        const angle = heading(
          a,
          (a.masked || a.post) && !a.engage && a.destination ? a.destination : intent,
        )
        const searching = lost && !a.report.visible
        a.angle = mixAngle(a.angle, angle, 1 - Math.exp(-dt * 13))
        function move(turn, step) {
          const x = a.x + sin(turn) * step,
            z = a.z - cos(turn) * step
          if ((a.spar && !insideRing(x, z)) || Math.hypot(x - player.x, z - player.z) < 0.87) return
          if (
            !a.spar &&
            foes.some(
              (q) =>
                q !== a &&
                !q.dead &&
                !q.seated &&
                Math.hypot(q.x - x, q.z - z) < 0.96 &&
                Math.hypot(q.x - x, q.z - z) < dist(a, q),
            )
          )
            return
          if (!a.spar && patrol.some((c) => c.parked && Math.hypot(x - c.x, z - c.z) < 1.42)) return
          const px = a.x,
            pz = a.z
          if (!blocked(x, a.z, 0.34)) a.x = x
          if (!blocked(a.x, z, 0.34)) a.z = z
          moving = a.x !== px || a.z !== pz
          a.phase += dt * 8
        }
        if (((a.faction || a.gang) && !a.engage) || (!clear && !a.spar)) {
          const goal = a.destination || intent
          if (searching && dist(a, goal) < 2.6) {
            a.sweep = (a.sweep || 0) + dt
            a.angle = heading(a, a.report) + Math.sin(a.sweep * 2) * 1.59
          }
          const direct = dist(a, goal) < 26 && clearPath(nearby, a, goal)
          a.refresh = (a.refresh || 0) - dt
          if (!direct && a.refresh <= 0) {
            a.path = routePoints(a, goal)
            a.refresh = 0.68
          }
          while (a.path?.length && dist(a, a.path[0]) < 1.6) a.path.shift()
          const waypoint = direct ? goal : a.path?.[0] || goal
          let dir = heading(a, waypoint)
          if (a.retreat && d < 14) dir = angle + PI
          if (
            dist(a, goal) >
              (a.masked ? 0.36 : a.post ? 0.75 : a.localCrew ? 1.1 : 1.3 + a.order * 1.24) ||
            a.retreat
          ) {
            for (const offset of [0, 0.52, -0.52, 1.14, -1.14, 1.67, -1.67]) {
              const q = dir + offset,
                x = a.x + sin(q) * 0.65,
                z = a.z - cos(q) * 0.65
              if (
                blocked(x, z, 0.38) ||
                patrol.some((c) => c.parked && Math.hypot(x - c.x, z - c.z) < 1.54)
              )
                continue
              move(q, dt * (a.pace || (a.retreat ? 5.67 : cop ? 4.18 + wanted * 0.32 : 4.34)))
              a.angle = mixAngle(a.angle, q, 1 - Math.exp(-dt * 20))
              if (moving) break
            }
          }
          a.cool = Math.max(0.55, a.cool - dt)
          a.mode = null
        } else if (boxing) {
          a.flash = 0
          a.cool = 0.74
          const contact = boxStep(a, player, dt, guarding, yaw, clear, move)
          if (contact) {
            if (!a.spar) a.attacked = true
            spark(
              player.x - 0.28 * sin(angle),
              1.43 + deck(player.x, player.z),
              player.z + 0.28 * cos(angle),
              contact === 'hurt',
            )
            if (contact === 'hurt') {
              punchSound('hit')
              sting = 0.4
              onInjury(a.spar ? 14 : 10)
              if (!foes.length) return
            } else punchSound('block')
          }
        } else {
          a.mode = null
          const step = dt * (cop ? 4.3 + wanted * 0.36 : a.rushing ? 4.2 : 3.1)
          // Hold a clear line past the patrol car, and let the other officer approach from the side.
          const laneBlocked =
            cop &&
            (patrol.some((q) => q.parked && inLane(a, player, q, 1.26)) ||
              foes.some(
                (q) =>
                  q !== a && q.role === 'police' && !q.dead && !q.seated && inLane(a, player, q, 0.53),
              ))
          const covering = cop && a.order === 1 && a.squad && a.squad.crew[0] && !a.squad.crew[0].dead
          if (laneBlocked) move(angle + (a.order ? -1 : 1) * 1.54, step)
          else if (covering && a.hp < a.max * 0.5 && dist(a, a.squad) > 3.4 && a.cool > 0.65) {
            move(heading(a, a.squad), step)
          } else if (a.flinch < 0.31) {
            if (d > (cop ? (covering ? 10.1 : 2.83) : a.rushing ? 1.64 : a.boss ? 10 : 7.6) || !clear) {
              const flank =
                d > 5
                  ? cop
                    ? a.order
                      ? -0.39
                      : 0.47
                    : a.boss
                      ? 0
                      : (a.order % 2 ? -1 : 1) * (a.plan ? 0.67 : 0.29)
                  : 0
              const dir = angle + flank
              const obstructed = blocked(a.x + sin(dir) * 0.67, a.z - cos(dir) * 0.67, 0.43)
              move(obstructed ? angle - flank : dir, step)
              if (!moving && (a.gang || a.faction)) move(angle + (a.order % 2 ? -1 : 1) * 1.24, step)
            } else if (!cop && a.cool > 0.74) {
              // Short sidesteps followed by a stationary, visible aiming period.
              move(angle + (a.side || 1) * 1.54, dt * 1.01)
            }
          }
          a.cool -= dt
          if (laneBlocked) a.cool = Math.max(0.42, a.cool)
          if (clear && !laneBlocked && a.cool <= 0) {
            a.flash = 1
            a.side = -(a.side || 1)
            a.cool = cop ? 2.09 - wanted * 0.145 : 2.55 - wanted * 0.12
          }
        }
        const status = boxing
          ? a.mode
          : searching
            ? 'search'
            : (cop || a.engage) && clear && a.cool < 0.43
              ? 'aim'
              : ''
        if (a.state !== status) {
          const hint = a.label.querySelector('span')
          const word = {
            search: 'در حال جست‌وجو',
            windup: 'مشت!',
            counter: 'ضدحمله',
            aim: 'شلیک!',
            stagger: 'ضربه خورد',
          }[status]
          if (hint)
            hint.textContent =
              (a.boss && word ? 'شاهین • ' : '') +
              (word || (a.spar ? 'حریف تمرینی' : a.retreat ? 'عقب‌نشینی' : a.name))
          a.label.className = word
            ? status === 'counter'
              ? 'open'
              : status === 'stagger'
                ? 'stunned'
                : 'warn'
            : ''
          a.state = status
        }
      }
      if (!a.m.visible && !a.flash) continue
      a.m.position.set(a.x, 0.03 + deck(a.x, a.z), a.z)
      a.m.rotation.set(0, -a.angle, 0, 'YXZ')
      a.swing = Math.max(0, (a.swing || 0) - dt)
      const attackPhase = a.swing ? a.swing / 0.4 : boxing && a.mode === 'strike' ? a.wait / 0.28 : 0
      a.m.userData.animate(
        a.phase,
        moving ? (a.pace ? Math.min(1, 0.31 + a.pace * 0.125) : 0.86) : 0,
        false,
        attackPhase,
        false,
        a.flash,
        boxing || a.retreat || (a.faction && !a.engage && a.role !== 'hunter') ? -1 : cop ? 0 : 1,
        0,
        0,
        cop ? (a.state === 'aim' || a.flash ? 1 : 0.27) : (!a.gang && !a.faction) || a.engage ? 1 : 0,
        a.phase,
        a.hand || 0,
        boxing && a.mode !== 'stagger' && a.mode !== 'counter' ? 1 : 0,
        a.flinch,
      )
      if (a.work) {
        const { neck, arms, elbows } = a.m.userData.joints
        a.angle = -PI / 2
        a.m.rotation.y = PI / 2
        neck.rotation.x = -0.3
        arms[0].rotation.x = 0.64
        arms[1].rotation.x = 0.53
        elbows[0].rotation.x = 0.72 + 0.35 * Math.sin(a.clock * 5)
        elbows[1].rotation.x = 0.51 + 0.15 * Math.cos(a.clock * 5)
      }
      if (a.flash === 1) {
        a.m.userData.tip.getWorldPosition(tip)
        if (clearPath(nearby, a, tip))
          enemyShot(tip, (cop ? 7 : a.boss ? 8 : 5) + wanted, a, driving, height)
      }
    }
    if (pendingDamage) {
      const damage = pendingDamage
      pendingDamage = 0
      sting = 0.47
      onInjury(damage)
    }
    for (let i = sparks.length - 1; i >= 0; i--) {
      const a = sparks[i]
      a.time += dt
      a.m.scale.setScalar(0.24 + a.time * 3.1)
      if (a.time > 0.22) {
        a.m.visible = false
        sparks.splice(i, 1)
      }
    }
  }
  const dot = $('#hipDot')
  function paint(camera, canFire, held) {
    dot.hidden = !held || canFire
    dot.classList.toggle('hit', confirm > 0)
    marker.hidden = !canFire
    marker.classList.toggle('precise', precision > 0)
    if (canFire) marker.style.transform = 'scale(' + (1 + firing * (S.weapon === 2 ? 0.49 : 0.27)) + ')'
    marker.classList.toggle('hit', confirm > 0)
    marker.classList.toggle('down', down > 0)
    marker.classList.toggle('wide', S.weapon === 2)
    if (
      !sparks.length &&
      foes.every((a) => a.label.hidden && (a.dead || a.seated || dist(a, player) > 32))
    )
      return
    camera.updateMatrixWorld()
    const w = labels.clientWidth,
      h = labels.clientHeight
    const taken = []
    const project = (node, a, y) => {
      point.set(a.x, y, a.z).project(camera)
      const hide = point.z > 1 || point.z < 0 || Math.abs(point.x) > 1 || Math.abs(point.y) > 1
      if (node.hidden !== hide) node.hidden = hide
      if (node.hidden) return
      const half = Math.max(26, node.offsetWidth / 2),
        height = Math.max(24, node.offsetHeight)
      const left = Math.max(half + 2, Math.min(w - half - 2, Math.round((1 + point.x) * w * 0.5)))
      let top = Math.round((1 - point.y) * h * 0.5)
      for (let i = 0; i < taken.length; i++) {
        const q = taken[i]
        if (Math.abs(q.x - left) < half + q.half + 3 && Math.abs(q.top - top) < height + 3) {
          top = q.top - height - 4
          i = -1
        }
      }
      if (top < height + 6) {
        node.hidden = true
        return
      }
      taken.push({ x: left, half, top })
      node.style.transform = 'translate(' + left + 'px,' + top + 'px) translate(-50%,-50%)'
    }
    for (const a of foes) {
      if (a.dead || a.seated || dist(player, a) > 32 || !clearPath(nearby, player, a)) {
        if (!a.label.hidden) a.label.hidden = true
      } else project(a.label, a, 2.58 + deck(a.x, a.z))
    }
    for (const a of sparks) a.m.quaternion.copy(camera.quaternion)
  }
  function clear() {
    watch.stop()
    district.stop()
    mask.stop()
    for (const a of foes) {
      a.label.remove()
      disposeModel(a.m)
    }
    for (const m of pool) m.visible = false
    streaks.length = foes.length = sparks.length = 0
    if (gang.active) gang.reset()
    impactLabel.hidden = true
    hitTTL = precision = 0
    down = sting = firing = confirm = 0
    injury.style.opacity = '0'
    marker.hidden = dot.hidden = true
  }
  return {
    foes,
    gang,
    district,
    watch,
    mask,
    retaliate,
    clearPolice,
    retire: (unit) => removeActors((a) => a.squad === unit),
    spawn,
    practice,
    update,
    attack,
    clear,
    paint,
    get firing() {
      return firing
    },
  }
}

export function inLane(a, b, c, r) {
  const x = b.x - a.x,
    z = b.z - a.z,
    u = c.x - a.x,
    v = c.z - a.z
  const t = (x * u + z * v) / (x * x + z * z || 1)
  return t > 0.018 && t < 0.98 && Math.hypot(u - x * t, v - z * t) < r
}
