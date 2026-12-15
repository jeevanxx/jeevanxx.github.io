// ---------- guided demo (about 2 minutes): act 1 = where to live (first 4 site steps), act 2 = staying alive on a walk
(function(){const QUICK=window._QUICK;if(!QUICK||QUICK._eva)return;
 const site=QUICK.slice(0,3);
 const openWalk=()=>{if($("walk").hidden)$("btn-walk").click()};
 const setT=m=>{BUB.tMin=m;const s=$("b-t");if(s){if(+s.max<m)s.max=String(Math.max(m,R?Math.floor(R.need*60/5)*5:m));s.value=String(m);s.dispatchEvent(new Event("input",{bubbles:true}))}};
 const pickPreset=k=>{if(W._demoP!==k||W.mode!=="foot"){loadPreset(k,false);W.mode="foot";markMode();W._demoP=k}openPanel("walk",true);renderWalk()};
 const frame=()=>(typeof setOverlay==="function"&&setOverlay("none"),flyTo(18.462,77.398,.0048,32,0));
 const radSet=on=>{RAD.on=on;radRefresh()};
 // zoom to the whole escape: the route on foot plus the rover's drive
 const frameDrill=()=>{const P=EM.plan;if(!P||!P.pts)return;const L=P.pts.concat(P.rover||[]);let a=90,b=-90,c=180,d=-180;L.forEach(q=>{a=Math.min(a,q.lat);b=Math.max(b,q.lat);c=Math.min(c,q.lon);d=Math.max(d,q.lon)});
  const ext=Math.max((b-a)*59.2,(d-c)*59.2*Math.cos((a+b)/2*Math.PI/180));flyTo((a+b)/2-(b-a)*.15,(c+d)/2,Math.min(.0048,Math.max(.0024,.0012+ext*.0006)),32,0)};
 const helmetOff=()=>{if(HUD.on)hudSet(false)};
 const verdict=()=>{const v=document.querySelector("#walk .verdict");return v?v.innerText.split(/\.\s/)[0]:""};
 const later=()=>[700,1600,3000].forEach(t=>setTimeout(()=>window._tourRefresh&&window._tourRefresh(),t));
 const E=[
 {k:"EVA · Plan",t:"A 10 km walk at Jezero",dur:13000,run(){helmetOff();emSet("");radSet(false);pickPreset("jezero");setT(0);frame()},
  p:()=>{const pk=R&&R.pnr!=null?R.S[R.pnr]:null;return`Now plan a real spacewalk: <b>${R?fmtKm(R.km):"10 km"}</b> round trip on foot from base to Belva crater, on NASA's 20 m terrain. The planner says <b>no</b>: ${pk?`the astronaut must <b>turn back at ${fmtKm(pk.km)}</b> or run short of oxygen.`:"supplies run short before the end."} Walking far in a suit is the problem.`}},
 {k:"EVA · Checked",t:"Why: suits are hard work",dur:12000,run(){helmetOff();pickPreset("jezero");setT(0)},
  p:()=>{const M=window._mgModel,w=M?Math.round(M.met(75,104,M.tobler(0)*M.pace()/3.6,3.71/9.81,1,true)):770;return`Walking in a pressurised suit on Mars takes about <b>${w} W</b>, roughly <b>double</b> the 352 W average NASA sizes suit supplies for. This effort model was checked against <b>NASA's suited walking tests</b> and agrees within 16%.`}},
 {k:"EVA · Safety bubble",t:"Where you can still get back from",dur:11000,run(){helmetOff();emSet("");pickPreset("jezero");setT(60);frame()},
  p:()=>{const B=BUB.res;return`One hour into the walk, the <b>blue area</b> is everywhere the astronaut can still reach <i>and</i> get back to base from, keeping the reserve${B&&B.inside?` (${B.areaKm2<10?B.areaKm2.toFixed(1):n0(B.areaKm2)} km² right now)`:""}. It shrinks with every step.`}},
 {k:"EVA · Radio",t:"Radio shadows behind the ridges",dur:12000,run(){helmetOff();emSet("");pickPreset("jezero");setT(0);radSet(true);frame()},
  p:()=>{const X=RAD.res,b=window._radx&&_radx.relay();if(!X)return"Radio contact with the habitat, worked out over the real terrain.";const sh=`Purple = radio shadow: on <b>${n0(X.blockedPct)}%</b> of the ground around base, hills block the signal from the habitat's antenna to a suit.`;return X.tot&&X.tBlk>1/60?`${sh} <b>${n0(100*X.tBlk/X.tot)}%</b> of this walk (${fmtH(X.tBlk)}) loses contact.${b?` A small relay left at <b>${fmtKm(b.km)}</b> brings back <b>${fmtH(b.gain)}</b>.`:""}`:`${sh} This route stays <b>in contact the whole way</b>, checked over the real terrain with the standard ITU radio method. Click inside a purple area to see a walk go silent.`}},
 {k:"EVA · Emergency",t:"Suit leak, 90 minutes out",dur:12000,run(){helmetOff();radSet(false);pickPreset("jezero");setT(90);emSet("leak");frame();setTimeout(()=>{emSet("");emSet("leak");frameDrill();window._tourRefresh&&window._tourRefresh()},700)},
  p:()=>{const P=EM.plan;if(!P||!P.pts)return"Suit leak drill.";return`A leak leaves only the backup oxygen: <b>30 minutes</b> (NASA's suit spec). Walking home takes <b>${Math.round(P.tHome)} min</b>, too long. ${P.kind==="pickup"?`The app finds a <b>rover pickup</b>: meet in ${Math.round(P.tGoal)} min, with <b>${Math.max(0,Math.round(EMC.sopMin-P.tGoal))} min</b> to spare.`:`Home in ${Math.round(P.tGoal)} min.`}`}},
 {k:"EVA · Helmet view",t:"What the astronaut sees",dur:30000,run(){pickPreset("jezero");setT(90);emSet("leak");EM.el=0;hudSet(true);setTimeout(()=>{const s=document.querySelector('.pv-seg button[data-s="60"]');if(s)s.click();const p=document.querySelector(".pv-play");if(p&&!HUD.play)p.click()},900)},
  p:()=>`Follow the red line on the ground. The visor counts down the backup oxygen, the mini-map tracks you, and the rover drives out from base to meet you. Every readout is marked <b>SIMULATED</b> or cited.`},
 {k:"EVA · Trust",t:"Every number has a source",dur:12000,run(){helmetOff();emSet("");window._methods&&window._methods()},
  p:()=>`<b>About the data → Methods & model check</b>: every number with its NASA source or a clear label, the comparison with NASA suit tests, the formulas and the limits. Martian Guide is a research prototype, honest about what it doesn't know.`}];
 E.forEach(s=>{const r=s.run;s.run=function(){r.call(this);later()}});
 const ALL=site.concat(E);ALL.forEach((s,i)=>s.k=(i<3?"Act 1 · Where to land":"Act 2 · "+s.k.replace(/^EVA · /,"")));
 QUICK.length=0;ALL.forEach(s=>QUICK.push(s));QUICK._eva=true;
 const g=$("go-tour");if(g)g.textContent="Watch the 2-minute demo";
 const _end=endTour;endTour=function(){HUD.play=false;helmetOff();emSet("");if(!RAD.on)radSet(true);const ab=$("about");if(ab&&!ab.hidden){const x=$("ab-close");x&&x.click()}_end()};
 $("t-exit").onclick=()=>endTour();
})();
