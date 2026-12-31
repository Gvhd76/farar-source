# Samand sedan (IKCO) and its police version — id 3 — references

Builder: `src/samand.js` (curved-shell kit `src/shellkit.js` for cars, `src/bikekit.js` for bikes).
Wire-up: `src/models.js` (id 3). Physics, collision size, price, garage, saves, room server and safe house are unchanged.

## Real dimensions

| item | value | source |
| ---- | ----- | ------ |
| length | 4.498 m | IKCO Samand catalogue (other sources 4.498-4.534 m) |
| width | 1.720 m (body, no mirrors) | IKCO Samand catalogue |
| height | 1.460 m | IKCO Samand catalogue |
| wheelbase | 2.671 m (axles -1.335 / +1.336) | IKCO Samand catalogue |
| track front / rear | 1.450 / 1.440 m (hub x 0.725 / 0.720) | catalogue / road tests |
| tyres | 185/65 R15 (overall radius 0.3105 m, rim 0.1905 m) | IKCO Samand catalogue |
| ground clearance | 0.150 m (not individually verified for the sedan) | platform figure; rocker modelled at 0.190 m |
| kerb weight | 1200 kg | IKCO / road tests, approximate |

## Geometry and trim

Three-box sedan with chrome-surround two-bar grille, swept corner lamps with amber outer indicators, five-spoke alloy wheels, body-colour bumpers with fog lamps, black door rubbing strips, rear tail lamps with clear reverse window. The police car uses the same body; the game adds the green/white side livery and the roof light bar on top of shape.bodyHalf (body side), so the stripes sit flush on the new Samand shell.

## Reference photos (Wikimedia Commons, free licences)

| local file | Commons file | licence | author |
| ---------- | ------------ | ------- | ------ |
| `01-ikco-samand-2026-11-12.jpg` | [IKCO Samand 2026-11-12.jpg](https://commons.wikimedia.org/wiki/File:IKCO_Samand_2026-11-12.jpg) | CC BY 4.0 | قندون |

Collected 2026-12-31 with `refs/fetch-refs.mjs` from Wikimedia Commons (no game screenshots).

## Renders

Offline renders of the built geometry (same angles as the Soren and 405): `refs/renders/samand-rear-centre.png`, `samand-front-34-left.png`, `samand-front-34-right.png`, `samand-front-straight.png`, `samand-side.png`, `samand-night-city-driving.png`.

## Still missing / to confirm with the owner

- Only one Commons Samand photo was found; a front and rear studio photo would help confirm the grille and tail lamp geometry.
- Iranian police livery layout (green-white-green side stripe and roof bar) is the game convention, not a reference photo.
