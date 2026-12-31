# Render index — rebuilt vehicles (branch `feat/vehicles-rebuild`)

Offline renders of the built game geometry, made by `refs/preview-shell.mjs` (software renderer, no browser).
Same camera angles for every model:

| suffix | angle |
| ------ | ----- |
| `-rear-centre.png` | rear, straight on |
| `-front-34-left.png` | front three-quarter, left |
| `-front-34-right.png` | front three-quarter, right |
| `-front-straight.png` | front, straight on |
| `-side.png` | side |
| `-night-city-driving.png` | night city driving |

## Cars

| id | vehicle | files |
| -- | ------- | ----- |
| 2 | Peugeot 206 hatch | `p206-<angle>.png` |
| 3 | Samand (police uses same body) | `samand-<angle>.png` |
| 4 | Zamyad / Nissan Junior pickup | `pickup-<angle>.png` |
| 7 | Peugeot 405 GLX | `p405glx-<angle>.png` |
| 11 | Paykan Classic | `classic-<angle>.png` |

## Motorcycles

| id | vehicle | files |
| -- | ------- | ----- |
| 5 | CB125S sport | `cb125-<angle>.png` |
| 6 | CG125 city | `cg125-<angle>.png` |
| 9 | CB400 heavy | `cb400-<angle>.png` |
| 10 | XL125 trail | `xl125-<angle>.png` |

Earlier wave (already live in 1.21.0): `pride-<angle>.png`, `p405-<angle>.png`, `soren` renders (`rear-centre.png`, `front-34-left.png`, `front-34-right.png`, `front-straight.png`, and `night-city-driving.png`).

Example: `refs/renders/samand-front-34-left.png`, `refs/renders/cb400-side.png`.

Notes: the preview renders use a light grey/blue test paint where no paint colour is given; the game applies the player's paint colour. Reference photos and notes for each model are in `refs/<model>/NOTES.md`.
