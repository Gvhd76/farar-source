// Honda CB400 Super Four style heavy street motorcycle ("موتور سنگین"), id 9.
// Inline four with finned block and four chrome headers into one muffler, wide tank, stepped
// seat, twin rear shocks, large head lamp. Real bike: 2210 mm long, 830 mm wide, wheelbase
// 1410 mm, 17-inch wheels, kerb about 190 kg.
import { defineBike, buildBike, bikeGeometry } from './bikekit.js'
import { materials } from './shellkit.js'

export const dims = { length: 2.21, width: 0.83, rF: 0.31, rR: 0.31, rimF: 0.2159, rimR: 0.2159, wF: 0.12, wR: 0.13, wheelbase: 1.41, kerbKg: 190 }

export const D = defineBike({
  key: 'cb400',
  length: 2.21,
  width: 0.83,
  rF: 0.31,
  rR: 0.31,
  rimF: 0.2159,
  rimR: 0.2159,
  wF: 0.12,
  wR: 0.13,
  zF: -0.71,
  zR: 0.7,
  headY: 1.02,
  headZ: -0.5,
  barW: 0.72,
  barRise: 0.04,
  forkX: 0.12,
  forkR: 0.026,
  forkSlider: 0x22262c,
  spokes: 24,
  rimCol: 0xd6dcdf,
  lamp: { style: 'round', r: 0.115, y: 0.97, bowl: 'chrome' },
  tank: { y: 0.88, z: -0.12, rx: 0.19, ry: 0.13, rz: 0.3, e: 0.52 },
  tankStripeColor: 0x2a2d33,
  seatY: 0.77,
  seatZ0: 0.02,
  seatZ1: 0.62,
  seatStyle: 'stepped',
  seatW: 0.155,
  engineY: 0.37,
  engineZ: -0.04,
  cylinders: 4,
  exhaust: { style: 'four', side: 1 },
  chainSide: -1,
  fenderF: { col: 'chrome', lift: 0.045, a0: -1.15, a1: 0.85 },
  fenderR: { col: 'chrome', lift: 0.05, a0: -1.0, a1: 1.3 },
  indicators: true,
  mirrors: true,
  shadowW: 1.5,
  shadowL: 2.9,
})

export const cb400Materials = materials
export function cb400(root, id, color) {
  return buildBike(D, color, root)
}
export function cb400Geometry(color) {
  return bikeGeometry(D, color)
}
