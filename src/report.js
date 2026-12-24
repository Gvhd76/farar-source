// The photo stays in this browser. The checkpoint remains valid even when image storage is full.
export function restoreReport(raw) {
  const step = Number.isInteger(raw?.step) && raw.step >= 0 && raw.step <= 4 ? raw.step : 0
  return {
    step,
    impacts: Number.isInteger(raw?.impacts) ? Math.max(0, Math.min(3, raw.impacts)) : 0,
    helped: !!raw?.helped,
    edition: step === 4 && raw?.edition === 'neighbors' ? 'neighbors' : 'paper',
    peace: !!raw?.peace,
    closed: !!raw?.closed,
    earned: step === 4 && Number.isInteger(raw.earned) ? Math.min(36000, Math.max(0, raw.earned)) : 0,
  }
}
export function fare(q) {
  return 24000 + Math.max(0, 3 - q.impacts) * 3000
}
export function issue(q, c, edition) {
  if (q.step !== 3 || !['paper', 'neighbors'].includes(edition)) return 0
  q.step = 4
  q.edition = edition
  q.peace = c.ending === 'peace'
  q.closed = c.state === 'defeated'
  q.earned = fare(q) + (q.peace ? 3000 : 0)
  return q.earned
}
export function headline(q, c) {
  const close = q.step === 4 ? q.closed : c.state === 'defeated'
  const peace = q.step === 4 ? q.peace : c.ending === 'peace'
  return peace
    ? 'راز دفتر حساب حلقه فاش شد'
    : close
      ? 'آخرین ردّ خورشید روی دیوار غرب شهر'
      : 'حلقهٔ خورشید به غرب شهر رسید'
}
export function assignment(q, atKiosk, atScene, driving, bike, speed) {
  if (q.step === 4 || Math.abs(speed) > 1.65) return ''
  if (q.step === 0 && atKiosk) return driving && !bike ? 'سوار کردن سایه' : 'گفت‌وگو با سایه'
  if (q.step === 1 && atScene && driving && !bike) return 'توقف برای گزارش'
  if (q.step === 2 && atScene && !driving) return 'دوربین خبری'
  if (q.step === 3 && atScene && !driving) return 'تحویل عکس'
  return ''
}
