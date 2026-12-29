# It's a Pixel World 3D

Your house as a pixel model you can walk through: garden outside, floor by floor inside, with live values from Home Assistant.

*Back to the [2D version](README.md)* · *[Deutsch](README-3D.de.md)* · all pictures show a made-up house with made-up values

![The made-up sample house from outside in summer](docs/3d/en/outside.png)

> [!NOTE]
> The file format may still change with later versions. Not tested yet: the Home Assistant app, Firefox and Safari. The same applies as for the whole project: no support, use at your own risk.

**You do not have to draw or program anything.** You give an AI your floor plan and a ready-made text from the program. It asks you a few questions and turns the answers into a file, the house file. You load it, done.

## Contents

1. [Install](#1-install)
2. [Create your house with AI, step by step](#2-create-your-house-with-ai-step-by-step)
3. [If something is wrong](#3-if-something-is-wrong)
4. [Finish your house](#4-finish-your-house)
5. [Live values, board and the windows from 2D](#5-live-values-board-and-the-windows-from-2d)
6. [Controls](#6-controls)
7. [Privacy](#7-privacy)
8. [Limits](#8-limits)

## 1. Install

3D is a single file, `pixelhaus3d.html`. It sits in the same folder as the 2D version, in `/config/www/itsapixelworld/`. It is part of the package on the [release page](https://github.com/dropqube/itsapixelworld/releases/latest) from version 0.4.0 on. Copy the package to `/config/www/` as described in the [installation of the 2D version](README.md#installation). Then tap **🏠 3D** at the top. **🎮 2D** takes you back.

You can also try it without Home Assistant: download `pixelhaus3d.html` and double-click it. You will see the sample house with sample values.

## 2. Create your house with AI, step by step

### What you need

- **A plan of your house.** One floor plan per storey as a PDF or photo is ideal. If you have none, a sketch on paper will do.
- **An AI that accepts pictures or PDF files**, for example Claude. A more capable model makes fewer reading errors.
- **Some patience.** The AI first asks questions and then calculates. This can take a while for a large house.

### Step 1: Gather your documents

Only the floor plan or a sketch is required. Everything else saves questions:

| Document | What for |
| --- | --- |
| **Floor plan per storey** | rooms, walls, doors, windows, stairs |
| Section | room heights, roof pitch |
| Site plan | garden, garage, driveway, compass direction |
| Elevations or photos from outside | roof shape, colours, windows, canopy |

**No plan?** Draw an outline with boxes for the rooms, one per storey. Write the room names inside and the length and width of the house outside. D stands for door, W for window, E for entrance. Then take a photo. It can be as simple as this:

![Made-up hand-drawn sketch with few dimensions](docs/3d/en/template-sketch.png)

> [!TIP]
> Make names, address and land parcel unrecognisable on the plans before you give them to an AI. On photos also faces, number plates and the house number.

Many AI chats cannot read CAD files (DWG, DXF). Save them as PDF.

### Step 2: Copy the prompt

Open **🏠 House file** in 3D and tap **Copy AI prompt**. This is a long, ready-made text that tells the AI exactly what to do. You do not have to read it.

![The house file window with the copy buttons](docs/3d/en/house-file.png)

Next to it is **Copy questionnaire**. It is optional: a list of things that no plan shows, such as the roof colour, trees or where the heat pump is. Fill in what you know and leave the rest empty.

### Step 3: Put everything into a new AI chat

1. Open a **new** chat.
2. Paste the prompt.
3. Paste the completed questionnaire below it, if you use it.
4. Attach your plans, sketches and photos.
5. Send.

### Step 4: Answer the questions

The AI first replies with a list of what it recognised in your plans, and with some questions.

- **Check the list.** Are the outer dimensions, rooms and doors right? Reading errors are easiest to correct now.
- **Answer the questions.** The AI makes a suggestion for most of them. If everything fits, “ok” is enough. Otherwise for example: “ok, except: room height on the ground floor 2.60 m, no chimney”.
- **If you do not know something**, say so. The AI should not make anything up.

> [!IMPORTANT]
> If the AI asks nothing and delivers a file straight away, it probably guessed. Then write: “Follow the procedure in the prompt and start with the inventory.”

### Step 5: Load the house file

At the end the AI gives you a long block of text starting with `{`, or a file called `house.json`.

- **As a file:** **🏠 House file → Choose file**.
- **As text:** copy the whole answer, paste it into the large field under **🏠 House file** and tap **Check pasted text**.

If everything is fine, your house appears.

### Step 6: See whether it is right

1. Open **✔ Check report** and compare outer dimensions and room areas with your plan.
2. Rotate the house with **⟲** and **⟳** and look at the roof, windows and front door.
3. Switch through the floors at the top and let the figure walk through all rooms.

![The upper floor with cut-away walls](docs/3d/en/upper-floor.png)

If something is wrong, describe it to the AI in the same chat in plain words: “The bathroom window is in the wrong wall, it belongs on the left.” Ask for the **complete** file, not just the changed part, and load it again.

### Step 7: Save

Tap **Save house file** under **🏠 House file** and keep the file safe. 3D also asks there whether it should save your house in Home Assistant automatically. Without that, only your browser remembers it, only on this device and only until you clear its data.

## 3. If something is wrong

**“Not loaded: … errors”:** This happens and is quickly fixed. Tap **Copy error report for the AI**, paste it into the same AI chat and load the new file. Sometimes it takes two or three rounds. Your current house stays in the meantime.

![Error report after a wrong dimension](docs/3d/en/error-report.png)

| Problem | What helps |
| --- | --- |
| The AI's answer stops in the middle | Write “Continue exactly where you stopped”, or ask for a file instead of text |
| The file is not recognised | Copy from the first `{` to the last `}` |
| The house is huge or tiny | Tell the AI which unit your plan uses |
| The house is mirrored | Give the AI a clear landmark: “Seen from the street, the garage is on the right” |
| The AI makes no progress after several rounds | Open a new chat and give it the prompt, documents and the latest file together |
| Notes (yellow) instead of errors (red) | The house loads anyway. Read them, often a piece of furniture is too close to the door |

**Special shapes:** a half-hipped roof, a roof on posts, a veranda or a pointed attic work. Dormers, curved walls and sloping ground do not yet. The AI should suggest the nearest simple shape.

**Roof shape unclear?** In Germany the surveying authorities publish simple 3D models of buildings, called LoD2. The sources are listed under **🏠 House file → Roof shape and heights from LoD2 data**, along with Vienna and Switzerland. On your device the program reads dimensions, roof shape and compass direction of your house and makes an extract **without an address** for the AI. Do not give the downloaded file itself to any AI, because it contains coordinates and often addresses of the whole neighbourhood.

## 4. Finish your house

You no longer need an AI for this:

- **🎨 Walls:** pattern and colour of facade and rooms, also as a HEX code.
- **➕ Garden:** garden furniture, play tower, weather station, warning light, camera, wallbox and more. Choose, tap into the picture, done. With **Move**, the thing you mean lights up in the picture. You set the **height** of trees, shrubs and hedges with a slider. You can also change the surface of driveway, paths and terrace.
- **🔥 Fireplace:** under **➕ Garden → In the house** you place an open fireplace or a wood stove against a wall, also just as decoration. A click lights the fire or puts it out. If the house has a chimney, it smokes then. The chimney itself is entered in the house file by the AI.
- **🌿 Life:** up to six people, dog and cat, garden animals, occasions such as Christmas and New Year's Eve, the season and different weather to try out. With **❄ Winter magic** there is snow on the ground or in the air whenever you like.

Then save the house file once more.

**Language:** 3D uses the language of the 2D version. You can change it at the top under **🌐**. It offers the same 15 languages as 2D. The AI prompt, the questionnaire and the check report exist in German and English; in every other language you get them in English.

### Your car

Under **🚗 Car** you choose hatchback, estate, SUV or small car and the paint colour, also as a HEX value. An AI can describe your own car:

1. **Copy AI prompt for the car** and paste it into your AI. State model, year and colour.
2. Attach photos of the front, rear and side. **Cover the number plate first.**
3. Answer the questions and paste the reply under **🚗 Car** or load it as a file.
4. If 3D reports errors, copy the error report into the same chat. If you do not like something, send the AI a screenshot.

The car stands on its parking space in real size. If there is not enough room, it is scaled down as a whole and 3D tells you. It then belongs to your house file and is saved with it.

**Lights:** on Automatic they shine when the car drives in the dark. At night you switch them with **🔦** on the car. This only affects the picture, 3D does not switch your real car.

> Brands and emblems belong to their manufacturers. Keep a file with an emblem to yourself.

## 5. Live values, board and the windows from 2D

- **Login and entities** come from the [setup of the 2D version](README.md#setup). Link further rooms under **🔌 Values**.
- **Weather:** sun, clouds, rain, snow, fog, thunderstorms and wind follow the weather entity from 2D. Rain makes puddles, and the figures open umbrellas outside. Snow only lies if it really snowed: 3D reads the history of the last ten days from Home Assistant. It disappears again when it thaws.
- **Severe weather:** heavy rain, hail, storm and blizzard have pictures of their own. 3D follows the weather entity and the wind speed. If a storm or snow warning of the German weather service is in force, the picture gets stronger. You can try everything out under **🌿 Life**.
- **Weather effects:** with **Spatial**, clouds drift over the property and cast shadows, fog lies on the ground, and lightning lights up inside a cloud. **Simple** draws flat clouds and a veil of fog and is easier on slow devices. **Automatic** is the default: 3D takes a short measurement the first time there is spatial weather and uses “Simple” if the device is too slow. You find the choice under **🌿 Life → Weather**. It only applies to this device.
- **Sun and shadows:** house and trees cast shadows according to the real position of the sun at your location from Home Assistant. Sunlight falls into the rooms through the windows. The shadows are as accurate as the heights and `north` in your house file. Neighbouring houses and mountains are not included. Under **🌿 Life → Sun and shadows** a whole day runs in time lapse, also for 21 June or 21 December.
- **Family:** whoever is set up as a person in 2D also lives in 3D. When someone leaves the house according to Home Assistant, the figure walks along the path to the edge of the plot. When the person comes home, so does the figure. Under **🌿 Life** you can show your own figures instead and try out coming and going.
- **Car:** it drives off and comes home if a location tracker or the charging cable is linked in 2D. Take the driveway and path in the house file up to the edge of the plot, then it finds its way best.
- **📋 Board:** shows selected values permanently to the right of the house, on a phone below it. You can choose from warnings, electricity, PV forecast, heating, weather, rooms, car, waste collection, appliances and who is at home.
- **📊 More:** opens statistics, trophies, plant room, weather windows, daily review and caretaker from the 2D version. Many also open with a click on the matching sign or thing. Trophies stand as cups on the bookcase.
- **Wind:** the red tip of the weather station's arrow points to where the wind comes from, matching `north` in your house file. White lines drift with the wind, faster and denser as it picks up. If Home Assistant reports no wind direction, there is no arrow.
- **Collection:** finds and fireflies exist in 3D too. They are counted together with 2D and saved in your Home Assistant user.
- **Warning light:** lights up for weather warnings in the colour of the warning level. The warning sensor of the German Weather Service has to be linked in 2D for this.
- **Waste bins:** have the colours and order from your waste calendar. Three days before collection the bin lights up, and an arrow with “in 3 days”, “tomorrow” or “today” bounces above it. Under **🌿 Life → Waste bins** you choose how many days before that starts (never, 1, 2, 3, 5 or 7) and try it out.

![At night with the board and the warning light on the carport](docs/3d/en/night-board.png)

### Switching

3D can switch the same things as 2D:

- **Lamps:** a click on the lamp or on **💡** in the room switches it at once. Lamps from 2D are already there. Link more under **🔌 Values → Lamps**, including the ceiling light of every room. When a lamp is off, its room stays dark in the picture too. Only link real lamps here, because there is no confirmation.
- **Heating, hot water, ventilation and heating curve:** click the matching sign or use **📊 More → Controls**. The window from 2D opens. It is locked until you unlock it, and locks itself again after two minutes.

Everything else only moves the figure: if you click the cooker, the figure cooks and your real cooker stays off. What the figures do on their own never switches anything.

### Hints, appliances and energy flow

- **Hints:** the figures tell you, for example, when the dishwasher has finished or the ventilation filter is due. They are the same hints as in 2D. You can turn them off under **🌿 Life**.
- **Running appliances:** dryer and dishwasher shake while the real ones are running. The fan of the heat pump turns.
- **Energy flow:** shows where the electricity goes, from the roof to battery, heat pump, car and grid. Under **🌿 Life** you choose how: **Lines along the house** (default, from the roof down the wall and along the house), **Dots of light** or **At the devices only** (arrows up: supplies electricity, down: takes electricity). With lines and devices, warmth also rises while the heat pump is running. A shine runs around the PV modules while they produce electricity.

### Time travel

Under **📊 More → Time travel** a past day plays in the house, with the values from Home Assistant: sun, battery, temperatures and weather. The slider jumps to a time of day. Nothing can be switched while you are travelling. **Back to today** ends the trip.

### Wall tablet

**🖼 Wall tablet** shows only the house, full screen and dimmed at night. The first tap brings up signs and controls, only the next one switches or moves something.

### The same house on every device

With your first own house, 3D asks whether it should **save the house in Home Assistant automatically**. As an administrator you choose for whom:

- **For all users:** everyone signed in to your Home Assistant sees this house, including a wall tablet with its own user. Only an administrator can change it. **Keep in mind:** a guest account can then open your floor plan too.
- **Only for me:** the house applies only to your user. It takes precedence over the shared one.

After that:

- 3D saves later changes (walls, garden, lamps, people) there by itself.
- The house opens on every signed-in device and stays up to date.
- It survives even if the browser loses its data.

Under **🏠 House file** you can see whether it is saved and for whom. You can also switch it off or delete it there. If the house was changed differently on two devices, 3D asks which version should apply. Older versions of Home Assistant do not have the shared storage. 3D then saves per user only and tells you so.

**After an update**, 2D and 3D check at the start whether the browser still shows an old version, and then reload by themselves.

## 6. Controls

| Action | Mouse and finger | Keyboard |
| --- | --- | --- |
| Walk | tap the place | arrow keys or WASD |
| Use something | tap it: cooker, shower, swing, tree … | |
| Switch a lamp | tap the lamp or 💡 | |
| Control another person | tap them | Tab |
| Change floor | choose at the top or tap the stairs | 0 = outside, 1, 2 … |
| Rotate | ⟲ ⟳ | Q and E |
| Zoom, move | mouse wheel or + and −, drag | + and − |
| Day and night | choose at the bottom | N |

## 7. Privacy

- The house file shows what your house looks like inside. **Treat it like a key to your home:** do not publish it, do not copy it into a GitHub issue.
- Do **not** put it into `/config/www/`. Anyone who can reach your Home Assistant address can fetch files there without logging in. Use automatic saving in Home Assistant instead (**🏠 House file**).
- “For all users” means: everyone with an account in your Home Assistant can open the house.
- 3D itself sends nothing to the internet. But whatever you give an AI is visible to its provider.

## 8. Limits

- Not possible: dormers, roof windows and mansard roofs, split levels, spiral stairs (only approximately), curved walls, sloping ground.
- The AI can misread things. The model is for looking at and does not replace a survey.
- A browser with WebGL2 is required. It may be jerky on older wall tablets, you can measure it yourself under **⏱ Performance**.

For the curious: [description of the file format](docs/3d/HOUSE-FILE.md) · [the AI prompt to read](docs/3d/AI-PROMPT.md) · [detailed list of documents](docs/3d/DOCUMENTS.md)
