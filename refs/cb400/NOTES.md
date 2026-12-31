# Honda CB400 Super Four style heavy street motorcycle ("موتور سنگین") — id 9 — references

Builder: `src/cb400.js` (curved-shell kit `src/shellkit.js` for cars, `src/bikekit.js` for bikes).
Wire-up: `src/models.js` (id 9). Physics, collision size, price, garage, saves, room server and safe house are unchanged.

## Real dimensions

| item | value | source |
| ---- | ----- | ------ |
| length | 2.210 m | Honda CB400 Super Four (game collision size 2.21 m) |
| width | 0.830 m | Honda CB400 Super Four (game collision size 0.83 m) |
| wheelbase | 1.410 m (axles -0.710 / +0.700) | Honda CB400 Super Four |
| wheels | 17-inch spoked in this model, overall radii 0.310 m, rims 0.2159 m; real bike uses cast alloys | Honda CB400 Super Four |
| seat height | 0.770 m | Honda CB400 Super Four |
| ground clearance | 0.130 m (approximate) | Honda CB400 Super Four figure, not individually verified |
| kerb weight | 190 kg | Honda CB400 Super Four |

## Geometry and trim

Inline-four finned engine block with four chrome headers into one collector and muffler on the right, wide tank with knee indents, stepped seat, twin rear shocks with chrome springs, 24-spoke wheels, large round chrome head lamp, twin instruments, thick fork tubes with dark sliders.

## Reference photos (Wikimedia Commons, free licences)

| local file | Commons file | licence | author |
| ---------- | ------------ | ------- | ------ |
| `01-honda-cb400-super-four.jpg` | [Honda CB400 Super Four.jpg](https://commons.wikimedia.org/wiki/File:Honda_CB400_Super_Four.jpg) | Public domain | Sunblock at English Wikipedia |
| `02-cb400sf-2.jpg` | [CB400SF 2.JPG](https://commons.wikimedia.org/wiki/File:CB400SF_2.JPG) | CC BY-SA 3.0 | Original uploader was みかんの国のバイク糊 at ja.wikipedia |
| `03-honda-cb400-super-bol-d-or.jpg` | [Honda CB400 SUPER BOL D'OR.jpg](https://commons.wikimedia.org/wiki/File:Honda_CB400_SUPER_BOL_D%27OR.jpg) | CC BY 3.0 | Laitche |
| `04-cb400-and-fzx750-motor-cycle001.jpg` | [CB400 and FZX750 Motor Cycle001.JPG](https://commons.wikimedia.org/wiki/File:CB400_and_FZX750_Motor_Cycle001.JPG) | CC BY 3.0 | hashi photo |

Collected 2026-12-31 with `refs/fetch-refs.mjs` from Wikimedia Commons (no game screenshots).

## Renders

Offline renders of the built geometry (same angles as the Soren and 405): `refs/renders/cb400-rear-centre.png`, `cb400-front-34-left.png`, `cb400-front-34-right.png`, `cb400-front-straight.png`, `cb400-side.png`, `cb400-night-city-driving.png`.

## Still missing / to confirm with the owner

- Real CB400SF has cast alloy wheels; the task asked for spokes on the motorcycles, so spoked wheels are used here. Say if the owner wants cast alloys for the heavy bike.
- Commons photos include the Super Four and a Super Bol d Or (half-faired) version; the unfaired Super Four is modelled.
