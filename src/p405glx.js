// Peugeot 405 GLX (Iranian-built Phase 1 body, GLX trim), id 7.
// Same curved-shell kit as the other cars, but its own grille, lamps, trim and wheels so the
// GLX stays visually different from the plain 405 GL (id 1, src/p405.js).
// Real car: 4408 x 1694 x 1406 mm, wheelbase 2669 mm, 185/65 R14, kerb about 1060 kg.
import { defineCar, buildCarAPI, carGeometry, wheelFor, farCar, materials } from './shellkit.js'

export const dims = {
  length: 4.408,
  width: 1.694,
  height: 1.406,
  wheelbase: 2.669,
  axleF: -1.355,
  axleR: 1.314,
  trackF: 1.418,
  trackR: 1.414,
  wheelR: 0.29805, // 185/65 R14 overall radius
  rim: 0.1778,
  tyre: 0.185,
  clearance: 0.14,
  kerbKg: 1060,
  arch: 0.34,
  rocker: 0.175,
}

export const D = defineCar({
  key: 'p405glx',
  dims,
  xFF: 0.69,
  xFR: 0.7,
  bowF: 0.05,
  bowR: 0.05,
  creases: [0.4],
  p405: true,
  glx: true,
  shoulder: [
    [-2.09, 0.802],
    [-1.9, 0.832],
    [-1.6, 0.866],
    [-1.3, 0.896],
    [-0.95, 0.922],
    [-0.55, 0.944],
    [-0.1, 0.962],
    [0.4, 0.972],
    [0.9, 0.982],
    [1.35, 0.992],
    [1.7, 1.0],
    [1.98, 0.995],
    [2.09, 0.975],
  ],
  hood: [
    [-2.11, 0.8],
    [-2.09, 0.808],
    [-1.9, 0.838],
    [-1.6, 0.87],
    [-1.3, 0.9],
    [-1.05, 0.925],
    [-0.88, 0.946],
  ],
  deck: [
    [1.5, 1.0],
    [1.62, 1.02],
    [1.76, 1.032],
    [1.92, 1.034],
    [2.03, 1.018],
    [2.09, 0.992],
  ],
  roof: [
    [-0.88, 0.946],
    [-0.78, 1.04],
    [-0.66, 1.14],
    [-0.54, 1.24],
    [-0.44, 1.33],
    [-0.36, 1.386],
    [-0.25, 1.402],
    [-0.05, 1.406],
    [0.3, 1.406],
    [0.6, 1.4],
    [0.84, 1.384],
    [1.0, 1.3],
    [1.17, 1.19],
    [1.36, 1.065],
    [1.5, 0.994],
  ],
  edgeX: [
    [-0.88, 0.735],
    [-0.68, 0.705],
    [-0.36, 0.665],
    [-0.05, 0.67],
    [0.3, 0.668],
    [0.6, 0.654],
    [0.84, 0.635],
    [1.1, 0.675],
    [1.35, 0.71],
    [1.5, 0.74],
  ],
  edgeY: [
    [-0.88, 0.94],
    [-0.76, 1.028],
    [-0.64, 1.128],
    [-0.52, 1.228],
    [-0.42, 1.315],
    [-0.36, 1.37],
    [-0.05, 1.388],
    [0.3, 1.388],
    [0.6, 1.375],
    [0.84, 1.355],
    [1.06, 1.25],
    [1.28, 1.12],
    [1.5, 0.99],
  ],
  gw: { z0: -0.88, z1: -0.36, z2: 0.84, z3: 1.5 },
  bPillar: 0.12,
  windows: [
    [-0.72, 0.05],
    [0.19, 1.32],
  ],
  // GLX: wide body-colour surround, wide chrome bars, two dividers
  grille: { bot: 0.69, top: 0.79, hwBot: 0.4, hwTop: 0.45, bars: 3, dividers: 2, surround: 'chrome' },
  // GLX: slimmer lamps with chrome bezel and amber inner corner
  lamp: { x: 0.545, y: 0.77, w: 0.285, h: 0.085, amber: 'inner', bezel: true },
  tail: { x0: 0.55, x1: 0.745, y0: 0.795, y1: 0.975 },
  bumper: { front: 'body', rear: 'body', y: 0.44, h: 0.25, d: 0.155 },
  fog: { x: 0.57, w: 0.1, h: 0.055, dy: -0.03 },
  plate: { w: 0.44, h: 0.11, y: 0.47 },
  wheel: { style: 'alloy', spokes: 5, alloy: 0xc6ced3, lip: 0xb2bac0, cap: 0xdcdfe2 },
  mirror: 'body',
  handle: 'chrome',
  rubStrip: true,
  antennaZ: 0.55,
  antennaLen: 0.48,
  exhaustX: -0.42,
})

export const p405glxMaterials = materials

export function p405glx(b, lights, id, color, w, len, dynamic, blinkBatch) {
  return buildCarAPI(D, b, lights, id, color, w, len, dynamic, blinkBatch)
}
export function p405glxWheel(parts, side) {
  wheelFor(D, parts, side)
}
export function p405glxGeometry(color, opts = {}) {
  return carGeometry(D, color, opts)
}
export function p405glxFar(far, color) {
  farCar(D, far, color)
}
