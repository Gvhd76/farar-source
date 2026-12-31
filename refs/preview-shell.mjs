// Offline renders and triangle counts for the rebuilt vehicles (no browser needed).
// Usage: node refs/preview-shell.mjs <key> [view,...]
import { render } from './preview-p405.mjs'
import { p206Geometry, dims as d206 } from '../src/p206.js'
import { samandGeometry, dims as dsamand } from '../src/samand.js'
import { pickupGeometry, dims as dpickup } from '../src/pickup.js'
import { classicGeometry, dims as dclassic } from '../src/classic.js'
import { p405glxGeometry, dims as dglx } from '../src/p405glx.js'
import { cg125Geometry, D as cg } from '../src/cg125.js'
import { cb125Geometry, D as cb } from '../src/cb125.js'
import { cb400Geometry, D as cb4 } from '../src/cb400.js'
import { xl125Geometry, D as xl } from '../src/xl125.js'

const cars = {
  p206: [p206Geometry, d206],
  samand: [samandGeometry, dsamand],
  pickup: [pickupGeometry, dpickup],
  classic: [classicGeometry, dclassic],
  p405glx: [p405glxGeometry, dglx],
}
const bikes = {
  cg125: [cg125Geometry, cg],
  cb125: [cb125Geometry, cb],
  cb400: [cb400Geometry, cb4],
  xl125: [xl125Geometry, xl],
}
const color = parseInt(process.argv[3] || 'c9ced3', 16)
const key = process.argv[2] || 'p206'
let parts
const view = {}
if (cars[key]) {
  parts = cars[key][0](color, { interior: true })
  parts = parts.parts ? parts : { parts }
  const L = cars[key][1].length
  view.dist = 5.4 + L * 0.55
  view.target = [0, cars[key][1].height * 0.5, 0]
} else if (bikes[key]) {
  parts = bikes[key][0](color)
  parts = parts.parts ? parts : { parts }
  view.dist = 4.6
  view.target = [0, 0.62, 0]
  view.fov = 24
} else {
  console.error('unknown model', key)
  process.exit(1)
}
const views = {
  'rear-centre': { yaw: 0, pitch: 0.065, dist: view.dist, target: view.target, fov: 24 },
  'front-34-left': { yaw: -2.42, pitch: 0.2, dist: view.dist * 1.05, target: view.target },
  'front-34-right': { yaw: 2.42, pitch: 0.2, dist: view.dist * 1.05, target: view.target },
  'front-straight': { yaw: Math.PI, pitch: 0.055, dist: view.dist, target: view.target, fov: 23 },
  side: { yaw: Math.PI / 2, pitch: 0.04, dist: view.dist * 1.32, target: view.target },
  'night-city-driving': { yaw: 2.58, pitch: 0.085, dist: view.dist, target: [0, view.target[1] - 0.05, -0.45], fov: 27, night: true },
}
const names = process.argv[4] ? process.argv[4].split(',') : Object.keys(views)
const counts = {}
for (const n of names) {
  const c = render(`refs/renders/${key}-${n}.png`, { ...parts.parts, stop: parts.stop, reverse: parts.reverse }, { ...views[n], fov: views[n].fov ?? view.fov ?? 26, mat: 'all' })
  counts[n] = c
}
const { tri } = await import('node:fs').then((fs) => ({ tri: fs.statSync(`refs/renders/${key}-${names[0]}.png`).size }))
const P = parts.parts
const total = Object.values(P).reduce((a, p) => a + p.i.length / 3, 0)
const per = Object.fromEntries(Object.entries(P).map(([k, p]) => [k, p.i.length / 3]))
console.log(key, 'triangles', total, JSON.stringify(per), 'png', tri)
