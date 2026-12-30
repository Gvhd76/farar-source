# Peugeot 405 GL sedan (Iranian-built) — references and specifications

Collected for the `src/p405.js` rebuild (id 1, the plain 405 used by traffic and police traffic). All photos are real public-road photos from Wikimedia Commons, not game screenshots. id 7 (405 GLX) keeps the old `localCar` builder for now and is visually different: the GLX has the later body-colour boot, facelift lamps and a different grille.

## Specification sources

- **English Wikipedia, «Peugeot 405»** — <https://en.wikipedia.org/wiki/Peugeot_405> (infobox: wheelbase 2,669 mm, length 4,408 mm sedan, width 1,716 mm, height 1,390–1,450 mm, kerb weight 1,020–1,430 kg across all trims).
- **Persian Wikipedia, «پژو ۴۰۵»** — <https://fa.wikipedia.org/wiki/پژو_۴۰۵> (infobox: wheelbase 2,669 mm, length 4,408 mm sedan, width 1,704 mm, height 1,390–1,450 mm, weight 1,020–1,430 kg; production in Iran by Iran Khodro 1990–2020).
- **French / German / Polish / Italian Wikipedia, «Peugeot 405»** — <https://fr.wikipedia.org/wiki/Peugeot_405>, <https://de.wikipedia.org/wiki/Peugeot_405>, <https://pl.wikipedia.org/wiki/Peugeot_405>, <https://it.wikipedia.org/wiki/Peugeot_405> (length 4,408 mm, height 1,406 mm FR/DE/PL, width 1,714 FR/PL, 1,695–1,715 DE, 1,690 IT; weight 970–1,110 kg DE, 970–1,340 kg IT).
- **car.ir, «پژو 405 GLX» / «پژو 405 SLX»** — <https://car.ir/477-peugeot-405-glx> and <https://car.ir/479-peugeot-405-slx> (Iranian-market sheets: tyres 185/65R14 front and rear on the GLX, 185/65SR14 on the SLX; kerb weight 1,100 kg GLX and 1,120 kg SLX; 1,761 cc / 1,587 cc petrol, 5-speed manual).

Web search and most specification databases were unavailable during this pass, so some values below come only from the Wikipedia infoboxes and car.ir.

| item | value | source |
| ---- | ----- | ------ |
| layout | 4-door sedan, front engine, front-wheel drive | Wikipedia |
| length | 4,408 mm | en / fa / fr / de / pl Wikipedia |
| width (body, no mirrors) | 1,694 mm used in the model | commonly cited; sources give 1,690–1,716 mm (fa 1,704, fr/pl 1,714, en 1,716 likely with mirrors, de 1,695–1,715, it 1,690) |
| height | 1,406 mm | fr / de / pl Wikipedia (it 1,410; en/fa range 1,390–1,450 across trims) |
| wheelbase | 2,669 mm (axles −1.355 / +1.314; front overhang 0.849, rear overhang 0.890) | en / fa Wikipedia (pl 2,670) |
| track front / rear | 1,418 / 1,414 mm — **not verified in the fetched sources**; the hubs sit at ±0.709 / ±0.707 | commonly quoted 405 figure; web search was unavailable, so treat as approximate |
| tyres | 185/65 R14 (overall radius 0.29805 m, 14-inch rim 0.1778 m) | car.ir 405 GLX / SLX sheets |
| kerb weight | 1,020–1,100 kg across GL/GLX (`dims.kerbKg = 1060` is a mid value) | en Wikipedia 1,020 kg lower bound; car.ir GLX 1,100 kg, SLX 1,120 kg |
| ground clearance | ≈ 140 mm — **not verified**; the model sits the rocker at 0.175 m and the underbody floor at 0.19 m | no reliable source found in this pass |

Compared with the Pride 131 (3,935 × 1,605 × 1,455 mm, wheelbase 2,345 mm, 165/65 R13), the 405 is 0.473 m longer, 0.089 m wider, 0.049 m lower, has a 0.324 m longer wheelbase, a much longer bonnet and a bigger rear overhang. Compared with the Soren Plus (4,534 × 1,720 × 1,460 mm, 2,671 mm wheelbase, 185/65 R15), it is 0.126 m shorter, 0.026 m narrower and 0.054 m lower, on 14-inch steel wheels instead of 15-inch alloys.

## Reference images (in this folder)

| file | view | original / credit | licence |
| ---- | ---- | ----------------- | ------- |
| `front-34-left.jpg` | front 3/4 left, black Iranian-built 405 in Iran (pre-facelift front: slim grille, rectangular lamps) | [Peugeot 405 in iran2.jpg](https://commons.wikimedia.org/wiki/File:Peugeot_405_in_iran2.jpg), Parsa 2au, 2021 | CC BY-SA 4.0 |
| `front-34-right.jpg` | front 3/4 right, grey Iranian-built 405 in Arak (same front, 14-inch steel wheels with dome hubcaps) | [Peugeot 405-Arak 1.jpg](https://commons.wikimedia.org/wiki/File:Peugeot_405-Arak_1.jpg), gire_3pich2005 | FAL (Free Art License) |
| `straight-front.jpg` | straight-on front, 1992 405 GLT 1.6i (pre-facelift design shared with the Iranian GL: wide slim grille with thin chrome edge, rectangular flush lamps, amber corners, body-colour bumper with black strip) | [1992 Peugeot 405 GLT 1.6i front.jpg](https://commons.wikimedia.org/wiki/File:1992_Peugeot_405_GLT_1.6i_front.jpg), Rutger van der Maar | CC BY 2.0 |
| `rear.jpg` | rear 3/4, same 1992 405 (black ribbed panel between the tail lamps, short high boot, plain bumper) | [1992 Peugeot 405 GLT 1.6i rear.jpg](https://commons.wikimedia.org/wiki/File:1992_Peugeot_405_GLT_1.6i_rear.jpg), Rutger van der Maar | CC BY 2.0 |
| `side.jpg` | side profile, red 405 sedan (long bonnet, body-side crease under the glass, upright glasshouse) | [Peugeot 405 rouge side.jpg](https://commons.wikimedia.org/wiki/File:Peugeot_405_rouge_side.jpg), 328cia | Public domain |
| `wheel-closeup.jpg` | close-up of the 14-inch steel front wheel with dome hubcap and the black bumper rubbing strip, Iranian-built 405 in Arak | [Peugeot 405-Arak 3.JPG](https://commons.wikimedia.org/wiki/File:Peugeot_405-Arak_3.JPG), gire_3pich2005 | FAL (Free Art License) |
| `rear-in-iran.jpg` | rear close-up of a later Iranian 405 GLX (white, facelift rear: body-colour boot and different lamps); used only to see the GLX differences so id 1 stays visually distinct from id 7 | [Peugeot 405-Arak 2.jpg](https://commons.wikimedia.org/wiki/File:Peugeot_405-Arak_2.jpg), gire_3pich2005 | FAL (Free Art License) |

## What the photos show (and what was modelled)

- **Front:** wide, slim grille between the lamps, dark slot with three fine bright bars inside a thin chrome edge; broad rectangular head lamps that sit flush under the bonnet line with clear inboard lenses and amber outer corners; body-colour bumper with a narrow lower slot and a thin black rubbing strip; body-colour bonnet with two shallow creases running from the cowl toward the grille.
- **Side:** long flat bonnet, slim body-side crease under the glass running from the front wing to the tail, thin black rubbing strip with a fine bright upper line, black door handles and mirror housings, amber side repeater on the front wing, fuel door on the right rear quarter, aerial on the right front wing near the cowl.
- **Cabin:** upright glasshouse with thin A and B pillars and a black B-pillar/rear door frame, front door glass, rear door glass and a small rear quarter window, thin C-pillar, short high boot.
- **Rear (pre-facelift):** wide rectangular tail lamps at the corners wrapping the quarter, clear reverse windows and amber indicator sections, a black ribbed panel across the boot face between the lamps, blank plate holder above the bumper, simple body-colour bumper with a thin black strip, single exhaust tip on the left.
- **Wheels:** 14-inch silver steel wheels with full dome hubcaps (stepped dish, blank centre, ten small vent slots near the rim), 185/65 R14 tyres, steel rim lip and dark brake drum.
- **Not copied:** badges, model lettering, licence-plate text, the later GLX facelift front/rear (kept for id 7), or alloy wheels.
