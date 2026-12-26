// ===== About the data: what's real, what's modelled, and NASA Worldview kept separate =====
(function(){
const REAL=[
 ["Imagery","Viking colour mosaic (USGS MDIM 2.1); MRO CTX close-ups and the CTX global mosaic (Murray Lab, streamed); MRO HiRISE at Jezero and the Curiosity site; Mars Odyssey THEMIS day and night infrared; MOLA + HRSC colour relief","NASA Mars Trek, USGS, Esri OnMars"],
 ["Terrain heights","MGS MOLA laser altimetry (global), HRSC + MOLA 200 m blend (close-ups), MRO CTX 20 m terrain (Jezero)","NASA PDS, USGS"],
 ["Geology","44 rock units and their official interpretations from the USGS global geologic map; the unit at a clicked point is checked live with the USGS map service","USGS SIM 3292 via Mars Trek"],
 ["Minerals","Water-formed mineral detections (clays, sulfates, silica, chlorides, carbonates)","Ehlmann & Edwards 2014: CRISM, OMEGA, THEMIS"],
 ["Ground and ice","Thermal inertia and dust cover (MGS TES); buried-ice consistency between 60°N and 60°S (SWIM); hydrogen beyond 60° from Mars Odyssey's neutron spectrometer (local-summer averages, Mars Years 26–33, 5° grid, scaled to the SWIM scale where both overlap)","NASA Mars Trek, SWIM project, NASA PDS Geosciences Node"],
 ["Rover paths","Perseverance's drives (sols 14–1176); Curiosity's drives and 14 waypoint descriptions (to about sol 2004). Historical, not live","NASA Mars Trek"],
 ["Rover images","Perseverance raw images with their camera, time and credit, loaded live","NASA raw-image feed"],
 ["Weather and radiation","Curiosity's REMS reports (newest public report: 25 Aug 2026); RAD surface dose rate of 0.67 mSv per day","NASA/CAB, Hassler et al. 2014"],
 ["Names","1,926 official feature names","IAU/USGS Gazetteer"]];
const MODEL=[
 ["Spacesuits","Three choices in the Marswalk planner. NASA EMU: real figures from NASA's EMU Hardware Data Book (552 g usable oxygen, about 4.5 kg water, 26.6 A-h battery at 16.8 V, LiOH CO₂ canister for 671 g, 7 h); it fails on Mars because its sublimator needs vacuum (NASA ICES-2026-126). Mars suit concept: NASA's 2026 targets (104 kg, 8 h, evaporator cooling, LiOH scrubber) with EMU-sized tanks, since no Mars tank sizes are published. CO₂ made is taken as 1.2 g per g of oxygen breathed (respiratory quotient 0.87)."],
 ["EVA buddy (3D)","NASA's Z2 planetary spacesuit prototype, from NASA 3D Resources (free, no copyright), reduced from 16.9 MB to 430 KB for the web. We added a skeleton. His walk uses real human motion capture (10 strides from the CMU Graphics Lab Motion Capture Database, free for all uses), re-timed for Mars gravity (stride = 2.3 × hip height × (v² ÷ g·h)^0.3, g = 3.71 m/s²). His feet stay planted on the terrain, step onto pebbles and around bigger rocks. The capture is ordinary walking on Earth, not a suited astronaut."],
 ["Sunlight on the globe","Day and night are drawn for the current moment: the point where the Sun is overhead comes from the Mars clock (latitude = solar declination, longitude where it is local noon). Switch it off with the sun button in the map controls."],
 ["Phobos and Deimos","Real orbit radii (9,376 km and 23,463 km) and periods (7 h 39 min and 30 h 18 min), in Mars's equatorial plane, lit by the real Sun, dark in Mars's shadow. Where each moon is along its orbit is a fixed guess, not an ephemeris, and both are drawn larger than life so they show."],
 ["Solar power","Per sol at the selected place, from the date's Sun–Mars distance, the sun's path and a dust slider. Dust dimming is a first-order model (direct beam plus approximate scattered light), not the Appelbaum & Flood (1990) tables used for missions."],
 ["Link to Earth","Earth–Mars distance, radio delay and solar conjunction windows from JPL's approximate planet orbit elements (Standish), valid 1800 to 2050."],
 ["Odds of getting home","1,000 simulated walks per plan, drawing effort (×0.8 to ×1.3), walking speed (±10%) and a 5%-per-hour chance of a 20–40 minute stop. These spreads are assumptions we chose, not suit test data."],
 ["Mars clock","Mars Sol Date and Mars Coordinated Time (top left), Mars Year, season, local solar time, sunrise and sunset are calculated with the Allison & McEwen (2000) method behind NASA's Mars24. A calculation, not a measurement."],
 ["Suit time and turn-back point","Walking speed (Tobler's hiking function × a cautious suit pace), rover speed, suit time and reserve are planning guesses you can change."],
 ["Path choices","A* route searches over the terrain grid: Safest terrain (quickest under your slope limit), Fastest (ignores the limit) and Resource-saving (least estimated oxygen and battery). Slopes are only as fine as the terrain (20 m at Jezero, 200 m in other close-ups, about 7 km elsewhere)."],
 ["Mission Assistant","A rule-based helper (no AI service). It matches keywords in your question and answers only from the data and calculations listed on this page, naming the source each time. When the app has no data, it says so."],
 ["Oxygen, water and energy","Simulated educational estimates, not real suit or rover data, checked against NASA suited walking tests (see Methods & model check). Effort comes from the Pandolf load-carrying equation (1977) scaled to Mars gravity plus NASA's measured suit cost; oxygen from 20.1 kJ per litre of O₂; cooling water from evaporation (2.48 MJ/kg; a suit on Mars can't use a vacuum sublimator). Suit capacities come from the suit you pick in the planner: the NASA EMU's data-book figures, the Mars suit concept, or sizes scaled from your suit time. Rover battery default (8.7 kWh) matches the Apollo Lunar Roving Vehicle; rover mass, efficiency and electronics load are guesses. The turn-back point uses whichever runs out first: suit time or a supply."],
 ["Radiation per walk","Curiosity's measured daily rate multiplied by the walk's length. No suit shielding or solar storms."],
 ["Air pressure","Estimated from the NASA fact-sheet pressure and scale height, scaled by elevation."],
 ["Survival score and mission fit","A weighted model of ice, landing air, flatness, sunlight and terrain variety. It shows where to look closer, not where it's safe."],
 ["Science-stop suggestions","Simple rules applied to the real data under each stop (for example, high thermal inertia → likely bedrock)."],
 ["Thermal inertia and dust values","Read from Mars Trek's coloured maps, so they're relative (low to high), not physical units."]];
document.querySelector("#more-menu").insertAdjacentHTML("beforeend",`<button id="btn-about" role="menuitem">About the data</button>`);
document.querySelector(".atlas").insertAdjacentHTML("beforeend",`<div id="about" class="lightbox" hidden role="dialog" aria-modal="true" aria-label="About the data"><div class="lb-in about-in"><button class="x" id="ab-close" aria-label="Close">×</button>
 <h2>About the data</h2><div class="seg ab-tabs"><button data-tab="real" aria-pressed="true">What's real here</button><button data-tab="sci" aria-pressed="false">Methods &amp; model check</button><button data-tab="earth" aria-pressed="false">Earth: NASA Worldview</button></div>
 <div id="ab-real"><h3>Real data, shown as published</h3><table class="abt">${REAL.map(r=>`<tr><th>${r[0]}</th><td>${r[1]}<small>${r[2]}</small></td></tr>`).join("")}</table>
 <h3>Calculated or modelled (estimates)</h3><table class="abt">${MODEL.map(r=>`<tr><th>${r[0]}</th><td>${r[1]}</td></tr>`).join("")}</table>
 <h3>Checks against known events</h3><p class="note">Computed live by the app's own code when you open this panel, next to the real value.</p><table class="abt" id="ab-checks"></table>
 <p class="note">Martian Guide is a concept prototype by Jeevan J Shine for NASA Space Apps 2026, built with AI assistance (Claude for code; Google Stitch for the interface design). Full source list: Layers → About this map and sources.</p></div>
 <div id="ab-methods" hidden></div><div id="ab-earth" hidden><div class="histbadge prop">Earth only · not used on the Mars globe</div>
 <p>NASA Worldview shows near-real-time satellite imagery of <b>Earth</b> from NASA's Earth-observing missions. It is one of the resources listed for this challenge, but it has no Mars data, so Martian Guide doesn't mix any of it into the Mars map.</p>
 <p>What it offers this project is the idea behind the Layers panel: switch between data layers from different missions over the same place, and see where each one comes from.</p>
 <p><a class="btnlink" href="https://worldview.earthdata.nasa.gov/" target="_blank" rel="noopener">Open NASA Worldview (Earth)</a></p>
 <p class="srcmini">NASA Worldview is part of NASA Earthdata (EOSDIS).</p></div></div></div>`);
const show=t=>{document.querySelectorAll(".ab-tabs button").forEach(b=>b.setAttribute("aria-pressed",b.dataset.tab===t));$("ab-real").hidden=t!=="real";$("ab-earth").hidden=t!=="earth";const m=$("ab-methods");if(m)m.hidden=t!=="sci"};window._aboutTab=show;
document.querySelectorAll(".ab-tabs button").forEach(b=>b.onclick=()=>show(b.dataset.tab));
const open=t=>{show(t||"real");$("about").hidden=false;$("ab-close").focus()};window.openAbout=open;
$("btn-about").onclick=()=>{$("more-menu").hidden=true;$("btn-more").setAttribute("aria-expanded","false");open("real")};
$("ab-close").onclick=()=>$("about").hidden=true;$("about").onclick=e=>{if(e.target.id==="about")$("about").hidden=true};
addEventListener("keydown",e=>{if(e.key==="Escape"&&!$("about").hidden)$("about").hidden=true});
// intro and sources point here; Worldview line reworded to say it's kept separate
const sm=document.querySelector(".intro small");if(sm)sm.insertAdjacentHTML("beforeend",` · <a href="#" id="go-about">What's real here?</a>`);
const ga=$("go-about");if(ga)ga.onclick=e=>{e.preventDefault();open("real")};
document.querySelectorAll("#about-src .src li").forEach(li=>{if(/worldview/i.test(li.textContent))li.innerHTML=`<a href="https://worldview.earthdata.nasa.gov/" target="_blank" rel="noopener">NASA Worldview</a>: Earth imagery only, kept separate from the Mars map (see About the data → Earth)`});
})();

// live checks: the app's own calculations next to known real values (Dec 2026)
(function(){const fill=()=>{const t=document.getElementById("ab-checks");if(!t||!window.earthLink||!window.marsTime)return;
 const L1=earthLink(Date.parse("2026-01-09T12:00Z")),L2=earthLink(Date.parse("2025-01-12T12:00Z")),L3=earthLink(Date.parse("2027-02-19T12:00Z"));
 const m=marsTime(Date.parse("2026-12-24T00:00Z")),decExp=Math.asin(Math.sin(25.19*Math.PI/180)*Math.sin(m.Ls*Math.PI/180))*180/Math.PI;
 const rows=[["Mars solar conjunction, 9 Jan 2026",`Sun–Earth–Mars angle ${L1.elong.toFixed(1)}°, radio delay ${L1.min.toFixed(1)} min`,"Conjunction that day: Mars behind the Sun, so the angle is near 0° and the delay near its longest"],
  ["Mars closest to Earth, 12 Jan 2025",`${(L2.au*149.5978707).toFixed(0)} million km, delay ${L2.min.toFixed(1)} min`,"About 96 million km"],
  ["Mars opposition, 19 Feb 2027",`Sun–Earth–Mars angle ${L3.elong.toFixed(0)}°`,"Opposition: angle near 180°"],
  ["Sun's declination at Ls "+m.Ls.toFixed(0)+"°",`${m.dec.toFixed(1)}°`,`${decExp.toFixed(1)}° from the axial tilt (25.19°) alone; Mars24 adds a small correction`],
  ["Oxygen model vs the real EMU tank",(()=>{const M=window._mgModel;if(!M)return "–";const g=293.07*7*3600/(M.RES.kJperL*1000)*M.RES.gPerL;return `${Math.round(g)} g for 7 h at 1,000 BTU/h (293 W)`})(),"The EMU's tanks hold 552 g usable (1.217 lb), sized for exactly that design case (NASA EMU Hardware Data Book)"],
  ["CO₂ model vs the real EMU scrubber",(()=>{const M=window._mgModel;if(!M)return "–";const g=293.07*7*3600/(M.RES.kJperL*1000)*M.RES.gPerL*0.87*44/32;return `${Math.round(g)} g of CO₂ for the same 7 h`})(),"The LiOH canister is sized for 671 g (1.48 lb) at 1,000 BTU/h for 7 h"],
  ["Which way Phobos rises",(()=>{const a=moonLon(0),b=moonLon(3600e3);return (((b[0]-a[0])+540)%360-180)>0?"Moves east across the ground, so it rises in the west":"Moves west"})(),"Rises in the west and sets in the east, about twice a sol"]];
 t.innerHTML="<tr><th>Event</th><td><b>App computes</b><small>Real value</small></td></tr>"+rows.map(r=>`<tr><th>${r[0]}</th><td>${r[1]}<small>${r[2]}</small></td></tr>`).join("")};
 const ob=new MutationObserver(()=>{const ab=document.getElementById("about");if(ab&&!ab.hidden)fill()});
 const go=()=>{const ab=document.getElementById("about");if(ab){ob.observe(ab,{attributes:true,attributeFilter:["hidden"]});fill()}else setTimeout(go,500)};go()})();
