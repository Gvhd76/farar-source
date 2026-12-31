// Honda XL125 style trail motorcycle ("موتور تریل"), id 10.
// High front mudguard, long-travel fork, 21-inch front and 18-inch rear spoked wheels,
// small tank, long narrow seat, high-mounted exhaust. Real bike: 2230 mm long, 800 mm wide,
// wheelbase 1420 mm, kerb about 120 kg.
import { defineBike, buildBike, bikeGeometry } from './bikekit.js'
import { materials } from './shellkit.js'

export const dims = { length: 2.23, width: 0.8, rF: 0.36, rR: 0.33, rimF: 0.2667, rimR: 0.2286, wF: 0.09, wR: 0.11, wheelbase: 1.42, kerbKg: 120 }

export const D = defineBike({
  key: 'xl125',
  length: 2.23,
  width: 0.8,
  rF: 0.36,
  rR: 0.33,
  rimF: 0.2667, // 21-inch front rim
  rimR: 0.2286, // 18-inch rear rim
  wF: 0.09,
  wR: 0.11,
  zF: -0.74,
  zR: 0.7,
  headY: 1.08,
  headZ: -0.5,
  barW: 0.8,
  barRise: 0.07,
  barY: 0.16,
  forkR: 0.023,
  forkX: 0.11,
  spokes: 20,
  rimCol: 0xc9cfd3,
  lamp: { style: 'round', r: 0.095, y: 1.01, bowl: 'body' },
  tank: { y: 0.9, z: -0.05, rx: 0.15, ry: 0.12, rz: 0.24, e: 0.5 },
  tankStripeColor: 0x2b2e33,
  seatY: 0.86,
  seatZ0: 0.04,
  seatZ1: 0.62,
  seatW: 0.105,
  engineY: 0.4,
  engineZ: -0.02,
  cylinders: 1,
  exhaust: { style: 'high', side: 1 },
  chainSide: 1,
  fenderF: { col: 'body', lift: 0.13, a0: -1.25, a1: 0.95 },
  fenderR: { col: 'body', lift: 0.06, a0: -1.0, a1: 1.3 },
  indicators: true,
  mirrors: true,
  dials: [
    [-0.06, 0.045],
    [0.06, 0.045],
  ],
  shadowW: 1.45,
  shadowL: 2.85,
})

export const xl125Materials = materials
export function xl125(root, id, color) {
  return buildBike(D, color, root)
}
export function xl125Geometry(color) {
  return bikeGeometry(D, color)
}
