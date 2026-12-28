# What your AI needs for the house file

You do not need everything. A floor plan as a PDF or a simple hand-drawn sketch is enough to start with. The AI asks for whatever is missing. The more you provide, the fewer questions it has.

## Documents

| Document | What the AI reads from it | Important |
| --- | --- | --- |
| **Floor plan or sketch per storey** | rooms, walls, doors, windows, stairs | required |
| **Section** | room heights, slabs, roof pitch, knee wall, sills | very helpful |
| **Site plan** | plot, position of the house, garage, driveway, north arrow | very helpful for the outside |
| **Elevations** | roof shape, window heights, facade | helpful |
| **LoD2 data** | roof shape, eaves and ridge height, orientation | helpful if section and elevations are missing |
| **Photos from outside** | colours, facade, doors, garden | helpful |
| **Module plan of the PV system** | roof side, columns and rows | if available |
| **Floor area calculation** | room areas for checking | helpful |

**File format:** preferably PDF or a picture, one page per storey, straight and sharp enough to read every dimension. Many AI chats cannot read CAD files (DWG, DXF) directly. Export them as a PDF with dimensions and room names shown and without the title block that holds name and address.

**Photos:** one per side of the house, as straight from the front as possible. Make faces, number plates and the house number unrecognisable. Photos can contain the place they were taken as invisible data. A screenshot of the picture usually does not.

Floor plan, section, elevations and site plan are usually part of the building application. If you do not have them, ask your local building authority for the building file.

## What documents can look like

Three made-up examples. Yours may look different, the numbers just have to be readable.

**Floor plan with dimensions.** Easy to see: dimension chains outside, room names with area, doors with their opening arc, stairs with an arrow.

![Made-up floor plan with dimension chains](beispiele/template-floor-plan.png)

**Site plan.** It shows the plot, distances, north arrow and everything outdoors. It is normal for it to be rotated differently from the floor plan.

![Made-up site plan with north arrow](beispiele/template-site-plan.png)

**Hand-drawn sketch.** Boxes with names, length and width of the house, W for window, D for door, E for entrance. That is all you need.

![Made-up sketch with few dimensions](beispiele/template-sketch.png)

## No plan? A sketch will do

Pen and paper are enough, then take a photo from above. It does not have to be pretty.

1. For each storey draw the outline and the rooms as boxes and write the room names inside.
2. Add the **outer dimensions of the house**, length and width. This is the most important part.
3. Measure what is easy: length and width of the larger rooms, from wall to wall. “Approx.” is fine.
4. Mark doors with D, windows with W, the front door with E. Draw an arrow pointing up at the stairs.
5. With several storeys: keep the same side at the top and show where the stairs are.

The AI suggests the rest and you confirm it. The house will then look right, but it is not an exact survey.

## Information that is in no plan

Copy the list, fill in what you know and send it along. Gaps are fine.

```
HOUSE
Storeys (cellar, ground floor, upper floor, attic):
Room height per storey / slab thickness:
Facade (render, clinker brick, masonry, wood) and colour:
Roof: shape, pitch, colour, knee wall, overhang:
Chimney (where):
Fireplace or wood stove (room, wall, real or just as decoration):
Canopy or veranda (position, width, depth, outer height, on the wall or on posts, does the house roof continue?):

PLOT
Size (width × depth) and distance of the house from the boundaries:
Where is north, where is the street:
Terrace, paths, driveway (position, size):
Garage, carport, garden shed (position, size, detached or attached):
Trees (deciduous or conifer, position, approximate height, for fruit trees the kind):
Hedges, fences, shrubs, beds, pond, sandpit:
Waste bins, letterbox, lanterns:
Terrace furnished as (dining area, lounge corner, sun loungers, nothing):
Optional: barbecue, fire bowl, planters, play tower with slide and swing (position):
Optional: weather station, warning light for weather warnings (only in the picture), camera, outdoor light, satellite dish, bird box, robot mower (in the garden, on the carport, on the wall, on the roof?):

TECHNOLOGY (only what really exists, with its place)
PV: roof side, modules side by side × rows:
Battery, inverter:
Heat pump (outdoor unit), hot water tank, ventilation:
Car, wallbox:

FURNISHING
Furniture that is not on the plan:
Wall colours or floors that matter to you (HEX codes welcome):

DISPLAY
Figure (man, woman, boy, girl, hair colour) and starting place:
Further people, at most five (only looks, no names):
Which values as signs:
```

## LoD2: official 3D building models

LoD2 is the 3D building model of the surveying authorities. For every building it contains the footprint and a simplified roof shape. The sources below cover Germany, Vienna and Switzerland.

**Good for:** roof shape, ridge direction, eaves and ridge height, orientation to north, extensions and garages as separate parts.

**Not included:** rooms, windows, doors, colours. Canopies, verandas and dormers may be missing because the roof shape is simplified. Show them to the AI with an elevation, section or photo. LoD2 does not replace the floor plan.

**Accuracy:** the German states quote about 1 m for the heights, more for complicated roofs. Dimensions from your plans therefore always take precedence.

### Where to get the data

- **Baden-Württemberg:** <https://www.lgl-bw.de/Produkte/3D-Produkte/3D-Gebaeudemodelle/LoD2/index.html>
- **Bayern:** <https://geodaten.bayern.de/opengeodata/OpenDataDetail.html?pn=lod2>
- **Berlin:** <https://gdi.berlin.de/geonetwork/srv/api/records/3c7c49af-00a4-3bcd-bc00-20e7f0f1b7bf>
- **Brandenburg:** <https://data.geobasis-bb.de/geobasis/daten/3d_gebaeude/lod2_gml/>
- **Bremen:** <https://www.geo.bremen.de/produkte/3d-produkte/3d-gebaeudemodelle-11892>
- **Hamburg:** <https://suche.transparenz.hamburg.de/dataset/3d-gebaeudemodell-lod2-de-hamburg2>
- **Hessen:** <https://opendata.hessen.de/dataset/3d-gebaudemodell-he-lod2>
- **Mecklenburg-Vorpommern:** <https://laiv.geodaten-mv.de/afgvk/Geotopographie/Download?produkt=LOD2>
- **Niedersachsen:** <https://www.lgln.niedersachsen.de/startseite/geodaten_karten/3d_geobasisdaten/3d_gebaudemodelle/3d-gebaudemodelle-lod1-und-lod2-142891.html>
- **Nordrhein-Westfalen:** <https://www.opengeodata.nrw.de/produkte/geobasis/3dg/lod2_gml/lod2_gml/>
- **Rheinland-Pfalz:** <https://lvermgeo.rlp.de/produktinformationen/geotopografie/3d-geodaten/3d-gebaeudemodell>
- **Saarland (catalogue entry):** <https://www.metaver.de/trefferanzeige?docuuid=65f8568a-f59f-484e-a0f1-98bad2cce647>
- **Sachsen:** <https://www.geodaten.sachsen.de/downloadbereich-digitale-3d-stadtmodelle-4875.html>
- **Sachsen-Anhalt:** <https://www.lvermgeo.sachsen-anhalt.de/de/gdp-download-lod2.html>
- **Schleswig-Holstein:** <https://geodaten.schleswig-holstein.de/gaialight-sh/_apps/dladownload/dl-lod2.html>
- **Thuringia (catalogue entry):** <https://geomis.geoportal-th.de/geonetwork/geonetwork/api/records/97d152b8-9e00-49f3-9ae4-8bbb30873562>
- **Austria: only Vienna found:** <https://www.wien.gv.at/stadtplanung/generalisiertes-dachmodell>
- **Switzerland: swissBUILDINGS3D:** <https://www.swisstopo.admin.ch/de/landschaftmodell-swissbuildings3d-3-0-beta>

As of December 2026, compiled by web search. Most pages are in German. Pages can move, in that case search for “LoD2 Download” and your state. Mind the licence on the respective page. No source was found for the other Austrian states.

### How only your house reaches the AI, without an address

The data usually come as a tile with all buildings in the area (CityGML, extension `.gml`). It contains coordinates and, where available, the address of every building. **Do not give this file to the AI.** The prototype evaluates it on your device:

1. **House file → Roof shape and heights from LoD2 data → Evaluate LoD2 file**, then choose the `.gml` file (unpack ZIP files first).
2. Enter street and house number. If your building has no address in the data, search by length x width, for example `9.0 x 7.6`.
3. Check on the small map that the right house is blue. Tap a garage or extension if it belongs to it.
4. **Copy extract for the AI** and paste it into the chat with your documents.

The extract contains only outline, roof shape, heights above ground and the direction of north. It starts at [0, 0] and names no address, coordinates, building identifier or file name. The file and your search are neither stored nor sent.

> **Privacy:** no reference to a location belongs in the house file either. If the program finds something in it that looks like an address, a coordinate or a building identifier, it tells you. Black out name, address and land parcel on plans. Everything you give the AI is visible to its provider.
