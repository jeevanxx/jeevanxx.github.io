// ===== Geology panel: USGS global geologic map (Tanaka et al. 2014, SIM 3292) =====
(function(){
const ERAS=["Noachian","Hesperian","Amazonian"];
// exact unit from the USGS map service (point-in-polygon on the published polygons); the grid answers instantly meanwhile
const EX=window.geoExactCache=new Map(),pend=new Map();
function exact(lat,lon){const k=lat.toFixed(4)+","+lon.toFixed(4);if(EX.has(k))return Promise.resolve(EX.get(k));if(pend.has(k))return pend.get(k);
 const u=`https://trek.nasa.gov/mars/trekarcgis/rest/services/SIM3292_Global_Geology/MapServer/0/query?geometry=${(+lon).toFixed(5)},${(+lat).toFixed(5)}&geometryType=esriGeometryPoint&inSR=4326&spatialRel=esriSpatialRelIntersects&outFields=Unit&returnGeometry=false&f=json`;
 const p=fetch(u).then(r=>r.json()).then(d=>{const c=d.features&&d.features[0]&&d.features[0].attributes.Unit;if(c)EX.set(k,c);pend.delete(k);return c||null}).catch(()=>{pend.delete(k);return null});pend.set(k,p);return p}
const eraOf=d=>ERAS.filter(e=>d.includes(e));
let G=null,GI=null,focus=null; // focus: {era} or {code}
const ready=()=>{const r=window.geoRef&&window.geoRef();if(r&&r.GEO&&r.GEOI){G=r.GEO;GI=r.GEOI;return true}return false};
// recolour the geology overlay from the unit grid so units can be dimmed by age or picked out
const GW=2880,GH=1440,cv=document.createElement("canvas");cv.width=GW;cv.height=GH;const cx=cv.getContext("2d"),img=cx.createImageData(GW,GH),tex=new THREE.CanvasTexture(cv);tex.wrapS=THREE.RepeatWrapping;
function paint(){if(!ready())return;const rgb=G.color.map(h=>[parseInt(h.slice(1,3),16),parseInt(h.slice(3,5),16),parseInt(h.slice(5,7),16)]);
 const on=G.codes.map((c,i)=>!focus?1:focus.code?(c===focus.code?1:0):eraOf(G.desc[i]).includes(focus.era)?1:0),D=img.data;
 for(let p=0;p<GW*GH;p++){const k=GI[p]-1,o=p*4;if(k<0){D[o+3]=0;continue}const c=rgb[k];D[o]=c[0];D[o+1]=c[1];D[o+2]=c[2];D[o+3]=on[k]?205:28}
 cx.putImageData(img,0,0);tex.needsUpdate=true;if(overlay==="geo")SH.ov.value=tex}
// units in the current view, by share of sampled ground
function unitsInView(){if(!ready())return[];const cnt=new Map(),ray=new THREE.Raycaster(),W=host.clientWidth,H=host.clientHeight;let n=0;
 const rb=host.getBoundingClientRect();for(let j=1;j<9;j++)for(let i=1;i<13;i++){const ll=pickAt(rb.left+W*i/13,rb.top+H*j/9);if(!ll)continue;const g=geoAt(ll.lat,ll.lon);if(!g)continue;n++;cnt.set(g.code,(cnt.get(g.code)||0)+1)}
 return[...cnt.entries()].sort((a,b)=>b[1]-a[1]).map(([c,k])=>({code:c,share:k/n}))}
function card(code){const i=G.codes.indexOf(code);if(i<0)return"";const era=eraOf(G.desc[i]);
 return`<div class="gcard"><div class="gh"><i style="background:${G.color[i]}"></i><div><b>${G.desc[i]}</b><small>${code} · ${G.group[i]} unit · ${era.join(" to ")||"age varies"}</small></div></div>
 <p><span class="gq">USGS interpretation:</span> “${G.interp[i]}.”</p></div>`}
function renderLegend(){const box=$("geo-leg");if(!box||overlay!=="geo")return;if(!ready()){box.innerHTML=`<p class="note">Loading the geologic map…</p>`;return}
 const u=unitsInView().slice(0,8);
 box.innerHTML=`<div class="seg four geo-era">${["All",...ERAS].map(e=>`<button data-era="${e}" aria-pressed="${(e==="All"&&!focus)||(focus&&focus.era===e)}">${e}</button>`).join("")}</div>
 <p class="note" style="margin:2px 0 0">Units in view${focus&&focus.code?` (showing ${focus.code} only, click it again to show all)`:""}:</p>
 <ul class="glist">${u.map(x=>{const i=G.codes.indexOf(x.code);return`<li><button data-unit="${x.code}" aria-pressed="${!!(focus&&focus.code===x.code)}"><i style="background:${G.color[i]}"></i><span>${G.desc[i]}</span><em>${x.code} · ${Math.round(x.share*100)}%</em></button></li>`}).join("")||`<li class="note">Turn the globe to see units.</li>`}</ul>`;
 box.querySelectorAll("[data-era]").forEach(b=>b.onclick=()=>{focus=b.dataset.era==="All"?null:{era:b.dataset.era};paint();renderLegend()});
 box.querySelectorAll("[data-unit]").forEach(b=>b.onclick=()=>{focus=focus&&focus.code===b.dataset.unit?null:{code:b.dataset.unit};paint();renderLegend()})}
// legend lives under the overlay buttons
$("legend").insertAdjacentHTML("afterend",`<div id="geo-leg" hidden></div>`);
const prevSO=setOverlay;setOverlay=function(o){prevSO(o);$("geo-leg").hidden=o!=="geo";if(o==="geo"){paint();renderLegend()}};
let lt=0;const prevLOD3=updateLOD;updateLOD=function(){prevLOD3();if(overlay==="geo"&&performance.now()-lt>1500){lt=performance.now();renderLegend()}};
// place card: full unit description
const prevSI=showInfo;showInfo=function(lat,lon,ft,site){prevSI(lat,lon,ft,site);const e=$("i-geo");if(!e)return;const g=ready()&&geoAt(lat,lon);if(!g){e.hidden=true;return}e.hidden=false;
 const tag=x=>`<p class="srcmini" style="margin-top:4px">${x}</p>`;e.innerHTML=card(g.code)+tag(g.exact?"Unit confirmed with the USGS map service for this exact point.":"Checking this exact point with the USGS map service…");
 exact(lat,lon).then(c=>{if(!picked||Math.abs(picked.lat-lat)>1e-6||Math.abs(picked.lon-lon)>1e-6)return;e.innerHTML=c?card(c)+tag("Unit confirmed with the USGS map service for this exact point."):card(g.code)+tag("USGS map service not reachable, so this comes from the built-in copy of the map (accurate to about 7 km).")})};
// route strip: which rock units the Marswalk crosses
function strip(){const R=window._walkR,box=$("w-geo");if(!box)return;if(!R||!ready()){box.hidden=true;return}
 const segs=[];let last=null;R.S.forEach(s=>{const g=geoAt(s.lat,s.lon),c=g?g.code:"?";if(!last||last.code!==c){last={code:c,a:s.km,b:s.km};segs.push(last)}else last.b=s.km});
 const tot=R.km||1,share=new Map();segs.forEach(s=>share.set(s.code,(share.get(s.code)||0)+(s.b-s.a)));
 box.hidden=false;box.innerHTML=`<h3>Rock units along the route</h3><div class="gstrip">${segs.map(s=>{const i=G.codes.indexOf(s.code);return`<span style="flex:${Math.max(.002,(s.b-s.a)/tot)};background:${i>=0?G.color[i]:"#555"}" title="${s.code}: ${fmtKm(s.a)}–${fmtKm(s.b)}"></span>`}).join("")}</div>
 <ul class="glist">${[...share.entries()].sort((a,b)=>b[1]-a[1]).map(([c,k])=>{const i=G.codes.indexOf(c);return`<li><i style="background:${G.color[i]}"></i><span>${G.desc[i]} (${c})</span><em>${k/tot<.01?"<1":Math.round(k/tot*100)}%</em></li>`}).join("")}</ul>
 <p class="srcmini">USGS global map (1:20,000,000): good for broad context, too coarse for features smaller than a few kilometres.</p>`}
$("w-prof").insertAdjacentHTML("afterend",`<div id="w-geo" class="sec" hidden></div>`);
new MutationObserver(()=>strip()).observe($("w-chart"),{childList:true});
// science stops: confirm each stop's unit with the USGS service, then refresh the plan once
new MutationObserver(()=>{const W=window._walkW;if(!W)return;const todo=W.pts.filter(p=>p.stop&&!EX.has(p.lat.toFixed(4)+","+p.lon.toFixed(4)));if(!todo.length)return;
 Promise.all(todo.map(p=>exact(p.lat,p.lon))).then(r=>{if(r.some(Boolean)&&window._renderWalk)window._renderWalk()})}).observe($("w-list"),{childList:true});
// late data: refresh once the grid arrives
const wait=setInterval(()=>{if(ready()){clearInterval(wait);paint();strip();renderLegend();if(picked&&!$("info").hidden)showInfo(picked.lat,picked.lon)}},500);
})();
