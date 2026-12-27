import * as T from 'three'
import { FullScreenQuad } from 'three/examples/jsm/postprocessing/Pass.js'

// The mirror renders only the player's vehicle. Its camera is reflected across
// the asphalt plane. Projecting each fragment keeps the image anchored to the road.
function roadMirror(renderer, scene, road) {
  const reflected = new T.PerspectiveCamera(),
    toward = new T.Vector3(),
    clear = new T.Color()
  reflected.layers.set(6)
  let buffer = null,
    lastCar
  function tag(m) {
    if (m.isMesh && !m.userData.shared) m.layers.enable(6)
  }
  function untag(m) {
    m.layers.disable(6)
  }
  function reset() {
    road.reflecting.value = 0
    road.mirror.value = null
    buffer?.dispose()
    buffer = null
    lastCar?.traverse(untag)
    lastCar = null
  }
  function update(camera, car, quality, allow) {
    const { position: p } = car
    const size = car.userData.size
    road.extent.value.set((size?.w ?? 0.82) * 0.5, (size?.len ?? 2.3) * 0.5)
    const theta = -car.rotation.y
    road.car.value.set(p.x, p.z, Math.cos(theta), Math.sin(theta))
    road.reflecting.value = 0
    if (quality === 0 || !road.wet.value) {
      if (buffer) reset()
      return
    }
    if (!allow || !car.visible || p.y > 0.38 || camera.position.distanceToSquared(p) > 196) return
    if (lastCar !== car) {
      lastCar?.traverse(untag)
      car.traverse(tag)
      lastCar = car
    }
    const width = quality === 2 ? 512 : 288,
      height = Math.round(width / camera.aspect)
    if (!buffer) buffer = new T.WebGLRenderTarget(width, height)
    else buffer.setSize(width, height)
    reflected.projectionMatrix.copy(camera.projectionMatrix)
    reflected.projectionMatrixInverse.copy(camera.projectionMatrixInverse)
    reflected.position.copy(camera.position)
    reflected.position.y = -camera.position.y - 0.036
    camera.getWorldDirection(toward)
    toward.y *= -1
    reflected.up.set(0, 1, 0).applyQuaternion(camera.quaternion)
    reflected.up.y *= -1
    reflected.lookAt(toward.add(reflected.position))
    reflected.updateMatrixWorld()
    road.projection.value.multiplyMatrices(reflected.projectionMatrix, reflected.matrixWorldInverse)
    const target = renderer.getRenderTarget(),
      alpha = renderer.getClearAlpha(),
      shadows = renderer.shadowMap.enabled
    renderer.getClearColor(clear)
    try {
      renderer.shadowMap.enabled = false
      renderer.setClearColor(0, 0)
      renderer.setRenderTarget(buffer)
      renderer.render(scene, reflected)
    } finally {
      renderer.setRenderTarget(target)
      renderer.setClearColor(clear, alpha)
      renderer.shadowMap.enabled = shadows
    }
    road.mirror.value = buffer.texture
    road.reflecting.value = 1
  }
  return { update, reset }
}

function engineFire(scene) {
  const group = new T.Group()
  const mat = new T.MeshStandardMaterial({
    color: 0xf59921,
    emissive: 0xff4104,
    emissiveIntensity: 5,
    roughness: 1,
  })
  const core = mat.clone()
  core.emissive.set(0xffbe38)
  core.emissiveIntensity = 8
  const cone = new T.ConeGeometry(0.136, 0.89, 12, 9).translate(0, 0.445, 0)
  const clock = { value: 0 }
  for (const m of [mat, core]) {
    m.onBeforeCompile = (shader) => {
      shader.uniforms.seconds = clock
      shader.vertexShader =
        'uniform float seconds;\n' +
        shader.vertexShader.replace(
          '#include <begin_vertex>',
          `
       #include <begin_vertex>
       float h=position.y;
       float phase=seconds*10.+modelMatrix[3].x*11.+modelMatrix[3].z*6.;
       transformed.xz*=.76+.19*sin(phase-h*13.)+.11*cos(h*21.+phase);
       transformed.x+=.104*h*sin(h*8.3-phase);
       transformed.z+=.119*h*cos(h*7.9-phase);
     `,
        )
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <emissivemap_fragment>',
        `
       #include <emissivemap_fragment>
       totalEmissiveRadiance*=vec3(1.,.32+.94*gl_FragCoord.z,.31);
     `,
      )
    }
  }
  for (let i = 0; i < 9; i++) {
    const m = new T.Mesh(cone, i % 3 ? mat : core)
    m.layers.enable(6)
    group.add(m)
  }
  scene.add(group)
  group.visible = false
  return (car, damage, time, blast) => {
    clock.value = time
    const burning = damage >= 85
    group.visible = car.visible && !!car.userData.size && (burning || blast)
    if (!group.visible) return
    const length = car.userData.size.len
    group.position.set(
      burning ? 0 : -0.56,
      burning ? 0.96 : 0.25,
      burning ? -length * 0.36 : length * 0.5 + 0.09,
    )
    car.localToWorld(group.position)
    group.quaternion.copy(car.quaternion)
    if (!burning) group.rotateX(Math.PI * 0.5)
    group.scale.setScalar(burning ? 1 : 0.56)
    for (let i = 0; i < group.children.length; i++) {
      const m = group.children[i],
        wave = Math.sin(time * 22 + i * 1.89)
      m.position.set((i - 4) * (burning ? 0.119 : 0.018), 0, Math.sin(i) * (burning ? 0.14 : 0.03))
      m.scale.y = (0.87 + 0.34 * wave) * (i % 3 ? 1 : 0.65)
      m.rotation.z = wave * 0.17
      m.rotation.x = burning ? 0.28 : 0.03
    }
  }
}

const vertexShader = 'varying vec2 coord;void main(){coord=uv;gl_Position=vec4(position.xy,0.,1.);}'
function screen(fragmentShader, uniforms) {
  return new FullScreenQuad(
    new T.ShaderMaterial({
      vertexShader,
      fragmentShader,
      uniforms,
      depthWrite: false,
      depthTest: false,
    }),
  )
}
// Linear HDR image, quarter-resolution highlight buffer and one composite.
// Reproject visible world points through the previous camera. Reject samples
// inside the player's oriented vehicle volume on BOTH ends of the blur kernel.
function post(renderer) {
  const depth = new T.DepthTexture(1, 1, T.UnsignedIntType)
  const frame = new T.WebGLRenderTarget(1, 1, { type: T.HalfFloatType, depthTexture: depth })
  const bright = new T.WebGLRenderTarget(1, 1, { type: T.HalfFloatType, depthBuffer: false })
  const uniforms = {
    imageTex: { value: frame.texture },
    zTex: { value: depth },
    glowTex: { value: bright.texture },
    texel: { value: new T.Vector2() },
    inverseVP: { value: new T.Matrix4() },
    priorVP: { value: new T.Matrix4() },
    intoCar: { value: new T.Matrix4() },
    bounds: { value: new T.Vector3() },
    amount: { value: 0 },
  }
  const extract = screen(
    `
 varying vec2 coord;uniform sampler2D imageTex;uniform vec2 texel;
 void main(){
  vec3 sum=vec3(0.);
  for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++){
    vec3 c=texture2D(imageTex,coord+vec2(float(x),float(y))*texel*1.35).rgb;
    sum+=min(max(c-1.42,vec3(0.)),vec3(6.));
  }
  gl_FragColor=vec4(sum/9.,1.);
 }`,
    uniforms,
  )
  const combine = screen(
    `
 varying vec2 coord;uniform sampler2D imageTex,zTex,glowTex;
 uniform mat4 inverseVP,priorVP,intoCar;
 uniform vec3 bounds;uniform float amount;uniform vec2 texel;
 vec4 worldPoint(vec2 uv){
   vec4 p=inverseVP*vec4(uv*2.-1.,texture2D(zTex,uv).r*2.-1.,1.);
   return p/p.w;
 }
 bool vehicle(vec4 pos){
   return all(lessThan(abs((intoCar*pos).xyz-vec3(0.,.78,0.)),bounds));
 }
 void main(){
   vec3 base=texture2D(imageTex,coord).rgb;
   if(amount>.001){
     vec4 here=worldPoint(coord);
     if(!vehicle(here)){
       vec4 past=priorVP*here;
       vec2 velocity=clamp((past.xy/max(.01,past.w)*.5+.5-coord)*amount,-10.*texel,10.*texel);
       float total=1.;
       for(int i=1;i<=4;i++){
         vec2 uv=coord+velocity*float(i)*.25;
         if(!vehicle(worldPoint(uv))){base+=texture2D(imageTex,uv).rgb;total+=1.;}
       }
       base/=total;
     }
   }
   vec3 halo=texture2D(glowTex,coord).rgb*2.;
   for(int i=0;i<8;i++){
     float a=float(i)*.785398;
     vec2 offset=vec2(cos(a),sin(a))*texel;
     halo+=texture2D(glowTex,coord+offset*5.).rgb+.45*texture2D(glowTex,coord+offset*11.).rgb;
   }
   gl_FragColor=vec4(base+halo*.048,1.);
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
 }`,
    uniforms,
  )
  let warm = false
  const vp = new T.Matrix4(),
    size = new T.Vector2()
  return {
    run(scene, camera, car, driving, dt) {
      renderer.getDrawingBufferSize(size)
      if (frame.width !== size.x || frame.height !== size.y) {
        frame.setSize(size.x, size.y)
        bright.setSize(Math.ceil(size.x / 4), Math.ceil(size.y / 4))
        uniforms.texel.value.set(1 / size.x, 1 / size.y)
        warm = false
      }
      try {
        renderer.setRenderTarget(frame)
        renderer.render(scene, camera)
        vp.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
        uniforms.inverseVP.value.copy(vp).invert()
        uniforms.intoCar.value.copy(car.matrixWorld).invert()
        const dim = car.userData.size
        uniforms.bounds.value.set((dim?.w ?? 1) * 0.5 + 0.18, 1, (dim?.len ?? 2) * 0.5 + 0.18)
        uniforms.amount.value = warm && driving && dim && dt > 0 ? Math.min(0.7, 0.009 / dt) : 0
        renderer.setRenderTarget(bright)
        extract.render(renderer)
        renderer.setRenderTarget(null)
        combine.render(renderer)
        uniforms.priorVP.value.copy(vp)
        warm = true
      } finally {
        renderer.setRenderTarget(null)
      }
    },
    dispose() {
      frame.dispose()
      bright.dispose()
      extract.material.dispose()
      combine.material.dispose()
      extract.dispose()
      combine.dispose()
    },
  }
}
export function cinema(renderer, scene) {
  const mirror = roadMirror(renderer, scene, scene.userData.road),
    flame = engineFire(scene)
  let fx,
    burst = 0,
    wasOpen = false
  function reset() {
    flame({ visible: false }, 0, 0, false)
    mirror.reset()
    fx?.dispose()
    fx = null
    wasOpen = false
    burst = 0
  }
  function render(camera, car, q, driving, speed, throttle, damage, time, dt, shake) {
    if (wasOpen && !throttle && driving && speed > 13) burst = time + 0.17
    wasOpen = !!throttle && driving
    flame(car, damage, time, burst > time && driving)
    mirror.update(camera, car, q, true)
    if (q === 2 && renderer.extensions.has('EXT_color_buffer_float')) {
      fx ??= post(renderer)
      fx.run(scene, camera, car, driving && shake !== 0, dt)
    } else {
      if (fx) {
        fx.dispose()
        fx = null
      }
      renderer.render(scene, camera)
    }
  }
  return {
    render,
    reset,
    cockpit() {
      flame({ visible: false }, 0, 0, false)
      scene.userData.road.reflecting.value = 0
    },
  }
}
