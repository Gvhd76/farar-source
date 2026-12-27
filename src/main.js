import heroImage from './sunrise.jpg'
document.documentElement.style.setProperty('--sunrise', 'url(' + heroImage + ')')
import { social } from './social'
import { L } from './socialText'
import { rooftop } from './rooftop'
import { crew } from './room'
import { friends } from './friends'
import { $, state as S, save, icon, num, names, types, toast, isBike } from './shared'
import { tone, unlock } from './audio'
let game,
  chosen = S.avatar,
  page = '',
  loading = false
const publicLink = document.querySelector('link[rel=canonical]')?.href
const home = $('#home'),
  panel = $('#panel'),
  overlay = $('#overlay')
const entry = (name, text, main = false) =>
  icon(name) + '<span>' + text + '</span>' + icon(main ? 'ChevronsLeft' : 'ChevronLeft', 'end')
function refresh() {
  $('#sound').innerHTML = icon(S.sound ? 'Volume2' : 'VolumeX')
  $('#expand').innerHTML = icon(document.fullscreenElement ? 'Minimize' : 'Maximize')
  $('#start').innerHTML = entry('Play', L.street)
}
refresh()
$('#socialHome').innerHTML = entry('Flag', L.title, true)
$('#socialHome').onclick = social(enterLandscape)
$('#pick').innerHTML = entry('Users', 'انتخاب شخصیت')
$('#prefs').innerHTML = entry('Settings', 'تنظیمات')
$('#help').insertAdjacentHTML('afterbegin', icon('Gamepad2'))
$('#quickCup').insertAdjacentHTML('afterbegin', icon('Flag'))
$('#pause').innerHTML = icon('Pause')
$('#onlineHome').innerHTML = icon('Users') + L.crew
$('#quickRoof').insertAdjacentHTML('afterbegin', icon('Crosshair'))
const roofAction = rooftop({ modal, btn, close, enterLandscape })
const team = friends({ modal, btn, play, close, enterLandscape })
$('#specks').innerHTML = Array.from(
  { length: 34 },
  () =>
    '<i style="left:' +
    Math.random() * 100 +
    '%;bottom:' +
    Math.random() * 46 +
    '%;animation-delay:-' +
    Math.random() * 10 +
    's"></i>',
).join('')
document.addEventListener('fullscreenchange', refresh)
document.addEventListener('pointerdown', unlock)
document.addEventListener('visibilitychange', () => {
  if (!document.hidden && S.sound) unlock()
  if (document.hidden && home.hidden && overlay.hidden && $('#social').hidden) show('pause')
})
export function btn(act, label, img = '', cls = '', price = '') {
  return (
    '<button class="flat ' +
    cls +
    '" data-act="' +
    act +
    '">' +
    icon(img) +
    label +
    (price ? '<em>' + price + '</em>' : '') +
    '</button>'
  )
}
function tabs(key, values) {
  return (
    '<div class="tabs">' +
    values
      .map(
        (name, i) =>
          '<button data-act="set:' +
          key +
          ':' +
          i +
          '" class="' +
          (+S[key] === i ? 'on' : '') +
          '">' +
          name +
          '</button>',
      )
      .join('') +
    '</div>'
  )
}
export function close() {
  game?.unmountGarage()
  overlay.hidden = true
  page = ''
  if (home.hidden) game?.resume()
}
export function modal(id, title, content, cls = '') {
  game?.unmountGarage()
  $('#toast').hidden = true
  page = id
  game?.pause()
  overlay.hidden = false
  panel.className = cls
  panel.innerHTML =
    '<header><div class="panelTitle">' +
    title +
    '</div><button class="circle" data-act="back" aria-label="بازگشت">' +
    icon('X') +
    '</button></header>' +
    content
  panel.scrollTop = 0
}
function show(id) {
  switch (id) {
    case 'pick':
      chosen = S.avatar
    case 'characters':
      modal(
        'pick',
        'انتخاب شخصیت',
        '<div class="choices">' +
          names
            .map(
              (name, i) =>
                '<button class="person ' +
                (chosen === i ? 'chosen' : '') +
                '" data-act="choose:' +
                i +
                '"><span class="face" style="--pos:' +
                (i % 3) * 50 +
                '% ' +
                (i > 2 ? 100 : 0) +
                '%"></span><div>' +
                name +
                '<small>' +
                (i === 6 ? 'جدید' : types[i % 3]) +
                '</small></div>' +
                (i === chosen ? icon('Check') : '') +
                '</button>',
            )
            .join('') +
          '</div><div id="confirmPick">' +
          btn('confirm', 'ورود به شهر با ' + names[chosen], 'Play', 'gold') +
          '</div>',
        'chooser',
      )
      break
    case 'prefs':
      modal(
        id,
        'تنظیمات',
        [
          ['کیفیت تصویر', 'quality', ['سبک', 'متعادل', 'بالا']],
          ['حساسیت فرمان', 'steerRate', ['نرم', 'معمولی', 'سریع']],
          ['حساسیت نشانه', 'aimRate', ['دقیق', 'معمولی', 'سریع']],
          ['حساسیت دوربین', 'lookRate', ['کم', 'معمولی', 'زیاد']],
          ['لرزش دوربین', 'shakeLevel', ['خاموش', 'ملایم', 'کامل']],
          ['کمک نشانه • کاهش لگد', 'stabilizer', ['خاموش', 'روشن']],
          ['شلیک خودکار به مهاجم', 'autoFire', ['خاموش', 'روشن']],
          ['صدا', 'sound', ['خاموش', 'روشن']],
          ['موسیقی', 'music', ['خاموش', 'روشن']],
          ['زمان', 'day', ['خودکار', 'روز', 'غروب', 'شب']],
          ['هوا', 'weather', ['خودکار', 'صاف', 'بارانی']],
        ]
          .map(([label, key, values]) => '<div class="row">' + label + tabs(key, values) + '</div>')
          .join('') +
          '<div class="grid">' +
          btn('screen', 'تمام‌صفحه', 'Maximize') +
          btn('online', crew.active ? 'اتاق دوستان' : 'بازی گروهی', 'Users') +
          (publicLink ? btn('copyGame', 'کپی لینک بازی', 'Copy') : '') +
          '</div>',
      )
      break
    case 'help':
      modal(
        id,
        'راهنمای بازی',
        '<p><strong>' +
          L.title +
          '</strong>　' +
          L.movement +
          ' ' +
          L.help +
          '</p>' +
          '<p><strong>مبارزه</strong>　از صفحهٔ اصلی با آرین یا از گفت‌وگوی اتاق با دو تا چهار نفر بازی کن. اولی که وارد مبارزه می‌شه شروع رو می‌زنه. هدف رو لمس کن و شلیک رو نگه دار. روی کامپیوتر با ماوس نشونه بگیر، با فاصله شلیک کن و با WASD حرکت کن و با Q و E بچرخ. G دفاع، V تعویض سلاح و R خشاب‌گذاریه.</p>' +
          '<p><strong>بوکس</strong>　مشت را پشت سر هم بزن یا نگه دار تا چپ، راست، هوک و ضربهٔ سنگین اجرا شود. برای هوک جهت‌دار به چپ یا راست حرکت کن و مشت بزن. برای مشت سنگین به عقب حرکت کن و مشت بزن. سپر و مشت با هم آپرکات می‌زنند. برای جاخالی سپر را بگیر و دسته را به پهلو بکش، سپس ضدحمله بزن. روی کیبورد Q برای مشت و G برای دفاع است.</p>' +
          '<p><strong>آذرخش</strong>　از «انتخاب شخصیت» وارد شو. در منوی توقف، «چهره و سلاح» رو بزن و مدل رو با کشیدن انگشت بچرخون.</p><p><strong>خانه و کارگاه نقاب</strong>　از روی نقشه کنار باشگاه نئون پیداش کن. دلقک از ساعت ۱۹ تا ۶ دنبال رهگذرها و تو می‌افته. روزها کنار میز نقاب‌سازی کار می‌کنه.</p><p><strong>خانهٔ من</strong>　نزدیک نقطهٔ شروع، پشت خط عابر روی پیاده‌روی غربی، خانه‌ای با تابلوی «خانهٔ من» و نشان سبز روی نقشه است. کنار در «ورود به خانه» را بزن. داخل خانه پلیس و دشمن‌ها راه ندارن؛ می‌تونی غذا بخوری، لباس عوض کنی، تا صبح بخوابی و بازی رو ذخیره کنی.</p><p><strong>بازی گروهی</strong>　از صفحهٔ اصلی یا منوی توقف اتاق بساز و لینک دعوت رو برای دوستات بفرست. برای چت، روی دکمهٔ زیر نقشه بزن. برای کامل کردن سه قرار، دو نفر باید هم‌زمان داخل محدودهٔ بنفش باشن. در چت اسم هر نفر رو لمس کن تا پیام‌هاش بی‌صدا بشه.</p><p><strong>داستان و گروه‌ها</strong>　از منوی توقف، پروندهٔ ماسک خندان رو باز کن. در همین بخش برای گروه‌ها مسیر بگیر، کنارشون پیاده شو و کار قبول کن. گروه‌ها با حملهٔ تو وارد درگیری می‌شن. با رسیدن به شش ستاره جایزه‌بگیرها توی هر محله با دیدنت حمله می‌کنن. این قرارداد حتی بعد از بیمارستان و خروج از بازی باقی می‌مونه.</p><p><strong>شهر</strong>　روی نقشه بزن و از فهرست مقصد «میدان سپهر» یا «پل آبی» رو انتخاب کن. با کشیدن فهرست، بقیهٔ مغازه‌ها رو می‌بینی.</p><p><strong>سرقت</strong>　کنار ماشین پارک‌شده یا خودروی متوقف، «سرقت» رو بزن. پلیس با خودرو به سمتت میاد. وسیلهٔ دزدی موقته و با فراخوان وسیلهٔ خودت از دستش می‌دی.</p><p><strong>گزارش سایه</strong>　از منوی توقف مسیر دکه رو بگیر. با ماشین جلوی دکه توقف کن و سایه رو سوار کن. کنار دیوار خورشید از ماشین پیاده شو. دوربین خبری رو بزن و نشان روی دیوار رو داخل کادر بگیر. عکس رو در روزنامه ببین.</p><p><strong>مهراد</strong>　از منوی توقف «حلقهٔ خورشید» رو باز کن. مسیر مهراد رو بگیر و پیاده به نشان خورشید توی بوستان نزدیک شو. می‌تونی کمکش کنی، جمعش رو به هم بزنی یا پروندهٔ «صفحهٔ گمشده» رو دنبال کنی. برای رسید و صفحه، با دست خالی سراغ مانی و لاله برو. با سه سرنخ به بوستان برگرد.</p><p><strong>شاهین</strong>　شاهین فقط بعد از دعوت به رویارویی گروهش رو جمع می‌کنه. برای شروع از منوی توقف «پروندهٔ شاهین» رو باز کن. نقطه‌های صورتی روی نقشه افرادشن و «ش» طلایی خودشه.</p><p><strong>شروع کار</strong>　به نیما، کنار علامت زرد، نزدیک شو و «گفت‌وگو» رو بزن. برای انتخاب مقصد روی نقشه بزن. از سبزها خرید کن و از زردها کار بگیر.</p><p><strong>پیاده</strong>　با اهرم سمت چپ حرکت کن و سمت راست صفحه رو بکش تا دوربین بچرخه. برای دویدن دکمهٔ ردپا رو نگه دار. با دکمهٔ سمت راست سوار وسیلهٔ نزدیک شو. سمت چپ، کنار اهرم، با یک لمس بین ماشین و موتور جابه‌جا شو.</p><p><strong>رانندگی</strong>　با فلش‌ها فرمان بده و گاز بگیر. می‌تونی انگشتت رو از روی یک جهت به جهت دیگه یا از گاز روی ترمز بکشی. حساسیت فرمان و نشونه رو توی تنظیمات تغییر بده. با فلش پایین ترمز کن و برای دنده عقب نگهش دار. برای سر خوردن، سرعت رو بالای ۴۰ کیلومتر بر ساعت ببر، فرمون بده و دکمهٔ P رو نگه دار. با رها کردنش چرخ‌ها دوباره به زمین می‌چسبن. دکمهٔ دوربین رو بزن تا از پشت فرمان جاده رو ببینی. لمس‌های بعدی دوربین رو به نمای دور، نزدیک و معمولی می‌برن. برای نگاه به عقب، دکمهٔ کادر کنار دوربین رو نگه دار. توی بارون زودتر ترمز کن. برف‌پاک‌کن خودش روشن می‌شه. از منوی توقف یا پیش بهمن وارد نمایشگاه شو و ۶۰ ثانیه رایگان تست کن.</p><p><strong>آسیب و تعمیر</strong>　تصادف فقط از سلامت وسیله کم می‌کنه. برای مسیریابی به تعمیرگاه روی درصد سلامت وسیله بزن. کنار حمید توقف کن و «تعمیرگاه» رو بزن تا با ۸٬۰۰۰ تومان وسیله کاملاً تعمیر بشه.</p><p><strong>سلاح</strong>　از روی اسم سلاح می‌تونی مسلح بشی یا سلاح رو غلاف کنی. با دو فلش کنارش سلاح رو عوض کن. موقع حمل سلاح نقطهٔ وسط صفحه نشونهٔ شلیک آزاده. دکمهٔ فیروزه‌ای، نشونهٔ دقیق رو باز می‌کنه. اگر مهاجمی که بهت حمله کرده زیر نشونه باشه سلاح خودکار شلیک می‌کنه. انگشتت رو روی صفحه یا دکمهٔ نشونه بکش تا هدف بگیری. با لمس تعداد تیرها خشاب رو عوض کن. شاتگان دونه‌دونه پر می‌شه. برای قطع بارگذاری و استفاده از تیرهای آماده، دکمهٔ شلیک رو بزن. دکمهٔ نارنجی با علامت شعله برای شلیکه. برای مشت، دکمهٔ دست رو چند بار بزن یا نگه دار. ضربهٔ سوم هوک قوی‌تریه. وقتی حریف نزدیکت مشت می‌زنه، رو به حریف سپر رو نگه دار، بعد ضدحمله کن. برای امتحان کردنش از منوی توقف «تمرین مشت» رو انتخاب کن. با تمام شدن جونت، در بیمارستان مهر درمان می‌شی. هزینه حداکثر ۱۰٬۰۰۰ تومانه.</p><p><strong>خرید</strong>　برای انتخاب و خرید تفنگ از منوی توقف به اسلحه‌خانه برو یا به باشگاه نئون سر بزن. برای دیدن چهره و حالت مسلح از منوی توقف «چهره و سلاح» رو بزن. خوراکی‌های کافه سلامتی رو بیشتر می‌کنن.</p><p><strong>شهر</strong>　میوه بخر و به کافه بفروش. توی باشگاه نئون با پهپادها مسابقه بده. شلیک توی خیابون باعث تعقیب پلیس می‌شه. از دید پلیس خارج شو و تا پایان شمارش پنهان بمون. دایرهٔ زرد آخرین نقطه‌ایه که پلیس تو رو دیده.</p><p><strong>صفحه‌کلید</strong>　حرکت با جهت‌ها یا WASD، تعامل E، ماشین F، پرش یا ترمز دستی Space، دویدن Shift، مشت Q، دفاع G، نشانه‌گیری T، شلیک J، پر کردن خشاب L، تعویض سلاح V، مسلح شدن R، انتخاب سلاح ۱ تا ۶، تعویض ماشین و موتور B، بوق H، دوربین C، نگاه به عقب با نگه داشتن U، نقشه M و توقف Esc.</p>' +
          btn('back', 'متوجه شدم', 'Check', 'gold'),
      )
      break
    case 'pause':
      if (game?.inSpar()) {
        modal(
          'pause',
          'تمرین مشت',
          btn('back', 'ادامهٔ تمرین', 'Play', 'gold') +
            btn('finishSpar', 'پایان تمرین و برگشت به شهر', 'LogOut'),
        )
        break
      }
      if (game?.inCup()) {
        modal(
          'pause',
          'رقابت با آرین',
          btn('back', 'ادامهٔ مسابقه', 'Play', 'gold') +
            btn('restartCup', 'شروع دوباره', 'RotateCcw') +
            btn('finishTrial', 'انصراف و برگشت به شهر', 'LogOut'),
        )
        break
      }
      if (game?.inTrial()) {
        modal(
          'pause',
          'رانندگی آزمایشی',
          btn('back', 'ادامهٔ تست', 'Play', 'gold') +
            btn('finishTrial', 'پایان تست و برگشت به نمایشگاه', 'LogOut'),
        )
        break
      }
      modal(
        id,
        'توقف بازی',
        btn('back', 'ادامه بازی', 'Play', 'gold') +
          '<p>' +
          names[S.avatar] +
          ' • ' +
          num(S.count) +
          ' مأموریت انجام شده' +
          (crew.active ? ' • ' + num(crew.group.size + 1) + ' نفر در اتاق' : '') +
          '</p><div class="grid">' +
          [
            ['chapters', S.book.job ? 'ادامهٔ مأموریت' : 'داستان و گروه‌ها', 'Moon', 'caseLink'],
            ['online', crew.active ? 'اتاق دوستان' : 'بازی گروهی', 'Users', 'crewLink'],
            ['roof', 'مبارزه', 'Crosshair', 'duelEntry'],
            ['cup', 'رقابت با آرین', 'Flag', 'cupLink'],
            ['studio:face', 'چهره و سلاح', 'UserRound'],
            ['studio:arms', 'اسلحه‌خانه', 'Crosshair'],
            ['garage', 'نمایشگاه', 'Car'],
            ['spar', 'تمرین مشت', 'Shield'],
            ['shahin', 'پروندهٔ شاهین', 'Flame'],
            ['mehrad', 'حلقهٔ خورشید', 'Sun'],
            ['press', 'گزارش سایه', 'Camera'],
            ['map', 'نقشه', 'Map'],
            ['route:2', 'مسیر نمایشگاه', 'MapPin'],
            ['call', 'فراخوان وسیله', isBike(S.vehicle) ? 'Motorbike' : 'Car'],
            [
              'swap',
              isBike(S.vehicle) ? 'سوار ماشین شو' : 'سوار موتور شو',
              isBike(S.vehicle) ? 'Car' : 'Motorbike',
            ],
            ['route:5', 'مسیر کافه', 'Coffee'],
            ['pick', 'شخصیت', 'UserRound'],
            ...(publicLink ? [['copyGame', 'کپی لینک بازی', 'Copy']] : []),
            ['prefs', 'تنظیمات', 'Settings'],
            ['help', 'راهنما', 'Gamepad2'],
            ['credits', 'سازندگان صدا', 'Volume2'],
            ['rescue', 'بازگشت به میدان', 'RotateCcw'],
            ['home', 'منوی اصلی', 'House'],
          ]
            .map((a) => btn(...a))
            .join('') +
          '</div>',
      )
      break
  }
}
async function play(event = false) {
  if (loading) return
  loading = true
  // Request fullscreen in the tap handler, before the asynchronous world load.
  if (!home.hidden && matchMedia('(pointer: coarse)').matches) enterLandscape()
  try {
    if (!game) {
      modal(
        'load',
        'فرار از واقعیت',
        '<p>در حال آماده‌سازی خیابان‌های تهران…</p><div class="loader"></div>',
      )
      await new Promise((resolve) => setTimeout(resolve, 60))
      const { createGame } = await import('./game')
      game = await createGame({
        modal,
        btn,
        close,
        show,
      })
    }
    await game.enter()
    home.hidden = true
    $('#world').hidden = false
    $('#hud').hidden = false
    S.started = true
    save()
    close()
    if (event) game.act('cup')
  } catch (err) {
    console.error(err)
    let webgl = /webgl|context/i.test(String(err?.message || ''))
    if (!webgl) {
      try {
        const probe = document.createElement('canvas')
        webgl = !(probe.getContext('webgl2') || probe.getContext('webgl'))
      } catch {
        webgl = true
      }
    }
    modal(
      'err',
      'خطا در اجرای بازی',
      '<p>' +
        (webgl
          ? 'راه‌اندازی نمای سه‌بعدی (WebGL) ممکن نشد. Chrome را به‌روز کن یا سخت‌افزار گرافیکی را فعال کن و دوباره تلاش کن.'
          : 'بارگذاری شهر کامل نشد. اینترنت و فضای ذخیره‌سازی مرورگر را بررسی کن و دوباره تلاش کن.') +
        '</p>' +
        btn('reload', 'بارگذاری دوباره', 'RotateCcw'),
    )
  }
  loading = false
}
async function enterLandscape(manual = false) {
  if (!document.fullscreenElement) {
    try {
      await document.documentElement.requestFullscreen({ navigationUI: 'hide' })
    } catch {
      if (manual) toast('این مرورگر تمام‌صفحه رو نپذیرفت. بازی همچنان افقیه.')
    }
  }
  // Browsers without the orientation API keep the rotated landscape stage.
  try {
    await screen.orientation?.lock?.('landscape')
  } catch {}
}
async function fullscreen() {
  if (!document.fullscreenElement) return enterLandscape(true)
  try {
    screen.orientation?.unlock?.()
  } catch {}
  await document.exitFullscreen().catch(() => {})
}
async function copyGame() {
  if (!publicLink) return
  try {
    await navigator.clipboard.writeText(publicLink)
    toast('لینک بازی کپی شد')
  } catch {
    modal(
      'share',
      'لینک بازی',
      '<p>برای فرستادن بازی به دوستات، این آدرس رو کپی کن.</p><input id="publicAddress" dir="ltr" aria-label="لینک بازی" readonly>',
    )
    const input = $('#publicAddress')
    input.value = publicLink
    input.onfocus = () => input.select()
    input.onclick = () => input.select()
    input.focus()
    input.select()
  }
}
function act(value) {
  if (loading || team.busy()) return
  const [action, a, b] = value.split(':')
  tone()
  if (roofAction(action)) return
  if (team.actions(action, a)) return
  switch (action) {
    case 'copyGame':
      return copyGame()
    case 'credits':
      return modal(
        'credits',
        'صداهای بازی',
        '<p>ضبط‌ها برای بازی کوتاه، ترکیب، فیلتر و بازنمونه‌گیری شده‌اند. منبع فایل‌ها OpenGameArt.org است.</p><div dir="ltr"><p>Gunshot Sounds © 2009 Vincent Sevedge (Tabasco)<br>Car Engine Loop 96kHz, 4s — qubodup<br>Car tire squeal skid loop — Tom Haigh (audible-edge), qubodup<br>CC BY 3.0 · creativecommons.org/licenses/by/3.0/</p><p>Racing car engine sound loops — domasx2 · CC0</p></div>',
      )
    case 'quickCup':
      play(true)
      break
    case 'play':
      play()
      break
    case 'confirm':
      if (chosen === 6 && S.avatar !== 6) S.outfit = 0
      S.avatar = chosen
      save()
      play()
      break
    case 'choose':
      chosen = +a
      show('characters')
      break
    case 'set':
      S[a] = typeof S[a] === 'boolean' ? !!+b : +b
      if (a === 'sound' && S.sound) unlock()
      save()
      refresh()
      show('prefs')
      game?.settings()
      break
    case 'sound':
      S.sound = !S.sound
      unlock()
      tone()
      refresh()
      save()
      break
    case 'screen':
      fullscreen()
      break
    case 'reload':
      location.reload()
      break
    case 'home':
      game.pause()
      crew.leave()
      home.hidden = false
      $('#world').hidden = $('#hud').hidden = true
      close()
      refresh()
      break
    case 'back':
      if (home.hidden && ['prefs', 'pick', 'help', 'online', 'share', 'cup'].includes(page))
        show('pause')
      else if (!home.hidden && page === 'share') show('prefs')
      else close()
      break
    case 'pick':
    case 'prefs':
    case 'pause':
    case 'help':
      show(action)
      break
    default:
      game?.act(action, a, b)
  }
}
document.addEventListener('click', (e) => {
  const button = e.target.closest('[data-act]')
  if (button && (overlay.hidden || overlay.contains(button))) act(button.dataset.act)
  else if (e.target === overlay && page !== 'result') act('back')
})
window.addEventListener('keydown', (e) => {
  if (!$('#social').hidden) return
  unlock()
  if (e.repeat || loading || team.busy()) return
  if (e.key === 'Escape') {
    if (page) act('back')
    else if (home.hidden) show('pause')
  }
  if (e.key === 'Enter' && e.target === document.body && !home.hidden && (!page || page === 'pick')) {
    e.preventDefault()
    act(page ? 'confirm' : 'play')
  }
})
home.classList.add('ready')
if (/^https?:$/.test(location.protocol) && 'serviceWorker' in navigator)
  navigator.serviceWorker.register('./sw.js').catch(() => {})
