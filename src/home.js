import { playerHome } from './networkRoads'
import { state as S, outfits, toast, dist, num, icon } from './shared'

export { playerHome }
export const homeDoor = playerHome.door
// Free home food: the simplest way to refill health in the safe house.
export const homeRecipes = [
  { title: 'غذای خانگی', icon: 'Sandwich', hp: 100 },
  { title: 'سوپ و نان', icon: 'Coffee', hp: 35 },
  { title: 'کیک خانگی', icon: 'CakeSlice', hp: 20 },
]
export const atHome = (p, r = 3.2) => dist(p, homeDoor) < r
export function eatHome(i) {
  const dish = homeRecipes[i]
  if (!dish) return ''
  if (S.health >= 100) return 'جونت کامله'
  const hp = Math.min(dish.hp, 100 - S.health)
  S.health += hp
  return dish.title + ' خوردی • ' + num(hp) + ' جان اضافه شد'
}
export function wearHome(i) {
  if (!outfits[i]) return ''
  S.outfit = i
  if (!S.clothes.includes(i)) S.clothes.push(i)
  return outfits[i] + ' رو پوشیدی'
}
export function sleepHome() {
  S.day = 0
  S.hour = 7
  S.health = 100
  S.wanted = 0
  return 'تا صبح خوابیدی • ساعت ۷ صبح'
}
export function homeMenu(btn) {
  const foods = homeRecipes
    .map(
      ({ title, icon: img, hp }, j) =>
        '<button class="dish" data-act="house:eat:' +
        j +
        '" ' +
        (S.health >= 100 ? 'disabled' : '') +
        '><span>' +
        icon(img) +
        '</span><b>' +
        title +
        '</b><small>' +
        icon('Heart') +
        ' ' +
        num(hp) +
        ' جان</small></button>',
    )
    .join('')
  const wardrobe = outfits
    .map((name, j) =>
      btn(
        'house:wear:' + j,
        name,
        'Shirt',
        S.outfit === j ? 'gold' : '',
        S.outfit === j ? 'پوشیدی' : '',
      ),
    )
    .join('')
  return (
    '<div class="cafeStatus"><span>' +
    icon('Heart') +
    ' ' +
    num(S.health) +
    ' از ۱۰۰</span><strong>' +
    icon('Shield') +
    ' خانهٔ امن</strong></div>' +
    '<p class="cafeNote">اینجا پلیس و دشمن‌ها راه ندارن. هر کاری لازم داری انجام بده.</p>' +
    '<div class="dishes">' +
    foods +
    '</div>' +
    '<p class="cafeNote">لباس‌ها</p>' +
    '<div class="grid">' +
    wardrobe +
    '</div>' +
    '<div class="grid">' +
    btn('house:sleep', 'خوابیدن تا صبح', 'Moon', 'gold') +
    btn('house:save', 'ذخیرهٔ بازی', 'Check') +
    btn('house:exit', 'خروج از خانه', 'LogOut') +
    '</div>'
  )
}
