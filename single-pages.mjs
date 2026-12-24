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
const script = transformSync(
  read('app.js').replace(
    /navigator\.serviceWorker\.register\(.{0,55}?\)\.catch\(\(\)=>\{\}\)/g,
    'void 0',
  ),
  { format: 'iife', target: 'es2020', minify: true },
).code
const html = read('index.html')
  .replace(/<link [^>]+>/g, '')
  .replace(
    '</head>',
    () =>
      '<link rel="canonical" href="https://gvhd76.github.io/farar-city/"><link rel="icon" href="' +
      url('icon.svg', 'image/svg+xml') +
      '"><style>' +
      style +
      '</style></head>',
  )
  .replace(
    '<script src="app.js" type="module"></script>',
    () => '<script>' + script.replace(/<\/script/gi, '<\\/script') + '</script>',
  )
  .replace('</html>', () => '<!-- ' + read('licenses.txt').replaceAll('--', '—') + ' --></html>')
writeFileSync('../index.html', html)
