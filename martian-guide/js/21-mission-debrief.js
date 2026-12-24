/* ===== Mission debrief (from the planner's own numbers) + Scientific validation section ===== */
(function(){const $=id=>document.getElementById(id),A=()=>window._atlasAPI;if(!A())return;
const esc=s=>String(s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const hm=h=>{const m=Math.round(h*60);return Math.floor(m/60)+" h "+String(m%60).padStart(2,"0")};
const pct=x=>Math.round(x*100)+"%";
const btn=$("w-debrief");
setInterval(()=>{const W=A().W;btn.hidden=!(W&&W.pts&&W.pts.length>=2)},800);
const box=document.createElement("div");box.id="debrief";box.className="lightbox";box.hidden=true;box.setAttribute("role","dialog");box.setAttribute("aria-modal","true");box.setAttribute("aria-label","Mission debrief");
document.body.appendChild(box);
function close(){box.hidden=true;btn.focus()}
box.addEventListener("click",e=>{if(e.target===box)close()});addEventListener("keydown",e=>{if(e.key==="Escape"&&!box.hidden){e.stopPropagation();close()}},true);
function build(){const api=A(),W=api.W,r=api.analyze();if(!r)return null;
 const rm=W.rmode||"safe",name=k=>{try{return api.wpName(W.pts[k],k)}catch(e){return "Point "+(k+1)}};
 const modes=[["safe",true],["fast",true],["eco",true],["straight",false]].map(([k,s])=>{const x=api.analyze(s,k);return{k,x}});
 const RK=(W.mode==="rover"?["o2","h2o","bat","rov"]:["o2","h2o","bat"]).concat(r.caps&&r.caps.co2?["co2"]:[]),LAB={o2:"Suit oxygen",h2o:"Cooling water",bat:"Suit battery",rov:"Rover battery",co2:"CO₂ scrubber (LiOH)",cool:"suit cooling (the EMU's sublimator cannot work in Mars air)"},
  U={co2:v=>Math.round(v)+" g",o2:v=>Math.round(v)+" g",h2o:v=>(v/1000).toFixed(2)+" kg",bat:v=>Math.round(v)+" Wh",rov:v=>(v/1000).toFixed(1)+" kWh"};
 const G=api.range&&api.range();const ok=!r.short.length&&r.pnr==null&&r.need<=r.lim;
 const why=ok?`GO (simulated): the plan fits in the suit time with ${hm(r.lim-r.need)} spare before the ${hm(W.res)} reserve.`:
   `NO-GO (simulated): ${r.pnr!=null?`turn back at ${r.S[r.pnr].km.toFixed(1)} km (limited by ${r.pnrBy==="time"?"suit time":LAB[r.pnrBy]||r.pnrBy})`:"resources run into the reserve"}${r.short.length?"; short on "+r.short.map(q=>LAB[q]).join(", "):""}.`;
 const hz=[];if(r.steepKm>0)hz.push(`${r.steepKm.toFixed(1)} km steeper than your ${W.slope}° limit`);if(r.softKm>0)hz.push(`${r.softKm.toFixed(1)} km of soft, dusty ground (MGS TES)`);
 if(r.dustKm>0)hz.push(`${r.dustKm.toFixed(1)} km on high-dust surface (TES dust cover index)`);if(r.darkKm>0)hz.push(`${r.darkKm.toFixed(1)} km walked after sunset`);if(r.polar)hz.push("Route reaches beyond 88° latitude, where the terrain grid is coarse");
 const tr=Object.keys(r.terr).map(Number).sort((a,b)=>a-b).map(k=>k<1000?k+" m grid":(k/1000).toFixed(1)+" km grid").join(", ");
 return `<div class="lb-in"><button class="x" id="db-close" aria-label="Close debrief">×</button>
 <h2>Mission debrief</h2><p class="note" style="margin:0">${esc(name(0))} → ${esc(name(W.pts.length-1))}${W.ret?" and back":""} · ${W.mode==="rover"?"with a rover":"on foot"} · suit: ${esc((window.MG_SUITS&&MG_SUITS[W.suitModel||"plan"]||{name:"model"}).name)} · path: ${esc(api.routeName(rm)||rm)} · Mars Year ${r.mt.my}, Ls ${r.mt.Ls.toFixed(0)}° · start ${String(Math.floor(W.start)).padStart(2,"0")}:${String(Math.round((W.start%1)*60)).padStart(2,"0")} local solar time</p>
 <div class="go ${ok?"":"no"}">${esc(why)}</div>
 <h3>Route <span class="lbl d">Derived</span></h3><table>
 <tr><td>Distance</td><td class="n">${r.km.toFixed(1)} km</td><td>Total climb / descent</td><td class="n">${Math.round(r.climb)} m / ${Math.round(r.desc)} m</td></tr>
 <tr><td>Time needed</td><td class="n">${hm(r.need)}</td><td>Steepest slope</td><td class="n">${r.maxSl.toFixed(0)}°</td></tr>
 <tr><td>Suit time minus reserve</td><td class="n">${hm(r.lim)}</td><td>Daylight here</td><td class="n">${hm(r.dl)}</td></tr>
 <tr><td colspan="4" style="color:#8b949e;font-size:11.5px">Terrain read from: ${esc(tr)}. Elevation is measured (MOLA / CTX / HRSC); slope, distance and time are derived from it.</td></tr></table>
 <h3>Resources <span class="lbl s">Simulated estimate</span></h3><table><tr><th>Supply</th><th>Used</th><th>Likely range</th><th>Capacity</th><th>Left</th></tr>
 ${RK.map(q=>`<tr><td>${LAB[q]}</td><td class="n">${U[q](r.used[q])}</td><td class="n">${G&&q!=="bat"?U[q](G.lo.used[q])+" – "+U[q](G.hi.used[q]):"fixed"}</td><td class="n">${U[q](r.caps[q])}</td><td class="n" style="color:${r.short.includes(q)?"#f85149":"inherit"}">${pct(Math.max(0,r.left[q]))}</td></tr>`).join("")}</table>
 <h3>Compare paths <span class="lbl d">Derived</span> <span class="lbl s">Simulated</span></h3><table><tr><th>Path</th><th>Distance</th><th>Time</th><th>Steepest</th><th>Oxygen</th></tr>
 ${modes.map(({k,x})=>x?`<tr${k===rm?' style="color:#e05a2b"':""}><td>${esc(api.routeName(k)||k)}</td><td class="n">${x.km.toFixed(1)} km</td><td class="n">${hm(x.need)}</td><td class="n">${x.maxSl.toFixed(0)}°</td><td class="n">${Math.round(x.used.o2)} g</td></tr>`:"").join("")}</table>
 <p class="note">Likely range: the energy model run 20% lower and 30% higher. This spread is an assumption we chose to show uncertainty, not a measured error. Suit battery depends only on time, so it has no range.</p>
 <p class="note">On gentle ground the paths can differ by only a few percent; that is a real result of the terrain, not an error.</p>
 <h3>Hazards along the route <span class="lbl m">Measured</span> data, <span class="lbl d">Derived</span> totals</h3>
 ${hz.length?"<ul>"+hz.map(x=>"<li>"+esc(x)+"</li>").join("")+"</ul>":'<p class="note">No flagged hazards from the map layers on this route.</p>'}
 <h3>If something goes wrong</h3><p class="note">Use “Simulate emergency” (SIM switch / Emergency button) for step-by-step guidance on a suit leak, dust storm, solar flare, rover failure, darkness, injury or getting lost.</p>
 <div class="disc"><b>Educational research prototype.</b> Martian Guide is not an operational astronaut safety system. Resource figures come from a published walking-energy model (Pandolf) at Mars gravity plus NASA's measured suit cost, checked against NASA suited walking tests (within about 16%) but not against a real Mars suit or with users. See About the data → Methods &amp; model check.</div>
 <div class="acts"><button class="btn-primary" id="db-print" type="button">Print / save as PDF</button><button id="db-copy" type="button">Copy as text</button><button id="db-x2" type="button">Close</button></div></div>`}
btn.onclick=()=>{const html=build();if(!html)return;box.innerHTML=html;box.hidden=false;
 $("db-close").onclick=close;$("db-x2").onclick=close;$("db-print").onclick=()=>print();
 $("db-copy").onclick=async()=>{const t=box.querySelector(".lb-in").innerText.replace(/Print \/ save as PDF[\s\S]*$/,"").replace(/^×\s*/,"");try{await navigator.clipboard.writeText(t);$("db-copy").textContent="Copied"}catch(e){$("db-copy").textContent="Copy failed"}};
 setTimeout(()=>$("db-close").focus(),30)};
window._debrief=()=>btn.click();
/* Scientific validation section inside About the data */
// <methods>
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
  ["Cooling water","80% of body heat removed by evaporating water at 2.48 MJ/kg (a Mars suit needs an evaporator; the EMU's vacuum sublimator, 2.83 MJ/kg, cannot work in Mars air)","Assumption",""],
  ["Safety reserve","1 h (change it in the planner)","Planning choice",""],
  ["Suit electronics","150 W (change it in the planner)","Assumption",""],
  ["Rover battery","8.7 kWh, Apollo Lunar Roving Vehicle","Cited","" ],
  ["Rover mass, efficiency, electronics","900 kg, 70%, 200 W","Assumption",""],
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
<li><b>Oxygen</b>: <code>O₂ (g) = M·t / 20.1 kJ per L × 1.429 g/L</code>. <b>Cooling water</b>: <code>0.8·M·t / 2.48 MJ/kg</code> (evaporation; 2.83 MJ/kg for the EMU's sublimator).</li>
<li><b>Rover</b>: <code>P = m·g·(Crr + sin θ)·v / 0.7 + 200 W</code>; the astronaut rests at 250 W while riding.</li>
<li><b>Point of no return</b>: first point where time or any supply so far, plus what is needed to get back, would cut into the reserve. <b>Safety bubble</b>: the same model run outwards from base and back on the terrain grid.</li></ul>
<h3>Limits</h3><ul>
<li>The suit-cost figure comes from tests in older prototype suits in simulated lunar gravity; Mars suits and Mars gravity may differ.</li>
<li>Pandolf-type equations tend to under-predict on level ground (Ludlow &amp; Weyand 2016), and were fitted on Earth.</li>
<li>Terrain is 20 m (Jezero), 200 m (other close-ups) or about 7 km per cell elsewhere: boulders and small scarps are invisible.</li>
<li>Weather and radiation come from Curiosity at Gale crater only. No real suit, field trial or user test has been done.</li></ul>
<h3 id="mg-sources">Sources</h3><ol class="mc-src">${MG_SRC.map(r=>`<li id="src-${r[0]}">${r[1]}${r[2]?` <a href="${r[2]}" target="_blank" rel="noopener">link</a>`:""}</li>`).join("")}</ol>
<div class="warnbox"><b>Martian Guide is an educational research prototype, not an operational astronaut safety system.</b></div></div>`}

// </methods>
const ab=$("btn-about");const fillM=()=>{const m=$("ab-methods");if(m)m.innerHTML=mgMethods()};if(ab)ab.addEventListener("click",()=>setTimeout(fillM,60));
window._methods=()=>{const b=$("btn-about");if(b)b.click();setTimeout(()=>{fillM();window._aboutTab&&window._aboutTab("sci")},90)};
})();
