import { strict as assert } from 'node:assert'
import { build } from 'esbuild'
import { arms, refillCount } from './src/arms.js'
import { shotControl, dispersion, impactPower } from './src/ballistics.js'
import { blows, reachAt, nextBlow, footwork } from './src/boxing.js'
import { pixelBudget, nextScale } from './src/resolution.js'
import { Scene, PerspectiveCamera, Ray, Vector3 } from 'three'
const stub = () => ({
  dataset: {},
  setAttribute() {},
  style: { setProperty() {} },
  querySelector() {
    return this
  },
  appendChild() {},
  classList: { add() {}, remove() {}, toggle() {} },
  remove() {},
  getContext: () => ({
    fillRect() {},
    fillText() {},
    createRadialGradient() {
      return { addColorStop() {} }
    },
  }),
})
globalThis.document = { createElement: stub, querySelector: stub }
const { outputFiles } = await build({
  stdin: {
    resolveDir: process.cwd(),
    contents: `
 export {restoreState,state} from './src/shared'
 export {character, automobile} from './src/models'
 export {trace,shotRay} from './src/aim'
 export {collisions} from './src/physics'
 export {boxStep} from './src/fighting'
 export {combat} from './src/combat'`,
  },
  write: false,
  bundle: true,
  format: 'esm',
})
const { restoreState, state, character, automobile, trace, shotRay, collisions, boxStep, combat } =
  await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].text).toString('base64'))
const old = restoreState({
  avatar: 6,
  wallet: 45678,
  quality: 2,
  arms: [0, 1, 2],
  weapon: 1,
  rounds: [7, 19, 3],
})
assert.equal(old.avatar, 6)
assert.equal(old.wallet, 45678)
assert.equal(old.autoFire, true)
assert.equal(old.stabilizer, false)
assert.equal(old.rounds[1], 19)
assert.equal(restoreState({ ...old, autoFire: false }).autoFire, false)
console.log('PASS legacy load and preference round trip')
for (const [id, g] of arms.entries()) {
  const sample = (fps) => {
    const spring = shotControl()
    spring.fire(g, 0, false)
    for (let n = 0; n < fps / 10; n++) spring.advance(1 / fps)
    return [spring.s.x, spring.s.y, spring.s.heat]
  }
  const ref = sample(60)
  for (const fps of [20, 30, 90, 120])
    sample(fps).forEach((value, k) => assert(Math.abs(ref[k] - value) < 1e-10))
  assert(dispersion(g, 0, 0, false, 0) > dispersion(g, 1, 0, false, 0))
  assert(dispersion(g, 0, 1, true, 1) > dispersion(g, 0, 0, false, 0))
  assert(impactPower(g, 0, 'body') > impactPower(g, g.reach, 'body'))
  assert(impactPower(g, 0, 'head') > impactPower(g, 0, 'limb'))
  assert.equal(refillCount(id, 0), id === 2 ? 1 : g.capacity)
  assert.equal(refillCount(id, g.capacity), g.capacity)
  const spring = shotControl()
  for (let n = 0; n < 250; n++) {
    spring.fire(g, 0.2, false)
    spring.advance(g.interval)
    assert(Math.abs(spring.s.y) < 0.075)
  }
  spring.advance(2)
  assert(Math.abs(spring.s.y) < 0.00001)
}
console.log(
  'PASS six recoil profiles at 20/30/60/90/120 Hz, stance, range, recoil settling and capacity',
)
for (const [index, move] of blows.entries()) {
  assert.equal(reachAt(index, 1), 0)
  assert.equal(reachAt(index, 0), 0)
  assert(Math.abs(reachAt(index, 1 - move.contact / move.duration) - 1) < 1e-6)
}
assert.deepEqual(
  [
    nextBlow({}, 0, false, 0),
    nextBlow({}, 0, true, 0.3),
    nextBlow({}, 1, true, 0.65),
    nextBlow({}, 2, true, 1.3),
    nextBlow({ guard: true }, 0, false, 0),
    nextBlow({ x: 1 }, 0, false, 0),
  ],
  [0, 1, 2, 5, 4, 3],
)
for (const x of [-1, 1]) {
  const b = footwork()
  const slip = b.step(0.016, { guard: true, x }, true)
  assert.equal(Math.sign(slip), x)
  for (let i = 0; i < 100; i++) b.step(0.016, { guard: true, x }, true)
  assert.equal(b.s.slip, 0)
  for (let i = 0; i < 10; i++) b.pay(22)
  assert(b.pay(10) > 1)
  for (let i = 0; i < 450; i++) b.step(0.016, {}, true)
  assert.equal(b.s.energy, 100)
  const foe = { angle: Math.PI, x: 0, z: -1.22, mode: 'windup', wait: 0.03 }
  assert.equal(
    boxStep(foe, { x: 0, z: 0 }, 0.04, true, 0, true, () => {}, x),
    'evaded',
  )
  assert.equal(foe.mode, 'counter')
}
console.log(
  'PASS six contact peaks, hold chain, dodge both directions, fatigue recovery and counter window',
)
const arena = collisions([], [], []),
  cam = new PerspectiveCamera(60, 2, 0.08, 300),
  origin = { x: 0, z: 0 }
const level = (y) => new Ray(new Vector3(0, y, 0), new Vector3(0, 0, -1))
const actor = { x: 0, z: -8, m: character(0), role: 'rival' }
actor.m.position.z = -8
actor.m.userData.animate(0.11, 0)
assert.equal(trace(level(1.7), 15, arena.nearby, [actor]).zone, 'head')
assert.equal(trace(level(1.14), 15, arena.nearby, [actor]).zone, 'body')
const car = { model: automobile(7, 0xf6eaea), x: 0, z: -4 }
car.model.position.z = -4
const intercepted = trace(level(0.65), 15, arena.nearby, [actor], [car])
assert.equal(intercepted.actor, null)
assert.equal(intercepted.surface, 'metal')
const blocked = () => [{ l: -1, r: 1, t: -3.8, b: -3.7, h: 4, w: 2, d: 0.1 }]
assert.equal(trace(level(1.7), 15, blocked, [actor]).surface, 'wall')
const scene = new Scene()
const battle = combat(
  scene,
  arena,
  origin,
  [],
  () => {},
  () => {},
)
const hero = character(0)
cam.position.set(0, 1.49, 3)
cam.lookAt(0, 1.18, -10)
const baseline = scene.children.length
for (const [id, gear] of arms.entries()) {
  state.weapon = id
  hero.userData.animate(0, 0, false, 0, false, 0, id)
  for (let i = 0; i < 20; i++) battle.attack(false, hero, 0, false, 0, cam, 0, false, gear.hip)
}
const count = scene.children.length - baseline
assert(count > 0 && count <= 60, count)
for (let t = 0; t < 135; t++) battle.update(0.016, 0, [], 0, false, 0)
assert(scene.children.slice(baseline).every((m) => !m.visible))
console.log('PASS joint hits, car and thin cover, effect pool reuse and expiry after 120 shots', count)
// The sight passes above the barrier, but the barrel crosses it. Both auto and manual must stop.
const wall = { l: -1, r: 1, t: -0.45, b: -0.43, h: 1.55, w: 2, d: 0.02 }
const grid = collisions([wall], [], [])
const blockedBattle = combat(
  new Scene(),
  grid,
  origin,
  [],
  () => {},
  () => {},
)
const rival = blockedBattle.spawn('rival', 0, -8, 0)
rival.attacked = rival.engage = true
state.weapon = 0
hero.userData.animate(0.11, 0, false, 0, false, 0, 0)
cam.position.set(0, 2.1, 3)
cam.lookAt(0, 1.24, -8)
assert.equal(trace(shotRay(cam, origin), 20, grid.nearby, [rival]).actor === rival, true)
const oldTip = hero.userData.tip
hero.userData.tip = { getWorldPosition: (t) => t.set(0.22, 1.33, -0.9) }
assert.equal(blockedBattle.retaliate(cam, 0, hero), false)
blockedBattle.attack(false, hero, 0, false, 0, cam)
assert.equal(rival.hp, rival.max)
wall.h = 0.6
assert.equal(blockedBattle.retaliate(cam, 0, hero), true)
blockedBattle.attack(false, hero, 0, false, 0, cam)
assert(rival.hp < rival.max)
hero.userData.tip = oldTip
console.log('PASS shoulder sees over cover but muzzle blocked, auto/manual resume after clearing cover')
{
  // A car that sweeps a foe who is firing knocks them down; slow contact and on-foot passes do not.
  const spot = { x: 0, z: 0, yaw: 0 }
  const hits = []
  const roadKill = combat(
    new Scene(),
    arena,
    spot,
    [],
    () => {},
    () => {},
    [],
    () => [],
    undefined,
    (a, id, pace) => hits.push([a, id, pace]),
  )
  const target = roadKill.spawn('rival', 0, -8, 0)
  target.gang = target.engage = true
  target.cool = 0
  for (let i = 0; i < 60; i++) {
    spot.z -= 0.001
    roadKill.update(1 / 60, 0, [], 0, true, 0)
  }
  assert(!target.dead && !hits.length)
  assert(target.attacked && target.volley > 0)
  spot.z = -0.5
  let stepped = 0
  while (!target.dead && stepped++ < 60) {
    spot.z -= 0.25
    roadKill.update(1 / 60, 0, [], 0, true, 0)
  }
  assert(target.dead && target.hp === 0)
  assert.equal(hits.length, 1)
  assert.equal(hits[0][0], target)
  assert(hits[0][2] >= 2.2 && hits[0][2] < 20)
  assert(target.knockZ < -0.99 && Math.abs(target.knockX) < 0.01)
  assert(target.label.hidden)
  const walking = combat(new Scene(), arena, spot, [], () => {}, () => {})
  const bystander = walking.spawn('rival', 0, -9, 0)
  bystander.gang = bystander.engage = true
  for (let i = 0; i < 40; i++) {
    spot.z -= 0.25
    walking.update(1 / 60, 0, [], 0, false, 0)
  }
  assert(!bystander.dead)
  console.log('PASS fast car knocks down a firing foe with the pedestrian sweep and heat callback')
}

for (const w of [568, 812, 1200, 2400]) {
  for (const q of [0, 1, 2]) {
    const max = pixelBudget(q, w, w / 2, 2.7)
    let scale = max
    for (let n = 0; n < 12; n++) scale = nextScale(q, scale, max, 18, w)
    assert(scale <= max && scale >= Math.min(max, w < 800 ? 0.76 : 0.7))
    assert.equal(nextScale(q, scale, max, 40, w), scale)
    for (let n = 0; n < 20; n++) scale = nextScale(q, scale, max, 56, w)
    assert.equal(scale, max)
  }
}
console.log('PASS adaptive resolution respects pixel budgets, low FPS floors, stable band and recovery')

// A hospital respawn intentionally clears the player's fire key. Exercise the effect pool
// independently of player health, for three simulated minutes against a fixed concrete wall.
const wallScene = new Scene()
const gallery = combat(
  wallScene,
  collisions([{ x: 0, z: -5, l: -4, r: 4, t: -5.5, b: -4.5, h: 5, w: 8, d: 1 }], [], []),
  origin,
  [],
  () => {},
  () => {},
)
const staticCount = wallScene.children.length
state.weapon = 3
state.quality = 2
const smg = arms[state.weapon],
  feedback = shotControl()
let ready = 0,
  fired = 0,
  magazine = smg.capacity,
  warm
const hz = 60
for (let f = 0; f < 180 * hz; f++) {
  const t = f / hz
  feedback.advance(1 / hz)
  if (t >= ready) {
    hero.userData.animate(t, 0, false, 0, false, 0, state.weapon)
    gallery.attack(false, hero, 0, false, 0, cam, 0, false, smg.ads)
    feedback.fire(smg, 1, false)
    fired++
    ready += smg.interval
    if (!--magazine) {
      ready += smg.duration + 0.17
      magazine = refillCount(state.weapon, 0)
    }
  }
  gallery.update(1 / hz, 0, [], 0, false, 0)
  if (f === 60 * hz) warm = wallScene.children.length
}
assert(fired > 900)
assert.equal(warm, wallScene.children.length)
for (let f = 0; f < 3 * hz; f++) gallery.update(1 / hz, 0, [], 0, false, 0)
assert(wallScene.children.slice(staticCount).every((obj) => !obj.visible))
console.log(
  'PASS 180 simulated seconds, shots',
  fired,
  'pooled objects after 60 and 180s',
  warm - staticCount,
  wallScene.children.length - staticCount,
)
