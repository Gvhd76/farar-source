# Paykan Classic sedan (Hillman Hunter body) — id 11 — references

Builder: `src/classic.js` (curved-shell kit `src/shellkit.js` for cars, `src/bikekit.js` for bikes).
Wire-up: `src/models.js` (id 11). Physics, collision size, price, garage, saves, room server and safe house are unchanged.

## Real dimensions

| item | value | source |
| ---- | ----- | ------ |
| length | 4.270 m | Paykan (Hillman Hunter) catalogue |
| width | 1.650 m | Paykan catalogue |
| height | 1.420 m | Paykan catalogue |
| wheelbase | 2.500 m (axles -1.240 / +1.260) | Hillman Hunter / Paykan |
| track front / rear | 1.330 / 1.310 m (hub x 0.665 / 0.655) | Hillman Hunter / Paykan |
| tyres | 175 R13 (overall radius 0.305 m, rim 0.1651 m) | Paykan standard fitment |
| ground clearance | 0.160 m | Paykan figure (approximate); rocker modelled at 0.200 m |
| kerb weight | 960 kg | Paykan catalogue, approximate |

## Geometry and trim

Boxy three-box Hunter silhouette, chrome-surround three-bar grille, round head lamps in chrome bezels with small amber indicators, chrome bumpers, chrome door handles, black side strip, steel wheels with chrome dome hubcaps, vertical tail lamps, small chrome rear bumper with reflectors.

## Reference photos (Wikimedia Commons, free licences)

| local file | Commons file | licence | author |
| ---------- | ------------ | ------- | ------ |
| `01-peykan.jpg` | [Peykan.jpg](https://commons.wikimedia.org/wiki/File:Peykan.jpg) | CC BY-SA 2.5 | Fabienkhan |

Collected 2026-12-31 with `refs/fetch-refs.mjs` from Wikimedia Commons (no game screenshots).

## Renders

Offline renders of the built geometry (same angles as the Soren and 405): `refs/renders/classic-rear-centre.png`, `classic-front-34-left.png`, `classic-front-34-right.png`, `classic-front-straight.png`, `classic-side.png`, `classic-night-city-driving.png`.

## Still missing / to confirm with the owner

- Only one Commons photo of the Paykan car was found (01-peykan.jpg); a straight front, rear and wheel photo are still missing.
- Paykan trim (round vs rectangular lamps, chrome vs black grille) varies by year; the round-lamp Classic is modelled as the task asked.
