import { arms } from './arms'
import {
  people,
  icon,
  dist,
  state as S,
  num,
  save,
  toast,
  prices,
  cars,
  outfits,
  gear,
  isBike,
} from './shared'
import { tone } from './audio'
import { route, quests } from './jobs'
export { route }
export const menu = [
  { title: 'قهوه', icon: 'Coffee', hp: 12, price: 2500 },
  { title: 'کیک', icon: 'CakeSlice', hp: 25, price: 4500 },
  { title: 'ساندویچ', icon: 'Sandwich', hp: 50, price: 7500 },
]
export function commerce(ui, game) {
  const { modal, btn, close } = ui
  let active = -1
  const price = (n) => num(n) + ' تومان'
  const wallet = () => '<p>موجودی　<strong>' + price(S.wallet) + '</strong></p>'
  const item = (act, title, img, cost, cls = '') => btn(act, title, img, cls, cost)
  function open(i, repairOnly = false) {
    active = i
    const p = people[i]
    let html = wallet()
    let offer = (id) => {
      const q = quests[id]
      return (
        '<p><strong>' +
        q.title +
        '　•　' +
        num(q.time) +
        ' ثانیه</strong><br>' +
        q.description +
        '</p>' +
        item(
          'job:' + id,
          'قبول کار',
          id === 0 ? 'Package' : id === 1 ? 'Car' : id === 2 ? 'Flag' : 'Zap',
          '+ ' + price(q.reward),
          'gold',
        )
      )
    }
    switch (p.kind) {
      case 'jobs':
        html = '<p>سلام! امروز دو تا کار دارم. کدوم رو می‌بری؟</p>' + offer(0) + offer(1)
        break
      case 'race':
        html = item('cup', 'رقابت با آرین', 'Flag', 'دو مسیر تازه', 'gold') + offer(2)
        break
      case 'clothes':
        html += outfits
          .map((name, j) =>
            item(
              'wear:' + j,
              name,
              'Shirt',
              S.outfit === j ? 'پوشیدی' : S.clothes.includes(j) ? 'پوشیدن' : price(25000 * j),
              S.outfit === j ? 'gold' : '',
            ),
          )
          .join('')
        break
      case 'cars':
        if (game.showroom) return game.showroom()
        html += cars
          .map((name, j) =>
            item(
              'buycar:' + j,
              name,
              isBike(j) ? 'Motorbike' : 'Car',
              S.owned.includes(j) ? 'تحویل بگیر' : price(prices[j]),
              j === S.vehicle ? 'gold' : '',
            ),
          )
          .join('')
        break
      case 'arcade':
        html +=
          '<p>دکمهٔ نشونه رو بزن و روی تصویر بکش. برای شلیک، دکمهٔ شعله رو نگه دار.</p>' +
          gear
            .map((name, j) =>
              item(
                'arm:' + j,
                name + ' • ' + arms[j].tag,
                'Crosshair',
                S.weapon === j ? 'فعال' : S.arms.includes(j) ? 'انتخاب' : price(arms[j].cost),
                S.weapon === j ? 'gold' : '',
              ),
            )
            .join('') +
          (S.mission ? ongoing() : offer(3))
        break
      case 'fruit':
        html +=
          '<p>سبد میوه همراهت　<strong>' +
          num(S.cargo) +
          ' از ۵</strong><br>از جواد میوه بخر و برای کافهٔ بهار بیار.</p>' +
          item('fruit', 'خرید یک سبد', 'ShoppingBag', price(9000), 'gold') +
          btn('route:5', 'مسیر کافه', 'MapPin')
        break
      case 'market': {
        const food = menu
          .map(
            ({ title, icon: img, hp, price: cost }, j) =>
              '<button class="dish" data-act="eat:' +
              j +
              '" ' +
              (S.health >= 100 ? 'disabled' : '') +
              '>' +
              '<span>' +
              icon(img) +
              '</span><b>' +
              title +
              '</b><small>' +
              icon('Heart') +
              ' ' +
              num(hp) +
              ' جان</small><em>' +
              price(cost) +
              '</em></button>',
          )
          .join('')
        html =
          '<div class="cafeStatus"><span>' +
          icon('Heart') +
          ' ' +
          num(S.health) +
          ' از ۱۰۰</span><strong>' +
          price(S.wallet) +
          '</strong></div>' +
          '<div class="dishes">' +
          food +
          '</div>' +
          '<p class="cafeNote">' +
          (S.health >= 100
            ? 'جونت کامله. وقتی آسیب دیدی برگرد.'
            : 'با خرید هر خوراکی، همون‌جا جون می‌گیری.') +
          '</p><div class="trade">' +
          item('sell', 'فروش ' + num(S.cargo) + ' سبد میوه', 'ShoppingBag', price(18000 * S.cargo)) +
          btn('route:6', 'میوه‌فروشی', 'MapPin') +
          '</div>'
        break
      }
      case 'health':
        html += item('heal:100', 'درمان کامل', 'Heart', price(12000), 'gold')
        break
      case 'garage':
        html +=
          '<div class="workshop"><b>' +
          icon(isBike(S.vehicle) ? 'Motorbike' : 'Car') +
          cars[S.vehicle] +
          '</b><strong>سلامت ' +
          num(100 - S.damage) +
          '٪</strong><div><i style="width:' +
          (100 - S.damage) +
          '%"></i></div></div>' +
          (S.damage
            ? item('fix', 'تعمیر کامل تا ۱۰۰٪', 'Wrench', price(8000), 'gold')
            : '<p>وسیله کاملاً سالمه</p>') +
          (repairOnly || S.theft
            ? ''
            : '<p>تغییر رنگ ' +
              cars[S.vehicle] +
              '　•　' +
              price(15000) +
              '</p><div class="grid">' +
              ['سفید', 'آبی', 'قرمز', 'مشکی', 'زرد', 'یشمی']
                .map((name, j) =>
                  btn('paint:' + j, name, 'Palette', j === S.colors[S.vehicle] ? 'gold' : ''),
                )
                .join('') +
              '</div>')
        break
    }
    if (S.mission && [0, 4].includes(i)) html = ongoing()
    modal('store', i === 5 ? 'کافهٔ بهار' : p.name + ' • ' + p.place, html, i === 5 ? 'cafe' : '')
  }
  function ongoing() {
    const m = S.mission
    return (
      '<p>مأموریت فعال　<strong>' +
      quests[m.id].title +
      '</strong><br>' +
      quests[m.id].description +
      '</p>' +
      btn('back', 'ادامه مأموریت', 'Navigation', 'gold') +
      btn('cancel', 'لغو مأموریت', 'X')
    )
  }
  const commit = game.persist ?? save
  function spend(value, cb) {
    if (S.wallet < value) return toast('موجودی کافی نیست')
    S.wallet -= value
    cb()
    commit()
    tone(790, 0.28, 0.22)
  }
  function act(action, a) {
    const n = +a
    switch (action) {
      case 'wear':
        spend(S.clothes.includes(n) ? 0 : 25000 * n, () => {
          if (!S.clothes.includes(n)) S.clothes.push(n)
          S.outfit = n
          game.redress()
          close()
          toast(outfits[n] + ' رو پوشیدی')
        })
        break
      case 'buycar':
        if (!cars[n]) return
        if (
          game.preparePurchase &&
          (S.owned.includes(n) || S.wallet >= prices[n]) &&
          !game.preparePurchase()
        )
          return
        spend(S.owned.includes(n) ? 0 : prices[n], () => {
          if (!S.owned.includes(n)) S.owned.push(n)
          if (game.deliver) game.deliver(n)
          else {
            S.vehicle = n
            game.call()
            close()
          }
        })
        break
      case 'take':
      case 'arm':
        if (!arms[n]) return
        spend(S.arms.includes(n) ? 0 : arms[n].cost, () => {
          if (!S.arms.includes(n)) S.arms.push(n)
          S.weapon = n
          if (game.drawWeapon) game.drawWeapon(true)
          if (action === 'take') close()
          else open(active)
        })
        break
      case 'paint':
        if (S.theft) return toast('فقط وسیلهٔ شخصی رو می‌تونی رنگ کنی')
        if (S.colors[S.vehicle] !== n)
          spend(15000, () => {
            S.colors[S.vehicle] = n
            game.call()
            close()
          })
        break
      case 'fix':
        if (!S.damage) toast('وسیله سالمه')
        else
          spend(8000, () => {
            S.damage = 0
            close()
            toast(cars[S.vehicle] + ' تعمیر شد • سلامت ۱۰۰٪')
          })
        break
      case 'fruit':
        if (S.cargo >= 5) toast('ظرفیتت تکمیله')
        else
          spend(9000, () => {
            S.cargo++
            open(active)
          })
        break
      case 'sell':
        if (!S.cargo) toast('هیچ سبدی همراهت نیست')
        else
          spend(-18000 * S.cargo, () => {
            S.cargo = 0
            open(active)
          })
        break
      case 'eat': {
        if (active !== 5 || !menu[n]) return
        const dish = menu[n]
        if (S.health >= 100) return toast('جونت کامله')
        spend(dish.price, () => {
          const hp = Math.min(dish.hp, 100 - S.health)
          S.health += hp
          open(5)
          toast(dish.title + ' • ' + num(hp) + ' جان اضافه شد', 1450)
        })
        break
      }
      case 'heal':
        if (S.health >= 100) toast('سلامتی کامله')
        else
          spend(n === 15 ? 3500 : 12000, () => {
            S.health = Math.min(100, S.health + n)
            close()
            toast('سلامتی ' + num(S.health) + '٪')
          })
        break
      case 'job': {
        if (S.book.job) return toast('اول مأموریت داستان و گروه‌ها رو تمام یا لغو کن')
        if (S.mission || !quests[n]) return
        S.mission = { id: n, step: 0, time: quests[n].time, defeated: [] }
        game.startQuest(n)
        commit()
        close()
        toast(quests[n].description, 3900)
        break
      }
      case 'cancel':
        S.mission = null
        game.clearQuest()
        commit()
        close()
        toast('مأموریت لغو شد')
        break
    }
  }
  function update(dt, player, inCar, speed) {
    const m = S.mission
    if (!m) return
    m.time -= dt
    const q = quests[m.id],
      target = destination()
    if (m.time <= 0) {
      toast('زمان تموم شد. می‌تونی دوباره امتحان کنی')
    } else {
      if (m.id === 0 && dist(player, target) > 4.4) return
      if (
        m.id === 1 &&
        (!inCar || isBike(S.vehicle) || Math.abs(speed) > 1.9 || dist(player, target) > 8)
      )
        return
      if (m.id === 2) {
        if (!inCar || dist(player, target) > 7.56) return
        tone(740, 0.26, 0.23)
        m.step++
        if (m.step < route.length) return commit()
      }
      if (m.id === 3 && m.step < 3) return
      S.count++
      S.wallet += q.reward
      tone(490, 0.36, 0.33, 'sine', 990)
      toast(q.title + ' انجام شد!  +' + price(q.reward), 3700)
    }
    S.mission = null
    game.clearQuest()
    commit()
  }
  function destination() {
    const m = S.mission
    if (!m) return null
    if (m.id === 3 && game.nextDrone) return game.nextDrone() ?? people[3]
    return m.id === 2 ? route[m.step] : people[[5, 8, 4, 3][m.id]]
  }
  function objective() {
    const m = S.mission
    if (!m) return ''
    return (
      (m.id === 2
        ? 'دروازه ' + num(m.step + 1) + ' از ۶'
        : m.id === 3
          ? 'پهپاد ' + num(m.step) + ' از ۳'
          : destination().place) +
      ' • ' +
      num(Math.ceil(m.time)) +
      ' ثانیه'
    )
  }
  return { open, act, update, destination, objective, ongoing }
}
