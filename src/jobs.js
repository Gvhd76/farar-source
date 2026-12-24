export const route = [
  { x: 2, z: -65 },
  { x: 65, z: -80 },
  { x: 80, z: -12 },
  { x: 80, z: 68 },
  { x: 12, z: 80 },
  { x: 0, z: 13 },
]
export const quests = [
  {
    title: 'پیک فوری',
    reward: 65000,
    time: 130,
    description: 'بسته رو به بهار در کافه برسون. پیاده هم می‌تونی بری.',
  },
  {
    title: 'سرویس دربست',
    reward: 105000,
    time: 110,
    description: 'نیما رو با ماشین تا داروخانه ببر. کنار مقصد توقف کن.',
  },
  {
    title: 'دور محله',
    reward: 145000,
    time: 105,
    description: 'با ماشین یا موتور از شش دروازهٔ طلایی به‌ترتیب رد شو.',
  },
  {
    title: 'چالش نئون',
    reward: 85000,
    time: 55,
    description: 'سه پهپاد تمرینی کنار باشگاه رو با ضربه یا نشونه‌گیری دستی و شلیک خاموش کن.',
  },
]

// Saves may have been interrupted between the last checkpoint and the payout.
export function restoredMission(m) {
  if (!m || !Number.isInteger(m.id) || !quests[m.id] || !Number.isFinite(m.time) || m.time <= 0)
    return null
  const max = m.id === 2 ? route.length - 1 : m.id === 3 ? 2 : 0
  const step = Number.isInteger(m.step) ? Math.max(0, Math.min(max, m.step)) : 0
  const defeated =
    m.id === 3
      ? [
          ...new Set(Array.isArray(m.defeated) ? m.defeated.filter((id) => [0, 1, 2].includes(id)) : []),
        ].slice(0, step)
      : []
  while (defeated.length < step && m.id === 3)
    defeated.push([0, 1, 2].find((i) => !defeated.includes(i)))
  return { id: m.id, time: Math.min(m.time, quests[m.id].time), step, defeated }
}
