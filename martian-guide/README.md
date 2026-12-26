# Martian Guide

![Martian Guide: sharp 3D view of Valles Marineris from NASA MRO CTX imagery](docs/hero.jpg)

**Live app:** https://jeevanxx.github.io/martian-guide/ · **30-second video:** [docs/martian-guide-30s.mp4](docs/martian-guide-30s.mp4)

### Quick start (2 minutes)
1. Open the live app and press **Explore the planet** (or **Demo** for a guided tour).
2. Zoom into Valles Marineris or Gale crater: sharp 5 m orbital imagery streams in.
3. Open **Marswalk** → **Jezero crater** to see a planned walk, its turn-back point and oxygen with a likely range.
4. Press **SIM → Dust storm** for emergency guidance, then **Generate mission debrief**.

| Plan a walk | Mission debrief | Phone |
|---|---|---|
| ![Marswalk at Jezero](docs/marswalk.jpg) | ![Mission debrief](docs/debrief.jpg) | ![Phone layout](docs/phone.jpg) |


**Live:** https://jeevanxx.github.io/martian-guide/

A 3D map of Mars for planning a **Marswalk**, built for the NASA Space Apps Challenge 2026 (*Interplanetary Survival Guide: Martian Map*).
It layers data from six NASA missions (Viking, Mars Global Surveyor, Mars Odyssey, Mars Reconnaissance Orbiter, Curiosity and Perseverance) and ESA's Mars Express (HRSC terrain blend, OMEGA minerals) so an astronaut can plan a route, its science stops and its safety margins.

## What it does
- **Sharp zoom everywhere:** below 700 km altitude the globe streams the Caltech Murray Lab CTX mosaic (about 5 m per pixel, NASA MRO), coloured with the Viking mosaic; below 25 km at the Curiosity site it switches to HiRISE (under 1 m per pixel). A loading indicator shows while imagery arrives.
- **Likely ranges:** oxygen, cooling water and rover energy are shown with a likely range (energy model −20% / +30%), not just one number.
- **Marswalk planner:** drop waypoints and science stops. It works out distance, climb, slopes, suit time and when you're back, and marks a **turn-back point** when a walk is too long.
- **Safer path:** a route search over the terrain that stays under your slope limit.
- **Science stops:** suggested objectives from the data under each stop (water-formed minerals, rock unit, bedrock vs dust, ice, Perseverance's real drives).
- **Live NASA Mars Trek layers:** 7 map layers (CTX global mosaic, MOLA + HRSC relief, Viking, THEMIS day/night infrared, HiRISE Jezero, HiRISE Curiosity site) stream from Mars Trek as you zoom and drape over the 3D terrain, with credits and an automatic fallback.
- **Geology:** the USGS global geologic map as a layer (filter by age or unit); place cards show the unit and its official USGS interpretation, checked live with the USGS map service; routes show the units they cross.
- **Rover routes:** Curiosity's real drive (NASA Mars Trek) with its 14 waypoints and Trek's descriptions, a replay, and NASA's 2019 proposed Mount Sharp route shown as NASA's image. Historical, not live tracking.
- **Rover images:** Perseverance raw images loaded live from NASA's feed by sol and camera, with time, camera and credit for each image. Nothing is downloaded or stored.
- **Conditions:** Mars clock (Mars Year, season, local solar time, sunrise/sunset), Curiosity's latest REMS weather, radiation from Curiosity's RAD.
- **Survival analysis:** scores the planet for a first base, a solar camp or a science mission, and compares places.
- **About the data:** a panel listing which features show real data and which are calculations or models. NASA Worldview (Earth imagery) is kept separate from the Mars map.
- **Model checked against NASA spacesuit tests:** the walking-energy model is within 16% of both of NASA's measured suited-walking tests (−16% and +9%). See **About the data → Methods & model check**, where every number is tagged Cited, Model or Assumption.
- **Safety bubble:** a live map of everywhere the astronaut can still reach and get home from, shrinking during the walk.
- **Emergency drills:** suit leak (30 min backup oxygen, finds a rover pickup), dust storm and solar storm (nearest terrain shelter).
- **Radio shadows:** where hills block the radio link from the habitat to the suit (ITU-R P.526 knife-edge method, 401 MHz), with a relay suggestion when a route goes silent.
- **Helmet view:** walk the route or a drill in first person, with a visor HUD, mini-map, gloves, and readouts marked SIMULATED where they have no source.
- **Real sunlight:** the globe shows day and night for the current Mars time (subsolar point from the Mars24 clock), with a toggle.
- **Phobos and Deimos:** real orbit sizes and speeds (Phobos rises in the west), sun-lit phases and Mars-shadow eclipses, on the globe and in the helmet sky.
- **Odds of getting home:** 1,000 simulated walks per plan over the model's uncertainties (effort, speed, random stops).
- **Solar power and link to Earth:** energy per sol at a site with a dust slider; Earth distance, radio delay and solar conjunction windows from JPL planet orbit elements.
- **Helmet view realism:** filmic lighting, the Sun at its real size from Mars with glare, everyday dust haze, afternoon dust devils and optional sound.
- **Real spacesuits:** pick NASA's EMU (real data-book figures; it fails on Mars because its sublimator needs vacuum) or a Mars suit concept (NASA's 2026 targets: 104 kg, 8 h, evaporator cooling, LiOH CO₂ scrubber). The helmet view shows NASA's Z2 planetary suit prototype (NASA 3D Resources) as your EVA buddy.
- **2-minute guided demo** (press **Demo**) and a full guided tour. **One-page technical brief:** [brief.html](brief.html) ([PDF](Martian-Guide-brief.pdf)). **Demo video (2 min):** [docs/martian-guide-demo.mp4](docs/martian-guide-demo.mp4).

## Real data vs models
| Real data, shown as published | Calculated or modelled |
|---|---|
| Mars Trek imagery (Viking, CTX, HiRISE, THEMIS, MOLA/HRSC), MOLA/HRSC/CTX terrain, USGS geology and interpretations, CRISM/OMEGA/THEMIS minerals, TES thermal inertia and dust, SWIM ice (60°N–60°S), Mars Odyssey neutron hydrogen beyond 60°, Perseverance and Curiosity paths, Perseverance raw images, Curiosity REMS weather and RAD dose rate, IAU names | Mars clock (Mars24 method), walking/rover speed, suit time and turn-back point, path choices (safest terrain, fastest, resource-saving), sunlight on the globe, moon orbits (positions along the orbit are a guess), solar power per sol (first-order dust model), Earth link and conjunctions (JPL approximate elements), Monte Carlo odds of getting home, rule-based Mission Assistant answers (built only from the data and calculations listed here), simulated oxygen/water/energy use and return-to-base check (Pandolf 1977 effort model; not real suit data), radiation per walk, air pressure, survival score, science-stop suggestions. Thermal inertia and dust values are read from coloured maps, so they're relative. |

## Data sources
- NASA Mars Trek live map tiles (WMTS), plus the Esri OnMars CTX service it lists (credit: NASA/JPL/MSSS/Caltech Murray Lab/Esri)
- NASA Mars Trek: Viking MDIM 2.1 colour mosaic, MGS MOLA shaded relief, MRO CTX mosaics, Mars Odyssey THEMIS day IR, MGS TES thermal inertia and dust cover index, Perseverance traverse, aqueous mineral distribution (Ehlmann & Edwards 2014)
- NASA PDS: MGS MOLA MEGDR elevation
- USGS Astrogeology: HRSC/MOLA blended 200 m terrain (HRSC: ESA/DLR/FU Berlin, ESA Mars Express; MOLA: NASA/GSFC); Mars 2020 HiRISE mosaic and CTX 20 m terrain of Jezero
- USGS–NASA Planetary Geologic Mapping Program: global geologic map of Mars (Tanaka et al. 2014, SIM 3292), https://astrogeology-usgs.hub.arcgis.com/pages/interactive-maps-mars
- Mars Perseverance raw images gallery, linked from science stops: https://mars.nasa.gov/mars2020/multimedia/raw-images/
- Curiosity's proposed path up Mount Sharp (NASA), compared with the Gale plan: https://science.nasa.gov/resource/curiositys-proposed-path-up-mount-sharp/
- NASA Worldview: Earth imagery, kept separate from the Mars map (explained in the app's About the data panel): https://worldview.earthdata.nasa.gov/
- NASA EMU Hardware Data Book (ESOC-13 Rev V); Ogilvie et al., Mars Portable Life Support System Status and Plan (ICES-2026-126); Ogilvie & Swartout, Mars Spacesuit Mass Requirements (ICES-2026)
- NASA 3D Resources: Z2 Spacesuit model (github.com/nasa/NASA-3D-Resources)
- CMU Graphics Lab Motion Capture Database (mocap.cs.cmu.edu), walking trials 07_01 and 35_01–35_04 via the BVH conversion by B. Hahne; free for all uses. The database was created with funding from NSF EIA-0196217.
- IAU/USGS Gazetteer of Planetary Nomenclature
- SWIM project: subsurface ice consistency maps (60°N to 60°S)
- Mars Odyssey Neutron Spectrometer, Averaged Neutron Data v2 (NASA PDS Geosciences Node, ODY-M-GRS-5-AND): epithermal neutron counts averaged over local-summer seasons of Mars Years 26–33, used for ice beyond 60°. Fewer epithermal neutrons mean more hydrogen; the app turns this into a relative index and scales it to SWIM where the two overlap (correlation r = 0.78). Coarse: 5° grid, about 300 km.
- NASA Mars Trek: Curiosity traverse path and waypoint descriptions
- NASA raw-image feed for Perseverance (images credited per image, JPL image use policy)
- USGS SIM 3292 Description of Map Units: unit interpretations
- NASA / Centro de Astrobiología: Curiosity REMS weather (https://mars.nasa.gov/msl/mission/weather/)
- Hassler et al. 2014, *Science* 343: Curiosity RAD surface radiation (0.67 mSv/day)
- NASA Mars fact sheet: surface pressure and scale height
- Allison & McEwen 2000: Mars time algorithm (as used in NASA GISS Mars24)

## Limits
This is a concept prototype, not a mission tool. Terrain is 20 m at Jezero, 200 m in the other close-ups and about 7 km elsewhere, so boulders and small scarps don't show. Walking speed, rover speed and suit time are labelled planning guesses you can change in the app.

## Mission workflow
1. Pick a place on the globe (or search 1,926 IAU names).
2. Explore layers: survival score, water ice, sunlight, steepness, ground firmness, dust, geology.
3. Plan a Marswalk: click waypoints, add science stops, choose Safest / Fastest / Resource-saving / Straight path.
4. Read the turn-back point and the simulated oxygen, cooling water and battery use.
5. Simulate an emergency (SIM switch or Emergency button) and get step-by-step guidance.
6. **Generate mission debrief**: a one-page summary (GO / NO-GO, route, resources, path comparison, hazards) that can be printed or saved as PDF.

## Scientific validation
Open **About the data → Scientific validation** in the app for every formula and assumption. In short:
- **Measured:** MOLA, CTX/HRSC terrain, TES, Odyssey neutron hydrogen, THEMIS, Curiosity REMS and RAD, USGS geology, IAU names.
- **Derived:** slope, local time and seasons (Mars24, Allison & McEwen 2000), polar ice estimate, air pressure from elevation.
- **Simulated:** walking speed (Tobler), metabolic power (Pandolf et al. 1977, load terms scaled to Mars gravity), oxygen, cooling water, battery, rover energy, survival score.
- Routes use A* search on a terrain grid; the cost function differs per path mode.
- Checked with automated browser tests (resources only increase along a route, return trip ≈ 2× one-way, heavier load → more oxygen, short suit time → turn-back warning). **Not** checked against real spacesuit data or with users.

> Martian Guide is an educational research prototype, not an operational astronaut safety system.

## Mission Assistant: two modes
- **Rule-based (default):** answers only from Martian Guide's own data, no internet AI involved.
- **AI mode (optional, beta):** paste your own free Google Gemini key (aistudio.google.com/apikey). The key is saved only in your browser and sent only to Google's Gemini API. For each question the app first gathers numbered facts from its own data for the current place and route; the AI must answer from those facts, cite them ([F1], [F2]…) and say when the data doesn't cover something. If the AI fails, the rule-based answer is shown instead.

## Use of AI
In line with the Space Apps rule to state where and how AI tools were used:
- **My part:** I chose the challenge, decided what the app should do (Marswalk planner, turn-back point, science stops, layers, demo), reviewed every version and directed the changes.
- **AI assistance:** I used **Claude (Anthropic)** as a coding assistant to write most of the JavaScript, process the NASA datasets into map tiles, and check facts against sources.
- **Interface design:** the first visual style (colours, fonts, panel layout, operations sidebar) was adapted from a design generated with **Google Stitch** (AI design tool), then applied to the app by hand with Claude's help. In December 2026 the interface was **redesigned with Claude** (new colours, fonts, side menu, globe labels and drawer layout), then refreshed again with Claude: a warm Mars palette, two fonts, strict status colours, real sunlight, moons, simulations and a code split. Sensor cards show only real data, never placeholder numbers.
- **Helmet view design:** the layout of the first-person helmet view was based on AI-generated reference pictures of a helmet visor that I supplied. The view itself is drawn in code; none of those pictures appear in the app.
- **Model check, drills, radio, demo, brief and demo video (December 2026):** written with Claude. I chose what to build and the default suit mass, and checked the results. The demo video was recorded automatically from the real app.
- No AI-generated images are used in the app. All imagery and data come from the NASA, USGS and IAU sources above.

## Tech
Plain HTML, CSS and JavaScript with [three.js](https://threejs.org) r128 (self-hosted in `vendor/`). Styles live in `css/app.css` and the code in `js/` (files numbered in load order). Close-up terrain loads only when you zoom in or plan there. Fonts: Archivo and Inter. Client-side app, no server: NASA/USGS/ESA data are pre-processed into `tiles/` and `data/`; live data comes from NASA Mars Trek, the USGS geologic map service and NASA's raw-image feed. Hosted on GitHub Pages.

---
Made by [Jeevan J Shine](https://jeevanxx.github.io).
