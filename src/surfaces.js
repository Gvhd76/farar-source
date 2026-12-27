import * as T from 'three'
// Periodic fractal noise and distances to the two closest cells. Generated once on device.
let tiles
export function surfaceMaps() {
  if (tiles) return tiles
  const n = 256,
    mask = n - 1
  let seed = 82653
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  const grid = Float32Array.from({ length: n * n }, random)
  const smooth = (x) => x * x * (3 - 2 * x)
  function noise(x, z, period) {
    const u = (x * period) / n,
      v = (z * period) / n,
      i = Math.floor(u),
      j = Math.floor(v)
    const left = i & (period - 1),
      right = (i + 1) & (period - 1),
      top = (j & (period - 1)) * n,
      bottom = ((j + 1) & (period - 1)) * n
    const sx = smooth(u - i),
      sz = smooth(v - j)
    return (
      ((1 - sx) * grid[top + left] + sx * grid[top + right]) * (1 - sz) +
      sz * ((1 - sx) * grid[bottom + left] + sx * grid[bottom + right])
    )
  }
  const packed = new Uint8Array(4 * n * n),
    height = new Float32Array(n * n)
  for (let z = 0; z < n; z++)
    for (let x = 0; x < n; x++) {
      const k = z * n + x
      const coarse =
        noise(x, z, 4) * 0.52 + noise(x, z, 8) * 0.26 + noise(x, z, 16) * 0.14 + noise(x, z, 32) * 0.08
      const grain = noise(x, z, 64) * 0.44 + noise(x, z, 128) * 0.31 + grid[k] * 0.25
      const u = (x + grain * 6 + coarse * 13) / 32,
        v = (z + coarse * 16) / 32
      let f = 5,
        g = 5
      for (let j = Math.floor(v) - 1; j <= Math.floor(v) + 1; j++)
        for (let i = Math.floor(u) - 1; i <= Math.floor(u) + 1; i++) {
          const a = (i & 7) + 8 * (j & 7)
          const d = (i + grid[a] - u) ** 2 + (j + grid[a + 128] - v) ** 2
          if (d < f) {
            g = f
            f = d
          } else if (d < g) g = d
        }
      const crack = Math.exp(-21 * (Math.sqrt(g) - Math.sqrt(f)))
      height[k] = grain * 0.16 + coarse * 0.35 - crack * 0.64
      packed[4 * k] = 255 * grain
      packed[4 * k + 1] = 255 * smooth(T.MathUtils.clamp((coarse - 0.39) * 4.7, 0, 1))
      packed[4 * k + 2] = 255 * coarse
      packed[4 * k + 3] = 255 * (1 - crack * 0.79)
    }
  const normal = new Uint8Array(n * n * 4),
    v = new T.Vector3()
  for (let z = 0; z < n; z++)
    for (let x = 0; x < n; x++) {
      const k = z * n + x
      v.set(
        height[z * n + ((x - 1) & mask)] - height[z * n + ((x + 1) & mask)],
        height[((z - 1) & mask) * n + x] - height[((z + 1) & mask) * n + x],
        0.34,
      ).normalize()
      normal.set([127.5 * (1 + v.x), 127.5 * (1 + v.y), 127.5 * (1 + v.z), 255], 4 * k)
    }
  function texture(bytes) {
    const map = new T.DataTexture(bytes, n, n)
    map.wrapS = map.wrapT = T.RepeatWrapping
    map.generateMipmaps = true
    map.magFilter = T.LinearFilter
    map.minFilter = T.LinearMipmapLinearFilter
    map.needsUpdate = true
    return map
  }
  return (tiles = { field: texture(packed), normal: texture(normal) })
}

export function mountainMaterial(scene) {
  const maps = surfaceMaps()
  const mat = new T.MeshStandardMaterial({
    vertexColors: true,
    side: T.DoubleSide,
    roughness: 0.93,
    normalMap: maps.normal,
    normalScale: new T.Vector2(0.84, 0.84),
    fog: false,
  })
  const air = (scene.userData.air ??= {
    sun: { value: new T.Vector3() },
    light: { value: 1 },
    dusk: { value: 0 },
    samples: { value: 4 },
  })
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, {
      terrain: { value: maps.field },
      solar: air.sun,
      daylight: air.light,
      twilight: air.dusk,
      steps: air.samples,
    })
    s.vertexShader =
      'varying vec3 ridgePos;\n' +
      s.vertexShader.replace(
        '#include <project_vertex>',
        '#include <project_vertex>\nridgePos=position;',
      )
    s.fragmentShader =
      'varying vec3 ridgePos; uniform sampler2D terrain;uniform vec3 solar;uniform float daylight,twilight,steps;\n' +
      s.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
     vec3 path=ridgePos-cameraPosition;
     float distanceM=length(path);
     vec3 ray=path/distanceM;
     vec4 stratum=texture2D(terrain,vNormalMapUv);
     outgoingLight*=stratum.a*(.78+.38*stratum.r);
     // Integrate mountain haze only on ridge fragments. The noise projected from
     // the solar direction breaks the light into shafts through the cloud layer.
     vec3 sideways=normalize(cross(solar,vec3(0.,1.,0.)));
     float phase=pow(max(0.,dot(ray,solar)),8.);
     float transmission=1.;
     vec3 scatter=vec3(0.);
     float stride=min(255.,distanceM)/steps;
     for(int i=0;i<7;i++){
        if(float(i)>=steps)break;
        vec3 p=ridgePos-ray*(float(i)+.5)*stride;
        vec2 uv=vec2(dot(p,sideways)*.005,p.y*.009);
        float density=texture2D(terrain,uv).b*exp(-max(0.,p.y)*.019);
        float loss=1.-exp(-density*stride*.012);
        float shaft=smoothstep(.22,.74,texture2D(terrain,vec2(dot(p,sideways)*.004,.34)).b);
        vec3 fogCol=mix(vec3(.042,.063,.17),vec3(.47,.59,.78),daylight);
        fogCol=mix(fogCol,vec3(.79,.33,.23),twilight*.76);
        fogCol+=vec3(1.,.61,.26)*phase*shaft*twilight*1.72;
        scatter=scatter*(1.-loss)+fogCol*loss;
        transmission*=1.-loss;
     }
     outgoingLight=outgoingLight*transmission+scatter;
     #include <opaque_fragment>`,
      )
  }
  return mat
}
