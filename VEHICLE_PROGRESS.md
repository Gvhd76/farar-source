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
| 8 | سمند سورن | car | **`src/soren.js` (new, this branch)** | **Soren Plus refine done** |
| 9 | موتور | bike | `motorcycle` | not started |
| 10 | موتور | bike | `motorcycle` | not started |
| 11 | پیکان کلاسیک | car | `src/peykan.js` (custom, previous work) | reference for this pass |

Physics, collision sizes (`sizes[8] = [1.84, 4.56]`), prices, the garage, saves (`farar1`, `farar1-backup`), multiplayer, safe house, car-vs-pedestrian and car-vs-armed-enemy collisions are unchanged. `src/soren.js` only replaces the **visual** model for id 8.

## Samand Soren (id 8) — Soren Plus refine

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
| `npm run build` | not re-run for this pass (unchanged build inputs apart from `src/soren.js`; previous pass passed at 994.2 kB) |

The existing Soren checks still pass: finite parts, mirror symmetry, body width 1.72 m, roof 1.46 m, width with mirrors < 2.01 m, length 4.4–4.62 m, wheel radius 0.3105, hubs ±0.725/0.720, wheelbase 2.671, clearcoat, brake/reverse/hazard response, deformation, traffic clone and far LOD, and triangle caps. `refs/measure.mjs` was added as a local dev helper; `refs/` is not committed.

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

## Missing references (needed for a fully faithful model)

- Top / plan view photo or drawing of the Soren Plus (roof and glass plan, bumper plan).
- Side and rear technical drawings with dimensions (overhangs, arch radius, lamp sizes).
- Ground clearance figure for the Soren Plus.
- Exact wheel offsets / rim width (ET) for the 15" eight-spoke alloy.
- Official IKCO Soren Plus brochure or body repair manual (panel gaps, lamp part shapes).

## Next steps

1. Look at id 8 in a real browser / the game: check paint and clearcoat, lamp brightness at night, hazard/brake/reverse layers, plate label fit on the blank holders, and roof shading; tune materials if needed.
2. Apply the same `Part`-builder approach to the remaining cars in order: 0 پراید, 1/7 پژو ۴۰۵, 3 سمند, 2 پژو ۲۰۶, 4 پیکاپ; bikes afterwards. (The earlier Pride 131 rebuild was superseded and `src/pride.js` does not exist; do not resume it unless asked.)
3. Extend this file with each vehicle's references, budget and checks.
