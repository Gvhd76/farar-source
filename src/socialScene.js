import * as T from 'three'
import { Batch, unlit, character, automobile, disposeModel } from './models'
import { buildCity, environment, tree, sign } from './city'
import { deck, slope } from './networkRoads'
import { cupScene } from './cup'
import { eventRace } from './sprint'
import { paints, state as S, dist, clamp, mixAngle } from './shared'
import { advance, boosts, route } from '../relay/worker/track'
import { tracks, suspension } from './drive'
import { vehicles } from './vehicles'
import { L } from './socialText'
const { cos, sin, PI } = Math
function plaza(scene) {
  const b = new Batch(),
    ink = 0x172842,
    cream = 0xffefcf,
    blue = 0x0c8392,
    gold = 0xffb620
  b.box(0xd2ba9f, 40, -0.035, -200, 65, 0.2, 65)
  for (let i = -13; i <= 13; i++) {
    b.box(0xb9a68c, 40 + i * 1.6, 0.066, -200, 0.024, 0.004, 40)
    b.box(0xb9a68c, 40, 0.066, -200 + i * 1.6, 42, 0.004, 0.024)
  }
  for (const [w, c, y] of [
    [10, blue, 0.071],
    [9.6, cream, 0.075],
    [9, 0xc45c44, 0.079],
    [8.65, 0xecc78d, 0.083],
    [5.9, cream, 0.087],
    [5.55, blue, 0.091],
  ]) {
    b.part('round', c, 40, y, -194, w, 0.004, w)
  }
  for (const a of [0, PI / 4]) b.box(cream, 40, 0.095, -194, 2.9, 0.004, 2.9, 0, a)
  b.box(gold, 40, 0.097, -194, 1.9, 0.004, 1.9, 0, PI / 4)
  for (let k = 0; k < 4; k++)
    for (const d of [-1, 1])
      b.box(0x108692, 40 + d * 0.3, 0.075, -202 + k * 1.2, 0.83, 0.014, 0.21, 0, d * -0.6)
  // Two shopfronts flank the racing gate, with inset windows, striped
  // canvas awnings, glazed tiles, flower boxes and a roofline of flags.
  for (const d of [-1, 1]) {
    const x = 40 + 9 * d,
      c = d === 1 ? blue : 0xd43b5a
    b.box(0xd39767, x, 4.35, -212.4, 10.6, 8.7, 7.6)
    for (const y of [0.5, 4.95, 8.59]) b.box(cream, x, y, -208.53, 10.8, 0.26, 0.4)
    for (let i = -2; i <= 2; i++) {
      const u = x + i * 1.94
      for (const [y, h] of [
        [1.87, 2.6],
        [6.68, 2.35],
      ]) {
        b.box(cream, u, y, -208.52, 1.84, h + 0.23, 0.2)
        b.box(0x274561, u, y, -208.39, 1.61, h, 0.08)
        b.box(0x5d8799, u - 0.39, y, -208.34, 0.74, h - 0.12, 0.04)
        b.box(cream, u, y + 0.45, -208.3, 1.65, 0.08, 0.07)
      }
      b.box(0xa34b2b, u, 5.6, -208.05, 1.5, 0.39, 0.45)
      for (let j = -1; j < 2; j++) b.ball(0x38805a, u + j * 0.39, 5.92, -208, 0.62, 0.56, 0.52)
    }
    for (let i = -8; i <= 8; i++) {
      const shade = i % 2 ? c : cream
      b.box(shade, x + i * 0.6, 3.31, -207.63, 0.603, 0.13, 1.9, 0.29)
      b.box(shade, x + i * 0.6, 2.91, -206.74, 0.601, 0.34, 0.11)
    }
    sign(scene, d < 0 ? L.closet : L.garage, x, 4.28, -208.19, 6, 1.29, 0, d < 0 ? '#ab2044' : '#00686f')
    for (let i = 0; i < 5; i++) {
      tree(b, 40 + d * 15, -207 + i * 6, 5.7 + (i % 2))
      b.box(cream, 40 + d * 14.9, 0.33, -207 + i * 6, 2.5, 0.67, 2.62)
    }
    for (const z of [-203, -193]) {
      b.box(blue, 40 + 12.9 * d, 0.5, z, 1.1, 0.98, 3.4)
      for (let i = -1; i <= 1; i++) b.ball(0x549334, 40 + 12.9 * d, 1.13, z + i, 1.14, 1.05, 1.41)
    }
    const post = 40 + 3.32 * d
    b.box(ink, post, 2.45, -206.8, 0.58, 4.9, 0.64)
    b.box(gold, post, 2.45, -206.435, 0.22, 4.9, 0.09)
    for (let j = 0; j < 4; j++)
      b.box(j % 2 ? ink : cream, post, 0.27 + j * 0.42, -206.8, 0.83, 0.42, 0.95)
    for (const z of [-205, -191]) {
      const x = 40 + 11.8 * d
      b.box(ink, x, 2.23, z, 0.115, 4.46, 0.115)
      b.ball(cream, x, 4.53, z, 0.57, 0.67, 0.57)
    }
    for (let i = 0; i < 15; i++) {
      const u = i / 15
      b.box(
        [c, cream, gold, blue][i % 4],
        40 + d * 13.4 * u,
        5.91 + 0.6 * u + 0.94 * u * u,
        -205,
        0.49,
        0.53,
        0.06,
        0,
        0,
        0.785,
      )
    }
  }
  b.box(ink, 40, 4.66, -206.8, 7.4, 1.8, 0.74)
  sign(scene, L.gate, 40, 4.69, -206.4, 5.4, 1.41, 0, '#1c2639')
  for (let i = -8; i < 8; i++)
    for (let j = 0; j < 2; j++) {
      const c = (i + j) % 2 ? ink : cream
      b.box(c, 40 + (i + 0.5) * 0.4, 0.08, -205 + j * 0.4, 0.401, 0.02, 0.401)
      if (Math.abs(i + 0.5) > 5)
        b.box(c, 40 + (i + 0.5) * 0.42, 4.38 + j * 0.42, -206.36, 0.42, 0.42, 0.06)
    }
  for (const d of [-1, 1]) b.box(gold, 40, 4.66 + d * 0.81, -206.39, 7.36, 0.13, 0.06)
  for (const [r, y, c] of [
    [6.2, 0.13, ink],
    [6, 0.21, blue],
    [5.83, 0.24, 0x405570],
  ])
    b.part('round', c, 49, y, -203.6, r, 0.12, r)
  for (let i = 0; i < 3; i++) {
    const m = character(i + 3, [3, 2, 4][i], true)
    m.position.set(29 + i * 1.85, 0.08, -205.6)
    m.rotation.y = PI + 0.38
    scene.add(m)
  }
  b.finish(scene)
}
export function socialScene(canvas) {
  const renderer = new T.WebGLRenderer({ canvas, antialias: S.quality > 0, alpha: false })
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(54, 2, 0.08, 600)
  const city = buildCity(scene, true),
    sky = environment(scene, camera, renderer, true)
  renderer.shadowMap.autoUpdate = false
  city.lanterns.visible = false
  plaza(scene)
  const r = eventRace({ ...S.cup, course: 1, bike: false }),
    decor = cupScene(scene, r, true)
  const arrows = new Batch()
  for (const pad of boosts) {
    for (let j = -2; j <= 2; j++) {
      const q = route.at(pad.s + j * 0.78, pad.lane)
      for (const d of [-1, 1]) {
        arrows.box(
          j === 0 ? 0xffffff : 0x00ffca,
          q.x + 0.55 * d * cos(q.yaw),
          deck(q.x, q.z) + 0.105,
          q.z + 0.55 * d * sin(q.yaw),
          1.33,
          0.047,
          0.29,
          slope(q.x, q.z, q.yaw),
          -q.yaw - d * 0.55,
        )
      }
    }
  }
  arrows.finish(decor.root, unlit, false)
  const pool = new Map(),
    skidmarks = tracks(decor.root)
  let camYaw = 0,
    lastX = Infinity,
    lastZ = Infinity,
    lastQ = -1
  let width,
    height,
    quality,
    elapsed = 0,
    frames = 0,
    resolution = 1,
    resize = false
  function get(id, type, p) {
    const car = type === 'auto',
      key = car ? [type, p.model, p.paint].join() : [type, p.avatar, p.outfit].join()
    let a = pool.get(id)
    if (!a || a.key !== key) {
      if (a) disposeModel(a.model)
      const model = car
        ? automobile(p.model, paints[p.paint], false, true)
        : character(p.avatar, p.outfit)
      scene.add(model)
      pool.set(id, (a = { model, key, step: 0, springs: car ? suspension() : null }))
    }
    a.model.visible = true
    return a
  }
  const pts = new T.Vector3()
  function frame({ room, player, id, style, view, pose, yaw, walk, age, keys }, dt, t) {
    // Change the drawing buffer only after sustained pressure, never on a single slow frame.
    elapsed += dt
    frames++
    if (elapsed > 2.8) {
      const fps = frames / elapsed
      const next =
        fps < 32
          ? Math.max(0.72, resolution - 0.1)
          : fps > 53
            ? Math.min(1, resolution + 0.05)
            : resolution
      resize = next !== resolution
      resolution = next
      frames = elapsed = 0
    }
    if (
      resize ||
      width !== canvas.clientWidth ||
      height !== canvas.clientHeight ||
      quality !== S.quality
    ) {
      resize = false
      width = canvas.clientWidth
      height = canvas.clientHeight
      quality = S.quality
      const ratio =
        Math.min(devicePixelRatio, [1, 1.45, 2][quality], [840, 1170, 1600][quality] / width) *
        resolution
      renderer.setDrawingBufferSize(width, height, ratio)
      renderer.shadowMap.enabled = quality > 0
      camera.aspect = width / height
      camera.updateProjectionMatrix()
    }
    for (const a of pool.values()) a.model.visible = false
    const driving = room?.phase === 'race' || room?.phase === 'results'
    const smoothing = 1 - Math.exp(-dt * 12)
    let pos = pose
    decor.root.visible = !!driving
    if (driving) {
      for (const p of room.players) {
        const me = p.id === id
        if (!me && (p.out || p.left || Math.abs(p.s - player.s) > 95)) continue
        const a = get(p.id, 'auto', p),
          s = { ...p }
        if (!p.out && !p.finish) advance(s, Math.min(0.46, Math.max(0, age)), me ? keys : p.keys)
        const snap =
          a.s === undefined ||
          Math.abs(s.s - a.s) > 10 ||
          p.lastReset !== a.reset ||
          p.finish ||
          a.run !== room.run
        a.run = room.run
        const delta = snap ? 0 : s.s - a.s
        a.reset = p.lastReset
        a.s = s.s - delta * (1 - smoothing)
        a.lane = snap ? s.lane : a.lane + (s.lane - a.lane) * smoothing
        const q = route.at(a.s, a.lane),
          h = deck(q.x, q.z)
        a.model.position.set(q.x, h + 0.05, q.z)
        const activeKeys = me ? keys : p.keys
        const heading = s.heading || 0
        a.heading = snap ? heading : mixAngle(a.heading, heading, 1 - Math.exp(-dt * 17))
        const bodyYaw = q.yaw + a.heading
        if (snap) a.springs.reset()
        a.springs.step(dt, snap ? 0 : clamp((s.v - a.v) / dt, -21, 14), s.turn * s.v * 1.45, false)
        a.v = s.v
        a.model.rotation.set(slope(q.x, q.z, bodyYaw), -bodyYaw, 0, 'YXZ')
        a.model.userData.roll(
          delta * smoothing,
          s.turn,
          !!(activeKeys & 18),
          s.v < -0.1,
          a.springs.pitch,
          a.springs.roll,
          !!(activeKeys & 16),
        )
        if (!me) {
          if (Math.abs(p.s - player.s) < 4.35 && Math.abs(p.lane - player.lane) < 1.9)
            a.model.scale.setScalar(0.001)
          else a.model.scale.setScalar(1)
          continue
        }
        a.model.scale.setScalar(1)
        pos = q
        r.step = p.step
        decor.update(q)
        skidmarks(dt, { ...q, yaw: bodyYaw }, s.v, vehicles[p.model], s.skid && !snap)
        const speed = Math.max(0, s.v) / 24
        const cy = q.yaw + clamp(a.heading * 0.54 - (s.slip || 0) * 0.35, -0.3, 0.3)
        camYaw = snap ? cy : mixAngle(camYaw, cy, 1 - Math.exp(-dt * 10))
        const follow = 6.75 + speed * 0.84
        const ahead = route.at(a.s + 7.5 + speed * 2, a.lane * 0.7)
        const bx = q.x - sin(camYaw) * follow,
          bz = q.z + cos(camYaw) * follow
        camera.position.set(bx, Math.max(h + 3.19 + 0.48 * speed, deck(bx, bz) + 2.5), bz)
        camera.lookAt(
          ahead.x + sin(cy) * 2,
          Math.min(h + 0.52, deck(ahead.x, ahead.z)) - 0.27,
          ahead.z - cos(cy) * 2,
        )
      }
    } else {
      const display = get('display', 'auto', style).model
      display.position.set(49, 0.318, -203.6)
      display.rotation.y = view === 'garage' ? t * 0.36 + PI : 2.38
      const a = get('me', 'person', style),
        m = a.model
      if (view === 'garage' || view === 'closet') {
        const garage = view === 'garage'
        m.visible = !garage
        m.position.set(40, 0.108, -194)
        m.rotation.y = PI + 0.2 * sin(t)
        m.userData.animate(t, 0)
        const x = garage ? 49 : 40,
          z = garage ? -203.6 : -194
        const d = (garage ? 6.55 : 2.77) * Math.max(1, 1.95 / camera.aspect)
        camera.position.set(x, garage ? 2.45 : 1.28, z + d)
        camera.lookAt(x + d * camera.aspect * 0.213, garage ? 1.06 : 1, z)
        pos = { x, z }
      } else {
        m.position.set(pose.x, 0.1, pose.z)
        m.rotation.y = mixAngle(m.rotation.y, -pose.yaw, smoothing)
        a.step += dt * walk * 10
        m.userData.animate(a.step, walk, false, 0, false, 0, -1, 0, 0, 1, t)
        for (const p of room?.players || []) {
          if (p.id === id) continue
          const b = get(p.id, 'person', p),
            other = b.model,
            moving = dist(other.position, p)
          other.position.lerp(pts.set(p.x, 0.1, p.z), moving > 6 ? 1 : 1 - Math.exp(-dt * 5))
          other.rotation.y = mixAngle(other.rotation.y, -p.yaw, smoothing)
          b.step += dt * 8
          other.userData.animate(b.step, Math.min(1, moving * 1.2))
        }
        const lim = Math.min(5.65, cos(yaw) < 0 ? (pose.z + 206) / -cos(yaw) : 6)
        camera.position.set(pose.x - lim * sin(yaw), 3.49, pose.z + lim * cos(yaw))
        camera.lookAt(pose.x + 5.8 * sin(yaw), 1.41, pose.z - 5.8 * cos(yaw))
      }
    }
    for (const [id, a] of pool)
      if (!a.model.visible && id !== 'me' && id !== 'display') {
        disposeModel(a.model)
        pool.delete(id)
      }
    if (resize || Math.abs(pos.x - lastX) + Math.abs(pos.z - lastZ) > 2 || lastQ !== quality) {
      lastX = pos.x
      lastZ = pos.z
      lastQ = quality
      for (const i of city.detail) i.group.visible = dist(i, pos) < [55, 88, 120][quality]
      for (const i of city.base) i.group.visible = dist(i, pos) < [96, 128, 165][quality]
    }
    sky(pos, dt, t)
    renderer.render(scene, camera)
    const tags = []
    for (const p of room?.players || []) {
      if (p.id === id || p.left || p.out) continue
      const m = pool.get(p.id)?.model
      if (!m?.visible || dist(pos, m.position) > 38) continue
      pts.copy(m.position)
      pts.y += driving ? 2.36 : 2.28
      pts.project(camera)
      if (Math.abs(pts.x) < 0.88 && Math.abs(pts.y) < 0.64 && pts.z < 1 && pts.z > 0)
        tags.push({ p, x: (50 + 50 * pts.x).toFixed(1), y: (50 - 50 * pts.y).toFixed(1) })
    }
    return tags
  }
  return { frame }
}
