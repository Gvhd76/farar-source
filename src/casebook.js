// Stable indices are shared by the save, the route marker and the story cards.
export const chapters = [
  {
    title: 'بلیت نیم‌سوخته',
    line: 'بهار • سه نفر بعد از آخرین سانس گم شدن. یه تکه بلیت زیر میز جا مونده. مهر پشتش مال کیه؟',
    end: 'نیما • این مهر چاپخونه نیست. شمارهٔ پلاک یه ون قدیمیه. حمید حتماً یادشه.',
    reward: 24000,
    path: [
      [5, 'گرفتن بلیت از بهار'],
      [0, 'نشان دادن بلیت به نیما'],
    ],
  },
  {
    title: 'رد لاستیک',
    line: 'حمید • ون رو با چراغ شکسته آوردن. سوار ماشین شو، روی پل آبی رد رنگ رو پیدا کن و نمونه رو بیار.',
    end: 'حمید • این رنگ مخصوص دکوره. صاحب ون هر جمعه از بازار شب رنگ سفید می‌خرید.',
    reward: 39000,
    path: [
      [7, 'گرفتن پروندهٔ ون'],
      [10, 'بررسی رد رنگ روی پل', 1],
      [7, 'تحویل نمونه به حمید'],
    ],
  },
  {
    title: 'نقاب‌های بازار',
    line: 'شهاب • یکی با صورت سفید از اینجا رد شد. جعبه‌ش رو کنار میدان انار جا گذاشته. بذار بهار ببینه چی توشه.',
    end: 'بهار • این سه تا عکس، همون گمشده‌هان. پشتشون علامت یه لبخنده. ماسک خندان هنوز توی شهره!',
    reward: 48000,
    path: [
      [20, 'پرس‌وجو در بازار شب'],
      [11, 'برداشتن جعبه کنار میدان'],
      [5, 'باز کردن جعبه با بهار'],
    ],
  },
  {
    title: 'آخرین سانس',
    line: 'بهار • روزها توی خانه و کارگاه نقاب، کنار باشگاه نئون کار می‌کنه. از ساعت ۱۹ تا ۶ شکار می‌کنه. چهره‌ش رو ثبت کن. عکس رو به سایه برسون.',
    end: 'سایه • عکس با دوربین‌های بازار تطبیق داشت. هویت دلقک رو منتشر کردیم. حالا تموم شهر می‌شناسنش.',
    reward: 74000,
    path: [
      [-1, 'ثبت چهرهٔ ماسک خندان'],
      [17, 'تحویل مدرک به سایه'],
    ],
  },
]
export const clans = [
  {
    title: 'پلنگ‌های غرب',
    contact: 'کاوه',
    jobs: [
      [
        'موتور خاموش',
        'حمید یه جعبه قطعه برامون کنار گذاشته. با ماشین برو و سالم برش گردون.',
        [[7, 'تحویل قطعات در تعمیرگاه', 1]],
      ],
      [
        'کوچهٔ آخر',
        'پیامی از نیما بگیر و به بهار برسون. جوابش رو برام بیار.',
        [
          [0, 'گرفتن پیام نیما'],
          [5, 'گرفتن پاسخ بهار'],
        ],
      ],
    ],
  },
  {
    title: 'شب‌گردها',
    contact: 'شهاب',
    jobs: [
      ['بعد از تعطیلی', 'کلید کرکره پیش جواده. ازش بگیر و به بازار برگرد.', [[6, 'گرفتن کلید از جواد']]],
      [
        'بلوار خلوت',
        'با ماشین سری به بلوار سرو بزن و همکارمون رو از اونجا برسون بازار.',
        [[12, 'سوار کردن مسافر', 1]],
      ],
    ],
  },
  {
    title: 'یاکوزای بارانداز',
    contact: 'رِن',
    jobs: [
      ['مُهر سرخ', 'یه پاکت مهرشده از شیرین بگیر و به اسکله برگرد.', [[1, 'دریافت پاکت از شیرین']]],
      [
        'آخرین قطار',
        'از پل عبور کن. مسافر ما در باغ‌راه منتظره. با ماشین برش گردون.',
        [
          [10, 'عبور از پل آبی', 1],
          [13, 'سوار کردن مسافر', 1],
        ],
      ],
    ],
  },
]
export function restoreBook(raw) {
  const n = (v, max) => (Number.isInteger(v) && v >= 0 && v <= max ? v : 0)
  const b = {
    chapter: n(raw?.chapter, chapters.length),
    rep: clans.map((_, i) => n(raw?.rep?.[i], 9999)),
    job: null,
  }
  const id = raw?.job?.id
  if (Number.isInteger(id) && id >= 0 && id <= clans.length && (id || b.chapter < chapters.length)) {
    b.job = { id, step: 0 }
    b.job.step = n(raw.job.step, task(b).path.length - 1)
  }
  return b
}
export function contract(b, i) {
  const clan = clans[i],
    runs = b.rep[i]
  const [title, line, path] = clan.jobs[runs % clan.jobs.length]
  return {
    title,
    line: clan.contact + ' • ' + line,
    path: [...path, [19 + i, 'بازگشت به ' + clan.contact]],
    reward: 27000 + Math.min(8, runs) * 3500,
    end: clan.contact + ' • خوش‌قولی. باز هم برامون کار هست.',
  }
}
export function task(b) {
  if (!b.job) return null
  return b.job.id ? contract(b, b.job.id - 1) : chapters[b.chapter]
}
export function progress(b) {
  const current = task(b)
  if (!current) return null
  if (++b.job.step < current.path.length) return null
  if (b.job.id) b.rep[b.job.id - 1] = Math.min(9999, b.rep[b.job.id - 1] + 1)
  else b.chapter++
  b.job = null
  return current
}
