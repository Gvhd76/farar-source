import * as T from 'three'

// Tileable noise is generated once. A single filtered sample shapes the clouds,
// instead of evaluating the octaves for each pixel, every frame.
let atlas
function cloudMap() {
  if (atlas) return atlas
  const w = 256,
    pixels = new Uint8Array(w * w * 2),
    field = new Float32Array(w * w)
  let seed = 1531
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  const blend = (t) => t * t * (3 - 2 * t)
  for (let n = 4, gain = 0.47; n <= 128; n *= 2, gain *= 0.55) {
    const grid = Float32Array.from({ length: n * n }, random)
    for (let y = 0; y < w; y++) {
      const v = (y * n) / w,
        j = Math.floor(v),
        t = blend(v - j),
        a = j * n,
        b = ((j + 1) % n) * n
      for (let x = 0; x < w; x++) {
        const u = (x * n) / w,
          i = Math.floor(u),
          k = (i + 1) % n,
          s = blend(u - i)
        field[y * w + x] +=
          gain *
          ((1 - t) * (grid[a + i] * (1 - s) + grid[a + k] * s) +
            t * (grid[b + i] * (1 - s) + grid[b + k] * s))
      }
    }
  }
  for (let i = 0; i < field.length; i++) {
    pixels[2 * i] = Math.min(255, field[i] * 255)
    pixels[2 * i + 1] = random() < 0.008 ? 80 + random() * 175 : 0
  }
  atlas = new T.DataTexture(pixels, w, w, T.RGFormat)
  atlas.magFilter = T.LinearFilter
  atlas.minFilter = T.LinearMipmapLinearFilter
  atlas.generateMipmaps = true
  atlas.wrapS = atlas.wrapT = T.RepeatWrapping
  atlas.needsUpdate = true
  return atlas
}

export function skydome(scene) {
  const uniforms = {
    time: { value: 0 },
    day: { value: 1 },
    sunset: { value: 0 },
    overcast: { value: 0 },
    top: { value: new T.Color() },
    horizon: { value: new T.Color() },
    solar: { value: new T.Vector3() },
    noiseMap: { value: cloudMap() },
  }
  const sky = new T.Mesh(
    new T.SphereGeometry(490, 32, 12),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      uniforms,
      vertexShader: `
    varying vec3 v;
    void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}
  `,
      fragmentShader: `
   varying vec3 v;
   uniform vec3 top,horizon,solar;
   uniform float day,sunset,overcast,time;
   uniform sampler2D noiseMap;
   void main(){
    vec3 d=normalize(v);
    float y=max(.0,d.y);
    float light=clamp(dot(d,solar),.0,1.);
    float night=1.-smoothstep(.06,.53,day);
    float edge=smoothstep(.04,.19,y);
    vec3 mid=mix(mix(horizon,top,.49),vec3(.69,.175,.273),sunset*.79*(1.-overcast));
    vec3 color=mix(horizon,mid,smoothstep(.0,.24,y));
    color=mix(color,top,smoothstep(.19,.62,y));
    float glow=light*light;
    glow*=glow;glow*=glow;
    vec3 amber=mix(vec3(1.,.84,.5),vec3(1.,.38,.096),sunset);
    vec3 rim=mix(amber,vec3(.22,.44,1.),night);
    color+=rim*glow*(.21+.16*sunset-.135*night)*(1.-overcast);
    vec2 plane=d.xz/(y+.17);
    float stars=texture2D(noiseMap,d.xy*1.41+d.zz*vec2(.4,.62)).g;
    color+=stars*stars*night*edge*(1.-overcast)*1.8;
    float disc=smoothstep(.99893,.99919,light);
    float flare=.045/(.003+1.-light);
    color+=(rim*.053*flare+mix(vec3(1.,.85,.44),vec3(.85,.96,1.),night)*disc)*(1.-overcast);
    float haze=texture2D(noiseMap,plane*vec2(.29,.49)+vec2(time*.003,.41)).r;
    float cloud=edge*smoothstep(.505-.16*overcast,.655-.1*overcast,haze);
    vec3 shade=mix(vec3(.24,.36,.56),vec3(.68,.214,.245),sunset);
    vec3 silk=mix(shade,mix(vec3(1.,.971,.9),vec3(1.,.61,.268),sunset),.78*(1.-smoothstep(.51,.708,haze)));
    silk=mix(silk,vec3(.063,.093,.21),night);
    silk=mix(silk,vec3(.25,.33,.41)*(.14+.97*day),overcast);
    color=mix(color,silk,cloud*(.62-.21*night));
    gl_FragColor=vec4(color,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
   }
  `,
    }),
  )
  // On low tier, interpolate the colour gradient across the dome. Sample the cloud and star
  // channels together, sharing the regular sky's time, solar direction and linear colour palette.
  const detailed = sky.material
  const economical = new T.ShaderMaterial({
    side: T.BackSide,
    depthWrite: false,
    uniforms,
    vertexShader: `
      uniform vec3 top,horizon;
      varying vec3 v,gradient;
      void main(){
        v=position;
        gradient=mix(horizon,top,smoothstep(.02,.58,position.y/490.));
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }
    `,
    fragmentShader: `
      uniform float day,overcast,sunset,time;
      uniform vec3 solar;
      uniform sampler2D noiseMap;
      varying vec3 v,gradient;
      void main(){
        vec3 d=normalize(v);
        float y=max(d.y,0.);
        float night=1.-smoothstep(.06,.53,day);
        vec2 noiseRG=texture2D(noiseMap,d.xz*(.41/(y+.17))+vec2(time*.003,.41)).rg;
        float dotSun=clamp(dot(d,solar),0.,1.);
        vec3 halo=mix(vec3(1.,.8-.45*sunset,.41),vec3(.32,.54,1.),night);
        float bloom=.0024/(1.003-dotSun);
        vec3 skyCol=gradient+halo*(bloom+smoothstep(.99893,.9992,dotSun))*(1.-overcast);
        float edge=smoothstep(.05,.2,y);
        skyCol+=noiseRG.g*noiseRG.g*night*edge*(1.-overcast)*1.8;
        vec3 cloud=mix(vec3(1.,.958-.28*sunset,.89-.44*sunset),vec3(.07,.1,.22),night);
        float haze=smoothstep(.51-.16*overcast,.66-.10*overcast,noiseRG.r);
        gl_FragColor=vec4(mix(skyCol,cloud,edge*haze*(.45-.29*overcast)),1.);
        #include <tonemapping_fragment>
    #include <colorspace_fragment>
      }
    `,
  })
  sky.renderOrder = 99
  scene.add(sky)
  const night = new T.Color(0x0b163e),
    blue = new T.Color(0x0976c8),
    duskSky = new T.Color(0x443581),
    peach = new T.Color(0xff9b54),
    daySky = new T.Color(0xbde5f4),
    dark = new T.Color(0x343b68),
    storm = new T.Color(0x8097ad)
  return (camera, light, dusk, wet, t, low) => {
    sky.material = low ? economical : detailed
    const shadow = 1 - T.MathUtils.smoothstep(light, 0.05, 0.6)
    sky.position.copy(camera.position)
    uniforms.day.value = light
    uniforms.sunset.value = dusk
    uniforms.overcast.value = wet ? 1 : 0
    uniforms.time.value = t
    uniforms.solar.value
      .set(-0.31, 0.118 + (0.59 * light + 0.123 * (1 - light)) * (1 - dusk), -1)
      .normalize()
    uniforms.top.value
      .copy(night)
      .lerp(blue, light)
      .lerp(duskSky, dusk)
      .lerp(storm, wet ? light * 0.68 : 0)
    uniforms.horizon.value
      .copy(dark)
      .lerp(daySky, light)
      .lerp(peach, dusk * 0.96)
      .lerp(storm, wet ? 0.19 + light * 0.61 : 0)
    scene.fog.color.copy(uniforms.horizon.value)
    scene.fog.density = wet ? 0.0068 : 0.003 + 0.00054 * shadow
  }
}
