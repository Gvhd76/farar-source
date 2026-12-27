import * as T from 'three'
import { deck, slope } from './networkRoads'
import { state as S, paints, mixAngle, isBike, names, dist, clamp } from './shared'
import { automobile, character, disposeModel, seatRider } from './models'
import { crew, meetings } from './room'

function label(id, who) {
  const c = document.createElement('canvas')
  c.width = 320
  c.height = 76
  const g = c.getContext('2d')
  g.fillStyle = '#0a162ae6'
  g.beginPath()
  if (g.roundRect) g.roundRect(2, 2, 316, 72, 30)
  else g.rect(2, 2, 316, 72)
  g.fill()
  g.strokeStyle = '#edb1ff'
  g.lineWidth = 4
  g.stroke()
  g.textAlign = 'center'
  g.fillStyle = 'white'
  g.font = '800 39px Vazir'
  g.fillText(names[who] + ' • ' + id.slice(0, 4).toUpperCase(), 160, 49, 287)
  const map = new T.CanvasTexture(c)
  map.colorSpace = T.SRGBColorSpace
  return new T.Sprite(new T.SpriteMaterial({ map, transparent: true, depthWrite: false }))
}
// A new guest may have the same default save as the host. Find a clear
// stretch of pavement so nobody has to move first to see the other player.
function separate(player, neighbors, blocked) {
  const occupied = (x, z) =>
    neighbors.some(([px, pz, , , vehicle]) => Math.hypot(x - px, z - pz) < (vehicle < 0 ? 1.32 : 2.55))
  if (!occupied(player.x, player.z)) return
  for (const radius of [2.4, 3.8])
    for (let n = 0; n < 12; n++) {
      const angle = player.yaw + (Math.PI * n) / 6,
        dx = radius * Math.sin(angle),
        dz = -radius * Math.cos(angle)
      if (occupied(player.x + dx, player.z + dz)) continue
      let clear = true
      for (let i = 1; i <= 8; i++)
        if (blocked(player.x + (dx * i) / 8, player.z + (dz * i) / 8)) {
          clear = false
          break
        }
      if (clear) {
        player.x += dx
        player.z += dz
        return
      }
    }
}
export function party(scene, blocked) {
  const peers = new Map()
  let seen = 0
  const ring = new T.Mesh(
    new T.TorusGeometry(2.35, 0.105, 6, 40),
    new T.MeshBasicMaterial({ color: 0xe987ff }),
  )
  ring.rotation.x = Math.PI / 2
  ring.visible = false
  scene.add(ring)
  function remove(id) {
    const peer = peers.get(id)
    if (!peer) return
    disposeModel(peer.model)
    disposeModel(peer.rider)
    peer.tag.removeFromParent()
    peer.tag.material.map.dispose()
    peer.tag.material.dispose()
    peers.delete(id)
  }
  function showPeer(id, data) {
    const [x, z, yaw, who, vehicle, outfit, run, paint, height] = data
    const key = [who, vehicle, outfit, paint].join('/')
    if (peers.get(id)?.key !== key) {
      remove(id)
      const model = vehicle === -1 ? character(who, outfit, true) : automobile(vehicle, paints[paint])
      const rider = isBike(vehicle) ? character(who, outfit, true) : null
      if (rider) scene.add(rider)
      const tag = label(id, who)
      scene.add(model, tag)
      peers.set(id, {
        key,
        model,
        rider,
        tag,
        x,
        z,
        yaw,
        vehicle,
        tx: x,
        tz: z,
        ty: yaw,
        y: height,
        phase: 0,
        stamp: crew.time,
      })
    }
    const p = peers.get(id)
    const span = clamp(crew.time - p.stamp, 125, 650)
    if (Math.hypot(x - p.x, z - p.z) > 22) {
      p.x = x
      p.z = z
    }
    const dx = x - p.tx,
      dz = z - p.tz
    const valid = Math.hypot(dx, dz) < span * 0.049
    Object.assign(p, {
      tx: x,
      tz: z,
      ty: yaw,
      run,
      height,
      vx: valid ? dx / span : 0,
      vz: valid ? dz / span : 0,
      stamp: crew.time,
    })
  }
  function update(dt, player, inCar, walk, t, id = S.vehicle, height = 0, isolated = false) {
    const goal = crew.active && !isolated && meetings[crew.stage]
    ring.visible = !!goal
    if (goal) ring.position.set(goal.x, deck(goal.x, goal.z) + 0.21 + 0.068 * Math.sin(t * 4), goal.z)
    if (!crew.active || isolated) {
      for (const id of peers.keys()) remove(id)
      seen = 0
      return
    }
    if (crew.joiningPeers) {
      if (!inCar) separate(player, crew.joiningPeers, blocked)
      crew.joiningPeers = null
    }
    crew.pose = [
      player.x,
      player.z,
      player.yaw,
      S.avatar,
      // Older relays only accept 0..10. Represent the Peykan as a blue sedan to peers.
      inCar ? (id === 11 ? 0 : id) : -1,
      S.outfit,
      clamp(walk, 0, 1),
      S.theft?.paint ?? S.colors[id],
      clamp(height, 0, 5),
    ]
    if (crew.time !== seen) {
      seen = crew.time
      for (const id of peers.keys()) if (!crew.group.has(id)) remove(id)
      for (const [id, data] of crew.group) showPeer(id, data)
    }
    const now = performance.now()
    for (const p of peers.values()) {
      const k = 1 - Math.exp(-dt * 11),
        prevX = p.x,
        prevZ = p.z
      const ahead = clamp(now - p.stamp, 0, 160)
      p.x += (p.tx + p.vx * ahead - p.x) * k
      p.z += (p.tz + p.vz * ahead - p.z) * k
      p.y += (p.height - p.y) * k
      p.yaw = mixAngle(p.yaw, p.ty, k)
      const distance = dist(player, p)
      const visible = distance < 100 && distance > (inCar || p.vehicle >= 0 ? 1.8 : 0.68)
      p.model.visible = visible
      p.tag.visible = distance < 74
      if (p.rider) p.rider.visible = visible
      const ground = deck(p.x, p.z)
      p.tag.position.set(p.x, ground + 2.55 + p.y, p.z)
      const size = clamp(distance * 0.21, 1.42, 7)
      p.tag.scale.set(size, size * 0.2375, 1)
      if (!visible) continue
      const travel = Math.hypot(p.x - prevX, p.z - prevZ)
      p.phase += Math.min(travel, 0.53) * 3.35
      p.model.position.set(p.x, 0.032 + ground + p.y, p.z)
      p.model.rotation.set(p.vehicle < 0 ? 0 : slope(p.x, p.z, p.yaw), -p.yaw, 0, 'YXZ')
      p.model.userData.animate?.(p.phase, p.run, p.y > 0.12)
      if (p.vehicle >= 0) p.model.userData.roll?.(travel, 0)
      if (p.rider) {
        seatRider(p.rider, p, 0, p.vehicle)
        p.rider.position.y += ground
        p.rider.rotation.x = p.model.rotation.x
        p.rider.userData.animate(0, 0, false, 0, true)
      }
    }
  }
  return { peers, update }
}
