import { cinema } from './cinematic'
import { pixelBudget, nextScale } from './resolution'
import { footwork, nextBlow } from './boxing'
import { footfall, breathe } from './audio'
import { shotControl, dispersion } from './ballistics'
import { story } from './story'
import { speechLayer } from './speech'
import { crew } from './room'
import { groupGuide } from './friends'
import { eventRace, raceAI, playerProgress, settleRace, resetAtGate, brakeCurve } from './sprint'
import { cupColor, cupMenu, cupResult, cupScene, scoreboard } from './cup'
import { cabin, drivingLens } from './cabin'
import { raining } from './drive'
import { dialoguePortrait } from './dialogue'
import { fragments } from './fragments'
import { buildCircle } from './mehrad'
import { decide, evidence, siteOpen, reward } from './circle'
import { dispatch, stepPatrol, radio, nextEscape, pursuitLevel } from './patrol'
import { places } from './atlas'
import { newsroom } from './networkRoads'
import { newsDesk } from './newsDesk'
import { issue, assignment } from './report'
import { sanctuaries, deck, slope, playerHome } from './networkRoads'
import { homeMenu, atHome, eatHome, wearHome, sleepHome } from './home'
import { blows, insideRing, ring, mat } from './fighting'
import { vehicles, parking } from './vehicles.js'
import { showroom } from './showroom'
import { combat, clearPath } from './combat'
import { arms, refillCount } from './arms'
import { suspension, handling, tracks, steering, transmission } from './drive'
import { nextTurn } from './navigation'
import { carCover, collisions, insideVehicle } from './physics'
import * as T from 'three'
import {
  $,
  state as S,
  save,
  icon,
  people,
  names,
  roads,
  paints,
  cars,
  isBike,
  dist,
  toast,
  clamp,
  num,
  mixAngle,
  wrap,
} from './shared'
import { setCarRange, character, automobile, disposeModel, Batch, unlit, seatRider } from './models'
import { environment, buildCity } from './city'
import { inputs, drawMap } from './controls'
import { commerce } from './market'
import { party } from './network'
import { streets, marker } from './streets'
import { tone, drive, mechanism, crunch } from './audio'
const { sin, cos, hypot, PI } = Math
const approach = (a, b, step) => a + clamp(b - a, -step, step)
const closestLane = (n) => roads.reduce((a, b) => (Math.abs(a - n) < Math.abs(b - n) ? a : b))
function locate(mesh, p, y = 0.03) {
  mesh.position.set(p.x, y + deck(p.x, p.z), p.z)
  mesh.rotation.order = 'YXZ'
  mesh.rotation.x = mesh.userData.size ? slope(p.x, p.z, p.yaw) : 0
  mesh.rotation.y = -p.yaw
}
export async function createGame(ui) {
  await document.fonts.ready
  const renderer = new T.WebGLRenderer({
    canvas: $('#world'),
    antialias: S.quality > 0,
    powerPreference: 'high-performance',
    alpha: false,
  })
  renderer.outputColorSpace = T.SRGBColorSpace
  renderer.toneMapping = T.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.09
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(60, 1, 0.08, 740)
  const stage = $('#stage')
  const interior = cabin(renderer),
    hud = $('#hud')
  let viewMode = S.driveView,
    look = 0,
    tilt = 0,
    way = null
  const city = buildCity(scene),
    sky = environment(scene, camera, renderer),
    life = streets(scene, city.solid),
    online = party(scene, collision)
  const homeMark = marker('خ', '#7cf0b0')
  homeMark.position.set(playerHome.x, 5.15, playerHome.z)
  homeMark.scale.setScalar(1.32)
  scene.add(homeMark)
  const effects = cinema(renderer, scene)
  const paintSpeech = speechLayer(hud)
  const { modal, close, btn } = ui
  const p = { x: S.x, z: S.z, yaw: S.heading },
    parked = [],
    police = [],
    drones = []
  let contextLost = false,
    pendingResize = false
  let frameID,
    avatar,
    car,
    carModel,
    driving = false,
    speed = 0,
    active = false,
    t = 0,
    last = 0,
    checkpoint = 0,
    impact = 0,
    spin = 0,
    shake = 0,
    walking = 0,
    phase = 0
  let yaw = S.heading - 0.286,
    pitch = 0.139,
    spinTime = 0,
    height = 0,
    vy = 0,
    distance = [1, 1, 1.39, 0.75][viewMode],
    skid = 0,
    punch = 0,
    waitForRelease = false,
    lookAtNpc = -1,
    nearCar,
    tracked = S.tracked
  let smileUntil = 0,
    surprisedUntil = 0
  let wanted = S.wanted || 0,
    heat = 0,
    fine = 0,
    feet = 0,
    cooldown = 0,
    boarding = 0,
    renderScale = Infinity,
    budget = 1,
    screenWidth = 0,
    frames = 0,
    windowStart = 0,
    lastUI = 0
  const uiMoney = $('#money'),
    obj = $('#objective'),
    use = $('#use'),
    radar = $('#radar canvas'),
    clock = $('#clock'),
    meter = $('#speed')
  const controls = inputs(
    act,
    () => active,
    (dx, dy) => {
      if (inside()) {
        look = clamp(look + dx, -0.87, 0.87)
        tilt = clamp(tilt + dy, -0.16, 0.22)
        spinTime = t
        return
      }
      const rate = aiming() ? [0.39, 0.66, 0.95][S.aimRate] : [0.72, 1, 1.34][S.lookRate]
      yaw = wrap(yaw + dx * rate)
      pitch = clamp(pitch + dy * rate, aiming() || news.active ? -0.56 : -0.07, 1.04)
      spinTime = t
    },
  )
  const nextDrone = () =>
    drones.reduce((best, d) => (!best || dist(d, p) < dist(best, p) ? d : best), null)
  const tireFX = tracks(scene),
    debris = fragments(scene)
  let steer = 0,
    revLock = 0,
    braking = false,
    throttle = false,
    gear = 'N',
    rpm = 0,
    drivingZoom = 0,
    aimZoom = 0,
    boom = Infinity,
    sideRoom = 1
  const recoil = shotControl()
  const spread = () => dispersion(arms[S.weapon], aimZoom, gait, height > 0.065, recoil.s.heat)
  let rearView = false
  const springs = suspension()
  function resetDrive() {
    rearView = false
    look = tilt = 0
    springs.reset()
    spin = shake = steer = revLock = drivingZoom = rpm = 0
    throttle = braking = false
    gear = 'N'
  }
  let trial = null,
    inHouse = false,
    sliding = false
  let practice = null,
    combo = 0,
    guard = false,
    followUntil = 0,
    guardUntil = 0,
    queuedUntil = 0,
    hitAt = 0,
    punchStart = -1,
    fireQueue = 0,
    hitTextUntil = 0,
    hurt = 0,
    streak = 0,
    streakUntil = 0
  const hits = $('#hits'),
    stamina = $('#stamina')
  let boxer = footwork(),
    dodge = 0,
    duration = 0.315,
    landing = 0,
    turnLean = 0,
    hitStop = 0,
    guardWeight = 0
  let lastEnergy = -1,
    heavyImpact = false
  mat(scene)
  const canEquip = () => !practice && !trial && !boarding && (!driving || isBike(S.vehicle))
  let sights = false,
    lift = 0,
    gait = 0,
    lastShot = -5
  const carrying = () => S.drawn && canEquip()
  const aiming = () => sights && carrying()
  const inside = () =>
    driving &&
    viewMode === 1 &&
    !rearView &&
    (!isBike(currentVehicle()) || (!aiming() && t - lastShot > 0.46))
  const nextButton = $('#nextGun'),
    condition = $('#condition')
  const magazine = $('#magazine')
  let reloadLeft = 0,
    reloadTotal = 0,
    reloadEmpty = false,
    reloadClick = false,
    reloading = -1
  function refill() {
    if (reloadLeft || !carrying() || S.rounds[S.weapon] >= arms[S.weapon].capacity) return
    reloading = S.weapon
    reloadEmpty = !S.rounds[reloading] && reloading !== 2
    reloadClick = false
    reloadLeft = reloadTotal = arms[reloading].duration + (reloadEmpty ? 0.17 : 0)
    fireQueue = 0
    lastUI = 0
    mechanism(false)
  }
  function cycle(dt) {
    if (reloading !== S.weapon || !carrying() || punch > 0) reloadLeft = 0
    if (reloadLeft <= 0) return
    reloadLeft = Math.max(0, reloadLeft - dt)
    if (!reloadClick && reloadLeft <= reloadTotal * 0.29) {
      reloadClick = true
      mechanism(true)
    }
    if (!reloadLeft) {
      S.rounds[reloading] = refillCount(reloading, S.rounds[reloading])
      if (S.rounds[reloading] < arms[reloading].capacity) {
        reloadLeft = reloadTotal = arms[reloading].duration
        reloadClick = false
      }
      lastUI = 0
      if (reloadEmpty) mechanism(false)
      persist()
    }
  }
  function lower() {
    sights = false
    fireQueue = 0
    recoil.zero()
    pitch = clamp(pitch, -0.07, 1.04)
    lastShot = -5
    lastUI = 0
  }
  const drawButton = $('#draw')
  function drawWeapon(on) {
    S.drawn = on
    lastUI = 0
    if (!on) {
      reloadLeft = 0
      lower()
    }
    if (!driving && on) p.yaw = yaw
    if (!trial) persist()
  }

  const currentVehicle = () => trial?.id ?? S.vehicle
  const garage = showroom(renderer, ui, resize)
  const shop = commerce(ui, {
    showroom: garage.open,
    preparePurchase: stopForDelivery,
    deliver: swap,
    call,
    redress,
    startQuest,
    clearQuest,
    persist,
    nextDrone,
    drawWeapon,
  })
  const targetMesh = new T.Mesh(
    new T.TorusGeometry(1, 0.046, 6, 48),
    new T.MeshBasicMaterial({ color: 0xffc91b }),
  )
  const beam = new T.Mesh(
    new T.CylinderGeometry(0.085, 0.29, 5, 8),
    new T.MeshBasicMaterial({ color: 0xffd131, transparent: true, opacity: 0.58, depthWrite: false }),
  )
  scene.add(targetMesh, beam)
  const lampTarget = new T.Object3D(),
    lamp = new T.SpotLight(0xffdf9a, 180, 28, 0.48, 0.43, 1.4)
  lamp.target = lampTarget
  scene.add(lamp, lampTarget)
  for (let r of roads.slice(1, -1))
    for (let z of [-127, -25, 54, 123]) {
      const id = parking[parked.length],
        s = parked.length % 2 === 0 ? -1 : 1
      const auto = {
        x: r + s * 6.06,
        z,
        yaw: s > 0 ? 0 : PI,
        id,
        model: automobile(id, paints[vehicles[id].paint]),
      }
      scene.add(auto.model)
      locate(auto.model, auto)
      parked.push(auto)
    }
  const physics = collisions(city.solid, parked, life.traffic, police)
  const { blocked, vehicleBlocked, walkBlocked } = physics
  const news = newsDesk(scene, p)
  const speaker = dialoguePortrait(renderer)
  const circle = buildCircle(scene, p, life.civilians)
  function policeSees(a, b) {
    if (!driving && carCover(a, b, car, S.vehicle)) return false
    for (const v of parked) if (carCover(a, b, v, v.id)) return false
    return clearPath(physics.nearby, a, b)
  }
  const battle = combat(
    scene,
    physics,
    p,
    drones,
    stopDrone,
    injure,
    life.civilians,
    () => [...parked, ...life.traffic, ...police, ...(driving ? [] : [{ ...car, model: carModel }])],
    policeSees,
    ranOver,
  )
  const cases = story(ui, battle, p, persist, (index) => {
    tracked = index
    lastUI = 0
  })
  function settings() {
    renderScale = Infinity
    resize()
  }
  function resize() {
    if (garage.active) return
    pendingResize = false
    // Measure before the portrait fallback transform, in gameplay coordinates.
    const { clientWidth: width, clientHeight: height } = stage
    if (!width || !height) return
    camera.aspect = width / height
    camera.fov = 60
    camera.updateProjectionMatrix()
    screenWidth = width
    budget = pixelBudget(S.quality, width, height, devicePixelRatio)
    renderScale = Math.min(renderScale, budget)
    const ratio = renderScale
    const buffer = renderer.domElement
    if (buffer.width === Math.floor(width * ratio) && buffer.height === Math.floor(height * ratio))
      return
    renderer.setDrawingBufferSize(width, height, ratio)
    if (!active && car && !contextLost && !buffer.hidden && !renderer.getContext().isContextLost())
      renderer.render(scene, camera)
  }
  // Changing the backing buffer clears its pixels. While playing, apply a new
  // size in the same frame as the next draw, even when the phone rotates.
  new ResizeObserver(() => {
    if (active) pendingResize = true
    else resize()
  }).observe(stage)
  function redress() {
    disposeModel(avatar)
    avatar = character(S.avatar, S.outfit)
    scene.add(avatar)
  }
  function installCar(auto) {
    resetDrive()
    disposeModel(carModel)
    car = { ...auto }
    if (!S.theft) {
      if (isBike(S.vehicle)) S.lastBike = S.vehicle
      else S.lastCar = S.vehicle
    }
    carModel = automobile(S.vehicle, paints[S.theft?.paint ?? S.colors[S.vehicle]], false, true)
    locate(carModel, car)
    carModel.userData.deform?.(S.damage, S.dents)
    carModel.userData.deformed = !!S.damage
    scene.add(carModel)
    if (!driving) controls.layout(false)
  }
  function returnPersonal() {
    if (!S.theft) return
    S.vehicle = S.theft.original
    S.theft = null
  }
  function call(silent = false) {
    if (driving) {
      speed = 0
      if (!exitCar()) return
    } else if (boarding > 0) {
      Object.assign(p, physics.exitSpot(car, S.vehicle) ?? { x: 10, z: 25 })
    }
    returnPersonal()
    boarding = 0
    const horizontal = Math.abs(p.x - closestLane(p.x)) > Math.abs(p.z - closestLane(p.z))
    const coord = horizontal ? p.z : p.x,
      lane = closestLane(coord)
    const side = coord >= lane ? 1 : -1
    for (const s of [side, -side]) {
      for (const offset of [0, 5, -5, 9, -9, 14, -14, 20, -20]) {
        const x = horizontal ? p.x + offset : lane + s * 5.7
        const z = horizontal ? lane + s * 5.7 : p.z + offset
        const yaw = horizontal ? (s * PI) / 2 : s > 0 ? 0 : PI
        if (
          insideVehicle(p.x, p.z, { x, z, yaw }, S.vehicle, 0.8) ||
          vehicleBlocked(x, z, yaw, S.vehicle)
        )
          continue
        installCar({ x, z, yaw })
        if (!silent) toast(cars[S.vehicle] + ' کنار خیابون آماده‌ست')
        return
      }
    }
    // A guaranteed clear parking bay near the initial spawn.
    installCar({ x: 6.11, z: 23.36, yaw: 0 })
    if (!silent) toast('وسیله کنار میدان پارک شد')
  }
  function stopForDelivery() {
    if (boarding > 0) return toast('صبر کن تا سوار بشی')
    if (driving && Math.abs(speed) > 3) return toast('اول توقف کن')
    return !driving || exitCar()
  }
  function swap(id) {
    if (!stopForDelivery()) return
    returnPersonal()
    S.vehicle = id ?? (isBike(S.vehicle) ? S.lastCar : S.lastBike)
    call(true)
    if (dist(car, p) < 12) {
      lower()
      boarding = 0.32
      spinTime = -5
      vy = height = 0
      tone(222, 0.33, 0.31, 'triangle', 460)
      toast(cars[S.vehicle] + ' آماده‌ست', 1400)
    } else toast(cars[S.vehicle] + ' رو روی نقشه پیدا کن')
    persist()
    close()
  }
  // A test drive temporarily borrows the controls and camera, never the saved inventory.
  function beginTrial(id, race = null) {
    if ((!garage.active && !race) || !vehicles[id] || trial || practice) return
    if (battle.district.active) return toast('اول از درگیری محله دور شو')
    if (battle.gang.active) return toast('اول از گروه شاهین دور شو')
    if (S.mission || wanted) return toast('اول مأموریت یا تعقیب رو تموم کن')
    if (boarding || height || Math.abs(speed) > 3) return toast('اول توقف کن')
    if (race && S.report.step === 1) return toast('اول سایه رو به مقصد برسون')
    let start = race ? { x: race.start.x, z: race.start.z, yaw: race.start.yaw } : null
    if (!race)
      for (const z of [58, 42, 30, 18, -20, -42, -63]) {
        if (!vehicleBlocked(3, z, 0, id)) {
          start = { x: 3, z, yaw: 0 }
          break
        }
      }
    if (!start) return toast('مسیر تست شلوغه، کمی بعد امتحان کن')
    lower()
    resetCombo()
    trial = {
      id,
      race,
      left: 60,
      player: { ...p },
      car,
      carModel,
      yaw,
      pitch,
      distance,
      viewMode,
      driving,
      hour: S.hour,
    }
    resetDrive()
    carModel.visible = false
    car = start
    Object.assign(p, car)
    if (race) {
      trial.traffic = life.traffic.splice(0)
      trial.parked = parked.splice(0)
      for (const a of trial.traffic) a.m.visible = false
      for (const a of trial.parked) a.model.visible = false
      trial.track = cupScene(scene, race)
      life.traffic.push(race.rival)
      hud.classList.add('racing')
      tone(420, 0.14, 0.18)
    }
    carModel = automobile(id, race ? cupColor : paints[S.colors[id]], false, true)
    locate(carModel, car)
    scene.add(carModel)
    speed = height = vy = skid = walking = 0
    yaw = race ? p.yaw : -0.16
    pitch = race ? 0.184 : 0.139
    spinTime = t
    distance = [1, 1, 1.39, 0.75][viewMode]
    driving = true
    controls.layout(true, id)
    close()
    if (race) {
      const reset = $('[data-key="enter"]')
      reset.innerHTML = icon('RotateCcw')
      reset.setAttribute('aria-label', 'بازگشت به آخرین دروازه')
      return
    }
    toast('تست رایگان • برای برگشت دکمهٔ خروج رو بزن', 2300)
  }
  function finishTrial(outcome) {
    if (!trial) return
    const old = trial
    trial = null
    disposeModel(carModel)
    car = old.car
    resetDrive()
    carModel = old.carModel
    carModel.visible = true
    Object.assign(p, old.player)
    yaw = old.yaw
    pitch = old.pitch
    viewMode = old.viewMode
    distance = old.distance
    driving = old.driving
    speed = height = vy = skid = 0
    S.hour = old.hour
    spinTime = t
    controls.layout(driving)
    if (old.race) {
      hud.classList.remove('racing', 'cockpit')
      old.track.remove()
      parked.push(...old.parked)
      life.traffic.splice(0, life.traffic.length, ...old.traffic)
      if (outcome === 'restart') return startCup()
      if (outcome === 'finish' || outcome === 'timeout') {
        const result = outcome === 'finish' ? settleRace(old.race, S.cup) : null
        if (result) S.wallet += result.prize
        persist()
        tone(result?.won ? 660 : 330, 0.38, 0.2, 'triangle', result?.won ? 1260 : 182)
        cupResult(ui, old.race, result)
      } else {
        close()
        toast('به شهر برگشتی')
      }
      return
    }
    garage.open(old.id)
  }
  function startCup() {
    const race = eventRace(S.cup)
    beginTrial(race.id, race)
  }
  function returnToGate(r) {
    if (r.countdown > 0 || r.recovery > 0) return
    const reset = resetAtGate(r)
    Object.assign(p, { x: reset.x, z: reset.z, yaw: reset.yaw })
    Object.assign(car, p)
    resetDrive()
    skid = speed = 0
    yaw = p.yaw
    pitch = 0.139
    spinTime = t
    locate(carModel, car)
    lastUI = 0
  }
  function updateCup(r, dt) {
    if (r.countdown > 0) {
      const before = Math.ceil(r.countdown)
      r.countdown = Math.max(0, r.countdown - dt)
      if (Math.ceil(r.countdown) !== before) tone(r.countdown ? 420 : 880, 0.17, 0.19)
    } else {
      r.elapsed += dt
      r.recovery = Math.max(0, r.recovery - dt)
      raceAI(r, p, dt)
      if (playerProgress(r, p)) {
        if (r.step === r.course.gates.length) return finishTrial('finish')
        tone(598, 0.098, 0.14, 'sine', 922)
        lastUI = 0
      }
      if (r.elapsed >= r.limit) return finishTrial('timeout')
      r.stationary = Math.abs(speed) < 0.5 ? r.stationary + dt : 0
    }
    trial.track.update(p)
  }
  function persist() {
    if (trial || practice) return
    // Saving during the boarding animation must never leave the player inside a solid car.
    const seated = driving || boarding > 0
    const location = seated ? car : p
    S.x = location.x
    S.z = location.z
    S.heading = wrap(location.yaw)
    S.car = { x: car.x, z: car.z, yaw: wrap(car.yaw) }
    S.riding = seated
    S.wanted = wanted
    S.tracked = tracked
    save()
  }
  async function enter() {
    const firstFrame = !car
    inHouse = false
    settings()
    redress()
    if (!car) {
      if (S.car) installCar(S.car)
      else installCar({ x: 6.11, z: 23.36, yaw: 0 })
      for (let i = parked.length - 1; i >= 0; i--) {
        if (dist(parked[i], car) < 2.7) {
          disposeModel(parked[i].model)
          parked.splice(i, 1)
        }
      }
      driving = !!S.riding
      if (vehicleBlocked(car.x, car.z, car.yaw, S.vehicle, true)) {
        driving = false
        call(true)
      }
      if (!driving && walkBlocked(p.x, p.z, car, S.vehicle)) {
        // Older versions could save an overlap with a door, parked vehicle or tree.
        const safe = insideVehicle(p.x, p.z, car, S.vehicle) && physics.exitSpot(car, S.vehicle)
        Object.assign(p, safe || { x: 10, z: 25 })
        if (walkBlocked(p.x, p.z, car, S.vehicle)) call(true)
      }
      if (wanted) {
        const stars = wanted
        wanted = 0
        for (let i = 0; i < stars; i++) {
          heat = -5
          heatUp()
        }
      }
      if (S.mission) startQuest(S.mission.id, true)
    }
    controls.layout(driving)
    paintHUD()
    if (firstFrame) {
      life.update(0, t, p, driving ? null : car)
      view(0)
      await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)))
    }
  }
  function resume() {
    inHouse = false
    if (contextLost) {
      modal(
        'gpu',
        'توقف تصویر',
        '<p>مرورگر تصویر سه‌بعدی رو متوقف کرده. در حال بازیابی بازی…</p>' +
          btn('reload', 'بارگذاری دوباره', 'RotateCcw'),
      )
      return
    }
    if (document.hidden) {
      ui.show('pause')
      return
    }
    if (!active) {
      active = true
      lastUI = 0
      last = performance.now()
      windowStart = last
      frames = 0
      frameID = requestAnimationFrame(step)
    }
  }
  function pause() {
    stopLens()
    active = false
    fireQueue = queuedUntil = 0
    cancelAnimationFrame(frameID)
    controls.release()
    drive(null)
    if (car) persist()
  }
  addEventListener('pagehide', pause)
  addEventListener('pagehide', effects.reset)
  addEventListener('pageshow', (e) => {
    if (e.persisted && !$('#hud').hidden && $('#overlay').hidden) ui.show('pause')
  })
  renderer.domElement.addEventListener('webglcontextlost', (event) => {
    event.preventDefault()
    effects.reset()
    contextLost = true
    pause()
    if (!$('#hud').hidden) resume()
  })
  renderer.domElement.addEventListener('webglcontextrestored', () => {
    contextLost = false
    renderer.shadowMap.needsUpdate = true
    if (!$('#hud').hidden) {
      resize()
      renderer.render(scene, camera)
      ui.show('pause')
      toast('تصویر بازی برگشت. برای ادامه بزن روی «ادامه بازی»')
    }
  })
  function clearQuest() {
    // A held shot from the drone round must not start a street pursuit on payout.
    waitForRelease = true
    while (drones.length) disposeModel(drones.pop().model)
    tracked = -1
  }
  function startQuest(id, restore = false) {
    clearQuest()
    if (id === 3) {
      lower()
      S.drawn = true
      for (let i = 0; i < 3; i++) {
        if (S.mission.defeated.includes(i)) continue
        const m = new T.Group(),
          b = new Batch(),
          light = new Batch()
        b.ball(0x42435c, 0, 0, 0, 0.94, 0.59, 0.78)
        for (let s of [-1, 1]) b.part('round', 0x773f82, 0.518 * s, 0.145, 0, 0.494, 0.112, 0.495)
        light.box(0x29f8f2, 0, 0, 0.332, 0.51, 0.099, 0.071)
        b.finish(m)
        light.finish(m, unlit, false)
        scene.add(m)
        drones.push({ id: i, x: -6.4, z: -14 - i * 5.4, model: m })
      }
    }
    if (!restore && (id === 1 || id === 2)) {
      returnPersonal()
      if (id === 1 && isBike(S.vehicle)) S.vehicle = S.lastCar
      call(true)
    }
  }
  function stopDrone(drone) {
    if (S.mission?.id !== 3 || !drones.includes(drone)) return
    drones.splice(drones.indexOf(drone), 1)
    disposeModel(drone.model)
    S.mission.defeated.push(drone.id)
    S.mission.step++
    if (S.mission.step < 3) persist()
    tone(990, 0.32, 0.35)
  }
  function resetCombo() {
    boxer = footwork()
    dodge = hitStop = guardWeight = landing = 0
    heavyImpact = false
    stamina.hidden = true
    guard = false
    punchStart = -1
    combo =
      punch =
      hitAt =
      followUntil =
      guardUntil =
      queuedUntil =
      cooldown =
      streak =
      streakUntil =
      hurt =
      hitTextUntil =
        0
    hits.hidden = true
  }
  function feedback(label, success = true) {
    hits.hidden = false
    hits.textContent = label
    hits.classList.toggle('success', success)
    hitTextUntil = t + 0.64
  }
  function startSpar() {
    if (battle.district.active) return toast('اول از درگیری محله دور شو')
    if (battle.gang.active) return toast('اول از گروه شاهین دور شو')
    if (practice || trial || S.mission || wanted) return toast('بعد از پایان مأموریت و تعقیب تمرین کن')
    if (boarding || height || Math.abs(speed) > 2) return toast('اول توقف کن')
    persist()
    resetCombo()
    lower()
    practice = {
      player: { ...p },
      camera: [yaw, pitch, distance],
      driving,
      hour: S.hour,
      hp: 100,
      foe: battle.practice(),
      remaining: 45,
    }
    driving = false
    speed = walking = height = vy = gait = lift = aimZoom = 0
    p.x = ring.x
    p.z = ring.z + 1.6
    p.yaw = 0
    yaw = -1.108
    pitch = 0.266
    distance = 1
    $('#hud').classList.add('boxing')
    controls.layout(false)
    close()
    feedback('سپر + حرکت به طرفین برای جاخالی')
    hitTextUntil = t + 2.2
  }
  function finishSpar(result) {
    if (!practice) return
    const saved = practice
    practice = null
    battle.clear()
    resetCombo()
    Object.assign(p, saved.player)
    yaw = saved.camera[0]
    pitch = saved.camera[1]
    distance = saved.camera[2]
    S.hour = saved.hour
    driving = saved.driving
    walking = gait = height = vy = 0
    controls.layout(driving)
    $('#hud').classList.remove('boxing')
    lastUI = 0
    if (!result) return close()
    modal(
      'result',
      result,
      '<p>تمرین تموم شد. سلامت و موجودی بازی اصلی حفظ شد.</p>' +
        btn('spar', 'تمرین دوباره', 'RotateCcw', 'gold') +
        btn('back', 'برگشت به شهر', 'Play'),
    )
  }
  function startBlow(tapped) {
    if (trial || driving || boarding || height > 0.12 || boxer.s.slip > 0.06) return
    if (t < cooldown) {
      if (tapped && cooldown - t < 0.24) queuedUntil = cooldown + 0.1
      return
    }
    if (aiming()) lower()
    fireQueue = 0
    guard = false
    const input = controls.get()
    combo = nextBlow(
      input,
      combo,
      t < followUntil && (!practice || dist(p, practice.foe) < 2.57),
      boxer.s.held,
    )
    const move = blows[combo]
    punchStart = t
    punch = 1
    const fatigue = boxer.pay(move.cost)
    duration = move.duration * fatigue
    hitAt = t + move.contact * fatigue
    cooldown = t + duration
    followUntil = cooldown + 0.42
    guardUntil = cooldown + 0.47
    queuedUntil = 0
    p.yaw = faceRival()
  }
  function faceRival() {
    return practice ? Math.atan2(practice.foe.x - p.x, p.z - practice.foe.z) : yaw
  }
  function attack(melee, tapped = false) {
    if (melee) return startBlow(tapped)
    if (trial || practice || boarding > 0 || (driving && !isBike(S.vehicle))) return
    if (reloadLeft) {
      if (!tapped || S.weapon !== 2 || !S.rounds[2] || t < cooldown) return
      reloadLeft = 0
    }
    if (!S.rounds[S.weapon]) {
      if (!S.drawn) drawWeapon(true)
      refill()
      return
    }
    if (t < cooldown) {
      if (tapped && cooldown - t < 0.15) fireQueue = cooldown + 0.1
      return
    }
    const interval = arms[S.weapon].interval
    const weapon = arms[S.weapon]
    const late = !tapped && t - lastShot < interval + 0.088 ? Math.min(0.047, t - cooldown) : 0
    cooldown = t + interval - late
    fireQueue = 0
    if (!S.drawn) drawWeapon(true)
    guard = false
    guardWeight = guardUntil = hitAt = queuedUntil = punch = 0
    punchStart = -1
    lastShot = t
    lift = 1
    spinTime = t
    aimPose()
    placeCamera()
    liftCamera()
    life.frighten(p)
    const hit = battle.attack(false, avatar, yaw, driving, height, camera, 0, false, spread())
    S.rounds[S.weapon]--
    if (!S.rounds[S.weapon]) refill()
    lastUI = 0
    recoil.fire(weapon, aimZoom, S.stabilizer)
    shake = Math.max(shake, weapon.cameraKick)
    if ((hit || S.mission?.id !== 3) && (!wanted || t - heat > 8)) heatUp()
  }
  function contact() {
    hitAt = 0
    if (driving || boarding || height > 0.35) return
    const landed = battle.attack(true, avatar, p.yaw, false, height, camera, combo, !!practice)
    if (!landed) {
      followUntil = 0
      streak = 0
    }
    if (landed) {
      if (combo === 5) heavyImpact = true
      shake = Math.max(shake, combo === 5 ? 0.33 : blows[combo].hook ? 0.22 : 0.105)
      if (!practice) life.frighten(p, 3)
      streak = t < streakUntil ? streak + 1 : 1
      streakUntil = t + 0.82
      feedback(blows[combo].name + (streak > 1 ? '  × ' + num(streak) : ''))
      if (!practice && (!wanted || t - heat > 8)) heatUp()
    }
  }
  function injure(amount) {
    if (inHouse) return
    hurt = 1
    if (practice) {
      practice.hp = Math.max(0, practice.hp - amount)
      lastUI = 0
      feedback('ضربه خوردی', false)
      return
    }
    S.health = Math.max(0, S.health - amount)
    lastUI = 0
    tone(98, 0.29, 0.29, 'sawtooth', 31)
    if (!S.health) {
      stopLens()
      // A medical bill replaces the arrest fine when the player is defeated.
      const fee = Math.min(10000, S.wallet)
      S.wallet -= fee
      S.health = 100
      endPursuit()
      resetCombo()
      lower()
      S.drawn = false
      const door = people.find((n) => n.kind === 'health').door
      p.x = door.x + door.sign * 2.83
      p.z = door.z
      p.yaw = yaw = (door.sign * PI) / 2
      pitch = 0.119
      distance = 1
      walking = gait = punch = height = vy = skid = boarding = lift = 0
      driving = sliding = false
      call(true)
      controls.layout(false)
      persist()
      toast('بیمارستان مهر • ' + (fee ? 'هزینهٔ درمان ' + num(fee) + ' تومان' : 'درمان رایگان'), 4100)
    }
  }
  function exitCar() {
    if (!driving) return
    if (Math.abs(speed) > 3) return toast('اول توقف کن')
    const spot = physics.exitSpot(car, S.vehicle)
    if (!spot) {
      toast('جای کافی برای پیاده شدن نیست. کمی جابه‌جا شو')
      return false
    }
    if (!isBike(S.vehicle)) carModel.userData.roll(0)
    if (S.report.step === 1 && atWall() && !isBike(S.vehicle) && !unsafe()) {
      S.report.step = 2
      toast('سایه • جلوی دیوار بیا و دوربین خبری رو باز کن.', 2500)
    }
    resetDrive()
    Object.assign(p, spot)
    carModel.rotation.z = avatar.rotation.z = 0
    height = vy = speed = skid = 0
    driving = false
    controls.layout(false)
    lastUI = 0
    tone(132, 0.23, 0.26)
    persist()
    return true
  }
  function board() {
    if (driving) return exitCar()
    if (boarding > 0) return
    scan()
    if (!nearCar) return toast('به ماشین نزدیک‌تر شو')
    if (nearCar !== car) {
      const idx = nearCar.id
      if (isBike(idx) && !S.owned.includes(idx)) return toast(cars[idx] + ' برای فروشه. به بهمن سر بزن')
      const theft = nearCar.traffic || !isBike(idx)
      returnPersonal()
      if (theft)
        S.theft = { original: S.vehicle, damage: 0, paint: nearCar.paint ?? vehicles[idx].paint }
      S.vehicle = idx
      installCar({ x: nearCar.x, z: nearCar.z, yaw: nearCar.yaw })
      if (nearCar.traffic) life.removeCar(nearCar)
      else {
        parked.splice(parked.indexOf(nearCar), 1)
        disposeModel(nearCar.model)
      }
      if (theft) {
        life.frighten(p, 3.8)
        heatUp()
        toast('سرقت ' + cars[idx] + ' • برای برگشت به وسیلهٔ خودت «فراخوان» رو بزن', 3200)
      }
    }
    lower()
    resetCombo()
    boarding = 0.32
    spinTime = -5
    vy = height = 0
    tone(140, 0.33, 0.32, 'triangle', 310)
  }
  function nearby(r) {
    let i = -1
    people.forEach((v, j) => {
      if (life.merchants[j].dead) return
      const d = Math.min(dist(p, v), v.door ? dist(p, v.door) : 1e5)
      if (d < r) {
        r = d
        i = j
      }
    })
    return i
  }
  function canService() {
    return driving && !trial && S.damage > 0 && Math.abs(speed) < 1.9 && dist(p, people[7]) < 9
  }
  function scan() {
    lookAtNpc = driving || boarding ? -1 : nearby(4.12)
    nearCar = dist(p, car) < 5.4 ? car : null
    for (const pool of [parked, life.traffic])
      for (const a of pool) {
        const d = dist(p, a)
        if (d < 3.45 && (!nearCar || d < dist(p, nearCar)) && (!a.traffic || a.speed < 0.35)) nearCar = a
      }
  }
  function destination() {
    return trial || practice ? null : shop.destination() || cases.goal() || places[tracked]
  }
  function map() {
    modal(
      'map',
      'نقشهٔ تهران',
      '<div class="mapBody"><canvas width="840" height="840" id="cityMap"></canvas><div class="mapList">' +
        places
          .map((v, i) => ({ v, i }))
          .filter(({ v }) => {
            if (v === newsroom[1] && !S.report.step) return false
            const i = sanctuaries.indexOf(v)
            return i < 0 || siteOpen(S.circle, i)
          })
          .sort(
            (a, b) =>
              Number(!!b.v.role) - Number(!!a.v.role) ||
              Number(b.i >= people.length) - Number(a.i >= people.length),
          )
          .map(({ v, i }) =>
            btn(
              'route:' + i,
              num(i + 1) + '　' + v.place,
              '',
              i === tracked ? 'gold' : '',
              num(dist(p, v)) + ' م',
            ),
          )
          .join('') +
        '</div></div>' +
        (S.mission ? shop.ongoing() : tracked >= 0 ? btn('route:-1', 'پاک کردن مسیر', 'X') : ''),
      'mapPanel',
    )
    drawMap(
      $('#cityMap'),
      p,
      p.yaw,
      driving ? null : car,
      destination(),
      [...police, ...battle.foes.filter((f) => !f.dead && !f.seated)],
      online.peers,
      true,
      wanted ? channel.report : null,
    )
  }
  const deskIndex = places.indexOf(newsroom[0])
  const nearDesk = () => dist(p, newsroom[0]) < 10.25
  const atWall = () => dist(p, newsroom[1]) < 16.8
  const unsafe = () => !!wanted || battle.gang.active || battle.district.active
  const canRide = () => driving && !isBike(S.vehicle) && Math.abs(speed) < 1.65
  function reportAction() {
    if (trial || practice || boarding || unsafe()) return ''
    return assignment(S.report, nearDesk(), atWall(), driving, isBike(S.vehicle), speed)
  }
  function houseScreen(msg) {
    modal('home', 'خانهٔ من', homeMenu(btn), 'cafe')
    if (msg) toast(msg, 2200)
  }
  function openHouse() {
    if (driving || boarding || trial || practice) return
    inHouse = true
    lower()
    houseScreen()
  }
  function houseAct(a, b) {
    if (!inHouse) return
    switch (a) {
      case 'eat':
        houseScreen(eatHome(+b))
        persist()
        break
      case 'wear':
        redress()
        houseScreen(wearHome(+b))
        persist()
        break
      case 'sleep':
        speed = 0
        endPursuit()
        houseScreen(sleepHome())
        persist()
        break
      case 'save':
        persist()
        toast('بازی ذخیره شد', 2000)
        break
      case 'exit':
        close()
        toast('از خانه بیرون اومدی')
        break
    }
  }
  function stopLens() {
    if (!news.active) return
    news.lens(false)
    pitch = 0.135
    controls.release()
    lastUI = 0
  }
  function reportWindow() {
    const q = S.report
    modal(
      'press',
      'آخرین تیتر',
      news.story(
        btn,
        canRide(),
        q.step > 1 ? atWall() && !driving : nearDesk(),
        unsafe(),
        deskIndex + Number(q.step > 0),
      ),
      'pressPanel',
    )
    if (q.step < 3 || $('.speaker')) speaker(3, unsafe() ? 3 : q.step > 0 ? 1 : 0)
  }
  function stopForReport() {
    if (!canRide() || !atWall() || S.report.step !== 1 || unsafe()) return
    if (!exitCar()) return
    if (!S.mission) tracked = deskIndex + 1
    persist()
    toast('سایه • از سمت خیابون عکس بگیر. حدود ۶ متر از دیوار فاصله بگیر.', 3400)
  }
  function startLens() {
    if (!atWall() || driving || unsafe() || ![2, 3].includes(S.report.step)) return
    if (!$('#overlay').hidden) close()
    drawWeapon(false)
    controls.release()
    resetCombo()
    yaw = Math.atan2(newsroom[1].x - p.x, p.z - newsroom[1].z)
    pitch = -0.05
    news.lens(true)
    $('#toast').hidden = true
  }
  function shutter() {
    if (!news.active || !news.ready || unsafe()) return
    placeCamera()
    news.focus(camera)
    if (!news.ready) return
    renderer.render(scene, camera)
    news.capture(renderer.domElement)
    S.report.step = 3
    stopLens()
    tone(1154, 0.093, 0.13, 'triangle', 112)
    persist()
    reportWindow()
  }
  function act(action, a, b) {
    if (news.active) {
      if (action === 'shutter' || action === 'use') shutter()
      else if (action === 'endLens') stopLens()
      return
    }
    if (practice) {
      if (action === 'finishSpar') return finishSpar()
      if (!['hit', 'guard', 'jump'].includes(action)) return
    }
    if (trial) {
      if (trial.race) {
        if (['enter', 'rejoin'].includes(action)) return returnToGate(trial.race)
        if (action === 'restartCup') return finishTrial('restart')
        if (action === 'map') return ui.show('pause')
      }
      if (['enter', 'finishTrial'].includes(action)) return finishTrial()
      if (!['horn', 'camera'].includes(action)) return
    }
    if (!trial && !practice && cases.action(action, a, driving)) return
    switch (action) {
      case 'startCup':
        return startCup()
      case 'course':
      case 'mount':
      case 'assist':
        if (action === 'course') S.cup.course = +a === 1 ? 1 : 0
        if (action === 'mount') S.cup.bike = +a === 1
        if (action === 'assist') S.cup.assist = !S.cup.assist
        save()
        return cupMenu(ui, S.cup)
      case 'cup':
        return cupMenu(ui, S.cup)
      case 'press':
        return reportWindow()
      case 'pickup':
        if (S.report.step || unsafe() || !nearDesk() || !canRide()) return
        S.report.step = 1
        news.board()
        if (!S.mission) tracked = deskIndex + 1
        persist()
        close()
        toast('سایه • بریم غرب شهر. کنار دیوار خورشید نگه دار.', 3000)
        return
      case 'pressCam':
        return startLens()
      case 'publish': {
        const pay = issue(S.report, S.circle, a)
        if (!pay) return
        S.wallet += pay
        S.count++
        smileUntil = t + 5
        if (newsroom.includes(places[tracked])) tracked = -1
        persist()
        reportWindow()
        return
      }
      case 'mehrad':
        modal('mehrad', 'حلقهٔ خورشید', circle.dossier(btn, !driving, places.indexOf(sanctuaries[0])), '')
        return speaker(0, S.circle.clues === 3 ? 2 : S.circle.history === 'assist' ? 1 : 0)
      case 'safeTalk':
      case 'witness': {
        const site = circle.contacts.near()
        if (!site || driving || boarding) return
        if (action === 'safeTalk') drawWeapon(false)
        modal(
          'witness',
          'صفحهٔ گمشده',
          circle.contacts.story(site, btn, places.indexOf(sanctuaries[0]), carrying()),
          '',
        )
        return speaker(site, carrying() ? 3 : site === 2 || S.circle.clues > site ? 1 : 0)
      }
      case 'evidence': {
        const site = circle.contacts.near()
        if (!site || driving || boarding || carrying()) return
        const msg = evidence(S.circle, site, a)
        if (!msg) return
        if (!S.mission) tracked = places.indexOf(sanctuaries[0]) + (S.circle.clues % 3)
        persist()
        close()
        toast(msg, 2900)
        return
      }
      case 'circle': {
        if (!circle.near() || driving) return
        let msg = decide(S.circle, a)
        if (msg) {
          if (a === 'listen' && !S.mission) tracked = places.indexOf(sanctuaries[0]) + 1
          if (S.circle.state === 'defeated' && S.circle.ending === 'peace') {
            S.wallet += reward(S.circle)
            smileUntil = t + 5
            msg = 'حلقه منحل شد • ' + num(reward(S.circle)) + ' تومان پاداش'
          }
          if (S.circle.state === 'defeated' && sanctuaries.includes(places[tracked])) tracked = -1
          persist()
          close()
          toast(msg, 2800)
        }
        return
      }
      case 'shahin':
        return modal(
          'shahin',
          'پروندهٔ شاهین',
          battle.gang.dossier() +
            (battle.gang.active
              ? btn('back', 'برگشت به شهر', 'Play', 'gold')
              : btn('challenge', 'دعوت به رویارویی', 'Flame', 'gold')),
          '',
        )
      case 'challenge':
        if (S.mission || wanted || boarding) return toast('بعد از پایان مأموریت و تعقیب امتحان کن')
        close()
        if (!battle.gang.start()) toast('برای رویارویی به خیابون نزدیک‌تر شو')
        return
      case 'spar':
        return startSpar()
      case 'studio':
        return garage.studio(a)
      case 'detail':
        return garage.detail(+a)
      case 'mood':
        return garage.mood(+a)
      case 'demo':
        return garage.demo(+a)
      case 'pose':
        return garage.pose()
      case 'wearFace':
        if (+a === 6 && S.avatar !== 6) S.outfit = 0
        S.avatar = +a
        redress()
        persist()
        return close()
      case 'aim':
        if (!canEquip()) return
        if (aiming()) lower()
        else {
          if (!S.drawn) drawWeapon(true)
          sights = true
          spinTime = t
          lastUI = 0
        }
        return
      case 'magazine':
        return refill()
      case 'nextGun':
        if (!canEquip()) return
        if (S.arms.length < 2) return garage.studio('arms')
        return act('selectArm', S.arms[(S.arms.indexOf(S.weapon) + 1) % S.arms.length])
      case 'draw':
        if (canEquip()) drawWeapon(!S.drawn)
        return
      case 'selectArm':
        if (!canEquip()) return
        if (!S.arms.includes(+a)) return toast('این سلاح رو از اسلحه‌خانه بخر')
        if (S.weapon !== +a) {
          reloadLeft = 0
          recoil.zero()
        }
        S.weapon = +a
        fireQueue = 0
        return drawWeapon(true)
      case 'garage':
        return garage.open()
      case 'inspect':
        return garage.choose(+a)
      case 'trial':
        return beginTrial(+a)
      case 'route':
        if (S.book.job) return act('chapters')
        if (S.mission) return toast('اول مأموریت فعلی رو تمام یا لغو کن')
        tracked = +a
        persist()
        close()
        break
      case 'swap':
        swap()
        break
      case 'call':
        call()
        persist()
        close()
        break
      case 'rescue':
        lower()
        p.x = 10
        p.z = 25
        p.yaw = 0
        yaw = -0.286
        pitch = 0.139
        speed = height = vy = skid = boarding = 0
        driving = false
        call(true)
        controls.layout(false)
        if (wanted) penalty()
        else battle.clear()
        persist()
        close()
        break
      case 'map':
        map()
        break
      case 'house':
        return houseAct(a, b)
      case 'use':
        if (boarding > 0) return
        if (!driving && atHome(p)) return openHouse()
        if (cases.nearby(driving)) return cases.use(driving, speed)
        if (reportAction()) {
          if (S.report.step === 1) return stopForReport()
          if (S.report.step === 2) return startLens()
          return reportWindow()
        }
        if (!driving && circle.near()) return act('mehrad')
        if (!driving && circle.contacts.near()) return act('witness')
        if (canService()) return shop.open(7, true)
        scan()
        if (lookAtNpc >= 0) shop.open(lookAtNpc)
        else board()
        break
      case 'enter':
        board()
        break
      case 'horn':
        if (driving) {
          tone(310, 0.39, 0.2, 'square')
          tone(395, 0.43, 0.13, 'square')
        }
        break
      case 'camera':
        if (driving) {
          viewMode = (viewMode + 1) % 4
          distance = [1, 1, 1.39, 0.75][viewMode]
          yaw = p.yaw
          look = tilt = 0
          pitch = 0.139
          spinTime = -10
          lastUI = 0
          if (!trial) {
            S.driveView = viewMode
            persist()
          }
          toast(
            [
              'نمای سوم‌شخص',
              isBike(currentVehicle()) ? 'دید موتورسوار' : 'پشت فرمان',
              'دوربین دور',
              'دوربین نزدیک',
            ][viewMode],
            1050,
          )
        }
        break
      case 'shoot':
        waitForRelease = false
        attack(false, true)
        break
      case 'hit':
        waitForRelease = false
        attack(true, true)
        break
      case 'jump':
        if (!driving && height <= 0.01 && boarding === 0) {
          vy = 5.94
          tone(248, 0.18, 0.13, 'sine', 480)
        }
        break
      default:
        shop.act(action, a)
    }
  }
  function penalty() {
    const cost = Math.min(S.wallet, wanted * 5500)
    S.wallet -= cost
    endPursuit()
    if (S.theft) {
      speed = 0
      driving = false
      boarding = 0
      controls.layout(false)
      call(true)
    }
    toast('توقف پلیس • جریمه ' + num(cost) + ' تومان')
  }
  function endPursuit() {
    wanted = 0
    backupAt = 0
    speed = 0
    fine = 0
    for (let cop of police) disposeModel(cop.m)
    police.length = 0
    battle.clear()
    waitForRelease = true
    lastUI = 0
  }
  const channel = radio()
  let scanAt = 0,
    backupAt = 0
  function heatUp() {
    channel.sight(p, t)
    if (wanted && t - heat < 1.6) return
    heat = t
    wanted = Math.min(6, wanted + 1)
    if (wanted === 6 && !S.bounty) {
      S.bounty = true
      persist()
    }
    if (police.length < pursuitLevel(wanted).units && t >= backupAt) {
      if (dispatch(scene, physics, police, p, yaw)) backupAt = t + pursuitLevel(wanted).backupDelay
    }
    lastUI = 0
    toast(
      wanted === 6
        ? 'شش ستاره • جایزه‌بگیرها برای همیشه دنبالتن'
        : 'تحت تعقیب • ' + num(wanted) + ' ستاره',
      wanted === 6 ? 3600 : 1350,
    )
  }
  function chase(dt) {
    if (!wanted || inHouse) return
    const rank = pursuitLevel(wanted)
    if (t >= scanAt) {
      channel.scan(p, t, police, battle.foes, policeSees, wanted)
      scanAt = t + rank.radioDelay
    }
    const last = channel.report
    if (t - lastShot < 0.16 && !last.visible) channel.sight(p, t)
    // A unit can occasionally lose its departure bay to passing traffic.
    for (let i = police.length - 1; i >= 0; i--) {
      const c = police[i]
      const spent = c.crew.filter((a) => a?.dead).length === 2
      const stranded = c.age > 14 && dist(c, last) > 112
      c.lostTime = spent ? (c.lostTime || 0) + dt : 0
      if (
        c.lostTime > 10 - wanted * 0.75 ||
        stranded ||
        (police.length > rank.units && dist(c, p) > 42)
      ) {
        battle.retire(c)
        disposeModel(c.m)
        police.splice(i, 1)
      }
    }
    // Respond to a confirmed report. Do not send new units to the hidden player's coordinates.
    if (police.length < rank.units && t >= backupAt) {
      const c = dispatch(scene, physics, police, last, yaw, p)
      backupAt = t + (c ? rank.backupDelay : 1.2)
    }
    for (const c of police) {
      stepPatrol(c, last, dt, wanted, physics, police, t)
      if (c.redriving) {
        c.redriving = false
        if (c.unit === 0) toast('گشت دوباره راه افتاد', 1650)
      }
    }
    let arrest = Infinity
    for (const a of battle.foes)
      if (!a.dead && !a.gang) {
        const d = dist(a, p)
        if (
          a.role === 'police' &&
          !a.seated &&
          !a.squad?.recall &&
          !a.exit &&
          d < 3.15 &&
          policeSees(a, p)
        )
          arrest = Math.min(arrest, d)
      }

    if (arrest < 3.15 && Math.abs(speed) < 2.8 && walking < 0.1 && t - lastShot > 1.3 && !punch)
      fine += dt
    else fine = 0
    if (fine > 3.3) {
      penalty()
      persist()
      return
    }
    if (nextEscape(last, t, heat, wanted) <= 0) {
      heat = t - 8
      wanted--
      if (!wanted) {
        backupAt = 0
        for (let c of police) disposeModel(c.m)
        police.length = 0
        battle.clearPolice()
        waitForRelease = true
        persist()
        toast('از تعقیب پلیس خارج شدی')
      }
    }
  }
  // Running over a pedestrian uses the same heat and police reaction as other violence.
  function ranOver(victim, id, force) {
    if (trial || practice) return
    const strength = clamp(force / 26, 0.2, 0.86)
    shake = Math.max(shake, strength * 0.7)
    crunch(strength)
    speed *= 0.74
    life.frighten(p, 4.4)
    if (!wanted || t - heat > 1.6) heatUp()
    toast(
      (victim.role ? 'زیر گرفتی! ' + victim.name + ' زمین خورد' : 'زیر گرفتی! رهگذر زمین خورد') +
        ' • تحت تعقیب',
      2100,
    )
    persist()
  }
  function collision(x, z) {
    if (practice) return !insideRing(x, z) || Math.hypot(practice.foe.x - x, practice.foe.z - z) < 0.88
    return driving ? vehicleBlocked(x, z, p.yaw, currentVehicle()) : walkBlocked(x, z, car, S.vehicle)
  }
  function motion(dt) {
    cycle(dt)
    const k = controls.get()
    const oldX = p.x,
      oldZ = p.z,
      oldYaw = p.yaw,
      oldWalking = walking
    landing *= Math.exp(-dt * 12)
    const race = trial?.race
    if (race) {
      if (race.countdown > 0 || race.recovery > 0) {
        k.y = k.x = 0
        k.brake = false
      } else if (
        race.assist &&
        !k.brake &&
        k.y >= 0 &&
        speed > brakeCurve(race.course, race.progress, race.bike ? 12.6 : 10.7, 99, 10) + 0.35
      ) {
        k.y = -1
      }
    }
    if (news.active) {
      k.fire = k.melee = k.guard = k.run = false
    }
    rearView = driving && !!k.rear && !aiming() && !k.fire
    sliding = false
    let dx = 0,
      dz = 0
    hurt = Math.max(0, hurt - dt * 5.7)
    if (!hits.hidden && t > hitTextUntil) hits.hidden = true
    punch = Math.max(0, 1 - (t - punchStart) / duration)
    dodge = boxer.step(
      dt,
      k,
      !driving && !boarding && !trial && !news.active && !height && !punch && !k.fire,
    )
    const energy = Math.ceil(boxer.s.energy)
    const hideEnergy = driving || !!trial || energy >= 100
    if (stamina.hidden !== hideEnergy) stamina.hidden = hideEnergy
    if (energy !== lastEnergy) {
      stamina.setAttribute('aria-valuenow', String(energy))
      stamina.firstElementChild.style.transform = 'scaleX(' + energy / 100 + ')'
      stamina.classList.toggle('low', energy < 24)
      lastEnergy = energy
    }
    if (energy < 23 && !boxer.s.breath && !driving) {
      breathe()
      boxer.s.breath = 2
    }
    if (hitAt && t >= hitAt) contact()
    guard = !!k.guard && !driving && !boarding && !trial && !height && !punch && !k.fire
    if (guard && aiming()) lower()
    guardWeight = approach(guardWeight, guard || punch || (!aiming() && t < guardUntil) ? 1 : 0, dt * 9)
    if (!k.fire && !k.melee) waitForRelease = false
    if (!waitForRelease) {
      if (((k.fire && arms[S.weapon].automatic) || fireQueue > t) && !practice) attack(false)
      else if (k.melee || queuedUntil > t) startBlow(false)
    }
    if (boarding > 0) {
      p.x += (car.x - p.x) * Math.min(1, dt / boarding)
      p.z += (car.z - p.z) * Math.min(1, dt / boarding)
      boarding = Math.max(0, boarding - dt)
      if (!boarding) {
        driving = true
        Object.assign(p, car)
        controls.layout(true)
        lastUI = 0
        persist()
      }
      return
    }
    if (driving) {
      const id = currentVehicle(),
        spec = vehicles[id],
        top = spec.top * (trial ? 1 : 1 - S.damage * 0.004),
        before = speed
      // Reduce full-lock sensitivity on fast straight roads, retaining low-speed lock and drift authority.
      const highSpeed = clamp((Math.abs(speed) - 13) / 20, 0, 1)
      const authority = spec.bike || k.brake ? 1 : 1 - highSpeed * 0.23
      steer = steering(steer, k.x * authority, speed, spec.bike, dt, [0.73, 1.12, 1.57][S.steerRate])
      if (k.y >= 0) revLock = 0
      else if (speed > 0) revLock = 0.32
      else revLock = Math.max(0, revLock - dt)
      braking = k.brake || (k.y < 0 && speed >= 0) || (k.y > 0 && speed < 0)
      throttle = !braking && !!k.y
      const response = handling(
        spec,
        speed,
        skid,
        { x: steer, y: speed === 0 && revLock ? 0 : k.y, brake: k.brake },
        top,
        dt,
        raining(S.weather, S.hour),
      )
      speed = response.speed
      const accel = (speed - before) / dt
      if (!spec.bike) springs.step(dt, accel, response.turn * speed, id === 4)
      const nextYaw = wrap(p.yaw + (response.turn + spin) * dt)
      spin *= Math.exp(-dt * 5.1)
      if (nextYaw === p.yaw || !vehicleBlocked(p.x, p.z, nextYaw, id)) {
        p.yaw = nextYaw
        skid = response.slip
      } else skid *= 0.65
      sliding = response.sliding
      dx = sin(p.yaw - skid) * speed
      dz = -cos(p.yaw - skid) * speed
      if (inside()) {
        if (!k.looking && t - spinTime > 0.42) {
          look *= Math.exp(-dt * 7)
          tilt *= Math.exp(-dt * 7)
        }
        yaw = wrap(p.yaw + look)
      } else if (!k.looking && !aiming() && t - spinTime > 0.97)
        yaw = mixAngle(
          yaw,
          p.yaw - skid * 0.48 + response.turn * (0.046 + 0.049 * highSpeed),
          1 - Math.exp(-dt * (sliding ? 6.1 : 8.7)),
        )
      walking = 0
    } else {
      const mag = Math.min(1, hypot(k.x, k.y))
      const boxing = guard || punch > 0 || !!practice
      if (boxing) p.yaw = faceRival()
      walking = mag * (guard ? 0.328 : boxing ? 0.54 : aiming() ? 0.435 : k.run ? 1 : 0.63)
      if (mag > 0.105) {
        const a = yaw + Math.atan2(k.x, k.y),
          v = mag * (guard ? 1.98 : boxing ? 3.16 : aiming() ? 2.92 : k.run ? 8.21 : 4.08)
        p.yaw = aiming() || boxing ? faceRival() : wrap(mixAngle(p.yaw, a, Math.min(1, dt * 13)))
        dx = sin(a) * v
        dz = -cos(a) * v
      }
      if (dodge) {
        dx = cos(p.yaw) * dodge * 5.85
        dz = sin(p.yaw) * dodge * 5.85
      }
      if (punch > 0.62) {
        const lunge = ((blows[combo].hook ? 1.825 : 1.55) * blows[combo].duration) / duration
        dx += sin(p.yaw) * lunge
        dz -= cos(p.yaw) * lunge
      }
      vy -= dt * 16
      height = Math.max(0, height + dt * vy)
      if (!height) {
        if (vy < -2.6) landing = Math.min(1, -vy / 5)
        vy = 0
      }
    }
    const steps = Math.ceil(Math.max(1, (hypot(dx, dz) * dt) / 0.42))
    for (let n = 0; n < steps; n++) {
      const x = p.x + (dx * dt) / steps,
        z = p.z + (dz * dt) / steps
      if (!collision(x, z)) {
        p.x = x
        p.z = z
        continue
      }
      if (driving && collision(p.x, p.z) && !vehicleBlocked(x, z, p.yaw, currentVehicle(), true)) {
        // Only ignore moving traffic when escaping an overlap. Never bypass a wall.
        p.x = x
        p.z = z
        continue
      }
      if (driving) {
        const hit = physics.impactAt(x, z, p.yaw, currentVehicle(), dx, dz)
        if (t > impact && hit.impact > 2.6) {
          impact = t + 0.54
          const strength = clamp(hit.impact / 23, 0.17, 1)
          crunch(strength)
          if (hit.impact > 6) debris.spawn(p, vehicles[currentVehicle()].size, hit)
          spin = hit.spin
          shake = strength
          if (hit.cost > 0) surprisedUntil = t + 2
          if (!isBike(currentVehicle())) springs.strike(hit)
          if (hit.other?.traffic) {
            hit.other.speed = 0
            hit.other.stall = 0.5 + strength
          }
          if (!trial && hit.cost) {
            life.frighten(p, 2.1)
            if (S.report.step === 1 && !isBike(S.vehicle) && S.report.impacts < 3) {
              S.report.impacts++
              toast(
                'سایه • آروم‌تر برو! پاداش رانندگی ' + num((3 - S.report.impacts) * 3000) + ' تومان',
                2350,
              )
            }
            S.damage = Math.min(100, S.damage + hit.cost)
            if (!isBike(S.vehicle)) {
              S.dents.push([hit.u, hit.v, hit.cost])
              if (S.dents.length > 5) S.dents.shift()
              carModel.userData.deform?.(S.damage, S.dents)
              carModel.userData.deformed = true
            }
            lastUI = 0
            persist()
          }
        }
        speed = hit.speed
        skid = hit.slip
        const tx = dx - hit.nx * (dx * hit.nx + dz * hit.nz),
          tz = dz - hit.nz * (dx * hit.nx + dz * hit.nz)
        const px = p.x + (tx * dt) / steps,
          pz = p.z + (tz * dt) / steps
        if (!collision(px, pz)) {
          p.x = px
          p.z = pz
        }
        sliding = false
        break
      }
      if (!collision(x, p.z)) p.x = x
      if (!collision(p.x, z)) p.z = z
    }
    if (!driving && !boarding) {
      const meters = hypot(p.x - oldX, p.z - oldZ),
        velocity = meters / dt
      turnLean += (clamp(wrap(p.yaw - oldYaw) / dt, -5, 5) * 0.032 - turnLean) * (1 - Math.exp(-dt * 11))
      if (velocity < 0.15) {
        if (oldWalking > 0.44) landing = Math.max(landing, 0.34)
        walking = 0
      }
      if (!height && meters > 0.0001) {
        phase += (meters * Math.PI) / (1.14 + 0.59 * clamp((velocity - 4) / 4, 0, 1))
        if (phase > feet) {
          feet = phase + Math.PI
          footfall(Math.abs(p.x - 40) < 26 && Math.abs(p.z + 40) < 26, velocity > 5)
        }
      }
    }
    if (driving) {
      Object.assign(car, p)
      locate(carModel, car)
      const transmissionState = transmission(vehicles[currentVehicle()], speed)
      gear = transmissionState.gear
      rpm = transmissionState.rpm
      if (isBike(currentVehicle())) {
        const lean = clamp(-skid * Math.abs(speed) * 0.4, -0.44, 0.44)
        carModel.userData.roll(speed * dt, approach(carModel.rotation.z, lean, dt * 1.9))
      } else
        carModel.userData.roll(
          speed * dt,
          steer,
          k.brake || (k.y < 0 && speed >= 0) || (k.y > 0 && speed < 0),
          speed < -0.1,
          springs.pitch,
          springs.roll,
          sliding && k.brake,
          springs.hazard,
        )
    }
  }
  function aimPose() {
    if (!driving && (aiming() || t - lastShot < 0.18)) p.yaw = yaw
    const riding = driving && isBike(currentVehicle())
    avatar.visible = !driving || riding
    if (avatar.visible) {
      if (riding) {
        seatRider(avatar, p, carModel.rotation.z, currentVehicle())
        avatar.position.y += deck(p.x, p.z)
        avatar.rotation.x = carModel.rotation.x
      } else {
        locate(avatar, p, height + 0.035)
        avatar.rotation.z = 0
      }
      avatar.userData.joints.neck.userData.expression(
        aiming() || punch || guard || hurt ? 2 : t < surprisedUntil ? 3 : t < smileUntil ? 1 : 0,
      )
      avatar.userData.animate(
        phase,
        gait,
        height > 0.04,
        punch,
        riding,
        battle.firing,
        carrying() ? S.weapon : -1,
        pitch - 0.115 - recoil.s.y,
        riding ? wrap(p.yaw - yaw) * lift : 0,
        lift,
        t,
        combo,
        punch ? 1 : aiming() ? 0 : guardWeight,
        hurt,
        reloadLeft ? 1 - reloadLeft / reloadTotal : 0,
        { reloadEmpty, sway: arms[S.weapon].sway, landing, turnLean, dodge },
      )
    }
  }
  function liftCamera() {
    const base = deck(p.x, p.z)
    camera.position.y += base
    if (!aiming() && driving && base > 0) camera.rotation.x += slope(p.x, p.z, yaw) * 0.59
    camera.position.y = Math.max(camera.position.y, deck(camera.position.x, camera.position.z) + 0.49)
    return base
  }
  function cameraBlocked(x, z) {
    for (const r of physics.nearby(x, z)) {
      if (r.h > 3 && x > r.l - 0.13 && x < r.r + 0.13 && z > r.t - 0.13 && z < r.b + 0.13) return true
    }
    return false
  }
  function placeCamera() {
    if (news.active) {
      avatar.visible = false
      camera.position.set(p.x, 1.63, p.z)
      camera.rotation.set(-pitch, -yaw, 0, 'YXZ')
      return
    }
    if (inside()) {
      const { height, side } = drivingLens(currentVehicle())
      const bike = isBike(currentVehicle())
      const nudge = bike ? 0.23 : 0.12
      const lean = bike ? carModel.rotation.z * 0.58 : 0
      camera.position.set(
        p.x + cos(p.yaw) * side + sin(p.yaw) * nudge,
        height + springs.pitch * 0.16,
        p.z + sin(p.yaw) * side - cos(p.yaw) * nudge,
      )
      camera.rotation.set(
        -0.074 - tilt + springs.pitch * 0.42,
        -p.yaw - look,
        lean + springs.roll * 0.38,
        'YXZ',
      )
      return
    }
    const camYaw = rearView && driving && !aiming() ? p.yaw + PI : yaw
    const riding = driving && isBike(currentVehicle()),
      shoulder = aiming()
    const blend = aimZoom * aimZoom * (3 - 2 * aimZoom)
    const free = driving
      ? (riding ? 5.14 : 6.37 + 0.62 * drivingZoom) * distance
      : practice
        ? Math.max(3.21, 2.38 + dist(p, practice.foe) * 0.596)
        : 4.76
    const d = free + ((riding ? 3.2 * distance : 2.55) - free) * blend
    let offset = blend * (riding ? 0.86 : 0.635) + (carrying() && !riding ? 0.48 * (1 - blend) : 0)
    // Test the lateral part of the shoulder rig as well as the boom.
    if (!practice && offset > 0) {
      const rightX = cos(camYaw),
        rightZ = sin(camYaw)
      for (let i = 0; i < offset; i += 0.12) {
        const edge = Math.min(offset, i + 0.12)
        if (cameraBlocked(p.x + rightX * edge, p.z + rightZ * edge)) {
          sideRoom = Math.min(sideRoom, i)
          break
        }
      }
      offset = Math.min(offset, sideRoom)
    }
    const cx = practice ? (p.x + practice.foe.x) * 0.5 : p.x + cos(camYaw) * offset,
      cz = practice ? (p.z + practice.foe.z) * 0.5 : p.z + sin(camYaw) * offset
    let back = d,
      ay = (driving ? 1.18 : 1.25) + height * 0.54
    let vx = -sin(camYaw),
      vz = cos(camYaw)
    for (let i = 0.14; i < d; i += 0.23) {
      const x = cx + vx * i,
        z = cz + vz * i
      if (cameraBlocked(x, z)) {
        back = Math.max(0.075, i - 0.26)
        break
      }
    }
    if (practice) {
      const h = 1.09 + Math.max(0.32, back * Math.tan(Math.min(0.67, pitch))) + (d - back) * 1.12
      camera.position.set(cx + vx * back, h, cz + vz * back)
      camera.lookAt(cx, 1.091, cz)
      return
    }
    // Clamp immediately on obstruction, ease the return at the simulation rate.
    if (back < d) boom = Math.min(boom, back)
    back = Math.min(back, boom)
    const theta = pitch - 0.115 - recoil.s.y
    const normal = ay + back * Math.tan(pitch + (driving ? 0.087 + 0.021 * drivingZoom : 0))
    const sight = 1.595 + height + (riding ? 0.38 : 0) + back * Math.tan(theta)
    const normalTheta = Math.atan2(
      normal - ay - (driving ? (riding ? 0.36 : 0.075) : 0.105),
      back + 0.95,
    )
    camera.position.set(
      cx + vx * back,
      Math.max(0.35, normal + (sight - normal) * blend),
      cz + vz * back,
    )
    camera.rotation.set(
      -normalTheta * (1 - blend) - theta * blend + recoil.s.y * (1 - blend),
      -camYaw - recoil.s.x,
      0,
      'YXZ',
    )
    if (back < 1.19 - 0.61 * blend) avatar.visible = false
    if (shoulder) return
    if (driving && back < 2.8) {
      camera.position.y = Math.max(2.42, camera.position.y)
      camera.lookAt(p.x - vx * 3, 1.04, p.z - vz * 3)
    }
  }
  function view(dt) {
    if (pendingResize) resize()
    sideRoom = Math.min(1, sideRoom + dt * 2.7)
    if (Number.isFinite(boom)) boom = boom > 10 ? Infinity : boom + dt * 6.8
    if (!canEquip()) sights = false
    drivingZoom +=
      ((driving ? Math.min(1, Math.abs(speed) / 32) : 0) - drivingZoom) * (1 - Math.exp(-dt * 5.7))
    aimZoom = approach(aimZoom, aiming() ? 1 : 0, dt * 6.66)

    const fov = inside()
      ? 64 + drivingZoom * 6
      : 60 +
        drivingZoom * 6.35 * (1 - aimZoom) -
        aimZoom * (S.weapon === 2 ? 5 : S.weapon === 5 ? 23 : 9)
    if (Math.abs(fov - camera.fov) > 0.025) {
      camera.fov = fov
      camera.updateProjectionMatrix()
    }
    const raised = aiming() || t - lastShot < 0.16
    lift = approach(lift, raised ? 1 : 0, dt * 6.8)
    gait = approach(gait, driving || boarding ? 0 : walking, dt * 5.7)
    aimPose()
    placeCamera()
    const base = liftCamera()
    if (!trial && !S.damage && carModel.userData.deformed) {
      carModel.userData.deform?.(0)
      carModel.userData.deformed = false
    }
    if (shake > 0.001) {
      shake *= Math.exp(-dt * 6.4)
      const amplitude = [0, 0.58, 1][S.shakeLevel]
      camera.rotation.z += amplitude * shake * 0.034 * sin(t * 34)
      camera.rotation.x += amplitude * shake * 0.021 * cos(t * 42)
    }
    const riding = driving && isBike(currentVehicle())
    // Keep the near plane out of walkers when the camera trails along a busy pavement.
    life.avoidCamera(camera.position)
    news.avoidCamera(camera.position)
    city.clearView(camera.position, p)
    const dest = destination(),
      race = S.mission?.id === 2
    targetMesh.visible = !news.active && !!dest && S.mission?.id !== 3
    beam.visible = !!dest && !race
    if (dest) {
      targetMesh.rotation.x = race ? 0 : PI / 2
      targetMesh.rotation.y = race ? -Math.atan2(dest.x - p.x, p.z - dest.z) : 0
      targetMesh.position.set(dest.x, deck(dest.x, dest.z) + (race ? 1.39 : 0.088), dest.z)
      targetMesh.scale.setScalar((race ? 4.7 : 1.38) + 0.083 * sin(t * 4))
      beam.position.set(dest.x, 4.52 + deck(dest.x, dest.z), dest.z)
      beam.visible = !news.active && !race && S.mission?.id !== 3 && dist(p, dest) > 14
    }
    for (const d of drones) {
      d.model.position.set(d.x, 1.68 + 0.21 * sin(t * 3 + d.z), d.z)
      d.model.rotation.y = t * 1.6
    }
    const hour = sky(p, dt, t)
    const wet = raining(S.weather, S.hour)
    if (city.asphalt.userData.wet !== wet || city.asphalt.userData.quality !== S.quality) {
      city.asphalt.userData.quality = S.quality
      city.asphalt.userData.wet = wet
      city.asphalt.color.set(wet ? 0x99a9c5 : 0xffffff)
      city.asphalt.roughness = wet ? 0.69 : 0.89
    }
    city.lanterns.visible = hour > 17.55 || hour < 6.45 || wet
    if (city.lanterns.visible && (t - lastUI > 0.13 || !lastUI)) {
      const range = S.quality === 0 ? 57 : S.quality === 1 ? 76 : 94
      for (const light of city.lanterns.children) {
        light.visible = (light.position.x - p.x) ** 2 + (light.position.z - p.z) ** 2 < range * range
      }
    }
    lamp.visible = driving && (hour < 7.5 || hour > 17 || wet)
    if (lamp.visible) {
      lamp.position.set(car.x + sin(p.yaw) * 2, 1.16 + base, car.z - cos(p.yaw) * 2)
      lampTarget.position.set(car.x + sin(p.yaw) * 11, base, car.z - cos(p.yaw) * 11)
    }
    if (t - lastUI > 0.13 || !lastUI) {
      const detailRange = S.quality === 0 ? (renderScale < 0.8 ? 39 : 53) : S.quality === 1 ? 89 : 128
      for (let item of city.detail) item.group.visible = dist(item, p) < detailRange
      for (let item of city.base) item.group.visible = dist(item, p) < [93, 136, 176][S.quality]
      for (const c of parked) {
        const d = dist(c, p)
        c.model.visible = d < [46, 70, 105][S.quality]
        if (c.model.visible) setCarRange(c.model, d, S.quality)
      }
      paintHUD(hour)
      lastUI = t
    }
    if (driving && !trial && S.damage >= 75) meter.classList.add('damaged')
    else meter.classList.remove('damaged')
    if (news.active) news.focus(camera)
    if (
      dt > 0 &&
      carrying() &&
      !inside() &&
      !waitForRelease &&
      !guard &&
      !punch &&
      !news.active &&
      !reloadLeft &&
      !guardWeight &&
      t >= cooldown &&
      S.autoFire &&
      battle.retaliate(camera, height, avatar)
    )
      attack(false)
    battle.paint(camera, aiming(), carrying() && !inside() && !news.active && !guard && !punch, spread())
    paintSpeech(camera, (id) => {
      if (trial || practice || news.active) return
      if (id === crew.me) return { x: p.x, z: p.z, y: deck(p.x, p.z) + height + (driving ? 2.36 : 2.08) }
      const peer = online.peers.get(id)
      if (!peer || dist(peer, p) > 18 || !peer.model.visible || !clearPath(physics.nearby, p, peer))
        return
      return { x: peer.x, z: peer.z, y: peer.tag.position.y + 0.27 }
    })
    meter.classList.toggle('sliding', sliding)
    drive(
      driving ? speed : null,
      riding,
      currentVehicle(),
      rpm,
      throttle,
      braking,
      sliding,
      skid,
      police.reduce((best, c) => (c.parked ? best : Math.min(best, dist(c, p))), Infinity),
    )
    const first = inside()
    hud.classList.toggle('cockpit', first)
    if (first) {
      effects.cockpit()
      const id = currentVehicle()
      carModel.visible = avatar.visible = false
      try {
        renderer.render(scene, camera)
        interior.render({
          id,
          avatar: S.avatar,
          outfit: S.outfit,
          color: trial?.race
            ? cupColor
            : paints[trial ? S.colors[id] : (S.theft?.paint ?? S.colors[id])],
          speed,
          rpm,
          gear,
          damage: trial ? 0 : S.damage,
          steer,
          slide: sliding,
          braking,
          look,
          tilt,
          way,
          load: springs.pitch,
          roll: springs.roll,
          aspect: camera.aspect,
          dark: hour < 6.45 || hour > 18,
          rain: wet,
          dt,
          t,
        })
      } finally {
        carModel.visible = true
      }
    } else
      effects.render(
        camera,
        carModel,
        S.quality,
        driving,
        speed,
        throttle,
        trial ? 0 : S.damage,
        t,
        dt,
        S.shakeLevel,
      )
  }
  function paintHUD(hour = S.hour) {
    scan()
    groupGuide(p, yaw)
    const dest = destination()
    drawMap(
      radar,
      p,
      rearView ? p.yaw + PI : yaw,
      driving ? null : car,
      trial?.race ? trial.race.course.gates[trial.race.step] : dest,
      [...police, ...battle.foes.filter((f) => !f.dead && !f.seated)],
      online.peers,
      false,
      wanted ? channel.report : null,
      trial?.race,
    )
    const put = (element, html) => {
      if (element._html !== html) {
        element.innerHTML = html
        element._html = html
      }
    }
    condition.hidden = !driving || !!trial
    if (!condition.hidden) {
      const hp = 100 - S.damage
      put(
        condition,
        icon(isBike(S.vehicle) ? 'Motorbike' : 'Car') +
          '<span><b>سلامت ' +
          num(hp) +
          '٪</b><i style="--pct:' +
          hp +
          '%"></i></span>' +
          icon('Wrench'),
      )
      condition.classList.toggle('low', hp < 35)
    }
    const aimButton = $('[data-key="aim"]')
    if (aimButton) aimButton.setAttribute('aria-pressed', String(aiming()))
    magazine.hidden = !carrying()
    if (!magazine.hidden) {
      const frac = reloadLeft ? 1 - reloadLeft / reloadTotal : 1
      put(
        magazine,
        icon('RotateCcw') +
          '<b dir="ltr">' +
          (reloadLeft && S.weapon !== 2
            ? num(100 * frac) + '٪'
            : num(S.rounds[S.weapon]) + ' / ' + num(arms[S.weapon].capacity)) +
          '</b>',
      )
      magazine.classList.toggle('empty', !!reloadLeft || S.rounds[S.weapon] < 3)
      magazine.style.setProperty('--ready', reloadLeft ? frac * 100 + '%' : '0%')
    }
    nextButton.hidden = drawButton.hidden = !canEquip()
    if (!nextButton.hidden) {
      put(nextButton, icon('ArrowLeftRight'))
      nextButton.setAttribute('aria-label', S.arms.length > 1 ? 'تعویض سلاح' : 'خرید سلاح دوم')
    }
    if (!drawButton.hidden) {
      put(drawButton, icon(S.drawn ? 'Check' : 'Hand') + arms[S.weapon].name)
      drawButton.classList.toggle('drawn', S.drawn)
      drawButton.setAttribute(
        'aria-label',
        (S.drawn ? 'غلاف کردن ' : 'در دست گرفتن ') + arms[S.weapon].name,
      )
    }
    const intel = $('#intel')
    const chief = battle.foes.find((a) => a.boss && !a.dead)
    if (chief) {
      const stage = { recruit: 'جذب نیرو', warn: 'در راه', fight: 'حمله', retreat: 'عقب‌نشینی' }
      const phase = battle.gang.phase
      const count = battle.foes.filter((a) => a.gang && !a.dead).length
      put(
        intel,
        icon('Navigation') +
          'شاهین • ' +
          (stage[phase] || '') +
          ' • ' +
          num(count) +
          ' نفر • ' +
          num(dist(chief, p)) +
          ' متر',
      )
      intel.firstElementChild.style.transform =
        'rotate(' + (Math.atan2(chief.x - p.x, p.z - chief.z) - yaw - PI / 4) + 'rad)'
    } else put(intel, battle.district.status)
    put(uiMoney, icon('Coins') + ' ' + num(S.wallet) + ' تومان')
    const hp = $('.health i')
    const health = practice ? practice.hp : S.health
    hp.style.width = health + '%'
    hp.style.background = health < 30 ? '#ff6655' : health < 65 ? '#ffbc42' : '#50ddb3'
    hp.parentElement.setAttribute('aria-label', 'سلامتی ' + num(health) + ' از ۱۰۰')
    const escapeIn = nextEscape(channel.report, t, heat, wanted)
    const status = Number.isFinite(escapeIn) ? 'جست‌وجو ' + num(Math.ceil(escapeIn)) + ' ث' : 'در دید'
    put(
      $('#stars'),
      wanted
        ? icon('Star').repeat(wanted) +
            '<small class="' +
            (Number.isFinite(escapeIn) ? 'searchTime' : 'spotted') +
            '">' +
            status +
            '</small>'
        : '',
    )
    put(
      clock,
      icon(hour > 18 || hour < 6 ? 'Moon' : 'Sun') +
        ' ' +
        Math.floor(hour).toLocaleString('fa-IR', { minimumIntegerDigits: 2 }) +
        ':' +
        Math.floor((hour % 1) * 60).toLocaleString('fa-IR', { minimumIntegerDigits: 2 }),
    )
    put(
      obj,
      trial
        ? icon('Gamepad2') + cars[trial.id] + ' <small>' + num(Math.ceil(trial.left)) + ' ثانیه</small>'
        : dest
          ? icon('Navigation') +
            ' ' +
            (shop.objective() || dest.place) +
            ' <small>' +
            num(dist(p, dest)) +
            ' متر</small>'
          : '',
    )
    way = null
    if (dest) {
      const turn = nextTurn(p, dest)
      way = { turn: Math.atan2(turn.x - p.x, p.z - turn.z) - p.yaw, d: dist(p, turn) }
      const angle = Math.atan2(turn.x - p.x, p.z - turn.z) - yaw - PI / 4
      obj.firstElementChild.style.transform = 'rotate(' + angle + 'rad)'
    }
    put(
      meter,
      driving
        ? num(Math.abs(speed) * 3.6) +
            ' <small>کیلومتر بر ساعت</small><b>' +
            (typeof gear === 'number' ? num(gear) : gear) +
            '</b>' +
            (isBike(currentVehicle()) ? ' ' + icon('Motorbike') : '') +
            '<i style="--rpm:' +
            Math.round(rpm * 100) +
            '%"></i>'
        : '',
    )
    if (trial?.race) {
      use.hidden = true
      const race = trial.race
      scoreboard(race)
      const g = race.course.gates[race.step]
      way = { turn: Math.atan2(g.x - p.x, p.z - g.z) - p.yaw, d: dist(p, g) }
      return
    }
    if (practice) {
      use.hidden = true
      const rivalHP = (100 * practice.foe.hp) / practice.foe.max
      put(
        $('#duel'),
        '<div>' +
          names[S.avatar] +
          '<i style="--pct:' +
          health +
          '%"></i></div><b>' +
          num(Math.max(0, Math.ceil(practice.remaining))) +
          '</b><div>حریف تمرینی<i style="--pct:' +
          rivalHP +
          '%"></i></div>',
      )
      return
    }
    const storyAction = !boarding && !trial && cases.nearby(driving)
    if (storyAction) {
      use.hidden = false
      use.classList.remove('steal')
      put(use, icon('Moon') + ' ' + storyAction)
      return
    }
    const newsAction = reportAction()
    if (newsAction) {
      use.hidden = false
      use.classList.remove('steal')
      put(use, icon('Camera') + ' ' + newsAction)
      return
    }
    if (canService()) {
      use.classList.remove('steal')
      use.hidden = false
      put(use, icon('Wrench') + ' تعمیرگاه')
      return
    }
    const witness = circle.contacts.near()
    if (!driving && !boarding && witness) {
      use.hidden = false
      use.classList.remove('steal')
      put(use, icon('MessageCircle') + ' گفت‌وگو با ' + (witness === 1 ? 'مانی' : 'لاله'))
      return
    }
    if (!driving && !boarding && circle.near()) {
      use.hidden = false
      use.classList.remove('steal')
      put(use, icon('Sun') + ' گفت‌وگو با مهراد')
      return
    }
    if (!driving && !boarding && !trial && atHome(p)) {
      use.hidden = false
      use.classList.remove('steal')
      put(use, icon('House') + ' ورود به خانه')
      return
    }
    use.hidden = driving || (!nearCar && lookAtNpc === -1) || boarding > 0
    const steal = nearCar && nearCar !== car && !isBike(nearCar.id) && lookAtNpc < 0
    use.classList.toggle('steal', !!steal)
    const enterButton = $('[data-key="enter"]')
    if (!driving && enterButton)
      enterButton.setAttribute('aria-label', steal ? 'سرقت ' + cars[nearCar.id] : 'سوار شدن')
    if (!use.hidden)
      put(
        use,
        lookAtNpc >= 0
          ? icon('MessageCircle') + ' گفت‌وگو با ' + people[lookAtNpc].name
          : steal
            ? icon('Car') + ' سرقت ' + cars[nearCar.id]
            : icon(isBike(nearCar?.id ?? S.vehicle) ? 'Motorbike' : 'Car') + ' سوار شو',
      )
  }
  function step(now) {
    if (!active) return
    const dt = clamp((now - last) / 1000, 0.001, 0.076)
    last = now
    t += dt
    recoil.advance(dt)
    if (trial && !trial.race && (trial.left -= dt) <= 0) return finishTrial()
    motion(dt)
    if (trial?.race) {
      updateCup(trial.race, dt)
      if (!active) return
    }
    if (news.active && (unsafe() || !atWall())) stopLens()
    if (!trial && !practice) {
      if (S.report.step === 1) {
        if (!S.report.helped && S.health < 42 && !unsafe() && canRide()) {
          S.health = Math.min(100, S.health + 25)
          S.report.helped = true
          persist()
          toast('سایه • یه بستهٔ کمک‌های اولیه دارم. ۲۵ تا جون گرفتی.', 2600)
        }
      }
      news.update(dt, t, unsafe(), car, news.active)
    }
    debris.advance(dt)
    tireFX(dt, p, speed, vehicles[currentVehicle()], sliding)
    life.update(
      dt,
      t,
      p,
      trial?.car ?? (driving ? null : car),
      trial?.player,
      wanted > 0 || battle.gang.active || battle.district.active,
      driving,
      police,
      speed,
      !!trial?.race,
      currentVehicle(),
      ranOver,
    )
    if (!practice && !trial) {
      const was = S.circle.state
      circle.update(dt, t, t - lastShot < 0.8 || punch > 0 || wanted > 0, (msg) => {
        if (!S.mission) toast(msg, 2200)
      })
      if (was !== 'defeated' && S.circle.state === 'defeated') {
        if (sanctuaries.includes(places[tracked])) tracked = -1
        persist()
      }
    }
    chase(dt)
    if (!practice && !trial)
      battle.gang.update(
        dt,
        !!(
          S.mission ||
          battle.district.nearby ||
          wanted ||
          boarding ||
          news.active ||
          (driving && S.report.step === 1 && tracked === deskIndex + 1)
        ),
      )
    battle.district.update(dt, wanted, !!(practice || trial || news.active), persist)
    battle.watch.update(
      dt,
      wanted,
      police,
      !!(practice || trial || news.active || S.mission || battle.gang.active),
    )
    battle.mask.update(dt, !!(practice || trial || news.active), driving)
    battle.update(dt, wanted, police, faceRival(), driving, height, guard, dodge)
    for (const a of battle.foes) if (a.flash === 1) life.frighten(a, 4.8)
    if (practice) {
      practice.remaining -= dt
      if (practice.foe.mode === 'counter' && !practice.blocked) feedback('دفاع موفق • حالا مشت بزن')
      practice.blocked = practice.foe.mode === 'counter'
      if (practice.foe.dead || practice.hp <= 0 || practice.remaining <= 0) {
        practice.outcome ??= practice.foe.dead ? 'بردی!' : practice.hp <= 0 ? 'حریف برد' : 'زمان تموم شد'
        practice.delay = (practice.delay || 0) + dt
        if (practice.delay > 0.72) return finishSpar(practice.outcome)
      }
    } else {
      shop.update(dt, p, driving, speed)
    }
    online.update(dt, p, driving, walking, t, currentVehicle(), height, !!trial || !!practice)
    // Keep simulating. Hold the contact frame only, on the same clock as RAF.
    if (now >= hitStop) {
      view(dt)
      if (heavyImpact) {
        hitStop = now + 46
        heavyImpact = false
      }
    }
    if (!active) return
    if (t - checkpoint > 3) {
      persist()
      checkpoint = t
    }
    frames++
    const elapsed = now - windowStart
    if (elapsed > 2800 || (elapsed > 1450 && frames >= 9 && frames * 1000 < elapsed * 23)) {
      const target = nextScale(S.quality, renderScale, budget, (frames * 1000) / elapsed, screenWidth)
      if (target !== renderScale) {
        renderScale = target
        pendingResize = true
      }
      windowStart = now
      frames = 0
    }
    frameID = requestAnimationFrame(step)
  }
  return {
    enter,
    pause,
    resume,
    settings,
    act,
    unmountGarage: garage.unmount,
    inTrial: () => !!trial,
    inCup: () => !!trial?.race,
    inSpar: () => !!practice,
  }
}
