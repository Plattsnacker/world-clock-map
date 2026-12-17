# Weltzeit-Karte (World Clock Map)

*Deutsche Version: [README.md](README.md)*

Browser extension (Manifest V3) for Chrome and Firefox that replaces the "New Tab" page with a world map. The map shows the day/night boundary, the positions of the sun and moon, and the current times of selected cities and all UTC time zones.

![New tab with world map, day/night boundary and city times](docs/screenshot_1.png)

## Features

- **World map in the new tab**: Country outlines on a map from 84° N to 60° S. Antarctica is cut off.
- **Map style**: Flat (default), **relief** showing mountains, plateaus and ocean depths as shaded relief, **without water** (the entire surface of the Earth, sea floor included, as one continuous relief, as if the oceans had dried up: shelves become lowlands, ocean basins dark depressions, mid-ocean ridges and deep-sea trenches stand out; without coastlines or country borders), **political** (each country in its own shade of the land colour, neighbours always different), **dot grid** (land made of evenly spaced dots) **waterlines** (contour lines along the coasts as on old atlases), **coloured pencil** (each country hatched with coloured pencil in its own tone, a hatched coastal band in the sea, paper grain and slightly wobbly outlines), **watercolour** (soft washes with darker edges, a cloudy wash in the sea, uneven pigment and fine granulation), **ASCII art** (land and sea made of monospaced characters: "#" for land, tapering off towards the coast via "+ : .", waves "~" in the sea) or **satellite** (NASA "Blue Marble" satellite image). The relief comes from the gray shaded relief by [Natural Earth](https://www.naturalearthdata.com/), "without water" from the NOAA elevation model [ETOPO1](https://www.ncei.noaa.gov/products/etopo-global-relief-model). All styles except "satellite" are drawn in the colours of the active theme; with the satellite image, the theme only determines the night shade, markers and interface.
- **Map projection**: **Equirectangular** (default, lines of longitude and latitude evenly spaced), **Mercator** (preserves angles, greatly enlarges areas towards the poles, Greenland appears as large as Africa), **Miller** (a compromise between the two) or **Gall-Peters** (equal-area, all countries in their true proportions). All four are cylindrical projections: meridians stay vertical, the map wraps seamlessly at the edges, and map section, "Noon in the centre", map styles and all layers work in every projection. The aspect ratio of the map depends on the projection.
- **Day/night boundary**: The night side is darkened, with a soft twilight down to 12° below the horizon. The strength can be adjusted with a slider in the settings.
- **Twilight zones (optional)**: Dashed lines in the sun colour mark where the sun is 6°, 12° and 18° below the horizon, i.e. the limits of civil, nautical and astronomical twilight. The lines are labelled −6°, −12° and −18° on the evening side. A city's tooltip names the current phase (day, civil, nautical or astronomical twilight, night) and the sun's altitude.
- **Golden and blue hour (optional)**: The strip along the day/night boundary where it is currently golden hour (sun between 6° above and 4° below the horizon) is tinted warm, and the adjoining blue hour strip (4° to 6° below) blue. Both colours are fixed and the same in every theme. A city's tooltip also names golden or blue hour together with the sun's altitude.
- **Noon in the centre (optional)**: Instead of letting the day/night boundary move across the map, the map itself moves. The place where it is currently 12 noon (sun at its highest) then always stays in the centre. Cities, sun, moon, space stations, earthquakes, volcanoes, aurora and the time zone bar move along, and the map wraps seamlessly at the edges.
- **Map section (optional)**: Instead of the whole Earth, a section can be shown, e.g. Europe, North America, the Atlantic or the Pacific, or a frame dragged freely on a mini world map (also across the date line). Only the map is zoomed; cities, sun, moon, symbols, labels and lines keep their size. The section is adapted to the window shape and widened if necessary so the new tab is filled.
- **Sun at zenith (optional)**: Marks the point where the sun is currently directly overhead (including the equation of time). Hovering shows a tooltip.
- **Moon with moon phase (optional)**: Marks the point where the moon is currently at its zenith. The disc shows the current phase as seen from the northern hemisphere (waxing = lit on the right). Hovering shows a tooltip with the name of the phase (e.g. "Waxing gibbous") and the illuminated fraction in percent.
- **Planets (optional)**: Marks the point where Mercury, Venus, Mars, Jupiter, Saturn, Uranus, Neptune and Pluto are currently at their zenith – each planet as a small disc in its typical colour, Saturn with a ring. The positions are computed locally from JPL orbital elements, without network access. Hovering shows a tooltip with the name, the coordinates of the zenith point and the current distance from Earth (in million km and AU).
- **Space stations and telescopes (optional)**: Shows the current position of the International Space Station (ISS), the Chinese space station Tiangong and the Hubble Space Telescope, each switchable individually. Each object has its own small icon and colour (ISS in theme colours, Tiangong rose, Hubble violet), along with its ground track: half an orbit back (faint) and one orbit ahead (dashed). The ground track can be hidden per object. The position is updated every 10 seconds. Hovering shows a tooltip with name, coordinates and orbital altitude.
- **Earthquakes (optional)**: Marks the earthquakes of the last 24 hours as red circles whose size grows with magnitude. The circles slowly "breathe", and every 4 seconds or so a faint wave runs outwards from each of them, two for quakes from the last hour. Older quakes fade. With the system setting "Reduce motion", the markers stay static. The minimum magnitude is adjustable (from 2.5 up to 6.0, default 4.5). Hovering shows a tooltip with magnitude, region, time, coordinates and focal depth. Data from the USGS, updated every 10 minutes.
- **Volcanic eruptions (optional)**: Marks the currently ongoing volcanic eruptions with a dark volcano cone whose crater gives off a gently pulsing glow (it stays still with “reduce motion” enabled). The higher the Volcanic Explosivity Index (VEI) of the eruption, the larger the symbol. The minimum strength is adjustable (all, or from VEI 1 up to VEI 4, default all). Hovering shows a tooltip with name, start of the eruption, the highest VEI so far and the coordinates. Earthquakes and volcanoes share one block on the settings page but can be switched separately. Data from the Smithsonian Institution's [Global Volcanism Program](https://volcano.si.edu/), updated every 6 hours.
- **Aurora (optional)**: Shows the short-term forecast (30–90 minutes) of the NOAA Space Weather Prediction Center (OVATION model) of where aurora might be visible, as a softly drawn area: green for low, through yellow to red for high probability. Hovering shows a tooltip with the probability at that spot and the forecast time; a city's tooltip also mentions it if it is above 0%. Updated every 10 minutes.
- **Cloud cover (optional)**: Overlays the current cloud cover from infrared images of weather satellites on the map; the more opaque, the denser and higher the clouds. On dark themes the clouds are almost white, on light themes grey, on the satellite image white; on the night side they are darkened along with the map. The image comes from [Live Cloud Maps](https://github.com/matteason/live-cloud-maps), where it is regenerated every 3 hours; it is less accurate near the poles.
- **Tropical cyclones (optional)**: Shows active hurricanes, typhoons and cyclones worldwide with a cyclone symbol at their current position, plus the track so far (solid), the forecast (dashed) and the cone of uncertainty. The colour depends on the strength: blue tropical depression, yellow tropical storm, orange hurricane/typhoon. Hovering shows a tooltip with name, strength, maximum wind speed, position and data time. If no storm is currently active, the legend says so. Data from [GDACS](https://www.gdacs.org/), updated every 30 minutes.
- **Grid and lines (optional)**: Shows a subtle 30° grid, plus the labelled equator, tropics, Arctic Circle and International Date Line. The date line follows a simplified course (Bering Strait, Aleutians, Kiribati, Samoa/Tonga). The Antarctic Circle lies outside the visible map area.
- **Cities with local time**: Each selected city gets a label with its name and local time. If the city is already on a different day than you, the weekday is shown as well. Labels are placed automatically so that they overlap as little as possible, with a leader line if needed.
- **City info in the tooltip**: Hovering over a city (dot or label) shows a tooltip with latitude and longitude as well as sunrise, sunset and day length for today, each in local time. North or south of the polar circles it may say "Polar day" or "Polar night" instead. With twilight zones or golden and blue hour switched on, the twilight phase and the sun's altitude are added.
- **Country flags (optional)**: The flag of the corresponding country is shown to the left of the place name. For custom cities, the country can be chosen when adding them.
- **Working hours (optional)**: Cities where it is currently usual office time (weekdays 9 am–5 pm local time) get a green briefcase next to the time; the city tooltip says whether it is currently working hours there. In countries with a Friday–Saturday weekend (e.g. Saudi Arabia, Israel, Egypt), Sunday to Thursday count as working days, in Iran and Afghanistan Saturday to Wednesday. Public holidays are not taken into account.
- **Current weather (optional)**: Next to each city's time, the current temperature (in °C or °F) and a small weather icon are shown (clear, partly cloudy, cloudy, fog, rain, snow, thunderstorm; with a moon at night). The icons adopt the colours of the active theme.
- **Air quality (optional)**: After each city's time and temperature, a round icon with wind lines shows the current air quality according to the European Air Quality Index (EAQI) in six levels: turquoise good, green fair, yellow moderate, red poor, dark red very poor, purple extremely poor. The city tooltip shows the level, index value and fine particulate matter (PM2.5 in µg/m³). The values come from the models of the Copernicus Atmosphere Monitoring Service (CAMS), provided via [Open-Meteo](https://open-meteo.com/), updated every 30 minutes.
- **Your own time zone highlighted**: Cities in your time zone and the matching time zone band are marked in orange.
- **Mark other date (optional)**: Time zone bands where it is already a different day than for you (already tomorrow or still yesterday) are finely hatched on the map and in the time zone bar. There the time zone bar also shows the weekday, and the legend explains the hatching.
- **Time zone bar**: Below the map, the current time is shown for every zone from UTC−12 to UTC+12.
- **Header**: Local time with seconds, date with calendar week (ISO 8601) and day of the year, time zone name and UTC offset.
- **Little surprises**: Every now and then something unexpected happens on the map. Can be switched off at the end of the settings page.
- **Settings page**:
  - Twelve colour themes (Night, Light, Atlas, Ocean, Sunset, Terminal, Autumn, High contrast, Rosé, Neon, Golden, Meadow) with preview
  - Custom theme: all map and interface colours as well as the night intensity can be set freely
  - Map style: flat (default), relief, without water, political, dot grid, waterlines, coloured pencil, watercolour, ASCII art or satellite
  - Map projection: equirectangular (default), Mercator, Miller or Gall-Peters; the frame for the map section is chosen in degrees on the mini world map and carried over into the projection
  - Night darkness: slider from 0 % (no darkening) to 200 % of the theme's night intensity, with a mini preview in the current theme; 100 % (default) matches the previous look, double-click resets the slider
  - Map section: presets (whole world, continents, Middle East, Atlantic, Pacific) or a custom frame on a mini world map – drag it out, move it, zoom with the mouse wheel or plus/minus, move with the arrow keys; "Noon in the centre" only applies at full map width
  - Choice of 110 cities, grouped by region (North America, Central & South America, Europe, Africa, Asia, Oceania)
  - Sun, moon, planets, ISS, Tiangong, Hubble, earthquakes and volcanic eruptions (each with minimum strength), aurora, cloud cover, tropical cyclones, "Noon in the centre", grid, "Mark other date", twilight zones, golden and blue hour, country flags, working hours, weather display and air quality can each be switched on and off (sun and moon are on by default)
  - Time format: 24 hours (default) or 12 hours with AM/PM; applies to the header, cities, time zone bar and sun times
  - Temperature unit: °C (default) or °F
  - Language: German (default), Croatian, Danish, Dutch, English, French, Italian, Low German, Spanish or Swedish; applies to all texts on the map and the settings page, and open tabs switch immediately. Place names are always shown in the local language (e.g. "Lisboa", "København", "Ciudad de México"), or in English for non-Latin scripts (e.g. "Tokyo", "Moscow", "Cairo"). Country names, dates and weekdays follow the selected language (with Low German, country names are in standard German).
  - Search by city, country or time zone
  - "Select all", "None" and "Default", also per region
  - Add custom cities with name, IANA time zone (e.g. `Europe/Berlin`), country (optional, for the flag) and coordinates
  - Little surprises (on by default): unobtrusive switch at the very end of the page
  - Changes are saved immediately and applied to open tabs.

## Installation

The extension is not published in the Chrome Web Store and is loaded as an unpacked extension:

1. Open `chrome://extensions` in Chrome.
2. Turn on **Developer mode** in the top right.
3. Click **Load unpacked** and select this folder (`weltkarte`).
4. Open a new tab. Chrome may ask whether you want to keep the changed "New Tab" page. Confirm with **Keep changes**.

After changing the code, click the reload icon on the "Weltzeit-Karte" entry at `chrome://extensions`.

Also works in other Chromium browsers such as Microsoft Edge (`edge://extensions`) or Brave.

When loading, Chrome may show the warning "Unrecognized manifest key 'browser_specific_settings'". This entry is only meant for Firefox; the warning can be ignored.

### Firefox

Requires Firefox 128 or newer. Without signing by Mozilla, the extension can only be loaded temporarily in regular Firefox versions:

1. Open `about:debugging#/runtime/this-firefox` in Firefox.
2. Click **Load Temporary Add-on…** and select the file `manifest.json` in this folder.
3. Open a new tab. Firefox may ask whether you want to keep the changed "New Tab" page. Confirm with **Keep changes**.

The temporary add-on only stays installed until Firefox is closed. After changing the code, click **Reload** on the "Weltzeit-Karte" entry at `about:debugging`.

There are two ways to install it permanently:

- **Get it signed**: Pack the folder contents as a ZIP (the files directly in the ZIP, not in a subfolder) and upload it to [addons.mozilla.org](https://addons.mozilla.org/developers/), either publicly or as "self-distributed" (unlisted). The signed `.xpi` file can then be installed normally.
- **Without a signature**: In Firefox Developer Edition, Nightly or ESR, set `xpinstall.signatures.required` to `false` in `about:config`, and load the ZIP file (renamed to `.xpi`) via `about:addons` → gear icon → **Install Add-on From File…**.

The add-on ID `weltzeit-karte@plattsnacker` is fixed in the manifest. Without a fixed ID, Firefox would assign a new one on every load, and the saved settings would be lost.

## Usage

- **Select cities**: Click the gear icon in the top right of the new tab, or go to `chrome://extensions` → Weltzeit-Karte → **Details** → **Extension options**.
- **Add a custom city**: On the settings page, under "Custom cities", enter the name, time zone, latitude and longitude. Suggestions are offered for the time zone. You can find coordinates e.g. by right-clicking in Google Maps.
- **Choose a colour scheme**: On the settings page, under "Colour scheme", click a theme. "Custom theme" opens an editor. It starts with the colours of the most recently selected theme. With "Copy colours from" you can load a ready-made theme as a starting point at any time.
- **Show or hide the sun, moon and planets**: On the settings page, under "Display", tick or untick "Show sun", "Show moon" or "Show planets" (the planets are shown or hidden together). The day/night boundary always stays visible.
- **Show ISS, Tiangong and Hubble**: On the settings page, under "Display", in the "Space stations and telescopes" block, tick "Show ISS", "Show Tiangong" or "Show Hubble". The "Show orbit track" checkbox to the right of each one hides that object's ground track, leaving only the icon. The orbital data is loaded when a tab is opened and renewed every 6 hours. Without an internet connection, cached orbital data is used for up to a week; after that the object is hidden.
- **Show country flags**: On the settings page, under "Display", tick "Show country flags". The flags are included locally in the extension; nothing is downloaded.
- **Show the weather**: On the settings page, under "Display", tick "Show current weather". The weather data is loaded when a tab is opened and updated every 15 minutes. Without an internet connection, the labels simply appear without weather.
- **Reset**: "Default" restores the 31 preselected cities. Custom cities are kept but deselected.

## Permissions and privacy

| Permission | Purpose |
| --- | --- |
| `storage` | Stores the city selection, custom cities and settings in `chrome.storage.sync`. With Chrome or Firefox sync enabled, they are available on all your devices. Weather and air quality data, orbital data (ISS, Tiangong, Hubble), earthquake and volcano data, the aurora forecast, the cloud image and the tropical cyclone data are cached in `chrome.storage.local`. |
| `https://webservices.volcano.si.edu/*` (optional) | Only requested when you switch on the volcano display. The Global Volcanism Program's data service does not allow cross-origin requests (CORS), so the extension needs a host permission for it. If you decline, the display stays off. |

Map data, the city catalogue and all calculations are entirely local. As long as weather, air quality, space stations and telescopes, earthquakes, volcanoes, aurora, cloud cover and tropical cyclones are switched off (the default), the extension does not download anything from the internet and does not send any data.

With the weather display switched on, the coordinates of the selected cities (rounded to two decimal places) are sent to the free weather API of [Open-Meteo](https://open-meteo.com/). Neither your own location nor any other personal data is transmitted, and no API key is required. The results are cached for 15 minutes so that not every new tab triggers a request. Free use of Open-Meteo is limited to non-commercial purposes.

With the air quality display switched on, the coordinates of the selected cities (rounded to two decimal places) are likewise sent to the free air quality API of [Open-Meteo](https://open-meteo.com/), without your own location, personal data or an API key. The results are cached for 30 minutes.

For each object switched on (ISS, Tiangong, Hubble), the extension downloads its current orbital elements (TLE) from [CelesTrak](https://celestrak.org/) at most every 6 hours. The requests are the same for all users and contain no data about you or your cities. The positions are calculated locally from them.

With the earthquake display switched on, the extension downloads the list of earthquakes of the last 24 hours from the [USGS](https://earthquake.usgs.gov/earthquakes/feed/) at most every 10 minutes. Depending on the selected minimum magnitude, one of the public feeds is requested. The request is the same for all users and contains no data about you or your cities.

With the volcano display switched on, the extension downloads the list of ongoing volcanic eruptions from the Smithsonian Institution's [Global Volcanism Program](https://volcano.si.edu/) at most every 6 hours. This request, too, is the same for all users and contains no data about you or your cities.

With the aurora display switched on, the extension downloads the current forecast from the [NOAA Space Weather Prediction Center](https://www.swpc.noaa.gov/products/aurora-30-minute-forecast) at most every 10 minutes. This request, too, is the same for all users and contains no data about you or your cities.

With cloud cover switched on, the extension downloads the current cloud image (greyscale JPEG, 2048 × 1024 pixels, about 400 KB) from `clouds.matteason.co.uk` ([Live Cloud Maps](https://github.com/matteason/live-cloud-maps)). It checks at most every 30 minutes whether there is a new image; an unchanged one is not transferred again thanks to its ETag. The request is the same for all users and contains no data about you or your cities.

With the tropical cyclone display switched on, the extension downloads at most every 30 minutes the list of tropical cyclones from the [Global Disaster Alert and Coordination System (GDACS)](https://www.gdacs.org/) of the United Nations and the European Commission, plus the track and forecast of each active storm. These requests, too, are the same for all users and contain no data about you or your cities.

## Project structure

```
weltkarte/
├── LICENSE                    MIT licence
├── manifest.json              Manifest V3: replaces the new tab, settings page, icons
├── newtab.html                "New Tab" page
├── app.js                     Map drawing (canvas), sun and moon position, space stations and telescopes, night shade, labels, time zone bar
├── style.css                  Styles for the new tab
├── options.html               Settings page
├── options.js                 City selection, search, custom cities
├── options.css                Styles for the settings page
├── i18n.js                    Translations (da, de, en, es, fr, hr, it, nds, nl, sv) and helper functions for switching languages
├── cities.js                  Shared: city catalogue, default selection, storage access, flag helpers
├── weather.js                 Load and cache weather data from Open-Meteo, draw weather icons
├── airquality.js              Load and cache air quality (EAQI, PM2.5) from Open-Meteo, draw the air quality icon
├── planets.js                 Compute planet positions (Mercury to Pluto) from JPL orbital elements
├── satellites.js              Load and cache orbital elements of ISS, Tiangong and Hubble from CelesTrak, compute position and ground track
├── storms.js                  Load tropical cyclones from GDACS, reduce them to track, forecast and cone of uncertainty, and cache them
├── volcanoes.js               Load and cache ongoing volcanic eruptions from the Global Volcanism Program
├── clouds.js                  Load and cache the current cloud image from Live Cloud Maps, crop it to the map section
├── surprises.js              Little surprises: pick the moment, play the animation above the map
├── data/countries-110m.json   Country outlines as TopoJSON (scale 1:110 million)
├── data/relief.jpg            Gray shaded relief for the "Relief" map style (Natural Earth, 4000 × 1600 px, cropped to 84° N … 60° S)
├── tools/PrepRelief.java      Generates data/relief.jpg from the Natural Earth raster GRAY_50M_SR_OB (not used at runtime)
├── data/drained-height.jpg    Elevation image for the "Without water" map style (ETOPO1 including the sea floor, 4000 × 1600 px, cropped to 84° N … 60° S)
├── data/drained-shade.jpg     Shaded relief for the "Without water" map style (computed from the same elevation data)
├── tools/PrepDrained.java     Generates both images from an ETOPO1 raster in ESRI ASCII format (not used at runtime)
├── data/satellite.jpg         Satellite image for the "Satellite" map style (NASA Blue Marble Next Generation, July 2004, 4000 × 1600 px, cropped to 84° N … 60° S)
├── tools/PrepSatellite.java   Generates data/satellite.jpg from NASA's world.topo.bathy.200407.3x5400x2700.jpg (not used at runtime)
├── flags/                     Country flags as SVG (4:3) from flag-icons, with their own MIT licence
├── docs/                      Screenshots for the README
└── icons/                     Icons in 16, 48 and 128 px
```

## Technical details

- **No dependencies, no build step**: Plain HTML, CSS and JavaScript.
- **Chrome and Firefox from one code base**: The code uses the `chrome.*` namespace. Firefox provides it in Manifest V3 as well, including promises. The only Firefox-specific part is the `browser_specific_settings` block in the manifest (add-on ID, minimum version, data collection declaration). Chrome ignores it.
- **Rendering**: The map is drawn on a `<canvas>` in the chosen projection and adapted to the screen's pixel density. Land, borders and time zone bands live in a cached base layer. Only the night shade, sun, moon, space stations and cities are redrawn.
- **Projections**: All selectable projections are cylindrical, so longitude maps linearly to x. For each projection, `app.js` (`PROJECTIONS`) only holds a function for the north–south axis in "equator degrees" plus its inverse; `projY` and `unprojY` (tooltips) go through it. The map section is still stored in degrees and converted into the projection during layout. The night shade is computed row by row in the projection. Raster images in degrees of latitude (relief, satellite, aurora, cloud cover) are simply stretched in the equirectangular projection; otherwise they are laid out in horizontal strips of a few device pixels so that every image row lands on its latitude. Mercator is limited to ±89° so that lines running to the pole (date line) stay finite.
- **Night darkness**: The `nightShade` setting (percent, in steps of 5) scales the night intensity (`nightAlpha`) of the active theme; the resulting opacity is capped at 95 % as in the theme editor. This keeps the slider meaning the same for every theme, and 100 % is exactly the theme value.
- **Relief**: `data/relief.jpg` is the Natural Earth raster `GRAY_50M_SR_OB`, cropped to the map extent. Land and sea are normalised separately so that gray 128 means "neutral". The base layer blends the image over the theme colours with `hard-light` (60 % opacity): lighter values (mountains, shelves) brighten, darker ones (lowlands, deep sea) darken. The image is only loaded once the style is selected. To regenerate with JDK 11+: `java tools/PrepRelief.java GRAY_50M_SR_OB.tif data/relief.jpg 4000 0.85`.
- **Without water**: `data/drained-height.jpg` holds the ETOPO1 elevation (Ice Surface, 1/15°) as a gray value: 0 to 128 linear from −11,000 m to sea level, above that by square root up to 8,800 m so that lowlands and low mountain ranges stay distinguishable. `data/drained-shade.jpg` is a shaded relief computed from it (light from the north-west, 45° high, ten-fold vertical exaggeration, flat areas = gray 128); the elevations are smoothed slightly first so that the tracks of bathymetric surveys do not show up as noise. At runtime the elevation image is coloured via `getImageData` with a lookup table built from the theme (`drainedRamp()` in `app.js`): the sea floor gets no water colour but the land colour, darkened towards the night colour with depth and only slightly tinted towards the sea; upwards it runs via the border colour to the text colour. The shaded relief is blended on top with `hard-light` (60 %) as for the relief style. The result is computed once per theme at image resolution and cached. Coasts and borders are not drawn; only while the images are loading does the flat map with outlines show. Both images are only loaded once the style is selected. To regenerate with JDK 11+: download the raster via ERDDAP (`https://coastwatch.pfeg.noaa.gov/erddap/griddap/etopo180.esriAscii?altitude%5B(-60):4:(84)%5D%5B(-180):4:(180)%5D`, about 60 MB), then `java tools/PrepDrained.java etopo.asc data/drained-height.jpg data/drained-shade.jpg 4000 0.8`.
- **Satellite**: `data/satellite.jpg` is the NASA image "Blue Marble Next Generation" (July 2004, with relief and ocean depths), cropped to the map extent. It fully replaces the theme's sea and land colours; borders are drawn on top in a neutral light colour. Like the relief, it is only loaded once the style is selected. To regenerate with JDK 11+: `java tools/PrepSatellite.java world.topo.bathy.200407.3x5400x2700.jpg data/satellite.jpg 4000 0.85`.
- **Political**: Countries that share a border line (arc) in the TopoJSON count as neighbours. On load, each country gets one of five shades by greedy colouring (countries with many neighbours first); the shades are mixed step by step from the land colour towards the border colour. With light land the steps are larger so the differences stay visible.
- **Dot grid and waterlines**: Both styles need no extra data and are computed from the country outlines when the base layer is built. For the dot grid, the land mask is rendered offscreen and sampled on a grid with an integer number of columns, so it wraps seamlessly with "Noon in the centre". The dot colour is the land colour mixed step by step (from 30 %) towards the border colour until its contrast ratio to the sea is at least 1.8; otherwise the dots would be barely visible on light land (e.g. "Light", "Atlas", "Rosé"). Each waterline is a wide stroke around the coast whose inside is punched out again with `destination-out`; the layer is repeated shifted by ±map width so lines continue across the map edge.
- **Coloured pencil and watercolour**: Neither style needs extra data. Each country gets one of the five tones from "political" (neighbours always different), mixed from the land colour and the theme's border, accent, local-time and sun colours. Coloured pencil: an offscreen tone raster sets the colour of each hatching stroke (short strokes in two directions, clipped to the land); the coastal band is hatching masked by a blurred coast stroke (`ctx.filter`). Watercolour: countries are filled with crisp but wobbly outlines; the darker edge (a thin strong line at the edge that fades softly inwards) is applied with `source-atop`, so it stops exactly at the edge; the cloudy unevenness is horizontally periodic value noise overlaid with `soft-light`. All random values are deterministic (fixed seed, outline offsets derived from the coordinate), and strokes near the edge are repeated at ±map width, so the map looks the same on every rebuild and wraps seamlessly with "Noon in the centre".
- **ASCII art**: Needs no extra data. The map is divided into character cells (about 1 : 1.75, an integer number of columns as with the dot grid); the offscreen land mask is sampled at 4 × 4 points per cell. From 80 % land coverage the cell shows "#", below that "+", ":" or "." depending on coverage. Sea cells get a wave "~" depending on their distance to the nearest land cell (continuous right at the coast, every second cell and fainter one cell further out), and on the open sea an occasional "~" or "-" from a hash of the cell number; at full map width the distance is computed across the edge so the grid wraps seamlessly with "Noon in the centre". The font size is fitted to the cell width with `measureText`. The character colour is the border colour mixed step by step towards the text colour until its contrast ratio to the sea is at least 4, since thin characters would otherwise be hard to see.
- **Updates**: The clock in the header ticks every second; the map is redrawn once a minute (every 10 seconds with the ISS, Tiangong or Hubble switched on) and additionally whenever the tab becomes visible again.
- **TopoJSON**: Decoded directly in `app.js` without a library. Polygons that cross the date line (e.g. Russia, Fiji) are "unwrapped" and drawn twice with an offset.
- **Weather**: All cities are queried in a single batch request to Open-Meteo (`current=temperature_2m,weather_code,is_day`). The WMO weather codes are mapped to seven icon types, which are drawn directly onto the canvas. Open-Meteo allows requests from any origin (CORS), so the extension does not need an additional host permission.
- **Air quality**: Like the weather, queried in batch requests (50 cities each) to the Open-Meteo air quality API (`air-quality-api.open-meteo.com`, `current=european_aqi,pm2_5`), which serves the CAMS model data and also allows CORS. The European Air Quality Index is mapped to six levels (up to 20, 40, 60, 80, 100, above); the icon colours are fixed and based on the European Environment Agency's colour scale, lightened for dark themes.
- **Moon**: Position and phase are calculated using the main perturbation terms of the lunar orbit (after Meeus), accurate to about one degree. The phase results from the elongation between moon and sun.
- **ISS, Tiangong, Hubble**: The position is calculated locally from the orbital elements (two-line elements; NORAD numbers 25544, 48274 for Tiangong's core module Tianhe, 20580): a Kepler orbit with the secular perturbations caused by the Earth's oblateness (J2) and the orbital decay caused by the residual atmosphere, converted to geographic coordinates via sidereal time and the WGS84 ellipsoid. With fresh orbital elements, the deviation from a full SGP4 calculation is a few to a few tens of kilometres, i.e. less than one pixel to a few pixels on the map. CelesTrak allows requests from any origin (CORS); no host permission is needed.
- **Volcanoes**: The extension queries the Global Volcanism Program's WFS service (layer `GVP-VOTW:E3WebApp_Eruptions1960`, filter `ContinuingEruption='True'`), which returns position, start and the highest VEI reached so far for each eruption. The service sends no CORS headers; the settings page requests the optional host permission via `chrome.permissions.request()` when the display is switched on.
- **Cloud cover**: `clouds.js` downloads `clouds.jpg` (2048 × 1024) from "Live Cloud Maps", an equirectangular world map made from infrared images of EUMETSAT's geostationary satellites (bright = cold, i.e. high or dense clouds). The service sends CORS headers, so no host permission is needed. The image is cached as a data URL in `chrome.storage.local`, re-requested via ETag with `cache: 'no-cache'` after 30 minutes and reused offline for up to 12 hours. On loading it is cropped to the map section and the grey value converted into a density: below 70 cloud-free (hides cold ground, which the infrared image shows as grey), full opacity from 220. `app.js` colours a layer from it in the theme's cloud colour (`COLORS.cloud`, `COLORS.cloudAlpha`; white with the "satellite" style) and draws it before the night shade.
- **Little surprises**: `surprises.js` holds the list `SURPRISES`, each entry with its period, the probability when a tab is opened and a start function. In tabs left open, another attempt follows every 10 to 20 minutes (probability `again`). Fixed start times come from the optional `next`. The animations run as SVG or a small canvas of their own in a layer above the map without redrawing the map, accept no mouse events and fetch nothing from the network. They are skipped in hidden tabs and with reduced motion (`prefers-reduced-motion`). For testing, a surprise can be started shortly after loading with `newtab.html?surprise=<id>`, even outside its period; `?surprise=all` starts all of them at once, and several IDs are separated by commas. If `SURPRISE_PREVIEW` holds IDs or `all`, this happens whenever a tab is opened.
- **Languages**: All texts live in `i18n.js` (object `STRINGS`, one block per language with the same keys). Static texts in the HTML pages carry `data-i18n` attributes; dynamic texts are fetched in code via `tr(key, params)`. If a key is missing, German is used. Dates, weekdays, decimal separators and country names come from `Intl` according to the language. The exception is Low German (`nds`): browsers do not support it and would fall back to their own language. It therefore uses `de-DE` as its locale, and weekdays and months are defined in `STRINGS.nds` (`date.weekdays`, `date.weekdaysShort`, `date.months`).
- **Time zones**: All times come from the browser's time zone database via `Intl.DateTimeFormat`. Daylight saving time is therefore taken into account automatically.
- **Twilight zones**: Each line is a small circle at an angular distance of 90° + depth around the subsolar point. It is sampled in 2° steps of bearing, the longitudes are unwrapped and drawn at both map edges with `forEachWrap`. This keeps the lines correct even when they enclose a pole and run once around the globe. The phase in the tooltip comes from the sun's altitude at the location, computed from the same subsolar point as the night shade.
- **Golden and blue hour**: Computed in the same loop as the night shade into a separate layer of the same resolution and drawn on top of it. The transitions are soft: over 1.5° at the top, and over 1° each from gold to blue at −4° and at the end at −6°.
- **Other date**: For each nominal time zone band (UTC−12 to UTC+12), the day number since 1970 in UTC+n is compared with your own local time. If it differs, the code draws a tileable hatch (8 × 8 pixels, theme text colour) over the band after the night shade, so it stays visible on the night side too. Half-hour time zones such as India count with their exact local time.
- **Local testing**: `newtab.html` and `options.html` can also be opened via a simple local web server without an extension context. The settings are then stored in `localStorage`. Opening them directly via `file://` does not work, because the browser then blocks `fetch()` for the map data.

  ```sh
  python -m http.server 8000
  # then open http://localhost:8000/newtab.html
  ```

### Extending the city catalogue

New cities for all users are added in `cities.js` in the array `CATALOG_RAW`:

```js
// [name, IANA time zone, latitude, longitude, region index, country code]
['Bremen', 'Europe/Berlin', 53.08, 8.80, 2, 'de'],
```

Enter the name in the local language, or in English for non-Latin scripts; place names are not translated. The region index refers to the array `REGIONS`, the country code (ISO 3166-1 alpha-2, lower case) to the flag in `flags/`. The ID is generated automatically from the name (e.g. `bremen`); an optional seventh field sets it explicitly. This is necessary for renamed cities so that saved selections are preserved (e.g. `Lisboa` with the ID `lissabon`). If the city should be selected by default, also add its ID to `DEFAULT_IDS`.

## Version

1.37.0

## Licence

Released under the [MIT licence](LICENSE).

The flags in `flags/` come from [flag-icons](https://github.com/lipis/flag-icons) (MIT licence, see `flags/LICENSE`).

The relief in `data/relief.jpg` is based on [Natural Earth](https://www.naturalearthdata.com/) (public domain).

The images `data/drained-height.jpg` and `data/drained-shade.jpg` are based on [ETOPO1](https://www.ncei.noaa.gov/products/etopo-global-relief-model) (Amante, C. and B. W. Eakins, 2009, NOAA National Centers for Environmental Information; public domain).

The satellite image in `data/satellite.jpg` comes from "Blue Marble Next Generation" by [NASA Earth Observatory](https://science.nasa.gov/earth/earth-observatory/) (Reto Stöckli, NASA Goddard Space Flight Center; public domain).

The cloud image of the "cloud cover" option comes from [Live Cloud Maps](https://github.com/matteason/live-cloud-maps) (Matt Eason, CC0). Contains modified EUMETSAT data.
