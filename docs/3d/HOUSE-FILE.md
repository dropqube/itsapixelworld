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

### House file (top level)

| Field | Required | Content | Meaning |
| --- | --- | --- | --- |
| `format` | yes | `"itsapixelworld-house"` | Identifier of the format. |
| `version` | yes | `1` | Version of the format. |
| `name` | yes | Text | Display name. No real name or address needed. |
| `north` | no | Number 0 to 360 ° | Where north points on the plan, clockwise: 0 = up, 90 = right, 180 = down, 270 = left. Default: `0`. |
| `plot` | no | `[x, y, width, depth]` | Plot section [x, y, width, depth]. If missing, 4 m of garden are laid out around the house. |
| `facade` | no | Object “Facade” | Look of the outer walls. |
| `levels` | yes | List of “Level” | Levels from bottom to top. |
| `stairs` | no | List of “Stairs” | Stairs between the levels. |
| `roofs` | no | List of “Roof” | Roofs. Several are possible (extension, garage, L-shaped house). |
| `chimneys` | no | List of `[x, y]` | Chimneys as a list of points [x, y]. |
| `outside` | no | Object “Outdoor area” | Garden, paths and outdoor devices. |
| `values` | no | List of “Value (sign)” | Signs with values. |
| `figure` | yes | Object “Figure” | Starting place and looks of the figure. |
| `family` | no | List of “Further person” | Further people, at most 5. They start next to the figure. |

### Facade (`facade`)

| Field | Required | Content | Meaning |
| --- | --- | --- | --- |
| `style` | no | `plain`, `clinker`, `brick`, `wood` | Render, clinker brick, light masonry or wooden cladding. Default: `brick`. |
| `color` | no | Colour `"#rrggbb"` | Colour of the outer wall. Default: `#e8d3b6`. |

### Level (`level`)

| Field | Required | Content | Meaning |
| --- | --- | --- | --- |
| `id` | yes | Identifier | Unique identifier in the whole file: lower-case letters, digits, _ and -. Error messages mention it. |
| `name` | yes | Text | Display name, for example “Ground floor”. |
| `elevation` | yes | Number -8 to 30 m | Height of the floor above the ground outside. Ground floor usually 0, cellar negative. Storey height = room height + slab. |
| `height` | yes | Number 1.8 to 6 m | Clear room height. |
| `rooms` | yes | List of “Room” | Rooms. They must not overlap. |
| `walls` | yes | List of “Wall” | Walls, outer and inner. |
| `openings` | no | List of “Opening” | Doors, windows and passages. |
| `furniture` | no | List of “Furniture, device or garden object” | Furniture and devices. |

### Room (`room`)

| Field | Required | Content | Meaning |
| --- | --- | --- | --- |
| `id` | yes | Identifier | Unique identifier in the whole file: lower-case letters, digits, _ and -. Error messages mention it. |
| `name` | yes | Text | Display name. |
| `use` | yes | `living`, `kitchen`, `hall`, `bedroom`, `kids`, `bath`, `office`, `utility`, `storage`, `cellar`, `garage`, `balcony` | Use. It determines floor and wall unless something else is given. |
| `outline` | yes | List of `[x, y]` | Outline as a list of corners [x, y]. The edges lie on the AXES of the walls, not on their inner side. Do not close it: the first point is not repeated at the end. |
| `area` | no | Number 0.3 to 500 m² | Area according to the plan. Strongly recommended: the check compares it with the outline and so finds misread dimensions. |
| `open` | no | true/false | true = in the open (balcony, loggia). Edges without a wall get a railing. Default: `false`. |
| `floor` | no | `oak`, `walnut`, `tiles_light`, `tiles_blue`, `tiles_dark`, `stone`, `concrete`, `carpet`, `deck` | Floor covering. |
| `wallStyle` | no | `plain`, `stripe`, `dots`, `tile`, `wood`, `brick` | Wall pattern. |
| `wallColor` | no | Colour `"#rrggbb"` | Wall colour. |
| `light` | no | true/false | Ceiling light in the evening. Default: `true`. |
| `entity` | no | Text | Home Assistant entity for the ceiling light. Only enter it if the user names it, never guess. They can also choose it under “Values”. |

### Wall (`wall`)

| Field | Required | Content | Meaning |
| --- | --- | --- | --- |
| `id` | yes | Identifier | Unique identifier in the whole file: lower-case letters, digits, _ and -. Error messages mention it. |
| `from` | yes | `[x, y]` | Start of the wall axis [x, y]. |
| `to` | yes | `[x, y]` | End of the wall axis [x, y]. Slanted walls are allowed. |
| `thickness` | yes | Number 0.05 to 0.8 m | Wall thickness. |

### Opening (`opening`)

| Field | Required | Content | Meaning |
| --- | --- | --- | --- |
| `id` | yes | Identifier | Unique identifier in the whole file: lower-case letters, digits, _ and -. Error messages mention it. |
| `type` | yes | `door`, `entrance`, `passage`, `glass_door`, `garage_door`, `window` | Type of opening. |
| `wall` | yes | Reference to an id | id of the wall on the same level. |
| `offset` | yes | Number 0 to 60 m | Distance from the "from" point of the wall to the nearer edge of the opening, measured along the wall. |
| `width` | no | Number 0.3 to 12 m | Width of the opening. |
| `height` | no | Number 0.3 to 5 m | Height of the opening. |
| `sill` | no | Number 0 to 3 m | Sill height. Greater than 0 only for windows. |
| `curtain` | no | Colour `"#rrggbb"` | Curtain colour (only windows and glass_door). |

### Furniture, device or garden object (`item`)

| Field | Required | Content | Meaning |
| --- | --- | --- | --- |
| `id` | yes | Identifier | Unique identifier in the whole file: lower-case letters, digits, _ and -. Error messages mention it. |
| `type` | yes | see catalogue | Type, see catalogue. |
| `at` | no | `[x, y]` | CENTRE [x, y]. Required unless the thing is mounted with "on". |
| `on` | no | Reference to an id | Outdoors only: what the thing is mounted on, as the id of a roof, carport, garden shed, canopy or fence. The height follows by itself. Wall devices (wallbox, camera, light) hang on the side of the garden shed or on a carport post: "facing" is the side, "z" the height (not required). |
| `corner` | no | `center`, `top_left`, `top_right`, `bottom_right`, `bottom_left` | Only with "on" and without "at": centre or corner of the part, as it lies on the plan. Default: `center`. |
| `facing` | no | `top`, `right`, `bottom`, `left` | Where the front points on the plan: up, right, down or left. A cupboard on the upper wall has "bottom". Default: `bottom`. |
| `size` | no | `[width, depth]` | [width, depth] seen from the front, before turning. If missing, the size from the catalogue applies. |
| `height` | no | Number 0.02 to 25 m | Height. If missing, the height from the catalogue applies. Mainly useful for trees, hedges and cupboards. |
| `z` | no | Number 0 to 4 m | Lower edge above the floor, only for things on a wall. Weather station, satellite dish and bird box hang on the wall with "z", without "z" they stand on a mast. |
| `color` | no | Colour `"#rrggbb"` | Main colour. |
| `look` | no | name or car file | Only for car: how the car looks. The 🚗 Car dialog fills this in, leave it out for a new house. |
| `fruit` | no | `apple`, `pear`, `plum`, `cherry`, `none` | Only for tree: the fruit that falls when it is shaken. If missing, 3D picks one. none = not a fruit tree. |
| `entity` | no | Text | Only for lamps (wall_lamp, lantern, floor_lamp, nightstand): the Home Assistant entity that a click switches. Only enter it if the user names it, never guess. |

### Stairs (`stair`)

| Field | Required | Content | Meaning |
| --- | --- | --- | --- |
| `id` | yes | Identifier | Unique identifier in the whole file: lower-case letters, digits, _ and -. Error messages mention it. |
| `from` | yes | Reference to an id | id of the lower level. |
| `to` | yes | Reference to an id | id of the upper level. |
| `path` | yes | List of `[x, y]` | Walking line along the middle of the stairs from the front edge of the lowest to the back edge of the top step. Two points = straight stairs. Every bend becomes a landing. U-shaped: four points. |
| `width` | yes | Number 0.5 to 3 m | Stair width. |
| `type` | no | `normal`, `space_saving` | space_saving = space-saving stairs with alternating treads. They may be steep without the check asking. Default: `normal`. |

### Roof (`roof`)

| Field | Required | Content | Meaning |
| --- | --- | --- | --- |
| `id` | yes | Identifier | Unique identifier in the whole file: lower-case letters, digits, _ and -. Error messages mention it. |
| `type` | yes | `gable`, `hip`, `half_hip`, `shed`, `flat` | Gable roof, hip roof, half-hipped roof, mono-pitch roof, flat roof. half_hip = gable roof whose gables are cut back by a small hip at the top (also called jerkinhead). |
| `area` | yes | `[x, y, width, depth]` | Covered area without overhang [x, y, width, depth], up to the OUTER SIDE of the walls. |
| `ridge` | no | `x`, `y` | Ridge direction: x = horizontal on the plan, y = vertical (gable and half-hipped roof; a hip roof always runs lengthwise). Default: `x`. |
| `hip` | no | Number 0.3 to 15 m | Only for half_hip: height of the small hips, measured vertically from the ridge down to their eaves above the gable. If missing, it is one third of the roof height. |
| `high` | no | `top`, `right`, `bottom`, `left` | High side (mono-pitch roof only). Default: `top`. |
| `pitch` | no | Number 1 to 70 ° | Roof pitch. Default: `35`. |
| `eaves` | no | Number 0 to 40 m | Height of the eaves above the ground. If missing, the roof rests on the topmost level below it. For a converted attic: floor height + knee wall. |
| `overhang` | no | Number 0 to 2 m | Roof overhang. Default: `0.5`. |
| `color` | no | Colour `"#rrggbb"` | Colour of the roof covering. Default: `#b8404e`. |
| `solar` | no | Object “PV-Module” | PV modules on this roof. |
| `porch` | no | Object “Roof extension on posts” | Roof that continues outwards with a bend on one eaves side and stands on posts (veranda, lean-to). |

### Roof extension on posts (`porch`)

| Field | Required | Content | Meaning |
| --- | --- | --- | --- |
| `side` | yes | `top`, `right`, `bottom`, `left` | Eaves side where the roof continues, as it lies on the plan. |
| `depth` | yes | Number 0.5 to 8 m | Depth from the house wall to the outer edge of the extension. |
| `height` | yes | Number 1.8 to 20 m | Height of the roof at the outer edge above the ground. Together with "eaves" it gives the pitch. |
| `from` | no | Number 0 to 60 m | Start along the roof side, measured from the left or upper end of "area". Default: `0`. |
| `width` | no | Number 0.5 to 60 m | Length along the roof side. If missing, up to the end of the side. |
| `posts` | no | whole number 0 to 12 | Number of posts, spaced evenly from end to end along the outer edge. Default: `3`. |

### PV-Module (`solar`)

| Field | Required | Content | Meaning |
| --- | --- | --- | --- |
| `side` | yes | `top`, `right`, `bottom`, `left` | Roof side, as it lies on the plan. |
| `columns` | yes | whole number 1 to 40 | Modules side by side, each about 1.10 m wide and 1.75 m high. |
| `rows` | yes | whole number 1 to 10 | Rows of modules above each other. |

### Outdoor area (`outside`)

| Field | Required | Content | Meaning |
| --- | --- | --- | --- |
| `areas` | no | List of “Outdoor surface” | Surfaces in the garden. |
| `items` | no | List of “Furniture, device or garden object” | Outdoor objects, same structure as furniture. |

### Outdoor surface (`area`)

| Field | Required | Content | Meaning |
| --- | --- | --- | --- |
| `type` | yes | `terrace`, `path`, `drive`, `bed`, `water`, `sand` | Type of surface. |
| `outline` | yes | List of `[x, y]` | Outline as a list of corners [x, y]. |
| `floor` | no | `oak`, `walnut`, `tiles_light`, `tiles_blue`, `tiles_dark`, `stone`, `concrete`, `carpet`, `deck`, `paving`, `cobble`, `gravel`, `gravel_lawn`, `grass_grid`, `bark` | Surface, for example gravel, gravel_lawn for a flowering gravel lawn or deck for wooden planks. If missing, type determines the look. |
| `furnish` | no | `dining`, `lounge`, `sun`, `none` | Only for type terrace: furnishing that 3D sets up by itself. dining = dining area, lounge = lounge corner, sun = sun loungers, none = nothing. If the field is missing and there is no garden furniture from items, it picks something itself. |

### Value (sign) (`value`)

| Field | Required | Content | Meaning |
| --- | --- | --- | --- |
| `id` | yes | Identifier | Unique identifier in the whole file: lower-case letters, digits, _ and -. Error messages mention it. |
| `kind` | yes | `pv`, `batt`, `wp`, `room`, `dhw`, `home`, `grid`, `car`, `vent`, `temp`, `wind`, `wind_dir`, `rain`, `other` | Kind of value, determines the colour of the sign. |
| `label` | yes | Text | Label. |
| `at` | yes | Reference to an id | What the sign is attached to: id of a room, piece of furniture, device or garden object, or "roof" for the roof. |
| `example` | yes | Number or text | Made-up sample value, number or text. It is shown as long as there is no connection to Home Assistant. |
| `exampleNight` | no | Number or text | Sample value for the night view. |
| `unit` | no | Text | Unit. From 1000 W it is shown in kW. |
| `entity` | no | Text | Home Assistant entity for this sign, for example for the temperature of a room. Usually not needed: 3D takes over what is set up in the 2D version by itself, the user picks the rest under “Values”. Only enter it if the user names it, never guess. |

### Further person (`companion`)

| Field | Required | Content | Meaning |
| --- | --- | --- | --- |
| `kind` | no | `classic`, `man`, `woman`, `boy`, `girl` | Looks as for `figure`. Default: `man`. |
| `hair` | no | `brown`, `black`, `blond`, `red`, `grey` | Hair colour. Default: `brown`. |

### Figure (`figure`)

| Field | Required | Content | Meaning |
| --- | --- | --- | --- |
| `level` | yes | Reference to an id | id of the level where it starts. |
| `at` | yes | `[x, y]` | Starting point [x, y], clear of furniture and walls. |
| `kind` | no | `classic`, `man`, `woman`, `boy`, `girl` | Looks: man, woman, boy, girl. "classic" is the original figure of the 2D dashboard. Default: `woman`. |
| `hair` | no | `brown`, `black`, `blond`, `red`, `grey` | Hair colour. Default: `brown`. |

## Catalogues

### Openings

| type | Meaning | Width × height, sill in m |
| --- | --- | --- |
| `door` | Door | 0.9 × 2.05, 0 |
| `entrance` | Front door | 1 × 2.1, 0 |
| `passage` | Opening without a door leaf | 1.2 × 2.2, 0 |
| `glass_door` | Patio/balcony door | 1 × 2.15, 0 |
| `garage_door` | Garage door | 2.5 × 2.1, 0 |
| `window` | Window | 1.2 × 1.3, 0.9 |

### Room use

| use | Meaning | Floor | Wall |
| --- | --- | --- | --- |
| `living` | Living | `oak` | `wood` #e8a870 |
| `kitchen` | Kitchen, dining | `tiles_light` | `stripe` #f0d080 |
| `hall` | Hallway, stairwell | `walnut` | `stripe` #e8d3b6 |
| `bedroom` | Sleep | `oak` | `dots` #8f84d0 |
| `kids` | Child's room | `oak` | `dots` #6ab0e0 |
| `bath` | Bathroom, toilet | `tiles_blue` | `tile` #5cc4b4 |
| `office` | Work, guests, hobby | `oak` | `stripe` #8ab878 |
| `utility` | Utility room, technology | `tiles_dark` | `plain` #aab6d0 |
| `storage` | Storage room, pantry | `concrete` | `plain` #b8ac9c |
| `cellar` | Cellar | `concrete` | `brick` #7c80a4 |
| `garage` | Garage | `concrete` | `brick` #a09cac |
| `balcony` | Balcony, loggia, roof terrace (only with "open": true) | `deck` | `plain` #e8d3b6 |

- **Facades:** `plain` (Render), `clinker` (Clinker brick), `brick` (masonry), `wood` (wood), each with a colour of your choice
- **Floors:** `oak` (light wood), `walnut` (dark wood), `tiles_light` (light tiles), `tiles_blue` (teal tiles), `tiles_dark` (dark tiles), `stone` (stone slabs), `concrete` (concrete/screed), `carpet` (carpet), `deck` (wooden deck)
- **Outdoors only, in addition:** `paving` (concrete paving), `cobble` (natural stone paving), `gravel` (gravel), `gravel_lawn` (gravel lawn with herbs and blossoms), `grass_grid` (grass pavers), `bark` (bark mulch)
- **Wall patterns:** `plain` (plain), `stripe` (stripes), `dots` (dots), `tile` (tiles), `wood` (wood), `brick` (masonry)
- **Outdoor surfaces:** `terrace` (Terrace), `path` (Path), `drive` (Driveway), `bed` (Bed), `water` (Pond), `sand` (Sandpit)
- **Kinds of values:** `pv` (PV power), `batt` (Battery), `wp` (Heat pump), `room` (Room temperature), `dhw` (Hot water), `home` (House consumption), `grid` (Grid), `car` (Electric car), `vent` (Ventilation), `temp` (Outdoor temperature), `wind` (Wind speed), `wind_dir` (Wind direction in degrees the wind comes from (0 = north, 90 = east)), `rain` (Rainfall), `other` (other value)

### Furniture, devices, garden objects

| type | Meaning | Width × depth × height in m |
| --- | --- | --- |
| `sofa` | Sofa | 2.2 × 0.95 × 0.85 |
| `armchair` | Armchair | 0.9 × 0.9 × 0.85 |
| `coffee_table` | Coffee table | 1 × 0.6 × 0.42 |
| `tv` | TV on a lowboard | 1.8 × 0.45 × 1.25 |
| `shelf` | Bookcase | 1.2 × 0.35 × 2 |
| `dining_table` | Dining table | 1.8 × 0.9 × 0.75 |
| `chair` | Chair | 0.45 × 0.45 × 0.9 |
| `desk` | Desk with monitor | 1.4 × 0.7 × 1.15 |
| `dresser` | Chest of drawers | 1.2 × 0.45 × 0.85 |
| `wardrobe` | Wardrobe | 2 × 0.6 × 2.1 |
| `coat_rack` | Coat rack | 1 × 0.3 × 1.8 |
| `bed` | Bed (headboard at the back) | 1.6 × 2.1 × 0.95 |
| `nightstand` | Bedside table with lamp | 0.45 × 0.4 × 0.95 |
| `kitchen` | Kitchen base units | 2.4 × 0.6 × 0.92 |
| `sink` | Kitchen sink unit | 0.8 × 0.6 × 1.1 |
| `stove` | Cooker with oven | 0.6 × 0.6 × 0.92 |
| `dishwasher` | Dishwasher | 0.6 × 0.6 × 0.92 |
| `fridge` | Fridge | 0.6 × 0.65 × 1.85 |
| `washbasin` | Washbasin | 0.8 × 0.5 × 0.95 |
| `toilet` | WC | 0.4 × 0.6 × 0.8 |
| `bathtub` | Bathtub | 1.8 × 0.8 × 0.62 |
| `shower` | Shower | 0.9 × 0.9 × 2 |
| `washing_machine` | Washing machine | 0.6 × 0.6 × 0.85 |
| `dryer` | Dryer | 0.6 × 0.6 × 0.85 |
| `battery` | Battery storage | 0.8 × 0.4 × 1.4 |
| `inverter` | Inverter, hangs on the wall | 0.6 × 0.25 × 0.7 |
| `hot_water_tank` | Hot water tank | 0.7 × 0.7 × 1.8 |
| `ventilation` | Ventilation unit, hangs on the wall | 0.8 × 0.45 × 0.7 |
| `fireplace` | Open fireplace, brick | 1.4 × 0.5 × 1.25 |
| `wood_stove` | Wood stove with glass door | 0.55 × 0.5 × 1.1 |
| `floor_lamp` | Floor lamp | 0.4 × 0.4 × 1.65 |
| `plant` | House plant | 0.4 × 0.4 × 1.1 |
| `rug` | Rug (can be walked on) | 2 × 1.4 × 0.02 |
| `picture` | Picture on the wall, hangs on the wall | 0.9 × 0.05 × 0.6 |
| `clock` | Wall clock, hangs on the wall | 0.5 × 0.05 × 0.45 |
| `cat` | Sleeping cat | 0.5 × 0.4 × 0.3 |
| `heat_pump` | Heat pump (outdoor unit) | 1.1 × 0.5 × 1.2 |
| `car` | Car (front = facing) | 1.85 × 4.3 × 1.5 |
| `wallbox` | Wallbox, hangs on the wall | 0.35 × 0.15 × 0.5 |
| `carport` | Carport (only the posts block the way) | 3.2 × 5.4 × 2.4 |
| `canopy` | Canopy on the wall, without posts, hangs on the wall | 1.8 × 1 × 0.18 |
| `shed` | Garden shed | 2.4 × 2 × 2.3 |
| `tree` | Deciduous tree | 0.6 × 0.6 × 4.5 |
| `conifer` | Conifer | 0.6 × 0.6 × 5 |
| `bush` | Shrub | 0.7 × 0.7 × 0.9 |
| `hedge` | Hedge | 3 × 0.5 × 1.1 |
| `fence` | Fence | 3 × 0.1 × 0.9 |
| `flowers` | Flower bed | 1.2 × 0.5 × 0.4 |
| `bench` | Garden bench | 1.5 × 0.5 × 0.85 |
| `garden_table` | Garden table with parasol (height below 1.5: no parasol) | 1.1 × 1.1 × 2.3 |
| `garden_chair` | Garden chair | 0.55 × 0.55 × 0.9 |
| `garden_sofa` | Outdoor lounge sofa | 1.9 × 0.85 × 0.75 |
| `lounger` | Sun lounger (foot end = facing) | 0.7 × 1.9 × 0.88 |
| `parasol` | Parasol | 0.4 × 0.4 × 2.4 |
| `grill` | Kettle barbecue | 0.6 × 0.6 × 1.05 |
| `fire_bowl` | Fire bowl | 0.7 × 0.7 × 0.45 |
| `planter` | Planter | 0.45 × 0.45 × 0.95 |
| `play_tower` | Play tower with slide and two swings (slide = facing, seen from the front: ramp left, swings right) | 5.2 × 3.6 × 3.2 |
| `mailbox` | Letterbox | 0.35 × 0.3 × 1.2 |
| `bins` | Waste bins (one per 0.6 m of width) | 1.8 × 0.7 × 1.1 |
| `lantern` | Lantern | 0.3 × 0.3 × 2.4 |
| `weather_station` | Weather station with wind wheel (on a mast in the garden) | 0.5 × 0.5 × 2.2 |
| `warning_light` | Warning light for weather warnings (on a mast in the garden) | 0.36 × 0.36 × 1.7 |
| `satellite_dish` | Satellite dish | 0.8 × 0.5 × 1.2 |
| `birdhouse` | Bird box | 0.45 × 0.4 × 1.7 |
| `camera` | Outdoor camera, hangs on the wall | 0.16 × 0.3 × 0.2 |
| `wall_lamp` | Outdoor wall light, hangs on the wall | 0.22 × 0.2 × 0.35 |
| `robot_mower` | Robot mower with charging station | 0.6 × 0.8 × 0.35 |
| `leaf_pile` | Leaf pile, home of the hedgehog in autumn | 1.2 × 0.8 × 0.5 |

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
