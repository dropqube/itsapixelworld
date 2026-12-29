# It's a Pixel World

A dashboard for Home Assistant that shows your home as a pixel-art house with live values: solar, battery, grid, heat pump, heating and hot water, ventilation, electric car, weather and waste collection.

*[Deutsche Anleitung](README.de.md)* · all screenshots show invented sample data

> [!CAUTION]
> ## NO SUPPORT
> **This project is shared as it is. There is NO support: no help with installation or setup, no bug fixing on request and no feature requests.**
> **If you want something changed or added, fork the repository and develop it yourself.**

> [!WARNING]
> The dashboard can switch things in your house (heating, hot water, ventilation, heating curve, lamps). Climate, ventilation and heating curve controls are locked until you unlock them; lamps switch with one click. Check your entity links carefully and use it at your own risk.

> [!TIP]
> ## New in 0.4.0: your home in 3D
> Let an AI turn your floor plan into a pixel-art model you can walk through, with garden, floors and the same live values. Step-by-step guide: **[README-3D.md](README-3D.md)**.

![The house on a winter evening with Christmas lights](docs/screenshots/winter-night-en.png)

**The same idea in 3D:** garden life, a look inside, thunderstorm, fog and a winter night in one invented sample house.

[![The 3D view, animated: children on the playground in summer, the ground floor with a cook at work, thunderstorm, fog and a snowy night with the car coming home](docs/screenshots/3d-en.gif)](README-3D.md)

➡️ **How to get your own home in 3D: [README-3D.md](README-3D.md)**

> [!IMPORTANT]
> ## Let your AI assistant do the setup
> **You do not have to type in all the entities by hand.** If an AI assistant (for example Claude) is connected to your Home Assistant through MCP, it can write the whole setup file, and you just import it. Instructions and a ready-made prompt: **[AI_SETUP.md](AI_SETUP.md)**.
>
> The assistant needs a connection that returns **entity IDs**. With the official *Model Context Protocol Server* integration that is the **Home Assistant** set of tools (needs an administrator account) with **Read-only** switched on. **Device control** alone is not enough: it does not return entity IDs.

## A tour of the house

The dashboard is meant to be looked at, but also played with. Much of it only appears once the matching entities are linked, and some of it only in the right weather, season or time of day.

### 🏡 A house that lives along
- **Energy you can see:** light dots run through the cables from the roof to the house, battery, heat pump, car and grid, faster with more power. Solar panels shine, battery and car show their charge level, the hot water tank its layers, fans spin with their speed.
- **Your weather:** sun, clouds, rain, snow, fog, storm and wind. Puddles stay after rain and dry slowly. When it snows a snowman grows, and it melts again when it gets warmer.
- **A real night sky:** the moon in its actual phase, the Big Dipper, Orion in the winter months, and shooting stars, noticeably more during the Perseids and Geminids.
- **The wall clock** in the living room shows the right time.

![A summer day with full solar power](docs/screenshots/summer-en.png)

### 👨‍👩‍👧‍👦 The family
![The family at home: someone sleeps, someone sits on the sofa, a child swings, the car leaves and comes back](docs/screenshots/family-en.gif)

- **Up to six people**, each with their own `person` entity. Choose a man, woman, boy, girl or the figure with the backpack, and one of five hair colours. Their clothes match the weather.
- **You see who is at home.** Only the state `home` counts. Whoever leaves walks off the property, whoever returns walks into the house. If the status drops out for a moment, the last known one is used for up to about ten minutes.
- **They live along:** they sit on the sofa, go out into the garden, and the children use the swing. At night two sleep in the bed and the others doze on the sofa.
- **You control one figure** and switch by clicking another one or with the keys **1** to **6**.
- Names above the figures are off by default. Before you switch them on, remember that every visitor can see on a wall tablet who is at home.
- **The car comes and goes too:** with a linked location or a sensor for the plugged-in charging cable.

### 🚶 Walk, climb, take a break
![The figure sits on the sofa, climbs the ladder, sleeps and takes a bath](docs/screenshots/figure-en.gif)

- Walk with **← →** (or A / D) or by clicking, jump with **↑**, W or space.
- **Ladder:** press **↑** in front of it to climb upstairs, **↓** (or S) to come back down.
- **Take a break** with **↓**: in front of the sofa it sits down, in front of the bed it falls asleep (ZzZzZ), in front of the bathtub it takes a foam bath with soap bubbles, and on the **swing** in the garden it swings up high. Any other arrow key gets it up again.
- With a mouse or finger, just click the sofa, bed, tub or swing. The figure finds its own way.
- The figure dresses for the temperature, puts on sunglasses on sunny summer days, opens an umbrella in the rain, and its scarf flutters in the wind.
- It **speaks up** when something matters: the bins have to go out tonight, the dishwasher is done, plenty of surplus for a load of laundry, the battery is full, the car is running low, rain or frost are on the way, and more. If nobody is home or the figure is asleep, the pet takes over.

### 🐈 A cat, a dog or both
- **Pet the cat.** It sits on the fence, and in rain or snow it sleeps on the sofa, and the family sits down next to it.
- **The dog** follows the figure you control, waits at the foot of the ladder, and lies on its cushion in the rain and at night. Click it and it barks.

### ✨ Collect things
- **Fireflies** appear in the dark when it is dry. Catch them and they light up in the jar above the trophy shelf (up to 10 a day).
- **Finds** sparkle somewhere around the house (up to 3 a day). Some hang high up, so jump. There are ten: some only turn up in spring, summer, autumn or winter, one only in the rain, one only at night.
- Your collection is kept in the **album** in the trophy window and saved in your Home Assistant user. Finds from several devices are merged.

### 🏆 Trophies
- Bronze, silver and gold for your own records: sunniest day and month, self-sufficiency, streaks, export, heat pump efficiency, total yield, money saved, the coldest day you got through. They come from your Home Assistant long-term statistics.
- **Four secret achievements.** We won't tell.
- The cups stand on the shelf next to the TV. A new record is celebrated with a trophy over the house and confetti.

### 🖱️ Things to click
| Click on … | … and you get |
| --- | --- |
| a sign | the history of that value, and controls for heating, hot water and ventilation |
| the outside temperature | the weather station with history |
| the sky or the dish on the roof | the weather room with forecast (and rain radar in Germany) |
| the TV | statistics for day, week, month and year, in three chart styles |
| the trophy shelf | trophies and album |
| the mailbox | the daily report (the flag goes up in the evening) |
| the heat pump | the plant room: a cutaway of the refrigerant cycle |
| fridge, dryer, dishwasher | what they are doing right now |
| sofa, bed, bathtub, ladder, swing | the figure goes there and sits, sleeps, bathes, climbs or swings |
| another person | from now on you control them |
| the lamps at the wardrobe and above the door | **switches them** (in live mode) |

![The plant room: cutaway of the heat pump](docs/screenshots/plantroom-en.png)

### 🌱 Seasons, occasions and life underground
- Flowers and butterflies, fireflies on summer nights, falling leaves in autumn.
- A hedgehog on its rounds (asleep in a pile of leaves in winter), great tits at the bird feeder when it is cold.
- Below ground: a mouse family and a mole with a different routine each season, and a worm under the carport.
- **Christmas** lights, tree and Advent wreath, **Easter** eggs and a bunny, glowing **pumpkins** in autumn, **fireworks** on New Year's Eve.

### 🧰 Useful too
- **Waste collection:** the day before, the bin that has to go out glows and gets an arrow.
- **Heating curve:** drag two points, nothing is sent before you confirm.
- **Best time** for laundry or charging, from the solar forecast.
- **Time travel:** pick a past day and watch the house as it was. Scrub through the day or let it play.
- **Caretaker:** tells you once when a device the dashboard uses drops out, and lists weak batteries.
- **Weather warnings** turn a beacon on the roof in the warning colour (German Weather Service).
- **Wall tablet mode:** full screen, dimmed at night; the first tap only shows the values, so nothing gets switched by accident.

![Statistics of one month](docs/screenshots/statistics-en.png)

### 🧪 Try everything right away
No need to wait for winter: two sample days work without Home Assistant, the **Test** button plays through occasions, seasons, warnings, devices and device failures, and the weather list lets you make it rain or snow. It only changes what you see, nothing is switched.

## Requirements

- Home Assistant
- [Node.js](https://nodejs.org) 20.19 or newer, only if you build the dashboard yourself

## Installation

1. Download `itsapixelworld-….zip` from the [latest release](https://github.com/dropqube/itsapixelworld/releases/latest) and unpack it. (“Source code” there is not the ready-to-use package.)
2. Copy the folder `itsapixelworld` to `/config/www/` on your Home Assistant.
   If the folder `www` did not exist before, restart Home Assistant once.
3. Open `http://<your-home-assistant>:8123/local/itsapixelworld/index.html`.
   To get it into the sidebar, add a dashboard of type “Webpage” with that address.
4. Click **Live** and sign in. The setup opens on the first connection.

### Build it yourself

Only needed if you want to change the code or use your own graphics. Clone this repository, run `npm ci` and `npm run build`, then copy the **contents** of `dist/` to `/config/www/itsapixelworld/`.

After an update, copy the new files and reload with Ctrl+F5.

For development: `npm run dev`, then connect with your Home Assistant address and a long-lived access token. Without a token the sign-in only works if Home Assistant allows the redirect.

## Setup

Press **⚙ Setup**. “Fill in suggestions” reads your energy dashboard and some common integrations (Solcast, Forecast.Solar, Ecowitt and similar stations, DWD, Vallox, Samsung EHS-Sentinel, Home Connect, cars with a location and charge level). It only fills empty fields. **Please check every suggestion**, then save.

- An AI assistant connected through MCP can prepare the whole setup for you: see [AI_SETUP.md](AI_SETUP.md).
- If an administrator saves the setup **for all users**, it applies to everyone in your Home Assistant, including a wall tablet with its own user. With **Only for me** it applies only to you. Older versions of Home Assistant can only save per user.
- Trophies, finds, caretaker notes and chart style stay per user. They are stored with your Home Assistant user and in the browser.
- Use **Export** and **Import** to copy the setup to another Home Assistant or to back it up.
- The export file contains your entity IDs, car name and tariffs. Do not publish it.
- Bin colours are guessed from the calendar entry names. If a local name is not recognised, choose the bin type in the setup under “Waste collection”.
- Under “Family and pets” you link the people and choose figures, hair colours, pet and swing. The suggestions fill in the people, you choose the figures. With the swing the garden is wider, so the house is a little smaller on wide screens.
- Enter your own electricity price and feed-in tariff; the preset values are placeholders.

## Languages

English, German, Dutch, French, Spanish, Italian, Portuguese, Polish, Swedish, Danish, Norwegian, Czech, Finnish, Russian, Chinese (simplified).

The dashboard follows the language of Home Assistant; you can fix one in the setup.

**English and German are maintained. The other 13 are machine translations that no native speaker has checked.**

The texts are JSON files in `public/lang/` (after the build: `lang/`). You can edit them directly on your server. To add a language, copy `en.json`, translate it and add one line to `index.json`. Missing texts appear in English.

## Limits

- Units follow your Home Assistant unit system: °C, km/h, mm, hPa and l/min, or °F, mph, inches, inHg and gal/min. The sample days are metric until you connect.
- Weather warnings, weather report and rain radar need the German Weather Service integrations and cover Germany only; the texts come in German.
- Suggestions for the plant room and the heating curve only exist for Samsung heat pumps with EHS-Sentinel. Other systems have to be linked by hand, and state texts (valve, defrost) may not be recognised.
- The ventilation controls expect a `fan` entity with preset modes named Home, Away and Boost.
- The best time for laundry uses half-hour values as provided by Solcast, otherwise only daily values.

## Privacy

The dashboard talks only to your Home Assistant. It sends nothing anywhere else. The browser keeps the sign-in of Home Assistant, the setup, trophies and finds in its local storage. Everything except the sign-in is also stored in Home Assistant, the setup for all users or only for you, as you choose. A long-lived token is only kept in memory.

## Your own graphics

PNG files in `src/sprites/` replace the drawn objects, see `src/sprites/README.txt`. Code comments are in German.

### 🚗 Your own car under the carport

The green car is only a placeholder. To park yours there:

1. Get the source code (clone the repository or take “Source code” from the release). The ready-to-use ZIP is not enough here, because the images are built in.
2. Use `vorlagen/auto.png` as a template: **210 × 70 pixels, transparent background, front facing left, wheels at the bottom edge.** Paint over it or draw your own pixel art in that size, without anti-aliasing.
3. Save the image as `src/sprites/auto.png`. The name has to be exactly that.
4. Build and copy as described in [Build it yourself](#build-it-yourself), then reload with Ctrl+F5.

The dashboard draws the charging lights at a fixed place across the doors. The car appears once one is linked, and on the sample days without Home Assistant. For an update the image has to be in `src/sprites/` again before you build, so keep a copy.

The other images in `vorlagen/` work the same way, for example the sofa, the bed or the cat. If you publish your fork, only use images you are allowed to share.

## License

[MIT](LICENSE). You may use, change and pass on the code as long as the license notice stays in. It comes without any warranty.
