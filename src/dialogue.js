import * as T from 'three'
import { character, disposeModel } from './models'

// Capture each speaker once using the existing WebGL context, without touching the city camera.
export function dialoguePortrait(renderer) {
  const cache = new Map()
  return function speaker(site, mood) {
    const dest = document.querySelector('.sunfile .speaker')
    if (!dest || renderer.getContext().isContextLost()) return
    const key = site * 10 + mood
    if (cache.has(key)) {
      dest.append(cache.get(key))
      return
    }
    const size = 224
    const stage = new T.Scene()
    const model = character(
      [2, 1, 4, 5][site],
      [0, 2, 4, 3][site],
      false,
      ['cult', 'maker', 'florist', 'press'][site],
    )
    const light = new T.DirectionalLight(0xffeed9, 2.38)
    const rim = new T.DirectionalLight(0x9addff, 2.2)
    light.position.set(1, 3, -3)
    rim.position.set(-2, 1.3, 1)
    stage.add(light, rim, new T.HemisphereLight(0xffffff, 0xacc5e4, 1.62), model)
    stage.background = new T.Color([0x78495e, 0x326074, 0x336d6a, 0x245478][site])
    const camera = new T.OrthographicCamera(-0.318, 0.318, 0.318, -0.318, 0.1, 10)
    const y = 1.697 * model.scale.x
    camera.position.set(0, y + 0.153, -3)
    camera.lookAt(0, y, 0)
    model.rotation.y = -0.32
    const neck = model.userData.joints.neck
    neck.rotation.y = 0.148
    neck.rotation.z = site === 2 ? 0.055 : -0.025
    neck.userData.expression(mood)
    const previous = renderer.getRenderTarget()
    const target = new T.WebGLRenderTarget(size, size, { colorSpace: T.SRGBColorSpace })
    const pixels = new Uint8Array(size * size * 4)
    try {
      renderer.setRenderTarget(target)
      renderer.render(stage, camera)
      renderer.readRenderTargetPixels(target, 0, 0, size, size, pixels)
    } finally {
      renderer.setRenderTarget(previous)
      target.dispose()
      disposeModel(model)
    }
    const c = document.createElement('canvas')
    c.width = c.height = size
    const ctx = c.getContext('2d')
    const data = ctx.createImageData(size, size)
    for (let i = 0; i < size; i++) {
      const index = (size - i - 1) * size * 4
      data.data.set(pixels.subarray(index, index + size * 4), i * size * 4)
    }
    ctx.putImageData(data, 0, 0)
    cache.set(key, c)
    dest.append(c)
  }
}
