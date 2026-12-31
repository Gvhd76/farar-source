# Peugeot 206 (Iranian-built 5-door hatch, 1.4/1.6 TU trim) — id 2 — references

Builder: `src/p206.js` (curved-shell kit `src/shellkit.js` for cars, `src/bikekit.js` for bikes).
Wire-up: `src/models.js` (id 2). Physics, collision size, price, garage, saves, room server and safe house are unchanged.

## Real dimensions

| item | value | source |
| ---- | ----- | ------ |
| length | 3.835 m | Peugeot 206 Phase 1 hatchback (3-door 3.835 m, 5-door 3.875 m; 3.835 used for the modelled 5-door body) |
| width | 1.652 m (1.900 m with mirrors) | Peugeot 206 catalogues |
| height | 1.428 m | Peugeot 206 catalogues |
| wheelbase | 2.442 m (axles -1.211 / +1.231) | Peugeot 206 catalogues |
| track front / rear | 1.435 / 1.430 m (hub x 0.7175 / 0.715) | Peugeot 206 catalogues |
| tyres | 175/65 R14 (overall radius 0.29155 m, rim 0.1778 m) | Iranian 206 GL/GLX fitment |
| ground clearance | 0.120 m | Peugeot 206 catalogues; rocker modelled at 0.175 m |
| kerb weight | 1025 kg (1.4 8v, 5-door) | Peugeot 206 catalogues; Iranian 1.4/1.6 in the same range |

## Geometry and trim

Hatchback roof profile, steep hatch glass, black plastic front and rear bumpers with fog lamps, black slat grille, swept rear-quarter lamps, steel wheels with dome hubcaps, body-colour mirrors. Ford-style hatch glass edge shape is NOT copied; the rear glass is a single curved hatch panel.

## Reference photos (Wikimedia Commons, free licences)

| local file | Commons file | licence | author |
| ---------- | ------------ | ------- | ------ |
| `01-1999-2003-peugeot-206-t1-xr-3-door-hatchback-2011-01-05-.jpg` | [1999-2003 Peugeot 206 (T1) XR 3-door hatchback (2011-01-05).jpg](https://commons.wikimedia.org/wiki/File:1999-2003_Peugeot_206_(T1)_XR_3-door_hatchback_(2011-01-05).jpg) | Public domain | OSX |
| `02-2004-peugeot-206-t1-my04-xt-5-door-hatchback-2015-05-29-01.jpg` | [2004 Peugeot 206 (T1 MY04) XT 5-door hatchback (2015-05-29) 01.jpg](https://commons.wikimedia.org/wiki/File:2004_Peugeot_206_(T1_MY04)_XT_5-door_hatchback_(2015-05-29)_01.jpg) | Public domain | OSX |
| `03-2004-peugeot-206-t1-my04-xt-5-door-hatchback-2015-05-29-02.jpg` | [2004 Peugeot 206 (T1 MY04) XT 5-door hatchback (2015-05-29) 02.jpg](https://commons.wikimedia.org/wiki/File:2004_Peugeot_206_(T1_MY04)_XT_5-door_hatchback_(2015-05-29)_02.jpg) | Public domain | OSX |

Collected 2026-12-31 with `refs/fetch-refs.mjs` from Wikimedia Commons (no game screenshots).

## Renders

Offline renders of the built geometry (same angles as the Soren and 405): `refs/renders/p206-rear-centre.png`, `p206-front-34-left.png`, `p206-front-34-right.png`, `p206-front-straight.png`, `p206-side.png`, `p206-night-city-driving.png`.

## Still missing / to confirm with the owner

- No photo of an Iranian-built 206 (Saipa Iran Khodro / IKCO) specifically; the Commons photos are European Phase 1 5-door (and one 3-door) cars with the same body.
- Iranian 206 is usually 1.4 TU3 or 1.6 TU5 with steel wheels and hubcaps, as modelled. A dedicated Iranian photo would confirm the exact hubcap and tail lamp trim.
