import { build } from 'esbuild'
import { chromium } from 'playwright-core'
import { mkdirSync } from 'node:fs'
import { strict as assert } from 'node:assert'
const dir = process.env.SHOTS || '../scratch/v120/'
mkdirSync(dir, { recursive: true })
const code = await build({
  stdin: {
    contents: `
import * as T from 'three'
import {character} from './src/models'
window.inspectCrowns=()=>{
const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true})
const world=new T.Scene(), camera=new T.OrthographicCamera(-1,1,1,-1,.1,9)
const tile=224
renderer.setSize(tile*7,tile*3)
document.body.appendChild(renderer.domElement)
renderer.setScissorTest(true)
const sun=new T.DirectionalLight(0xffdbac,2.4)
sun.position.set(-2,4,1)
world.add(new T.HemisphereLight(0xd6ecff,0xd4a893,1.98),sun)
const probes=[]
for(let j=0;j<3;j++){
 for(let i=0;i<7;i++){
 const npc=j===2
 const id=npc?i%6:i
 const unit=character(id,0,npc,npc&&i===6?'police':'')
 world.add(unit)
 unit.scale.setScalar(1)
 const size=id===6?.47:npc?.335:.246
 const center=new T.Vector3(0,id===6?1.99:1.829,.005)
 const eye=new T.Vector3(...(j===1?[.39,1,.97]:[0,1,.00001]))
 camera.left=camera.bottom=-size
 camera.right=camera.top=size
 camera.position.copy(center).add(eye)
 camera.lookAt(center)
 camera.updateProjectionMatrix()
 const xy=[i*tile,(2-j)*tile,tile,tile]
 renderer.setViewport(...xy)
 renderer.setScissor(...xy)
 renderer.setClearColor((i+j)%2?0x345268:0x263e52)
 renderer.render(world,camera)
 if(j!==1){
 const ray=new T.Raycaster()
 const hits=[]
 let misses=0
 const neck=unit.userData.joints.neck
 for(let x=-4;x<=4;x++)for(let z=-4;z<=4;z++){
 ray.set(new T.Vector3(x*.021+.0001,3,z*.021+.0002),new T.Vector3(0,-1,0))
 hits.length=0
 ray.intersectObject(neck||unit,true,hits)
 const hit=hits[0]
 if(!hit||hit.point.y<1.88||!hit.object.geometry.attributes.color)misses++
 }
 probes.push(misses)
 }
 world.remove(unit)
 }
}
return probes
}
`,
    resolveDir: process.cwd(),
  },
  bundle: true,
  format: 'iife',
  write: false,
})
const browser = await chromium.launch({
  executablePath: '/usr/bin/chromium',
  args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader'],
})
try {
  const page = await browser.newPage({ viewport: { width: 1568, height: 672 } })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
  })
  await page.setContent('<style>body{margin:0}</style>')
  await page.addScriptTag({ content: code.outputFiles[0].text })
  const result = await page.evaluate(() => window.inspectCrowns())
  await page.screenshot({ path: dir + 'hair.jpg', quality: 98 })
  console.log('Exposed samples out of 81 per model:', result)
  assert.deepEqual(errors, [])
  assert.deepEqual(result, Array(14).fill(0))
} finally {
  await browser.close()
}
