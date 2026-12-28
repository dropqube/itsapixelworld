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
{{AUTOKURZ}}

## Example: an invented estate car
```json
{{AUTOBEISPIEL}}
```
