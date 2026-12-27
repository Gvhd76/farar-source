import { surfaceMaps } from './surfaces'
import * as T from 'three'

// One two-channel map covers the whole city. R stores pavement occlusion, G stores
// lamp falloff. Rasterise once, in metres, without adding one light per post.
export function streetLight(scene) {
  const size = 1024,
    span = 512,
    pixels = new Uint8Array(size * size * 2)
  const texture = new T.DataTexture(pixels, size, size, T.RGFormat)
  texture.magFilter = T.LinearFilter
  texture.minFilter = T.LinearMipmapLinearFilter
  texture.generateMipmaps = true
  texture.needsUpdate = true
  const night = (scene.userData.streetNight = { value: 0 })
  const brick = new T.MeshLambertMaterial({ vertexColors: true })
  const paving = new T.MeshLambertMaterial({ vertexColors: true })
  const field = surfaceMaps().field
  const road = (scene.userData.road = {
    wet: { value: 0 },
    mirror: { value: null },
    projection: { value: new T.Matrix4() },
    reflecting: { value: 0 },
    car: { value: new T.Vector4(999, 999, 1, 0) },
    extent: { value: new T.Vector2(1, 2) },
  })
  const asphalt = new T.MeshStandardMaterial({ roughness: 0.88, metalness: 0.035, roughnessMap: field })

  function stamp(x, z, w, d, opacity, channel = 0) {
    const u = size / 2 + x * 2 - 0.5,
      v = size / 2 + z * 2 - 0.5
    const l = Math.max(0, Math.floor(u - w * 2)),
      r = Math.min(size - 1, Math.ceil(u + w * 2))
    const f = Math.max(0, Math.floor(v - d * 2)),
      b = Math.min(size - 1, Math.ceil(v + d * 2))
    for (let j = f; j <= b; j++)
      for (let i = l; i <= r; i++) {
        const radius = ((i - u) / (w * 2)) ** 2 + ((j - v) / (d * 2)) ** 2
        if (radius >= 1) continue
        const k = (j * size + i) * 2 + channel
        const t = 1 - radius
        pixels[k] += (255 - pixels[k]) * opacity * t * t
      }
  }
  function shade(shader) {
    shader.uniforms.streetMap = { value: texture }
    shader.uniforms.afterDark = night
    shader.vertexShader =
      'varying vec3 streetPoint;\n' +
      shader.vertexShader.replace(
        '#include <project_vertex>',
        `
      streetPoint=(modelMatrix*vec4(transformed,1.)).xyz;
      #include <project_vertex>`,
      )
    const street = this === asphalt
    shader.uniforms.field = { value: field }
    Object.assign(shader.uniforms, road)
    shader.fragmentShader =
      `
    varying vec3 streetPoint;
    uniform sampler2D streetMap,field,mirror;
    uniform float afterDark,wet,reflecting;
    uniform mat4 projection;
    uniform vec4 car;
    uniform vec2 extent;
    ` + shader.fragmentShader
    if (street)
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <roughnessmap_fragment>',
        `
       vec4 drainage=texture2D(roughnessMap,streetPoint.xz*.048);
       float puddle=wet*(1.-smoothstep(.18,.66,drainage.g+.24*(drainage.r-.5)+.19*(texture2D(field,streetPoint.xz*.281).r-.5)));
       float roughnessFactor=mix(roughness,.074,puddle);
       diffuseColor.rgb*=1.-puddle*.27;
    `,
      )
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <opaque_fragment>',
      `
      vec2 pavement=texture2D(streetMap,streetPoint.xz/${span.toFixed(1)}+.5).rg;
      float groundMask=1.-smoothstep(.0,1.3,streetPoint.y);
      vec4 fieldSample=texture2D(field,streetPoint.xz*.162);
      float gravel=texture2D(field,streetPoint.xz*.92).r;
      float grit=(fieldSample.r-.5)*.49+(gravel-.5)*.37+(fieldSample.b-.5)*.38;
      outgoingLight*=1.+groundMask*grit;
      outgoingLight*=1.-groundMask*pavement.r*vec3(.92,.85,.69);
      vec3 lamp=vec3(1.,.51,.19)*afterDark*pavement.g*(1.-smoothstep(.1,5.5,streetPoint.y));
      outgoingLight+=lamp*(diffuseColor.rgb*.98+.084);
      ${
        street
          ? `
       vec3 toEye=cameraPosition-streetPoint;
       float film=1.-smoothstep(0.,.85,normalize(toEye).y);
       vec2 ripple=fieldSample.rb-.5;
       vec2 bounce=streetPoint.xz-toEye.xz*(5.6/max(1.2,toEye.y))+ripple*1.6;
       float haze=texture2D(streetMap,bounce/512.+.5).g;
       outgoingLight+=film*puddle*(mix(vec3(.115,.126,.159),vec3(.012,.026,.057),afterDark)+afterDark*haze*haze*vec3(.73,.315,.11));
       if(reflecting>.5 && puddle>.02){
         vec4 coord=projection*vec4(streetPoint,1.);
         vec2 uv=coord.xy/coord.w*.5+.5+ripple*.008;
         if(coord.w>0.&&all(greaterThan(uv,vec2(0.)))&&all(lessThan(uv,vec2(1.)))){
           vec4 reflected=texture2D(mirror,uv);
           float k=puddle*(.52+.32*film);
           outgoingLight=outgoingLight*(1.-reflected.a*k)+reflected.rgb*k;
         }
       }
      `
          : ''
      }
      vec2 v=streetPoint.xz-car.xy;
      vec2 local=abs(vec2(dot(v,car.zw),dot(v,vec2(-car.w,car.z))))/extent;
      outgoingLight*=1.-.56*(1.-smoothstep(.48,1.36,max(local.x,local.y)))*groundMask;
      #include <opaque_fragment>`,
    )
  }
  paving.onBeforeCompile = asphalt.onBeforeCompile = shade
  asphalt.customProgramCacheKey = () => 'wet-asphalt'
  // Only glass receives this extra attribute. Keep the opaque shop frames and railings dark.
  brick.onBeforeCompile = (shader) => {
    shader.uniforms.afterDark = night
    shader.vertexShader =
      'attribute float windowLight;varying vec2 facade;\n' +
      shader.vertexShader.replace(
        '#include <project_vertex>',
        `
      facade=vec2(windowLight,position.y);
      #include <project_vertex>`,
      )
    shader.fragmentShader =
      'uniform float afterDark; varying vec2 facade;\n' +
      shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
      float lobby=1.-smoothstep(2.6,3.8,facade.y);
      outgoingLight*=.73+.27*smoothstep(.0,5.,facade.y);
      outgoingLight+=afterDark*(vec3(1.,.48,.14)*facade.x+diffuseColor.rgb*vec3(.46,.22,.11)*lobby);
      #include <opaque_fragment>`,
      )
  }
  function finishFacade(b, group) {
    const mesh = b.finish(group, brick)
    mesh.receiveShadow = true
    const lights = new Uint8Array(b.pos.length / 3)
    for (const [first, end, strength] of b.windows || []) lights.fill(strength, first, end)
    mesh.geometry.setAttribute('windowLight', new T.BufferAttribute(lights, 1, true))
  }
  return { stamp, asphalt, paving, finishFacade }
}

export function windowGlow(b, first, intensity) {
  if (!b.windows) b.windows = []
  b.windows.push([first, b.pos.length / 3, intensity])
}
