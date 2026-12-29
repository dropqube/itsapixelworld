# The house file

This single JSON file produces the picture, doors, walking routes, signs and light in 3D. Nothing about a particular house is fixed in the program. Format version: 1 (draft).

The tables below are generated from `src/spec.ts` during the build, as are `house.schema.json` and the reference in the AI prompt. Checks and description therefore cannot drift apart.

## Rules in brief

- **Unit:** metres, decimal point. Angles in degrees.
- **Coordinates:** `[x, y]` as on the plan: x to the right, y **down**. Heights count upwards from the ground outside. All levels share the same origin.
- **Axis dimensions:** room edges and walls lie on the middle of the wall. Outer dimension = axis dimension + one wall thickness.
- **Sides:** `top`, `right`, `bottom`, `left` are the sides of the plan, not compass directions. `north` says where north is.
- **Identifiers:** each `id` exists only once in the whole file. Signs refer to it.
- **Leaving out is allowed:** if an optional field is missing, the default applies. Unknown fields are reported and ignored, unknown values are rejected.

```
 [0,0] ───────── x ─────────▶
   │   ┌───────────┬──────┐      wall "gf-top": from [0,0] to [6,0]
   │   │           │      │      door in "gf-inner": offset = distance from "from"
   y   │  living   │ bath │                          to the nearer edge
   │   │           /      │
   ▼   └────  ─────┴──────┘
```

## How it is checked

3D checks in four stages: readable JSON, structure and value ranges, relationships and geometry, reachability. A faulty file does not replace the house on display. The check report also lists outer dimensions, room areas and rooms that run into each other without a wall, which is where a forgotten inner wall shows up.

| Error (file is not loaded) | Note (file is loaded) |
| --- | --- |
| invalid or truncated JSON, with line | room area differs from the plan (`area`), from 8 % and 0.5 m² |
| required field missing, wrong type, unknown value (with suggestion) | a wall is missing along a room edge |
| dimensions in centimetres instead of metres | the figure cannot reach a room |
| duplicate `id`, reference to nothing | furniture stuck in a wall or in other furniture |
| rooms overlap, an outline crosses itself | a door on an upper floor leads into thin air |
| an opening sticks out of the wall or overlaps another | room without a roof or level above it |
| stairs steeper than 65°, or no space at the bottom or top (ahead or beside) | stairs over 42° without `"type": "space_saving"`, very thick slab |
| levels intersect | enclosed space without a room, window reaching into the sloping roof |

On the command line (Node.js 20 or newer): `IPW_LANG=en node pruefen.mjs house.json`. `house.schema.json` is included for editors with JSON Schema support. The schema only knows structure and value ranges, not geometry.

## Fields

{{TABELLEN}}

## Catalogues

### Openings

{{OEFFNUNGEN}}

### Room use

{{NUTZUNGEN}}

- **Facades:** {{FASSADEN}}, each with a colour of your choice
- **Floors:** {{BOEDEN}}
- **Outdoors only, in addition:** {{BOEDENAUSSEN}}
- **Wall patterns:** {{WANDMUSTER}}
- **Outdoor surfaces:** {{FLAECHEN}}
- **Kinds of values:** {{WERTE}}

### Furniture, devices, garden objects

{{KATALOG}}

### Furnishing the terrace

`furnish` on a surface of type `terrace` is optional: `dining` (dining area), `lounge` (lounge corner), `sun` (sun loungers) or `none` (add nothing). 3D picks the largest group that fits and keeps front doors, patio doors and paths clear. Under a roof it leaves out parasol, barbecue and fire bowl.

- If `furnish` is missing and there is no garden furniture yet, it furnishes the terrace itself. Very small terraces stay empty.
- If `furnish` is missing and there are pieces of your own from `items`, nothing is added.
- This furniture is not in the house file. Only when you move, turn or remove one of the pieces under **➕ Garden**, or place one yourself there, does 3D write all of them into the file as `items` and set `furnish` to `none`.

The **play tower** (`play_tower`) needs 5.2 × 3.6 m plus 80 cm each in front of the ramp and the slide. The slide points towards `facing`; seen from the front, the ramp is on the left and the swings are on the right.

### Mounting devices

Weather station, warning light, satellite dish, bird box, outdoor camera and outdoor light are optional. Without them the file is still complete. They can be added later in 3D under **➕ Garden** and saved with the house file.

| Place | What to give |
| --- | --- |
| Garden | `"at": [x, y]`, the device gets its own mast (not camera and light) |
| Carport, garden shed, canopy, fence | `"on": "<id>"` and `"corner"` or `"at"` |
| House roof | `"on": "<id of the roof>"` and `"corner"` or `"at"` |
| Side of the garden shed or carport post, wall devices only (wallbox, camera, light) | `"on": "<id>"`, `"facing"` as the side, `"corner"` or `"at"`, `"z"` as the height if needed |
| House wall | `"at"` in front of the outer side of the wall, `"facing"` away from the house, `"z"` as the height |

With `on` the height follows by itself, and with `corner` the device moves along when the part is moved:

```json
{ "id": "weather", "type": "weather_station", "on": "carport", "corner": "top_right" }
```

Several values at the same weather station share one sign. `wind` drives the wind wheel, `wind_dir` sets the vane (degrees the wind comes from, 0 = north).

The warning light (`warning_light`) needs no value in the file. It lights up when the warning sensor of the German Weather Service is linked in the 2D version and reports a warning.

### Coming and driving off

Whoever leaves the house or comes home according to Home Assistant walks between the front door and the edge of the plot. The car finds its way from its parking space to the edge. Both prefer paths (`path`) and the driveway (`drive`), which should therefore reach the edge of `plot`. If the car is boxed in, it simply disappears. The car that moves is the one with the sign of kind `car`, otherwise the first one.

### What follows by itself

Waste bins (`bins`) show the types, colours and order from the waste calendar of the 2D version when live. Without a calendar, general waste, organic, paper and recycling stand there in this order, as many as fit the width.

Animals, seasons and usable things need no information. Deciduous trees (`tree`) bear fruit in summer and autumn that falls when they are shaken, cherries only in summer. If you like, `fruit` says which kind (`apple`, `pear`, `plum`, `cherry`, `none`). Deciduous trees get a nest in spring and summer, a pond over 1.5 m² gets a duck, larger lawns get rabbits and a mole. The hedgehog and the leaf pile are under the tallest deciduous tree or wherever there is a `leaf_pile`. All of them move only on open lawn: walls, furniture, beds, paths and the pond are off limits.

## What version 1 cannot do

- Dormers, roof windows and mansard roofs. On a half-hipped roof the small hips have the same pitch as the rest of the roof. Several simple roofs can be combined.
- Split levels and height differences within a level, galleries and voids over two storeys (except the stairwell).
- Winding steps: bends of the walking line are shown as landings. Spiral stairs only work approximately.
- Curved walls (possible as short straight pieces), sloping ground, light wells.
- The swing direction of doors. The program chooses it.
- Turning furniture by angles other than 90°.
