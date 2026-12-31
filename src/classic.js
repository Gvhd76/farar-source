// Paykan Classic sedan (Iran-Iran Khodro, Hillman Hunter body), id 11.
// Curved shell on the same Part / 7-material pattern as soren.js, pride.js and p405.js.
// Real car: 4270 x 1650 x 1420 mm, wheelbase 2505 mm, 175 R13, kerb about 960 kg.
import { defineCar, buildCarAPI, carGeometry, wheelFor, farCar, materials } from './shellkit.js'

export const dims = {
  length: 4.27,
  width: 1.65,
  height: 1.42,
  wheelbase: 2.5,
  axleF: -1.24,
  axleR: 1.26,
  trackF: 1.33,
  trackR: 1.31,
  wheelR: 0.305, // 175 R13
  rim: 0.1651,
  tyre: 0.175,
  clearance: 0.16,
  kerbKg: 960,
  arch: 0.335,
  rocker: 0.2,
}

export const D = defineCar({
  key: 'classic',
  dims,
  xFF: 0.7,
  xFR: 0.71,
  bowF: 0.035,
  bowR: 0.035,
  creases: [0.44],
  shoulder: [
    [-2.1, 0.79],
    [-1.8, 0.83],
    [-1.4, 0.87],
    [-0.95, 0.9],
    [-0.62, 0.926],
    [-0.1, 0.945],
    [0.4, 0.956],
    [0.9, 0.966],
    [1.4, 0.976],
    [1.8, 0.982],
    [2.0, 0.97],
    [2.1, 0.945],
  ],
  hood: [
    [-2.12, 0.787],
    [-1.8, 0.83],
    [-1.4, 0.873],
    [-1.05, 0.9],
    [-0.66, 0.926],
  ],
  deck: [
    [1.42, 0.976],
    [1.6, 0.994],
    [1.8, 1.004],
    [1.98, 1.0],
    [2.1, 0.972],
  ],
  roof: [
    [-0.66, 0.926],
    [-0.56, 1.01],
    [-0.44, 1.13],
    [-0.32, 1.26],
    [-0.22, 1.36],
    [-0.14, 1.408],
    [-0.02, 1.42],
    [0.28, 1.42],
    [0.52, 1.412],
    [0.7, 1.365],
    [0.86, 1.25],
    [1.02, 1.12],
    [1.18, 1.01],
    [1.42, 0.998],
  ],
  edgeX: [
    [-0.66, 0.712],
    [-0.3, 0.66],
    [0.0, 0.658],
    [0.3, 0.658],
    [0.55, 0.652],
    [0.72, 0.64],
    [0.9, 0.662],
    [1.1, 0.698],
    [1.42, 0.722],
  ],
  edgeY: [
    [-0.66, 0.922],
    [-0.44, 1.11],
    [-0.14, 1.385],
    [-0.02, 1.405],
    [0.28, 1.405],
    [0.52, 1.397],
    [0.7, 1.35],
    [0.86, 1.24],
    [1.05, 1.1],
    [1.2, 1.005],
    [1.42, 0.99],
  ],
  gw: { z0: -0.66, z1: -0.14, z2: 0.7, z3: 1.26 },
  bPillar: 0.02,
  windows: [
    [-0.5, -0.04],
    [0.08, 1.12],
  ],
  grille: { bot: 0.63, top: 0.78, hwBot: 0.43, hwTop: 0.43, bars: 3, surround: 'chrome' },
  lamp: { x: 0.6, y: 0.715, w: 0.2, h: 0.17, round: true },
  tail: { x0: 0.56, x1: 0.765, y0: 0.74, y1: 0.95 },
  bumper: { front: 'body', rear: 'body', y: 0.44, h: 0.2, d: 0.16 },
  plate: { w: 0.4, h: 0.11, y: 0.47 },
  wheel: { style: 'steel', cap: 0xd6dce0 },
  mirror: 'body',
  handle: 'chrome',
  rubStrip: true,
  rubStripColor: 0x3a3d42,
  antennaZ: 0.5,
  antennaLen: 0.48,
  exhaustX: -0.44,
})

export const classicMaterials = materials

export function classic(b, lights, id, color, w, len, dynamic, blinkBatch) {
  return buildCarAPI(D, b, lights, id, color, w, len, dynamic, blinkBatch)
}
export function classicWheel(parts, side) {
  wheelFor(D, parts, side)
}
export function classicGeometry(color, opts = {}) {
  return carGeometry(D, color, opts)
}
export function classicFar(far, color) {
  farCar(D, far, color)
}
