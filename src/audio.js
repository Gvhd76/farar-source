import { state } from './shared'
let ctx,
  bus,
  beat = 0,
  loading = false,
  channels = {}
const decoded = {}
let voices = 0
function meter(node) {
  voices++
  node.onended = () => {
    voices--
    node.disconnect()
  }
  return node
}
export function surfaceSound(type, distance = 0) {
  const gain = 0.31 / (1 + 0.075 * distance)
  if (type === 'brass') return tone(3740, 0.054, 0.034, 'sine', 2190)
  if (type === 'glass') {
    tone(2830, 0.12, gain * 0.45, 'sine', 1470)
    burst(4100, 0.15, gain, 'highpass')
  } else if (type === 'metal') {
    tone(1350, 0.122, gain * 0.69, 'triangle', 930)
    burst(3140, 0.064, gain, 'bandpass')
  } else burst(type === 'soil' ? 391 : type === 'road' ? 972 : 1700, 0.126, gain, 'bandpass')
}
export function footfall(soft, run) {
  burst(soft ? 477 : 1190, run ? 0.094 : 0.109, run ? 0.14 : 0.093, 'bandpass')
  tone(soft ? 66 : 109, 0.079, run ? 0.095 : 0.063, 'triangle', 43)
}
export function breathe() {
  burst(680, 0.39, 0.115, 'bandpass')
}

export function unlock() {
  if (!state.sound || !window.AudioContext) return
  if (!ctx) {
    try {
      ctx = new AudioContext()
    } catch {
      return
    }
    bus = ctx.createGain()
    bus.gain.value = 0.78
    const limit = ctx.createDynamicsCompressor()
    limit.threshold.value = -10
    limit.ratio.value = 5
    limit.attack.value = 0.003
    limit.release.value = 0.14
    bus.connect(limit).connect(ctx.destination)
    const siren = ctx.createOscillator(),
      gain = ctx.createGain()
    gain.gain.value = 0
    siren.setPeriodicWave(
      ctx.createPeriodicWave(new Float32Array(6), Float32Array.of(0, 1, 0.29, 0.16, 0.13, 0.06)),
    )
    siren.connect(gain).connect(bus)
    siren.start()
    channels.siren = { source: siren, gain }
    setInterval(() => {
      if (!state.music || !state.sound || document.hidden) return
      const seq = [293.66, 349, 440, 523, 440, 349, 329, 0, 293, 311, 392, 466, 440, 392, 349, 311]
      if (beat % 4 === 0) tone([73, 87, 98, 77][(beat / 4) % 4], 0.75, 0.15, 'triangle')
      if (seq[beat % 16]) tone(seq[beat % 16] / 2, 0.4, 0.06)
      beat++
    }, 285)
  }
  if (ctx.state === 'suspended' || ctx.state === 'interrupted') ctx.resume().catch(() => {})
  if (channels.motor || loading) return
  // The recorded sounds are fetched once, as raw PCM, so no mobile codec is needed.
  loading = true
  const inline = window.__fararSamples
  const source = inline
    ? Promise.resolve(
        Uint8Array.from(atob(inline), (c) => c.charCodeAt(0)).buffer,
      )
    : fetch('./samples.bin').then((r) => {
        if (!r.ok) throw new Error('samples')
        return r.arrayBuffer()
      })
  source
    .then((buf) => {
      const head = new DataView(buf).getUint32(0, true)
      const base = (4 + head + 3) & ~3
      const index = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, head)))
      for (const [name, [offset, length]] of Object.entries(index)) {
        const buffer = ctx.createBuffer(1, length / 2, 24000),
          data = buffer.getChannelData(0),
          pcm = new Int16Array(buf, base + offset, length / 2)
        for (let i = 0; i < data.length; i++) data[i] = pcm[i] / 32768
        decoded[name] = buffer
      }
      for (const name of ['motor', 'idle', 'road', 'brakes', 'skid']) {
        const source = ctx.createBufferSource(),
          gain = ctx.createGain(),
          filter = ctx.createBiquadFilter()
        source.buffer = decoded[name]
        source.loop = true
        filter.type = 'lowpass'
        filter.frequency.value = 9600
        gain.gain.value = 0
        source.connect(filter).connect(gain).connect(bus)
        source.start()
        channels[name] = { source, gain, filter }
      }
    })
    .catch(() => {
      loading = false
    })
}
export function tone(freq = 470, duration = 0.095, vol = 0.16, type = 'sine', end = freq) {
  if (!ctx || !state.sound || voices >= 24) return
  const o = meter(ctx.createOscillator()),
    g = ctx.createGain(),
    t = ctx.currentTime
  o.type = type
  o.frequency.value = freq
  o.frequency.exponentialRampToValueAtTime(end, t + duration)
  g.gain.setValueAtTime(0.001, t)
  g.gain.linearRampToValueAtTime(vol, t + 0.009)
  g.gain.exponentialRampToValueAtTime(0.0001, t + duration)
  o.connect(g)
  g.connect(bus)
  o.start()
  o.stop(t + duration + 0.01)
}
const unit = (x) => Math.max(0, Math.min(1, x))
export function drive(
  speed,
  bike = false,
  id,
  rpm = 0,
  throttle = false,
  braking = false,
  sliding = false,
  slip = 0,
  policeDistance = Infinity,
) {
  if (!ctx) return
  const now = ctx.currentTime,
    live = state.sound && speed !== null,
    v = Math.abs(speed || 0)
  function mix(name, volume, rate, cutoff = 9300) {
    if (!channels[name]) return
    const { gain, source, filter } = channels[name]
    gain.gain.setTargetAtTime(live ? volume : 0, now, volume ? 0.055 : 0.085)
    if (!live) return
    source.playbackRate.setTargetAtTime(rate, now, 0.081)
    filter.frequency.setTargetAtTime(cutoff, now, 0.085)
  }
  // Low-rev exhaust and a loaded engine recording overlap around the first shift.
  const motor = unit((rpm - 0.09) * 2.5),
    load = throttle ? 1 : 0.42
  const pitch = id === 4 ? 0.78 : id === 9 ? 1.46 : bike ? 1.28 : id === 0 ? 1.06 : 0.97
  mix(
    'idle',
    (0.154 + 0.069 * load) * (1 - 0.85 * motor),
    pitch * (0.76 + rpm * 1.65),
    610 + load * 1105,
  )
  mix(
    'motor',
    (0.14 + 0.27 * load) * (0.42 + motor * 0.58),
    pitch * (0.44 + rpm * 1.46 + (throttle ? 0.06 : 0)),
    1020 + rpm * 4100 + load * 1400,
  )
  mix('road', 0.237 * unit(v / 28), 0.69 + v * 0.025, 650 + v * 93)
  const drag = unit((v - 1.6) / 13),
    slide = unit(Math.abs(slip) * 1.57)
  mix('brakes', braking ? 0.39 * drag : 0, 0.74 + v * 0.016, 2560 + v * 76)
  mix(
    'skid',
    sliding ? (0.21 + slide * 0.41) * drag : braking ? 0.12 * drag : 0,
    0.68 + v * 0.009 + slide * 0.12 + 0.029 * Math.sin(now * 13.8),
    sliding ? 6650 : 1520,
  )
  const siren = channels.siren
  if (!siren) return
  siren.gain.gain.setTargetAtTime(state.sound ? 0.084 * unit((84 - policeDistance) / 63) : 0, now, 0.133)
  siren.source.frequency.setTargetAtTime(740 + 248 * Math.sin(now * 3.1), now, 0.041)
}
let noise
function burst(frequency, duration, volume, type) {
  if (!ctx || !state.sound || voices >= 24) return
  if (!noise) {
    noise = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.5), ctx.sampleRate)
    const data = noise.getChannelData(0)
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
  }
  const node = meter(ctx.createBufferSource()),
    filter = ctx.createBiquadFilter(),
    amp = ctx.createGain(),
    t = ctx.currentTime
  node.buffer = noise
  filter.type = type
  filter.frequency.value = frequency
  amp.gain.setValueAtTime(volume, t)
  amp.gain.exponentialRampToValueAtTime(0.0001, t + duration)
  node.connect(filter).connect(amp).connect(bus)
  node.start()
  node.stop(t + duration)
}
export function gunSound(id, volume = 1) {
  if (!ctx || !state.sound || voices >= 24) return
  const pitch = [1, 1, 1, 1.28, 0.82, 0.73][id] || 1
  id = [0, 1, 2, 1, 1, 2][id] ?? 0
  const shot = meter(ctx.createBufferSource()),
    amp = ctx.createGain()
  shot.buffer = decoded[['pistol', 'rifle', 'shotgun'][id]]
  if (!shot.buffer) return
  shot.playbackRate.value = pitch * (0.965 + Math.random() * 0.071)
  amp.gain.value = volume * [1.11, 0.94, 0.98][id]
  shot.connect(amp).connect(bus)
  // Short, filtered reflection from nearby facades. Keep rapid bursts quieter.
  const delay = ctx.createDelay(0.3),
    wall = ctx.createBiquadFilter(),
    tail = ctx.createGain()
  delay.delayTime.value = [0.081, 0.058, 0.103][id]
  wall.type = 'lowpass'
  wall.frequency.value = [1670, 1320, 1060][id]
  tail.gain.value = [0.17, 0.094, 0.2][id]
  amp.connect(delay).connect(wall).connect(tail).connect(bus)
  tone([119, 102, 83][id], [0.092, 0.069, 0.151][id], volume * [0.13, 0.078, 0.22][id], 'sine', 39)
  shot.start()
}
export function punchSound(kind) {
  if (kind === 'miss') return burst(1350, 0.122, 0.41, 'bandpass')
  if (kind === 'block') {
    burst(1410, 0.124, 0.85, 'bandpass')
    return tone(228, 0.119, 0.39, 'triangle', 115)
  }
  const heavy = kind === 'hook'
  burst(heavy ? 570 : 845, heavy ? 0.267 : 0.147, 1.42, 'lowpass')
  tone(heavy ? 119 : 161, heavy ? 0.21 : 0.128, 0.82, 'sine', 39)
}
export function mechanism(end) {
  burst(end ? 2950 : 1390, 0.088, 0.48, 'bandpass')
  burst(end ? 690 : 438, 0.126, 0.31, 'highpass')
}
export function crunch(strength) {
  burst(226, 0.41, strength * 1.35, 'lowpass')
  burst(1488, 0.21, strength * 0.76, 'bandpass')
  if (strength > 0.56) burst(5000, 0.43, strength * 0.32, 'highpass')
  tone(113, 0.225, strength * 0.34, 'triangle', 32)
}
