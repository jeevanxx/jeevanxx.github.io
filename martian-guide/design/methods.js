/* Methods & model check (About the data → Methods & model check). Numbers in the check table are computed live by the planner's own formula (window._mgModel). */
const MG_SRC=[
 ["walkback","Vos, Gernhardt & Lee (2007). The Walkback Test: suit and life support requirements for a 10 km traverse in a planetary suit. NASA JSC, ICES paper 07ICES-9.","https://ntrs.nasa.gov/citations/20070016007"],
 ["marsmass","Ogilvie, Swartout, Hoffmann, McFarland & Hickox (2026). Mars Spacesuit Mass Requirements. ICES-2026-127, NASA JSC.","https://ntrs.nasa.gov/api/citations/20260003038/downloads/Final_ICES2026_Mars_Mass_1.pdf"],
 ["marsmassP","Same study, conference presentation: EMU sized for 1000 BTU/h average; 1200 BTU/h expected for future planetary EVAs.","https://ntrs.nasa.gov/api/citations/20260005410/downloads/Mars_Mass_ICES2026_Presentation_Final.pdf"],
 ["apollo","Waligora et al. (1975). Apollo Experience Report: Assessment of Metabolic Expenditures. NASA TN D-7883.","https://www.nasa.gov/wp-content/uploads/static/history/alsj/tnD7883Metabolic.pdf"],
 ["ist1","Gernhardt, Norcross & Vos (2008). Integrated Suit Test 1: effects of suit weight, pressure and kinematics during lunar ambulation. SAE 2008-01-1951.","https://ntrs.nasa.gov/citations/20080013604"],
 ["hs3","NASA (2023). Human performance during simulated lunar EVAs (HS3), ICES 2023: suited rest about 836 BTU/h.","https://ntrs.nasa.gov/api/citations/20230002324/downloads/ICES_HS3_2023_v5_noTrackChange.pdf"],
 ["emu","NASA EMU fact sheet: Secondary Oxygen Pack gives a 30-minute emergency supply.","https://www.nasa.gov/wp-content/uploads/2009/07/188963main_extravehicular_mobility_unit.pdf"],
 ["nrc","National Research Council (1997). Advanced Technology for Human Support in Space: EMU at 29.6 kPa (4.3 psi).","https://www.nap.edu/read/5826/chapter/6"],
 ["cser","NASA (2023). Spacesuit systems history, CSER 2023: Apollo 15–17 suits certified for 7 h (longest use 7.62 h), 30 min backup.","https://ntrs.nasa.gov/api/citations/20230001969/downloads/CSER_2023_paper_6287%20Final.pdf"],
 ["pandolf","Pandolf, Givoni & Goldman (1977). Predicting energy expenditure with loads while standing or walking very slowly. J. Appl. Physiol. 43:577–581.","https://doi.org/10.1152/jappl.1977.43.4.577"],
 ["tobler","Tobler (1993). Three presentations on geographical analysis and modeling (hiking function). NCGIA Technical Report 93-1.",""],
 ["artnav","NASA (2023). Early Artemis Surface Navigation: Challenges, Approaches, and Opportunities (ION). Traverses planned with line of sight to the lander as a safety criterion.","https://ntrs.nasa.gov/api/citations/20230012314/downloads/EarlyArtemisSurfaceNavigation_v1-ION23-XXX-v3.docx"],
 ["solarwarn","NASA (2007). SOHO method gives up to about one hour of warning before a solar radiation storm.","https://www.nasa.gov/news-release/spacecraft-aids-in-forecast-of-solar-radiation-storms"],
 ["dust","NASA. The Fact and Fiction of Martian Dust Storms (winds top out near 60 mph in air about 1% as dense as Earth's).","https://www.nasa.gov/solar-system/the-fact-and-fiction-of-martian-dust-storms/"],
 ["itu","ITU-R Recommendation P.526: Propagation by diffraction (includes the single knife-edge approximation used for radio dead zones).","https://www.itu.int/rec/R-REC-P.526/en"],
 ["ludlow","Ludlow & Weyand (2016). Energy expenditure during level human walking. J. Appl. Physiol. 120:481 (Pandolf tends to under-predict on level ground).","https://doi.org/10.1152/japplphysiol.00864.2015"]];
function mgMethods(){const M=window._mgModel;if(!M)return'<p class="note">Model not loaded yet. Open the Marswalk planner once, then come back.</p>';
 const kJ=M.RES.kJperL,ml2W=(ml,kg)=>ml*kg*kJ/60,BTU=b=>b*0.29307;
 // NASA reference points (measured, or NASA's own planning estimate). Body 75 kg unless the source gives one.
 const C=[
  {n:"NASA Walkback test (Moon gravity, 10 km at 6.3 km/h, 6 astronauts)",g:1.62,W:75,L:54.5,v:6.3/3.6,meas:BTU(2374),kind:"Measured",src:"walkback"},
  {n:"NASA suited walking (Moon gravity, 3.6 km/h, 19 ml O₂/kg/min)",g:1.62,W:75,L:54.5,v:1.0,meas:ml2W(19,75),kind:"Measured",src:"marsmass"},
  {n:"NASA planning estimate (Mars gravity, average crewmember, 104 kg suit)",g:3.71,W:73.5,L:104,v:1.0,meas:BTU(1700),kind:"NASA estimate",src:"marsmass"}];
 C.forEach(c=>{c.old=M.met(c.W,c.L,c.v,c.g/9.81,1,false);c.now=M.met(c.W,c.L,c.v,c.g/9.81,1,true)});
 const pct=(a,b)=>(a>=b?"+":"−")+Math.abs(Math.round(100*(a/b-1)))+"%";
 const mx=Math.max(...C.map(c=>Math.max(c.meas,c.old,c.now)))*1.1,bw=v=>(100*v/mx).toFixed(1)+"%";
 const bars=C.map(c=>`<div class="mc-row"><div class="mc-n">${c.n}<small>${c.kind} · <a href="#src-${c.src}">source</a></small></div>
  <div class="mc-b"><i class="m" style="width:${bw(c.meas)}"></i><span>${Math.round(c.meas)} W ${c.kind==="Measured"?"measured":"NASA estimate"}</span></div>
  <div class="mc-b"><i class="o" style="width:${bw(c.old)}"></i><span>${Math.round(c.old)} W old model (${pct(c.old,c.meas)})</span></div>
  <div class="mc-b"><i class="n" style="width:${bw(c.now)}"></i><span>${Math.round(c.now)} W this model (${pct(c.now,c.meas)})</span></div></div>`).join("");
 const flat=M.tobler(0)*M.pace();
 const REG=[
  ["Suit pressure","29.6 kPa (4.3 psi)","Cited","nrc"],
  ["Backup oxygen if the main supply fails","30 minutes","Cited","emu"],
  ["Suit supplies sized for","1200 BTU/h ≈ 352 W average over the suit time (app uses 350 W)","Cited","marsmassP"],
  ["Suit + pack mass (default)","104 kg, NASA's recommended starting maximum for a Mars suit","Cited","marsmass"],
  ["Extra cost of moving in a pressurised suit","14 ml O₂ per minute per kg of body mass (measured range 10–18)","Cited","marsmass"],
  ["Rest and science stops","250 W (suited rest measured about 836 BTU/h ≈ 245 W)","Cited","hs3"],
  ["Suit time","8 h planning value (Apollo 15–17 suits: 7 h certified, longest use 7.62 h)","Planning value","cser"],
  ["Walking speed","Tobler's hiking function × "+M.pace().toFixed(2)+" pace ≈ "+flat.toFixed(1)+" km/h on the flat; NASA observed 1.1–2.2 km/h on Apollo 15 and 2.7–3.6 km/h in the Walkback test","Model, checked","tobler"],
  ["Walking effort","Pandolf equation (weight terms × Mars/Earth gravity) + NASA suit cost; checked against NASA tests below","Model, checked","pandolf"],
  ["Oxygen per unit of energy","20.1 kJ per litre O₂, 1.429 g per litre (standard physiology and gas density)","Standard value",""],
  ["Cooling water","80% of body heat removed by sublimating water at 2.83 MJ/kg","Assumption",""],
  ["Safety reserve","1 h (change it in the planner)","Planning choice",""],
  ["Suit electronics","150 W (change it in the planner)","Assumption",""],
  ["Rover battery","8.7 kWh, Apollo Lunar Roving Vehicle","Cited","" ],
  ["Rover mass, efficiency, electronics","900 kg, 70%, 200 W","Assumption",""],
  ["Radio dead zones","Path from the habitat antenna to the suit over the elevation data and the curve of Mars; loss over the highest hill by the ITU-R P.526 knife-edge method at 401 MHz; dead when that costs over 20 dB","Model","itu"],
  ["Why radio contact matters","NASA plans Artemis walks keeping line of sight to the lander as a safety rule","Cited","artnav"],
  ["Antenna heights","Habitat mast 10 m (you can change it), suit 2 m, relay 2 m; 20 dB spare signal margin","Assumption",""],
  ["Solar storm warning","Up to about 1 hour, sometimes much less","Cited","solarwarn"],
  ["Dust storm walking speed","60% of normal for low visibility (winds can't knock you over)","Assumption","dust"],
  ["Rover start-up time in a leak","10 min","Assumption",""],
  ["Uncertainty range shown","−20% / +30% around each estimate; the model's errors on NASA's measured tests were "+pct(C[0].now,C[0].meas)+" and "+pct(C[1].now,C[1].meas),"Assumption, informed by the check",""]];
 const tag=k=>`<span class="lbl ${/Cited|Standard/.test(k)?"d":/checked/.test(k)?"m":"s"}">${k}</span>`;
 return `<div id="ab-sci" class="mg-methods">
<div class="mc-hd"><b>Checked against NASA spacesuit tests</b><p>The walking-energy model was compared with NASA's measurements of astronauts walking in pressurised suits. The first version (a hiker's formula scaled to Mars gravity) came out about two-thirds too low. Adding NASA's measured extra cost of moving in a suit brought it within ${Math.max(...C.slice(0,2).map(c=>Math.abs(Math.round(100*(c.now/c.meas-1)))))}% of both measured tests (${pct(C[0].now,C[0].meas)} and ${pct(C[1].now,C[1].meas)}). There is no suited walking measurement in Mars gravity yet, so the Mars row is compared with NASA's own planning estimate, which uses lunar per-kg data.</p></div>
<div class="mc-leg"><span><i class="m"></i>NASA</span><span><i class="o"></i>Old model</span><span><i class="n"></i>This model</span></div>${bars}
<p class="note">Why the Mars row is higher than NASA's estimate: NASA's figure reuses the oxygen cost per kg measured in Moon gravity. This model adds the extra weight of body and suit in Mars gravity (2.3× the Moon's), so it predicts more effort. Which is closer will only be known once suited walking is measured in Mars gravity.</p>
<h3>What this means for planning</h3><p class="note">Walking in a suit on Mars costs about ${Math.round(M.met(75,104,flat/3.6,3.71/9.81,1,true))} W at the app's pace on the flat, roughly double the 352 W average that suit supplies are sized for. Long walks use supplies much faster than an average EVA, which is why the 10 km Jezero walk turns back early on foot while the Gale rover route works.</p>
<h3>Every number, and where it comes from</h3><table class="abt mc-reg">${REG.map(r=>`<tr><th>${r[0]}</th><td>${r[1]} ${tag(r[2])}${r[3]?` <a href="#src-${r[3]}">source</a>`:""}</td></tr>`).join("")}</table>
<h3>Formulas</h3><ul>
<li><b>Walking speed</b>: <code>v = 6 · e^(−3.5·|s + 0.05|) km/h × pace</code>, s = slope.</li>
<li><b>Walking effort</b>: <code>M = 1.5·W + (3.71/9.81)·[2(W+L)(L/W)² + η(W+L)(1.5v² + 0.35·v·G)] + 14·W·20.1/60</code> watts; W body mass, L suit + pack mass (kg), v m/s, G uphill grade %, η terrain factor 1.1–2.1 from how firm the ground looks (TES thermal inertia). The last term is NASA's measured suit cost.</li>
<li><b>Oxygen</b>: <code>O₂ (g) = M·t / 20.1 kJ per L × 1.429 g/L</code>. <b>Cooling water</b>: <code>0.8·M·t / 2.83 MJ/kg</code>.</li>
<li><b>Rover</b>: <code>P = m·g·(Crr + sin θ)·v / 0.7 + 200 W</code>; the astronaut rests at 250 W while riding.</li>
<li><b>Point of no return</b>: first point where time or any supply so far, plus what is needed to get back, would cut into the reserve. <b>Safety bubble</b>: the same model run outwards from base and back on the terrain grid.</li></ul>
<h3>Limits</h3><ul>
<li>The suit-cost figure comes from tests in older prototype suits in simulated lunar gravity; Mars suits and Mars gravity may differ.</li>
<li>Pandolf-type equations tend to under-predict on level ground (Ludlow &amp; Weyand 2016), and were fitted on Earth.</li>
<li>Terrain is 20 m (Jezero), 200 m (other close-ups) or about 7 km per cell elsewhere: boulders and small scarps are invisible.</li>
<li>Weather and radiation come from Curiosity at Gale crater only. No real suit, field trial or user test has been done.</li></ul>
<h3 id="mg-sources">Sources</h3><ol class="mc-src">${MG_SRC.map(r=>`<li id="src-${r[0]}">${r[1]}${r[2]?` <a href="${r[2]}" target="_blank" rel="noopener">link</a>`:""}</li>`).join("")}</ol>
<div class="warnbox"><b>Martian Guide is an educational research prototype, not an operational astronaut safety system.</b></div></div>`}
