// Adapt only the 3D drawing buffer. The HUD, aiming and touch coordinates stay in CSS pixels.
const caps = [680000, 1090000, 1900000]
const density = [0.94, 1.25, 1.6]
export function pixelBudget(quality, width, height, dpr) {
  return Math.min(Math.sqrt(caps[quality] / (width * height)), dpr, density[quality])
}
export function nextScale(quality, scale, ceiling, fps, width) {
  const max = Math.min(ceiling, scale)
  // Under sustained load, reduce work sooner. Avoid sacrificing fine detail on small displays.
  const floor = Math.min(ceiling, quality === 0 && width >= 800 ? 0.7 : 0.76)
  if (fps < 30) return Math.max(floor, max - (fps < 23 ? 0.18 : 0.11))
  if (fps > 51) return Math.min(ceiling, max + 0.065)
  return max
}
