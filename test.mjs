import {
  courses,
  restoreCup,
  eventRace,
  raceAI,
  brakeCurve,
  playerProgress,
  resetAtGate,
  settleRace,
} from './src/sprint.js'
import { build } from 'esbuild'
import { strict as assert } from 'node:assert'
import { vehicles, carList, bikeList, parking } from './src/vehicles.js'
const { outputFiles } = await build({
  stdin: {
    contents: `
  export * from './src/market'
  export * from './src/patrol'
  export {refillCount} from './src/arms'
  export * from './src/circle'
  export * from './src/report'
  export * from './src/impact'
  export * from './src/mehrad'
  export * from './src/networkRoads'
  export * from './src/streets'
  export * from './src/home'
  export * from './src/atlas'
  export * from './src/combat'
  export * from './src/physics'
  export * from './src/navigation'
  export * from './src/shared'
  export * from './src/models'
  export * from './src/city'
  export * from './src/aim'
  export * from './src/drive'
  export * from './src/cabin'
  export * from './src/windscreen'
  export * from './src/fighting'
  export {Scene,PerspectiveCamera, Vector3} from 'three'
 `,
    resolveDir: process.cwd(),
  },
  bundle: true,
  format: 'esm',
  write: false,
  platform: 'node',
})
globalThis.localStorage = { getItem: () => null, setItem() {} }
const stub = {
  style: {},
  getContext: () => ({
    fillText() {},
    fillRect() {},
    createRadialGradient: () => ({ addColorStop() {} }),
  }),
}
globalThis.document = { createElement: () => stub, querySelector: () => stub }
const {
  commerce,
  dispatch,
  stepPatrol,
  radio,
  withinView,
  searchPoint,
  nextEscape,
  pursuitLevel,
  streetHour,
  maskHome,
  carCover,
  refillCount,
  intercept,
  contact,
  inLane,
  normalizeDents,
  restoreCircle,
  restoreReport,
  fare,
  issue,
  assignment,
  headline,
  newsroom,
  yieldToUnit,
  evade,
  carStrikes,
  knockPedestrian,
  HIT_SPEED,
  playerHome,
  homeDoor,
  homeRecipes,
  atHome,
  eatHome,
  wearHome,
  sleepHome,
  homeMenu,
  places,
  landmarks,
  circleStep,
  evidence,
  siteOpen,
  reward,
  decide,
  sanctuaries,
  buildCircle,
  links,
  deck,
  lane,
  axes,
  squares,
  dist,
  menu,
  combat,
  shotRay,
  trace,
  handling,
  drivingLens,
  clusterState,
  bladeAngle,
  swept,
  raining,
  trafficLight,
  signalLimit,
  steering,
  transmission,
  suspension,
  ring,
  boxStep,
  blows,
  setCarRange,
  PerspectiveCamera,
  Vector3,
  LIMIT,
  clearPath,
  isBike,
  seatRider,
  collisions,
  insideVehicle,
  restoreState,
  routePoints,
  nextTurn,
  route,
  people,
  state: S,
  cars,
  paints,
  character,
  automobile,
  buildCity,
  Scene,
} = await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].text).toString('base64'))
const cityScene = new Scene()
const town = buildCity(cityScene)
cityScene.traverse((m) => {
  if (m.geometry)
    for (const attr of Object.values(m.geometry.attributes))
      assert(attr.array.every(Number.isFinite), 'invalid city geometry')
})
// Each mountain triangle must be fully beyond the city and the largest camera orbit.
const ridges = cityScene.children.filter((node) => node.name === 'mountain-ridge')
assert.equal(ridges.length, 2)
for (const ridge of ridges) {
  const v = ridge.geometry.attributes.position
  for (let i = 0; i < v.count; i += 3) {
    const axis = Math.atan2(v.getX(i), v.getZ(i))
    for (let j = i; j < i + 3; j++) {
      const projected = v.getX(j) * Math.sin(axis) + v.getZ(j) * Math.cos(axis)
      assert(projected > Math.SQRT2 * LIMIT + 11)
    }
  }
}
assert(town.asphalt.roughnessMap?.isDataTexture)
for (const r of ridges) {
  assert(r.material.normalMap?.isDataTexture)
  assert.equal(r.geometry.attributes.uv.count, r.geometry.attributes.position.count)
}
assert.equal(ridges[0].material.normalMap, ridges[1].material.normalMap)
const staticGrid = collisions(town.solid, [], [])
for (const flank of [-160, 160]) {
  for (const sign of [-1, 1]) {
    for (let m = 120; m <= 164; m++) {
      assert(!staticGrid.vehicleBlocked(flank + 2.7 * sign, sign * m, 0, 4))
      assert(!staticGrid.vehicleBlocked(sign * m, flank + 2.7 * sign, Math.PI / 2, 4))
    }
  }
}
const ward = people.find((n) => n.kind === 'health').door
for (let d = -3; d <= 4; d += 0.1) assert(!staticGrid.blocked(ward.x + ward.sign * d, ward.z, 0.32))
console.log('PASS mountains, eight approaches to four corner intersections, hospital exit')
for (let id = 0; id < 6; id++) {
  const hero = character(id)
  for (const arm of [1, 2]) {
    const pose = (up) => {
      hero.userData.animate(0.75, 0.63, false, 0, false, 0, arm, 0.024, 0, up)
      const tip = hero.userData.tip
      const front = tip.getWorldPosition(new Vector3())
      const direction = tip.localToWorld(new Vector3(0, 0, -1)).sub(front)
      return direction.y
    }
    assert(pose(0) < -0.46 && Math.abs(pose(1)) < 0.1)
  }
  const { knees, ankles, elbows, pivot } = hero.userData.joints
  hero.userData.animate(0, 1)
  const angle = knees[1].rotation.x
  hero.userData.animate(Math.PI, 1)
  assert(Math.abs(knees[1].rotation.x - angle) > 0.4)
  assert.notEqual(ankles[0].rotation.x, ankles[1].rotation.x)
  assert(elbows[0].rotation.x > 0.6 && Math.abs(pivot.rotation.x) > 0.1)
  hero.updateMatrixWorld()
  hero.traverse((obj) => {
    assert(obj.matrixWorld.elements.every(Number.isFinite))
  })
}
console.log('PASS long guns lowered and raised, gait and joint transforms for six characters')
for (const npc of people) {
  assert(npc.door, npc.name + ' has a door')
  assert(
    !town.solid.some((r) => npc.x > r.l && npc.x < r.r && npc.z > r.t && npc.z < r.b),
    'NPC reachable ' + npc.name,
  )
}
assert.equal(people.length, 9)
for (let i = 0; i < 6; i++) {
  const c = character(i)
  c.userData.animate(0.5, 1, true, 1, false)
  c.traverse((child) => {
    if (child.geometry) assert.ok(child.geometry.attributes.position.array.every(Number.isFinite))
  })
}
const ids = vehicles.map((v, i) => i)
assert.equal(vehicles.length, 12)
assert.equal(new Set(cars).size, vehicles.length)
assert.deepEqual(
  [...carList, ...bikeList].sort((a, b) => a - b),
  ids,
)
assert.deepEqual(new Set(parking), new Set(ids))
assert.equal(carList.length, 8)
assert.equal(bikeList.length, 4)
for (const [i, v] of vehicles.entries()) {
  assert.equal(isBike(i), bikeList.includes(i))
  assert(Number.isInteger(v.price) && v.price >= 0)
  assert(v.top > 0 && v.acc > 0 && v.turn > 0 && v.brake > 0)
  const m = automobile(i, paints[v.paint])
  const [w, len] = v.size
  assert.deepEqual(m.userData.size, { w, len })
  if (isBike(i)) {
    m.userData.roll(3, -0.15)
    assert.equal(m.rotation.z, -0.15)
  }
  m.traverse((child) => {
    if (!child.geometry) return
    for (const attr of Object.values(child.geometry.attributes))
      assert.ok(attr.array.every(Number.isFinite), v.name)
  })
}
assert.deepEqual(
  [7, 8, 0, 4, 9, 10].map((i) => vehicles[i].price),
  [210000, 345000, 0, 165000, 275000, 155000],
)
{
  const car = automobile(11, paints[1], false, true)
  const coat = car.userData.chassis.children.find((m) => m.material?.clearcoat > 0)
  assert(coat && coat.material.clearcoatRoughness < 0.25)
  let triangles = 0
  car.traverse((o) => {
    if (o.geometry) triangles += (o.geometry.index?.count ?? o.geometry.attributes.position.count) / 3
  })
  assert(triangles > 10000)
  assert.equal(restoreState({ vehicle: 11, owned: [0, 11] }).colors[11], 1)
  assert.equal(restoreState({ vehicle: 0, owned: [0] }).vehicle, 0)
  console.log(
    'PASS blue Peykan, clearcoat, legacy selection, tiled roughness and normal maps, triangles',
    triangles,
  )
}

{
  // Soren: custom curved shell, lamps, interior, LOD and lamps that answer the controls.
  const { sorenGeometry } = await import('./src/soren.js')
  const part = sorenGeometry(0xc9ced3, { dynamic: true })
  for (const name of ['paint', 'trim', 'chrome', 'glass', 'lens', 'lit', 'interior']) {
    assert(part.parts[name].p.length > 0, name)
    assert(part.parts[name].p.every(Number.isFinite), name)
    assert(part.parts[name].i.length % 3 === 0, name)
  }
  assert(part.stop.p.length > 0 && part.reverse.p.length > 0 && part.blink.p.length > 0)
  // mirror symmetry: every vertex has a partner across the centre plane
  const mirror = (P) => {
    const cell = (x, y, z) => `${Math.round(x * 500)},${Math.round(y * 500)},${Math.round(z * 500)}`
    const set = new Set()
    for (let i = 0; i < P.p.length; i += 3) set.add(cell(P.p[i], P.p[i + 1], P.p[i + 2]))
    let ok = 0
    for (let i = 0; i < P.p.length; i += 3) {
      const [x, y, z] = [P.p[i], P.p[i + 1], P.p[i + 2]]
      let hit = false
      for (let dx = -1; dx <= 1 && !hit; dx++)
        for (let dy = -1; dy <= 1 && !hit; dy++)
          for (let dz = -1; dz <= 1 && !hit; dz++)
            hit = set.has(
              `${Math.round(-x * 500) + dx},${Math.round(y * 500) + dy},${Math.round(z * 500) + dz}`,
            )
      if (hit) ok++
    }
    return ok / (P.p.length / 3)
  }
  assert(mirror(part.parts.paint) > 0.98, 'paint symmetry')
  assert(mirror(part.parts.glass) > 0.9, 'glass symmetry')
  assert(mirror(part.parts.lit) > 0.95, 'lamp symmetry')
  assert(mirror(part.parts.trim) > 0.9, 'trim symmetry')
  // the cabin is deliberately not symmetric (driver wheel and door card only)
  assert(mirror(part.parts.interior) < 0.95, 'interior asymmetry')
  // real Soren dimensions: body within 1.84 x 4.56, wheelbase 2.671
  let x0 = 9,
    x1 = -9,
    z0 = 9,
    z1 = -9
  const all = [...Object.values(part.parts), part.stop, part.reverse]
  for (const P of all)
    for (let i = 0; i < P.p.length; i += 3) {
      x0 = Math.min(x0, P.p[i])
      x1 = Math.max(x1, P.p[i])
      z0 = Math.min(z0, P.p[i + 2])
      z1 = Math.max(z1, P.p[i + 2])
    }
  assert(x1 - x0 < 2.01 && x1 - x0 > 1.75, 'width with mirrors ' + (x1 - x0))
  assert(z1 - z0 < 4.62 && z1 - z0 > 4.4, 'length ' + (z1 - z0))
  // catalogue width 1.72 m and height 1.46 m are the body, without mirrors
  let bx0 = 9,
    bx1 = -9,
    by1 = -9
  const body = part.parts.paint.p
  for (let i = 0; i < body.length; i += 3) {
    by1 = Math.max(by1, body[i + 1])
    // doors and quarters give the 1.72 m catalogue body width; mirrors and bumper corners sit outside
    if (Math.abs(body[i + 2]) > 1.3) continue
    if (body[i + 1] > 1.02 && body[i + 2] < -0.5) continue
    bx0 = Math.min(bx0, body[i])
    bx1 = Math.max(bx1, body[i])
  }
  // 1.72 m door skin plus the thin side rub strips
  assert(Math.abs(bx1 - bx0 - 1.72) < 0.1, 'body width ' + (bx1 - bx0))
  assert(Math.abs(by1 - 1.46) < 0.02, 'roof height ' + by1)
  const car = automobile(8, 0xc9ced3, false, true)
  const { wheels, chassis, brakeLight, roll, deform, hazards } = car.userData
  assert.equal(wheels.length, 4)
  assert(Math.abs(wheels[0].hub.position.y - 0.3105) < 0.01)
  assert(Math.abs(wheels[0].hub.position.z - wheels[1].hub.position.z) - 2.671 < 0.02)
  assert.equal(wheels[0].hub.position.x, -0.725)
  assert.equal(wheels[2].hub.position.x, 0.72)
  const coat = chassis.children.flatMap((m) => m.children).find((m) => m.material?.clearcoat > 0.5)
  assert(coat && coat.material.clearcoatRoughness < 0.12, 'Soren clearcoat paint')
  assert(brakeLight && brakeLight.visible === false)
  roll(1, 0.2, true, false)
  assert.equal(brakeLight.visible, true)
  roll(1, 0, false, true)
  assert.equal(brakeLight.visible, false)
  assert.equal(hazards.visible, false)
  roll(1, 0, false, false, 0, 0, false, true)
  assert.equal(hazards.visible, true)
  hazards.visible = false
  assert.equal(typeof deform, 'function')
  deform(20, 1)
  car.traverse((child) => {
    if (!child.geometry) return
    for (const attr of Object.values(child.geometry.attributes))
      assert.ok(attr.array.every(Number.isFinite), 'Soren ' + attr.name)
  })
  // traffic clone and the one-mesh far model
  const parked = automobile(8, 0xc9ced3)
  assert.equal(parked.userData.townCar, true)
  assert(parked.children[2].visible === false)
  let player = 0,
    parkedTris = 0
  car.traverse((o) => {
    if (o.geometry) player += (o.geometry.index?.count ?? o.geometry.attributes.position.count) / 3
  })
  parked.children[0].traverse((o) => {
    if (o.geometry) parkedTris += (o.geometry.index?.count ?? o.geometry.attributes.position.count) / 3
  })
  assert(player > 20000 && player < 60000, 'Soren triangles ' + player)
  assert(parkedTris > 13000 && parkedTris < 21000, 'Soren traffic batches ' + parkedTris)
  console.log(
    'PASS Soren shell, symmetry, dimensions, lamps, clearcoat, deformation, LOD, triangles',
    player,
  )
}
{
  // Pride 131: self-contained curved shell on the Soren pattern, kept below the Soren budget.
  const { prideGeometry } = await import('./src/pride.js')
  const part = prideGeometry(0xe8ecef, { dynamic: true })
  for (const name of ['paint', 'trim', 'chrome', 'glass', 'lens', 'lit', 'interior']) {
    assert(part.parts[name].p.length > 0, name)
    assert(part.parts[name].p.every(Number.isFinite), name)
    assert(part.parts[name].i.length % 3 === 0, name)
  }
  assert(part.stop.p.length > 0 && part.reverse.p.length > 0 && part.blink.p.length > 0)
  const mirror = (P) => {
    const cell = (x, y, z) => `${Math.round(x * 500)},${Math.round(y * 500)},${Math.round(z * 500)}`
    const set = new Set()
    for (let i = 0; i < P.p.length; i += 3) set.add(cell(P.p[i], P.p[i + 1], P.p[i + 2]))
    let ok = 0
    for (let i = 0; i < P.p.length; i += 3) {
      const [x, y, z] = [P.p[i], P.p[i + 1], P.p[i + 2]]
      let hit = false
      for (let dx = -1; dx <= 1 && !hit; dx++)
        for (let dy = -1; dy <= 1 && !hit; dy++)
          for (let dz = -1; dz <= 1 && !hit; dz++)
            hit = set.has(
              `${Math.round(-x * 500) + dx},${Math.round(y * 500) + dy},${Math.round(z * 500) + dz}`,
            )
      if (hit) ok++
    }
    return ok / (P.p.length / 3)
  }
  assert(mirror(part.parts.paint) > 0.98, 'Pride paint symmetry')
  assert(mirror(part.parts.glass) > 0.9, 'Pride glass symmetry')
  assert(mirror(part.parts.lit) > 0.95, 'Pride lamp symmetry')
  // real Pride dimensions: about 3.935 m long, 1.605 m wide, 1.455 m tall
  let x0 = 9,
    x1 = -9,
    z0 = 9,
    z1 = -9
  const all = [...Object.values(part.parts), part.stop, part.reverse, part.blink]
  for (const P of all)
    for (let i = 0; i < P.p.length; i += 3) {
      x0 = Math.min(x0, P.p[i])
      x1 = Math.max(x1, P.p[i])
      z0 = Math.min(z0, P.p[i + 2])
      z1 = Math.max(z1, P.p[i + 2])
    }
  // roof height is read from the painted shell (the trim includes the antenna above it)
  let by1 = -9
  for (let i = 1; i < part.parts.paint.p.length; i += 3)
    by1 = Math.max(by1, part.parts.paint.p[i])
  assert(x1 - x0 < 1.95 && x1 - x0 > 1.7, 'Pride width with mirrors ' + (x1 - x0))
  assert(z1 - z0 > 3.85 && z1 - z0 < 4.03, 'Pride length ' + (z1 - z0))
  assert(Math.abs(by1 - 1.455) < 0.025, 'Pride roof height ' + by1)
  const car = automobile(0, 0xe8ecef, false, true)
  const { wheels, chassis, brakeLight, roll, deform, hazards } = car.userData
  assert.equal(wheels.length, 4)
  assert(Math.abs(wheels[0].hub.position.y - 0.27275) < 0.01, 'Pride 13-inch wheel radius')
  assert(Math.abs(wheels[1].hub.position.z - wheels[0].hub.position.z - 2.345) < 0.02, 'Pride wheelbase')
  assert.equal(wheels[0].hub.position.x, -0.69)
  assert.equal(wheels[2].hub.position.x, 0.68)
  const coat = chassis.children.find((m) => m.material?.clearcoat > 0.5)
  assert(coat && coat.material.clearcoatRoughness < 0.12, 'Pride clearcoat paint')
  assert(brakeLight && brakeLight.visible === false)
  roll(1, 0.2, true, false)
  assert.equal(brakeLight.visible, true)
  roll(1, 0, false, true)
  assert.equal(brakeLight.visible, false)
  assert.equal(hazards.visible, false)
  roll(1, 0, false, false, 0, 0, false, true)
  assert.equal(hazards.visible, true)
  hazards.visible = false
  assert.equal(typeof deform, 'function')
  deform(20, 1)
  car.traverse((child) => {
    if (!child.geometry) return
    for (const attr of Object.values(child.geometry.attributes))
      assert.ok(attr.array.every(Number.isFinite), 'Pride ' + attr.name)
  })
  const parked = automobile(0, 0xe8ecef)
  assert.equal(parked.userData.townCar, true)
  assert(parked.children[2].visible === false)
  let playerTris = 0,
    parkedTris = 0,
    farTris = 0
  const tri = (o) => (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3
  car.traverse((o) => {
    if (o.geometry) playerTris += tri(o)
  })
  parked.children[0].traverse((o) => {
    if (o.geometry) parkedTris += tri(o)
  })
  parked.children[2].traverse((o) => {
    if (o.geometry) farTris += tri(o)
  })
  assert(playerTris > 8000 && playerTris < 23280, 'Pride player triangles ' + playerTris)
  assert(parkedTris < playerTris, 'Pride traffic below player ' + parkedTris)
  assert(farTris > 300 && farTris < 610, 'Pride far LOD ' + farTris)
  console.log(
    'PASS Pride shell, symmetry, dimensions, 13-inch wheels, lamps, deformation, traffic and far LOD, triangles',
    playerTris,
    parkedTris,
    farTris,
  )
}
{
  // Peugeot 405 (id 1): self-contained curved shell on the Soren/Pride pattern, below the Soren budget.
  const { p405Geometry } = await import('./src/p405.js')
  const part = p405Geometry(0xe8ecef, { dynamic: true })
  for (const name of ['paint', 'trim', 'chrome', 'glass', 'lens', 'lit', 'interior']) {
    assert(part.parts[name].p.length > 0, name)
    assert(part.parts[name].p.every(Number.isFinite), name)
    assert(part.parts[name].i.length % 3 === 0, name)
  }
  assert(part.stop.p.length > 0 && part.reverse.p.length > 0 && part.blink.p.length > 0)
  const mirror = (P) => {
    const cell = (x, y, z) => `${Math.round(x * 500)},${Math.round(y * 500)},${Math.round(z * 500)}`
    const set = new Set()
    for (let i = 0; i < P.p.length; i += 3) set.add(cell(P.p[i], P.p[i + 1], P.p[i + 2]))
    let ok = 0
    for (let i = 0; i < P.p.length; i += 3) {
      const [x, y, z] = [P.p[i], P.p[i + 1], P.p[i + 2]]
      let hit = false
      for (let dx = -1; dx <= 1 && !hit; dx++)
        for (let dy = -1; dy <= 1 && !hit; dy++)
          for (let dz = -1; dz <= 1 && !hit; dz++)
            hit = set.has(
              `${Math.round(-x * 500) + dx},${Math.round(y * 500) + dy},${Math.round(z * 500) + dz}`,
            )
      if (hit) ok++
    }
    return ok / (P.p.length / 3)
  }
  assert(mirror(part.parts.paint) > 0.98, '405 paint symmetry')
  assert(mirror(part.parts.glass) > 0.9, '405 glass symmetry')
  assert(mirror(part.parts.lit) > 0.95, '405 lamp symmetry')
  // real 405 dimensions: about 4.408 m long, 1.694 m wide, 1.406 m tall; longer and lower than the Pride
  let x0 = 9,
    x1 = -9,
    z0 = 9,
    z1 = -9
  const all = [...Object.values(part.parts), part.stop, part.reverse, part.blink]
  for (const P of all)
    for (let i = 0; i < P.p.length; i += 3) {
      x0 = Math.min(x0, P.p[i])
      x1 = Math.max(x1, P.p[i])
      z0 = Math.min(z0, P.p[i + 2])
      z1 = Math.max(z1, P.p[i + 2])
    }
  // roof height and the door-skin width are read from the painted shell (trim adds the aerial and mirrors)
  let by1 = -9,
    bx0 = 9,
    bx1 = -9
  const body = part.parts.paint.p
  for (let i = 0; i < body.length; i += 3) {
    by1 = Math.max(by1, body[i + 1])
    if (Math.abs(body[i + 2]) > 1.0) continue
    bx0 = Math.min(bx0, body[i])
    bx1 = Math.max(bx1, body[i])
  }
  assert(x1 - x0 < 1.95 && x1 - x0 > 1.75, '405 width with mirrors ' + (x1 - x0))
  assert(z1 - z0 > 4.3 && z1 - z0 < 4.47, '405 length ' + (z1 - z0))
  assert(Math.abs(by1 - 1.406) < 0.025, '405 roof height ' + by1)
  assert(Math.abs(bx1 - bx0 - 1.694) < 0.08, '405 body width ' + (bx1 - bx0))
  const car = automobile(1, 0xe8ecef, false, true)
  const { wheels, chassis, brakeLight, roll, deform, hazards } = car.userData
  assert.equal(wheels.length, 4)
  assert(Math.abs(wheels[0].hub.position.y - 0.29805) < 0.01, '405 14-inch wheel radius')
  assert(Math.abs(wheels[1].hub.position.z - wheels[0].hub.position.z - 2.669) < 0.02, '405 wheelbase')
  assert.equal(wheels[0].hub.position.x, -0.709)
  assert.equal(wheels[2].hub.position.x, 0.707)
  assert(chassis.children[0].material?.clearcoat > 0.5, '405 paint is the first chassis mesh')
  const coat = chassis.children.find((m) => m.material?.clearcoat > 0.5)
  assert(coat && coat.material.clearcoatRoughness < 0.12, '405 clearcoat paint')
  assert(brakeLight && brakeLight.visible === false)
  roll(1, 0.2, true, false)
  assert.equal(brakeLight.visible, true)
  roll(1, 0, false, true)
  assert.equal(brakeLight.visible, false)
  assert.equal(hazards.visible, false)
  roll(1, 0, false, false, 0, 0, false, true)
  assert.equal(hazards.visible, true)
  hazards.visible = false
  assert.equal(typeof deform, 'function')
  deform(20, 1)
  car.traverse((child) => {
    if (!child.geometry) return
    for (const attr of Object.values(child.geometry.attributes))
      assert.ok(attr.array.every(Number.isFinite), '405 ' + attr.name)
  })
  const parked = automobile(1, 0xe8ecef)
  assert.equal(parked.userData.townCar, true)
  assert(parked.children[2].visible === false)
  let playerTris = 0,
    parkedTris = 0,
    farTris = 0
  const tri = (o) => (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3
  car.traverse((o) => {
    if (o.geometry) playerTris += tri(o)
  })
  parked.children[0].traverse((o) => {
    if (o.geometry) parkedTris += tri(o)
  })
  parked.children[2].traverse((o) => {
    if (o.geometry) farTris += tri(o)
  })
  assert(playerTris > 8000 && playerTris < 23280, '405 player triangles ' + playerTris)
  assert(parkedTris < playerTris, '405 traffic below player ' + parkedTris)
  assert(farTris > 300 && farTris < 615, '405 far LOD ' + farTris)
  // the id 7 405 GLX stays on the old builder and stays its own shape
  const glx = automobile(7, 0xe8ecef)
  assert(glx && glx.userData.size && glx.userData.size.w === 1.76, '405 GLX still separate')
  console.log(
    'PASS 405 shell, symmetry, dimensions, 14-inch wheels, lamps, deformation, traffic and far LOD, triangles',
    playerTris,
    parkedTris,
    farTris,
  )
}
{
  // Rebuilt curved-shell cars on the shared kit (206, Samand, pickup, 405 GLX, Paykan Classic)
  // and the four rebuilt motorcycles (CB125S, CG125, CB400, XL125).
  const triOf = (o) => (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3
  const mirrorOf = (P) => {
    const cell = (x, y, z) => `${Math.round(x * 500)},${Math.round(y * 500)},${Math.round(z * 500)}`
    const set = new Set()
    for (let i = 0; i < P.p.length; i += 3) set.add(cell(P.p[i], P.p[i + 1], P.p[i + 2]))
    let ok = 0
    for (let i = 0; i < P.p.length; i += 3) {
      const [x, y, z] = [P.p[i], P.p[i + 1], P.p[i + 2]]
      let hit = false
      for (let dx = -1; dx <= 1 && !hit; dx++)
        for (let dy = -1; dy <= 1 && !hit; dy++)
          for (let dz = -1; dz <= 1 && !hit; dz++)
            hit = set.has(`${Math.round(-x * 500) + dx},${Math.round(y * 500) + dy},${Math.round(z * 500) + dz}`)
      if (hit) ok++
    }
    return ok / (P.p.length / 3)
  }
  const cars = [
    { id: 2, name: '206', mod: './src/p206.js', fn: 'p206Geometry', len: 3.835, roof: 1.428, width: 1.652, wheelR: 0.29155, wb: 2.442, tf: 0.7175, tr: 0.715, playerMax: 14000, farMax: 700, tyres: '14-inch' },
    { id: 3, name: 'Samand', mod: './src/samand.js', fn: 'samandGeometry', len: 4.498, roof: 1.46, width: 1.72, wheelR: 0.3105, wb: 2.671, tf: 0.725, tr: 0.72, playerMax: 16000, farMax: 760, tyres: '15-inch' },
    { id: 4, name: 'pickup', mod: './src/pickup.js', fn: 'pickupGeometry', len: 4.79, roof: 1.72, width: 1.78, wheelR: 0.31, wb: 2.695, tf: 0.71, tr: 0.7, playerMax: 16000, farMax: 800, tyres: '14-inch' },
    { id: 7, name: '405 GLX', mod: './src/p405glx.js', fn: 'p405glxGeometry', len: 4.408, roof: 1.406, width: 1.694, wheelR: 0.29805, wb: 2.669, tf: 0.709, tr: 0.707, playerMax: 15000, farMax: 720, tyres: '14-inch' },
    { id: 11, name: 'Paykan Classic', mod: './src/classic.js', fn: 'classicGeometry', len: 4.27, roof: 1.42, width: 1.65, wheelR: 0.305, wb: 2.5, tf: 0.665, tr: 0.655, playerMax: 15000, farMax: 720, tyres: '13-inch' },
  ]
  for (const s of cars) {
    const mod = await import(s.mod)
    const part = mod[s.fn](0xe8ecef, { dynamic: true })
    for (const name of ['paint', 'trim', 'chrome', 'glass', 'lens', 'lit', 'interior']) {
      assert(part.parts[name].p.length > 0, s.name + ' ' + name)
      assert(part.parts[name].p.every(Number.isFinite), s.name + ' ' + name + ' finite')
      assert(part.parts[name].i.length % 3 === 0, s.name + ' ' + name + ' index')
    }
    assert(part.stop.p.length > 0 && part.reverse.p.length > 0 && part.blink.p.length > 0, s.name + ' lamp layers')
    assert(mirrorOf(part.parts.paint) > 0.97, s.name + ' paint symmetry ' + mirrorOf(part.parts.paint))
    assert(mirrorOf(part.parts.glass) > 0.88, s.name + ' glass symmetry ' + mirrorOf(part.parts.glass))
    assert(mirrorOf(part.parts.lit) > 0.92, s.name + ' lamp symmetry ' + mirrorOf(part.parts.lit))
    let x0 = 9,
      x1 = -9,
      z0 = 9,
      z1 = -9
    for (const P of [...Object.values(part.parts), part.stop, part.reverse, part.blink])
      for (let i = 0; i < P.p.length; i += 3) {
        x0 = Math.min(x0, P.p[i])
        x1 = Math.max(x1, P.p[i])
        z0 = Math.min(z0, P.p[i + 2])
        z1 = Math.max(z1, P.p[i + 2])
      }
    let by1 = -9,
      bx0 = 9,
      bx1 = -9
    const body = part.parts.paint.p
    for (let i = 0; i < body.length; i += 3) {
      by1 = Math.max(by1, body[i + 1])
      if (Math.abs(body[i + 2]) > 1.0 || body[i + 1] > 0.86 || body[i + 1] < 0.3) continue
      bx0 = Math.min(bx0, body[i])
      bx1 = Math.max(bx1, body[i])
    }
    assert(z1 - z0 > s.len - 0.2 && z1 - z0 < s.len + 0.2, s.name + ' length ' + (z1 - z0))
    assert(Math.abs(by1 - s.roof) < 0.03, s.name + ' roof height ' + by1)
    assert(Math.abs(bx1 - bx0 - s.width) < 0.09, s.name + ' body width ' + (bx1 - bx0))
    assert(x1 - x0 < s.width + 0.36, s.name + ' width with mirrors ' + (x1 - x0))
    const car = automobile(s.id, 0xe8ecef, false, true)
    const { wheels, chassis, brakeLight, roll, deform, hazards } = car.userData
    assert.equal(wheels.length, 4, s.name + ' wheels')
    assert(Math.abs(wheels[0].hub.position.y - s.wheelR) < 0.01, s.name + ' wheel radius')
    assert(Math.abs(wheels[1].hub.position.z - wheels[0].hub.position.z - s.wb) < 0.02, s.name + ' wheelbase')
    assert.equal(wheels[0].hub.position.x, -s.tf)
    assert.equal(wheels[2].hub.position.x, s.tr)
    assert(chassis.children[0].material?.clearcoat > 0.5, s.name + ' paint first chassis mesh')
    assert(brakeLight && brakeLight.visible === false, s.name + ' brake off')
    roll(1, 0.2, true, false)
    assert.equal(brakeLight.visible, true, s.name + ' brake on')
    roll(1, 0, false, true)
    assert.equal(brakeLight.visible, false, s.name + ' brake off again')
    roll(1, 0, false, false, 0, 0, false, true)
    assert.equal(hazards.visible, true, s.name + ' hazards')
    hazards.visible = false
    deform(20, 1)
    car.traverse((child) => {
      if (!child.geometry) return
      for (const attr of Object.values(child.geometry.attributes))
        assert.ok(attr.array.every(Number.isFinite), s.name + ' ' + attr.name)
    })
    const parked = automobile(s.id, 0xe8ecef)
    assert.equal(parked.userData.townCar, true, s.name + ' traffic copy')
    assert(parked.children[2].visible === false, s.name + ' far LOD hidden')
    let playerTris = 0,
      parkedTris = 0,
      farTris = 0
    car.traverse((o) => {
      if (o.geometry) playerTris += triOf(o)
    })
    parked.children[0].traverse((o) => {
      if (o.geometry) parkedTris += triOf(o)
    })
    parked.children[2].traverse((o) => {
      if (o.geometry) farTris += triOf(o)
    })
    assert(playerTris > 8000 && playerTris < s.playerMax, s.name + ' player triangles ' + playerTris)
    assert(parkedTris < playerTris && parkedTris > 4000, s.name + ' traffic triangles ' + parkedTris)
    assert(farTris > 250 && farTris < s.farMax, s.name + ' far LOD ' + farTris)
    console.log(
      `PASS ${s.name} shell, symmetry, dimensions, ${s.tyres} wheels, lamps, deformation, traffic and far LOD, triangles`,
      playerTris,
      parkedTris,
      farTris,
    )
  }
  {
    // id 3 police car: the livery and light bar still build on the new Samand body
    const patrol = automobile(3, 0xf1f1ec, true)
    let policeTris = 0
    patrol.traverse((o) => {
      if (o.geometry) policeTris += triOf(o)
    })
    assert(policeTris > 8000, 'police Samand triangles ' + policeTris)
  }
  {
    // id 7 GLX uses its own builder and stays different from the plain 405 GL (id 1)
    const glx = (await import('./src/p405glx.js')).p405glxGeometry(0xe8ecef, { dynamic: true }).parts
    const gl = (await import('./src/p405.js')).p405Geometry(0xe8ecef, { dynamic: true }).parts
    assert(glx.paint.i.length !== gl.paint.i.length, '405 GLX paint differs from 405 GL')
    assert(glx.lit.i.length !== gl.lit.i.length, '405 GLX lamps differ from 405 GL')
    assert(glx.chrome.i.length !== gl.chrome.i.length, '405 GLX trim differs from 405 GL')
  }
  const bikes = [
    { id: 5, name: 'CB125S sport', mod: './src/cb125.js', fn: 'cb125Geometry', len: 2.06, rF: 0.3, rR: 0.3, max: 9500 },
    { id: 6, name: 'CG125 city', mod: './src/cg125.js', fn: 'cg125Geometry', len: 1.96, rF: 0.297, rR: 0.297, max: 9500 },
    { id: 9, name: 'CB400 heavy', mod: './src/cb400.js', fn: 'cb400Geometry', len: 2.21, rF: 0.31, rR: 0.31, max: 10000 },
    { id: 10, name: 'XL125 trail', mod: './src/xl125.js', fn: 'xl125Geometry', len: 2.23, rF: 0.36, rR: 0.33, max: 10000 },
  ]
  for (const b of bikes) {
    const mod = await import(b.mod)
    const geo = mod[b.fn](0xd23a28)
    for (const name of ['paint', 'trim', 'chrome', 'glass', 'lens', 'lit']) {
      assert(geo.parts[name].p.length > 0, b.name + ' ' + name)
      assert(geo.parts[name].p.every(Number.isFinite), b.name + ' ' + name + ' finite')
      assert(geo.parts[name].i.length % 3 === 0, b.name + ' ' + name + ' index')
    }
    assert(geo.parts.interior.p.length === 0, b.name + ' no cabin interior')
    assert(mirrorOf(geo.parts.paint) > 0.9, b.name + ' paint symmetry ' + mirrorOf(geo.parts.paint))
    assert(mirrorOf(geo.parts.lit) > 0.9, b.name + ' lamp symmetry ' + mirrorOf(geo.parts.lit))
    let z0 = 9,
      z1 = -9
    for (const P of Object.values(geo.parts))
      for (let i = 2; i < P.p.length; i += 3) {
        z0 = Math.min(z0, P.p[i])
        z1 = Math.max(z1, P.p[i])
      }
    assert(z1 - z0 > b.len - 0.2 && z1 - z0 < b.len + 0.25, b.name + ' length ' + (z1 - z0))
    const m = automobile(b.id, 0xd23a28)
    const ws = m.children.filter((c) => c.userData && c.userData.radius)
    assert.equal(ws.length, 2, b.name + ' wheels')
    assert(Math.abs(ws[0].userData.radius - b.rF) < 1e-6, b.name + ' front wheel radius')
    assert(Math.abs(ws[1].userData.radius - b.rR) < 1e-6, b.name + ' rear wheel radius')
    const a0 = ws[0].rotation.x
    m.userData.roll(1, -0.15)
    assert.equal(m.rotation.z, -0.15, b.name + ' lean')
    assert(ws[0].rotation.x !== a0, b.name + ' wheel spins')
    let tris = 0
    m.traverse((o) => {
      if (o.geometry) tris += triOf(o)
    })
    assert(tris > 3000 && tris < b.max, b.name + ' triangles ' + tris)
    console.log(`PASS ${b.name} motorcycle: spoked wheels, fork, tank, seat, exhaust, lamps, lean and triangles`, tris)
  }
}
const upgraded = restoreState({
  owned: [0, 1, 4, 5, 6],
  vehicle: 4,
  lastBike: 5,
  colors: [2, 0, 1, 3, 5, 4, 0],
})
assert.equal(upgraded.lastBike, 5)
assert.equal(upgraded.lastCar, 4)
assert.deepEqual(upgraded.colors, [2, 0, 1, 3, 5, 4, 0, ...vehicles.slice(7).map((v) => v.paint)])
const newGarage = restoreState({
  owned: [0, 6, 8, 10],
  vehicle: 8,
  lastBike: 10,
  damageByVehicle: { 8: 51, 10: 22 },
})
assert.equal(newGarage.lastCar, 8)
assert.equal(newGarage.lastBike, 10)
assert.equal(newGarage.damage, 51)
newGarage.vehicle = 10
assert.equal(newGarage.damage, 22)
console.log('PASS all vehicle models, types, prices, parking, previous and new garages')
let text = ''
const game = { call() {}, startQuest() {}, clearQuest() {}, redress() {}, updateLayout() {} }
const shop = commerce(
  {
    modal: (id, title, html) => {
      text = html
    },
    btn: (act, label) => label,
    close() {},
  },
  game,
)
for (let i = 0; i < people.length; i++) {
  shop.open(i)
  assert(text.length > 20)
}
const start = S.wallet
shop.act('buycar', 3)
assert.equal(S.wallet, start)
assert.equal(S.vehicle, 11)
shop.act('job', 0)
shop.update(2, people[5], false, 0)
assert.equal(S.wallet, start + 65000)
shop.act('job', 1)
shop.update(2, people[8], false, 0)
assert.equal(S.count, 1)
shop.update(1, people[8], true, 0)
assert.equal(S.count, 2)
shop.act('job', 2)
for (let p of route) shop.update(3, p, true, 9)
assert.equal(S.count, 3)
shop.act('job', 3)
S.mission.step = 3
shop.update(1, people[3], false, 0)
assert.equal(S.count, 4)
shop.act('job', 2)
shop.update(180, route[1], true, 0)
assert(!S.mission)
assert.equal(S.count, 4)
const before = S.wallet
for (let i = 0; i < 7; i++) shop.act('fruit')
assert.equal(S.cargo, 5)
shop.act('sell')
assert.equal(S.wallet, before + 45000)
shop.act('buycar', 1)
assert(S.owned.includes(1))
const after = S.wallet
shop.act('buycar', 1)
assert.equal(S.wallet, after)
shop.act('wear', 1)
shop.act('arm', 1)
shop.act('paint', 3)
assert.equal(S.outfit, 1)
assert.equal(S.weapon, 1)
assert.equal(S.colors[1], 3)
S.health = 5
shop.act('heal', 100)
assert.equal(S.health, 100)
assert.equal(cars.length, 12)
console.log('PASS city access, models, jobs, timeout, inventory, commerce, custom paint, health')

// A corrupt checkpoint must not throw, displace the player or clear their wallet.
const migrated = restoreState({
  wallet: 120000,
  owned: [0, 1, 1, 77],
  vehicle: 1,
  damage: 42,
  car: { x: 6.11, z: 23.36, yaw: 0 },
  x: 50,
  z: -13,
  riding: true,
  mission: { id: 2, step: 6, time: 34 },
})
assert.equal(migrated.wallet, 120000)
assert.deepEqual(migrated.owned, [0, 1, 6])
assert.equal(migrated.damage, 42)
assert.equal(migrated.z, migrated.car.z)
assert.equal(migrated.mission.step, route.length - 1)
assert.equal(restoreState({ mission: { id: 10, time: 5 } }).mission, null)
assert.equal(restoreState({ mission: { id: 1, time: -3 } }).mission, null)
assert.deepEqual(
  restoreState({ mission: { id: 3, time: 20, step: 1, defeated: [2] } }).mission.defeated,
  [2],
)
assert.deepEqual(restoreState({ mission: { id: 3, time: 20, step: 2 } }).mission.defeated, [0, 1])
const incomplete = restoreState({
  x: 1e6,
  z: 10,
  quality: 20,
  vehicle: 7,
  colors: null,
  car: { x: null },
  riding: true,
  clothes: null,
})
assert.equal(incomplete.x, 10)
assert.equal(incomplete.quality, 1)
assert.equal(incomplete.vehicle, 0)
assert.equal(incomplete.riding, false)
assert.equal(incomplete.colors.length, cars.length)
assert.deepEqual(incomplete.clothes, [0])
S.damage = 77
shop.act('buycar', 0)
assert.equal(S.damage, 0)
shop.act('buycar', 1)
assert.equal(S.damage, 77)
assert.equal(restoreState(JSON.parse(JSON.stringify(S))).damage, 77)
const costBefore = S.wallet
shop.act('fix')
assert.equal(S.damage, 0)
assert.equal(S.wallet, costBefore - 8000)
shop.act('fix')
assert.equal(S.wallet, costBefore - 8000)
shop.act('job', 0)
shop.act('job', 2)
assert.equal(S.mission.id, 0)
shop.act('cancel')
const cash = S.wallet
shop.update(1, people[5], false, 0)
assert.equal(S.wallet, cash)
const second = { x: 65, z: -80 },
  turn = { x: 7, z: -77 }
assert.deepEqual(routePoints(turn, second), [second])
assert.deepEqual(nextTurn(turn, second), second)
const pickup = { x: 10, z: 25 }
const path = routePoints(pickup, people[5])
assert.equal(path.at(-1), people[5])
assert(
  path.some((q) => q.x === -80 && q.z === 0),
  'uses the intersection by the cafe',
)
console.log('PASS save migration, mission recovery, car damage, repairs, cancellation, GPS')

const car = { x: 0, z: 0, yaw: 0 }
const block = (x, z, w, d) => ({ x, z, w, d, l: x - w / 2, r: x + w / 2, t: z - d / 2, b: z + d / 2 })
const walls = [block(1.7, 0, 1, 6), block(-1.7, 0, 1, 6)]
const gap = collisions(walls, [], [])
assert.equal(gap.vehicleBlocked(0, 0, 0, 0), false)
assert.equal(gap.vehicleBlocked(0, 0, Math.PI / 2, 0), true)
assert.equal(gap.vehicleBlocked(0, 0, Math.PI / 3, 0, true), true)
const exit = gap.exitSpot(car, 0)
assert(exit && Math.abs(exit.z) > 2.01)
assert(!insideVehicle(exit.x, exit.z, car, 0))
const trapped = collisions([...walls, block(0, 2.85, 4, 1), block(0, -2.85, 4, 1)], [], [])
assert.equal(trapped.exitSpot(car, 0), null)
const parked = [{ id: 2, x: 1.75, z: 0, yaw: 0 }]
assert(collisions([], parked, []).exitSpot(car, 0).x < 0)
const traffic = [{ x: 1.7, z: 0, vertical: true, m: { userData: { size: { w: 1.7, len: 4 } } } }]
assert(collisions([], [], traffic).exitSpot(car, 0).x < 0)
const grid = collisions(town.solid, [], [])
assert(!grid.walkBlocked(10, 25, { x: 6.11, z: 23.36, yaw: 0 }, 0))
for (let i = 0; i < cars.length; i++) assert(!grid.vehicleBlocked(6.11, 23.36, 0, i))
for (const gate of route) assert(!grid.vehicleBlocked(gate.x, gate.z, 0, 1))
for (let i = -2; i <= 2; i++)
  for (let side of [-1, 1]) assert(grid.blocked(40 + i * 5, -40 + side * 19, 0.32))
for (let i = 0; i < 2500; i++) {
  const x = ((i * 53.47) % 348) - 174,
    z = ((i * 17.863) % 348) - 174,
    r = 0.318
  const hits = town.solid.some((b) => x > b.l - r && x < b.r + r && z > b.t - r && z < b.b + r)
  assert.equal(grid.blocked(x, z, r), hits, 'grid matches collision rectangles')
}
for (const npc of people) assert(!grid.blocked(npc.x, npc.z, 0.318), 'reachable ' + npc.name)
const versions = town.base.map((b) => b.group.geometry.index.version)
town.clearView({ x: 8.76, y: 2.1, z: 31 }, { x: 8.76, z: 27 })
assert(
  town.base.some((b, i) => b.group.geometry.index.version > versions[i]),
  'tree between camera and player is hidden',
)
town.clearView({ x: 0, y: 2, z: 5 }, { x: 0, z: 0 })
assert(
  town.base.some((b, i) => b.group.geometry.index.version >= versions[i] + 2),
  'tree reappears after moving',
)
console.log(
  'PASS vehicle orientation, safe exits, spawn, all gates, obstacles, sight line and collision grid',
)

// The new starter bike must coexist with purchases and the old motorbike saves.
const sport = restoreState({
  vehicle: 5,
  owned: [0, 1, 5],
  colors: [1, 0, 2, 1, 1, 3],
  damage: 28,
  weapon: 2,
  arms: [0, 2],
})
assert.equal(sport.lastBike, 5)
assert.equal(sport.vehicle, 5)
assert.equal(sport.damage, 28)
assert.equal(sport.colors[5], 3)
assert.equal(sport.weapon, 2)
assert(sport.owned.includes(6))
assert(isBike(5) && isBike(6) && !isBike(4))
for (const id of [5, 6, 9, 10]) {
  const m = automobile(id, paints[2])
  const rider = character(4)
  m.userData.roll(15, 0.22)
  seatRider(rider, car, 0.22, id)
  rider.userData.animate(0.5, 0, false, 0, true, 1)
  assert.equal(m.rotation.z, rider.rotation.z)
  m.updateMatrixWorld()
  rider.updateMatrixWorld()
  for (const root of [m, rider])
    root.traverse((child) => {
      assert(child.matrixWorld.elements.every(Number.isFinite))
      if (child.geometry) assert(child.geometry.attributes.position.array.every(Number.isFinite))
    })
}
S.wallet = 90000
shop.open(2)
shop.act('buycar', 5)
assert.equal(S.wallet, 5000)
assert.equal(S.vehicle, 5)
shop.act('job', 1)
shop.update(1, people[8], true, 0)
assert.equal(S.mission.id, 1)
shop.act('cancel')
shop.act('job', 2)
for (const gate of route) shop.update(0.4, gate, true, 12)
assert.equal(S.mission, null)
assert.equal(S.wallet, 150000)
shop.open(5)
S.wallet = 0
S.health = 5
shop.act('eat', 2)
assert.equal(S.health, 5)
S.wallet = 55000
for (const [i, dish] of menu.entries()) {
  const wallet = S.wallet,
    health = S.health
  shop.act('eat', i)
  assert.equal(S.health, health + dish.hp)
  assert.equal(S.wallet, wallet - dish.price)
}
shop.act('eat', 1)
assert.equal(S.health, 100)
const full = S.wallet
shop.act('eat', 0)
assert.equal(S.wallet, full)
console.log('PASS motorbike migration, animation, racing and cafe menu transactions')

const dummy = () => ({
  dataset: {},
  setAttribute() {},
  style: { setProperty() {} },
  querySelector() {
    return this
  },
  remove() {},
  appendChild() {},
  classList: { add() {}, remove() {} },
})
document.createElement = (kind) => (kind === 'canvas' ? stub : dummy())
document.querySelector = dummy
const arena = collisions([], [], [])
const blockedArena = collisions([{ ...block(0, -5, 9, 1), h: 4 }], [], [])
const target = { x: 0, z: -10 }
assert(!clearPath(blockedArena.nearby, car, target))
const camera = new PerspectiveCamera(60, 2, 0.08, 300)
camera.position.set(0, 1.26, 3)
target.role = 'walker'
target.m = character(2)
target.m.position.set(0, 0, -10)
const sight = shotRay(camera, car)
assert.equal(trace(sight, 30, arena.nearby, [target]).actor, target)
assert.equal(trace(sight, 30, blockedArena.nearby, [target]).actor, null)
camera.lookAt(0.91, 1.26, -10)
assert.equal(trace(shotRay(camera, car), 30, arena.nearby, [target]).actor, null)
camera.lookAt(0, 2.9, -10)
assert.equal(trace(shotRay(camera, car), 30, arena.nearby, [target]).actor, null)
let motion = { speed: 24, slip: 0 }
for (let i = 0; i < 24; i++)
  motion = handling(vehicles[8], motion.speed, motion.slip, { x: 1, y: 0, brake: true }, 36, 1 / 60)
assert(motion.sliding && motion.slip > 0.65 && motion.speed < 24)
for (let i = 0; i < 40; i++)
  motion = handling(vehicles[8], motion.speed, motion.slip, { x: 0, y: 0, brake: false }, 36, 1 / 60)
assert(!motion.sliding && motion.slip < 0.08)
assert(!handling(vehicles[8], 4, 0, { x: 1, y: 0, brake: true }, 36, 1 / 60).sliding)
console.log('PASS manual aim, wall cover, high-speed handbrake slip and recovery')
const fighter = character(0)
let lost = 0
const battle = combat(
  new Scene(),
  arena,
  car,
  [],
  () => {},
  (amount) => {
    lost += amount
  },
)
function run(seconds, stars, patrol = []) {
  for (let f = 0; f < seconds * 60; f++) battle.update(1 / 60, stars, patrol, 0, false, 0)
}
run(6, 0)
assert.equal(lost, 0)
assert.equal(battle.foes.length, 0)
run(3, 1)
assert.equal(battle.foes.length, 0, 'a star alone never spawns an opponent')
battle.spawn('rival', 3, -12, 0)
run(3, 1)
assert.equal(battle.foes[0].role, 'rival')
assert.equal(lost, 6, 'the rival fires only during the pursuit')
S.weapon = 0
const rival = battle.foes[0]
fighter.userData.animate(0, 0, false, 0, false, 0, 0)
camera.lookAt(0, 1.3, -10)
battle.attack(false, fighter, 0, false, 0, camera)
assert.equal(rival.hp, rival.max)
camera.lookAt(rival.x, 1.22, rival.z)
for (let i = 0; i < 2; i++) battle.attack(false, fighter, 0, false, 0, camera)
assert(rival.dead)
const patrol = [{ x: 0, z: -14, yaw: Math.PI, crew: [], door: 0.9, parked: false }]
run(1, 1, patrol)
assert.equal(patrol[0].crew.length, 0)
patrol[0].parked = true
run(3.6, 1, patrol)
assert.equal(patrol[0].crew.length, 2)
const officer = patrol[0].crew[0]
assert.equal(officer.role, 'police')
assert(lost > 6)
camera.lookAt(officer.x, 1.22, officer.z)
for (let i = 0; i < 3; i++) battle.attack(false, fighter, 0, false, 0, camera)
assert(officer.dead)
run(18, 1, patrol)
assert(officer.dead && rival.dead && !officer.m.visible)
battle.clear()
const afterFight = lost
run(5, 0)
assert.equal(lost, afterFight)
assert.equal(battle.foes.length, 0)
console.log('PASS manual firing, no auto-lock, rival and police defeat, pursuit cleanup')

// Guard checks face direction at contact. No retaliation after backing away.
for (const [x, z] of [
  [ring.x, ring.z],
  [ring.x + ring.r, ring.z],
  [ring.x - ring.r, ring.z],
])
  assert(!staticGrid.blocked(x, z, 0.35))
for (let x = ring.x - ring.r; x <= ring.x + ring.r; x += 0.25)
  for (let z = ring.z - ring.r; z <= ring.z + ring.r; z += 0.25)
    assert(!staticGrid.blocked(x, z, 0.33), 'ring clears buildings, pond and benches')
const opponent = { x: 0, z: -1.3, angle: Math.PI, spar: true, mode: 'approach' }
const player = { x: 0, z: 0 }
const box = (dt, shield = false, yaw = 0) => boxStep(opponent, player, dt, shield, yaw, true, () => {})
box(0.02)
assert.equal(opponent.mode, 'windup')
assert.equal(box(0.3, true), undefined)
assert.equal(box(0.3, true), 'blocked')
assert.equal(opponent.mode, 'counter')
opponent.mode = 'windup'
assert.equal(box(0.7, true, Math.PI), 'hurt', 'cannot guard from behind')
opponent.mode = 'windup'
player.z = 3
assert.equal(box(0.4), undefined, 'can retreat before contact')
assert(blows[2].damage > blows[1].damage && blows[1].damage > blows[0].damage)
const fighter2 = character(4)
const { arms: armsPose, pivot } = fighter2.userData.joints
fighter2.userData.animate(0, 0, false, 0.55, false, 0, -1, 0, 0, 1, 1, 0)
assert(armsPose[0].rotation.x > armsPose[1].rotation.x)
const turnLeft = pivot.rotation.y
fighter2.userData.animate(0, 0, false, 0.55, false, 0, -1, 0, 0, 1, 1, 1)
assert(armsPose[1].rotation.x > armsPose[0].rotation.x)
assert(turnLeft * pivot.rotation.y < 0)
console.log('PASS park training space, windup, timed block, evasion, combo power and alternating hands')
const s30 = steering(0, 1, 25, false, 1 / 30)
const s60 = steering(steering(0, 1, 25, false, 1 / 60), 1, 25, false, 1 / 60)
assert(Math.abs(s60 - s30) < 1e-6 && s30 < 0.4 && s30 > 0)
assert(steering(s30, 0, 25, false, 1 / 30) < s30)
assert(steering(0, 1, 4, false, 1 / 30) > s30)
for (const [i, spec] of vehicles.entries()) {
  assert.equal(transmission(spec, -1).gear, 'R')
  assert.equal(transmission(spec, 0).gear, 'N')
  assert.equal(transmission(spec, spec.top).gear, 5)
  if (spec.bike) continue
  const auto = automobile(i, paints[spec.paint], false, true)
  const { roll, wheels, brakeLight, chassis } = auto.userData
  assert.equal(wheels.length, 4)
  roll(1, 0.66, true, false, 0.02, 0.04, true)
  assert(brakeLight.visible && chassis.rotation.z === 0.04)
  for (const w of wheels) {
    assert.equal(w.hub.rotation.y !== 0, w.front)
    assert.equal(w.rim.rotation.x !== 0, w.front)
  }
  roll(0.8, 0, false, true)
  assert(!brakeLight.visible)
  const other = automobile(i, paints[spec.paint])
  const same = automobile(i, paints[spec.paint])
  assert.equal(other.children[0].children[0].geometry, same.children[0].children[0].geometry)
  setCarRange(other, 55, 1)
  assert(!other.children[0].visible && same.children[0].visible)
  // the painted shell may sit in a deformation group, so look for the first real mesh
  const near = other.children[0].children.find((c) => c.geometry) ?? other.children[0].children[0]
  assert(other.children[2].geometry.index.count < near.geometry.index.count * 0.25)
  setCarRange(other, 18, 1)
  assert(other.children[0].visible)
}
console.log(
  'PASS progressive steering, gearbox, brake lamps, tire roll, handbrake lock, shared car meshes and distance detail',
)

for (const { points } of links) {
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1],
      b = points[i],
      yaw = Math.atan2(b.x - a.x, a.z - b.z)
    for (const dir of [-1, 0, 1]) {
      const x = b.x + dir * Math.cos(yaw) * 2.35,
        z = b.z + dir * Math.sin(yaw) * 2.35
      assert(!grid.vehicleBlocked(x, z, yaw, 4), 'clear shortcut ' + x + ' ' + z)
    }
  }
}
for (const v of [true, false])
  for (const dir of [-1, 1])
    for (const road of axes)
      for (let k = -251; k < 251; k += 0.37) {
        const p = lane(v, road, k, dir),
          q = lane(v, road, k + 0.1, dir)
        assert(
          !grid.vehicleBlocked(p.x, p.z, Math.atan2(q.x - p.x, p.z - q.z), 4),
          'clear arterial ' + JSON.stringify(p),
        )
      }
assert(deck(40, -80) > 3.6 && deck(14, -80) === 0 && deck(66, -80) === 0)
const around = routePoints({ x: 0, z: -45 }, { x: 0, z: -123 })
assert(around.every((v) => dist(v, squares[0]) > 7))
console.log('PASS city lanes in both directions, raised bridge, roundabouts and curved shortcuts')
const townScene = new Scene()
for (const player of [
  { x: 10, z: 25 },
  { x: 47, z: -80 },
  ...people,
  ...links.map(({ points: p }) => p[14]),
]) {
  const fleet = []
  const unit = dispatch(townScene, grid, fleet, player, 0)
  assert(unit && dist(unit, player) >= 68)
  for (let i = 0; i < 720 && !unit.parked; i++) {
    const last = { x: unit.x, z: unit.z }
    stepPatrol(unit, player, 1 / 60, 1, grid, fleet, i / 60)
    assert(dist(last, unit) < 0.31)
    assert(!grid.blocked(unit.x, unit.z, 1))
  }
  assert(
    unit.parked && dist(unit, player) < 18,
    'patrol arrival ' + JSON.stringify([player.x, player.z, unit.x, unit.z, unit.route]),
  )
}
console.log('PASS distant dispatch, road following, controlled stop at shops, bridge and six shortcuts')
const testPos = { x: 10, z: 25, yaw: 0 }
let hits = 0
const br = combat(
  townScene,
  grid,
  testPos,
  [],
  () => {},
  () => hits++,
)
assert(br.gang.start())
const chief = br.foes[0]
assert(chief.boss && dist(chief, testPos) > 30)
function tick(n) {
  for (let i = 0; i < n * 30; i++) {
    br.gang.update(1 / 30, false)
    br.update(1 / 30, 0, [], 0, false, 0)
  }
}
tick(7)
assert.equal(br.foes.length, 3)
assert(!hits)
tick(17)
assert(hits > 0, 'gang reaches player ' + JSON.stringify(br.foes.map((a) => [a.x, a.z, a.engage])))
br.clearPolice()
assert.equal(br.foes.length, 3)
chief.dead = true
chief.fall = 0
tick(1)
assert.equal(br.gang.phase, 'defeated')
assert.equal(S.shahin.victories, 1)
tick(10)
assert(!br.gang.active && br.foes.length === 0)
console.log(
  'PASS gang assembles outside player view, sends warning, advances, attacks, retreats and remembers',
)
const stolen = restoreState({
  vehicle: 8,
  owned: [0, 1],
  lastCar: 1,
  theft: { original: 1, damage: 13, paint: 3 },
})
assert(!stolen.owned.includes(8) && stolen.damage === 13 && stolen.lastCar === 1 && stolen.vehicle === 8)
stolen.damage = 40
assert.equal(stolen.damageByVehicle[8], 0)
console.log('PASS stolen car and garage have independent ownership and wear')
assert(br.gang.start())
tick(7)
assert.equal(br.foes.length, 4, 'a defeated leader gathers another associate next time')
const lastReport = { ...testPos }
Object.assign(testPos, { x: -148, z: -141 })
tick(5)
assert.equal(br.gang.phase, 'retreat')
assert(br.foes.every((a) => a.retreat && !a.engage))
assert.equal(S.shahin.escapes, 1)
assert.equal(restoreState(JSON.parse(JSON.stringify(S))).shahin.escapes, 1)
tick(10)
assert(!br.gang.active)
Object.assign(testPos, lastReport)
S.shahin.rest = 1
const autoGang = combat(
  new Scene(),
  grid,
  testPos,
  [],
  () => {},
  () => {},
)
autoGang.gang.update(2, true)
assert(!autoGang.gang.active)
autoGang.gang.update(2, false)
assert(!autoGang.gang.active)
assert(autoGang.gang.start())
console.log('PASS explicit encounter, larger gang after defeat, escape and saved memory')
{
  const save = restoreState({ rounds: [-1, 15, 7], circle: { state: '__proto__', clues: -1 } })
  assert.deepEqual(save.rounds, [12, 15, 6, 32, 24, 8])
  assert.equal(save.circle.state, 'scheme')
  assert.equal(save.circle.clues, 0)
  const c = restoreCircle()
  const arrivals = []
  for (let i = 0; i < 330; i++) {
    const msg = circleStep(c, 1, false, 25)
    if (msg) arrivals.push(msg)
  }
  assert.equal(c.count, 9)
  assert.equal(arrivals.length, 3)
  for (const point of sanctuaries) {
    assert(arrivals.some((s) => s.includes(point.place)))
    assert(!grid.blocked(point.x, point.z, 3.8))
  }
  circleStep(c, 0.1, false, 6)
  assert.equal(c.state, 'threaten')
  circleStep(c, 0.1, false, 2)
  assert.equal(c.state, 'confront')
  assert(decide(c, 'oppose'))
  assert(!decide(c, 'assist'))
  assert.equal(c.count, 7)
  circleStep(c, 40, false, 30)
  assert.equal(c.state, 'retreat')
  circleStep(c, 6, false, 30)
  assert.equal(c.state, 'scheme')
  const resumed = restoreState(JSON.parse(JSON.stringify({ circle: c }))).circle
  assert.equal(resumed.history, 'oppose')
  for (let i = 0; i < 3; i++) {
    circleStep(resumed, 0.1, false, 2)
    circleStep(resumed, 0.1, false, 2)
    assert(i === 0 ? decide(resumed, 'listen') : evidence(resumed, i, i === 1 ? 'private' : 'page'))
    assert(!decide(resumed, 'listen'))
    circleStep(resumed, 14, false, 2)
  }
  assert(decide(resumed, 'oppose'))
  assert.equal(resumed.state, 'defeated')
  circleStep(resumed, 500, false, 2)
  assert.equal(resumed.count, 0)
  const people = [],
    scene = new Scene(),
    pos = { x: 22, z: -39 }
  S.circle = restoreCircle({ count: 9 })
  const group = buildCircle(scene, pos, people)
  for (let j = 0; j < 20; j++) group.update(0.1, j / 10, false, () => {})
  assert.equal(people.length, 10)
  assert(group.near() && group.actors[0].m.visible)
  group.update(0.1, 2, true, () => {})
  assert.equal(S.circle.state, 'retreat')
  console.log('PASS autonomous cult growth at three clear sites, memory, retreat and peaceful ending')
}
{
  const player = { x: 12, z: 0 },
    station = { x: 8, z: 0 }
  const net = radio()
  net.sight(player, 0)
  player.x = 16
  net.scan(player, 0.2, [station], [], () => true)
  const lead = intercept({ unit: 1, x: -32, z: 0 }, net.report)
  assert(lead.x > intercept({ unit: 0, x: -32, z: 0 }, net.report).x)
  player.x = 20
  net.scan(player, 0.4, [station], [], () => false)
  assert.equal(net.report.x, 16)
  assert.equal(net.report.visible, false)
  assert.equal(intercept(station, net.report).x, 16)
  assert(inLane(station, player, { x: 11, z: 0.3 }, 0.5))
  assert(!inLane(station, player, { x: 11, z: 1.9 }, 0.5))
  console.log('PASS dispatch shares last sighting, leads moving targets, checks friendly line of fire')
}
{
  const wall = { x: 0, z: -2.95, w: 14, d: 2 }
  const head = contact(0, 0, 0, 0, 0, -18, wall)
  const glance = contact(0, 0, 0, 0, 17, -4, wall)
  assert(head.speed < 0 && head.cost > glance.cost && glance.cost === 0)
  assert(head.v === -1)
  assert.equal(contact(1, 0, 0, 0, 0, -18, wall).u, 0)
  const away = contact(0, 0, 0, 0, 0, -18, { ...wall, auto: { speed: 12, yaw: 0, traffic: true } })
  assert(away.cost < head.cost)
  const s = restoreState({ damage: 27, dentsByVehicle: [[[1, -1, 27]]] })
  assert.deepEqual(
    normalizeDents([
      [3, 4, 0],
      [1, 1, 18],
      [NaN, 2, 2],
    ]),
    [[1, 1, 18]],
  )
  const car = automobile(0, 0xeeeeee, false, true)
  const pos = car.userData.chassis.children[0].geometry.attributes.position
  const copy = pos.array.slice()
  car.userData.deform(s.damage, s.dents)
  assert(pos.array.some((v, i) => Math.abs(v - copy[i]) > 0.05))
  for (let i = 0; i < copy.length; i += 3)
    if (copy[i + 2] > 0) assert.equal(copy[i + 2], pos.array[i + 2])
  s.damage = 0
  assert.equal(s.dents.length, 0)
  car.userData.deform(0)
  assert.deepEqual(pos.array, copy)
  console.log('PASS closing speed, glancing contacts, local crumple, save validation and repair')
}
{
  for (let i = 0; i < 6; i++)
    for (let id = 0; id < 3; id++) {
      const m = character(i)
      const { arms, wrists, elbows } = m.userData.joints
      for (const lift of [0, 0.5, 1]) {
        m.userData.animate(0.57, 0.4, false, 0, false, 0.51, id, 0.1, 0, lift, 0.2, 0, 0, 0, 0)
        const gun = m.userData.tip.parent
        for (let j = 0; j < 2; j++) {
          assert(arms[j].visible)
          assert.equal(wrists[j].parent, elbows[j])
          assert.equal(elbows[j].parent, arms[j])
          assert.equal(wrists[j].position.length(), 0.282)
        }
        const error = gun
          .getWorldPosition(new Vector3())
          .distanceTo(wrists[1].getWorldPosition(new Vector3()))
        assert(error < 0.002)
      }
    }
  console.log(
    'PASS connected elbows and wrists keep primary grip aligned across all models and weapon poses',
  )
}
{
  const cop = { ...car, role: 'police', order: 0 }
  assert(withinView(cop, target, 18))
  assert(!withinView(cop, target, 7))
  assert(!withinView(cop, { x: 0, z: 9 }, 24))
  assert(withinView(cop, { x: 0, z: 2 }, 24))
  const van = { x: 1.26, z: -5, yaw: Math.PI / 2 }
  assert(carCover(cop, target, van, 0))
  assert(!carCover(cop, target, { ...van, yaw: 0 }, 0))
  assert(!carCover(cop, target, van, 5))
  assert(!carCover(cop, target, { ...van, z: -14 }, 1))
  const report = { x: 0, z: -1.6, vx: 0, vz: -4, when: 8, visible: false }
  const open = () => false
  const left = searchPoint(cop, report, open)
  const right = searchPoint({ ...car, order: 1 }, report, open)
  assert(left.x * right.x < 0)
  assert.equal(searchPoint(cop, report, open), left)
  assert.equal(
    searchPoint({ ...car, order: 1 }, report, () => true),
    report,
  )
  assert.equal(nextEscape({ ...report, visible: true }, 22, 0), Infinity)
  assert.equal(nextEscape(report, 9, 0), 6)
  assert.equal(nextEscape(report, 9, 4), 7)
  assert.equal(nextEscape(report, 16, 4), 0)
  let hits = 0
  const search = combat(
    new Scene(),
    blockedArena,
    target,
    [],
    () => {},
    () => {
      hits++
    },
  )
  const team = search.spawn('police', 0, 0, 0)
  team.report = report
  for (let i = 0; i < 145; i++) search.update(1 / 60, 1, [], 0, false, 0)
  assert.equal(team.state, 'search')
  assert.equal(hits, 0)
  assert(team.sweepGoal)
  console.log(
    'PASS foot search behind a wall, line of sight, parked cover, split search and escape clocks',
  )
}
{
  assert.equal(refillCount(0, 4), 12)
  assert.equal(refillCount(1, 2), 30)
  assert.equal(refillCount(2, 1), 2)
  assert.equal(refillCount(2, 6), 6)
  for (let i = 0; i < 6; i++) {
    const m = character(i)
    const { wrists } = m.userData.joints
    for (const id of [0, 1, 2]) {
      for (const phase of [0, 0.16, 0.27, 0.39, 0.5, 0.72, 0.92, 1]) {
        m.userData.animate(0.57, 0.4, false, 0, false, 0, id, 0.1, 0, 0, 0.2, 0, 0, 0, phase)
        const gun = m.userData.tip.parent
        assert(
          gun.getWorldPosition(new Vector3()).distanceTo(wrists[1].getWorldPosition(new Vector3())) <
            0.002,
        )
        if (id === 2) assert.equal(gun.userData.shell.visible, phase > 0.24 && phase < 0.725)
        else if (phase === 1) assert.equal(gun.userData.clip.position.length(), 0)
        if (phase === 0.5) {
          const left = wrists[0].getWorldPosition(new Vector3())
          const accessory = gun.userData.clip || gun.userData.shell
          const grip =
            id === 2
              ? new Vector3(-0.04, -0.055, 0.019)
              : new Vector3(-0.046, id ? -0.148 : -0.139, id ? -0.238 : 0.04)
          const error = accessory.localToWorld(grip).distanceTo(left)
          assert(error < 0.007, 'left hand off magazine ' + error + ' ' + i + ' ' + id)
        }
      }
    }
    m.userData.animate(1, 0, false, 0, true, 0, -1)
    for (let j = 0; j < 2; j++) {
      const expected = new Vector3((j ? 1 : -1) * 0.35, 1.207 - (i >= 3 ? 0.252 : 0.207), -0.78)
      const error = expected.distanceTo(wrists[j].getWorldPosition(new Vector3()))
      assert(error < 0.012, 'handlebar missed by ' + error + ' for ' + i)
    }
  }
  console.log(
    'PASS six rider poses, staged magazine grip, shell visibility and individual shell loading',
  )
}
{
  for (const id of carList) {
    const auto = automobile(id, 0x114355, false, true)
    const s = suspension()
    s.strike({ impact: 22, cost: 23, v: -1, u: 0.84 })
    s.step(0.065, 0, 0, id === 4)
    assert(s.pitch < -0.01 && s.roll > 0.01 && s.hazard)
    auto.userData.roll(0, 0, false, false, s.pitch, s.roll, false, s.hazard)
    assert(auto.userData.hazards.visible)
    const pos = auto.userData.hazards.geometry.attributes.position
    assert(pos.count > 0 && pos.array.every(Number.isFinite))
    s.step(0.31, 0, 0, id === 4)
    assert(!s.hazard)
    s.step(0.36, 0, 0, id === 4)
    assert(s.hazard)
    for (let i = 0; i < 165; i++) s.step(1 / 30, 0, 0, id === 4)
    assert(Math.abs(s.pitch) < 0.00001 && Math.abs(s.roll) < 0.00001 && !s.hazard)
    auto.userData.roll(0)
    assert(!auto.userData.hazards.visible)
  }
  console.log(
    'PASS all car bodies respond to offset impacts, settle on their suspension and stop blinking',
  )
}
{
  for (let id = 0; id < 6; id++) {
    const m = character(id)
    const neck = m.userData.joints.neck
    const geom = neck.children[0].children[0].geometry
    const pos = geom.attributes.position.array
    const saved = pos.slice()
    for (const mood of [1, 2, 3]) {
      neck.userData.expression(mood)
      assert(pos.every(Number.isFinite))
      assert(pos.some((value, j) => Math.abs(value - saved[j]) > 0.004))
    }
    neck.userData.expression(0)
    assert.deepEqual(saved, pos)
  }
  console.log('PASS six neutral faces restored exactly after three facial expressions')
}
{
  const c = restoreCircle({ clues: 1, state: 'scheme' })
  assert.equal(evidence(c, 2, 'page'), false)
  assert(evidence(c, 1, 'signed'))
  assert(!evidence(c, 1, 'private'))
  const reloaded = restoreCircle(JSON.parse(JSON.stringify(c)))
  assert.equal(reloaded.private, false)
  assert(evidence(reloaded, 2, 'page'))
  reloaded.state = 'confront'
  assert(decide(reloaded, 'oppose'))
  assert.equal(reward(reloaded), 18000)
  assert(!decide(reloaded, 'oppose'))
  assert(!evidence(reloaded, 2, 'page'))
  console.log('PASS older save, signed receipt, alternate reward and repeat collection rejected')
}
{
  const x = 0,
    z = 0
  const scene = new Scene()
  const suspect = { x, z: -8 }
  const unit = dispatch(scene, arena, [], suspect, 0)
  Object.assign(unit, { x, z, yaw: 0, parked: true, door: 0.41 })
  let damage = 0
  const city = combat(
    scene,
    arena,
    suspect,
    [],
    () => {},
    () => damage++,
  )
  const dt = 1 / 60
  const officers = unit.crew
  const report = { x, z: -8, visible: true, vx: 0, vz: 0 }
  function advance(frames) {
    for (let i = 0; i < frames; i++) {
      stepPatrol(unit, report, dt, 1, arena, [unit], i / 60)
      city.update(dt, 1, [unit], 0, false, 0)
    }
  }
  advance(110)
  assert.equal(officers.length, 2)
  const survivor = officers[0]
  survivor.hp = 39
  officers[1].dead = true
  officers[1].fall = 0
  Object.assign(report, { z: -38, vz: -11 })
  suspect.z = -38
  advance(165)
  assert(survivor.seated)
  assert(!unit.parked)
  assert(!survivor.m.visible)
  assert(unit.z < 0)
  assert(!officers[1].m.visible || officers[1].dead)
  report.vz = 0
  advance(390)
  assert(unit.parked)
  assert.equal(officers[0], survivor)
  assert.equal(survivor.hp, 39)
  assert(!survivor.seated)
  assert(officers[1].dead)
  assert.equal(city.foes.length, 2)
  console.log('PASS foot pursuit to patrol car and back, same officer health, no extra crew')
}
{
  const q = restoreState({ tracked: 16 }).report
  assert.equal(q.step, 0)
  assert.equal(restoreReport({ step: -1 }).step, 0)
  assert.equal(restoreState({ tracked: 16 }).tracked, 16)
  assert.equal(restoreState({ tracked: 18 }).tracked, 18)
  assert.equal(assignment(q, true, false, true, false, 0), 'سوار کردن سایه')
  assert.equal(assignment(q, true, false, true, true, 0), 'گفت‌وگو با سایه')
  assert(!assignment(q, true, false, true, false, 12))
  assert.equal(fare(q), 33000)
  assert(!issue(q, S.circle, 'paper'))
  q.step = 1
  assert.equal(assignment(q, false, true, true, false, 0), 'توقف برای گزارش')
  q.step = 2
  assert.equal(assignment(q, false, true, false, false, 0), 'دوربین خبری')
  q.step = 3
  q.impacts = 2
  assert.equal(issue(q, { state: 'scheme' }, 'neighbors'), 27000)
  assert(!issue(q, S.circle, 'neighbors'))
  assert.equal(restoreReport({ ...q }).earned, 27000)
  assert.equal(headline(q, { state: 'defeated' }), 'حلقهٔ خورشید به غرب شهر رسید')
  const other = restoreReport({ step: 3 })
  assert.equal(issue(other, { state: 'defeated', ending: 'peace' }, 'paper'), 36000)
  assert(headline(other, {}).includes('دفتر'))
  assert(!grid.vehicleBlocked(35, -5.7, 0, 0))
  assert(!grid.vehicleBlocked(-100, 5.7, Math.PI, 0))
  assert(grid.blocked(newsroom[1].x, newsroom[1].z, 0.32))
  assert(grid.blocked(newsroom[0].x - 2.85, newsroom[0].z - 0.68, 0.32))
  assert(!grid.blocked(newsroom[0].x, newsroom[0].z, 0.32))
  console.log(
    'PASS news assignment, parking, checkpoint migration, two editions, driving bonus and story memory',
  )
}
{
  const unit = { x: 0, z: 0, yaw: 0, speed: 14, parked: false }
  const other = { x: -8, z: -12, yaw: Math.PI / 2, speed: 9 }
  assert.equal(yieldToUnit(other, unit), 'wait')
  assert.equal(yieldToUnit({ ...other, x: 9 }, unit), false)
  assert.equal(yieldToUnit({ ...other, x: 1, yaw: 0 }, unit), 'side')
  assert.equal(yieldToUnit(other, { ...unit, parked: true }), false)
  assert.equal(evade({ x: 1, z: -8 }, unit, 10), 1)
  assert.equal(evade({ x: -1, z: -8 }, unit, 10), -1)
  assert(!evade({ x: 1, z: 7 }, unit, 10))
  assert(!evade({ x: 1, z: -2 }, unit, 0))
  assert.equal(evade({ x: 1, z: 6 }, unit, -7), 1)
  console.log(
    'PASS pedestrians watch moving and reversing vehicles, civilian drivers yield to a crossing patrol',
  )
}
{
  assert.equal(restoreState({}).driveView, 0)
  assert.equal(restoreState({ driveView: 4 }).driveView, 0)
  for (let i = 0; i < 4; i++) assert.equal(restoreState({ driveView: i }).driveView, i)
  for (let i = 0; i < vehicles.length; i++) {
    const lens = drivingLens(i)
    assert(lens.height > 1.1 && lens.height < 2 && (vehicles[i].bike ? lens.side === 0 : lens.side < 0))
    const state = clusterState(i, -5, 1.3)
    assert.equal(state.kmh, 18)
    assert.equal(state.rev, 1)
    assert.equal(clusterState(i, 110, 0).speed, 1)
  }
  assert(drivingLens(4).height > drivingLens(8).height)
  assert.equal(swept(0.5, 0, [0], 0.1, 1), true)
  assert.equal(swept(0.5, 0, [0], 1, 0.1), true)
  assert.equal(swept(0.5, 0, [0], 1, 1.2), false)
  assert.equal(swept(2, 0, [0], 0.01, 1.4), false)
  assert.equal(swept(0, -0.7, [0], 0.01, 1.4), false)
  assert(bladeAngle(0.5) > 1.5 && bladeAngle(0) === bladeAngle(1))
  console.log('PASS cockpit saves, 12 instrument setups and forward and reverse wiper sweeps')
}
{
  assert(raining(0, 7.4) && raining(0, 20) && !raining(1, 20) && raining(2, 12) && !raining(0, 12))
  const stopping = (v, wet, dt) => {
    let speed = 20,
      d = 0
    for (let i = 0; i < 500 && speed > 0; i++) {
      speed = handling(v, speed, 0, { x: 0, y: -1, brake: false }, v.top, dt, wet).speed
      d += dt * speed
    }
    assert.equal(speed, 0)
    return d
  }
  for (const v of vehicles) {
    const dry = stopping(v, false, 1 / 60),
      wet = stopping(v, true, 1 / 60)
    assert(wet > dry * 1.25 && wet < dry * 1.35)
    assert(Math.abs(stopping(v, true, 1 / 30) - wet) < 0.2)
  }
  console.log('PASS weather modes and wet stopping distance at 72 km/h on all vehicles')
}
{
  for (const x of axes)
    for (const z of axes)
      for (let tick = 0; tick < 200; tick++) {
        const a = trafficLight(tick / 10, true, x, z),
          b = trafficLight(tick / 10, false, x, z)
        assert(a === 'red' || b === 'red')
      }
  const a = { vertical: true, road: 0, dir: -1, speed: 10, a: 18 }
  assert.equal(trafficLight(6, true), 'green')
  assert.equal(trafficLight(8, true), 'amber')
  assert.equal(trafficLight(9.2, true), 'red')
  assert.equal(trafficLight(9.2, false), 'red')
  assert.equal(signalLimit(a, 6), Infinity)
  assert.equal(signalLimit(a, 8), Infinity)
  assert(signalLimit(a, 11) < 10)
  assert.equal(signalLimit({ ...a, a: 13.3 }, 11), 0)
  assert.equal(signalLimit({ ...a, a: -66.7 }, 11), Infinity)
  assert.equal(signalLimit({ ...a, vertical: false, a: 13.3 }, 11), Infinity)
  for (const vertical of [true, false])
    for (const dir of [-1, 1])
      for (const dt of [1 / 60, 1 / 15]) {
        const b = { vertical, dir, speed: 12, road: 0, a: -dir * 27 }
        for (let i = 0; i < 5 / dt; i++) {
          b.speed = Math.min(12, signalLimit(b, (vertical ? 10 : 0) + dt * i))
          b.a += b.speed * dir * dt
        }
        assert(Math.abs(Math.abs(b.a) - 13.35) < 0.08 && b.speed === 0)
      }
  console.log(
    'PASS perpendicular light interlock, yellow, line braking on all approaches and free roundabout',
  )
}
{
  assert.deepEqual(restoreState({}).cup, restoreCup(null))
  assert.deepEqual(
    restoreState({ cup: { form: [-1, 12, null, 1], best: ['x', 0, 1e9, -1], course: 7 } }).cup.form,
    [0, 0, 0, 1],
  )
  for (const course of courses) {
    assert(course.total > 400)
    assert(course.gates.every((g, i) => !i || g.s - course.gates[i - 1].s > 21))
    for (let s = 0; s < course.total; s += 0.4)
      for (const lane of [-2.4, 0, 2.4]) {
        const q = course.at(s, lane)
        assert(!staticGrid.vehicleBlocked(q.x, q.z, q.yaw, 8), 'blocked at ' + JSON.stringify(q))
      }
  }
  console.log('PASS route clearance on bridge and curves, gated progress and compatible race data')
}
{
  for (const course of [0, 1])
    for (const bike of [false, true]) {
      let previous = Infinity
      for (let k = 0; k <= 4; k++) {
        const cup = restoreCup({ course, bike, form: Array(4).fill(k) })
        const r = eventRace(cup)
        const p = { x: -110, z: -110 }
        for (let i = 0; i < 2000 && r.rival.time == null; i++) {
          const was = r.rival.s
          r.elapsed += 0.05
          raceAI(r, p, 0.05)
          assert(r.rival.s >= was && r.rival.s - was < 2.1)
          assert(Number.isFinite(r.rival.x) && Number.isFinite(r.rival.z))
        }
        assert(r.rival.time < previous && r.rival.time > 10 && r.rival.time < r.limit)
        previous = r.rival.time
        assert(r.decisions <= Math.ceil(r.elapsed * 8) + 1)
      }
      const cup = restoreCup({ course, bike })
      const r = eventRace(cup)
      for (let s = 0.4; s <= r.course.total + 1; s += 0.8) {
        playerProgress(r, r.course.at(s, 1))
        if (r.step === r.course.gates.length) break
      }
      const idx = course * 2 + Number(bike)
      r.elapsed = 25
      const first = settleRace(r, cup)
      assert(first.won && first.better && first.prize === r.course.purse)
      assert.equal(settleRace(r, cup), null)
      assert.equal(cup.wins, 1)
      assert.equal(cup.finishes, 1)
      assert.equal(cup.best[idx], 25000)
      assert.equal(cup.form[idx], 1)
      const restart = eventRace(cup)
      restart.step = r.step
      restart.rival.time = 23
      restart.elapsed = 24.8
      const second = settleRace(restart, cup)
      assert(!second.won && second.better && second.prize === 12000 + r.course.purse / 4)
      assert.equal(cup.form[idx], 0)
      assert.deepEqual(restoreState({ cup }).cup, cup)
    }
  console.log('PASS AI pace for 20 combinations, race completion, record, win and single payout')
}
{
  const r = eventRace(restoreCup(null))
  const g = r.course.gates[0]
  playerProgress(r, r.course.at(g.s - 1))
  assert(!playerProgress(r, r.course.at(g.s + 1, 9)))
  assert(!playerProgress(r, r.course.at(g.s - 1)))
  assert(playerProgress(r, r.course.at(g.s + 1)))
  assert.equal(r.step, 1)
  assert.equal(resetAtGate(r).s, g.s)
  assert.equal(r.recovery, 3)
  assert(!playerProgress(r, r.course.at(r.course.total)))
  assert.equal(r.step, 1)
  assert.equal(settleRace(r, restoreCup(null)), null)
  const car = r.course.at(8, -2.36)
  for (let i = 0; i < 80; i++) raceAI(r, car, 0.05)
  assert(r.rival.s > 14)
  assert(brakeCurve(r.course, 0, 10, 33, 10) > brakeCurve(r.course, g.s, 10, 33, 10))
  console.log('PASS passing slower driver, recovery delay, missed arch, reverse and shortcut')
}

// Free-roam regression checks for 1.18
{
  const { chapters, clans, restoreBook, task, progress } = await import('./src/casebook.js')
  let b = restoreBook()
  for (let id of [0, 0, 0, 0, 1, 1, 2, 2, 3, 3]) {
    b.job = { id, step: 0 }
    const job = task(b)
    for (let i = 0; i < job.path.length; i++) {
      assert.equal(b.job.step, i)
      b = restoreState(JSON.parse(JSON.stringify({ book: b }))).book
      assert.equal(progress(b)?.reward, i === job.path.length - 1 ? job.reward : undefined)
    }
    assert.equal(progress(b), null)
  }
  assert.equal(b.chapter, chapters.length)
  assert.deepEqual(
    b.rep,
    clans.map(() => 2),
  )
  assert.equal(restoreBook({ job: { id: -2 } }).job, null)
  assert(!restoreState({ wanted: 5 }).bounty)
  assert(restoreState({ wanted: 6 }).bounty)
  assert(restoreState({ wanted: 0, bounty: true }).bounty)
  console.log('PASS four story chapters, six group contracts, checkpoint recovery and one-time rewards')
}
{
  S.bounty = false
  S.weapon = 0
  const p = { x: -200, z: 40, yaw: 0 }
  const game = combat(
    new Scene(),
    arena,
    p,
    [],
    () => {},
    () => {},
  )
  const crew = game.district
  for (let i = 0; i < 240; i++) crew.update(0.1, 5, false, () => {})
  assert.equal(game.foes.length, 5)
  assert(!crew.active)
  assert(game.foes.every((a) => !a.engage))
  p.z = 38
  assert(game.attack(true, null, 0, false, 0, null))
  crew.update(0.1, 0, false, () => {})
  assert(crew.active)
  assert(game.foes.some((a) => a.engage))
  crew.stop()
  Object.assign(p, { x: 10, z: 25 })
  crew.update(0.1, 5, false, () => {})
  assert.equal(game.foes.length, 0)
  crew.update(0.1, 6, false, () => {})
  assert(S.bounty && game.foes.some((a) => a.role === 'hunter'))
  crew.stop()
  Object.assign(p, { x: 45, z: 86 })
  crew.update(0.1, 0, false, () => {})
  assert(game.foes.some((a) => a.role === 'hunter'))
  const hunter = game.foes[0]
  Object.assign(hunter, { x: 45, z: 76 })
  crew.update(0.1, 0, false, () => {})
  assert(hunter.engage)
  console.log(
    'PASS peaceful visits, direct provocation, no hunters at five stars and permanent pursuit at six',
  )
}
{
  const c = new PerspectiveCamera(60, 2, 0.08, 300)
  c.position.set(0, 1.3, 3)
  c.lookAt(0, 1.3, -10)
  for (const world of [arena, blockedArena]) {
    const ag = combat(
      new Scene(),
      world,
      { x: 0, z: 0, yaw: 0 },
      [],
      () => {},
      () => {},
    )
    const rival = ag.spawn('police', 0, -10, 0)
    assert.equal(ag.retaliate(c, 0), false)
    rival.attacked = true
    assert.equal(ag.retaliate(c, 0), world === arena)
    const other = ag.spawn('wolf', 0, -2, 0)
    assert(!ag.retaliate(c, 0))
    other.dead = true
    c.lookAt(6, 1.2, -10)
    assert(!ag.retaliate(c, 0))
    c.lookAt(0, 1.3, -10)
    rival.dead = true
    assert(!ag.retaliate(c, 0))
  }
  console.log(
    'PASS reticle fires only on previous attacker, respects cover, bystander, defeated and off-centre targets',
  )
}

// 1.19 | Feed the actual city collision grid and actors fixed timesteps.
{
  const actor = character(6)
  assert.equal(restoreState({ avatar: 6 }).avatar, 6)
  assert.equal(restoreState({ avatar: 7 }).avatar, 0)
  for (const ride of [true, false])
    for (const w of [-1, 0, 1, 2, 3, 4, 5]) {
      actor.userData.joints.neck.userData.expression((w + 1) % 4)
      actor.userData.animate(0.7, 0.82, false, 0, ride, 0, w, 0.16, 0, 1, 9)
      actor.updateMatrixWorld(true)
      actor.traverse((n) => {
        assert(n.matrixWorld.elements.every(Number.isFinite))
        if (n.isMesh)
          for (const attrib of Object.values(n.geometry.attributes))
            assert(attrib.array.every(Number.isFinite))
      })
    }
  console.log('PASS hero, 7 saved identities, rider, on-foot and all weapon poses')
}
{
  const victim = { x: -10.51, z: -38, role: 'walker', dead: false, hp: 52 }
  const contact = { x: -10.91, z: -39, role: 'merchant', dead: false, hp: 52 }
  const p = { x: 22, z: 5, yaw: 0 }
  let hurt = 0
  const battle = combat(
    new Scene(),
    staticGrid,
    p,
    [],
    () => {},
    () => hurt++,
    [contact, victim],
  )
  const run = (seconds, hour, riding = false) => {
    for (let i = 0; i < seconds * 30; i++) {
      battle.mask.update(1 / 30, false, riding, hour)
      battle.update(1 / 30, 0, [], 0, riding, 0)
    }
  }
  assert.equal(streetHour({ hour: 2, day: 1 }), 12)
  assert.equal(streetHour({ hour: 12, day: 3 }), 22)
  assert(!staticGrid.blocked(maskHome.x, maskHome.z, 0.42))
  assert(staticGrid.blocked(-14, -40, 0.35))
  run(2, 10)
  const clown = battle.mask.position
  assert(clown.work)
  run(11, 18.99)
  assert(!victim.dead && clown.routine === 'deliver')
  run(7, 12)
  assert(clown.work)
  run(1, 19)
  assert(!contact.dead && victim.dead)
  p.x = -6
  p.z = -34
  run(0.1, 22, true)
  assert.equal(clown.routine, 'chase')
  assert(!clown.engage)
  run(4, 23)
  assert(hurt > 0)
  p.x = -26
  p.z = -40
  run(0.2, 2)
  assert.equal(clown.routine, 'search')
  assert(clown.destination.x !== p.x)
  run(6.5, 2)
  assert.equal(clown.routine, 'prowl')
  run(22, 6)
  assert.equal(hurt > 0, true)
  assert(clown.routine === 'deliver' || clown.routine === 'work')
  battle.mask.update(0.1, true, false, 14)
  assert(!battle.foes.length)
  console.log(
    'PASS workshop shift, vehicle sighting, cover, night attacks, lost contact, dawn and suspension',
  )
}
{
  const target = { x: 1, z: 28, visible: true, vx: 0, vz: 0, yaw: 0 }
  const room = new Scene(),
    units = [],
    grid = collisions(town.solid, [], [], units)
  const battle = combat(
    room,
    grid,
    target,
    [],
    () => {},
    () => {},
  )
  let prev = 0
  for (let stars = 1; stars <= 6; stars++) {
    const k = pursuitLevel(stars)
    assert(k.units === stars)
    assert(nextEscape({ when: 10, visible: false }, 10, 10, stars) > prev)
    prev = nextEscape({ when: 10, visible: false }, 10, 10, stars)
    const unit = dispatch(room, grid, units, target, 0)
    assert(unit && dist(unit, target) >= 68)
    for (let j = 0; j < 39; j++)
      for (const c of units) stepPatrol(c, target, 1 / 30, stars, grid, units, j / 30)
  }
  for (let i = 0; i < 540; i++) {
    for (const c of units) stepPatrol(c, target, 1 / 30, 6, grid, units, i / 30)
    battle.update(1 / 30, 6, units, 0, false, 0)
  }
  console.log(
    'patrol arrivals',
    units.map((u) => [Math.round(dist(u, target)), u.crew.length]),
  )
  assert(battle.foes.length >= 8)
  battle.retire(units[0])
  assert(!battle.foes.some((a) => a.squad === units[0]))
  console.log('PASS 1–6 dispatch curve and longer search, reinforcements, crew cleanup')
}
{
  S.bounty = false
  for (const [x, z, role] of [
    [-70, -39, 'panther'],
    [70, 43, 'wolf'],
    [-200, 40, 'panther'],
    [40, 200, 'wolf'],
  ]) {
    const p = { x: x + 2, z: z + 9, yaw: 0 },
      cars = [],
      scene = new Scene(),
      grid = collisions(town.solid, [], [], cars)
    let injured = 0,
      deadCops = 0,
      fallen = 0
    const battle = combat(
      scene,
      grid,
      p,
      [],
      () => {},
      () => injured++,
      [],
      () => cars,
    )
    const allies = new Set(),
      cops = new Set()
    const balance = S.wallet
    for (let i = 0; i < 35 * 30; i++) {
      battle.district.update(1 / 30, 0, false, () => {})
      battle.watch.update(1 / 30, 0, cars, false)
      battle.update(1 / 30, 0, cars, 0, false, 0)
      for (const a of battle.foes) {
        if (a.role === role) allies.add(a)
        if (a.role === 'police') cops.add(a)
        assert(!a.engage && !a.provoked && !a.attacked)
      }
    }
    deadCops = [...cops].filter((a) => a.dead).length
    fallen = [...allies].filter((a) => a.dead).length
    console.log('clash', x, z, role, allies.size, cops.size, 'down', fallen, deadCops)
    assert(allies.size >= 3 && cops.size === 2)
    assert.equal(injured, 0)
    assert.equal(balance, S.wallet)
    assert(fallen + deadCops > 0)
    battle.clear()
    assert(!cars.length && !battle.foes.length)
  }
  console.log(
    'PASS patrol vs crews at both home and street locations, no player targeting or free payout',
  )
}
{
  // Car versus pedestrians: fast frames must not skip a walker, and hits knock them down.
  const from = { x: 4, z: 0 },
    to = { x: 16, z: 0 },
    yaw = Math.PI / 2
  assert.equal(HIT_SPEED, 2.2)
  assert(carStrikes(from, to, yaw, 0, 9.8, 0.2))
  assert(carStrikes(from, to, yaw, 0, 12.4, -0.3))
  assert(!carStrikes(from, to, yaw, 0, 10, 3.4))
  assert(!carStrikes(from, to, yaw, 0, 18.5, 0))
  const walker = { x: 10, z: 0, role: 'walker', dead: false, hp: 52, max: 52, fall: 0 }
  knockPedestrian(walker, yaw, 12)
  assert(walker.dead && walker.hp === 0 && walker.fall === 0)
  assert(walker.knockX > 0.99)
  console.log('PASS swept car footprints hit pedestrians at speed, side walkers are untouched')
}
{
  // Home: the door beside the start is reachable, inside actions heal, dress and sleep.
  assert(landmarks.includes(playerHome))
  assert(places.includes(playerHome))
  assert(places.indexOf(playerHome) >= people.length)
  assert(!staticGrid.blocked(homeDoor.x, homeDoor.z, 0.32))
  assert(!staticGrid.blocked(playerHome.x, playerHome.z, 0.32))
  assert(staticGrid.blocked(-19, 40, 0.32))
  assert(atHome({ x: homeDoor.x + 1.4, z: homeDoor.z, yaw: 0 }))
  assert(!atHome({ x: 10, z: 25 }))
  const savedHealth = S.health,
    savedOutfit = S.outfit,
    savedClothes = S.clothes.slice(),
    savedHour = S.hour,
    savedDay = S.day
  S.health = 25
  assert(eatHome(0).includes('جان'))
  assert.equal(S.health, 100)
  assert(eatHome(1).includes('کامل'))
  assert.equal(S.health, 100)
  S.health = 20
  eatHome(2)
  assert.equal(S.health, 40)
  S.clothes = [0]
  S.outfit = 0
  wearHome(3)
  assert.equal(S.outfit, 3)
  assert(S.clothes.includes(3))
  assert(wearHome(99) === '')
  S.wanted = 4
  S.health = 30
  S.hour = 22
  S.day = 3
  sleepHome()
  assert.equal(S.health, 100)
  assert.equal(S.hour, 7)
  assert.equal(S.day, 0)
  assert.equal(S.wanted, 0)
  const html = homeMenu((act, label) => '<button data-act="' + act + '">' + label + '</button>')
  for (const action of ['house:eat:0', 'house:wear:1', 'house:sleep', 'house:save', 'house:exit'])
    assert(html.includes(action), action)
  assert(html.includes('خانهٔ امن'))
  S.health = 25
  S.outfit = 3
  S.clothes = savedClothes
  S.clothes = [...new Set([...S.clothes, 3])]
  const round = restoreState(JSON.parse(JSON.stringify(S)))
  assert.equal(round.health, 25)
  assert.equal(round.outfit, 3)
  assert(round.clothes.includes(3))
  S.health = savedHealth
  S.outfit = savedOutfit
  S.clothes = savedClothes
  S.hour = savedHour
  S.day = savedDay
  console.log('PASS safe-house door and map marker, food, wardrobe, sleep and save round-trip')
}
