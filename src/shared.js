import { restoreBook } from './casebook'
import { restoreCup } from './sprint'
import { restoreReport } from './report'
import { normalizeDents } from './impact'
import { restoreCircle } from './circle'
import { axes, landmarks } from './networkRoads'
import { arms as arsenal } from './arms'
import { vehicles, isBike } from './vehicles.js'
export { isBike }
import { restoredMission } from './jobs'
import {
  Play,
  Users,
  Copy,
  Settings,
  Volume2,
  VolumeX,
  Maximize,
  Minimize,
  Gamepad2,
  ChevronsLeft,
  ChevronLeft,
  X,
  Check,
  Pause,
  Car,
  Map,
  Footprints,
  Hand,
  ShoppingBag,
  Bike,
  House,
  MapPin,
  MessageCircle,
  Shirt,
  ArrowBigUp,
  ArrowBigDown,
  ArrowBigLeft,
  ArrowBigRight,
  Camera,
  Megaphone,
  LogOut,
  Sun,
  Moon,
  RotateCcw,
  Heart,
  Star,
  Zap,
  Package,
  Flag,
  Palette,
  Wrench,
  Navigation,
  UserRound,
  CircleParking,
  MoveUp,
  Coins,
  Crosshair,
  CakeSlice,
  Coffee,
  Sandwich,
  Motorbike,
  ArrowLeftRight,
  Flame,
  Shield,
  View,
} from 'lucide'
const icons = {
  Fist: [
    [
      'path',
      {
        d: 'M5 19 2 13V9a2 2 0 0 1 4 0V6a2 2 0 0 1 4 0V4a2 2 0 0 1 4 0v2a2 2 0 0 1 4 0v2a2 2 0 0 1 4 0v7l-4 5H6Zm1-9h7a2 2 0 0 1 0 4H9l-1 2M10 6v3m4-3v4m4-2v4M6 22h12',
      },
    ],
  ],
  Play,
  Users,
  Copy,
  Settings,
  Volume2,
  VolumeX,
  Maximize,
  Minimize,
  Gamepad2,
  ChevronsLeft,
  ChevronLeft,
  X,
  Check,
  Pause,
  Car,
  Map,
  Footprints,
  Hand,
  ShoppingBag,
  Bike,
  House,
  MapPin,
  MessageCircle,
  Shirt,
  ArrowBigUp,
  ArrowBigDown,
  ArrowBigLeft,
  ArrowBigRight,
  Camera,
  Megaphone,
  LogOut,
  Sun,
  Moon,
  RotateCcw,
  Heart,
  Star,
  Zap,
  Package,
  Flag,
  Palette,
  Wrench,
  Navigation,
  UserRound,
  CircleParking,
  MoveUp,
  Coins,
  Crosshair,
  CakeSlice,
  Coffee,
  Sandwich,
  Motorbike,
  ArrowLeftRight,
  Flame,
  Shield,
  View,
}
const svgCache = new globalThis.Map()
export function icon(name, cls = '') {
  const key = name + '|' + cls
  if (!svgCache.has(key)) svgCache.set(key, makeIcon(name, cls))
  return svgCache.get(key)
}
const makeIcon = (name, cls) =>
  name
    ? '<svg class="' +
      cls +
      '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      icons[name]
        .map(
          ([tag, attr]) =>
            '<' +
            tag +
            ' ' +
            Object.entries(attr)
              .map(([k, v]) => k + '="' + v + '"')
              .join(' ') +
            '/>',
        )
        .join('') +
      '</svg>'
    : ''
export const $ = (s) => document.querySelector(s)
const faDigits = new Intl.NumberFormat('fa-IR')
export const num = (n) => faDigits.format(Math.round(n))
export const streetHour = (s) => [s.hour, 12, 17.6, 22][s.day] ?? s.hour
export const names = ['آراد', 'سام', 'کیان', 'رها', 'نازنین', 'مهسا', 'آذرخش']
export const types = ['گنگ و خلاف', 'مردمی', 'رسمی و مثبت']
export const styles = [0x202633, 0x098887, 0x232e48, 0x108795, 0xe7d6a5, 0xd7b395, 0xffbb09]
export const outfits = ['لباس اصلی', 'کاپشن زرشکی', 'کت آبی', 'کاپشن زعفرانی', 'کت سفید']
export const dyes = [0, 0x9b1836, 0x1457bc, 0xffac20, 0xffeee0]
export const paints = [0xebece8, 0x237cc9, 0xc43237, 0x272b35, 0xfee248, 0x369c82]
export const cars = vehicles.map((v) => v.name)
export const prices = vehicles.map((v) => v.price)
export const gear = arsenal.map((a) => a.name)
export const roads = axes
export const people = [
  { x: 9, z: 17, name: 'نیما', place: 'پیک محله', kind: 'jobs', icon: 'Package' },
  { x: 10, z: 36, name: 'شیرین', place: 'بوتیک ترمه', kind: 'clothes', icon: 'Shirt' },
  { x: -10, z: 27, name: 'بهمن', place: 'نمایشگاه خودرو', kind: 'cars', icon: 'Car' },
  { x: -10, z: -19, name: 'یاس', place: 'باشگاه نئون', kind: 'arcade', icon: 'Zap' },
  { x: 10, z: -22, name: 'پوریا', place: 'مسابقه خیابانی', kind: 'race', icon: 'Flag' },
  { x: -70, z: 23, name: 'بهار', place: 'کافه بهار', kind: 'market', icon: 'Coffee' },
  { x: 70, z: -32, name: 'جواد', place: 'میوه‌فروشی', kind: 'fruit', icon: 'ShoppingBag' },
  { x: 90, z: 35, name: 'حمید', place: 'تعمیرگاه', kind: 'garage', icon: 'Wrench' },
  { x: -90, z: -35, name: 'مهتاب', place: 'بیمارستان مهر و داروخانه', kind: 'health', icon: 'Heart' },
]
export const poiColor = (i) => ([0, 4].includes(i) ? '#ffc024' : '#32e8d2')
export const clamp = (n, min, max) => Math.max(min, Math.min(max, n))
export const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z)
export const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a))
export const mixAngle = (a, b, t) => a + wrap(b - a) * t
// Validate fields independently so one broken checkpoint never costs the player their purchases.
export function restoreState(data) {
  const raw = data && typeof data === 'object' ? data : {}
  const integer = (n, max, fallback = 0) => (Number.isInteger(n) && n >= 0 && n <= max ? n : fallback)
  const items = (list, max) => [
    ...new Set([0, ...(Array.isArray(list) ? list.map((n) => integer(n, max)) : [])]),
  ]
  const position = (p) =>
    p && Number.isFinite(p.x) && Number.isFinite(p.z) && Math.abs(p.x) <= 256 && Math.abs(p.z) <= 256
  const owned = items(raw.owned, cars.length - 1),
    clothes = items(raw.clothes, outfits.length - 1),
    arms = items(raw.arms, gear.length - 1)
  if (!owned.includes(6)) owned.push(6)
  const theft =
    raw.theft &&
    Number.isInteger(raw.vehicle) &&
    vehicles[raw.vehicle] &&
    !isBike(raw.vehicle) &&
    owned.includes(raw.theft.original)
      ? {
          original: raw.theft.original,
          paint: integer(raw.theft.paint, paints.length - 1),
          damage: integer(raw.theft.damage, 100),
          dents: normalizeDents(raw.theft.dents),
        }
      : null
  const vehicle = theft || owned.includes(raw.vehicle) ? raw.vehicle : 0
  const car = position(raw.car)
    ? { x: raw.car.x, z: raw.car.z, yaw: Number.isFinite(raw.car.yaw) ? wrap(raw.car.yaw) : 0 }
    : null
  const riding = !!car && raw.riding === true
  const pos = riding ? car : position(raw) ? raw : { x: 10, z: 25 }
  return {
    cup: restoreCup(raw.cup),
    circle: restoreCircle(raw.circle),
    report: restoreReport(raw.report),
    rounds: arsenal.map((a, i) => integer(raw.rounds?.[i], a.capacity, a.capacity)),
    avatar: integer(raw.avatar, names.length - 1),
    outfit: clothes.includes(raw.outfit) ? raw.outfit : 0,
    clothes,
    owned,
    vehicle,
    theft,
    shahin: {
      encounters: integer(raw.shahin?.encounters, 999),
      victories: integer(raw.shahin?.victories, 999),
      escapes: integer(raw.shahin?.escapes, 999),
      rest: integer(raw.shahin?.rest, 260, 84),
      last: integer(raw.shahin?.last, 8, 0),
    },
    lastBike: isBike(vehicle)
      ? vehicle
      : owned.includes(raw.lastBike) && isBike(raw.lastBike)
        ? raw.lastBike
        : 6,
    lastCar:
      !theft && !isBike(vehicle)
        ? vehicle
        : owned.includes(raw.lastCar) && !isBike(raw.lastCar)
          ? raw.lastCar
          : 0,
    colors: vehicles.map((v, i) => integer(raw.colors?.[i], paints.length - 1, v.paint)),
    wallet: integer(raw.wallet, Number.MAX_SAFE_INTEGER, 55000),
    health: integer(raw.health, 100, 100) || 100,
    drawn: raw.drawn === true,
    weapon: arms.includes(raw.weapon) ? raw.weapon : 0,
    arms,
    cargo: integer(raw.cargo, 5),
    count: integer(raw.count, Number.MAX_SAFE_INTEGER),
    quality: integer(raw.quality, 2, 1),
    driveView: integer(raw.driveView, 3),
    steerRate: integer(raw.steerRate, 2, 1),
    autoFire: raw.autoFire !== false,
    stabilizer: raw.stabilizer === true,
    shakeLevel: integer(raw.shakeLevel, 2, 1),
    lookRate: integer(raw.lookRate, 2, 1),
    aimRate: integer(raw.aimRate, 2, 1),
    sound: raw.sound !== false,
    music: raw.music !== false,
    weather: integer(raw.weather, 2),
    day: integer(raw.day, 3),
    hour: Number.isFinite(raw.hour) && raw.hour >= 0 && raw.hour < 24 ? raw.hour : 15.7,
    x: pos.x,
    z: pos.z,
    heading: riding ? car.yaw : Number.isFinite(raw.heading) ? wrap(raw.heading) : 0,
    started: raw.started === true,
    car,
    riding,
    wanted: integer(raw.wanted, 6),
    bounty: raw.bounty === true || raw.wanted === 6,
    book: restoreBook(raw.book),
    mission: restoredMission(raw.mission),
    tracked: integer(
      raw.tracked,
      people.length + landmarks.length - 1,
      raw.tracked === -1 || raw.count ? -1 : 0,
    ),
    dentsByVehicle: cars.map((_, i) => normalizeDents(raw.dentsByVehicle?.[i])),
    get dents() {
      return this.theft ? (this.theft.dents ??= []) : this.dentsByVehicle[this.vehicle]
    },
    damageByVehicle: cars.map((_, i) =>
      integer(raw.damageByVehicle?.[i], 100, i === vehicle ? integer(raw.damage, 100) : 0),
    ),
    get damage() {
      return this.theft ? this.theft.damage : this.damageByVehicle[this.vehicle]
    },
    set damage(value) {
      if (!value) this.dents.length = 0
      if (this.theft) this.theft.damage = clamp(value, 0, 100)
      else this.damageByVehicle[this.vehicle] = clamp(value, 0, 100)
    },
  }
}
function loadGame() {
  for (const key of ['farar1', 'farar1-backup']) {
    try {
      const data = JSON.parse(localStorage.getItem(key))
      if (data && typeof data === 'object' && !Array.isArray(data)) return data
    } catch {}
  }
}
export const state = restoreState(loadGame() ?? { vehicle: 11, owned: [0, 11], hour: 17.6 })
let warned = false
export function save() {
  try {
    const json = JSON.stringify(state)
    localStorage.setItem('farar1', json)
    try {
      localStorage.setItem('farar1-backup', json)
    } catch {}
  } catch {
    if (!warned) {
      warned = true
      toast('ذخیره روی این مرورگر ممکن نیست. پیشرفت فعلاً فقط در همین صفحه می‌مونه.', 4500)
    }
  }
}
let toastId
export function toast(msg, ms = 2600) {
  clearTimeout(toastId)
  $('#toast').textContent = msg
  $('#toast').hidden = false
  toastId = setTimeout(() => ($('#toast').hidden = true), ms)
}
