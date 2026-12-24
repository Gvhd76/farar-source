import * as T from 'three'
// Portrait backdrop. Centre cropping keeps the halo circular on all aspect ratios.
export function dawnStage() {
  const c = document.createElement('canvas'),
    g = c.getContext('2d')
  c.width = 2048
  c.height = 768
  g.translate(1024, 0)
  const rect = (x, y, w, h, tint) => {
    g.fillStyle = tint
    g.fillRect(x, y, w, h)
  }
  const sky = g.createLinearGradient(0, 0, 0, 768)
  ;['#070e37', '#2a2376', '#e35483', '#ff9758', '#65337e', '#1a1554', '#060c32'].forEach((col, i) =>
    sky.addColorStop(i / 6, col),
  )
  rect(-1024, 0, 2048, 768, sky)
  function orb(x, y, r, col) {
    g.fillStyle = col
    g.beginPath()
    g.arc(x, y, r, 0, 2 * Math.PI)
    g.fill()
  }
  orb(211, 300, 43, '#ffe07f')
  for (let i = 0; i < 2; i++) {
    g.beginPath()
    g.moveTo(-1024, 768)
    for (let x = -1024; x <= 1024; x += 32)
      g.lineTo(x, 338 + 52 * i + Math.sin(x * 0.03 - i) * 25 + Math.cos(x * 0.084 + i) * 11)
    g.lineTo(1024, 768)
    g.fillStyle = i ? '#372673' : '#644097'
    g.fill()
  }
  const tower = '#271851'
  rect(260, 239, 3, 155, tower)
  rect(257, 293, 9, 131, tower)
  for (let j = 0; j < 20; j++) rect(244 + j * 0.57, 291 + j * 1.35, 35 - j * 1.14, 2, tower)
  for (let k = 0; k < 2; k++)
    for (let x = -1024; x < 1024; x += 24 + 11 * k) {
      const y = 397 + 67 * k + Math.sin(x * 6.66) * 38
      rect(x, y, 25 + 11 * k, 768 - y, k ? '#161c4b' : '#362361')
      for (let j = 0; j < 5; j++)
        if (Math.cos(x * 35 + j) > 0.36) rect(x + 5, y + 11 + j * 16, 6, 9, k ? '#fa9660' : '#b26181')
    }
  const shade = g.createRadialGradient(0, 363, 260, 0, 363, 499)
  shade.addColorStop(0, '#090d3100')
  shade.addColorStop(1, '#060d34')
  rect(-1024, 0, 2048, 768, shade)
  g.translate(0, 370)
  g.shadowColor = '#07e5ff'
  g.shadowBlur = 58
  for (let j = 0; j < 3; j++) {
    g.beginPath()
    g.arc(0, 0, 330, 0, Math.PI * 2)
    g.strokeStyle = '#15e3ff'
    g.lineWidth = 44
    g.stroke()
  }
  g.shadowBlur = 0
  for (let j = 0; j < 24; j++) {
    g.rotate(Math.PI / 12)
    for (let k = 0; k < 2; k++) {
      const r = 304 + k * 25
      const glint = g.createLinearGradient(-46, 0, 46, 0)
      glint.addColorStop(0, k ? '#00badb' : '#11ddf9')
      glint.addColorStop(1, k ? '#4efaff' : '#8cffff')
      g.fillStyle = glint
      g.beginPath()
      g.moveTo(-38, r)
      g.lineTo(45, r)
      g.lineTo(52, r + 26)
      g.lineTo(-45, r + 26)
      g.closePath()
      g.fill()
    }
  }
  const tex = new T.CanvasTexture(c)
  tex.colorSpace = T.SRGBColorSpace
  return tex
}
export function readyPortrait(model) {
  const { arms, elbows, wrists, neck, pivot } = model.userData.joints
  pivot.rotation.set(-0.085, -0.235, -0.095, 'YXZ')
  neck.rotation.set(0.03, 0.25, -0.033)
  arms[0].rotation.set(1.07, -0.09, -0.31, 'YXZ')
  elbows[0].rotation.set(0.86, -0.1, 0, 'YXZ')
  wrists[0].rotation.set(-0.13, -0.25, -0.27)
  arms[1].rotation.set(-0.68, 0, 0.93)
  elbows[1].rotation.x = 1.13
}
