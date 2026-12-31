// Writes refs/<model>/NOTES.md from the collected Wikimedia Commons sources and the real specs.
import fs from 'node:fs'

const specs = {
  p206: {
    name: 'Peugeot 206 (Iranian-built 5-door hatch, 1.4/1.6 TU trim)',
    id: 2,
    builder: 'src/p206.js',
    dims: [
      ['length', '3.835 m', 'Peugeot 206 Phase 1 hatchback (3-door 3.835 m, 5-door 3.875 m; 3.835 used for the modelled 5-door body)'],
      ['width', '1.652 m (1.900 m with mirrors)', 'Peugeot 206 catalogues'],
      ['height', '1.428 m', 'Peugeot 206 catalogues'],
      ['wheelbase', '2.442 m (axles -1.211 / +1.231)', 'Peugeot 206 catalogues'],
      ['track front / rear', '1.435 / 1.430 m (hub x 0.7175 / 0.715)', 'Peugeot 206 catalogues'],
      ['tyres', '175/65 R14 (overall radius 0.29155 m, rim 0.1778 m)', 'Iranian 206 GL/GLX fitment'],
      ['ground clearance', '0.120 m', 'Peugeot 206 catalogues; rocker modelled at 0.175 m'],
      ['kerb weight', '1025 kg (1.4 8v, 5-door)', 'Peugeot 206 catalogues; Iranian 1.4/1.6 in the same range'],
    ],
    geom: 'Hatchback roof profile, steep hatch glass, black plastic front and rear bumpers with fog lamps, black slat grille, swept rear-quarter lamps, steel wheels with dome hubcaps, body-colour mirrors. Ford-style hatch glass edge shape is NOT copied; the rear glass is a single curved hatch panel.',
    gaps: [
      'No photo of an Iranian-built 206 (Saipa Iran Khodro / IKCO) specifically; the Commons photos are European Phase 1 5-door (and one 3-door) cars with the same body.',
      'Iranian 206 is usually 1.4 TU3 or 1.6 TU5 with steel wheels and hubcaps, as modelled. A dedicated Iranian photo would confirm the exact hubcap and tail lamp trim.',
    ],
  },
  samand: {
    name: 'Samand sedan (IKCO) and its police version',
    id: 3,
    builder: 'src/samand.js',
    dims: [
      ['length', '4.498 m', 'IKCO Samand catalogue (other sources 4.498-4.534 m)'],
      ['width', '1.720 m (body, no mirrors)', 'IKCO Samand catalogue'],
      ['height', '1.460 m', 'IKCO Samand catalogue'],
      ['wheelbase', '2.671 m (axles -1.335 / +1.336)', 'IKCO Samand catalogue'],
      ['track front / rear', '1.450 / 1.440 m (hub x 0.725 / 0.720)', 'catalogue / road tests'],
      ['tyres', '185/65 R15 (overall radius 0.3105 m, rim 0.1905 m)', 'IKCO Samand catalogue'],
      ['ground clearance', '0.150 m (not individually verified for the sedan)', 'platform figure; rocker modelled at 0.190 m'],
      ['kerb weight', '1200 kg', 'IKCO / road tests, approximate'],
    ],
    geom: 'Three-box sedan with chrome-surround two-bar grille, swept corner lamps with amber outer indicators, five-spoke alloy wheels, body-colour bumpers with fog lamps, black door rubbing strips, rear tail lamps with clear reverse window. The police car uses the same body; the game adds the green/white side livery and the roof light bar on top of shape.bodyHalf (body side), so the stripes sit flush on the new Samand shell.',
    gaps: [
      'Only one Commons Samand photo was found; a front and rear studio photo would help confirm the grille and tail lamp geometry.',
      'Iranian police livery layout (green-white-green side stripe and roof bar) is the game convention, not a reference photo.',
    ],
  },
  pickup: {
    name: 'وانت نیسان — Zamyad / Nissan Junior single-cab pickup',
    id: 4,
    builder: 'src/pickup.js',
    dims: [
      ['length', '4.790 m', 'Zamyad Z24 / Nissan Junior pickup (game collision size 4.79 m)'],
      ['width', '1.780 m', 'Nissan Junior / Zamyad Z24 specification'],
      ['height', '1.720 m', 'Nissan Junior / Zamyad Z24 specification'],
      ['wheelbase', '2.695 m (axles -1.200 / +1.495)', 'Nissan Junior / Zamyad Z24 specification'],
      ['track front / rear', '1.420 / 1.400 m (hub x 0.710 / 0.700)', 'Nissan Junior / Zamyad Z24 specification'],
      ['tyres', '185 R14 (overall radius 0.310 m, rim 0.1778 m)', 'Nissan Junior / Zamyad Z24 specification'],
      ['ground clearance', '0.200 m', 'Nissan Junior specification (approximate); rocker modelled at 0.240 m'],
      ['kerb weight', '1450 kg', 'Nissan Junior / Zamyad Z24 specification, approximate for the Iranian-built pickup'],
    ],
    geom: 'Single-cab body with a long open bed, chrome-bar grille in a dark frame, rectangular lamps, steel wheels with hubcaps, chrome door handles, black mirrors, body-colour/plastic bumpers, bed floor and inner bed walls in the paint/trim parts, rear tail lamps on the bed corners.',
    gaps: [
      'Two Commons photos (Zamyad Z24 and a Zamyad pickup) cover the cab and bed; no close-up of the dash or tailgate is collected.',
      'The source names this vehicle وانت نیسان (Nissan pickup); the body modelled is the Iranian-built Zamyad Z24 / Nissan Junior it refers to. Please confirm if the owner meant that body or another Iranian pickup (e.g. Bardo).',
    ],
  },
  classic: {
    name: 'Paykan Classic sedan (Hillman Hunter body)',
    id: 11,
    builder: 'src/classic.js',
    dims: [
      ['length', '4.270 m', 'Paykan (Hillman Hunter) catalogue'],
      ['width', '1.650 m', 'Paykan catalogue'],
      ['height', '1.420 m', 'Paykan catalogue'],
      ['wheelbase', '2.500 m (axles -1.240 / +1.260)', 'Hillman Hunter / Paykan'],
      ['track front / rear', '1.330 / 1.310 m (hub x 0.665 / 0.655)', 'Hillman Hunter / Paykan'],
      ['tyres', '175 R13 (overall radius 0.305 m, rim 0.1651 m)', 'Paykan standard fitment'],
      ['ground clearance', '0.160 m', 'Paykan figure (approximate); rocker modelled at 0.200 m'],
      ['kerb weight', '960 kg', 'Paykan catalogue, approximate'],
    ],
    geom: 'Boxy three-box Hunter silhouette, chrome-surround three-bar grille, round head lamps in chrome bezels with small amber indicators, chrome bumpers, chrome door handles, black side strip, steel wheels with chrome dome hubcaps, vertical tail lamps, small chrome rear bumper with reflectors.',
    gaps: [
      'Only one Commons photo of the Paykan car was found (01-peykan.jpg); a straight front, rear and wheel photo are still missing.',
      'Paykan trim (round vs rectangular lamps, chrome vs black grille) varies by year; the round-lamp Classic is modelled as the task asked.',
    ],
  },
  p405glx: {
    name: 'Peugeot 405 GLX (Phase 1 body, GLX trim)',
    id: 7,
    builder: 'src/p405glx.js',
    dims: [
      ['length', '4.408 m', 'Peugeot 405 catalogue (same shell as the id 1 405 GL)'],
      ['width', '1.694 m', 'Peugeot 405 catalogue'],
      ['height', '1.406 m', 'Peugeot 405 catalogue'],
      ['wheelbase', '2.669 m (axles -1.355 / +1.314)', 'Peugeot 405 catalogue'],
      ['track front / rear', '1.418 / 1.414 m (hub x 0.709 / 0.707)', 'Peugeot 405 catalogue'],
      ['tyres', '185/65 R14 (overall radius 0.29805 m, rim 0.1778 m)', 'Iranian 405 GLX fitment'],
      ['ground clearance', '0.140 m', 'Peugeot 405 catalogue; rocker modelled at 0.175 m'],
      ['kerb weight', '1060 kg', 'Peugeot 405 catalogue, approximate'],
    ],
    geom: 'GLX trim on the 405 shell: wide chrome 3-bar grille with two dividers between the lamps (the GL uses a narrow dark 2-bar grille), slimmer lamps with chrome bezel and amber inner corner (GL: larger lamp, amber outer), five-spoke alloy wheels (GL: 14-inch steel with dome hubcap), chrome door handles and fog lamps. The paint, lamp and chrome triangle counts are checked to be different from the plain 405 GL builder (src/p405.js).',
    gaps: [
      'The three Commons photos are a Peugeot 405 in Arak (Iran) — a plain 405, not a confirmed GLX. A real GLX front and wheel close-up would confirm the grille bars, lamp shape and alloy design.',
      'Exact Iranian GLX alloy pattern is not verified; the five-spoke alloy is a reasonable stand-in.',
    ],
  },
  cg125: {
    name: 'Honda CG125 style commuter motorcycle ("موتور شهری")',
    id: 6,
    builder: 'src/cg125.js',
    dims: [
      ['length', '1.960 m', 'Honda CG125'],
      ['width', '0.710 m', 'Honda CG125 (game collision size 0.71 m)'],
      ['wheelbase', '1.290 m (axles -0.610 / +0.660)', 'Honda CG125'],
      ['wheels', '17-inch spoked, 2.75-17 / 3.00-17; overall radii 0.297 m, rims 0.2159 m', 'Honda CG125'],
      ['seat height', '0.790 m', 'Honda CG125'],
      ['ground clearance', '0.150 m (approximate; engine lowest point modelled around 0.22 m)', 'Honda CG125 figure, not individually verified'],
      ['kerb weight', '115 kg', 'Honda CG125'],
    ],
    geom: 'Round chrome-bucket head lamp, twin round instruments, single finned cylinder, low chrome exhaust on the right, chrome front and rear mudguards, flat bench seat, chrome luggage rack, 20-spoke wheels, black frame tubes, round mirrors.',
    gaps: [
      'Exact Iranian-built CG125 trim (Hamgam / others) not verified; Commons photos are Honda CG125 bikes.',
    ],
  },
  cb125: {
    name: 'Honda CB125S style sport commuter motorcycle ("موتور اسپرت")',
    id: 5,
    builder: 'src/cb125.js',
    dims: [
      ['length', '2.060 m', 'Honda CB125S (game collision size 2.06 m)'],
      ['width', '0.750 m', 'Honda CB125S (game collision size 0.75 m)'],
      ['wheelbase', '1.290 m (axles -0.650 / +0.640)', 'Honda CB125S'],
      ['wheels', '17-inch spoked, overall radii 0.300 m, rims 0.216 m', 'Honda CB125S'],
      ['seat height', '0.790 m', 'Honda CB125S'],
      ['ground clearance', '0.150 m (approximate)', 'Honda CB125S figure, not individually verified'],
      ['kerb weight', '105 kg', 'Honda CB125S'],
    ],
    geom: 'Small sport fairing with a tinted screen around the body-colour head-lamp bucket, low handlebar, body-colour front and rear mudguards, stepped seat with a painted tail cowl, dark rims, low chrome exhaust on the right, twin instruments.',
    gaps: [
      'No Commons photo of the CB125S was found (search returned nothing usable); the CB125S is modelled from the CG125 family reference and published dimensions. A real CB125S photo is still needed.',
    ],
  },
  cb400: {
    name: 'Honda CB400 Super Four style heavy street motorcycle ("موتور سنگین")',
    id: 9,
    builder: 'src/cb400.js',
    dims: [
      ['length', '2.210 m', 'Honda CB400 Super Four (game collision size 2.21 m)'],
      ['width', '0.830 m', 'Honda CB400 Super Four (game collision size 0.83 m)'],
      ['wheelbase', '1.410 m (axles -0.710 / +0.700)', 'Honda CB400 Super Four'],
      ['wheels', '17-inch spoked in this model, overall radii 0.310 m, rims 0.2159 m; real bike uses cast alloys', 'Honda CB400 Super Four'],
      ['seat height', '0.770 m', 'Honda CB400 Super Four'],
      ['ground clearance', '0.130 m (approximate)', 'Honda CB400 Super Four figure, not individually verified'],
      ['kerb weight', '190 kg', 'Honda CB400 Super Four'],
    ],
    geom: 'Inline-four finned engine block with four chrome headers into one collector and muffler on the right, wide tank with knee indents, stepped seat, twin rear shocks with chrome springs, 24-spoke wheels, large round chrome head lamp, twin instruments, thick fork tubes with dark sliders.',
    gaps: [
      'Real CB400SF has cast alloy wheels; the task asked for spokes on the motorcycles, so spoked wheels are used here. Say if the owner wants cast alloys for the heavy bike.',
      'Commons photos include the Super Four and a Super Bol d Or (half-faired) version; the unfaired Super Four is modelled.',
    ],
  },
  xl125: {
    name: 'Honda XL125 style trail motorcycle ("موتور تریل")',
    id: 10,
    builder: 'src/xl125.js',
    dims: [
      ['length', '2.230 m', 'Honda XL125 (game collision size 2.23 m)'],
      ['width', '0.800 m', 'Honda XL125 (game collision size 0.8 m)'],
      ['wheelbase', '1.420 m (axles -0.740 / +0.700)', 'Honda XL125'],
      ['wheels', '21-inch front / 18-inch rear spoked, overall radii 0.360 / 0.330 m, rims 0.2667 / 0.2286 m', 'Honda XL125'],
      ['seat height', '0.860 m', 'Honda XL125'],
      ['ground clearance', '0.250 m (approximate; high front mudguard modelled 0.13 m above the tyre)', 'Honda XL125 figure, not individually verified'],
      ['kerb weight', '120 kg', 'Honda XL125'],
    ],
    geom: 'High body-colour front mudguard on a long fork, 21-inch front and 18-inch rear spoked wheels, small tank, long narrow seat, high-mounted chrome exhaust under the seat on the right, body-colour rear mudguard, round head lamp with body-colour bucket, wide tall handlebar.',
    gaps: [
      'The only Commons photo found is the Honda XL125V Varadero (a road-biased namesake), not the air-cooled XL125 trail bike. A real XL125 / XL125S trail photo is still needed.',
    ],
  },
}

for (const [key, s] of Object.entries(specs)) {
  let src = { files: [] }
  try {
    src = JSON.parse(fs.readFileSync(`refs/${key}/sources.json`, 'utf8'))
  } catch (e) {
    /* no sources file */
  }
  const lines = []
  lines.push(`# ${s.name} — id ${s.id} — references`, '')
  lines.push(`Builder: \`${s.builder}\` (curved-shell kit \`src/shellkit.js\` for cars, \`src/bikekit.js\` for bikes).`)
  lines.push(`Wire-up: \`src/models.js\` (id ${s.id}). Physics, collision size, price, garage, saves, room server and safe house are unchanged.`, '')
  lines.push('## Real dimensions', '', '| item | value | source |', '| ---- | ----- | ------ |')
  for (const [a, b, c] of s.dims) lines.push(`| ${a} | ${b} | ${c} |`)
  lines.push('', '## Geometry and trim', '', s.geom, '')
  lines.push('## Reference photos (Wikimedia Commons, free licences)', '')
  if (src.files.length) {
    lines.push('| local file | Commons file | licence | author |', '| ---------- | ------------ | ------- | ------ |')
    for (const f of src.files) lines.push(`| \`${f.file.split('/').pop()}\` | [${f.title.replace(/^File:/, '')}](${f.page}) | ${f.licence || 'see page'} | ${f.artist || 'see page'} |`)
    lines.push('', `Collected ${src.fetched} with \`refs/fetch-refs.mjs\` from Wikimedia Commons (no game screenshots).`)
  } else lines.push('No reference photo could be downloaded for this model.')
  lines.push('', '## Renders', '', `Offline renders of the built geometry (same angles as the Soren and 405): \`refs/renders/${key}-rear-centre.png\`, \`${key}-front-34-left.png\`, \`${key}-front-34-right.png\`, \`${key}-front-straight.png\`, \`${key}-side.png\`, \`${key}-night-city-driving.png\`.`, '')
  lines.push('## Still missing / to confirm with the owner', '')
  for (const g of s.gaps) lines.push(`- ${g}`)
  lines.push('')
  fs.writeFileSync(`refs/${key}/NOTES.md`, lines.join('\n'))
  console.log('wrote', key, 'refs', src.files.length)
}
