// ===== Mission Assistant: rule-based. It only reads Martian Guide data and functions; it never makes up measurements. =====
(function(){
const A=window._atlasAPI;if(!A)return;
const $=id=>document.getElementById(id);
const esc=s=>String(s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const fH=h=>{const H=Math.floor(h+1e-9),m=Math.round((h-H)*60);return m===60?`${H+1} h`:H?`${H} h ${String(m).padStart(2,"0")}`:`${m} min`};
const hhmm=h=>{h=((h%24)+24)%24;let H=Math.floor(h),m=Math.round((h-H)*60);if(m===60){H=(H+1)%24;m=0}return String(H).padStart(2,"0")+":"+String(m).padStart(2,"0")};
const pct=v=>Math.round(v*100)+"%";

// ---------- UI
const tools=document.querySelector(".tools");
$("btn-cond").insertAdjacentHTML("afterend",`<button id="btn-ask" aria-expanded="false" aria-controls="ask">Ask</button>`);
$("tour").insertAdjacentHTML("beforebegin",`<aside id="ask" class="panel right wide" hidden aria-label="Mission Assistant">
  <div class="phead"><div><h2>Mission Assistant</h2><p class="sub" id="a-ctx"></p></div><button class="x" id="a-close" aria-label="Close assistant">×</button></div>
  <div id="a-log" class="alog" aria-live="polite"></div>
  <div id="a-chips" class="achips"></div>
  <form id="a-form" class="aform" autocomplete="off"><input id="a-in" type="text" aria-label="Ask the Mission Assistant" placeholder="Ask about geology, ice, radiation, terrain or your route"><button class="btn-primary" type="submit">Ask</button></form>
  <div class="aimode"><label><input type="checkbox" id="a-ai"> AI mode <span class="lbl s">BETA</span></label><button type="button" id="a-key">Set Gemini key</button></div>
  <p class="note" id="a-note">Rule-based assistant. It answers only from Martian Guide data and says so when that data doesn't exist. Resource figures are simulated educational estimates.</p>
</aside>`);
A.panels.push("ask");
$("btn-ask").onclick=()=>{const on=$("ask").hidden;openPanel("ask",on);if(on){if(typeof stopAuto==="function")stopAuto();renderCtx();renderChips();if(!$("a-log").children.length)greet();setTimeout(()=>$("a-in").focus(),50)}};
$("a-close").onclick=()=>openPanel("ask",false);

// ---------- what the assistant is looking at
// Place names in a question. Many Mars names are ordinary English words (Land, Flat, Hope, Main, Cross...),
// so a name only counts when the question gives a cue: a multi-word name, a feature word after it ("Gale crater"),
// "at/in/near/about/of X", or a capital letter. Common words need a capital AND a cue. Anything weaker is only offered
// as a "Did you mean...?" button, and the answer stays on the current place.
const STOPW=new Set(["abu", "ada", "adams", "airy", "albany", "amsterdam", "angelica", "annapolis", "apt", "aspen", "bam", "bar", "barlow", "barnard", "basin", "beer", "bend", "bernard", "bison", "bland", "bled", "bluff", "bond", "bor", "bordeaux", "bree", "bristol", "brush", "burroughs", "burton", "butte", "byrd", "cairns", "campbell", "can", "canberra", "cave", "charleston", "chia", "circle", "clark", "cobalt", "colon", "columbus", "concord", "cost", "cray", "cross", "cruz", "cue", "curiosity", "cypress", "daly", "dana", "dank", "darwin", "davies", "dawes", "delta", "dixie", "douglass", "drake", "eagle", "eddie", "ely", "endeavour", "faith", "fancy", "flat", "flora", "freedom", "gah", "gale", "gan", "gilbert", "gill", "glide", "globe", "gold", "golden", "green", "greg", "groves", "hack", "hadley", "hale", "ham", "harris", "henry", "hit", "holden", "holmes", "honda", "hope", "horowitz", "houston", "hutton", "huxley", "ins", "insight", "isil", "jeans", "jen", "johannesburg", "jones", "kai", "kaiser", "kepler", "kin", "kinda", "kingston", "kong", "lal", "lambert", "lamont", "land", "lau", "leighton", "lexington", "lopez", "los", "lowell", "luck", "madrid", "main", "mari", "mariner", "martin", "mclaughlin", "mega", "merchant", "mila", "milford", "mohawk", "mojave", "moss", "muller", "murray", "nan", "never", "newport", "newton", "nicholson", "nitro", "opportunity", "ore", "owen", "pai", "pal", "pals", "pathfinder", "pau", "perseverance", "peta", "philadelphia", "phillips", "phoenix", "pickering", "plum", "pompeii", "porter", "portsmouth", "princeton", "proctor", "quick", "rana", "reynolds", "richardson", "roman", "ross", "ruby", "russell", "rutherford", "savannah", "say", "schmidt", "sera", "smith", "somerset", "south", "spirit", "spur", "stokes", "tak", "tame", "tara", "thom", "tile", "toro", "torso", "townsend", "trinidad", "troy", "very", "victoria", "viking", "vogel", "wallace", "wells", "williams", "wilmington", "wink", "winslow", "worcester", "wright"]);
const CUE=/\b(at|in|near|about|of|around|to|from|on|inside|over|visit|reach)\s+(the\s+)?$/i,FWORD=/^\s+(crater|mons|montes|vallis|valles|planitia|planum|chasma|chasmata|patera|fossae|terra|colles|mensae|tholus|rupes|labyrinthus|lander|rover|landing site|site)\b/i;
function namedPlace(q){const orig=" "+q+" ",s=orig.toLowerCase();
 if(/north(ern)? pol(e|ar)/.test(s))return{n:"north pole",lat:86,lon:0,name:"North polar region",src:"named in your question",sure:true};
 if(/south(ern)? pol(e|ar)/.test(s))return{n:"south pole",lat:-86,lon:0,name:"South polar region",src:"named in your question",sure:true};
 let sure=null,maybe=null;
 const consider=(n,lat,lon,name)=>{const esc2=n.replace(/[.*+?^${}()|[\]\\]/g,"\\$&"),re=new RegExp("[^a-z0-9]"+esc2+"(?=[^a-z0-9])","g");let m;
  while((m=re.exec(s))){const at=m.index+1,before=orig.slice(0,at),after=orig.slice(at+n.length),word=orig.slice(at,at+n.length),cap=/^[A-Z]/.test(word),start=/^\s*$|[.!?]\s*$/.test(before),cue=CUE.test(before),multi=n.includes(" ");
   const common=STOPW.has(n);let ok=multi||FWORD.test(after);
   if(!ok)ok=common?(cap&&cue):(cue||(cap&&!start)||(cap&&!common));
   const c={n,lat,lon,name,src:"named in your question",sure:ok};
   if(ok){if(!sure||n.length>sure.n.length)sure=c}else if((!common||cap)&&(!maybe||n.length>maybe.n.length))maybe=c}};
 for(const x of SITES)consider(x[0].toLowerCase(),x[1],x[2],x[0]+" landing site");
 for(const h of HOT){const n2=h.name.toLowerCase().replace(/ crater( and .*)?$/,"");consider(n2,h.view[0],h.view[1],h.name)}
 for(const ft of FEAT){const n=ft.name.toLowerCase();if(n.length<4||!s.includes(n))continue;consider(n,ft.lat,ft.lon,ft.type==="Crater"?ft.name+" crater":ft.name)}
 return sure||(maybe?Object.assign(maybe,{sure:false}):null)}
let forcedPlace=null;
function place(q){if(forcedPlace)return forcedPlace;const np=q&&namedPlace(q);if(np&&np.sure)return np;
 if(picked&&!$("info").hidden)return{lat:picked.lat,lon:picked.lon,name:$("i-title").textContent,src:"the place you clicked"};
 const W=A.W;if(W.pts.length)return{lat:W.pts[0].lat,lon:W.pts[0].lon,name:A.wpName(W.pts[0],0),src:"your route's start point"};
 return{lat:CAM.lat,lon:CAM.lon,name:placeName(CAM.lat,CAM.lon),src:"the centre of your view (click Mars to pick a place)"}}
const route=()=>window._walkR||null;
function layerText(){const st=$("st-src").textContent.replace(/^(Imagery|Map):\s*/,"");const I=overlay!=="none"?A.ovInfo(overlay):null;return{base:st,ov:I}}
function renderCtx(){const P=place(""),R=route(),L=layerText();
 $("a-ctx").textContent=`Looking at ${P.name} · ${R?`Route ${fmtKm(R.km)}`:"No route yet"} · ${L.ov?L.ov.lab+" overlay":"No overlay"}`}

// ---------- answers (every number comes from the app's own data)
function ansPlace(P){const i=cellOf(P.lat,P.lon),h=hotAt(P.lat,P.lon);
 return{t:`<b>${esc(P.name)}</b> (${esc(P.src)}) is at ${fmtPt(P.lat,P.lon)}, elevation ${fmtElev(elev(P.lat,P.lon))} relative to Mars' average surface level.${h?` It's inside the <b>${esc(h.name)}</b> close-up, with imagery about ${h.mpp} m per pixel.`:""}`,src:["Elevation: MGS MOLA / HRSC terrain"]}}
function ansGeology(P){const g=window.geoAt&&geoAt(P.lat,P.lon);
 if(!g)return{t:"The geology map hasn't finished loading, or there's no mapped unit at this spot. Try again in a moment.",src:[]};
 const I=A.geo(g.code),nm=A.nearMinerals(P.lat,P.lon,50);
 let t=`<b>${esc(P.name)}</b> sits on the <b>${esc(g.desc)}</b> (unit ${esc(g.code)}). ${esc(A.era(g.desc))}.`;
 if(I&&I.interp)t+=`<br>USGS interpretation: “${esc(I.interp)}”`;
 t+=g.exact?`<br>This unit was confirmed with the USGS map service for this exact point.`:`<br>Read from the USGS map image (about 7 km per pixel), so near unit edges it can be off. Click the spot on the globe to confirm it with the USGS service.`;
 if(nm==null)t+=`<br>The water-formed mineral map is still loading.`;
 else if(nm.length)t+=`<br>Water-formed minerals detected from orbit within 50 km: ${nm.slice(0,4).map(([k,d])=>`${esc(A.minName(k))} (${d<1?"right here":fmtKm(d)})`).join(", ")}. These form with liquid water, so they are evidence of past water.`;
 else t+=`<br>No water-formed mineral detections within 50 km in the orbital mineral map.`;
 return{t,src:["Geology: USGS SIM 3292 (Tanaka et al. 2014)","Minerals: Ehlmann & Edwards 2014 (CRISM, OMEGA, THEMIS) via NASA Mars Trek"],acts:[go(P)]}}
function ansIce(P){const i=cellOf(P.lat,P.lon),w=f.water[i];
 if(w<0)return{t:`There's no ice data for <b>${esc(P.name)}</b>, so I won't guess.`,src:[]};const pol=f.wsrc[i]===1;
 const lvl=w>=.6?"a strong buried-ice signal":w>=.3?"a moderate ice signal":"a weak or no ice signal";
 const ne=nearestIce(P.lat,P.lon);
 let t=`<b>${esc(P.name)}</b> has ${lvl}: the water-ice factor is <b>${Math.round(w*100)} out of 100</b>. `+(pol?`This place is beyond 60° latitude, so the value comes from hydrogen measured by Mars Odyssey's neutron spectrometer (top metre of ground, about 300 km resolution), scaled to match the SWIM survey. Hydrogen this far from the equator is mostly water ice; NASA's Phoenix lander dug up ice at 68°N in 2008.`:`It measures how consistently radar, neutron, thermal and imaging data point to ice buried in the ground, not liquid water.`);
 if(ne)t+=ne.km>20?` The nearest strong ice signal is about <b>${n0(ne.km)} km</b> away (${fmtPt(ne.lat,ne.lon)}).`:` Strong ice signal is within reach here.`;
 const nm=A.nearMinerals(P.lat,P.lon,50);if(nm&&nm.length)t+=` Water-formed minerals within 50 km (${nm.slice(0,3).map(x=>esc(A.minName(x[0]))).join(", ")}) show there was liquid water here in the past.`;
 const acts=[{l:"Show ice overlay",f:()=>setOverlay("water")}];if(ne&&ne.km>20)acts.push({l:"Fly to nearest ice",f:()=>flyTo(ne.lat,ne.lon,.12,45,0)});
 return{t,src:[pol?"Ice: Mars Odyssey Neutron Spectrometer, NASA PDS (averaged neutron data, Mars Years 26–33)":"Ice: SWIM project (MRO SHARAD, Mars Odyssey and others)"],acts}}
function ansRadiation(P){const R=route();
 let t=`Martian Guide has one radiation measurement: Curiosity's RAD instrument measured about <b>0.67 mSv per day</b> from cosmic rays on the surface at Gale crater.`;
 if(R)t+=` At that rate your planned EVA (${fH(R.need)} of suit time) would mean about <b>${(R.need*.67/24).toFixed(2)} mSv</b>.`;else t+=` Plan a Marswalk and I can work out the dose for your EVA at that rate.`;
 t+=`<br>The app has no radiation map, so it can't say whether ${esc(P.name)} gets more or less than Gale. It also doesn't model suit shielding or solar storms, which could change the dose a lot.`;
 return{t,src:["Hassler et al. 2014, Science (Curiosity RAD)"]}}
function firmWord(ti){return ti==null?null:ti<.22?"very soft (likely loose dust or fine sand)":ti<.4?"soft":ti<.55?"mixed":"firm (rock, crust or cemented ground)"}
function ansTerrain(P,q){const i=cellOf(P.lat,P.lon),ti=A.ti(P.lat,P.lon),dc=A.dci(P.lat,P.lon),R=route(),h=hotAt(P.lat,P.lon);
 let t=`At <b>${esc(P.name)}</b>: elevation ${fmtElev(elev(P.lat,P.lon))}. The flat-ground factor is <b>${Math.round(f.flat[i]*100)} out of 100</b> (from laser altimetry at about 7 km scale).`;
 const fw=firmWord(ti);t+=fw?` Ground looks <b>${fw}</b> in the thermal-inertia map.`:A.gridsReady()?" No thermal-inertia data here.":" The ground-firmness map is still loading.";
 if(dc!=null)t+=dc>.6?" It's heavily dust-covered.":dc>.35?" It has some dust cover.":" It's fairly dust-free.";
 t+=` Firmness and dust are read from coloured maps, so they're relative, not exact values.`;
 if(R)t+=`<br>On your route: steepest section about ${R.maxSl.toFixed(0)}°, ${R.steepKm>.05?`${fmtKm(R.steepKm)} steeper than your ${A.W.slope}° limit`:`nothing steeper than your ${A.W.slope}° limit`}, ${R.softKm>.05?`${fmtKm(R.softKm)} over very soft ground`:"no very soft ground"}, total climb ${n0(R.climb)} m.`;
 if(!h)t+=`<br>This isn't a close-up area, so boulders, small cliffs and ripples don't show at this resolution.`;
 return{t,src:["Elevation and slope: MGS MOLA / HRSC","Firmness: MGS TES thermal inertia (Putzig et al. 2005)","Dust: TES dust cover index (Ruff & Christensen 2002)"],acts:[{l:"Show steepness overlay",f:()=>setOverlay("slope")},{l:"Show firmness overlay",f:()=>setOverlay("ti")}]}}
function ansConditions(P){const mt=A.marsTime(Date.now()),lt=A.ltst(mt,P.lon),el=A.sunElev(P.lat,mt.dec,lt),dl=A.dayLen(P.lat,mt.dec),z=elev(P.lat,P.lon),r=A.rems()[0];
 let t=`At <b>${esc(P.name)}</b> it's <b>${hhmm(lt)}</b> local solar time right now, with the sun ${el>0?`${el.toFixed(0)}° above`:`${(-el).toFixed(0)}° below`} the horizon. Daylight lasts about ${dl.toFixed(1)} h today${dl>0&&dl<24?` (sunrise about ${hhmm(12-dl/2)}, sunset about ${hhmm(12+dl/2)})`:""}. It's Mars Year ${mt.my}, solar longitude ${mt.Ls.toFixed(0)}°.`;
 t+=mt.Ls>=180?" This is dust storm season (Ls 180°–360°).":" This is outside the main dust storm season.";
 t+=` Estimated air pressure from elevation: about ${n0(636*Math.exp(-z/11000))} Pa (an estimate, not a measurement).`;
 if(r)t+=`<br>Latest weather in the app is from Curiosity's REMS station at Gale crater, not this spot: sol ${esc(r.sol)} (${esc(r.terrestrial_date)}), ${esc(r.min_temp)}°C to ${esc(r.max_temp)}°C, ${esc(r.pressure)} Pa.`;
 return{t,src:["Mars clock: Allison & McEwen (2000), the Mars24 method","Weather: NASA/CAB Curiosity REMS"],acts:[{l:"Open Conditions",f:()=>{if($("cond").hidden)$("btn-cond").click()}}]}}
function ansSurvival(P){const i=cellOf(P.lat,P.lon),s=score[i],mb=document.querySelector(".mission button[aria-pressed=true]"),mn=mb?mb.textContent:"custom weights";
 if(s<0)return{t:KEYS.some(k=>weights[k]>0)?`${esc(P.name)} has no survival score because there's no ice data for it.`:"Every survival factor is set to zero, so nothing has a score. Raise at least one factor in the survival panel.",src:["Survival model: MOLA + SWIM + Mars Odyssey neutrons + sunlight"]};
 const lim=limiting(i);
 return{t:`<b>${esc(P.name)}</b> scores <b>${Math.round(s)} out of 100</b> for a ${esc(mn.toLowerCase())} mission. Factors: ${KEYS.map(k=>`${NAMES[k].toLowerCase()} ${Math.round(f[k][i]*100)}`).join(", ")}. The factor holding it back most is <b>${NAMES[lim].toLowerCase()}</b>.<br>This is a concept model to show where to look closer, not a NASA recommendation.`,
  src:["Survival model: MOLA + SWIM + Mars Odyssey neutrons + sunlight (Martian Guide)"],acts:[{l:"Open survival analysis",f:()=>{openPanel("surv",true);if(overlay==="none")setOverlay("score")}}]}}
function ansLayer(){const L=layerText();let t=`The base map is: <b>${esc(L.base)}</b>.`;
 t+=L.ov?` The <b>${esc(L.ov.lab)}</b> overlay is on: ${esc(L.ov.note)} (Data: ${esc(L.ov.src)}.)`:" No data overlay is switched on. Open Layers to add one, like ice, firmness, dust, steepness or geology.";
 return{t,src:[],acts:[{l:"Open Layers",f:()=>{if($("layers").hidden)$("btn-layers").click()}}]}}
// route planning: re-runs the app's own planner for "what if" answers
function withW(ch,fn){const W=A.W,old={};for(const k in ch){old[k]=W[k];W[k]=ch[k]}try{return fn()}finally{Object.assign(W,old)}}
const RN={o2:"oxygen",h2o:"cooling water",bat:"suit battery",rov:"rover battery",time:"suit time",co2:"CO₂ scrubber",cool:"suit cooling (the EMU's sublimator needs vacuum and cannot work in Mars air)"};
function verdict(R){return R.need<=R.lim&&!R.short.length}
function ansRoute(q){const R=route(),W=A.W;
 if(!R)return{t:"You don't have a route yet. Open Marswalk, then click Mars to drop a start point and at least one more point (or pick the Jezero or Gale example). Then ask me again.",src:[],acts:[{l:"Open Marswalk",f:A.openWalk}]};
 const s=q.toLowerCase(),cur=W.safe?W.rmode:"straight",acts=[];let t="";
 if(/rover|drive|car/.test(s)&&!/battery/.test(s)){
  if(W.mode==="rover")t+=`You're already planning with a rover. `;
  else{const Rr=withW({mode:"rover"},()=>A.analyze());t+=`I re-ran the planner with a rover: <b>${fH(Rr.need)}</b> of suit time instead of ${fH(R.need)} on foot, and it ${verdict(Rr)?"<b>fits in one EVA</b>":"<b>still doesn't fit</b> in one EVA"}. Simulated rover battery use: ${pct(Rr.used.rov/Rr.caps.rov)} of ${W.rovKWh} kWh.`;acts.push({l:"Switch to rover",f:()=>{const b=document.querySelector('[data-mode="rover"]');if(b)b.click()}});
   return{t,src:["Martian Guide route planner (speeds and rover figures are planning guesses)"],acts}}}
 if(/fast|quick|safe|safest|path|least|efficient|saving|which way|best way|compare/.test(s)){
  const rows=["safe","fast","eco","straight"].map(k=>{const a=k==="straight"?A.analyze(false):A.analyze(true,k);return{k,a,o2:a.used.o2/a.caps.o2}});
  const by=(fn)=>rows.reduce((a,b)=>fn(b)<fn(a)?b:a);
  const want=/oxygen|resource|efficient|saving|least|energy|battery/.test(s)?by(r=>r.o2):/fast|quick/.test(s)?by(r=>r.a.need):by(r=>r.a.steepKm*100+r.a.need);
  t+=`I compared the four path choices for your route:<table class="cmpt"><tr><th>Path</th><th>Time</th><th>Too steep</th><th>Oxygen*</th></tr>${rows.map(r=>`<tr class="${r.k===want.k?"on":""}"><td>${A.routeName(r.k)}</td><td>${fH(r.a.need)}</td><td>${r.a.steepKm<.005?"none":fmtKm(r.a.steepKm)}</td><td>${pct(r.o2)}</td></tr>`).join("")}</table>For your question, <b>${A.routeName(want.k)}</b> comes out best.${(()=>{const m=Math.min(...rows.map(r=>r.a.steepKm));return want.a.steepKm>m+.05?` Note: it crosses ${fmtKm(want.a.steepKm)} steeper than your ${W.slope}° limit, more than the safest option.`:""})()} Differences of a few percent are within the model's precision. *Oxygen is a simulated estimate.`;
  if(want.k!==cur)acts.push({l:`Use ${A.routeName(want.k)}`,f:()=>{const sel=$("w-route");sel.value=want.k;sel.dispatchEvent(new Event("change"))}});
  return{t,src:["Martian Guide A* route planner over MOLA/HRSC/CTX terrain"],acts}}
 if(/oxygen|\bo2\b|water|battery|batteries|supplies|supply|resources?|energy|use\b/.test(s)){
  const U=R.used,C=R.caps,g=x=>x>=1000?(x/1000).toFixed(2)+" kg":Math.round(x)+" g",wh=x=>x>=1000?(x/1000).toFixed(2)+" kWh":Math.round(x)+" Wh";
  const rows=[["Oxygen",g(U.o2),g(C.o2),U.o2/C.o2],["Cooling water",g(U.h2o),g(C.h2o),U.h2o/C.h2o],["Suit battery",wh(U.bat),wh(C.bat),U.bat/C.bat]];if(W.mode==="rover")rows.push(["Rover battery",wh(U.rov),wh(C.rov),U.rov/C.rov]);
  t+=`Simulated estimate for your ${fmtKm(R.km)} route (not real suit data):<table class="cmpt"><tr><th>Supply</th><th>Used</th><th>Suit holds</th><th></th></tr>${rows.map(r=>`<tr><td>${r[0]}</td><td>${r[1]}</td><td>${r[2]}</td><td>${pct(r[3])}</td></tr>`).join("")}</table>Average effort is about ${Math.round(U.o2/R.need/1.429*20100/3600)} W. ${R.short.length?`Running into your reserve: <b>${R.short.map(k=>RN[k]).join(", ")}</b>.`:"Everything stays above your reserve."}`;
  acts.push({l:"Open Marswalk",f:A.openWalk});
  return{t,src:["Pandolf et al. 1977 effort equation scaled to Mars gravity; 20.1 kJ per litre of O₂; Martian Guide planner"],acts}}
 const pk=R.pnr!=null?R.S[R.pnr]:null;
 t+=`Your route: <b>${fmtKm(R.km)}</b> ${W.ret?"round trip":"one way"}, ${W.mode==="foot"?"on foot":"with a rover"}, ${A.routeName(cur)} path. It needs <b>${fH(R.need)}</b> of suit time; the suit allows ${fH(R.lim)} before your ${fH(W.res)} reserve.`;
 t+=verdict(R)?` <b>Return to base looks feasible.</b>`:` <b>Not feasible in one EVA as planned.</b>`;
 if(pk)t+=` Turn back by <b>${fmtKm(pk.km)}</b>, limited by ${RN[R.pnrBy]}.`;
 t+=`<br>Estimated supplies left at the end (simulated): ${Object.entries(R.left).map(([k,v])=>v>=0?`${RN[k]} ${pct(v)}`:`${RN[k]} runs out (needs ${pct(-v)} more than the suit holds)`).join(", ")}.`;
 if(R.short.length)t+=` Running into the reserve: ${R.short.map(k=>RN[k]).join(", ")}.`;
 const iss=[];if(R.steepKm>.05)iss.push(`${fmtKm(R.steepKm)} steeper than ${W.slope}°`);if(R.darkKm>.05)iss.push(`${fmtKm(R.darkKm)} after sunset`);if(R.softKm>.2)iss.push(`${fmtKm(R.softKm)} over very soft ground`);
 t+=iss.length?`<br>Watch out for: ${iss.join(", ")}.`:`<br>No steep, dark or very soft sections at this map's resolution.`;
 if(!verdict(R)&&W.mode==="foot"){const Rr=withW({mode:"rover"},()=>A.analyze());t+=`<br>What if: with a rover it would need ${fH(Rr.need)} and ${verdict(Rr)?"would fit":"still wouldn't fit"}.`}
 acts.push({l:"Open Marswalk",f:A.openWalk});
 return{t,src:["Martian Guide route planner (Tobler walking model, Pandolf effort model; resource figures are simulated)"],acts}}
function ansOverview(P){const a=ansPlace(P),g=window.geoAt&&geoAt(P.lat,P.lon),i=cellOf(P.lat,P.lon),w=f.water[i],fw=firmWord(A.ti(P.lat,P.lon));
 let t=a.t;if(g)t+=`<br>Geology: ${esc(g.desc)} (${esc(g.code)}).`;
 t+=w<0?" No ice data.":` Water-ice factor ${Math.round(w*100)}/100${f.wsrc[i]?" (Mars Odyssey neutron data)":""}.`;
 if(fw)t+=` Ground: ${fw}.`;if(score[i]>=0)t+=` Survival score ${Math.round(score[i])}/100 (concept model).`;
 t+=`<br>Ask me about any of these for more detail.`;
 return{t,src:["MOLA, USGS SIM 3292, SWIM, Mars Odyssey neutrons, TES"],acts:[go(P)]}}
function go(P){return{l:"Show on globe",f:()=>showAndFly(P)}}
function showAndFly(P){flyTo(P.lat,P.lon,Math.min(CAM.range,.3),35,0);showInfo(P.lat,P.lon)}
const HELP=`I answer from Martian Guide data only. Try asking about:<br>• <b>geology</b> ("what rock is this?")<br>• <b>water ice</b> ("is there ice here?")<br>• <b>radiation</b> ("how much radiation on my walk?")<br>• <b>terrain</b> ("is the ground steep or soft?")<br>• <b>time and sunlight</b> ("when is sunset here?")<br>• <b>survival score</b> ("could a base go here?")<br>• <b>your route</b> ("can I get back to base?", "would a rover help?", "which path uses least oxygen?")<br>• <b>the map</b> ("what layer am I looking at?")<br>You can name a place, like "Gale crater" or "Olympus Mons". Otherwise I use the place you clicked.`;


// ---------- question types added after testing
function notMars(q){if(/\b(earth|terrestrial)\b/i.test(q))return"Earth";const m=q.match(/\b(?:in|at|near|for)\s+((?:new |los |san |las )?[A-Za-z][\w'-]+)/i);if(!m)return null;const x=m[1].toLowerCase();
 if(/^(here|this|that|my|our|the|a|an|mars|martian|summer|winter|spring|autumn|fall|general|total|daytime|night|morning|evening|celsius|fahrenheit|degrees|average|future|space|orbit)$/.test(x))return null;
 return namedPlace(q)?null:m[1]}
function ansWeather(P){const r=A.rems()[0];
 let t=`Martian Guide has measured temperatures from only one place: Curiosity's REMS weather station at <b>Gale crater</b>.`;
 if(r)t+=` Its latest report in the app is sol ${esc(r.sol)} (${esc(r.terrestrial_date)}): <b>${esc(r.min_temp)}°C to ${esc(r.max_temp)}°C</b>, air pressure ${esc(r.pressure)} Pa.`;
 t+=/gale|curiosity|bradbury/i.test(P.name)?" That's at or near the place you're looking at.":` That is <b>not</b> ${esc(P.name)}: temperatures elsewhere differ with latitude, season, time of day and elevation, and the app doesn't model them, so I won't guess.`;
 return{t,src:["NASA/CAB Curiosity REMS"],acts:[{l:"Open Conditions",f:()=>{if($("cond").hidden)$("btn-cond").click()}}]}}
function ansBest(){const mb=document.querySelector(".mission button[aria-pressed=true]"),mn=mb?mb.textContent:"current";
 const seen=new Set(),rows=[];for(const s of topSites(12)){const nm=placeName(s.lat,s.lon);if(seen.has(nm))continue;seen.add(nm);rows.push({nm,s});if(rows.length===5)break}
 if(!rows.length)return{t:"The survival ranking has no places yet. Open the survival analysis to set up a mission.",src:[]};
 const t=`From Martian Guide's own survival ranking for a <b>${esc(mn.toLowerCase())}</b> mission:<br>${rows.map((r,k)=>`${k+1}. <b>${esc(r.nm)}</b>, ${Math.round(score[r.s.i])}/100 (${fmtPt(r.s.lat,r.s.lon)})`).join("<br>")}<br>This is a concept model to show where to look closer, not a NASA recommendation or a safe landing site.`;
 const top=rows[0].s;return{t,src:["Survival model: MOLA + SWIM + Mars Odyssey neutrons + sunlight (Martian Guide)"],acts:[{l:`Fly to ${rows[0].nm}`,f:()=>showAndFly({lat:top.lat,lon:top.lon})},{l:"Open survival analysis",f:()=>{if($("surv").hidden)$("btn-surv").click()}}]}}
function ansHeight(P,q){const z=elev(P.lat,P.lon);
 let t=`The app's elevation at <b>${esc(P.name)}</b> (${fmtPt(P.lat,P.lon)}) is <b>${fmtElev(z)}</b> relative to Mars' reference level. That's an average over a grid cell of about 7 km, so peaks read lower and pits read shallower than they really are.`;
 const src=["Elevation: MGS MOLA (Martian Guide grid)"];
 if(/olympus/i.test(P.name)||/olympus/i.test(q)){t+=`<br>For the true summit: the highest cell in NASA's full-resolution MOLA map (128 pixels per degree, about 460 m) is <b>about 21,250 m</b> above the reference level, at 17.3°N, 133.4°W on the rim of Pangboche crater near the top of the volcano. Height above the surrounding plains is a different measure, and published figures for that vary.`;src.push("MOLA MEGDR 128 pixels/degree, tile megt44n180hb (NASA PDS)")}
 return{t,src,acts:[go(P)]}}

// biggest / tallest / deepest / longest: answered only from MOLA and the IAU gazetteer sizes, and the globe flies there
function featByName(n){return FEAT.find(f=>f.name===n)}
function flyToPlace(p){if(!p)return;setTimeout(()=>{const f=featByName(p.fname||"");if(f)goFeature(f);else showAndFly(p)},50)}
function ansSuperl(q){const s=q.toLowerCase();let t,src,go=null;
 if(/\b(deep|deepest|low|lowest)\b/.test(s)){go={fname:"Badwater",lat:-32.91,lon:62.2,name:"Badwater crater"};
  t=`The <b>lowest point on Mars</b> is in <b>Badwater crater</b>, on the floor of the Hellas basin: about <b>−8,208 m</b> below the reference level, at 32.9°S, 62.2°E. That's the deepest cell in NASA's full-resolution MOLA map (about 460 m cells). It's roughly 29 km below the top of Olympus Mons.`;src=["MOLA MEGDR 128 pixels/degree, tile megt00n000hb (NASA PDS)","IAU/USGS Gazetteer"]}
 else if(/\b(canyon|valley|vallis|valles|chasma|gorge|trench)\b/.test(s)){go={fname:"Valles Marineris"};
  t=`The <b>longest canyon system</b> is <b>Valles Marineris</b>: the IAU gazetteer lists it as <b>about 3,761 km</b> long. The globe is flying there now.`;src=["IAU/USGS Gazetteer"]}
 else if(/\b(crater|basin|impact)\b/.test(s)){go={fname:"Hellas Planitia"};
  t=`The biggest feature officially named a <b>crater</b> is <b>Huygens</b>, about <b>467 km</b> across. Bigger impact basins are named as plains: <b>Hellas Planitia</b> is about <b>2,299 km</b> across in the IAU gazetteer, and its floor holds the lowest point on Mars. The globe is flying to Hellas.`;src=["IAU/USGS Gazetteer"]}
 else if(/\b(plain|plains|planitia|flat)\b/.test(s)){go={fname:"Utopia Planitia"};
  t=`The biggest named plain is <b>Utopia Planitia</b>, about <b>3,560 km</b> across in the IAU gazetteer.`;src=["IAU/USGS Gazetteer"]}
 else if(/\b(mountain|mountains|volcano|volcanoes|peak|mons|montes|point|place|feature|hill|high|tall|tallest|highest)\b/.test(s)||/\b(biggest|largest|tallest|highest)\b/.test(s)){go={fname:"Olympus Mons"};
  t=`The <b>tallest mountain on Mars</b> is <b>Olympus Mons</b>, a shield volcano about <b>610 km</b> across (IAU gazetteer). Its highest point in NASA's full-resolution MOLA map is <b>about 21,250 m</b> above the reference level, at 17.3°N, 133.4°W on the rim of Pangboche crater. Height above the surrounding plains is a different measure, and published figures for that vary. The globe is flying there now.`;src=["MOLA MEGDR 128 pixels/degree, tile megt44n180hb (NASA PDS)","IAU/USGS Gazetteer"]}
 else return{t:`I can answer "biggest" questions about mountains, the lowest point, canyons, craters and plains, using NASA's MOLA map and the IAU gazetteer. Try "What is the tallest mountain?" or "Where is the deepest point?".`,src:[]};
 flyToPlace(go);return{t,src,acts:[{l:"Fly there again",f:()=>flyToPlace(go)}]}}

// ---------- Situation Guide: what to do now, using the astronaut's own plan and the map data (a training aid)
const deg=x=>x*Math.PI/180;
function bearing(a,o,b,p){const y=Math.sin(deg(p-o))*Math.cos(deg(b)),x=Math.cos(deg(a))*Math.sin(deg(b))-Math.sin(deg(a))*Math.cos(deg(b))*Math.cos(deg(p-o));const t=(Math.atan2(y,x)*180/Math.PI+360)%360;return{t,dir:["north","north-east","east","south-east","south","south-west","west","north-west"][Math.round(t/45)%8]}}
function backHome(P){const W=A.W;if(!W.pts.length)return null;const base=W.pts[0];if(dist(P.lat,P.lon,base.lat,base.lon)<.05)return{here:true,base};
 const R=withW({pts:[{lat:P.lat,lon:P.lon,stop:false,dwell:0},{lat:base.lat,lon:base.lon,stop:false,dwell:0}],ret:false},()=>A.analyze());if(!R)return null;
 return{base,km:R.km,h:R.need,o2:R.used.o2/R.caps.o2,maxSl:R.maxSl,b:bearing(P.lat,P.lon,base.lat,base.lon)}}
function sunLeft(P){const mt=A.marsTime(Date.now()),lt=A.ltst(mt,P.lon),dl=A.dayLen(P.lat,mt.dec),set=12+dl/2;return{lt,left:dl>=24?99:dl<=0?0:Math.max(0,set-lt),set,dl,mt}}
function ansSOS(q,P){const s=q.toLowerCase(),W=A.W,hb=backHome(P),sun=sunLeft(P),L=[];let title,steps=[];
 const where=`You (using <b>${esc(P.name)}</b>, ${fmtPt(P.lat,P.lon)}, as your position)`;
 const home=hb?(hb.here?`You're at your start point.`:`Your start point is <b>${fmtKm(hb.km)} ${hb.b.dir}</b> (bearing ${Math.round(hb.b.t)}°). Walking back takes about <b>${fH(hb.h)}</b> and about <b>${pct(hb.o2)}</b> of a full suit's oxygen (simulated); steepest slope on the way ${hb.maxSl.toFixed(0)}°.`):`No route is planned, so I don't know where your base is. Open Marswalk and set your start point first.`;
 const light=sun.left>=99?"The sun doesn't set here today.":sun.left<=0?"<b>It's already dark here</b> (local time "+hhmm(sun.lt)+").":`About <b>${fH(sun.left)}</b> of daylight left (sunset about ${hhmm(sun.set)} local time).`;
 if(/leak|puncture|oxygen|running out|suit/.test(s)){title="Suit problem or low oxygen";
  steps=["Stop work and tell your crew and mission control at once.","Turn back now, on the shortest safe path.",home,hb&&!hb.here&&hb.h>W.res?`<b>Warning:</b> the walk back is longer than your ${fH(W.res)} reserve, so ask for a rover pickup now.`:"Your reserve should cover the walk back if you leave now.","Walk slowly and steadily: harder work burns oxygen faster (the app's effort model)."]}
 else if(/lost|stranded|no signal|radio|comms/.test(s)){title=/radio|comms|signal/.test(s)?"Lost contact":"Lost or stranded";
  steps=[`Your position: <b>${fmtPt(P.lat,P.lon)}</b>, elevation ${fmtElev(elev(P.lat,P.lon))}. Read this out if you can reach anyone.`,home,light,"Stay with your rover if you have one: it's easier to find and carries supplies.","If you start walking, follow your planned route back, not a shortcut."]}
 else if(/dust|storm coming/.test(s)&&!/solar/.test(s)){const dc=A.dci(P.lat,P.lon),seasonal=sun.mt.Ls>=180;title="Dust storm";
  steps=[seasonal?`It's dust storm season now (solar longitude ${sun.mt.Ls.toFixed(0)}°, season runs 180°–360°).`:`It's outside the main dust storm season (solar longitude ${sun.mt.Ls.toFixed(0)}°), but local storms can still happen.`,dc!=null?`Ground here is ${dc>.6?"heavily dust-covered":dc>.35?"partly dust-covered":"fairly dust-free"} (MGS TES dust map).`:"No dust map data for this spot.","Head back to shelter early: visibility and solar power can drop for days.",home,"Martian Guide has no live weather forecast, so treat any storm warning from mission control as the real one."]}
 else if(/rover|broke|broken|stuck/.test(s)){title="Rover breakdown";
  steps=[home,hb&&!hb.here?(hb.h<=W.suit-W.res?`That fits inside your suit time (${fH(W.suit)} with a ${fH(W.res)} reserve), if your suit is close to full.`:`<b>That's longer than your suit time allows</b> (${fH(W.suit)} with a ${fH(W.res)} reserve). Stay with the rover and call for rescue.`):"",light,"Before walking, check your own suit oxygen and battery against the walk time above."]}
 else if(/dark|night|sunset/.test(s)){title="Night is coming";
  steps=[light,home,hb&&!hb.here&&sun.left<hb.h?`<b>You won't make it back before dark.</b> Leave now, use lights, and keep to your planned path; night on Mars gets very cold.`:"You can be back before dark if you leave soon."]}
 else if(/solar|radiation|flare/.test(s)){title="Solar or radiation storm";
  steps=["Martian Guide has no live space-weather data, so follow mission control's warning.","Get to the best shelter you can reach fast: the habitat, or the rover if it has a shielded area.",home,"Normal surface dose measured by Curiosity is about 0.67 mSv per day. Solar storms can push it far higher."]}
 else if(/injur|hurt/.test(s)){title="Someone is hurt";
  steps=["Call mission control and your crew first, with your position.",`Position: <b>${fmtPt(P.lat,P.lon)}</b>.`,home,light,"Don't carry or move someone over steep ground; the route above shows the steepest slope on the way back."]}
 else{title="Emergency";steps=["Stop, stay calm and tell your crew and mission control.",home,light]}
 const t=`<b>${title}</b> · ${where}:<ol class="sos">${steps.filter(Boolean).map(x=>`<li>${x}</li>`).join("")}</ol><span class="simtag">Training aid: built from your plan and map data, not real NASA procedures</span>`;
 const acts=[];if(hb&&!hb.here)acts.push({l:"Show way home",f:()=>{flyTo(hb.base.lat,hb.base.lon,.05,40,0)}});if(!W.pts.length)acts.push({l:"Open Marswalk",f:A.openWalk});
 return{t,src:["Martian Guide route planner (simulated oxygen)","Mars clock (Mars24 method)","MGS TES dust map","Curiosity RAD (Hassler et al. 2014)"],acts}}
// ---------- intent matching (keyword rules)
const RULES=[
 ["sos",/\b(emergency|sos|mayday|help me|leak|leaking|puncture|low oxygen|oxygen (is )?(low|running)|running out|suit (problem|fail\w*|damage\w*|broken)|lost|stranded|stuck|dust storm|storm coming|injur\w*|hurt|broke down|broken down|rover (broke|broken|dead|failed|stuck)|getting dark|night (is )?coming|solar storm|solar flare|radiation storm|radio|comms|no signal)\b/],
 ["superl",/\b(biggest|largest|tallest|highest|deepest|lowest|longest|widest|greatest|giant|huge)\b/],
 ["show",/\b(show( me)?|take me|fly( me)? to|go to|zoom (in )?to|where is|where's|find)\b/],
 ["best",/\b(best|ideal|top|safest|good|great|where should|where could|where can|where would)\b.*\b(place|places|spot|site|sites|location|base|land|landing|live|build|settle\w*|colony)\b/],
 ["height",/\bhow (tall|high|deep|big)\b|\b(summit|peak|highest|tallest)\b/],
 ["weather",/\b(cold|hot|warm|temperatures?|weather|freez\w*|celsius|fahrenheit|climate|windy|wind)\b/],
 ["route",/\b(route|walk|eva|turn ?back|get back|return|home|base camp|reserve|oxygen|o2|suit|battery|batteries|supplies|supply|resources?|rover|drive|path|fastest|quickest|safest|doable|feasible|trip|plan(ning)?|cooling water)\b/],
 ["radiation",/\b(radiation|dose|cosmic|sievert|msv|rad)\b/],
 ["ice",/\b(ice|icy|water|frozen|h2o)\b/],
 ["geology",/\b(geolog\w*|rock|rocks|unit|formed|formation|age|old|noachian|hesperian|amazonian|mineral\w*|clay|clays|sulfate\w*|volcan\w*)\b/],
 ["terrain",/\b(terrain|slope|steep|elevation|height|altitude|ground|sand|soft|firm|dust|dusty|rough|flat|boulder\w*|cross|crossing|traverse|passable|area)\b/],
 ["conditions",/\b(time|sun|sunset|sunrise|daylight|day|night|season|weather|temperature|cold|pressure|storm|storms|dust storm)\b/],
 ["survival",/\b(survive|survival|score|live|land|landing|settle\w*|habitat|base|base site|build)\b/],
 ["layer",/\b(layer|layers|overlay|map|colou?rs?|looking at|legend)\b/],
 ["place",/\b(where|location|coordinates?|what is (this|here)|what's here)\b/],
 ["overview",/\b(tell me about|about this|overview|summary|summar\w+|describe)\b/],
 ["help",/\b(help|what can you|how do i|hello|hi)\b/]];
function answer(q){const r=answer0(q),NP=forcedPlace?null:namedPlace(q);if(r&&NP&&!NP.sure){r.acts=(r.acts||[]).concat([{l:`Did you mean ${NP.name}?`,f:()=>{forcedPlace=NP;try{ask(q)}finally{forcedPlace=null}}}])}return r}
function answer0(q){const s=q.toLowerCase(),hits=RULES.filter(r=>r[1].test(s)).map(r=>r[0]),P=place(q);
 // "cooling water"/"water supply" is about the suit, not ice
 let k=hits[0]||null;if(k==="best"&&/\b(here|this|my|current)\b/.test(s))k="survival";if(k==="superl"&&/\b(here|this|my|current)\b/.test(s))k="height";if(k==="route"&&hits.includes("radiation"))k="radiation";
 if(k==="route"&&/\b(ice)\b/.test(s)&&!/oxygen|suit|battery|rover|turn|return|route|walk/.test(s))k="ice";
 const NP=namedPlace(q);if(!k&&NP&&NP.sure)k="overview";
 if((k==="weather"||k==="conditions")&&notMars(q))return{t:`Martian Guide only covers Mars, so I can't answer about ${esc(notMars(q))}. Ask me about a place on Mars instead.`,src:[]};
 if(k==="show"){const np=namedPlace(q);if(np&&np.sure){const r=ansOverview(np);flyToPlace(np);return r}k=hits.find(h=>h!=="show")||null;if(k==="superl")return ansSuperl(q)}
 switch(k){case"sos":return ansSOS(q,picked?{lat:picked.lat,lon:picked.lon,name:$("i-title").textContent||"the place you clicked"}:{lat:CAM.lat,lon:CAM.lon,name:"the centre of your view"});case"superl":return ansSuperl(q);case"best":return ansBest();case"height":return ansHeight(P,q);case"weather":return ansWeather(P);case"route":return ansRoute(q);case"radiation":return ansRadiation(P);case"ice":return ansIce(P);case"geology":return ansGeology(P);case"terrain":return ansTerrain(P,q);
  case"conditions":return ansConditions(P);case"survival":return ansSurvival(P);case"layer":return ansLayer();case"place":return ansPlace(P);case"overview":return ansOverview(P);case"help":return{t:HELP,src:[]}}
 return{t:`I couldn't match that to a topic I have data for, and I won't guess. ${HELP}`,src:[]}}

// ---------- chat log
let actSeq=0;const ACTS={};
function add(who,html,src,acts){const d=document.createElement("div");d.className="amsg "+who;
 const ab=(acts||[]).map(a=>{const id="aa"+(++actSeq);ACTS[id]=a.f;return`<button type="button" data-act="${id}">${esc(a.l)}</button>`}).join("");
 d.innerHTML=`<div class="abody">${html}</div>${src&&src.length?`<div class="asrc">Source: ${src.map(esc).join(" · ")}</div>`:""}${ab?`<div class="aacts">${ab}</div>`:""}`;
 $("a-log").appendChild(d);d.querySelectorAll("[data-act]").forEach(b=>b.onclick=()=>{const f=ACTS[b.dataset.act];if(f)f();setTimeout(renderCtx,400)});$("a-log").scrollTop=$("a-log").scrollHeight}
function ask(q){q=q.trim();if(!q)return;add("me",esc(q));let r;try{r=answer(q)}catch(e){r={t:"Something went wrong reading the data for that question, so I won't answer it rather than guess. Try again after the map finishes loading.",src:[]};console.error(e)}
 add("bot",r.t,r.src,r.acts);renderCtx();renderChips()}
function greet(){const P=place("");add("bot",`Hi. I'm a rule-based assistant: I read Martian Guide data and never make up measurements. I'm looking at <b>${esc(P.name)}</b> (${esc(P.src)}). Ask me anything below, or tap a suggestion.`,[])}
function renderChips(){const R=route(),c=R?["Emergency: oxygen is low","Rover broke down","Can I get back to base?","Would a rover help?","Which path uses least oxygen?","Radiation on my walk?","Is the ground steep or soft?"]:["What rock is this?","Is there water ice here?","Is the ground steep or soft?","When is sunset here?","Could a base go here?","What layer am I looking at?"];
 $("a-chips").innerHTML=c.map(x=>`<button type="button">${x}</button>`).join("");$("a-chips").querySelectorAll("button").forEach(b=>b.onclick=()=>ask(b.textContent))}
$("a-form").onsubmit=e=>{e.preventDefault();const v=$("a-in").value;$("a-in").value="";ask(v)};
// keep the context line fresh when the user clicks Mars or edits a route
const baseShowInfo2=showInfo;showInfo=function(){baseShowInfo2.apply(this,arguments);if(!$("ask").hidden)renderCtx()};

// ---------- AI mode (bring your own free Gemini key; the key stays in this browser) ----------
const AIK="mg_gemini_key",AIM="mg_gemini_model",AION="mg_ai_on";
const LS={get:k=>{try{return localStorage.getItem(k)}catch(e){return null}},set:(k,v)=>{try{v==null?localStorage.removeItem(k):localStorage.setItem(k,v)}catch(e){}}};
const strip=s=>String(s||"").replace(/<[^>]+>/g,"").replace(/&nbsp;/g," ").replace(/&amp;/g,"&").replace(/&lt;/g,"<").replace(/&gt;/g,">").replace(/\s+/g," ").trim();
function aiUI(){const on=LS.get(AION)==="1"&&!!LS.get(AIK);$("a-ai").checked=on;$("a-key").textContent=LS.get(AIK)?"Change / remove key":"Set Gemini key";
 $("a-note").textContent=on?"AI mode: a Google Gemini model writes the answer, using only facts that Martian Guide pulls from its own data for this place and route. It can still make mistakes, so check the listed facts. Educational only, not an astronaut safety system.":"Rule-based assistant. It answers only from Martian Guide data and says so when that data doesn't exist. Resource figures are simulated educational estimates."}
function keyDialog(){const box=document.createElement("div");box.className="lightbox";box.id="ai-key";box.setAttribute("role","dialog");box.setAttribute("aria-modal","true");box.setAttribute("aria-label","Gemini API key");
 box.innerHTML=`<div class="lb-in" style="max-width:460px;padding:20px 22px"><button class="x" aria-label="Close">×</button><h2 style="margin:0 0 8px">AI mode: your Gemini key</h2>
 <p class="note">Get a free key at <a href="https://aistudio.google.com/apikey" target="_blank" rel="noopener">aistudio.google.com/apikey</a> and paste it here. It is saved <b>only in this browser</b> and sent only to Google's Gemini API when you ask a question. It is never part of Martian Guide's code. Don't use AI mode on a shared computer.</p>
 <input id="ai-k" type="password" autocomplete="off" placeholder="Paste your Gemini API key" style="width:100%;margin:8px 0;padding:8px;background:#0e1013;border:1px solid #242830;color:#e2e8f0;border-radius:4px">
 <div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn-primary" id="ai-save" type="button">Save and turn on AI mode</button>${LS.get(AIK)?'<button id="ai-del" type="button">Remove key</button>':""}</div><p class="note" id="ai-msg"></p></div>`;
 document.body.appendChild(box);const close=()=>{box.remove();aiUI()};box.querySelector(".x").onclick=close;box.onclick=e=>{if(e.target===box)close()};
 box.addEventListener("keydown",e=>{if(e.key==="Escape"){e.stopPropagation();close()}});
 $("ai-save").onclick=async()=>{const k=$("ai-k").value.trim();if(!k){$("ai-msg").textContent="Paste a key first.";return}$("ai-msg").textContent="Checking the key…";
  try{const m=await pickModel(k,true);LS.set(AIK,k);LS.set(AIM,m);LS.set(AION,"1");$("ai-msg").textContent="Key works. Using "+m+".";setTimeout(close,700)}catch(e){$("ai-msg").textContent="That key didn't work: "+e.message}};
 if($("ai-del"))$("ai-del").onclick=()=>{LS.set(AIK,null);LS.set(AIM,null);LS.set(AION,null);close()};setTimeout(()=>$("ai-k").focus(),30)}
async function pickModel(key,fresh){if(!fresh&&LS.get(AIM))return LS.get(AIM);
 const r=await fetch("https://generativelanguage.googleapis.com/v1beta/models?pageSize=200",{headers:{"x-goog-api-key":key}});
 if(!r.ok){let m="error "+r.status;try{m=(await r.json()).error.message||m}catch(e){}throw new Error(m)}
 const j=await r.json(),ok=(j.models||[]).filter(m=>(m.supportedGenerationMethods||[]).includes("generateContent")).map(m=>m.name.replace(/^models\//,""));
 const good=ok.filter(n=>/flash/.test(n)&&!/lite|live|tts|image|audio|exp|preview|thinking|embed/.test(n));
 const ver=n=>{const m=n.match(/(\d+(?:\.\d+)?)/);return m?parseFloat(m[1]):0};good.sort((a,b)=>ver(b)-ver(a)||a.length-b.length);
 const m=good[0]||ok.find(n=>/flash/.test(n))||ok[0];if(!m)throw new Error("no text model available for this key");return m}
function gatherFacts(q){const F=[],seen=new Set(),push=(t,src)=>{t=strip(t);if(!t||seen.has(t))return;seen.add(t);F.push({t:t.slice(0,700),src:(src||[]).join("; ")})};
 const P=place(""),R=route();push(`Current place: ${P.name} (${P.src}).`,[]);
 const qs=["What rock is this?","Is there water ice here?","When is sunset here?","Is the ground steep or soft?","Could a base go here?","What layer am I looking at?"];
 if(R)qs.push("Can I get back to base?","Which path uses least oxygen?","Radiation on my walk?");
 for(const x of [q,...qs]){try{const a=answer(x);if(a&&a.t)push(a.t,a.src)}catch(e){}}
 if(R){try{const G=window._atlasAPI.range&&window._atlasAPI.range();push(`Route: ${R.km.toFixed(1)} km, ${R.need.toFixed(1)} h needed, suit time minus reserve ${R.lim.toFixed(1)} h, oxygen ${Math.round(R.used.o2)} g of ${Math.round(R.caps.o2)} g${G?` (likely range ${Math.round(G.lo.used.o2)}-${Math.round(G.hi.used.o2)} g)`:""}, steepest slope ${R.maxSl.toFixed(0)} degrees${R.pnr!=null?`, turn back needed at ${R.S[R.pnr].km.toFixed(1)} km`:""}. Resource figures are simulated educational estimates.`,["Martian Guide Marswalk model"])}catch(e){}}
 return F.slice(0,14)}
const HIST=[];
async function aiAnswer(q){const key=LS.get(AIK);const model=await pickModel(key,false);const F=gatherFacts(q);
 const sys=`You are the Mission Assistant inside Martian Guide, an educational Mars survival-planning web app built on NASA and ESA data.
Rules:
- Use the numbered FACTS for anything about this place, this route, measurements or numbers. Never invent numbers, place data or measurements. If the FACTS don't cover something, say so plainly.
- You may add well-established general knowledge about Mars and spaceflight safety, but clearly as general knowledge, without new numbers about this place.
- Cite facts you use like [F2].
- Only answer questions about Mars, space exploration, astronaut survival or this app. Politely decline anything else.
- This is educational, not an operational safety system. For emergencies, give clear numbered steps and say to follow real mission procedures.
- Plain, friendly English for beginners. At most about 150 words.`;
 const ctx="FACTS:\n"+F.map((f,i)=>`[F${i+1}] ${f.t}${f.src?` (source: ${f.src})`:""}`).join("\n");
 const contents=[...HIST.slice(-4),{role:"user",parts:[{text:ctx+"\n\nQUESTION: "+q}]}];
 const ctl=new AbortController(),tm=setTimeout(()=>ctl.abort(),25000);
 let r;try{r=await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`,{method:"POST",signal:ctl.signal,headers:{"Content-Type":"application/json","x-goog-api-key":key},
  body:JSON.stringify({systemInstruction:{parts:[{text:sys}]},contents,generationConfig:{temperature:.3,maxOutputTokens:700}})})}finally{clearTimeout(tm)}
 if(!r.ok){let m="error "+r.status;try{m=(await r.json()).error.message||m}catch(e){}if(r.status===404)LS.set(AIM,null);throw new Error(m)}
 const j=await r.json(),txt=((j.candidates||[])[0]?.content?.parts||[]).map(p=>p.text||"").join("").trim();if(!txt)throw new Error("empty answer");
 HIST.push({role:"user",parts:[{text:q}]},{role:"model",parts:[{text:txt}]});
 const used=[...new Set([...txt.matchAll(/\[F(\d+)\]/g)].map(m=>+m[1]))].filter(n=>F[n-1]);
 const html=esc(txt).replace(/\*\*(.+?)\*\*/g,"<b>$1</b>").replace(/^\s*[-*] /gm,"• ").replace(/\n/g,"<br>");
 const facts=used.length?`<details class="aifacts"><summary>Facts used (${used.length})</summary>${used.map(n=>`<p><b>F${n}</b> ${esc(F[n-1].t)}${F[n-1].src?` <i>${esc(F[n-1].src)}</i>`:""}</p>`).join("")}</details>`:"";
 return{html:`<span class="lbl d">AI · ${esc(model)}</span> ${html}${facts}`,src:[...new Set(used.map(n=>F[n-1].src).filter(Boolean))]}}
const ruleAsk=ask;
ask=async function(q){q=(q||"").trim();if(!q)return;const on=LS.get(AION)==="1"&&LS.get(AIK);if(!on)return ruleAsk(q);
 add("me",esc(q));const wait=document.createElement("div");wait.className="amsg bot";wait.innerHTML='<div class="abody"><span class="aiwait">Thinking with Martian Guide data…</span></div>';$("a-log").appendChild(wait);$("a-log").scrollTop=$("a-log").scrollHeight;
 try{const r=await aiAnswer(q);wait.remove();add("bot",r.html,r.src)}catch(e){wait.remove();let r;try{r=answer(q)}catch(x){r={t:"I couldn't answer that.",src:[]}}
  add("bot",`<span class="lbl s">AI unavailable</span> ${esc(e.name==="AbortError"?"the AI took too long":e.message)}. Here is the rule-based answer instead:<br>${r.t}`,r.src,r.acts)}
 renderCtx();renderChips()};
$("a-form").onsubmit=e=>{e.preventDefault();const v=$("a-in").value;$("a-in").value="";ask(v)};
$("a-ai").onchange=()=>{if($("a-ai").checked&&!LS.get(AIK)){$("a-ai").checked=false;keyDialog();return}LS.set(AION,$("a-ai").checked?"1":null);aiUI()};
$("a-key").onclick=keyDialog;aiUI();
window._ask=q=>ask(q);
window._sosMenu=()=>{if($("ask").hidden)$("btn-ask").click();add("bot","<b>Simulate an emergency.</b> Pick a situation. I'll answer from your Marswalk plan and the map data. Click Mars first to set where the astronaut is.",[],["My suit is leaking","I'm lost","Dust storm coming","Rover broke down","It's getting dark","Solar flare warning","My crewmate is hurt"].map(x=>({l:x,f:()=>ask(x)})))};
})();
