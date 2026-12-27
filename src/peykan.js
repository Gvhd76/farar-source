// Peykan sedan. Local x is across the axles, front is -z. All dimensions in metres.
import * as T from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { tire } from './body'

const rubber = 0x141a22,
  chrome = 0xc6d4da,
  white = 0xffefc3,
  amber = 0xff891c,
  red = 0xee2520
export const lacquer = new T.MeshPhysicalMaterial({
  vertexColors: true,
  metalness: 0.27,
  roughness: 0.27,
  clearcoat: 1,
  clearcoatRoughness: 0.14,
})
const windows = new T.MeshPhongMaterial({ vertexColors: true, specular: 0x97cfff, shininess: 64 })
// Stylised sky strip reflected by the paint and windows, even outside the city in the garage.
for (const material of [lacquer, windows]) {
  material.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader.replace(
      '#include <opaque_fragment>',
      `
  vec3 reflected=inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix);
  float skyline=.09+.13*floor(3.*fract(reflected.x*2.+reflected.z));
  float skyMask=smoothstep(skyline-.035,skyline+.035,reflected.y);
  float rim=1.-abs(dot(normal,normalize(vViewPosition)));
  vec3 skyBand=mix(vec3(.021,.028,.052),vec3(.39,.66,.97),skyMask);
  float strip=1.-smoothstep(.0,.09,abs(reflected.y-.52));
  float lightScale=clamp(.24+length(reflectedLight.indirectDiffuse)*3.,.24,1.);
  outgoingLight+=lightScale*(skyBand+vec3(.88,.65,.36)*strip)*(${material === windows ? '.32' : '.074'}+.35*rim*rim);
  #include <opaque_fragment>`,
    )
  }
}
function skin(batch, geo, color, transform) {
  const pos = geo.attributes.position,
    base = batch.pos.length / 3,
    pt = new T.Vector3(),
    c = new T.Color(color)
  for (let i = 0; i < pos.count; i++) {
    pt.fromBufferAttribute(pos, i)
    transform(pt)
    pos.setXYZ(i, pt.x, pt.y, pt.z)
  }
  if (!geo.attributes.normal) geo.computeVertexNormals()
  const n = geo.attributes.normal
  for (let i = 0; i < pos.count; i++) {
    batch.pos.push(pos.getX(i), pos.getY(i), pos.getZ(i))
    batch.nor.push(n.getX(i), n.getY(i), n.getZ(i))
    batch.rgb.push(c.r, c.g, c.b)
  }
  if (geo.index) for (const i of geo.index.array) batch.idx.push(i + base)
  else for (let i = 0; i < pos.count; i++) batch.idx.push(i + base)
  geo.dispose()
}
export function peykan(b, lights, id, color, w, len, dynamic, blink) {
  const paint = new b.constructor(),
    glass = new b.constructor(),
    L = len / 2,
    W = w / 2
  const wheel = 0.314,
    axleF = -1.321,
    axleB = 1.179,
    belt = 0.914,
    roof = 1.449
  function panel(dst, tint, x, y, z, width, height, depth, r, warp) {
    const geo = new RoundedBoxGeometry(width, height, depth, dynamic ? 4 : 1, r)
    skin(dst, geo, tint, (p) => {
      warp?.(p)
      p.x += x
      p.y += y
      p.z += z
    })
  }
  // Recessed belly, crowned bonnet, trunk lip and rolled fender panels.
  panel(paint, color, 0, 0.604, 0, w - 0.32, 0.675, len - 0.09, 0.09)
  panel(paint, color, 0, 0.84, 0, w, 0.206, len - 0.036, 0.078, (p) => (p.y -= 0.03 * (p.z / L) ** 4))
  panel(paint, color, 0, 0.939, -1.562, w - 0.196, 0.044, 1.05, 0.021, (p) => (p.y += p.z * 0.034))
  panel(paint, color, 0, 0.941, 1.727, w - 0.178, 0.047, 0.773, 0.022)
  const glassShape = (p) => {
    let f = p.y / 0.5 + 0.5
    p.x *= 1 - 0.15 * f
    p.z *= 1 - 0.33 * f
    p.z += 0.06 * f
  }
  panel(glass, 0x183146, 0, 1.167, 0.097, 1.544, 0.5, 2.52, 0.083, glassShape)
  panel(
    paint,
    color,
    0,
    1.417,
    0.157,
    1.392,
    0.083,
    1.79,
    0.041,
    (p) => (p.y -= 0.045 * (p.x / 0.7) ** 2 + 0.02 * (p.z / 0.9) ** 2),
  )
  for (const s of [-1, 1]) {
    const side = s * (W - 0.005)
    // Curve the side panels over the wheels. Radius is independent of steering.
    const panelShape = new T.Shape()
    panelShape.moveTo(-2.082, 0.79)
    panelShape.lineTo(-2.082, 0.326)
    for (const z of [axleF, axleB]) {
      panelShape.lineTo(z - 0.382, 0.326)
      panelShape.absarc(z, 0.326, 0.382, Math.PI, 0, true)
      const arc = []
      for (let i = 0; i <= 24; i++)
        arc.push(
          new T.Vector3(
            side,
            0.325 + 0.387 * Math.sin((i * Math.PI) / 24),
            z - 0.387 * Math.cos((i * Math.PI) / 24),
          ),
        )
      const curve = new T.CatmullRomCurve3(arc)
      skin(
        b,
        new T.TubeGeometry(curve, dynamic ? 36 : 14, 0.014, dynamic ? 8 : 4, false),
        chrome,
        () => {},
      )
      if (!dynamic) tire(b, s * (W - 0.083), wheel, z, s, wheel, false, false)
    }
    panelShape.lineTo(2.082, 0.326)
    panelShape.lineTo(2.082, 0.79)
    panelShape.closePath()
    const wing = new T.ExtrudeGeometry(panelShape, {
      depth: 0.062,
      bevelSize: 0.014,
      bevelThickness: 0.017,
      bevelSegments: dynamic ? 4 : 1,
      curveSegments: dynamic ? 22 : 6,
    })
    wing.rotateY(-Math.PI / 2)
    skin(paint, wing, color, (p) => (p.x += s > 0 ? W - 0.019 : -W + 0.081))
    for (const z of [-1, 1]) {
      const centre = z < 0 ? -1.003 : 1.215
      // Swept A and C pillars, polished rain channels and window seals.
      const rail = new T.Vector3(s * 0.771, 0.929, centre + 0.152 * z)
      const head = new T.Vector3(s * 0.647, 1.39, centre - 0.229 * z + 0.05)
      const points = [rail, head]
      skin(
        paint,
        new T.TubeGeometry(new T.LineCurve3(...points), 3, z < 0 ? 0.048 : 0.071, 12, false),
        color,
        () => {},
      )
      if (z > 0) b.box(chrome, s * 0.69, 1.391, 0.153, 0.022, 0.021, 1.77)
      b.box(rubber, s * 0.774, 0.954, 0.09, 0.019, 0.025, 2.43)
      b.box(chrome, s * 0.778, 0.939, 0.09, 0.022, 0.019, 2.49)
      const seam = z < 0 ? -0.899 : 0.767
      b.box(rubber, side, 0.616, seam, 0.012, 0.554, 0.009)
      b.box(rubber, side, 0.79, seam + 0.71, 0.013, 0.046, 0.16)
      b.box(chrome, side + s * 0.011, 0.796, seam + 0.71, 0.026, 0.028, 0.137)
    }
    b.box(rubber, s * 0.724, 1.158, 0.02, 0.036, 0.49, 0.089, 0, 0, s * 0.244)
    b.box(chrome, s * 0.746, 1.158, 0.02, 0.019, 0.482, 0.017, 0, 0, s * 0.244)
    b.box(rubber, side, 0.619, -0.06, 0.013, 0.548, 0.011)
    b.box(chrome, side, 0.712, 0, 0.026, 0.026, 4.154)
    b.box(rubber, side, 0.329, -0.076, 0.025, 0.048, 1.694)
    b.box(chrome, side, 0.345, -0.076, 0.028, 0.018, 1.72)
    b.box(chrome, s * 0.819, 1.01, -0.856, 0.185, 0.032, 0.037, 0, 0, s * 0.29)
    panel(b, rubber, s * 0.942, 1.051, -0.859, 0.194, 0.118, 0.077, 0.031)
    b.box(chrome, s * 0.942, 1.054, -0.817, 0.161, 0.078, 0.01)
    // Wraparound tail clusters, fluted headlamps and separate chrome surrounds.
    for (const end of [-1, 1]) {
      b.box(chrome, s * 0.574, 0.751, end * (L - 0.006), 0.448, 0.226, 0.069)
      b.box(rubber, s * 0.574, 0.751, end * (L + 0.032), 0.429, 0.204, 0.023)
      lights.box(amber, s * 0.736, 0.75, end * (L + 0.05), 0.091, 0.167, 0.025)
      blink?.box(0xffcc48, s * 0.736, 0.75, end * (L + 0.068), 0.092, 0.17, 0.018)
      lights.box(end > 0 ? red : white, s * 0.531, 0.75, end * (L + 0.051), 0.293, 0.165, 0.027)
      for (let u = 0; u < 8; u++)
        b.box(
          end > 0 ? 0xbb0f13 : 0xc2bdb2,
          s * (0.415 + u * 0.034),
          0.75,
          end * (L + 0.065),
          0.004,
          0.148,
          0.004,
        )
      b.box(rubber, s * 0.598, 0.427, end * (L + 0.019), 0.082, 0.202, 0.12)
    }
    b.box(chrome, 0, 0.441, s * (L - 0.011), 1.667, 0.144, 0.123)
    b.box(rubber, 0, 0.44, s * (L + 0.055), 1.638, 0.044, 0.024)
    b.box(rubber, 0, 0.607, s * (L + 0.007), 0.581, 0.184, 0.04)
    b.box(chrome, 0, 0.89, s * (L + 0.013), 1.502, 0.018, 0.024)
  }
  // Trunk joint, rain gutters, rear window gasket and heating strips.
  for (const s of [-1, 1]) {
    b.box(0x0e2843, s * 0.715, 0.948, 1.733, 0.012, 0.013, 0.752)
    b.box(chrome, s * 0.722, 0.962, 1.733, 0.012, 0.011, 0.758)
    const top = new T.Vector3(s * 0.597, 1.374, 1.021)
    const foot = new T.Vector3(s * 0.706, 0.976, 1.336)
    skin(b, new T.TubeGeometry(new T.LineCurve3(foot, top), 3, 0.014, 8, false), chrome, () => {})
  }
  for (let i = 0; i < 6; i++)
    b.box(0x3e4d59, 0, 1.017 + i * 0.049, 1.305 - i * 0.0356, 1.16, 0.004, 0.006)
  b.box(rubber, 0, 0.965, 1.345, 1.4, 0.033, 0.021)
  b.box(chrome, 0, 0.978, 1.344, 1.37, 0.011, 0.016)
  b.box(chrome, 0, 1.374, 1.044, 1.191, 0.019, 0.018)
  b.box(chrome, 0, 0.949, 2.1, 1.387, 0.016, 0.018)
  b.box(rubber, 0, 0.768, -L, 0.703, 0.217, 0.092)
  for (let j = 0; j < 7; j++) b.box(chrome, 0, 0.679 + j * 0.029, -L - 0.049, 0.678, 0.011, 0.014)
  for (let i = -5; i <= 5; i++) b.box(0x697880, i * 0.057, 0.758, -L - 0.056, 0.01, 0.177, 0.008)
  for (const s of [-1, 1]) {
    b.box(chrome, 0, 0.784, s * (L + 0.065), 0.102, 0.098, 0.019, 0, 0, 0.785)
    b.box(0x104373, 0, 0.784, s * (L + 0.077), 0.079, 0.077, 0.014, 0, 0, 0.785)
  }
  b.part('round', chrome, -0.56, 0.252, L - 0.029, 0.086, 0.319, 0.086, Math.PI / 2)
  b.part('round', rubber, -0.56, 0.252, L + 0.135, 0.064, 0.009, 0.064, Math.PI / 2)
  return {
    wheel,
    axleF,
    axleB,
    belt,
    roof,
    back: 1.332,
    c: 1.011,
    finish(chassis) {
      for (const [part, material] of [
        [paint, lacquer],
        [glass, windows],
      ]) {
        const m = part.finish(chassis, material)
        m.position.y = -wheel
        m.receiveShadow = true
      }
    },
  }
}

// Turned chrome hubcaps and radial tyres, batched into one draw per wheel.
export function peykanWheel(parts, side, r) {
  const along = (geo, shade, z) => {
    geo.rotateY(Math.PI * 0.5)
    skin(parts, geo, shade, (p) => (p.x += side * z))
  }
  along(new T.TorusGeometry(r - 0.056, 0.056, 12, 48), rubber, 0.044)
  along(new T.TorusGeometry(r - 0.054, 0.054, 10, 40), rubber, -0.052)
  const disc = (color, radius, width, x) => {
    const geo = new T.CylinderGeometry(radius, radius, width, 48)
    geo.rotateZ(Math.PI / 2)
    skin(parts, geo, color, (p) => (p.x += side * x))
  }
  disc(0x171922, r - 0.038, 0.177, 0)
  disc(0xa6b0b3, 0.202, 0.028, 0.09)
  along(new T.TorusGeometry(0.194, 0.012, 8, 48), chrome, 0.113)
  along(new T.TorusGeometry(0.227, 0.004, 6, 40), 0x474853, 0.092)
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6
    parts.box(rubber, side * 0.108, 0.161 * Math.sin(a), 0.161 * Math.cos(a), 0.012, 0.042, 0.026, -a)
  }
  const cap = new T.SphereGeometry(0.129, 24, 12)
  cap.scale(0.29, 1, 1)
  skin(parts, cap, chrome, (p) => (p.x += side * 0.105))
  disc(0x254872, 0.04, 0.008, 0.142)
}
