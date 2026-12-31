// Measure triangle counts and wheel positions for the rebuilt vehicles through models.js.
import { build } from 'esbuild'
const { outputFiles } = await build({
  stdin: { contents: "export * from './src/models.js'", resolveDir: process.cwd(), loader: 'js' },
  bundle: true,
  format: 'esm',
  write: false,
  platform: 'browser',
})
const m = await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].text).toString('base64'))
const tri = (o) => (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3
for (const id of [2, 3, 4, 7, 11, 5, 6, 9, 10]) {
  const car = m.automobile(id, 0xe8ecef, false, true)
  let player = 0
  car.traverse((o) => {
    if (o.geometry) player += tri(o)
  })
  const parked = m.automobile(id, 0xe8ecef)
  let pt = 0,
    ft = 0
  if (parked.children[0]) parked.children[0].traverse((o) => { if (o.geometry) pt += tri(o) })
  if (parked.children[2]) parked.children[2].traverse((o) => { if (o.geometry) ft += tri(o) })
  const wheels = car.userData.wheels
  const radii = car.children.filter((c) => c.userData?.radius).map((c) => +c.userData.radius.toFixed(3))
  console.log(
    id,
    'player', player,
    'traffic', pt,
    'far', ft,
    'wheels', wheels ? wheels.map((w) => [+w.hub.position.x.toFixed(3), +w.hub.position.y.toFixed(4), +w.hub.position.z.toFixed(3)]) : radii,
    'townCar', parked.userData.townCar,
  )
}
