import { build } from 'esbuild'
import { chromium } from 'playwright-core'
import { writeFileSync } from 'node:fs'
import { strict as assert } from 'node:assert'
const { outputFiles } = await build({
  stdin: {
    contents: `
import {state as s} from './src/shared'
import {drive,unlock,gunSound} from './src/audio'
s.sound=true;s.music=false
let ctx;const rate=24000
window.AudioContext=function(){return ctx=new OfflineAudioContext(1,rate*12,rate)}
window.preview=async()=>{
 unlock()
 const waits=[]
 function schedule(t,fn){waits.push(ctx.suspend(t).then(()=>{fn();return ctx.resume()}))}
 for(let i=0;i<120;i++){
 const t=(i+1)*.056
 schedule(t,()=>{
   const brake=t>4.65, drift=t>5.34
   const velocity=brake?Math.max(0,27-11*(t-4.65)):Math.max(0,t-.86)*7
   const rev=t<.86?.095:brake?.14:velocity<9?.1+velocity*.097:velocity<17?.55+(velocity-9)*.055:.6+(velocity-17)*.04
   drive(velocity,false,8,rev,t>.86&&!brake,brake,drift,drift?.7:0)
 })
 }
 schedule(6.78,()=>drive(null))
 schedule(7.46,()=>gunSound(0))
 for(let i=0;i<5;i++)schedule(8.7+i*.132,()=>gunSound(1))
 schedule(10.47,()=>gunSound(2))
 const rendered=await ctx.startRendering();await Promise.all(waits)
 const pcm=rendered.getChannelData(0)
 let result=''
 for(let i=0;i<pcm.length;i++){
  const n=Math.round(32767*Math.min(1,Math.max(-1,pcm[i])))
  result+=String.fromCharCode(n&255,n>>8&255)
 }
 return btoa(result)
}
`,
    resolveDir: process.cwd(),
  },
  bundle: true,
  format: 'iife',
  write: false,
})
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM || '/usr/bin/chromium' })
try {
  const p = await browser.newPage()
  await p.addScriptTag({ content: outputFiles[0].text })
  const data = Buffer.from(await p.evaluate(() => window.preview()), 'base64')
  const signal = new Int16Array(data.buffer, data.byteOffset, data.byteLength / 2)
  const rms = (a, b) =>
    Math.sqrt(
      signal.slice(a * 24000, b * 24000).reduce((sum, n) => sum + (n / 32768) ** 2, 0) /
        ((b - a) * 24000),
    )
  for (const section of [
    [0.25, 0.78],
    [2, 4.4],
    [4.8, 5.25],
    [5.55, 6.1],
    [7.46, 7.83],
    [8.7, 9.42],
    [10.48, 10.94],
  ]) {
    const value = rms(...section)
    console.log(section, value.toFixed(4))
    assert(value > 0.02 && value < 0.42)
  }
  assert(rms(7.29, 7.4) < 0.005)
  if (process.env.PCM) writeFileSync(process.env.PCM, data)
  console.log('PASS recording levels, idle, acceleration, brake, drift, mute and three guns')
} finally {
  await browser.close()
}
