import { readFileSync, writeFileSync } from 'node:fs'
import { transformSync } from 'esbuild'
const read = (name) => readFileSync('public/' + name, 'utf8')
const url = (name, mime) =>
  'data:' + mime + ';base64,' + readFileSync('public/' + name).toString('base64')
const style = read('style.css')
  .replaceAll('url(city.webp)', 'url(' + url('city.webp', 'image/webp') + ')')
  .replaceAll('url(people.webp)', 'url(' + url('people.webp', 'image/webp') + ')')
  .replaceAll('url(text.woff2)', 'url(' + url('text.woff2', 'font/woff2') + ')')
  .replaceAll('url(title.woff2)', 'url(' + url('title.woff2', 'font/woff2') + ')')
// A single classic script also runs in browsers that restrict module loads on local files.
const script = transformSync(read('app.js'), { format: 'iife', target: 'es2020', minify: true }).code
  .replaceAll('./sunrise.jpg', url('sunrise.jpg', 'image/jpeg'))
const html = read('index.html')
  .replace(/<div id="launchHint"[^>]*>[\s\S]*?<\/div>/, `<div id="launchHint" role="status">
    <strong>فایل رو با Chrome باز کن</strong>
    <p>اگر این پیام باقی موند، روی علامت دانلود بزن. بعد از «مدیریت فایل» وارد «دانلودها» شو و فایل بازی رو با Chrome باز کن.</p>
    <p>اگر Chrome توی فهرست نبود، لینک بازی رو از چت کپی کن و در Chrome باز کن.</p>
  </div>`)
  .replace(/<link [^>]+>/g, '')
  .replace(
    '</head>',
    () =>
      '<link rel="icon" href="' +
      url('icon.svg', 'image/svg+xml') +
      '"><style>' +
      style +
      '</style></head>',
  )
  .replace(
    '<script src="app.js" type="module"></script>',
    () =>
      '<script>window.__fararSamples="' +
      url('samples.bin', 'application/octet-stream').split(',')[1] +
      '"</script><script>' +
      script.replace(/<\/script/gi, '<\\/script') +
      '</script>',
  )
  .replace('</html>', () => '<!-- ' + read('licenses.txt').replaceAll('--', '—') + ' --></html>')
writeFileSync('Farar.html', html)
