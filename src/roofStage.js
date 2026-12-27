import * as T from 'three'
import { Batch, unlit, matte, character, disposeModel } from './models'
import { state as S, clamp, names, num } from './shared'
import { cameraAt, point, yawOf, guns, obstacles, moveActor, clip } from '../relay/worker/match'
import { gunSound } from './audio'
import { speechLayer } from './speech'
const TAU = Math.PI * 2
export const playerName = (p) =>
  p.id === 'bot'
    ? 'آرین'
    : names[p.avatar] + (p.id === 'local' ? '' : ' · ' + p.id.slice(0, 4).toUpperCase())

function roofScene(scene, slot) {
  const concrete = 0x9e9291,
    iron = 0x233447,
    orange = 0xffa843,
    paint = 0xeddcba
  const b = new Batch(),
    lit = new Batch(),
    city = new Batch()
  let seed = 298
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  const sky = new T.Mesh(
    new T.SphereGeometry(224, 32, 12),
    new T.ShaderMaterial({
      uniforms: { sun: { value: new T.Vector3() } },
      side: T.BackSide,
      depthWrite: false,
      vertexShader:
        'varying vec3 v; void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `varying vec3 v; uniform vec3 sun; void main(){
    vec3 n=normalize(v);
    float d=max(dot(n,sun),0.);
    vec3 c=mix(vec3(1.,.51,.25),vec3(.135,.34,.69),smoothstep(.0,.32,n.y));
    c+=vec3(.7,.34,.08)*pow(d,24.)+vec3(1.,.9,.61)*smoothstep(.99945,.99965,d);
    gl_FragColor=vec4(c,1.);
    #include <colorspace_fragment>
   }`,
    }),
  )
  const sunDir = point(slot, -0.42, -1)
  sky.material.uniforms.sun.value.set(sunDir.x, 0.124, sunDir.z).normalize()
  scene.add(sky)
  scene.fog = new T.FogExp2(0xf6b697, 0.012)
  // A single batched skyline with snow, roof tanks, stepped balconies and lit windows.
  for (let i = 0; i < 80; i++) {
    const a = (i / 80) * TAU,
      x = Math.cos(a),
      z = Math.sin(a)
    const high = 6 + random() * 8
    city.part('ico', i % 2 ? 0x60627e : 0x857586, x * 91, -1, z * 91, 29, high * 2 + 7, 29, 0.12, a)
    if (i % 3 === 0) city.part('ico', 0xe8cabc, x * 91, high - 1, z * 91, 14, 9, 13, 0.1, a)
    for (let layer = 0; layer < 2; layer++) {
      const r = layer ? 29 + random() * 12 : 58 + random() * 14
      const h = layer ? random() * 7 - 2 : random() * 11 - 1
      const cx = x * r,
        cz = z * r,
        w = 3 + random() * 4
      city.box([0x596378, 0xd78d6a, 0xb6a49b, 0x806765, 0xe2bf9e][i % 5], cx, h - 8, cz, w, 16, w)
      city.box(0x494656, cx, h + 0.08, cz, w + 0.22, 0.19, w + 0.22)
      if (layer) {
        const shade = i % 2 ? 0xb7b8b4 : 0xcd9379
        city.box(shade, cx + w * 0.21, h + 0.37, cz - 0.39, 2.14, 0.91, 1.48)
        for (const sign of [-1, 1]) {
          city.box(
            0x4d4d62,
            cx + sign * w * 0.458,
            h - 2.67,
            cz - Math.sign(z) * w * 0.505,
            0.084,
            5,
            0.12,
          )
          city.box(
            0x484858,
            cx - Math.sign(x) * w * 0.505,
            h - 2.67,
            cz + sign * w * 0.458,
            0.12,
            5,
            0.084,
          )
        }
        if (i % 3 === 0)
          for (let k = 0; k < 4; k++)
            city.box(0xb7a694, cx, h - 1.2 - k * 1.35, cz, w + 0.35, 0.09, w + 0.35)
      }
      if (i % 4 === 0) city.part('round', 0xa8bec3, cx, h + 0.65, cz, 1.43, 1.3, 1.43)
      if (i % 7 === 0) city.box(iron, cx, h + 1.6, cz, 0.09, 3.8, 0.09)
      for (let j = 0; j < 4; j++)
        for (let k = -1; k <= 1; k++) {
          const c = random() > 0.66 ? 0xffc15d : 0x343b57
          if (Math.abs(x) < 0.87)
            city.box(
              c,
              cx + k * w * 0.26,
              h - 0.67 - j * 1.35,
              cz - Math.sign(z) * w * 0.501,
              w * 0.16,
              0.78,
              0.06,
            )
          if (Math.abs(z) < 0.87)
            city.box(
              c,
              cx - Math.sign(x) * w * 0.501,
              h - 0.67 - j * 1.35,
              cz + k * w * 0.26,
              0.06,
              0.78,
              w * 0.16,
            )
        }
    }
  }
  const tower = point(slot, 0.48 * 55, -55)
  for (const [y, w, h, col] of [
    [4, 1.45, 17, 0xc0ad9c],
    [12, 3, 2, 0xdfb790],
    [13.2, 4.2, 1.3, 0x263552],
    [14, 4.4, 0.28, 0xffcb81],
    [14.5, 2.1, 1, 0x555574],
    [17, 0.28, 6, 0xe8cda4],
    [20, 0.19, 0.4, 0xff651f],
  ])
    city.part('round', col, tower.x, y, tower.z, w, h, w)
  city.finish(scene, unlit, false)
  b.box(iron, 0, -0.28, 0, 31, 0.48, 31)
  for (let x = -8; x < 8; x++)
    for (let z = -8; z < 8; z++)
      b.box(
        [0x716d72, 0x756f73, 0x787174][Math.floor(random() * 3)],
        2 * x + 1,
        -0.032,
        2 * z + 1,
        1.989,
        0.062,
        1.989,
      )
  for (const radius of [1.32, 1.56, 4.24]) {
    for (let i = 0; i < 80; i++) {
      const a = (i * TAU) / 80
      if (radius === 4.24 && i % 4 === 0) continue
      b.box(
        radius === 1.32 ? orange : paint,
        Math.sin(a) * radius,
        0.009 + radius * 0.002,
        Math.cos(a) * radius,
        radius * 0.079,
        0.01,
        radius === 1.32 ? 0.16 : 0.054,
        0,
        a,
      )
    }
  }
  for (const i of [-1, 0, 1]) b.box(orange, i * 0.39, 0.018, 0, 0.235, 0.012, 1.13, 0, -0.36)
  // Ribbed containers, corner frames, locking bars and stacked freight.
  for (const [i, t] of obstacles.entries()) {
    const { x, z, w, d, h, kind } = t,
      long = w > d,
      crate = kind === 'crate'
    const tint = crate ? 0xae7647 : [0x1e7881, 0xa54a39, 0x356999, 0xd18c27][i % 4]
    const rim = crate ? 0x67452e : 0x263947
    b.box(tint, x, h / 2, z, w, h, d)
    b.box(rim, x, 0.018, z, w + 0.14, 0.02, d + 0.14)
    for (const y of [0.12, h - 0.1]) b.box(rim, x, y, z, w + 0.06, 0.13, d + 0.06)
    for (const sign of [-1, 1]) {
      for (const side of [-1, 1])
        b.box(rim, x + sign * w * 0.49, h / 2, z + side * d * 0.49, 0.105, h, 0.105)
      const span = long ? w : d
      const strip = (offset, y, width, height, depth, color) => {
        b.box(
          color,
          x + (long ? offset : sign * (w / 2 + 0.011)),
          y,
          z + (long ? sign * (d / 2 + 0.011) : offset),
          long ? width : depth,
          height,
          long ? depth : width,
        )
      }
      if (crate) {
        for (let j = 1; j <= 4; j++) strip(0, (h * j) / 5, span, 0.024, 0.038, rim)
        for (let j of [-1, 1]) strip(j * span * 0.31, h * 0.5, 0.1, h, 0.08, 0xffc777)
        strip(0, h * 0.53, 0.37, 0.31, 0.06, 0xefd6a5)
      } else {
        for (let a = -span / 2 + 0.22; a < span / 2 - 0.15; a += 0.29)
          strip(a, h / 2, 0.095, h - 0.34, 0.053, tint)
        strip(-span * 0.325, h * 0.6, 0.81, 0.56, 0.091, 0xf4d8a1)
        for (let a of [-1, 0, 1]) strip(-span * 0.325 + a * 0.19, h * 0.6, 0.1, 0.36, 0.103, rim)
        strip(span * 0.38, h * 0.79, 0.58, 0.12, 0.08, orange)
        for (const y of [0.25, h - 0.22]) {
          b.box(
            0xd0c8b7,
            x + (long ? (sign * w) / 2 : 0),
            y,
            z + (long ? 0 : (sign * d) / 2),
            long ? 0.045 : w * 0.97,
            0.06,
            long ? d * 0.97 : 0.045,
          )
        }
      }
    }
    for (const side of [-1, 1]) {
      const a = long ? w : d
      for (const q of [-1, 1])
        b.box(
          0xb7af9b,
          x + (long ? side * (w / 2 + 0.03) : q * 0.38),
          h / 2,
          z + (long ? q * 0.38 : side * (d / 2 + 0.03)),
          0.059,
          h * 0.87,
          0.059,
        )
    }
  }
  for (let edge = 0; edge < 4; edge++) {
    const angle = -yawOf(edge)
    const box = (buf, c, x, y, z, w, h, d, turn = 0) => {
      const a = point(edge, x, z)
      buf.box(c, a.x, y, a.z, w, h, d, 0, angle + turn)
    }
    const pad = edge === slot ? 0x127375 : 0x9e4742
    box(b, pad, 0, 0.009, 10.4, 3.8, 0.015, 1.22)
    for (const side of [-1, 1]) {
      for (let j = 0; j < 7; j++) box(b, paint, side * 1.63, 0.024, 7.23 + j * 0.5, 0.072, 0.012, 0.3)
      for (let j = 0; j < 4; j++)
        box(b, orange, side * (4.4 + j * 0.44), 0.022, 7.55, 0.18, 0.01, 0.95, 0.42)
      const x = side * 6.28
      box(b, iron, x, 2.4, 14.95, 0.145, 4.87, 0.145)
      box(b, iron, x, 4.8, 14.94, 1.64, 0.7, 0.39)
      for (let i = -2; i <= 2; i++)
        for (let j of [-1, 1])
          box(lit, 0xffecbd, x + i * 0.299, 4.8 + j * 0.143, 14.71, 0.26, 0.25, 0.048)
    }
    box(b, concrete, 0, 0.41, 15.14, 30.52, 0.83, 0.4)
    for (let j = -10; j <= 10; j++) box(b, iron, j * 1.48, 1.1, 15.1, 0.065, 1.02, 0.065)
    for (const y of [1.01, 1.59]) box(b, iron, 0, y, 15.1, 30.25, 0.056, 0.06)
    for (let n = -19; n <= 19; n++)
      box(b, n % 2 ? iron : orange, n * 0.77, 0.41, 14.91, 0.765, 0.19, 0.035)
    // Rooftop broadcast board with a Persian neighborhood name.
    const c = document.createElement('canvas')
    c.width = 512
    c.height = 100
    const g = c.getContext('2d')
    g.fillStyle = '#192e43'
    g.fillRect(0, 0, 512, 100)
    g.fillStyle = '#ffb523'
    for (let j = 0; j < 3; j++) {
      g.fillRect(10 + j * 19, 14, 11, 72)
      g.fillRect(452 + j * 19, 14, 11, 72)
    }
    g.font = '900 56px Vazir'
    g.textAlign = 'center'
    g.fillStyle = '#ffe2ab'
    g.fillText(['بارانداز جنوب', 'گمرک شمال', 'سکوی غرب', 'انبار شرق'][edge], 256, 66)
    const tex = new T.CanvasTexture(c)
    tex.colorSpace = T.SRGBColorSpace
    const board = new T.Mesh(new T.PlaneGeometry(4.09, 0.8), new T.MeshBasicMaterial({ map: tex }))
    const pos = point(edge, 0, 14.86)
    board.position.set(pos.x, 1.06, pos.z)
    board.rotation.y = Math.PI + angle
    scene.add(board)
  }
  b.finish(scene)
  lit.finish(scene, unlit, false)
  const sun = new T.DirectionalLight(0xffdaae, 2.35)
  sun.position.set(-11, 16, 6)
  sun.castShadow = S.quality > 0
  Object.assign(sun.shadow.camera, { left: -21, right: 21, bottom: -21, top: 21, near: 1, far: 48 })
  sun.shadow.mapSize.set(1024, 1024)
  sun.shadow.normalBias = 0.026
  sun.shadow.bias = -0.00043
  scene.add(sun, new T.HemisphereLight(0xfff0de, 0xc3b4e1, 1.95))
  return sun
}

export function stage(host, self) {
  const canvas = host.querySelector('canvas'),
    renderer = new T.WebGLRenderer({ canvas, antialias: S.quality > 0, alpha: false })
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(43, 2, 0.07, 262)
  const sun = roofScene(scene, self.slot)
  renderer.shadowMap.enabled = S.quality > 0
  renderer.shadowMap.type = T.PCFShadowMap
  const speech = speechLayer(host)
  const radar = host.querySelector('#combatRadar').getContext('2d')
  function chart(state, me, yaw) {
    radar.clearRect(0, 0, 172, 172)
    radar.save()
    radar.translate(86, 86)
    radar.scale(5.15, 5.15)
    radar.strokeStyle = '#b8d5ed'
    radar.lineWidth = 0.25
    radar.strokeRect(-15, -15, 30, 30)
    for (const t of obstacles) {
      radar.fillStyle = t.kind === 'cargo' ? '#668596' : '#9b7955'
      radar.fillRect(t.x - t.w / 2, t.z - t.d / 2, t.w, t.d)
    }
    for (const actor of state.players) {
      if (!actor.hp || actor.id === me.id) continue
      radar.fillStyle = actor.blocked > state.start && actor.blocked > actor.at ? '#63efe6' : '#ff7161'
      radar.beginPath()
      radar.arc(actor.x, actor.z, 0.94, 0, TAU)
      radar.fill()
    }
    radar.translate(me.x, me.z)
    radar.rotate(yaw)
    radar.fillStyle = '#ffdc60'
    radar.beginPath()
    radar.moveTo(0, -2)
    radar.lineTo(1.38, 1.3)
    radar.lineTo(0, 0.71)
    radar.lineTo(-1.38, 1.3)
    radar.fill()
    radar.restore()
  }
  const actors = new Map(),
    fx = [],
    vec = new T.Vector3(),
    aim = new T.Vector3()
  let serial = 0,
    w,
    h
  function resize() {
    w = host.clientWidth
    h = host.clientHeight
    const ratio = Math.min(devicePixelRatio, [0.86, 1.24, 1.55][S.quality], 1400 / w)
    renderer.setDrawingBufferSize(w, h, ratio)
    camera.aspect = w / h
    camera.fov = Math.max(51, (Math.atan(0.85 / camera.aspect) * 360) / Math.PI)
    camera.updateProjectionMatrix()
  }
  resize()
  function ray(x, y) {
    return aim
      .set(x * 2 - 1, 1 - 2 * y, 0.5)
      .unproject(camera)
      .sub(camera.position)
      .normalize()
      .toArray()
  }
  // Server-confirmed shots only. Each slot is reused on the next event.
  const from = new T.Vector3(),
    to = new T.Vector3()
  function trace(shot, actor) {
    if (!actor.mesh.userData.tip) return
    actor.mesh.userData.tip.getWorldPosition(from)
    to.fromArray(shot.end)
    let slot = fx.find((v) => !v.blast.visible)
    if (!slot && fx.length >= [4, 8, 12][S.quality])
      slot = fx.reduce((a, b) => (a.born < b.born ? a : b))
    if (!slot) {
      const line = new T.Mesh(
        new T.BoxGeometry(0.012, 0.012, 1),
        new T.MeshBasicMaterial({ transparent: true, depthWrite: false }),
      )
      const blast = new T.Mesh(
        new T.OctahedronGeometry(0.15),
        new T.MeshBasicMaterial({ color: 0xffdd85 }),
      )
      const mark = new T.Mesh(
        new T.IcosahedronGeometry(0.13),
        new T.MeshBasicMaterial({ wireframe: true }),
      )
      slot = { line, blast, mark }
      scene.add(line, blast, mark)
      fx.push(slot)
    }
    const { line, blast, mark } = slot
    slot.born = performance.now()
    line.visible = shot.n % 2 === 0
    blast.visible = mark.visible = true
    line.material.color.setHex(actor.mine ? 0xffe387 : 0xff6a4c)
    line.position.lerpVectors(from, to, 0.5)
    line.scale.z = from.distanceTo(to) * 0.49
    line.lookAt(to)
    blast.position.copy(from)
    mark.position.copy(to)
    mark.material.color.setHex(shot.guard ? 0x53e6ee : 0xffc742)
    gunSound(shot.gun, actor.mine ? 1 : 0.48)
  }
  function render(state, now, dt, yaw, pitch, lead, move) {
    if (host.clientWidth !== w || host.clientHeight !== h) resize()
    const me = state.players.find((p) => p.id === self.id),
      look = { ...me }
    if (lead && me.hp && now >= state.start) moveActor(look, move[0], move[1], lead)
    const eye = cameraAt(look, yaw)
    camera.position.set(eye.x, eye.y, eye.z)
    camera.rotation.set(-pitch, -yaw, 0, 'YXZ')
    camera.updateMatrixWorld()
    chart(state, look, yaw)
    for (const p of state.players) {
      const mine = p.id === self.id
      if (!actors.has(p.id)) {
        const mesh = character(p.avatar, p.outfit)
        const tag = document.createElement('div')
        tag.className = 'roofName'
        tag.innerHTML = '<span></span><i></i>'
        tag.firstChild.textContent = playerName(p)
        tag.hidden = mine
        host.append(tag)
        const shield = new T.Mesh(
          new T.SphereGeometry(1.11, 14, 9),
          new T.MeshBasicMaterial({
            color: 0x76faff,
            transparent: true,
            opacity: 0.36,
            wireframe: true,
          }),
        )
        scene.add(mesh, shield)
        actors.set(p.id, {
          mesh,
          tag,
          mine,
          shield,
          x: p.x,
          z: p.z,
          shoot: 0,
          walk: 0,
          face: yawOf(p.slot),
        })
      }
      const a = actors.get(p.id),
        target = mine ? look : p,
        lerp = mine ? 1 : 1 - Math.exp(-dt * 18)
      const x = a.x + (target.x - a.x) * lerp,
        z = a.z + (target.z - a.z) * lerp
      const moved = Math.hypot(x - a.x, z - a.z)
      a.x = x
      a.z = z
      a.walk += moved * 3.6
      a.mesh.visible = !mine || eye.zoom > 0.28
      a.mesh.position.set(x, 0.03, z)
      if (now > a.shoot + 245) a.face = mine ? yaw : p.yaw
      a.inView = mine || clip(eye, x - eye.x, 1.6 - eye.y, z - eye.z, 1) >= 1
      a.shield.visible = a.mesh.visible && p.blocked > now && p.hp > 0
      a.shield.position.set(x, 1, z)
      a.mesh.rotation.set(0, -a.face, p.hp ? 0 : Math.min(1.56, (now - p.hurt) / 240), 'YXZ')
      if (!p.hp) a.mesh.position.y = 0.2
      const reload = p.refill ? clamp(1 - (p.refill - now) / guns[p.gun].reload, 0, 1) : 0
      a.mesh.userData.animate(
        a.walk,
        Math.min(0.71, (moved / dt) * 0.25),
        false,
        0,
        false,
        clamp((a.shoot + 150 - now) / 150, 0, 1),
        p.gun,
        0,
        0,
        p.hp ? 1 : 0,
        now / 1000,
        0,
        0,
        clamp((p.hurt + 220 - now) / 220, 0, 1),
        reload,
      )
      if (!mine) {
        vec.set(x, 2.13, z).project(camera)
        a.tag.style.left = ((vec.x + 1) * w) / 2 + 'px'
        a.tag.style.top = ((1 - vec.y) * h) / 2 + 'px'
        a.tag.hidden =
          !p.hp ||
          !a.inView ||
          vec.z < 0 ||
          vec.z > 1 ||
          Math.abs(vec.x) > 0.995 ||
          Math.abs(vec.y) > 0.96
        a.tag.lastChild.style.transform = 'scaleX(' + p.hp / 100 + ')'
        a.tag.classList.toggle('protected', a.shield.visible)
      }
    }
    for (const shot of state.shots) {
      if (shot.n <= serial) continue
      serial = shot.n
      const a = actors.get(shot.from)
      if (!a || now - shot.at > 1300) continue
      a.shoot = now
      const v = a.mesh.position
      a.face = Math.atan2(shot.end[0] - v.x, v.z - shot.end[2])
      trace(shot, a)
    }
    for (let i = fx.length - 1; i >= 0; i--) {
      const { line, blast, mark, born } = fx[i],
        age = (performance.now() - born) / 145
      if (!blast.visible) continue
      blast.scale.setScalar(Math.max(0, 1 - age * 1.6))
      mark.scale.setScalar(1 + age * 1.6)
      line.material.opacity = 1 - age
      if (age >= 1) line.visible = blast.visible = mark.visible = false
    }
    speech(camera, (id) => {
      const a = actors.get(id)
      return (
        a &&
        a.inView &&
        Math.hypot(a.x - me.x, a.z - me.z) <= 18 && {
          x: a.mesh.position.x,
          z: a.mesh.position.z,
          y: a.mine ? 2 : 2.86,
        }
      )
    })
    renderer.render(scene, camera)
  }
  function dispose() {
    sun.shadow.dispose()
    for (const { mesh, tag } of actors.values()) {
      tag.remove()
      disposeModel(mesh)
    }
    scene.traverse((m) => {
      if (m.geometry) m.geometry.dispose()
      if (m.material && m.material !== matte && m.material !== unlit) {
        m.material.map?.dispose()
        m.material.dispose()
      }
    })
    renderer.dispose()
    renderer.forceContextLoss()
  }
  return { render, dispose, ray }
}
