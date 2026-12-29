# Vehicle visual overhaul — progress

Branch: `feat/vehicles-soren` (cut from `feat/graphics-polish` head `c842a99`). Version stays **1.20.1**; `main` untouched.

## Vehicle inventory (ids are frozen: saves, traffic, police and prices depend on them)

| id | نام | kind | model today | visual overhaul |
| -- | --- | ---- | ----------- | --------------- |
| 0 | پراید ۱۳۱ | car | `localCar` (box shell + wheels) | not started |
| 1 | پژو ۴۰۵ | car | `localCar` | not started |
| 2 | پژو ۲۰۶ | car | `localCar` | not started |
| 3 | سمند | car / police | `localCar` | not started |
| 4 | پیکاپ | car | `localCar` (`pickup`) | not started |
| 5 | موتور | bike | `motorcycle` | not started |
| 6 | موتور | bike | `motorcycle` | not started |
| 7 | پژو ۴۰۵ GLX | car | `localCar` (`glx`) | not started |
| 8 | سمند سورن | car | **`src/soren.js` (new, this branch)** | **done, first pass** |
| 9 | موتور | bike | `motorcycle` | not started |
| 10 | موتور | bike | `motorcycle` | not started |
| 11 | پیکان کلاسیک | car | `src/peykan.js` (custom, previous work) | reference for this pass |

Physics, collision sizes (`sizes[8] = [1.84, 4.56]`), prices, the garage, saves (`farar1`, `farar1-backup`), multiplayer, safe house, car-vs-pedestrian and car-vs-armed-enemy collisions are unchanged. `src/soren.js` only replaces the **visual** model for id 8.

## Samand Soren (id 8) — what was rebuilt

Classic base **Samand Soren (2007–2019)** with the chrome-surround black mesh grille and the red/amber/clear tail clusters, matched to the 2012 silver press photos. Soren Plus photos were used only to check what **not** to copy (different lamps and grille).

Module `src/soren.js` (new, ~2500 lines) builds everything from a small indexed `Part` builder (vertices, index, per-vertex colour): no box body, no textures, no extra downloads. `src/models.js` calls `soren()` for id 8 and skips its own shell / lamp / wheel batches for that id; `src/models.js` and `src/soren.js` keep all other vehicles exactly as before.

### Dimensions (metres, ground at y = 0, front at −z)

| item | value | source |
| ---- | ----- | ------ |
| length | 4.534 | IKCO 2024 catalogue (other sources quote 4.527–4.535) |
| width (body, no mirrors) | 1.720 | IKCO catalogue |
| height | 1.460 | IKCO catalogue |
| wheelbase | 2.671 (axles −1.355 / +1.316) | IKCO catalogue |
| track front / rear | 1.450 / 1.440 (hub x 0.725 / 0.720) | catalogue / road tests |
| tyre | 185/65 R15 (`WR = 0.3105`, rim 0.1905) | catalogue (ELX turbo uses 195/60 R15, not modelled) |
| ground clearance | **not verified** | no reliable reference found; rocker sits at 0.192 m, bumper lower lips at 0.178 / 0.205 m |

The geometry is generated from these numbers (`dims` export in `src/soren.js`); `test.mjs` checks the painted shell against them.
The bumper corners and the door rub strips sit a few centimetres outside the 1.72 m door skin (as on the real car); mirrors reach ±0.99 m.

### Reference photos (Wikimedia Commons; not committed, kept in local `refs/`)

- [2012 IKCO Samand Soren silver front](https://commons.wikimedia.org/wiki/File:2012_IKCO_Samand_Soren_silver_front.jpg) — CC0, Throwawayacc222 (primary)
- [2012 IKCO Samand Soren silver rear](https://commons.wikimedia.org/wiki/File:2012_IKCO_Samand_Soren_silver_rear.jpg) — CC0, Throwawayacc222 (primary)
- [Soren EL](https://commons.wikimedia.org/wiki/File:Soren_EL.jpg), [Soren ELX](https://commons.wikimedia.org/wiki/File:Soren_ELX.jpg), [Soren ELX X](https://commons.wikimedia.org/wiki/File:Soren_ELX_X.JPG) — CC BY-SA 4.0, Diako1971
- [Soren in Kermanshah](https://commons.wikimedia.org/wiki/File:Soren_in_Kermanshah.jpg) — CC BY-SA 3.0, Drsaeed90
- Soren Plus (trim comparison only): [front](https://commons.wikimedia.org/wiki/File:IKCO_Soren_Plus_01_2023-06-30.jpg), [rear](https://commons.wikimedia.org/wiki/File:IKCO_Soren_Plus_02_2023-06-30.jpg) — CC BY-SA 4.0, قندون

No badges, brand names or lettering are modelled. Plates stay the game's fictional Persian tags (`tagCar`), placed in the new front tray and rear recess.

### Geometry — parts, lamps, cabin

- **Body shell**: longitudinal profile functions (`xMax`, `shoulderY`, `hoodY`, `deckY`, `roofY`, `edgeX`, `edgeY`, `sideX`, `topRowX`) drive curved side shells with rolled arch lips, arches cut for the wheels (`ARCH = 0.355`), hood with a centre crown and shut seams, front face with a real grille opening, plan-curved front and rear bumpers (profiled contour loft with lower dark lip), trunk lid with roll-over and seams, rear face with plate recess and chrome brow.
- **Grille**: chrome profiled surround around a trapezoid black mesh (horizontal + vertical bars) over a recessed dark backing loop.
- **Head lamps**: separate clear lens, dark bezel, backing, reflector field, two round low/high reflectors with chrome rings, parking strip, amber indicator chamber with ribs and ribs overlay; side wrap in amber. Blink layer lights with the indicators.
- **Tail lamps**: outer (fender) and inner (trunk lid) pieces per side, red LED cell grid with the dip at the shut line, amber band on the outer top, clear/silver band on the inner top, reverse chamber, brake overlay, blink overlay, clear lens and bezels. Brake, reverse and hazard follow the existing `roll()` controls of `automobile()`.
- **Front bumper**: central intake with slats and mesh, two fog lamps (ring, reflector, bright core, lens), side slots, plate tray with seal and two screws, lower dark lip.
- **Rear bumper**: lower dark lip, corner reflectors, parking-sensor dots.
- **Wheels**: `sorenWheel()` builds the 7 twin-spoke 15" alloy (tyre, rim lip, barrel, spoke pairs, hub, lug holes) into the game's existing hub `Batch`; steering, rolling, handbrake lock and suspension stay in `models.js`.
- **Details**: door mirrors with arm, footing, mirror glass and repeater; door handles; body-colour side mouldings; door shut seams; side repeaters; fuel door on the **left** rear quarter; antenna; exhaust tip; underbody pan; arch liners.
- **Cabin** (for exterior views; the in-car camera still uses `src/cabin.js`): two front seats with headrests, rear bench, parcel shelf, dashboard with binnacle, centre stack and vents, steering wheel (driver side), front door cards, headliner, A/B/C pillar trims, interior mirror, high-mount stop lamp that lights with the brakes.

### Materials (7 for the player's car, plus the two dynamic lamp meshes)

`paintMat` MeshPhysicalMaterial (clearcoat 1, clearcoatRoughness 0.07, metalness 0.42, roughness 0.36), `trimMat` standard (black plastic, matte plastic, rubber, seal, steel), `chromeMat` (chrome and alloy, metalness 0.95, roughness 0.2), `glassMat` physical transparent (0.62, tinted windshield and side glass, depthWrite off), `lensMat` physical transparent (0.34, clear lamp lenses), `litMat` basic vertex colour (lamp interiors, reflectors, amber/red cells, lit lens colour), `interiorMat` Lambert (fabric, leather, dash, carpet, headliner). Paint, trim, chrome, glass and lens use the project's existing `skyPatch` environment/Fresnel injection (same sky strip, horizon and warm band as the other cars); the dash/lambert parts stay unlit-style for cost. Separate vertex colours carry paint, rubber, plastic, fabric, leather, reflectors, LED cells and lens tints.

### Budget (measured in `test.mjs`)

| mesh | triangles |
| ---- | --------- |
| paint shell | 8 068 |
| trim (plastic, rubber, seals, underbody, liners) | 3 680 |
| chrome/alloy body parts | 260 |
| glass | 760 |
| lamp lenses | 828 |
| lit lamp interiors / reflectors / lit lens colours | 1 944 |
| interior | 2 544 |
| brake / reverse / hazard layers (hidden unless active) | 324 / 64 / 200 |
| four wheel hubs together (4 × ~1 370) | ~5 480 |
| **player's car total** | **24 742** (test cap: 20 000–60 000) |
| traffic/parked Soren (no interior, 12-segment static wheels) | 20 248 in 6 meshes, cloned per colour (geometry shared) |
| far LOD (`sorenFar`, one vertex-colour Lambert mesh) | 466 |

Draw calls: 7 body meshes + 1 dynamic group (2 meshes, hidden) + 4 wheel hubs = 12 for the player's car, 6 per traffic copy (the clone shares geometry). The far LOD replaces the chassis beyond 18/30/45 m per quality (`setCarRange`). For scale: the box-body Pride near model is 2 816 triangles and the Peykan 4 972, both with 460-triangle far LODs. The Soren traffic model is still much heavier than those, so the near-model distance threshold or a cheaper traffic variant is the first thing to tune after seeing it in the game.

### Verification

All commands on this branch after the change:

| command | result |
| ------- | ------ |
| `node --check src/soren.js src/models.js src/body.js test.mjs` | pass |
| `npm run build` (esbuild bundle, 994.2 kB `public/app.js`) | pass |
| `npm test` | **45 PASS, exit 0** (44 before + new Soren block) |
| `npm run combat-test` | PASS, exit 0 |
| `npm run cover` | PASS, exit 0 |
| `npm run rally` | PASS, exit 0 |

New checks in `test.mjs` for the Soren: every part built and finite, vertex-mirror symmetry of shell/glass/lamps/trim > 0.9, cabin intentionally asymmetric, body width 1.72 m (doors/quarters, without mirrors and rub strips), roof 1.46 m, overall with mirrors < 2.01 m, length 4.4–4.62 m, wheel radius 0.3105, hub x ±0.725/0.720, wheelbase 2.671, clearcoat material, brake/reverse/hazard lamps answer `roll()`, `deform()` keeps all vertices finite, traffic clone is a `townCar` with a far LOD under 25 % of the near meshes, triangle totals inside the caps above.

**Visual check**: done with a small offline software rasteriser (`refs/preview.mjs`, not committed — it is a development-only tool) that renders `sorenGeometry()` from front, front 3/4, side, rear 3/4, low, top, close-up and cabin angles into PNGs. Renders were compared by eye with the Commons photos across several iterations (grille, lamp internals, bumper proportions, arch gaps, ride height, mirrors, symmetry fix in the bumper normal scaling, wheel design, cabin). This is **not** the game renderer.

**Not verified**: the car was **not** seen in a browser / WebGL. There is no Chromium in this environment (Playwright download blocked), so the real Three.js materials, shadows, transparency sorting, the actual lamp brightness, the in-game scale next to traffic and any frame-time impact on mobile were not observed. Recommended first manual check: garage/showroom with id 8 in the default silver and a dark colour, then a night drive with brakes, reverse and hazards, then pass a traffic Soren up close.

## Missing references (needed for a fully faithful model)

- Top / plan view photo or drawing of the Soren (roof and glass plan, bumper plan).
- Side and rear technical drawings with dimensions (overhangs, arch radius, lamp sizes).
- Interior photos (dashboard, door cards, seats, steering wheel) — the cabin is a cheap approximation right now.
- Ground clearance figure for the base Soren.
- Exact wheel offsets / rim width (ET) for the 15" alloy.
- Official IKCO Soren base-trim brochure or body repair manual (panel gaps, lamp part shapes).

## Next steps

1. Look at id 8 in a real browser, tune materials/lamp brightness, then commit follow-up polish if needed.
2. Apply the same `Part`-builder approach to the remaining cars in order: 0 پراید, 1/7 پژو ۴۰۵, 3 سمند, 2 پژو ۲۰۶, 4 پیکاپ; bikes afterwards.
3. Extend this file with each vehicle's references, budget and checks.
