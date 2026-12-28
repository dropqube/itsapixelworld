# AI prompt: your car as a car file

This lets an AI describe your car so that the 3D view can draw it.

1. In the 3D view choose **🚗 Car → Copy AI prompt for the car** and paste it into your AI, or copy everything below the line.
2. State make, model, year and colour. Photos help a lot: front, rear and straight from the side. **Cover the number plate first.**
3. Paste the result under **🚗 Car** or load it as a file.
4. If the view reports errors: **Copy error report for the AI** and paste it into the same chat.
5. Have a look and ask for changes, for example “the rear window is too steep”. Two or three rounds are normal.

> **Privacy:** Whatever you attach goes to the provider of your AI. Brands and emblems belong to their manufacturers. Keep such files to yourself and do not publish them.

Check without a browser: `IPW_LANG=en node pruefen.mjs car.json`

---

<!-- PROMPT -->
Create a car file in the JSON format "itsapixelworld-car", version 1. A program turns it into a small 3D car in the style of 16-bit pixel art, seen from above at an angle from four directions. It reads the file strictly.

## Ground rules
- Do not guess. If I do not state make, model, year or colour, ask first and wait. Also ask about body style and powertrain if the model comes in several versions.
- Check whether you know exactly this generation. Models with the same name look different depending on year and powertrain. If you are not sure, say so and ask for photos of the front, rear and side, or search the web if you can.
- Length, width without mirrors, height and wheelbase are manufacturer figures. State where they come from: source, "from memory" or "estimated". You may read everything else from photos: divide the distance in the side photo by the car length. If I have no photos and ask you to estimate, that is allowed. Then list what is estimated.
- Do not put a real number plate into the file, only an empty light field.
- Use only fields and values from the reference below.

## Coordinates, all in metres with a decimal point
- **x** runs from front to rear: 0 = foremost point, length = rearmost point. So in the side view the front is on the LEFT.
- **Height** counts upwards from the road.
- Points by view: `sides`, `left`, `right` and the lines `top`, `roof`: [x, height]. `front` and `rear`: [distance from the centre, height], positive values are enough, "both" mirrors them. `top` in details: [x, distance from the centre].
- If something is on one side only, such as the fuel or charging flap, use `left` or `right` as seen in the driving direction.

## How the shape is built
1. **Body without cabin:** "top" is the line bumper, bonnet, lower edge of the side windows, tail. The roof is NOT part of it. At the lower edge of the side windows it is usually between 0.9 and 1.1 m, lower at the very front and rear (0.5 to 0.9). "plan" also runs from 0 to length, its largest value is width / 2.
2. **Cabin:** "roof" starts at the lower edge of the windscreen on the body, rises to the roof and ends at the lower edge of the rear window, back on the body. Its highest point is height. Saloons have a boot lid behind it, estates and SUVs only drop at the very end.
3. **Windows front and rear:** "windscreen" and "rearWindow" only give x values on this roof line. The program draws both by itself, they do NOT belong in details. The lower x value lies about 0.05 m inside the roof line.
4. **Side windows** are details with "view": "sides", "color": "glass", one area per window. They lie above "top" and below "roof", at least 0.05 m away from the roof line.
5. **Front and rear** are the face of the car: headlights, grille or closed front, number plate, tail lights, light strip. Spend most of your time here. The shapes are projected horizontally onto the car like a slide. So they also lie on the first and last 0.5 m of bonnet and tail, at the rear on the cabin as well. Anything higher than the body there disappears. For rounded cars, let bonnet and tail in "top" start steeply enough.
6. **Lights:** headlights get "light": "front", tail lights "light": "rear", light strips and daytime running lights "light": "glow". Indicators and reflectors get no "light".

## How fine?
One pixel is about 0.05 m. Areas below 0.05 m and lines below 0.04 m disappear. A few strong features that identify the model are better than many small ones. 15 to 40 details are normal. Leave out badges and lettering. Draw an emblem only as a simple shape, at least 0.2 m in size, otherwise it is a blot. Leave 0.05 m between emblem and number plate.

## Procedure
1. First answer with a short inventory: model with generation, dimensions with source, five to eight features that identify it, and your questions. No JSON yet.
2. After my reply: the complete file in ONE code block, valid JSON without comments.
3. Check beforehand: "top" runs from 0 to length, highest point of "roof" = height, wheelbase = rear − front, no point outside the car (0 to length, at most width / 2 from the centre, at most height), every area runs around its edge in order.
4. Below it, state what is estimated.
5. If I send you an error report or a screenshot, correct only what it mentions and output the whole file again.

The format has no separate wings, protruding bumpers or running boards. Suggest them with lines and areas.

## Reference (? = optional, in brackets the value that then applies)
FILE:
  format: "itsapixelworld-car". Identifier of the format.
  version: 1. Version of the format.
  name: Text. Name of the car.
  length: Number 2 to 7 m. Overall length.
  width: Number 1.2 to 2.4 m. Width without mirrors.
  height: Number 1 to 3 m. Overall height.
  paint: Colour "#rrggbb". Paint colour. Do not write black as "#000000" but as a dark grey such as "#23262e", otherwise the shapes disappear.
  roofColor?: Colour "#rrggbb". Roof colour, for example for a black roof or a glass roof. If missing, the roof has the paint colour.
  trim?: Colour "#rrggbb" (#14161c). Colour of sills, plastic parts and gaps.
  glass?: Colour "#rrggbb" (#2c426c). Colour of the windows.
  clearance?: Number 0.08 to 0.6 m (0.2). Lower edge of the body above the road.
  top: List of [x, y]. Upper edge of the body WITHOUT cabin in the side view, from front to rear: bumper, bonnet, lower edge of the windows, tail. Starts at x = 0 and ends at x = length.
  plan?: List of [x, y]. Half width seen from above, from front to rear: [[0, 0.75], [0.5, 0.92], …]. If missing, front and rear get a normal rounding.
  cabin: Object “Cabin”. Cabin with roof and windows.
  wheels: Object “Wheels”. Wheels.
  mirrors?: Object “Door mirrors”. Door mirrors.
  rails?: Colour "#rrggbb". Colour of the roof rails. Leave out if there are none.
  details: List of “Detail”. Everything on the body: side windows, headlights, grille, tail lights, number plate, door gaps, handles. Later entries lie on top of earlier ones.
cabin:
  roof: List of [x, y]. Roof line in the side view, from the lower edge of the windscreen over the roof to the lower edge of the rear window. The highest point is height. Starts and ends on the upper edge of the body.
  windscreen: [x, y]. Windscreen: [x at the bottom, x at the top].
  rearWindow: [x, y]. Rear window: [x at the top, x at the bottom].
  pillar?: Number 0.02 to 0.3 m (0.08). Width of the pillars beside windscreen and rear window.
  inset?: Number 0 to 0.35 m (0.09). How far the cabin is set back from the body at the bottom on each side.
  lean?: Number 0 to 0.4 m (0.17). How far the side windows lean inwards up to the roof.
wheels:
  front: Number 0.2 to 3 m. x of the front axle.
  rear: Number 1 to 6.8 m. x of the rear axle. Distance to the front axle = wheelbase.
  radius: Number 0.2 to 0.6 m. Half the diameter of the wheel with tyre, usually 0.30 to 0.37.
  rim?: Colour "#rrggbb" (#dfe6f4). Colour of the rims.
  edge?: Colour "#rrggbb". Colour of the rim edge, if different.
  spokes?: whole number 0 to 15 (5). Number of spokes. 0 = smooth disc or hubcap.
mirrors:
  at: [x, y]. Centre of the mirror [x, height]. It sits on both sides.
  color?: Colour "#rrggbb". Colour. If missing, the paint colour applies.
detail:
  note?: Text. What it is, for example "headlight". For humans only.
  view: sides, left, right, front, rear, top. View in which the shape is drawn. sides = both sides alike, left and right = one side only, seen in the driving direction.
  kind?: area, line, dots (area). area = filled area, line = line through the points, dots = dot pattern inside the area.
  color: Text. "#rrggbb" or "paint", "trim", "glass", "roof". Windows have "glass".
  shape: List of [x, y]. Points of the shape in the chosen view, see coordinates.
  both?: true/false (true). Only for front, rear and top: also mirrored on the other side. false for anything that exists once and is not in the centre.
  light?: none, front, rear, glow (none). Shines when the lights are on. front = headlight, rear = tail light, glow = only shines itself, for example a light strip.
  width?: Number 0.03 to 0.4 m (0.05). Line width for line, dot size for dots.
  gap?: Number 0.08 to 0.6 m (0.13). Distance between the dots for dots.

## Example: an invented estate car
```json
{
 "format": "itsapixelworld-car",
 "version": 1,
 "name": "Kombi",
 "length": 4.7,
 "width": 1.84,
 "height": 1.48,
 "paint": "#3f6fc0",
 "rails": "#c4ccda",
 "top": [[0,0.68],[0.15,0.76],[0.8,0.87],[1.45,0.94],[4.2,0.98],[4.7,0.92]],
 "cabin": {"roof":[[1.25,0.93],[2,1.4],[2.5,1.48],[3.4,1.47],[4.1,1.4],[4.36,1.24],[4.6,0.96]],"windscreen":[1.3,1.95],"rearWindow":[4.14,4.52]},
 "wheels": {"front":0.9,"rear":3.65,"radius":0.33,"spokes":7},
 "mirrors": {"at":[1.6,0.98]},
 "details": [
  {"view":"sides","color":"glass","shape":[[1.75,0.97],[2.55,0.97],[2.55,1.37],[2.14,1.34]]},
  {"view":"sides","color":"glass","shape":[[2.64,0.97],[3.35,0.97],[3.35,1.37],[2.64,1.37]]},
  {"view":"sides","color":"glass","shape":[[3.44,0.98],[4.16,1.01],[4,1.3],[3.44,1.37]]},
  {"view":"sides","kind":"line","color":"trim","width":0.04,"shape":[[1.64,0.4],[1.62,0.92]]},
  {"view":"sides","kind":"line","color":"trim","width":0.04,"shape":[[2.6,0.36],[2.6,0.93]]},
  {"view":"sides","kind":"line","color":"trim","width":0.04,"shape":[[3.4,0.72],[3.4,0.95]]},
  {"view":"front","color":"trim","shape":[[-0.42,0.48],[0.42,0.48],[0.42,0.62],[-0.42,0.62]]},
  {"view":"front","color":"#f6f3d8","light":"front","shape":[[0.46,0.49],[0.92,0.54],[0.92,0.65],[0.46,0.62]]},
  {"view":"front","color":"#eef2fa","shape":[[-0.26,0.36],[0.26,0.36],[0.26,0.47],[-0.26,0.47]]},
  {"view":"rear","color":"#d8243f","light":"rear","shape":[[0.5,0.66],[0.92,0.66],[0.92,0.84],[0.5,0.84]]},
  {"view":"rear","color":"#eef2fa","shape":[[-0.26,0.4],[0.26,0.4],[0.26,0.51],[-0.26,0.51]]}
 ]
}
```
