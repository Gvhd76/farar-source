import { dawnStage, readyPortrait } from './dawnStage'
import { gunSound } from './audio'
import { arms, weaponMesh } from './arms'
import * as T from 'three'
import { $, state as S, paints, icon, num, names, types } from './shared'
import { automobile, disposeModel, character, Batch } from './models'
import { vehicles, isBike, carList, bikeList } from './vehicles.js'

// The city is paused, so the showroom can reuse its WebGL context and vehicle meshes.
export function showroom(renderer, ui, resizeCity) {
  const canvas = renderer.domElement
  let selected = 7,
    bay,
    model,
    studio,
    camera,
    observer,
    frame,
    turn,
    angle,
    sky,
    dawn,
    heroCam,
    sun,
    bounce
  let room = 'garage',
    pose = false,
    picked = 0,
    lastDemo = -1000,
    preview = 0
  function open(id = 7, mode = 'garage') {
    room = mode
    pose = false
    preview = 0
    const fleet = room === 'garage'
    const tabs = fleet
      ? '<button data-act="inspect:7">' +
        icon('Car') +
        'ماشین</button><button data-act="inspect:9">' +
        icon('Motorbike') +
        'موتور</button>'
      : '<button data-act="studio:face">' +
        icon('UserRound') +
        'چهره</button><button data-act="studio:arms">' +
        icon('Crosshair') +
        'سلاح</button>'

    ui.modal(
      'showroom',
      (fleet ? 'نمایشگاه بهمن' : 'شخصیت و سلاح') +
        ' <small>' +
        icon('Coins') +
        num(S.wallet) +
        ' تومان</small>',
      '<div class="fleet"><aside><nav>' +
        tabs +
        '</nav><div id="catalog"></div></aside>' +
        '<section><div id="bay"><strong></strong><span>' +
        icon('RotateCcw') +
        ' برای چرخش بکش</span></div><div id="specs"></div><footer></footer></section></div>',
      'showroom',
    )
    bay = $('#bay')
    bay.append(canvas)
    studio = new T.Scene()
    camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 80)
    const backdrop = document.createElement('canvas')
    backdrop.width = 640
    backdrop.height = 320
    const ctx = backdrop.getContext('2d')
    const g = ctx.createLinearGradient(0, 0, 0, 320)
    for (const [at, color] of [
      [0, '#101f36'],
      [0.47, '#335671'],
      [0.59, '#254355'],
      [1, '#0e1a2a'],
    ])
      g.addColorStop(at, color)
    ctx.fillStyle = g
    ctx.fillRect(0, 0, 640, 320)
    for (let i = 0; i < 34; i++) {
      const x = i * 20,
        h = 20 + Math.abs(Math.sin(i * 12)) * 64
      ctx.fillStyle = '#192e4585'
      ctx.fillRect(x, 175 - h, 19, h)
      for (let j = 0; j < h - 10; j += 10) {
        ctx.fillStyle = (j + i) % 3 ? '#6195a236' : '#ffce7460'
        ctx.fillRect(x + 4, 181 - h + j, 4, 3)
      }
    }
    ctx.fillStyle = '#74f5d875'
    ctx.fillRect(0, 175, 640, 1)
    sky = new T.CanvasTexture(backdrop)
    sky.colorSpace = T.SRGBColorSpace
    studio.background = sky
    const key = new T.DirectionalLight(0xffeed9, 2.4),
      rim = new T.DirectionalLight(0x9addff, 2.1)
    key.position.set(1, 4, -3)
    rim.position.set(-3, 2, 1.3)
    sun = new T.DirectionalLight(0xffad23, 6.6)
    sun.position.set(1.1, 0.4, 0.89)
    bounce = new T.DirectionalLight(0x24dfff, 5.9)
    bounce.position.set(-1.3, 1, 1.22)
    studio.add(sun, bounce)
    studio.add(key, rim, new T.HemisphereLight(0xffffff, 0xacc5e4, 1.61))
    const floor = new T.Group()
    for (const [inner, outer, color, y] of [
      [0, 1, 0x243849, 0],
      [0.958, 0.967, 0x60d6c3, 0.002],
      [0.852, 0.857, 0x406474, 0.003],
    ]) {
      const disk = new T.Mesh(new T.RingGeometry(inner, outer, 72), new T.MeshBasicMaterial({ color }))
      disk.rotation.x = -Math.PI / 2
      disk.position.y = y
      floor.add(disk)
    }
    studio.add(floor)
    studio.userData.floor = floor
    observer = new ResizeObserver(schedule)
    observer.observe(bay)
    bay.onpointerdown = (e) => {
      bay.setPointerCapture(e.pointerId)
      turn = { x: e.clientX, y: e.clientY, angle, id: e.pointerId }
    }
    bay.onpointermove = (e) => {
      if (!turn || turn.id !== e.pointerId) return
      const shift = matchMedia('(orientation: portrait)').matches
        ? e.clientY - turn.y
        : e.clientX - turn.x
      angle = turn.angle + (shift * 5.6) / bay.clientWidth
      schedule()
    }
    bay.onlostpointercapture = () => {
      turn = null
    }
    if (fleet) choose(id)
    else inspect(room, S[room === 'face' ? 'avatar' : 'weapon'])
  }
  function schedule() {
    if (!frame && bay) frame = requestAnimationFrame(draw)
  }
  const faceId = () => (room === 'face' ? picked : S.avatar)
  function draw() {
    frame = 0
    if (!bay || !model) return
    const w = bay.clientWidth,
      h = bay.clientHeight
    if (!w || !h) return
    // Supersample even on a 1x screen. Only redraw when the model or angle changes.
    const dpr = Math.min(2, Math.sqrt(900000 / (w * h)))
    if (canvas.width !== Math.floor(w * dpr) || canvas.height !== Math.floor(h * dpr))
      renderer.setDrawingBufferSize(w, h, dpr)
    const fleet = room === 'garage',
      portrait = room === 'face',
      bike = isBike(selected),
      span = vehicles[selected].size[1]
    const size = fleet
      ? span * 1.35
      : pose
        ? 2.58
        : portrait
          ? 0.91
          : picked === 0
            ? 0.85
            : picked === 3
              ? 1.32
              : picked === 5
                ? 2.12
                : 1.75
    const height = Math.max(
      fleet
        ? bike
          ? 2.26
          : selected === 4
            ? 3.26
            : 2.91
        : pose
          ? faceId() === 6
            ? 2.52
            : 2.26
          : portrait
            ? picked === 6
              ? 1.29
              : 0.718
            : picked === 0
              ? 0.62
              : 0.87,
      (size * h) / w,
    )
    const target = fleet
      ? bike
        ? 0.76
        : selected === 4
          ? 0.86
          : 0.736
      : portrait || pose
        ? (pose ? (faceId() === 6 ? 1.19 : 1.027) : picked === 6 ? 1.782 : 1.755) * model.scale.x
        : picked === 0
          ? 0.05
          : 0.07
    const featured = portrait && !pose && picked === 6
    sun.visible = bounce.visible = portrait && !pose
    if (portrait && !pose) {
      dawn ||= dawnStage()
      dawn.repeat.x = Math.min(1, ((w / h) * 768) / 2048)
      dawn.offset.x = (1 - dawn.repeat.x) / 2
    }
    studio.background = portrait && !pose ? dawn : sky
    studio.userData.floor.visible = fleet
    camera.top = height / 2
    camera.bottom = -height / 2
    camera.right = ((w / h) * height) / 2
    camera.left = -camera.right
    camera.position.set(0, target + (fleet ? (bike ? 2.4 : 3.15) : portrait || pose ? 0.55 : 1.65), -11)
    camera.lookAt(0, target, 0)
    camera.updateProjectionMatrix()
    studio.userData.floor.scale.setScalar(span * (bike ? 0.81 : 0.664))
    if (pose) {
      const seconds = performance.now() / 1000
      const shot = preview === 4 ? Math.max(0, 1 - (seconds - lastDemo) * 5.5) : 0
      const reload = preview === 5 ? Math.min(1, (seconds - lastDemo) / 1.8) : 0
      model.userData.animate(
        seconds * (preview === 2 ? 12.5 : 9.8),
        [0, 0.63, 1, 0, 0, 0][preview],
        false,
        0,
        false,
        shot,
        portrait ? S.weapon : picked,
        0.028,
        0,
        preview >= 3 ? 1 : 0,
        seconds,
        0,
        0,
        0,
        reload,
      )
      if (preview === 1 || preview === 2 || shot > 0 || (preview === 5 && reload < 1)) schedule()
    }
    model.rotation.y = angle
    if (featured) {
      heroCam ||= new T.PerspectiveCamera(43, w / h, 0.05, 30)
      heroCam.aspect = w / h
      heroCam.position.set(0, 1.734, -1.89)
      heroCam.lookAt(0, 1.7, 0)
      heroCam.updateProjectionMatrix()
      readyPortrait(model)
    }
    renderer.render(studio, featured ? heroCam : camera)
  }
  function mood(n) {
    if (!bay || pose || room !== 'face' || !Number.isInteger(n) || n < 0 || n > 3) return
    model.userData.joints.neck.userData.expression(n)
    const specs = $('#specs')
    specs.className = 'demo'
    specs.innerHTML = ['عادی', 'لبخند', 'جدی', 'متعجب']
      .map(
        (name, i) =>
          '<button data-act="mood:' + i + '" aria-pressed="' + (i === n) + '">' + name + '</button>',
      )
      .join('')
    schedule()
  }
  function demo(n) {
    if (!pose || !bay) return
    preview = n
    if (n >= 4) lastDemo = performance.now() / 1000
    if (n === 4) {
      gunSound(room === 'face' ? S.weapon : picked)
    }
    const specs = $('#specs')
    specs.className = 'demo'
    specs.innerHTML = ['ایستاده', 'راه رفتن', 'دویدن', 'نشانه‌گیری', 'شلیک', 'بارگذاری']
      .map(
        (label, i) =>
          '<button data-act="demo:' + i + '" aria-pressed="' + (i === n) + '">' + label + '</button>',
      )
      .join('')
    schedule()
  }
  function inspect(tab, id, switchPose = false) {
    if (!bay || room === 'garage') return
    const face = tab === 'face'
    if (face ? !names[id] : !arms[id]) return
    if (room !== tab) pose = false
    if (switchPose) pose = !pose
    room = tab
    picked = id
    $('.fleet nav button:first-child').classList.toggle('chosen', face)
    $('.fleet nav button:last-child').classList.toggle('chosen', !face)
    const el = $('#catalog')
    el.innerHTML = (face ? names : arms.map((a) => a.name))
      .map((title, i) => {
        const active = face ? i === S.avatar : i === S.weapon
        const info = face
          ? i === 6
            ? 'جدید'
            : types[i % 3]
          : S.arms.includes(i)
            ? 'موجود'
            : num(arms[i].cost)
        return (
          '<button aria-pressed="' +
          (i === id) +
          '" data-act="detail:' +
          i +
          '"><span>' +
          title +
          '</span><small>' +
          (active ? icon('Check') : '') +
          info +
          '</small></button>'
        )
      })
      .join('')
    const marked = el.querySelector('[aria-pressed=true]')
    el.scrollTop = Math.max(0, marked.offsetTop - (el.clientHeight - marked.offsetHeight) / 2)
    $('#bay strong').textContent = face ? names[id] : arms[id].name
    const specs = $('#specs')
    specs.className = 'attributes'
    specs.innerHTML = face
      ? '<span>' +
        (id === 6 ? 'آذرخش' : types[id % 3]) +
        '</span><span>' +
        (pose ? 'در دست • ' + arms[S.weapon].name : 'نمای نزدیک') +
        '</span>'
      : '<span>' +
        arms[id].tag +
        ' • ' +
        num(arms[id].capacity) +
        ' تیر' +
        '</span><span>برد ' +
        num(arms[id].reach) +
        ' متر</span><span>قدرت ' +
        num(arms[id].power * arms[id].pellets) +
        '</span>'
    const price = face
      ? 'انتخاب ' + names[id]
      : S.arms.includes(id)
        ? 'انتخاب سلاح'
        : 'خرید • ' + num(arms[id].cost) + ' تومان'
    $('.fleet footer').innerHTML =
      ui.btn(
        (face ? 'wearFace:' : 'take:') + id,
        price,
        face ? 'Check' : S.arms.includes(id) ? 'Crosshair' : 'ShoppingBag',
        'gold',
      ) + ui.btn('pose', pose ? (face ? 'نمای چهره' : 'نمای سلاح') : 'نمای مسلح', 'UserRound')
    disposeModel(model)
    if (face || pose) {
      model = character(face ? id : S.avatar, face && id === 6 && S.avatar !== 6 ? 0 : S.outfit)
      if (pose) demo(switchPose ? 0 : preview)
      else mood(0)
      angle = pose ? 1.08 : picked === 6 ? 0.27 : 0.235
    } else {
      model = new T.Group()
      const gun = weaponMesh(Batch, id)
      gun.position.z = [0.127, 0.245, 0.238, 0.155, 0.237, 0.322][id]
      model.add(gun)
      angle = 1.34
    }
    studio.add(model)
    cancelAnimationFrame(frame)
    draw()
  }
  function choose(id) {
    if (!bay || !vehicles[id]) return
    const v = vehicles[id],
      bike = isBike(id),
      owned = S.owned.includes(id),
      list = bike ? bikeList : carList
    const catalog = $('#catalog')
    const scroll = bike === isBike(selected) ? catalog.scrollTop : 0
    selected = id
    $('.fleet nav button:first-child').classList.toggle('chosen', !bike)
    $('.fleet nav button:last-child').classList.toggle('chosen', bike)
    catalog.innerHTML = list
      .map((n) => {
        const owned = S.owned.includes(n)
        return (
          '<button aria-pressed="' +
          (n === id) +
          '" data-act="inspect:' +
          n +
          '"><span>' +
          vehicles[n].name +
          '</span><small>' +
          (owned ? icon('Check') + (n === S.vehicle ? 'فعلی' : 'خریده شده') : num(vehicles[n].price)) +
          '</small></button>'
        )
      })
      .join('')
    catalog.scrollTop = scroll
    const row = catalog.querySelector('[aria-pressed=true]')
    if (row.offsetTop < catalog.scrollTop) catalog.scrollTop = row.offsetTop
    if (row.offsetTop + row.offsetHeight > catalog.scrollTop + catalog.clientHeight)
      catalog.scrollTop = row.offsetTop + row.offsetHeight - catalog.clientHeight
    $('#bay strong').textContent = v.name
    $('#specs').innerHTML = [
      ['سرعت', v.top / 41, num(v.top * 3.6) + ' km/h'],
      ['شتاب', v.acc / 18],
      ['فرمان', v.turn / 2.93],
    ]
      .map(
        ([label, score, value]) =>
          '<div>' +
          label +
          '<small dir="ltr">' +
          (value || num(score * 100) + '٪') +
          '</small><i style="--v:' +
          score * 100 +
          '%"></i></div>',
      )
      .join('')
    $('.fleet footer').innerHTML =
      ui.btn(
        'buycar:' + id,
        owned ? 'سوار شو' : 'خرید • ' + num(v.price) + ' تومان',
        owned ? 'Play' : 'ShoppingBag',
        'gold',
      ) + ui.btn('trial:' + id, 'تست ۶۰ ثانیه‌ای', 'Gamepad2')
    disposeModel(model)
    model = automobile(id, paints[S.colors[id]], false, true)
    studio.add(model)
    angle = bike ? -1.07 : -0.86
    draw()
  }
  function unmount() {
    if (!bay) return
    cancelAnimationFrame(frame)
    frame = 0
    observer.disconnect()
    $('#stage').insertBefore(canvas, $('#home'))
    for (const disk of studio.userData.floor.children) disk.material.dispose()
    disposeModel(studio)
    sky.dispose()
    dawn?.dispose()
    dawn = heroCam = sun = bounce = null
    sky = observer = turn = model = bay = studio = camera = null
    resizeCity()
  }
  return {
    open,
    choose,
    studio: (tab) => open(7, tab),
    detail: (id) => inspect(room, id),
    mood,
    demo,
    pose: () => inspect(room, picked, true),
    unmount,
    get active() {
      return !!bay
    },
  }
}
