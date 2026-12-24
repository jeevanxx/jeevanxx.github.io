// ===== Premium layer: score gauge, mission fit, risk flags, compare, guided tour, intro =====
const atlasEl=document.querySelector(".atlas");
const MKEYS=["base","solar","science"];
function scoreWith(i,w){if(f.water[i]<0)return -1;const t=KEYS.reduce((s,k)=>s+w[k],0)||1;let s=0;for(const k of KEYS)s+=w[k]/t*Math.log(Math.max(.02,f[k][i]));return 100*Math.exp(s)}
const curMission=()=>{const b=document.querySelector(".mission button[aria-pressed=true]");return b?b.dataset.m:null};
function toast(msg){let t=document.querySelector(".toast");if(!t){t=document.createElement("div");t.className="toast";t.setAttribute("role","status");atlasEl.appendChild(t)}t.textContent=msg;t.classList.remove("gone");clearTimeout(t._h);t._h=setTimeout(()=>t.classList.add("gone"),2200)}
function placeName(lat,lon){const s=SITES.find(x=>dist(lat,lon,x[1],x[2])<40);if(s)return s[0]+" site";return nearName(lat,lon)||fmtPt(lat,lon)}

// ---- score gauge around the info-card score
(function(){const sc=$("i-score"),g=document.createElement("div");g.className="gauge";g.innerHTML=`<svg viewBox="0 0 74 74" aria-hidden="true"><defs><linearGradient id="gg" x1="0" x2="1"><stop offset="0" stop-color="#2fb6a6"/><stop offset="1" stop-color="#9ff5e9"/></linearGradient></defs><circle class="bg" cx="37" cy="37" r="31"/><circle class="fg" id="g-fg" cx="37" cy="37" r="31" stroke-dasharray="194.8" stroke-dashoffset="194.8"/></svg>`;sc.parentNode.insertBefore(g,sc);g.appendChild(sc)})();

// ---- extend the info card: mission fit and risk flags
const baseShowInfo=showInfo;
showInfo=function(lat,lon,ft,site){baseShowInfo(lat,lon,ft,site);if(measuring)return;const i=cellOf(lat,lon),v=score[i];
$("g-fg").style.strokeDashoffset=v<0?194.8:194.8*(1-v/100);
const fit=$("i-fit"),risk=$("i-risk");if(v<0){fit.hidden=risk.hidden=true;return}fit.hidden=risk.hidden=false;
const ms=MKEYS.map(m=>({m,v:scoreWith(i,MISSIONS[m].w)})),best=ms.reduce((a,b)=>b.v>a.v?b:a);
fit.innerHTML=`<h3>Mission fit</h3><div class="fit">${ms.map(x=>`<div class="fitrow ${x===best?"best":""}"><span>${MISSIONS[x.m].label}</span><i><b style="width:${Math.round(x.v)}%"></b></i><span>${Math.round(x.v)}</span></div>`).join("")}</div><p class="note">Best use of this place: <b style="color:var(--sand)">${MISSIONS[best.m].label.toLowerCase()}</b>.</p>`;
const r=[],F=k=>f[k][i],e=elev(lat,lon),ne=picked&&picked.ice;
if(F("water")<.2)r.push(["hi",ne?`Very weak ice signal. The nearest strong signal is ${n0(ne.km)} km away.`:"Very weak ice signal."]);else if(F("water")<.5)r.push(["md","Only a moderate ice signal here."]);
if(F("landing")<.2)r.push(["hi",`High ground (${fmtElev(e)}): less air to slow a landing.`]);else if(F("landing")<.45)r.push(["md",`Mid-height ground (${fmtElev(e)}): thinner air for landing.`]);
if(F("flat")<.3)r.push(["hi","Steep or rough ground nearby."]);else if(F("flat")<.55)r.push(["md","Some uneven ground nearby."]);
if(F("sun")<.3)r.push(["hi","Weak sunlight for solar power."]);else if(F("sun")<.55)r.push(["md","Reduced sunlight for solar power."]);
if(F("variety")<.15)r.push(["md","Little terrain variety for science."]);
risk.innerHTML=`<h3>Risk flags</h3><ul class="risks">${r.length?r.map(x=>`<li class="${x[0]}">${x[1]}</li>`).join(""):`<li class="ok">No major red flags in this model.</li>`}</ul>`};

// ---- panels: include compare
openPanel=function(id,on){for(const p of["surv","layers","places","cmp"])if(p!==id&&on){$(p).hidden=true;$("btn-"+p).setAttribute("aria-expanded","false")}$(id).hidden=!on;$("btn-"+id).setAttribute("aria-expanded",on)};

// ---- compare
const CCOL=["#69C3EC","#F2B544","#ff7aa8"];let cmp=[];
function addCompare(lat,lon,label,quiet){if(cmp.some(c=>dist(c.lat,c.lon,lat,lon)<30)){if(!quiet)toast("Already in the comparison");return}if(cmp.length>=3)cmp.shift();cmp.push({lat,lon,label:label||placeName(lat,lon)});renderCompare();if(!quiet)toast(`Added ${cmp[cmp.length-1].label} to Compare`)}
function radar(rows){const cx=160,cy=128,R0=92,ang=k=>-Math.PI/2+k*2*Math.PI/5,pt=(k,v)=>[cx+Math.cos(ang(k))*R0*v,cy+Math.sin(ang(k))*R0*v];let o="";
for(const g of[.25,.5,.75,1])o+=`<polygon class="rg" points="${KEYS.map((_,k)=>pt(k,g).map(x=>x.toFixed(1)).join(",")).join(" ")}"/>`;
KEYS.forEach((k,j)=>{const[x,y]=pt(j,1);o+=`<line class="ax" x1="${cx}" y1="${cy}" x2="${x.toFixed(1)}" y2="${y.toFixed(1)}"/>`;const[lx,ly]=pt(j,1.2);o+=`<text x="${lx.toFixed(1)}" y="${(ly+4).toFixed(1)}" text-anchor="${Math.abs(lx-cx)<8?"middle":lx<cx?"end":"start"}">${NAMES[k]}</text>`});
rows.forEach((r,n)=>{const p=KEYS.map((k,j)=>pt(j,Math.max(.03,r.f[k])).map(x=>x.toFixed(1)).join(",")).join(" ");o+=`<polygon points="${p}" fill="${CCOL[n]}" fill-opacity=".14" stroke="${CCOL[n]}" stroke-width="2" stroke-linejoin="round"/>`});
return o}
function renderCompare(){const box=$("cmp-body");if(!cmp.length){box.innerHTML=`<p class="empty">Nothing to compare yet. Click any place on Mars, then press <b>+ Compare</b> in its card.</p>`;return}
const m=curMission()||"base",rows=cmp.map(c=>{const i=cellOf(c.lat,c.lon),ne=f.water[i]<0?null:nearestIce(c.lat,c.lon);return{...c,i,cov:f.water[i]>=0,f:Object.fromEntries(KEYS.map(k=>[k,Math.max(0,f[k][i])])),ms:Object.fromEntries(MKEYS.map(k=>[k,scoreWith(i,MISSIONS[k].w)])),e:elev(c.lat,c.lon),ice:ne?ne.km:null}});
const cov=rows.filter(r=>r.cov);
const row=(lab,vals,fmt,better)=>{const nums=vals.filter(v=>v!=null&&v>=0),win=nums.length>1?(better==="lo"?Math.min(...nums):Math.max(...nums)):null;return`<tr><th scope="row">${lab}</th>${vals.map(v=>`<td class="${v!=null&&v>=0&&v===win?"win":""}">${v==null||v<0?"—":fmt(v)}</td>`).join("")}</tr>`};
const head=`<thead><tr><th></th>${rows.map((r,n)=>`<th style="color:${CCOL[n]}">${n+1}</th>`).join("")}</tr></thead>`;
let body=`<tr class="grp"><td colspan="${rows.length+1}">Survival score</td></tr>`+MKEYS.map(k=>row(MISSIONS[k].label,rows.map(r=>r.cov?Math.round(r.ms[k]):-1),v=>v)).join("");
body+=`<tr class="grp"><td colspan="${rows.length+1}">Factors (0–100)</td></tr>`+KEYS.map(k=>row(NAMES[k],rows.map(r=>r.cov?Math.round(r.f[k]*100):-1),v=>v)).join("");
const raw=(lab,cells)=>`<tr><th scope="row">${lab}</th>${cells.map(c=>`<td>${c}</td>`).join("")}</tr>`;
body+=`<tr class="grp"><td colspan="${rows.length+1}">Ground facts</td></tr>`+raw("Elevation",rows.map(r=>fmtElev(r.e)))+row("Strong ice",rows.map(r=>r.ice==null?null:Math.round(r.ice)),v=>v<=20?"here":n0(v)+" km","lo")+raw("Latitude",rows.map(r=>`${Math.abs(r.lat).toFixed(1)}°${r.lat>=0?"N":"S"}`));
let verdict="";if(cov.length>1){const w=cov.reduce((a,b)=>b.ms[m]>a.ms[m]?b:a),n=rows.indexOf(w),wk=KEYS.reduce((a,k)=>w.f[k]<w.f[a]?k:a,"water");verdict=`<p class="verdict">For a <b>${MISSIONS[m].label.toLowerCase()}</b>, <b style="color:${CCOL[n]}">${w.label}</b> comes out ahead with ${Math.round(w.ms[m])}/100. Its weakest factor is ${NAMES[wk].toLowerCase()}.</p>`}
box.innerHTML=`<svg id="cmp-radar" viewBox="-30 0 380 256" role="img" aria-label="Radar chart comparing the five survival factors of the selected places">${radar(cov)}</svg>
<div class="legend">${rows.map((r,n)=>`<div class="lg"><span class="sw" style="background:${CCOL[n]}"></span><strong>${r.label}</strong><em>${fmtPt(r.lat,r.lon)}</em><button data-n="${n}" aria-label="Remove ${r.label}">×</button></div>`).join("")}</div>
${verdict}<table class="ctab">${head}<tbody>${body}</tbody></table>${rows.some(r=>!r.cov)?`<p class="note">— means outside the ice survey (beyond 60° north or south).</p>`:""}`;
box.querySelectorAll(".lg button").forEach(b=>b.onclick=()=>{cmp.splice(+b.dataset.n,1);renderCompare()});
box.querySelectorAll(".lg strong").forEach((s,n)=>{s.style.cursor="pointer";s.onclick=()=>{const c=cmp[n];flyTo(c.lat,c.lon,.35);showInfo(c.lat,c.lon)}})}
$("btn-cmp").onclick=()=>{const on=$("cmp").hidden;openPanel("cmp",on);if(on)renderCompare()};$("c-close").onclick=()=>openPanel("cmp",false);
$("i-cmp").onclick=()=>{if(!picked)return;addCompare(picked.lat,picked.lon,$("i-title").textContent.replace(/ landing site$/," site"))};
// keep compare and the mission-fit card in step with mission changes
const baseUpdateSurvival=updateSurvival;updateSurvival=function(fly){baseUpdateSurvival(fly);if(!$("cmp").hidden)renderCompare()};
function defaultCompare(){cmp=[];const b=topSitesFor("base")[0];addCompare(b.lat,b.lon,placeName(b.lat,b.lon),true);addCompare(18.44,77.45,"Jezero (Perseverance)",true);addCompare(-4.59,137.44,"Gale (Curiosity)",true)}
function topSitesFor(m){const keep=weights;weights={...MISSIONS[m].w};compute();const t=topSites(1);weights=keep;compute();return t}

// ---- guided tour
let tourI=-1,tourAuto=false,tourTimer=0;
function setMission(m){markMission(m);weights={...MISSIONS[m].w};syncSliders();updateSurvival(false)}
function closeAll(){for(const p of["surv","layers","places","cmp"])openPanel(p,false);if(measuring)setMeasure(false)}
function weakest(i){return KEYS.reduce((a,k)=>f[k][i]<f[a][i]?k:a,"water")}
// the factor that costs the most points under the current weights
function limiting(i){return KEYS.reduce((a,k)=>weights[k]*Math.log(Math.max(.02,f[k][i]))<weights[a]*Math.log(Math.max(.02,f[a][i]))?k:a,"water")}
function strongest2(i){return[...KEYS].sort((a,b)=>f[b][i]-f[a][i]).slice(0,2).map(k=>NAMES[k].toLowerCase())}
const TOUR=[
{k:"The question",t:"Where could humans survive on Mars?",run(){closeAll();$("info").hidden=true;ring.visible=false;picked=null;drawIce();setLayer("viking");setOverlay("none");setMission("base");flyTo(12,-70,2.15,0,0)},
 p:()=>`Mars has no perfect home. Martian Guide combines <b>NASA elevation data</b>, a <b>NASA-funded ice survey</b> and a sunlight model into one score, so a mission team can see the tradeoffs before choosing a site.`},
{k:"Factor 1 · Water",t:"Ice is life support",run(){closeAll();$("info").hidden=true;ring.visible=false;setOverlay("water");flyTo(42,40,2.0,0,0)},
 p:()=>`Buried ice can become drinking water, oxygen and rocket fuel. In the SWIM survey, strong ice signals sit <b>poleward of about 35°</b>, with almost none near the equator. SWIM covers 60°N to 60°S; beyond that, Mars Odyssey's neutron spectrometer shows ice-rich ground all the way to the poles.`},
{k:"Factor 2 · Power",t:"Sunlight pulls the other way",run(){setOverlay("sun");flyTo(5,-40,2.15,0,0)},
 p:()=>`Solar panels get the most light <b>near the equator</b>, which is exactly where the ice is weakest. That tension is the heart of the problem, and no single map layer can solve it.`},
{k:"The model",t:"One survival score",run(){setOverlay("score");setMission("base");const b=topList[0];flyTo(b.lat,b.lon,.9);showInfo(b.lat,b.lon)},
 p:()=>{const b=topList[0],i=b.i,s2=strongest2(i);return`For a <b>first base</b>, the top spot is <b>${placeName(b.lat,b.lon)}</b> at ${fmtPt(b.lat,b.lon)}, scoring <b>${Math.round(score[i])}/100</b>. Its strengths are ${s2[0]} and ${s2[1]}. What holds it back most: ${NAMES[limiting(i)].toLowerCase()}.`}},
{k:"Close-up · Real terrain",t:"Deuteronilus Mensae",run(){const h=HOT.find(x=>x.id==="deuteronilus");goHot(h)},
 p:()=>{const h=HOT.find(x=>x.id==="deuteronilus"),i=cellOf(h.view[0],h.view[1]);return`Flat-topped mesas wrapped in debris-covered glaciers. Radar shows they are <b>mostly buried water ice</b>. Among the steep mesas the first-base score drops to <b>${Math.round(score[i])}/100</b>, held back by ${NAMES[limiting(i)].toLowerCase()}. The same spot suits <b>${MISSIONS[MKEYS.reduce((a,m)=>scoreWith(i,MISSIONS[m].w)>scoreWith(i,MISSIONS[a].w)?m:a,"base")].label.toLowerCase()}</b> better. Sharp MRO CTX imagery on 200 m terrain.`}},
{k:"Insight",t:"A good landing site isn't a good home",run(){const s=SITES.find(x=>x[0]==="Viking 2");setOverlay("score");flyTo(s[1],s[2],.5,0,0);showInfo(s[1],s[2],null,s)},
 p:()=>{const s=SITES.find(x=>x[0]==="Viking 2"),i=cellOf(s[1],s[2]);return`Viking 2 landed safely in 1976, but it scores <b>${Math.round(score[i])}/100</b> for a first base, behind the top pick's <b>${Math.round(score[topList[0].i])}</b>. What holds it back most: <b>${NAMES[limiting(i)].toLowerCase()}</b>. Landing safely and living well are different questions.`}},
{k:"Insight",t:"Change the mission, change the answer",run(){const a=topList[0];this._a={lat:a.lat,lon:a.lon};setMission("solar");const b=topList[0];flyTo(b.lat,b.lon,1.1);showInfo(b.lat,b.lon)},
 p(){const b=topList[0],a=this._a||b;return`Switch to a <b>solar camp</b> and the best spot moves to <b>${placeName(b.lat,b.lon)}</b> (${Math.round(score[b.i])}/100), about <b>${n0(dist(a.lat,a.lon,b.lat,b.lon))} km</b> from the first-base pick. Each mission needs its own map.`}},
{k:"Decide",t:"Compare before you commit",run(){setMission("base");$("info").hidden=true;ring.visible=false;picked=null;drawIce();defaultCompare();openPanel("cmp",true);renderCompare();const b=cmp[0];flyTo(b.lat,b.lon,2.0,0,0)},
 p:()=>{const rows=cmp.map(c=>({c,v:scoreWith(cellOf(c.lat,c.lon),MISSIONS.base.w)})).filter(r=>r.v>=0),w=rows.reduce((a,b)=>b.v>a.v?b:a);return`Here are the top first-base pick, Jezero and Gale side by side across every mission and factor. <b>${w.c.label}</b> leads for a first base. Pin any place with <b>+ Compare</b> and explore on your own.`}}];
window._tourRefresh=()=>{if(tourI>=0&&!$("tour").hidden&&TOUR[tourI]){const s=TOUR[tourI];try{$("t-text").innerHTML=s.p.call(s)}catch(e){}}};
function tourShow(n){tourI=n;const s=TOUR[n];s.run();$("t-kick").textContent=`${s.k}`;$("t-step").textContent=`${n+1} / ${TOUR.length}`;$("t-title").textContent=s.t;$("t-text").innerHTML=s.p.call(s);
$("t-prog").style.width=((n+1)/TOUR.length*100)+"%";$("t-back").disabled=n===0;$("t-next").textContent=n===TOUR.length-1?"Finish":"Next";
$("t-dots").innerHTML=TOUR.map((_,k)=>`<i class="${k<=n?"on":""}"></i>`).join("");scheduleAuto()}
function scheduleAuto(){clearTimeout(tourTimer);if(tourAuto&&tourI<TOUR.length-1)tourTimer=setTimeout(()=>tourShow(tourI+1),(TOUR[tourI]&&TOUR[tourI].dur)||10000)}
function startTour(){stopAuto();atlasEl.classList.add("touring");$("tour").hidden=false;tourShow(0);$("t-next").focus()}
function endTour(){clearTimeout(tourTimer);tourAuto=false;$("t-play").setAttribute("aria-pressed","false");atlasEl.classList.remove("touring");$("tour").hidden=true;tourI=-1}
$("t-next").onclick=()=>tourI>=TOUR.length-1?endTour():tourShow(tourI+1);
$("t-back").onclick=()=>tourI>0&&tourShow(tourI-1);$("t-exit").onclick=endTour;
$("t-play").onclick=()=>{tourAuto=!tourAuto;$("t-play").setAttribute("aria-pressed",tourAuto);$("t-play").textContent=tourAuto?"Pause":"Autoplay";scheduleAuto()};
$("btn-tour").onclick=()=>{leaveIntro(false);startTour()};
addEventListener("keydown",e=>{if(e.key==="Escape"&&tourI>=0)endTour()});

// ---- intro: globe shifted right behind the title, then a smooth fly-in
let shift=0,shiftT=0;
function applyShift(){const w=host.clientWidth,h=host.clientHeight;if(Math.abs(shift)<.002){camera.clearViewOffset()}else camera.setViewOffset(w,h,-w*shift,0,w,h)}
new ResizeObserver(applyShift).observe(host);
const wide=()=>innerWidth>760;
function animShift(to){const from=shift,st=performance.now(),d=reduceMotion?1:1400;cancelAnimationFrame(shiftT);const step=now=>{const u=Math.min(1,(now-st)/d),e=1-(1-u)**3;shift=from+(to-from)*e;applyShift();if(u<1)shiftT=requestAnimationFrame(step)};shiftT=requestAnimationFrame(step)}
function leaveIntro(fly){const intro=$("intro");if(intro.classList.contains("out"))return;intro.classList.add("out");atlasEl.classList.remove("pre");animShift(0);if(fly)flyTo(12,-70,2.15,0,0);setTimeout(()=>intro.hidden=true,950)}
$("go-tour").onclick=()=>{leaveIntro(false);startTour()};$("go-explore").onclick=()=>{leaveIntro(true);spinning=!reduceMotion;$("spin").setAttribute("aria-pressed",spinning)};
atlasEl.classList.add("pre");CAM.range=wide()?2.6:3.4;CAM.lat=18;if(wide()){shift=.2;applyShift()}
$("go-tour").focus();
window.goHome=function(){try{endTour()}catch(e){}
 document.querySelectorAll(".panel:not([hidden]) .x").forEach(b=>{try{b.click()}catch(e){}});
 const m=$("more-menu");if(m)m.hidden=true;
 const intro=$("intro");intro.hidden=false;void intro.offsetWidth;intro.classList.remove("out");atlasEl.classList.add("pre");
 flyTo(18,CAM.lon,wide()?2.6:3.4,0,0);animShift(wide()?.2:0);setTimeout(()=>{try{$("go-tour").focus()}catch(e){}},120)};
