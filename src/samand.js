// Samand sedan (IKCO, Iranian-built; the police car uses this body), id 3.
// Curved shell on the same Part / 7-material pattern as soren.js, pride.js and p405.js.
// Real car: 4498 x 1720 x 1460 mm, wheelbase 2671 mm, 185/65 R15, kerb about 1200 kg.
import { defineCar, buildCarAPI, carGeometry, wheelFor, farCar, materials } from './shellkit.js'

export const dims = {
  length: 4.498,
  width: 1.72,
  height: 1.46,
  wheelbase: 2.671,
  axleF: -1.335,
  axleR: 1.336,
  trackF: 1.45,
  trackR: 1.44,
  wheelR: 0.3105, // 185/65 R15 overall radius
  rim: 0.1905,
  tyre: 0.185,
  clearance: 0.15,
  kerbKg: 1200,
  arch: 0.352,
  rocker: 0.19,
}

export const D = defineCar({
  key: 'samand',
  dims,
  xFF: 0.71,
  xFR: 0.715,
  bowF: 0.05,
  bowR: 0.05,
  creases: [0.38],
  shoulder: [
    [-2.214, 0.79],
    [-1.9, 0.83],
    [-1.5, 0.868],
    [-1.0, 0.908],
    [-0.6, 0.938],
    [-0.1, 0.96],
    [0.4, 0.97],
    [0.9, 0.98],
    [1.4, 0.99],
    [1.8, 1.0],
    [2.05, 0.995],
    [2.214, 0.972],
  ],
  hood: [
    [-2.23, 0.786],
    [-1.9, 0.834],
    [-1.5, 0.874],
    [-1.15, 0.908],
    [-0.92, 0.938],
  ],
  deck: [
    [1.5, 1.0],
    [1.65, 1.018],
    [1.8, 1.03],
    [1.98, 1.032],
    [2.12, 1.012],
    [2.214, 0.985],
  ],
  roof: [
    [-0.92, 0.938],
    [-0.82, 1.03],
    [-0.7, 1.14],
    [-0.56, 1.25],
    [-0.44, 1.35],
    [-0.32, 1.42],
    [-0.14, 1.456],
    [0.2, 1.46],
    [0.55, 1.454],
    [0.8, 1.42],
    [1.0, 1.32],
    [1.2, 1.18],
    [1.4, 1.05],
    [1.55, 1.0],
  ],
  edgeX: [
    [-0.92, 0.742],
    [-0.4, 0.672],
    [0.0, 0.67],
    [0.4, 0.67],
    [0.8, 0.652],
    [1.1, 0.672],
    [1.4, 0.708],
    [1.55, 0.728],
  ],
  edgeY: [
    [-0.92, 0.934],
    [-0.7, 1.075],
    [-0.44, 1.33],
    [-0.14, 1.438],
    [0.2, 1.44],
    [0.55, 1.434],
    [0.8, 1.398],
    [1.0, 1.3],
    [1.2, 1.16],
    [1.45, 1.01],
    [1.55, 0.995],
  ],
  gw: { z0: -0.92, z1: -0.32, z2: 0.8, z3: 1.48 },
  bPillar: -0.02,
  windows: [
    [-0.74, -0.07],
    [0.05, 1.3],
  ],
  grille: { bot: 0.63, top: 0.765, hwBot: 0.37, hwTop: 0.42, bars: 2, surround: 'chrome' },
  lamp: { x: 0.555, y: 0.735, w: 0.3, h: 0.11, amber: 'outer' },
  tail: { x0: 0.5, x1: 0.745, y0: 0.775, y1: 0.985 },
  bumper: { front: 'body', rear: 'body', y: 0.45, h: 0.27, d: 0.16 },
  fog: { x: 0.56, w: 0.095, h: 0.06, dy: -0.025 },
  plate: { w: 0.44, h: 0.11, y: 0.49 },
  wheel: { style: 'alloy', spokes: 5, alloy: 0xc3cbd0, lip: 0xb0b8be, cap: 0xd7dde0 },
  mirror: 'body',
  rubStrip: true,
  antennaZ: 0.55,
  antennaLen: 0.46,
  exhaustX: -0.44,
})

export const samandMaterials = materials

export function samand(b, lights, id, color, w, len, dynamic, blinkBatch) {
  return buildCarAPI(D, b, lights, id, color, w, len, dynamic, blinkBatch)
}
export function samandWheel(parts, side) {
  wheelFor(D, parts, side)
}
export function samandGeometry(color, opts = {}) {
  return carGeometry(D, color, opts)
}
export function samandFar(far, color) {
  farCar(D, far, color)
}
