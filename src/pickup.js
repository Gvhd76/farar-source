// وان‌ت نیسان — the Iranian-built Zamyad / Nissan Junior single-cab pickup, id 4.
// Curved shell on the same Part / 7-material pattern as soren.js, pride.js and p405.js.
// Real car: about 4790 x 1780 x 1720 mm, wheelbase 2695 mm, 185 R14, kerb about 1450 kg.
import { defineCar, buildCarAPI, carGeometry, wheelFor, farCar, materials } from './shellkit.js'

export const dims = {
  length: 4.79,
  width: 1.78,
  height: 1.72,
  wheelbase: 2.695,
  axleF: -1.2,
  axleR: 1.495,
  trackF: 1.42,
  trackR: 1.4,
  wheelR: 0.31,
  rim: 0.1778,
  tyre: 0.185,
  clearance: 0.2,
  kerbKg: 1450,
  arch: 0.37,
  rocker: 0.24,
}

export const D = defineCar({
  key: 'pickup',
  dims,
  xFF: 0.75,
  xFR: 0.78,
  bowF: 0.045,
  bowR: 0.04,
  creases: [0.4],
  pickup: true,
  bedFloor: 0.965,
  shoulder: [
    [-2.365, 0.86],
    [-2.0, 0.92],
    [-1.6, 0.97],
    [-1.2, 1.0],
    [-0.75, 1.02],
    [-0.3, 1.04],
    [0.0, 1.065],
    [0.5, 1.085],
    [0.9, 1.13],
    [1.0, 1.2],
    [1.5, 1.22],
    [2.0, 1.21],
    [2.365, 1.19],
  ],
  hood: [
    [-2.38, 0.855],
    [-2.0, 0.925],
    [-1.6, 0.975],
    [-1.25, 1.01],
    [-1.05, 1.032],
  ],
  deck: [
    [1.0, 0.972],
    [1.5, 0.968],
    [2.0, 0.963],
    [2.365, 0.958],
  ],
  roof: [
    [-1.05, 1.032],
    [-0.94, 1.1],
    [-0.8, 1.22],
    [-0.64, 1.38],
    [-0.5, 1.54],
    [-0.38, 1.65],
    [-0.24, 1.705],
    [0.0, 1.72],
    [0.28, 1.716],
    [0.46, 1.69],
    [0.62, 1.6],
    [0.78, 1.42],
    [0.9, 1.22],
    [0.98, 1.06],
  ],
  edgeX: [
    [-1.05, 0.762],
    [-0.5, 0.705],
    [0.0, 0.702],
    [0.42, 0.7],
    [0.75, 0.685],
    [0.98, 0.75],
  ],
  edgeY: [
    [-1.05, 1.028],
    [-0.7, 1.2],
    [-0.38, 1.63],
    [-0.15, 1.695],
    [0.1, 1.70],
    [0.3, 1.685],
    [0.48, 1.64],
    [0.7, 1.4],
    [0.95, 1.07],
  ],
  gw: { z0: -1.05, z1: -0.38, z2: 0.42, z3: 0.98 },
  bPillar: 0.1,
  windows: [[-0.88, 0.84]],
  grille: { bot: 0.72, top: 0.88, hwBot: 0.36, hwTop: 0.36, bars: 2, surround: 'chrome', barCol: 'black' },
  lamp: { x: 0.58, y: 0.805, w: 0.27, h: 0.13, bezel: true },
  tail: { x0: 0.62, x1: 0.805, y0: 0.84, y1: 1.06 },
  bumper: { front: 'plastic', rear: 'plastic', y: 0.51, h: 0.17, d: 0.15 },
  plate: { w: 0.42, h: 0.11, y: 0.52 },
  wheel: { style: 'steel', cap: 0x9aa3a9 },
  mirror: 'black',
  handle: 'chrome',
  rubStrip: false,
  antenna: false,
  exhaustX: -0.45,
  exhaustY: 0.3,
  seams: [-0.25, 0.1],
  handles: [-0.05],
  mirrorZ: -0.86,
  mirrorY: 1.08,
  repeaterZ: -1.4,
  hmsl: false,
  fog: null,
})

export const pickupMaterials = materials

export function pickup(b, lights, id, color, w, len, dynamic, blinkBatch) {
  return buildCarAPI(D, b, lights, id, color, w, len, dynamic, blinkBatch)
}
export function pickupWheel(parts, side) {
  wheelFor(D, parts, side)
}
export function pickupGeometry(color, opts = {}) {
  return carGeometry(D, color, opts)
}
export function pickupFar(far, color) {
  farCar(D, far, color)
}
