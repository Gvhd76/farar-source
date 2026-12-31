// Honda CB125S style sport commuter motorcycle ("موتور اسپرت"), id 5.
// Small sport fairing with tinted screen, low bars, stepped seat with tail cowl, body-colour
// mudguards, dark rims. Real bike: 2060 mm long, 750 mm wide, wheelbase 1290 mm, kerb about 105 kg.
import { defineBike, buildBike, bikeGeometry } from './bikekit.js'
import { materials } from './shellkit.js'

export const dims = { length: 2.06, width: 0.75, rF: 0.3, rR: 0.3, rimF: 0.216, rimR: 0.216, wF: 0.09, wR: 0.1, wheelbase: 1.29, kerbKg: 105 }

export const D = defineBike({
  key: 'cb125',
  length: 2.06,
  width: 0.75,
  rF: 0.3,
  rR: 0.3,
  rimF: 0.216,
  rimR: 0.216,
  wF: 0.09,
  wR: 0.1,
  zF: -0.65,
  zR: 0.64,
  headY: 0.96,
  headZ: -0.46,
  barW: 0.62,
  barRise: -0.02,
  forkR: 0.022,
  spokes: 20,
  rimCol: 0x3b4046,
  lamp: { style: 'round', r: 0.09, y: 0.9, bowl: 'body', cowl: 'fairing' },
  tank: { y: 0.84, z: -0.1, rx: 0.165, ry: 0.115, rz: 0.26, e: 0.5 },
  tankStripeColor: 0x2f3338,
  seatY: 0.79,
  seatZ0: 0.06,
  seatZ1: 0.56,
  seatStyle: 'cowl',
  engineY: 0.36,
  engineZ: -0.02,
  cylinders: 1,
  exhaust: { style: 'low', side: 1 },
  chainSide: 1,
  fenderF: { col: 'body', lift: 0.04, a0: -1.15, a1: 0.85 },
  fenderR: { col: 'body', lift: 0.05, a0: -0.95, a1: 1.25 },
  indicators: true,
  mirrors: true,
  dials: [
    [-0.07, 0.05],
    [0.07, 0.05],
  ],
  shadowW: 1.4,
  shadowL: 2.6,
})

export const cb125Materials = materials
export function cb125(root, id, color) {
  return buildBike(D, color, root)
}
export function cb125Geometry(color) {
  return bikeGeometry(D, color)
}
