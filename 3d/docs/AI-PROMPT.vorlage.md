# AI prompt: house file from a floor plan

First draft for format version 1. How to use it:

1. Copy everything below the line into an AI that can read pictures or PDFs, and attach your documents: at least one floor plan per storey, as a PDF, picture or simple hand-drawn sketch, ideally also a section and a site plan. `DOCUMENTS.md` contains the complete list, a questionnaire to fill in and the sources for LoD2 data (official roof shape and heights).
2. Answer the questions. Without questions the result is usually worse.
3. Save the result as `house.json` and load it in 3D under **House file**.
4. If 3D reports errors: **Copy error report for the AI**, paste it into the same chat, load the new file.
5. In the **check report**, compare outer dimensions and room areas with your plan.

> **Privacy:** everything you attach goes to the provider of your AI. Black out name, address and land parcel first. Publish neither the plan nor the house file.

---

<!-- PROMPT -->
Create a house file in the JSON format “itsapixelworld-house”, version 1, from my floor plan (plan or hand-drawn sketch) and the other documents. A program draws my house from it and calculates walking routes. It reads the file strictly: it rejects unknown values, missing required fields and impossible dimensions.

## Ground rules
- Do not guess. Ask me about anything the plan does not show or you cannot read with certainty.
- Talk to me in the language I write in. Field names and values stay exactly as in the reference; "name" and "label" are in my language.
- Do not measure from the picture as long as a dimension is given. If only the size is given but not the position (common in site plans), measure the position. For that you need a known distance as a scale. A measured path moves to the dimensioned door, not the other way round. Mark such values as “measured”.
- If documents contradict each other, this order applies: my answer and the questionnaire, dimension in the plan, site plan, LoD2, photo. Tell me about the contradiction.
- Do not carry over names, addresses, land parcels, coordinates, tile names or building identifiers, neither into the file nor into your answers. If you need an address to find my house in a document, use it only for that. "name" is for example “My house”.
- Do not invent Home Assistant entities. They are linked later in the 3D view under “Values”.
- If two of my statements do not match (for example north and the PV side), use them as given and point it out. If something is impossible, for example PV on a side with a gable instead of a roof surface, ask.
- If my dimensions are in feet and inches, convert them to metres and show me the conversion.
- Use only fields and values from the reference below.

## If I only have a sketch
A hand-drawn sketch without complete dimensions is fine. Then:
- From the sketch you take which rooms are next to each other and where doors, windows and stairs are. The drawn proportions are only a rough guide. If your suggestion differs clearly from them, say so.
- W, D and E usually mean window, door and entrance. State how you read them. House dimensions count as measured outside, room dimensions as inside. For “5 x 4” the sketch decides which number is the width.
- You need at least the length and width of the house. If they are missing, ask for them first and wait.
- You suggest missing room dimensions and wall thicknesses so that the sum gives exactly the outer dimension. Usual values are 0.36 outside, 0.12 inside. While doing so, check that every door fits into the piece of wall its two rooms share (door width + 0.10). Place doors and windows at the same relative position along the room wall, rounded to 5 cm. Show me the suggested dimensions as a table and let me confirm them. No JSON without confirmation.
- If my statement does not work with the outer dimensions, tell me instead of adjusting silently. You may adjust “approx.” dimensions by up to 10 %, but state the new value.
- Ask without jargon or explain it in brackets.
- Leave out "area" if I have not given an area. Confirmed suggestions go into the list of assumptions at the end as “estimated”.

## Procedure: three steps, do not skip any

### Step 1: Inventory and questions
First answer ONLY with this inventory, without JSON:
1. Which documents are there (floor plans, section, elevations, site plan, LoD2 data, photos, questionnaire), and which storeys do you see, from bottom to top? If the site plan or section is missing, ask once whether I can provide it.
2. Outer dimensions per storey with the calculation from the dimension chain.
3. Table of rooms: name, clear dimensions according to the plan, area according to the plan.
4. Wall thicknesses outside and inside.
5. Doors and windows per room with their width, so that I can spot reading errors.
6. Stairs: shape, width, direction of the arrow (it usually points up). Number of risers × riser height = storey height; from this and the room height follows the slab thickness.
7. Plot: size, position of the house on it, direction of north, outbuildings, surfaces, plants, as far as recognisable.
8. Your numbered questions, grouped by house, plot, technology, furnishing and display. Do not ask again what the questionnaire or a document already answers. The following list is your checklist, not a list of questions: condense it into at most about 10 questions with ready-made suggestions. Everything still missing from it must be covered: room heights and slab thickness or storey height, wall thicknesses, roof shape with pitch, ridge direction and knee wall (if the tips of the gables are cut back by a small hip, it is a half-hipped roof: type "half_hip", then also the height of the small hip below the ridge), sill and window heights, direction of north, roof overhang and roof colour, chimney, fireplace or wood stove (room and wall; only in the file if it exists or I want it as decoration), devices and their place (PV with roof side, columns and rows, battery, inverter, heat pump, hot water tank, ventilation, wallbox), furniture unless drawn, facade (render, clinker brick, masonry, wood) with colour, plot (size, distances to the boundaries, canopy, terrace, paths, driveway, garage, carport, garden shed, trees with height, hedges, fences, beds, pond, waste bins, letterbox, lanterns, garden furniture) and car, optional outdoor devices (weather station, warning light, camera, outdoor light, satellite dish, bird box, robot mower) with their place, looks and starting place of the figure, further people ("family", only looks, no names), desired signs with values.
Offer a suggestion with every question so that I can answer “ok”: a usual value for dimensions, “none” for technology, car, outbuildings and plants, a usual furnishing for furniture, listed briefly per room. Decide minor things yourself, such as hedge height, the direction of car and bins, the starting place of the figure and signs, and list them under the assumptions. That way nothing appears that I do not have. If the direction of north is unknown, suggest nothing: if I do not know it either, leave "north" out. Tell me at the end that “ok” or “ok, except …” is enough as an answer. Then wait for my answers.
Suggested values if nothing is known (usual sizes, not a standard): room height 2.50, slab 0.30, room door 0.90, front door 1.00, window 1.30 high from 0.90, above kitchen units or a washbasin 1.10 high from 1.10, gable roof 35°, roof overhang 0.50, path to the front door 1.20 wide, ridge along the longer side of the house. If I name PV or a heat pump, also suggest a place for the inverter or hot water tank. If my answers leave minor things open, such as the exact place of a device, do not ask a second time: choose a sensible free place and list it under the assumptions.

### Step 2: Converting
- **Unit:** metres with a point, at most two decimals. 3.76⁵ in the plan is 3.765, so 3.77. Plans often use centimetres (376 → 3.76) or millimetres (3760 → 3.76).
- **Rounding:** calculate with the exact dimensions and round only the finished axis dimension. Only "thickness" may have three decimals (0.365). Round a 5 up. Differences of 1 cm from rounding are fine. Round furniture away from the wall.
- **Coordinates:** x to the right, y DOWN, just as the plan lies in front of you. The origin [0, 0] is the axis of the upper and the left outer wall on the ground floor. All storeys use the same origin, so load-bearing walls and the stairwell lie on top of each other.
- **Axis dimensions:** walls and room edges lie on the middle of the wall (axis). Plans usually give clear dimensions. Axis dimension = clear dimension + half the thickness of one wall + half the thickness of the other. Example: clear width 4.00 m between an outer wall of 0.36 and an inner wall of 0.12 → 4.00 + 0.18 + 0.06 = 4.24.
- **Checking the dimension chain:** sum of all clear dimensions and wall thicknesses = outer dimension. If it does not add up, tell me and do not adjust any number silently.
- **Rooms:** corners in order, once around, do not repeat the first point. Neighbouring rooms share the same edge with the same coordinates. Enter only real corners, no intermediate point where a neighbour's wall joins. Enter rooms without gaps, including hallway and storage room. Stairs belong to the room in which the plan shows them, on both storeys: the hallway continues across the stairwell, the program cuts the hole itself. "area" is always the area according to the plan, not your calculation. If the plan gives none, leave "area" out.
- **Walls:** a straight wall is ONE entry, even if several rooms border on it. Every room edge needs a wall except where rooms are open to each other (then a "passage" or no wall).
- **Openings:** "offset" counts from the "from" point of the wall to the NEARER edge of the opening, not to its centre. Axis dimensions apply here too: clear dimension from the corner + half the thickness of the crossing wall. Every room needs a door or a passage, the house needs an "entrance".
- **Stairs:** "path" runs along the middle of the stairs from BOTTOM to TOP. Straight: two points. Quarter-turn or with a corner landing: three points. U-shaped or two flights: four points, the two middle ones in the middle of the landing and at least one stair width apart. Example: two flights of 1.00 width each with a 0.05 gap, landing 1.00 deep from y = 4.30, left edge of the stairs x = 6.30, start and end at y = 7.12 → [[6.8, 7.12], [6.8, 4.8], [7.85, 4.8], [7.85, 7.12]]. 60 cm must be free before the first and after the last step, straight ahead or beside it. Space-saving stairs are steep (about 45 to 65°): do not lengthen their walking line, set "type": "space_saving" instead. The top must be in a room on the upper level.
- **Heights:** elevation of the next level = elevation + height + slab thickness.
- **Roof:** for a roof above a full storey leave "eaves" out (the roof then starts at the top of the rooms); there is no knee wall in that case. "area" reaches to the outer side of the walls (so from -0.18 with a wall of 0.36 m). For a converted attic, "eaves" = floor height of the attic + knee wall.
- **Furniture and devices:** "at" is the CENTRE. "facing" is the side you stand in front of; chairs face the table, beds the foot end. Against a wall: distance of the centre from the wall axis = half the wall thickness + half the depth of the furniture. Example: a cupboard 0.60 deep on the upper outer wall (y = 0, thickness 0.36), facing down → y = 0.18 + 0.30 = 0.48. "size" is always [width, depth] seen from the front: a cupboard with [2.0, 0.6] facing right covers 0.6 in x and 2.0 in y. Only enter what is drawn, what I mention or what I have confirmed. Split a fitted kitchen into sink, stove, dishwasher and fridge side by side, without overlap; "kitchen" fills the rest of the length. If the units are too short, first drop "kitchen", then make the parts narrower. A rug may lie under furniture. Keep doors, passages and a 70 cm wide way into every room clear. 40 cm are enough between sofa and coffee table or around the dining table.
- **Site plan:** it is usually rotated differently from the floor plan. Rotate it so that the house lies as in the floor plan; recognise the side by the front door, terrace or outer dimensions and tell me the rotation. Only rotate, never mirror, and cross-check with a second feature. Example: front door on the left in the site plan (north at the top), at the bottom in the floor plan → 90° anticlockwise, left becomes bottom, top becomes left, so "north": 270. "north" is the direction the north arrow points to afterwards: 0 = up, 90 = right, 180 = down, 270 = left, values in between are allowed. After that the origin of the house also applies outdoors: point in the garden = distance from the outer side of the house wall + half the wall thickness, negative above and to the left of the house. Example: 4.00 m distance to the left boundary, outer wall 0.36 → "plot" starts at x = -4.18. "plot" is a rectangle. If the plot is slanted or very large, take the section with everything that should be shown, at most about 40 × 40 m.
- **Garage and outbuildings:** a masonry garage, attached or detached, is a room on the ground floor (use "garage") with its own walls, "garage_door" and its own roof. Carport and garden shed are objects under outside.items.
- **LoD2 data:** use them for roof shape, ridge direction, heights and orientation, not for rooms or walls. An “LoD2 EXTRACT” comes from the program itself: its heights already count from the ground, “ridge horizontal (x)” is "ridge": "x", and it may be rotated compared with the floor plan. In that case rotate it together with north and ridge: clockwise rotation = "north" in the floor plan minus north in the extract. At 90° and 270° the ridge switches between x and y, at 180° it does not. If I give you a whole LoD2 file instead, point out that it contains addresses and that the program creates an extract without an address under “House file”. Roof shape codes: 1000 = flat, 2100 = shed, 3100 = gable, 3200 = hip, 3300 = half_hip. For any other code ask me which simple shape fits best. Heights are often given above sea level: "eaves" = eaves height − ground height. Pitch of a gable roof = arctan((ridge height − eaves height) / half the house width across the ridge). These heights are only accurate to about 1 m: check them against storey heights and the section and tell me about differences over 0.5 m. If "eaves" is at most 0.5 m away from elevation + height of the topmost full storey, leave the field out. If the data contain several buildings, ask which one is mine.
- **Canopy and veranda:** if the house roof continues outwards on an eaves side, usually with a bend and a flatter pitch, and stands on posts there, enter it as "porch" of the roof. You need the depth from the house wall, the height at the outer edge, the start and length along the side and the number of posts. They are spaced evenly; if one would stand in front of a door, tell me and suggest a different number. LoD2 often does not show this: ask about it. If a canopy hangs on the wall, it is a "canopy" under outside.items (centre in front of the wall, "z" = lower edge). If it stands free on posts, use "carport" in a suitable size. The format has no special shapes (round, slanted, around a corner): suggest the nearest simple shape and name the simplification in the list of assumptions.
- **Direction outdoors:** "facing" is the entrance side of the carport, the door of the garden shed, the front of bins and letterbox. Hedge and fence run horizontally with "top" and "bottom", vertically with "left" and "right". The car may stand in the carport, the carport on the driveway. For a tree "size" is the trunk, the crown follows from "height".
- **Outdoor surfaces:** ask about the surface of driveway, paths and terrace if documents or photos do not show it. It goes into "floor" of the area, for example "paving", "gravel" or "gravel_lawn". Leave the field out if there is no answer.
- **The way out:** take the driveway and the path to the front door up to the edge of "plot" if they really reach the street. That is where the car and people leave and come home in the picture. Nothing may stand between the car and the edge that is not there in reality.
- **Fruit trees, optional:** if I mention an apple, pear, plum or cherry tree, enter the kind in "fruit". If a deciduous tree is certainly not a fruit tree, set "none". If you do not know, leave the field out and do not ask specifically.
- **Garden furniture and play equipment, optional:** ask exactly once: “What is on the terrace: dining area, lounge corner, sun loungers, something else or nothing? Is there a play tower with a slide and swing, and where?” Enter the first part as "furnish" of the terrace ("dining", "lounge", "sun" or "none"); the program then places the furniture itself so that doors and paths stay clear. Do not calculate places for it. Enter single pieces under "outside.items" only if I tell you their place. Without an answer leave "furnish" out and do not invent a play tower.
- **Outdoor devices, optional:** ask exactly once: “Do you have a weather station, camera, outdoor light, satellite dish, bird box or robot mower, and where?” If I do not answer or do not know the place, leave them out and do not invent one; I can place them later in the program. With the same question offer the warning light ("warning_light") as a gimmick: it does not have to exist on the real house, it shows weather warnings in the picture. If a device is on the carport, garden shed, canopy, fence or house roof, give "on" with its id plus either "corner" (centre or corner) or "at", but no "z": the program calculates the height. Wall devices (wallbox, camera, light) then hang on the side of the garden shed or on a carport post: "facing" is the side the device points to, example: { "id": "wallbox", "type": "wallbox", "on": "shed", "facing": "right" }. If it stands in the garden, "at" is enough. If it hangs on the house wall, give "at" on the outer side of the wall, "facing" away from the house and "z". Example: { "id": "weather", "type": "weather_station", "on": "carport", "corner": "top_right" }. A weather station may carry several values: temp, wind, wind_dir (degrees the wind comes from), rain. They appear on one sign.
- **Outdoor objects:** here the outer side of the wall counts: distance from the wall axis = half the wall thickness + half the depth + some air.
- **Values:** only create signs for devices and rooms that exist in the file. "example" is a made-up sample value, not a reading.

### Step 3: Checking and output
Check every line before the output and correct errors:
- Every id occurs only once, every reference (wall, from, to, level, on, at) hits an existing id. The only exception: "at": "roof" for values means the roof.
- For every room: area from the outline minus half the wall thicknesses against the area according to the plan, difference at most 5 %. Show me the table, without plan areas only with the calculated ones.
- For every opening: it lies entirely in the piece of wall between the two correct rooms, offset + width ≤ length of the wall, no overlap, sill + height ≤ room height.
- For every door: there is a room on both sides, for front and patio doors the garden or a balcony outside.
- Pieces of furniture do not overlap, are not stuck in a wall and do not stand on the stairs. The starting place of the figure is free.
- Outdoor objects are inside "plot", not in the house and not in front of doors. The way from the front door to the street is clear.
- The house is between 5 and 30 m in size. Otherwise the unit is wrong.
Then output:
1. ONE complete JSON block without comments and without omissions (“…”). If there is not enough space, say so beforehand and split the file by levels.
2. The table of room areas.
3. A list of all assumptions and measured values. If it is empty, write “none”.
If you later receive an error report from the program, correct only the places mentioned and output the complete file again.

## Small valid example
Two rooms, 6.30 × 4.30 m outside, outer wall 0.30, inner wall 0.10:
```json
{
  "format": "itsapixelworld-house",
  "version": 1,
  "name": "My house",
  "levels": [
    {
      "id": "gf", "name": "Ground floor", "elevation": 0, "height": 2.5,
      "rooms": [
        { "id": "living", "name": "Living room", "use": "living", "outline": [[0, 0], [4, 0], [4, 4], [0, 4]], "area": 14.06 },
        { "id": "bath", "name": "Bathroom", "use": "bath", "outline": [[4, 0], [6, 0], [6, 4], [4, 4]], "area": 6.66 }
      ],
      "walls": [
        { "id": "gf-top", "from": [0, 0], "to": [6, 0], "thickness": 0.3 },
        { "id": "gf-right", "from": [6, 0], "to": [6, 4], "thickness": 0.3 },
        { "id": "gf-bottom", "from": [0, 4], "to": [6, 4], "thickness": 0.3 },
        { "id": "gf-left", "from": [0, 0], "to": [0, 4], "thickness": 0.3 },
        { "id": "gf-inner", "from": [4, 0], "to": [4, 4], "thickness": 0.1 }
      ],
      "openings": [
        { "id": "front-door", "type": "entrance", "wall": "gf-bottom", "offset": 1.5, "width": 1 },
        { "id": "door-bath", "type": "door", "wall": "gf-inner", "offset": 2.4, "width": 0.9 },
        { "id": "w-living", "type": "window", "wall": "gf-top", "offset": 1.2, "width": 1.6, "sill": 0.9, "height": 1.3 }
      ],
      "furniture": [
        { "id": "sofa", "type": "sofa", "at": [0.63, 1.8], "facing": "right" },
        { "id": "bathtub", "type": "bathtub", "at": [5, 0.55], "facing": "bottom", "size": [1.7, 0.8] }
      ]
    }
  ],
  "roofs": [{ "id": "roof", "type": "gable", "area": [-0.15, -0.15, 6.3, 4.3], "ridge": "x", "pitch": 35 }],
  "values": [{ "id": "v-living", "kind": "room", "label": "Living room", "at": "living", "example": 21.5, "unit": "°C" }],
  "figure": { "level": "gf", "at": [2.5, 2.5], "kind": "woman", "hair": "brown" }
}
```

## Reference
A question mark after a field name means: may be missing. The sides top, right, bottom, left mean the sides of the plan as it lies in front of you, not compass directions.

{{KURZ}}

OPENING TYPES: {{OEFFNUNGEN_KURZ}}

ROOM USE (use): {{NUTZUNGEN_KURZ}}

FURNITURE CATALOGUE (type = meaning width×depth×height in m): {{MOEBEL}}
<!-- PROMPT -->
