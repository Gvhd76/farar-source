// Honda CG125 style commuter motorcycle (Iranian-built "موتور شهری"), id 6.
// Spoked wheels, round chrome head lamp, flat bench seat, luggage rack, low chrome exhaust.
// Real bike: 1960 mm long, 710 mm wide, wheelbase 1290 mm, 300 mm wheels, kerb about 115 kg.
import { defineBike, buildBike, bikeGeometry } from './bikekit.js'
import { materials } from './shellkit.js'

export const dims = { length: 1.96, width: 0.71, rF: 0.297, rR: 0.297, rimF: 0.2159, rimR: 0.2159, wF: 0.081, wR: 0.09, wheelbase: 1.29, kerbKg: 115 }

export const D = defineBike({
  key: 'cg125',
  length: 1.96,
  width: 0.71,
  rF: 0.297,
  rR: 0.297,
  rimF: 0.2159,
  rimR: 0.2159,
  wF: 0.081,
  wR: 0.09,
  zF: -0.61,
  zR: 0.66,
  headY: 0.95,
  headZ: -0.44,
  barW: 0.7,
  barRise: 0.03,
  forkR: 0.02,
  spokes: 20,
  rimCol: 0xc9cfd3,
  lamp: { style: 'round', r: 0.095, y: 0.9, bowl: 'chrome' },
  tank: { y: 0.835, z: -0.06, rx: 0.145, ry: 0.11, rz: 0.26, e: 0.52 },
  tankStripeColor: 0x2b2e33,
  seatY: 0.79,
  seatZ0: 0.02,
  seatZ1: 0.52,
  seatW: 0.135,
  engineY: 0.36,
  engineZ: -0.02,
  cylinders: 1,
  exhaust: { style: 'low', side: 1 },
  chainSide: 1,
  fenderF: { col: 'chrome', lift: 0.05, a0: -1.1, a1: 0.8 },
  fenderR: { col: 'chrome', lift: 0.05, a0: -1.0, a1: 1.3 },
  rack: true,
  indicators: true,
  mirrors: true,
})

export const cg125Materials = materials
export function cg125(root, id, color) {
  return buildBike(D, color, root)
}
export function cg125Geometry(color) {
  return bikeGeometry(D, color)
}
