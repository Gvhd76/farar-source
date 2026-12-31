// Peugeot 206 (Iranian-built 5-door hatch, 1.4/1.6 TU trim), id 2.
// Curved shell on the same Part / 7-material pattern as soren.js, pride.js and p405.js.
// Real car: 3835 x 1652 x 1428 mm, wheelbase 2442 mm, 175/65 R14, kerb about 1025 kg.
import { defineCar, buildCarAPI, carGeometry, wheelFor, farCar, materials } from './shellkit.js'

export const dims = {
  length: 3.835,
  width: 1.652,
  height: 1.428,
  wheelbase: 2.442,
  axleF: -1.211,
  axleR: 1.231,
  trackF: 1.435,
  trackR: 1.43,
  wheelR: 0.29155, // 175/65 R14 overall radius
  rim: 0.1778,
  tyre: 0.175,
  clearance: 0.12,
  kerbKg: 1025,
}

export const D = defineCar({
  key: 'p206',
  dims,
  xFF: 0.672,
  xFR: 0.68,
  bowF: 0.055,
  bowR: 0.05,
  arch: 0.325,
  rocker: 0.175,
  creases: [0.42],
  shoulder: [
    [-1.888, 0.762],
    [-1.6, 0.802],
    [-1.2, 0.842],
    [-0.9, 0.878],
    [-0.55, 0.915],
    [-0.1, 0.94],
    [0.4, 0.95],
    [0.9, 0.955],
    [1.3, 0.952],
    [1.65, 0.935],
    [1.888, 0.9],
  ],
  hood: [
    [-1.9, 0.757],
    [-1.6, 0.802],
    [-1.2, 0.846],
    [-0.95, 0.878],
    [-0.55, 0.915],
  ],
  deck: [
    [1.5, 0.95],
    [1.7, 0.935],
    [1.888, 0.9],
  ],
  roof: [
    [-0.55, 0.915],
    [-0.44, 1.02],
    [-0.3, 1.14],
    [-0.16, 1.28],
    [-0.04, 1.385],
    [0.15, 1.422],
    [0.5, 1.428],
    [0.85, 1.412],
    [1.05, 1.37],
    [1.2, 1.28],
    [1.4, 1.12],
    [1.62, 0.99],
    [1.78, 0.935],
    [1.888, 0.9],
  ],
  edgeX: [
    [-0.55, 0.72],
    [-0.05, 0.662],
    [0.35, 0.66],
    [0.7, 0.648],
    [1.0, 0.625],
    [1.2, 0.615],
    [1.45, 0.64],
    [1.7, 0.685],
    [1.888, 0.7],
  ],
  edgeY: [
    [-0.55, 0.912],
    [-0.34, 1.07],
    [-0.1, 1.34],
    [0.0, 1.39],
    [0.3, 1.41],
    [0.6, 1.402],
    [0.85, 1.385],
    [1.05, 1.35],
    [1.2, 1.26],
    [1.4, 1.1],
    [1.65, 0.965],
    [1.888, 0.9],
  ],
  gw: { z0: -0.55, z1: -0.05, z2: 1.1, z3: 1.8 },
  bPillar: 0.2,
  windows: [
    [-0.4, 0.13],
    [0.26, 0.86],
    [0.95, 1.5],
  ],
  grille: { bot: 0.62, top: 0.73, hwBot: 0.3, hwTop: 0.34, bars: 1, surround: 'black', barCol: 'black' },
  lamp: { x: 0.55, y: 0.745, w: 0.3, h: 0.105, amber: 'outer' },
  tail: { x0: 0.53, x1: 0.735, y0: 0.74, y1: 0.975 },
  bumper: { front: 'plastic', rear: 'plastic', y: 0.43, h: 0.27, d: 0.16 },
  fog: { x: 0.5, w: 0.1, h: 0.055, dy: -0.03 },
  plate: { w: 0.42, h: 0.11, y: 0.46 },
  wheel: { style: 'steel', cap: 0xa7adb2 },
  mirror: 'body',
  hatch: true,
  rubStrip: false,
  antenna: false,
  exhaustX: -0.42,
  exhaustY: 0.2,
  seams: [-0.35, 0.2, 1.12],
  handles: [-0.08, 0.62],
  mirrorZ: -0.4,
  mirrorY: 0.965,
  repeaterZ: -0.86,
  hmsl: true,
})

export const p206Materials = materials

export function p206(b, lights, id, color, w, len, dynamic, blinkBatch) {
  return buildCarAPI(D, b, lights, id, color, w, len, dynamic, blinkBatch)
}
export function p206Wheel(parts, side) {
  wheelFor(D, parts, side)
}
export function p206Geometry(color, opts = {}) {
  return carGeometry(D, color, opts)
}
export function p206Far(far, color) {
  farCar(D, far, color)
}
