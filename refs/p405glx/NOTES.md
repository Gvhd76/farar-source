# Peugeot 405 GLX (Phase 1 body, GLX trim) — id 7 — references

Builder: `src/p405glx.js` (curved-shell kit `src/shellkit.js` for cars, `src/bikekit.js` for bikes).
Wire-up: `src/models.js` (id 7). Physics, collision size, price, garage, saves, room server and safe house are unchanged.

## Real dimensions

| item | value | source |
| ---- | ----- | ------ |
| length | 4.408 m | Peugeot 405 catalogue (same shell as the id 1 405 GL) |
| width | 1.694 m | Peugeot 405 catalogue |
| height | 1.406 m | Peugeot 405 catalogue |
| wheelbase | 2.669 m (axles -1.355 / +1.314) | Peugeot 405 catalogue |
| track front / rear | 1.418 / 1.414 m (hub x 0.709 / 0.707) | Peugeot 405 catalogue |
| tyres | 185/65 R14 (overall radius 0.29805 m, rim 0.1778 m) | Iranian 405 GLX fitment |
| ground clearance | 0.140 m | Peugeot 405 catalogue; rocker modelled at 0.175 m |
| kerb weight | 1060 kg | Peugeot 405 catalogue, approximate |

## Geometry and trim

GLX trim on the 405 shell: wide chrome 3-bar grille with two dividers between the lamps (the GL uses a narrow dark 2-bar grille), slimmer lamps with chrome bezel and amber inner corner (GL: larger lamp, amber outer), five-spoke alloy wheels (GL: 14-inch steel with dome hubcap), chrome door handles and fog lamps. The paint, lamp and chrome triangle counts are checked to be different from the plain 405 GL builder (src/p405.js).

## Reference photos (Wikimedia Commons, free licences)

| local file | Commons file | licence | author |
| ---------- | ------------ | ------- | ------ |
| `02-peugeot-405-arak-3.jpg` | [Peugeot 405-Arak 3.JPG](https://commons.wikimedia.org/wiki/File:Peugeot_405-Arak_3.JPG) | FAL | gire_3pich2005 |
| `03-peugeot-405-arak-1.jpg` | [Peugeot 405-Arak 1.jpg](https://commons.wikimedia.org/wiki/File:Peugeot_405-Arak_1.jpg) | FAL | gire_3pich2005 |
| `04-peugeot-405-arak-2.jpg` | [Peugeot 405-Arak 2.jpg](https://commons.wikimedia.org/wiki/File:Peugeot_405-Arak_2.jpg) | FAL | gire_3pich2005 |

Collected 2026-12-31 with `refs/fetch-refs.mjs` from Wikimedia Commons (no game screenshots).

## Renders

Offline renders of the built geometry (same angles as the Soren and 405): `refs/renders/p405glx-rear-centre.png`, `p405glx-front-34-left.png`, `p405glx-front-34-right.png`, `p405glx-front-straight.png`, `p405glx-side.png`, `p405glx-night-city-driving.png`.

## Still missing / to confirm with the owner

- The three Commons photos are a Peugeot 405 in Arak (Iran) — a plain 405, not a confirmed GLX. A real GLX front and wheel close-up would confirm the grille bars, lamp shape and alloy design.
- Exact Iranian GLX alloy pattern is not verified; the five-spoke alloy is a reasonable stand-in.
