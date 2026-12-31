# Vehicle visual overhaul — progress

## Wave 2 — all remaining vehicles (branch `feat/vehicles-rebuild`, cut from `main` `c875333` = 1.21.0)

Not merged, not published. All nine remaining models are rebuilt on a shared curved-shell kit: `src/shellkit.js` (cars: `Part`, 7 material meshes paint/trim/chrome/glass/lens/lit/interior, dynamic brake/reverse/hazard layers, traffic copy with static wheels, far LOD, baked shadow plane, per-model wheel builder) and `src/bikekit.js` (motorcycles: same `Part` and material set, spoked wheels with separate spinning hubs, spoked fork, tank, seat, engine, exhaust, lamps, shadow plane, `roll(distance, lean)`). Each model has its own builder file with its own geometry profiles, lamps, grille, wheels and dimensions. `src/models.js` only dispatches the ids; physics, collision sizes, prices, garage, saves (`farar1`, `farar1-backup`), room server, multiplayer, safe house and collision behaviour are untouched. The Samand police livery now sits on the new body side (`shape.bodyHalf`), light bar on the roof.

| id | model | builder | refs | player tris | traffic tris | far LOD tris |
| -- | ----- | ------- | ---- | ----------- | ------------ | ------------ |
| 2 | Peugeot 206 (hatch) | `src/p206.js` | `refs/p206/NOTES.md` | 10 826 | 9 260 | 548 |
| 3 | Samand (+ police) | `src/samand.js` | `refs/samand/NOTES.md` | 10 806 | 9 240 | 560 |
| 4 | Zamyad / Nissan Junior pickup | `src/pickup.js` | `refs/pickup/NOTES.md` | 10 830 | 9 272 | 570 |
| 7 | Peugeot 405 GLX | `src/p405glx.js` | `refs/p405glx/NOTES.md` | 10 862 | 9 296 | 572 |
| 11 | Paykan Classic | `src/classic.js` | `refs/classic/NOTES.md` | 10 926 | 9 360 | 572 |
| 5 | CB125S sport bike | `src/cb125.js` | `refs/cb125/NOTES.md` | 5 138 | — (always full mesh) | — |
| 6 | CG125 city bike | `src/cg125.js` | `refs/cg125/NOTES.md` | 5 110 | — | — |
| 9 | CB400 heavy bike | `src/cb400.js` | `refs/cb400/NOTES.md` | 5 324 | — | — |
| 10 | XL125 trail bike | `src/xl125.js` | `refs/xl125/NOTES.md` | 5 014 | — | — |

- **Peugeot 206 (id 2):** 3.835 x 1.652 x 1.428 m, wheelbase 2.442 m, 175/65 R14 (radius 0.29155 m), hub x ±0.7175 / ±0.715; hatchback body, plastic bumpers, fog lamps, black slat grille, swept tail lamps, steel wheels with dome hubcaps.
- **Samand (id 3) + police:** 4.498 x 1.720 x 1.460 m, wheelbase 2.671 m, 185/65 R15 (radius 0.3105 m), hub x ±0.725 / ±0.720; chrome 2-bar grille, corner lamps, 5-spoke alloys. Police livery and roof light bar retained.
- **Pickup (id 4, «وانت نیسان»):** built as the Iranian Zamyad Z24 / Nissan Junior single cab: 4.790 x 1.780 x 1.720 m, wheelbase 2.695 m, 185 R14 (radius 0.31 m), open bed with inner walls and tailgate handle, chrome-bar grille, chrome door handles.
- **Motorcycles:** CG125-style commuter (id 6, round chrome lamp, rack, chrome mudguards), CB125S-style sport (id 5, fairing + screen, tail cowl), CB400-style inline four (id 9, four headers, stepped seat, twin shocks), XL125-style trail (id 10, 21/18-inch wheels, high front mudguard, high exhaust). All use spoked wheels; `seatRider` lift for id 10 changed from +0.13 to +0.03 because the bike body is no longer lifted as a whole (the bigger wheels lift it naturally).
- **Paykan Classic (id 11):** 4.270 x 1.650 x 1.420 m, wheelbase 2.500 m, 175 R13 (radius 0.305 m), hub x ±0.665 / ±0.655; round lamps in chrome bezels, chrome 3-bar grille, chrome bumpers and handles, chrome-capped steel wheels.
- **405 GLX (id 7):** same 405 shell dimensions (4.408 x 1.694 x 1.406 m, wheelbase 2.669 m, 185/65 R14) but its own wide 3-bar chrome grille with two dividers, slimmer lamps with chrome bezel and amber inner corner, 5-spoke alloys and chrome handles — checked to differ from the id 1 builder in paint, lamp and chrome triangle counts.
- **Bug fixed on the way:** the kit's fuel filler door had inverted winding (invisible from outside); fixed before the renders.
- **Renders:** `refs/renders/<model>-{rear-centre,front-34-left,front-34-right,front-straight,side,night-city-driving}.png`, produced by `refs/preview-shell.mjs` in the same angles as the Soren and 405 renders.
- **Still needs the owner:** a real CB125S photo (Commons search found none) and an air-cooled XL125S / XL125 trail photo (only an XL125V Varadero was found); a real GLX front/wheel photo (Commons only has a plain 405 in Arak); more Samand and Paykan photos (one each). Also confirm the pickup body is the Zamyad / Nissan Junior (وانت نیسان) and whether the heavy bike should use cast alloys instead of spokes.
- **Verification:** `npm test` exit 0 — 56 PASS, 0 FAIL, including a new check per model (shell, symmetry, dimensions, wheels, lamps, deformation, traffic copy, far LOD, triangle caps) plus police Samand and GLX-vs-GL difference checks; `npm run build` exit 0 (`public/app.js` 1.1 MB).

Branch: `feat/vehicles-p405` (cut from `feat/vehicles-pride` head `0e0f5b7`). Soren work remains on `feat/vehicles-soren` and is approved on the preview. The Pride work is on `feat/vehicles-pride` and is approved on the preview too (commit `0e0f5b7`, preview workflow run `52652418583`, Pages deployment run `52652473774`). The 405 branch is not merged and not published. Version stays **1.20.1**; `main` untouched.

## Vehicle inventory (ids are frozen: saves, traffic, police and prices depend on them)

| id | نام | kind | model today | visual overhaul |
| -- | --- | ---- | ----------- | --------------- |
| 0 | پراید ۱۳۱ | car | **`src/pride.js`** | **Pride 131 rebuild done, approved on preview** |
| 1 | پژو ۴۰۵ | car | **`src/p405.js` (new, this branch)** | **405 GL rebuild done** |
| 2 | پژو ۲۰۶ | car | **`src/p206.js`** | **206 rebuild done (wave 2, not merged)** |
| 3 | سمند | car / police | **`src/samand.js`** | **Samand + police rebuild done (wave 2, not merged)** |
| 4 | وانت نیسان | car | **`src/pickup.js`** | **Zamyad / Nissan Junior pickup done (wave 2, not merged)** |
| 5 | موتور | bike | **`src/cb125.js`** | **CB125S sport rebuild done (wave 2, not merged)** |
| 6 | موتور | bike | **`src/cg125.js`** | **CG125 city rebuild done (wave 2, not merged)** |
| 7 | پژو ۴۰۵ GLX | car | **`src/p405glx.js`** | **405 GLX rebuild done, differs from GL (wave 2, not merged)** |
| 8 | سمند سورن | car | **`src/soren.js` (new, on `feat/vehicles-soren`)** | **Soren Plus done — approved to preview** |
| 9 | موتور | bike | **`src/cb400.js`** | **CB400 heavy rebuild done (wave 2, not merged)** |
| 10 | موتور | bike | **`src/xl125.js`** | **XL125 trail rebuild done (wave 2, not merged)** |
| 11 | پیکان کلاسیک | car | **`src/classic.js`** | **Paykan Classic rebuild done (wave 2, not merged)** |

Physics, collision sizes (`sizes[8] = [1.84, 4.56]`, `sizes[0] = [1.63, 4.02]`, `sizes[1] = [1.8, 4.52]`), prices, the garage, saves (`farar1`, `farar1-backup`), multiplayer, safe house, car-vs-pedestrian and car-vs-armed-enemy collisions are unchanged. `src/soren.js`, `src/pride.js` and `src/p405.js` only replace the **visual** models for ids 8, 0 and 1. id 7 (405 GLX) still uses `localCar` and stays visually different.

## Samand Soren (id 8) — Soren Plus refine — done, approved to preview

**Status: done and approved-to-preview.** The Plus model is on `feat/vehicles-soren` and was published to the preview site earlier; it is not merged to `main`.

**Trim built: Samand Soren Plus, consistently front to rear** (white in the renders). The earlier first pass mixed classic Soren grille/lamp shapes with a Plus-style rear; this pass replaces the front and rear with one Plus design.

### References and photo → part map

The owner's five attached photos could not be opened in this environment. The local Soren Plus reference images in `refs/` (`soren_plus_front.jpg`, `soren_plus_rear.jpg`, plus `crop_plus_*.jpg`) match photos 1 and 2 and were viewed directly. Photos 3–5 drove only the parts listed below, per the owner's written description.

| source | what it drove |
| ------ | ------------- |
| Photo 1 — rear street, white Soren Plus (`refs/soren_plus_rear.jpg`) | Rear face: narrow wide LED lamps — thin red strip on the boot lid, clear inner window, outer element wrapping the quarter and curling in at the bottom; low thin red bumper reflectors; plate recess with grab strip; raised lid crease and trailing lip; thin C-pillar, upright rear glass, level rear shoulder; oval handles. |
| Photo 2 — studio 3/4 front, white (`refs/soren_plus_front.jpg`) | Front: wide shallow chrome-surround grille with three chrome bars over dark gaps; swept angular head lamps with black housings, chrome reflectors and amber outer corners; rectangular fog lamps low in the bumper; black lower intake between them; eight-spoke alloys with dark pockets; roof antenna near the rear of the roof; body-colour mirrors with turn-signal strip. |
| Photo 3 — studio 3/4 front, silver | Only hood crease convergence and the bumper/intake outline; its four-bar grille and five-spoke wheels were **not** copied. |
| Photo 4 — straight-on front, white | Two hood creases from cowl to grille converging forward; grille set between the lamps and not reaching the bumper; inner lamp edge angling down toward the grille; wide lower intake outline with corner fog housings; two wipers; antenna at the top centre of the roof (fitted at the rear roof position). |
| Photo 5 — interior | Grey dashboard with soft upper section and darker lower; central stack with radio above A/C controls; three-spoke steering wheel; automatic selector beside the handbrake; two front seats with separate headrests; rear bench; door cards with armrests; rear-view mirror and sun visors; parcel shelf and high-mount stop lamp. |

No badges, model names, plate characters or readable text are modelled. The grille centre is left empty; the boot handle is a black grab strip with a small blank chrome insert; the front and rear plate holders are blank (the game's existing `tagCar` fictional tags still sit in the holders at runtime, as on every driveable car).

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

### Reference photos (not committed, kept in local `refs/`)

- Local primary references: `refs/soren_plus_front.jpg`, `refs/soren_plus_rear.jpg` (Soren Plus, 1280×768), with detail crops `refs/crop_plus_front.jpg`, `refs/crop_plus_wheel.jpg`, `refs/crop_plus_rear_lamp.jpg`, `refs/crop_plus_bumper.jpg`.
- Wikimedia Commons Soren Plus (trim comparison, source of the local Plus references): [front](https://commons.wikimedia.org/wiki/File:IKCO_Soren_Plus_01_2023-06-30.jpg), [rear](https://commons.wikimedia.org/wiki/File:IKCO_Soren_Plus_02_2023-06-30.jpg) — CC BY-SA 4.0, قندون.
- Earlier classic-Soren references (shared proportions only, not used for Plus grille/lamps): [2012 silver front](https://commons.wikimedia.org/wiki/File:2012_IKCO_Samand_Soren_silver_front.jpg), [2012 silver rear](https://commons.wikimedia.org/wiki/File:2012_IKCO_Samand_Soren_silver_rear.jpg) — CC0, Throwawayacc222; [Soren EL](https://commons.wikimedia.org/wiki/File:Soren_EL.jpg), [Soren ELX](https://commons.wikimedia.org/wiki/File:Soren_ELX.jpg), [Soren ELX X](https://commons.wikimedia.org/wiki/File:Soren_ELX_X.JPG) — CC BY-SA 4.0, Diako1971; [Soren in Kermanshah](https://commons.wikimedia.org/wiki/File:Soren_in_Kermanshah.jpg) — CC BY-SA 3.0, Drsaeed90.

### Geometry — parts, lamps, cabin

- **Body shell**: longitudinal profile functions (`xMax`, `shoulderY`, `hoodY`, `deckY`, `roofY`, `edgeX`, `edgeY`, `sideX`, `topRowX`) drive curved side shells with rolled arch lips (`ARCH = 0.355`), the level Plus rear shoulder (`shoulderY` 1.018→1.046→1.016 from the rear door to the tail), a more upright rear glass, a thinner C-pillar, a raised boot deck and a bumper-profile loft front and rear. Hood now has **two creases** (ridge + trough) that run from the cowl to the grille and converge slightly forward.
- **Front face and grille**: front face denser (32×11); grille is a rounded trapezoid, `top 0.846 / bottom 0.704`, half-width `0.395 / 0.34`, with a thicker chrome surround, dark backing, **three chrome horizontal bars** and five black vertical dividers; no badge. It sits between the lamps and does not reach the bumper.
- **Head lamps**: rebuilt as swept angular Plus units starting beside the grille (`x 0.405`), wrapping the fender corner and extending 0.17 m onto the fender. Black housing and inner bezel, satin chrome reflector field, twin round low/high-beam reflector bowls, slim warm position strip along the bottom, dark divider between bowls, amber ribbed corner chamber, slim amber indicator overlay, clear outer lens.
- **Tail lamps**: rebuilt as narrow, wide units. Outer piece starts at the boot shut line (`x 0.585`), wraps the corner and 0.16 m onto the quarter, with the lower edge curling inward/up at the quarter tip (`oBot` dip). Red lens field with two thin bright LED strips, clear ribbed inner window on the face (reverse overlay), amber hazard overlay on the quarter wrap, dark red outer lens, black housing bezel. Inner boot-lid piece (`x 0.332–0.585`, height 0.806–0.888) carries one continuous thin red LED strip. Brake, reverse and hazard layers still follow `roll()`.
- **Front bumper**: wide lower intake (`x ±0.365`, y 0.283–0.408) with three slats and three dividers; body-colour corner lips; rectangular fog lamps at `x ±0.565` (black housing, reflector, bright core, chrome frame, clear lens); slim blank plate holder with two screws; lower dark lip.
- **Rear face and boot**: plate recess frame `±0.318`, shaded paint floor, black grab strip with blank chrome insert; raised horizontal lid crease (`y 0.846/0.833/0.818`, slightly lighter) and trailing lip added to `addTrunk`; trunk roll-over and shut seams retained.
- **Rear bumper**: low thin red reflectors on both corners (`x 0.535–0.730`, `y 0.316–0.350`, black surround + red strip + bright centre), parking-sensor dots. Reflector sampler now uses the rear face function and correct winding on both sides.
- **Wheels**: `sorenWheel()` now builds an **eight-spoke alloy** with wider outer shoulders, dark pockets between the spokes, dark barrel, rim lip, brake disc, four lug holes and a chrome centre cap (`15"` tyre, `WR 0.3105`).
- **Details**: antenna moved to the rear of the roof (`z 0.78`); mirrors keep the body-colour housing with a slimmer turn-signal strip across the front; smaller oval pull handles; body-colour ribbed side mouldings; door seams; amber side repeaters; fuel door on the left rear quarter; exhaust tip, underbody pan and arch liners.
- **Cabin** (for exterior views; the in-car camera still uses `src/cabin.js`): grey dashboard with curved soft upper pad and darker lower, binnacle with two instrument dials, central stack with radio above A/C controls and three knobs, centre tunnel, automatic selector gate/stalk/leather knob with the handbrake lever beside it, **three-spoke steering wheel** with a blank oval centre cap and column, two front seats with separate headrests and steel posts, rear bench with two headrests, parcel shelf, door cards with armrests, headliner, rear-view mirror, two sun visors and the high-mount stop lamp.

### Materials (unchanged setup: 7 material meshes for the player's car, plus dynamic lamp meshes)

`paintMat` MeshPhysicalMaterial (clearcoat 1, clearcoatRoughness 0.07, metalness 0.42, roughness 0.36), `trimMat` standard (black plastic, matte plastic, rubber, seal, steel), `chromeMat` (chrome and alloy, metalness 0.95, roughness 0.2), `glassMat` physical transparent (0.62, tinted windshield and side glass, depthWrite off), `lensMat` physical transparent (0.34, clear lamp lenses), `litMat` basic vertex colour (lamp interiors, reflectors, amber/red cells, lit lens colour), `interiorMat` Lambert (fabric, leather, grey dash, carpet, headliner). Paint, trim, chrome, glass and lens keep the project's existing `skyPatch` environment/Fresnel injection. Vertex colours carry paint, rubber, plastic, fabric, leather, reflectors, LED cells and lens tints.

### Budget (measured in `test.mjs` and `refs/measure.mjs`)

| mesh | triangles |
| ---- | --------- |
| paint shell | 8 274 |
| trim incl. tyres / dark wheel parts | 8 436 |
| chrome / alloy incl. wheel faces | 1 620 |
| glass | 736 |
| lamp lenses | 472 |
| lit lamp interiors / reflectors / lit lens colours | 1 036 |
| interior | 2 448 |
| brake / reverse / hazard layers (hidden unless active) | 156 / 24 / 72 |
| **player's car total** | **23 280** (was 24 742, −1 462; test cap 20 000–60 000) |
| traffic / parked Soren (no interior, 12-segment static wheels) | **19 830** total, 19 220 visible in 6 body meshes (was 20 248; test cap 13 000–21 000) |
| far LOD (`sorenFar`, one vertex-colour Lambert mesh) | **610** (was 466; added slim lamps, low reflectors and three-bar grille) |

Per-material counts are from the offline preview and include the four wheels in `trim`/`chrome`; the measured player total is from `automobile()` in `test.mjs`.

**Draw calls** (visible meshes at rest, counted in `refs/measure.mjs`): **14 for the player's car** — 7 material meshes (paint, trim, chrome, glass, lens, lit, interior), 2 number-plate label planes, 4 wheel hub meshes and 1 baked ground-shadow plane; plus up to 3 hidden dynamic lamp meshes when braking / reversing / hazards are active. **7 per traffic copy** (6 body meshes + shadow plane); the far LOD is 1 mesh and replaces the traffic chassis beyond the quality distance (`setCarRange`). The earlier note counted 12 because it omitted the two plate label planes and the shadow plane.

### Verification

| command | result |
| ------- | ------ |
| `node --check src/soren.js refs/preview.mjs` | pass |
| `npm test` | **45 PASS, exit 0**; Soren line reports 23 280 triangles |
| `npm run build` | pass (built and published to preview; earlier pass 994.2 kB) |

The existing Soren checks still pass: finite parts, mirror symmetry, body width 1.72 m, roof 1.46 m, width with mirrors < 2.01 m, length 4.4–4.62 m, wheel radius 0.3105, hubs ±0.725/0.720, wheelbase 2.671, clearcoat, brake/reverse/hazard response, deformation, traffic clone and far LOD, and triangle caps. `refs/measure.mjs` was added as a local dev helper; `refs/` is not committed.

## Saipa Pride 131 SE (id 0) — curved-shell rebuild — done, approved on preview

**Status: done and approved on the preview.** The Pride is on `feat/vehicles-pride` at `0e0f5b7` and was published to <https://gvhd76.github.io/farar-city/preview/> with the refined Soren Plus; `main`, the live root and version 1.20.1 were not changed. Not merged.

**Built:** `src/pride.js` is a self-contained curved-shell builder copied in structure from `src/soren.js`: the same `Part` mesh builder, profile functions, `finish` / `dynamic` / `deform` contract, traffic and far-LOD pipeline, and the same 7-material `skyPatch` setup (paint, trim, chrome, glass, lens, lit, interior; private material cache key prefixed `pride`). No badges, names, plate text or logos. The chassis collision size stays `[1.63, 4.02]`. Only `src/models.js` was rewired for id 0 (`prideCar`, `prideWheel`, `prideFar`, `tagCar` dimensions 3.788 / 3.735 / 0.706).

### References and specifications

- Notes, licences and all spec sources: `refs/pride/NOTES.md`.
- Real photos saved in `refs/pride/`: `front-34.jpg` and `rear.jpg` (2013 Saipa Pride 131 SE, Tehran — Jeeputer, CC BY-SA 4.0), `side.jpg` (2024 Saipa 131 SE — قندون, CC BY 4.0), `wheel-closeup.jpg` (crop of that side photo showing the 13-inch steel wheel and small hubcap), `straight-front.jpg` (Kia-badged Pride sedan in Iran — Milad Mosapoor, Attribution), `front-34-left.jpg` (Pride GLXi sedan — auoob-farabi / Mr.choppers, CC BY 3.0). All are public-road Commons photos, no game screenshots.

| item | value | source |
| ---- | ----- | ------ |
| length | 3.935 m | fa Wikipedia (Pride sedan infobox) |
| width | 1.605 m | fa Wikipedia |
| height | 1.455 m | fa Wikipedia |
| wheelbase | 2.345 m (axles −1.21 / +1.135) | fa Wikipedia |
| tyres | 165/65 R13 front and rear (`WR = 0.27275`, rim 0.1651) | car.ir 131 SE specification sheet |
| kerb weight | 915 kg | car.ir 131 SE |
| ground clearance | **≈160 mm, unverified for the 131 SE** | WA-platform figure (Kia Pride / Ford Festiva); not listed on car.ir's 131 SE sheet or the fa Wikipedia infobox. Rocker is modelled at 0.19 m, bumper lips at 0.16–0.19 m. |

Compared with the Soren, the Pride is 0.60 m shorter, 0.115 m narrower, has a 0.326 m shorter wheelbase, and rides on smaller 13-inch wheels with taller body proportions.

### Geometry — parts, lamps, cabin

- **Body shell:** longitudinal profile functions (`xMax`, `shoulderY`, `hoodY`, `deckY`, `roofY`, `edgeX`, `edgeY`, `sideX`, `topRowX`) drive curved side shells with rolled arch lips (`ARCH = 0.318`), a flat bonnet, a strong shoulder crease, a boxy cabin set forward with upright windscreen/rear glass and a thin C-pillar, a short boot with trailing lip, and bumper-profile lofts front and rear. Arch liners and an underbody pan close the gap beneath the sills.
- **Front face and grille:** squared-off nose with a wide, shallow body-colour grille surround, dark backing and **two horizontal chrome bars**; small blank black plate holder on the bumper; narrow lower slot in the dark plastic bumper; blank oval badge area (no badge).
- **Head lamps:** broad rectangular units with clear main lens, lit reflector field, warm position strip and amber outer corner/indicator chamber; clear lens mesh over the lit cells.
- **Tail lamps:** rectangular corner units with red lens field, clear reverse window, amber hazard layer on the corner wrap, lit reflector cells and dark housing; boot-lid section is plain paint (no light bar), matching the 131 SE. Brake, reverse and hazard follow the same `roll()` interface as Soren.
- **Wheels:** 13-inch steel rims (`prideWheel`) with dark barrel, bright steel rim lip, brake drum, four lug positions and small silver-grey 5-slot hubcaps; 165/65R13 tyre profile with plain sidewall. Traffic copies use 12-segment static wheels.
- **Details:** black door handles and rubbing strips, amber side repeaters, fuel door on the left rear quarter, black mirrors, roof antenna near the front of the roof, single exhaust tip on the left, underbody pan and dark sill/rocker.
- **Cabin (exterior views only; the in-car camera still uses `src/cabin.js`):** grey dashboard, instrument binnacle, centre stack with radio and A/C controls, manual gear lever and handbrake, three-spoke steering wheel, two front seats with separate headrests, rear bench, door cards, headliner, rear-view mirror, sun visors, parcel shelf and high-mount stop lamp.

### Budget (measured in `test.mjs` and `refs/measure-pride.mjs`)

| mesh | triangles |
| ---- | --------- |
| paint shell | 5 322 |
| trim (body only; tyres and dark wheel parts are in the wheel hubs) | 2 292 |
| chrome (body only) | 84 |
| glass | 428 |
| lamp lenses | 120 |
| lit lamp interiors / reflectors / lit lens colours | 284 |
| interior | 2 168 |
| body subtotal (7 material meshes) | 10 698 |
| 4 player wheel hubs | 4 × 788 = 3 152 |
| 2 number-plate label planes | 4 |
| baked ground-shadow plane | 2 |
| brake / reverse / hazard layers (hidden unless active) | 32 / 12 / 32 |
| **player's car total** | **13 932** (visible at rest 13 856) — **9 348 below Soren's 23 280**, under the 23 280 cap |
| traffic / parked Pride (no interior, static wheels merged into trim/chrome) | **11 854** total including the far LOD; visible body 11 254 + shadow 2 = **11 256** |
| far LOD (`prideFar`, one vertex-colour Lambert mesh, hidden in parked/pride) | **598** (below Soren's 610) |

**Draw calls** (visible meshes at rest, counted in `refs/measure-pride.mjs`): **14 for the player's car** — 7 material meshes (paint, trim, chrome, glass, lens, lit, interior), 2 number-plate label planes, 4 wheel hub meshes and 1 baked ground-shadow plane; plus up to 3 hidden dynamic lamp meshes when braking / reversing / hazards are active. **7 per traffic copy** (6 body meshes including merged static wheels + shadow plane). **1 mesh** for the far LOD, which replaces the traffic chassis beyond the quality distance.

### Verification

| command | result |
| ------- | ------ |
| `node --check src/pride.js` | pass |
| `npm test` | **pass, exit 0**; includes a new Pride check (finite parts, symmetry, 3.935 × 1.605 × 1.455 m proportions, 13-inch wheels, wheelbase 2.345, clearcoat, brake/reverse/hazard response, deformation, traffic clone, far LOD, triangle cap) and reports 13 932 triangles |
| `npm run build` | pass (exit 0); output included `public/samples.bin 803 664 bytes` and a rebuilt `public/app.js` (1.0 MB). Build output in `public/` was restored/removed before committing, as the built files are not part of the source change. |

`refs/measure-pride.mjs` and `refs/preview-pride.mjs` are local dev helpers; see `refs/pride/NOTES.md` for the reference sources.

### Renders (software rasteriser, local `refs/renders/`)

Offline renders were made with the Pride version of the Node software rasteriser (`refs/preview-pride.mjs`) from the same camera angles as Soren's renders, saved with a `pride-` prefix so Soren's images are kept:

- `refs/renders/pride-rear-centre.png` — rear centre
- `refs/renders/pride-front-34-left.png` — front 3/4 left (camera at the car's front-left)
- `refs/renders/pride-front-34-right.png` — front 3/4 right
- `refs/renders/pride-front-straight.png` — straight-on front
- `refs/renders/pride-night-city-driving.png` — night city driving (front 3/4)
- `refs/renders/pride-side-check.png` — extra side-profile check

As with Soren, the preview paints its own night backdrop and is **not the game renderer**: real Three.js materials, clearcoat reflections, transparency sorting, shadows and lamp brightness were not seen in-game.

### What still differs from the photos

- The shell remains a clean curved-shell approximation: bumper faces show broad soft radii and faceting, wheel-arch lips and shut lines are surface strips rather than true gaps, and the boot/quarter and bumper-to-body transitions are simpler than the real pressings.
- The rectangular lamps read as clean blocks with a bright reflector field; the real units have finer ribbing, a deeper amber corner chamber and more sculpted reflector detail. Clear lenses read flat/pearl in the software preview.
- The grille is two chrome bars over a dark field inside a body-colour surround; the real 131 SE has slightly deeper bars and a fine mesh texture behind them, and the lower bumper slot is simpler than the real pressing.
- Steel wheels approximate the real rim/hubcap profile; the hubcap's five slots are visible but the real cap has a more domed profile and finer stamping. Tyre sidewalls are plain.
- Mirrors, door handles and rubbing strips are simple shapes; the real car's mirror base and door-handle recesses are more detailed.
- The interior is deliberately low-poly (blocky dash, seats and controls) and was only checked through the windows / software preview.
- The roof and flat panels can read grey in the software preview because of its Fresnel/environment approximation; this is a preview shading issue, not verified in WebGL.
- No badges or readable text are present as required. Plate holders are blank geometry; the game still overlays its existing fictional `tagCar` plates at runtime.
- The night shot is a synthetic software backdrop, not the game city, with no real traffic, weather or dynamic shadows.
- **Unverified:** ground clearance for the 131 SE specifically, exact wheel offset/rim width, track width, plan-view body shape and the real 131 SE brochure/body drawings.


### Renders (software rasteriser, local `refs/`)

Offline renders were made with the existing Node software rasteriser (`refs/preview.mjs`), extended with the requested camera angles and a synthetic night-city backdrop. They are saved in `refs/renders/`:

- `rear-centre.png` — rear centre
- `front-34-left.png` — front 3/4 left (camera at the car's front-left)
- `front-34-right.png` — front 3/4 right
- `front-straight.png` — straight-on front
- `night-city-driving.png` — night city driving (front 3/4)
- `cabin-interior.png` — additional close view of the cabin

The preview paints its own night backdrop (skyline, lit windows, lamp bokeh, wet-road streaks, headlight pools and lamp halos). It is **not the game renderer**: real Three.js materials, clearcoat reflections, transparency sorting, shadows and lamp brightness were not seen.

### What still differs from the photos

- The shell is still a clean curved-shell approximation: bumper faces show broad soft radii and faceting, wheel-arch lips and shut lines are surface strips rather than true gaps, and the boot/quarter and bumper-to-body transitions remain simpler than the pressings.
- Tail lamps read as thin red strips plus a corner wrap; the real units have finer LED/clear segmentation and a more pronounced downward/inward curl of the outer element. The dark-red glass is approximated by a translucent lens over red backing.
- Head lamps now have twin round chrome bowls, but the real reflectors are larger and more sculpted, and the swept inner tip toward the grille is simplified. The clear lens reads flat/pearl in the software preview.
- The amber corner chambers and mirror strips use the always-lit lamp material, so they look lit in daylight previews; in-game light behaviour needs checking.
- Wheels are eight tapered spokes with dark pockets, not the exact Plus forging profile; tyre sidewalls are plain.
- The interior is deliberately low-poly: dash soft pad, radio/A-C stack, dials, seats and bench are blocky approximations and were only checked through the windows / a close software view.
- The roof can read grey in the software preview because of its Fresnel/environment approximation; this is a preview shading issue, not verified in WebGL.
- No badges or readable text are present as required. Plate holders are blank geometry; the game still overlays its existing fictional `tagCar` plates at runtime.
- The night shot is a synthetic software backdrop, not the game city, with no real traffic, weather or dynamic shadows.
- Ground clearance, exact wheel offset/rim width, plan view and dimensioned body drawings are still unverified.

## Peugeot 405 GL (id 1) — curved-shell rebuild

**Built:** `src/p405.js` is a self-contained curved-shell builder copied in structure from `src/pride.js` / `src/soren.js`: the same `Part` mesh builder, profile functions (`xMax`, `shoulderY`, `hoodY`, `deckY`, `roofY`, `edgeX`, `edgeY`, `sideX`, `topRowX`), `finish` / `dynamic` / `deform` contract, traffic and far-LOD pipeline, and the same 7-material `skyPatch` setup (paint, trim, chrome, glass, lens, lit, interior; private material cache key prefixed `p405`). The lamp layers match Soren and Pride: head lamps (lit reflectors + clear lens), stop/brake, reverse and hazard on the dynamic meshes driven by `roll()`, plus the baked ground-shadow plane. No badges, names, plate text or logos. The chassis collision size stays `[1.8, 4.52]`. Only `src/models.js` was rewired for id 1 (`p405Car`, `p405Wheel`, `p405Far`, `tagCar` dimensions 4.32 / 4.34 / 0.655). id 7 (405 GLX) still uses `localCar` and keeps its own shape (checked in the test).

### References and specifications

- Notes, licences and all spec sources: `refs/p405/NOTES.md`.
- Real photos saved in `refs/p405/`: `front-34-left.jpg` and `front-34-right.jpg` (Iranian-built pre-facelift 405 in Iran / Arak — Parsa 2au CC BY-SA 4.0; gire_3pich2005 FAL), `straight-front.jpg` and `rear.jpg` (1992 405 GLT 1.6i, same pre-facelift body — Rutger van der Maar, CC BY 2.0), `side.jpg` (405 sedan side profile — 328cia, public domain), `wheel-closeup.jpg` (14-inch steel wheel with dome hubcap and bumper strip — gire_3pich2005, FAL), `rear-in-iran.jpg` (later Iranian 405 GLX rear, kept only to see what id 7 looks like so the two stay distinct — gire_3pich2005, FAL). All are public-road Commons photos, no game screenshots.

| item | value | source |
| ---- | ----- | ------ |
| length | 4.408 m | en / fa / fr / de / pl Wikipedia |
| width (body) | 1.694 m used in the model | sources give 1,690–1,716 mm (fa 1,704, fr/pl 1,714, en 1,716 likely with mirrors, de 1,695–1,715, it 1,690) |
| height | 1.406 m | fr / de / pl Wikipedia (it 1,410; en/fa range 1,390–1,450) |
| wheelbase | 2.669 m (axles −1.355 / +1.314; front overhang 0.849, rear overhang 0.890) | en / fa Wikipedia (pl 2,670) |
| track front / rear | 1.418 / 1.414 m — **unverified**, hubs at ±0.709 / ±0.707 | commonly quoted figure; web search unavailable |
| tyres | 185/65 R14 (`WR = 0.29805`, rim 0.1778) | car.ir 405 GLX / SLX sheets |
| kerb weight | 1,020–1,100 kg across GL/GLX (`dims.kerbKg = 1060` mid value) | en Wikipedia lower bound; car.ir GLX 1,100 kg, SLX 1,120 kg |
| ground clearance | **≈140 mm, unverified** | no reliable source found; model sets the rocker at 0.175 m and the floor at 0.19 m |

The 405 is 0.473 m longer, 0.089 m wider, 0.049 m lower and has a 0.324 m longer wheelbase than the Pride, with a longer bonnet and a bigger rear overhang. It is 0.126 m shorter and 0.054 m lower than the Soren Plus, on 14-inch steel wheels instead of 15-inch alloys.

### Geometry — parts, lamps, cabin

- **Body shell:** curved side shells with rolled arch lips (`ARCH = 0.34`), long flat bonnet with two shallow creases (ridge + trough) running from the cowl to the grille, a slim body-side crease running under the glass from the front wing to the tail, an upright glasshouse with thin A and B pillars and a black B-pillar/rear-door frame, a short high boot with trailing lip, and bumper-profile lofts at both ends. Arch liners and an underbody pan close the gap beneath the sills.
- **Front face and grille:** wide slim grille (`top 0.792 / bottom 0.736`, half-width 0.355 / 0.335) with a thin chrome edge, dark recessed backing, three fine bright bars and black dividers; no badge. Blank plate holder sits on the bumper face.
- **Head lamps:** broad rectangular units starting beside the grille (`x 0.37`), sitting flush under the bonnet line, wrapping the fender corner and 0.08 m onto the fender. Black housing and bezel, two reflector cells, warm position strip along the bottom, black divider, amber corner chamber and rib, slim amber indicator overlay, clear outer lens.
- **Tail lamps:** wide rectangular corner units from `x 0.47`, red lens field with brighter red bands, clear reverse window, amber hazard layer on the quarter wrap, dark red outer lens and black bezel. Stop, reverse and hazard follow the same `roll()` interface as Soren and Pride.
- **Rear face and boot:** pre-facelift black ribbed panel across the boot face between the lamps (dark panel with six ribs), blank plate holder above the bumper, boot lid shut seam and lid lip, trailing boot roll-over. The later GLX body-colour boot and lamps are deliberately not copied (id 7 keeps them).
- **Bumpers:** simple body-colour front and rear bumpers with a dark lower lip, a narrow lower air slot, and a thin black rubbing strip wrapping the corners at the same height as the door strip.
- **Wheels:** 14-inch steel rims (`p405Wheel`) with 185/65 R14 tyre profile, dark barrel, bright steel rim lip, brake drum, and full dome hubcaps (stepped dish, blank centre, chrome ring, ten small vent slots). Traffic copies use 12-segment static wheels.
- **Details:** black door handles and mirrors, thin black side rubbing strip with a fine satin upper line, amber side repeaters, fuel door on the right rear quarter, aerial on the right front wing near the cowl, single exhaust tip on the left, underbody pan and dark sill/rocker.
- **Cabin (exterior views only; the in-car camera still uses `src/cabin.js`):** grey dashboard, instrument binnacle, centre stack with radio and heater controls, manual gear lever and handbrake, three-spoke steering wheel, two front seats with headrests, rear bench, door cards, headliner, rear-view mirror, sun visors, parcel shelf and high-mount stop lamp.

### Budget (measured in `test.mjs` and `refs/measure-p405.mjs`)

| mesh | triangles |
| ---- | --------- |
| paint shell | 5 100 |
| trim (body only; tyres and dark wheel parts are in the wheel hubs) | 2 820 |
| chrome (body only) | 488 |
| glass | 428 |
| lamp lenses | 120 |
| lit lamp interiors / reflectors / lit lens colours | 284 |
| interior | 2 168 |
| body subtotal (7 material meshes) | 11 408 |
| 4 player wheel hubs | 4 × 948 = 3 792 |
| 2 number-plate label planes | 4 |
| baked ground-shadow plane | 2 |
| brake / reverse / hazard layers (hidden unless active) | 32 / 12 / 32 |
| **player's car total** | **15 282** (visible at rest 15 206) — **7 998 below Soren's 23 280**, under the 23 280 cap |
| traffic / parked 405 (no interior, static wheels merged into trim/chrome) | **13 204** total including the far LOD; visible body 12 604 + shadow 2 = **12 606** |
| far LOD (`p405Far`, one vertex-colour Lambert mesh, hidden in parked/pride) | **598** (below Soren's 610) |

**Draw calls** (visible meshes at rest, counted in `refs/measure-p405.mjs`): **14 for the player's car** — 7 material meshes (paint, trim, chrome, glass, lens, lit, interior), 2 number-plate label planes, 4 wheel hub meshes and 1 baked ground-shadow plane; plus up to 3 hidden dynamic lamp meshes when braking / reversing / hazards are active. **7 per traffic copy** (6 body meshes including merged static wheels + shadow plane). **1 mesh** for the far LOD, which replaces the traffic chassis beyond the quality distance.

**Measured proportions** (`node` check on the geometry): painted shell length 4.410 m, body width 1.699 m, roof height 1.407 m, overall width with mirrors 1.835 m. The real car is 4.408 × 1.694 × 1.406 m.

### Verification

| command | result |
| ------- | ------ |
| `node --check src/p405.js src/models.js` | pass |
| `npm test` | **47 PASS, exit 0**; includes a new 405 check (finite parts, symmetry, 4.41 × 1.70 × 1.41 m proportions, 14-inch wheels, wheelbase 2.669, clearcoat, paint as first chassis mesh, brake/reverse/hazard response, deformation, traffic clone, far LOD, triangle cap, id 7 GLX still separate) and reports `15282 12604 598` |
| `npm run build` | pass (exit 0); output `public/samples.bin 803 664 bytes` and a rebuilt `public/app.js` (1.1 MB). Build output in `public/` was restored/removed before committing. |

`refs/measure-p405.mjs` and `refs/preview-p405.mjs` are local dev helpers; see `refs/p405/NOTES.md` for the reference sources.

### Renders (software rasteriser, local `refs/renders/`)

Offline renders were made with the 405 version of the Node software rasteriser (`refs/preview-p405.mjs`) from the same camera angles as Soren's and Pride's renders, saved with a `p405-` prefix:

- `refs/renders/p405-rear-centre.png` — rear centre
- `refs/renders/p405-front-34-left.png` — front 3/4 left (camera at the car's front-left)
- `refs/renders/p405-front-34-right.png` — front 3/4 right
- `refs/renders/p405-front-straight.png` — straight-on front
- `refs/renders/p405-side.png` — side profile
- `refs/renders/p405-night-city-driving.png` — night city driving (front 3/4)

As with Soren and Pride, the preview paints its own night backdrop and is **not the game renderer**: real Three.js materials, clearcoat reflections, transparency sorting, shadows and lamp brightness were not seen in-game. The faint pink patches near the cowl in the front views are the tail-lamp lenses showing through in the software preview (same preview artifact as the Pride front render), not geometry on the bonnet.

### What still differs from the photos

- The shell remains a clean curved-shell approximation: bumper faces show broad soft radii and faceting, wheel-arch lips and shut lines are surface strips rather than true gaps, and the boot/quarter and bumper-to-body transitions are simpler than the real pressings.
- The slim grille reads as three fine bright bars inside a thin chrome edge; the real grille has a finer mesh texture and slightly deeper chrome edge.
- The rectangular lamps read as clean blocks with a bright reflector field; the real units have finer ribbing and sculpted reflectors, and the clear lenses read flat in the software preview.
- The black ribbed rear panel is six simple ribs; the real panel has finer ribbing, a recessed lock and the model lettering, which is intentionally left out (no badges or text).
- Steel wheels approximate the real rim/hubcap profile; the dome hubcap is a stepped dish with ten simple slots, not the exact pressing. Tyre sidewalls are plain.
- Mirrors, door handles and rubbing strips are simple shapes; the real car's mirror base and handle recesses are more detailed.
- The interior is deliberately low-poly (blocky dash, seats and controls) and was only checked through the windows / software preview.
- No badges or readable text are present as required. Plate holders are blank geometry; the game still overlays its existing fictional `tagCar` plates at runtime.
- The night shot is a synthetic software backdrop, not the game city, with no real traffic, weather or dynamic shadows.
- **Unverified:** track width (1.418 / 1.414 m is commonly quoted, not confirmed from a fetched source), ground clearance, exact kerb weight of the plain GL, exact wheel offset/rim width, plan-view body shape, and the real pressings/brochure drawings. The in-game WebGL look of the 405 was not checked yet.

## Missing references (needed for a fully faithful model)

- Top / plan view photo or drawing of the Soren Plus (roof and glass plan, bumper plan).
- Side and rear technical drawings with dimensions (overhangs, arch radius, lamp sizes).
- Ground clearance figure for the Soren Plus.
- Exact wheel offsets / rim width (ET) for the 15" eight-spoke alloy.
- Official IKCO Soren Plus brochure or body repair manual (panel gaps, lamp part shapes).
- Pride 131 SE: a citable ground-clearance figure specific to the 131 SE (the 160 mm used is the WA-platform figure, not confirmed on car.ir or Wikipedia), track width, exact wheel offset/rim width (ET), and plan/side dimensioned drawings.
- Peugeot 405 GL: a citable source for front/rear track (1,418 / 1,414 mm is unverified), ground clearance, kerb weight of the plain GL, exact wheel offset/rim width (ET), and dimensioned side/plan drawings; a photo of the rear of a pre-facelift Iranian GL (the ribbed rear panel is taken from a European 1992 405 with the same body).

## Next steps

1. Look at the 405 (id 1) in a real browser / the game on `feat/vehicles-p405`: check stance on 14-inch steel wheels, the slim grille and rectangular lamps, the ribbed rear panel, paint and clearcoat, lamp brightness at night, hazard/brake/reverse layers, plate label fit on the blank holders, and traffic/police copies; tune materials if needed.
2. Look at the Pride (id 0) in the game on the preview; it is approved on the preview but the WebGL look was not reviewed here.
3. Rebuild the 405 GLX (id 7) later on the same `Part` builder with its own facelift front, body-colour boot and lamps, so it stays visually different from id 1.
4. Apply the same `Part`-builder approach to the remaining cars in order: 3 سمند, 2 پژو ۲۰۶, 4 پیکاپ; bikes afterwards.
5. Extend this file with each vehicle's references, budget and checks.
