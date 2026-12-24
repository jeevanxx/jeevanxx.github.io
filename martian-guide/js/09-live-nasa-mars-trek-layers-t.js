// ===== Live NASA Mars Trek layers: tiles streamed on demand and draped over the 3D terrain =====
(function(){
const TREK_BASE="https://trek.nasa.gov/tiles/Mars/EQ/",TREK_TILE=(L,z,r,c,ext)=>`${TREK_BASE}${L}/1.0.0/default/default028mm/${z}/${r}/${c}.${ext}`;
// each entry verified against its WMTSCapabilities.xml (format, deepest zoom, coverage)
const TREK=[
 {id:"ctx",name:"CTX global mosaic",sub:"MRO CTX · about 5 m",url:(z,r,c)=>`https://astro.arcgis.com/arcgis/rest/services/OnMars/CTX1/MapServer/tile/${z}/${r}/${c}`,ts:512,z:12,credit:"NASA/JPL/MSSS/Caltech Murray Lab/Esri (beta01 mosaic, listed in Mars Trek)"},
 {id:"hrsc",name:"MOLA + HRSC colour relief",sub:"MGS MOLA + Mars Express HRSC · 200 m",L:"Mars_MOLA_blend200ppx_HRSC_ClrShade_clon0dd_200mpp_lzw",ext:"jpg",z:8,credit:"MOLA: NASA/GSFC · HRSC: ESA/DLR/FU Berlin · blend: USGS"},
 {id:"vik",name:"Viking colour mosaic",sub:"Viking Orbiters · 232 m",L:"Mars_Viking_MDIM21_ClrMosaic_global_232m",ext:"jpg",z:7,credit:"NASA Viking Orbiter imagery, MDIM 2.1 mosaic by USGS"},
 {id:"thd",name:"THEMIS infrared, day",sub:"Mars Odyssey THEMIS · 100 m",L:"THEMIS_DayIR_ControlledMosaics_100m_v2_oct2018",ext:"png",z:9,bbox:[-180,-65,180,65],credit:"NASA/JPL-Caltech/Arizona State University"},
 {id:"thn",name:"THEMIS infrared, night",sub:"Mars Odyssey THEMIS · 100 m",L:"THEMIS_NightIR_ControlledMosaics_100m_v2_oct2018",ext:"png",z:9,bbox:[-180,-65,180,65],credit:"NASA/JPL-Caltech/Arizona State University"},
 {id:"jhr",name:"HiRISE Jezero, 25 cm",sub:"MRO HiRISE · close-up only",L:"JEZ_hirise_soc_006_orthoMosaic_25cm_Eqc_latTs0_lon0_first_dd",ext:"png",z:17,bbox:[77.2229331,18.3067994,77.583964,18.669315],local:true,go:[18.44,77.45,.006,55,300],credit:"NASA/JPL-Caltech/University of Arizona"},
 {id:"ghr",name:"HiRISE Curiosity site",sub:"MRO HiRISE · close-up only",L:"curiosity_hirise_mosaic",ext:"png",z:16,bbox:[137.1224669,-4.9254743,137.7298129,-4.2489588],local:true,go:[-4.62,137.42,.008,55,200],credit:"NASA/JPL-Caltech/University of Arizona"}];
let T=null,errs=0,okTiles=0;const url=(t,z,r,c)=>t.url?t.url(z,r,c):TREK_TILE(t.L,z,r,c,t.ext),TS=t=>t.ts||256;
const st={el:null};
// global texture for far views: Trek zoom-2 tiles painted over the built-in Viking map
function globalTex(t){const cv=document.createElement("canvas");cv.width=2048;cv.height=1024;const x=cv.getContext("2d");const vb=BASE.viking&&BASE.viking.tex&&BASE.viking.tex.image;if(vb)try{x.drawImage(vb,0,0,2048,1024)}catch(e){}
 const tex=new THREE.CanvasTexture(cv);tex.anisotropy=renderer.capabilities.getMaxAnisotropy();
 const g=2,ts=TS(t),n=2**g; // zoom 2 for every layer: the Esri CTX service returns errors for some zoom-1 tiles
 if(!t.local)for(let r=0;r<n;r++)for(let c=0;c<2*n;c++){const im=new Image();im.crossOrigin="anonymous";im.onload=()=>{x.drawImage(im,c*ts*2048/(2*n*ts),r*ts*1024/(n*ts),2048/(2*n),1024/n);tex.needsUpdate=true;okTiles++;stat()};im.onerror=()=>{errs++;stat()};im.src=url(t,g,r,c)}
 return{tex,ready:true,keep:true,t:0}}
// close-up patch: tiles for the area around the camera, re-requested as you move
const pMat=new THREE.ShaderMaterial({uniforms:{tint:{value:0},base:{value:blank},map:{value:blank},rect:{value:new THREE.Vector4(0,0,1,1)},ov:SH.ov,ovOn:SH.ovOn,haze:SH.haze},vertexShader:VS.replace("vD=-mv.z;","mv.xyz*=.97;vD=-mv.z;"),
 fragmentShader:FS.replace("uniform sampler2D map;","uniform sampler2D map;uniform float tint;uniform sampler2D base;").replace("vec3 c=texture2D(map,l).rgb;","vec4 t4=texture2D(map,l);if(t4.a<.5||l.x<0.||l.y<0.||l.x>1.||l.y>1.)discard;vec3 c=t4.rgb;if(tint>.5){vec3 b=texture2D(base,vG).rgb;float L=dot(c,vec3(.299,.587,.114));if(L<.012)discard;float Lb=max(dot(b,vec3(.299,.587,.114)),.04);vec3 ch=mix(vec3(1.22,.94,.80),clamp(b/Lb,vec3(.7),vec3(1.45)),.35);c=clamp(ch*(.06+.92*L),0.,1.);float e=smoothstep(0.,.1,min(min(l.x,1.-l.x),min(l.y,1.-l.y)));c=mix(b,c,e);}"),polygonOffset:true,polygonOffsetFactor:-6,polygonOffsetUnits:-24});
const patch={mesh:new THREE.Mesh(new THREE.BufferGeometry(),pMat),key:"",gen:0,z:0,n:0,box:null};patch.mesh.visible=false;patch.mesh.renderOrder=3;scene.add(patch.mesh);
function wantPatch(){if(!T)return null;const altKm=altCam()*RM;if(altKm>1400)return null;
 const ts=TS(T),mppWant=Math.max(.3,altKm*1000*2*Math.tan(camera.fov*D2R/2)/Math.max(400,host.clientHeight)*.8*(1+1.2*Math.sin(Math.min(1.2,CAM.tilt||0))));
 let z=Math.max(2,Math.min(T.z,Math.ceil(Math.log2(180*RM*D2R*1000/(ts*mppWant)))));const big=host.clientWidth>760&&renderer.capabilities.maxTextureSize>=4096,px=Math.min(big?4096:3072,1.7*Math.max(host.clientWidth,host.clientHeight)*(1+.5*Math.sin(Math.min(1.2,CAM.tilt||0)))),k=Math.max(3,Math.ceil(px/ts)+1),d=180/2**z;
 const F=focusLL(),ahead=spinning?Math.floor(k/4):0; // spinning turns the globe eastward, so load more of the ground that is coming into view
 const cc=Math.floor((wrapLon(F.lon)+180)/d)+ahead,rc=Math.floor((90-F.lat)/d);let c0=cc-Math.floor((k-1)/2),c1=c0+k-1,r0=Math.max(0,rc-Math.floor((k-1)/2)),r1=Math.min(2**z-1,r0+k-1);
 if(T.bbox){c0=Math.max(c0,Math.floor((T.bbox[0]+180)/d));c1=Math.min(c1,Math.floor((T.bbox[2]+180-1e-9)/d));r0=Math.max(r0,Math.floor((90-T.bbox[3])/d));r1=Math.min(r1,Math.floor((90-T.bbox[1]-1e-9)/d));if(c0>c1||r0>r1)return null}
 c0=Math.max(0,c0);c1=Math.min(2**(z+1)-1,c1);
 return{t:T,z,c0,c1,r0,r1,ts,box:[-180+c0*d,90-(r1+1)*d,-180+(c1+1)*d,90-r0*d],key:[T.id,z,c0,c1,r0,r1].join(",")}}
// in a tilted 3D view, aim the sharp area between the look-at point and the upper middle of the screen (towards the horizon)
const fRay=new THREE.Raycaster(),fSph=new THREE.Sphere(new THREE.Vector3(),1),fHit=new THREE.Vector3();
function focusLL(){const C={lat:CAM.lat,lon:CAM.lon};if((CAM.tilt||0)<.2)return C;fSph.radius=radiusAt(CAM.lat,CAM.lon);if(camera.position.length()<=fSph.radius*1.000001)return C;
 fRay.setFromCamera({x:0,y:.45},camera);if(!fRay.ray.intersectSphere(fSph,fHit))return C;const t=dirOf(CAM.lat,CAM.lon,new THREE.Vector3());fHit.normalize();
 if(t.angleTo(fHit)>Math.max(.002,4*altCam()))return C; // a far-off hit means we missed the nearby ground: stay on the look-at point
 return latLonOf(t.add(fHit).normalize())}
// load while moving: at most one tile request round every ~0.3 s, always for the newest view (it used to wait for the camera to stop, which never happens while spinning)
let pendingKey="",timer=0,lastLoad=0;
function resetPending(){clearTimeout(timer);timer=0;pendingKey=""}
function updatePatch(){const P=wantPatch();if(!P){patch.mesh.visible=false;patch.key="";resetPending();stat();return}if(P.key===patch.key||P.key===pendingKey||timer||flight)return; // during a fly-to the in-between zoom levels would be thrown away on arrival, so wait for the landing
 const src=P.t;timer=setTimeout(()=>{timer=0;if(src!==(T||AUTO))return;const keep=T;T=src;let Q;try{Q=wantPatch()}finally{T=keep}if(!Q||Q.key===patch.key)return;lastLoad=Date.now();pendingKey=Q.key;loadPatch(Q)},Math.max(60,300-(Date.now()-lastLoad)))}
const TC=new Map(),TCMAX=host.clientWidth>760?110:60,INF=new Map();
const BAD=new Map();
function getTile(t,z,r,c,cb){const k=t.id+"/"+z+"/"+r+"/"+c,hit=TC.get(k);if(hit){TC.delete(k);TC.set(k,hit);cb(hit);return}if(BAD.has(k)&&Date.now()-BAD.get(k)<60000){cb(null);return}
 let f=INF.get(k);if(!f){const im=new Image();im.crossOrigin="anonymous";f={im,cbs:[]};INF.set(k,f);
  im.onload=()=>{INF.delete(k);TC.set(k,im);while(TC.size>TCMAX)TC.delete(TC.keys().next().value);const a=f.cbs;f.cbs=[];a.forEach(fn=>fn(im))};
  im.onerror=()=>{INF.delete(k);BAD.set(k,Date.now());const a=f.cbs;f.cbs=[];a.forEach(fn=>fn(null))};im.src=url(t,z,r,c)}
 f.cbs.push(cb)}
function loadPatch(P){const gen=++patch.gen,cols=P.c1-P.c0+1,rows=P.r1-P.r0+1,cv=document.createElement("canvas"),ts=P.ts;cv.width=cols*ts;cv.height=rows*ts;const x=cv.getContext("2d"),tex=new THREE.CanvasTexture(cv);tex.anisotropy=renderer.capabilities.getMaxAnisotropy();tex.wrapS=tex.wrapT=THREE.ClampToEdgeWrapping;
 // speed: stop tile downloads the old view still had waiting, so the new view's tiles start right away
 const tid=(P.t||T).id,need=new Set();for(let r=P.r0;r<=P.r1;r++)for(let c=P.c0;c<=P.c1;c++)need.add(tid+"/"+P.z+"/"+r+"/"+c);if(P.z-2>=2)for(let r=Math.floor(P.r0/4);r<=Math.floor(P.r1/4);r++)for(let c=Math.floor(P.c0/4);c<=Math.floor(P.c1/4);c++)need.add(tid+"/"+(P.z-2)+"/"+r+"/"+c);
 INF.forEach((f,k)=>{if(!need.has(k)){f.im.onload=f.im.onerror=null;f.im.src="";INF.delete(k)}});
 const[w,s,e,n]=P.box;let shown=false;
 // speed: start from what is already on screen. Copy the old close-up (same layer) into the new canvas, so it never goes blank while sharper tiles arrive
 const old=pMat.uniforms.map.value,ob=patch.box,same=patch.key&&patch.key.split(",")[0]===(P.t||T).id;
 if(same&&ob&&old!==blank&&old.image&&patch.mesh.visible){const[ow,os,oe,on]=ob;if(ow<e&&oe>w&&os<n&&on>s)try{x.drawImage(old.image,(ow-w)/(e-w)*cv.width,(n-on)/(n-s)*cv.height,(oe-ow)/(e-w)*cv.width,(on-os)/(n-s)*cv.height);shown=true}catch(err){}}
 const show=()=>{const segs=Math.min(220,Math.max(48,Math.round(80*Math.max(cols,rows)/4)));
  if(patch.mesh.geometry)patch.mesh.geometry.dispose();patch.mesh.geometry=buildGeo(w,e,s,n,segs,segs,Math.max(.0005,(e-w)/segs/2),false);
  if(pMat.uniforms.map.value!==blank&&pMat.uniforms.map.value!==tex)pMat.uniforms.map.value.dispose();pMat.uniforms.map.value=tex;pMat.uniforms.rect.value.set((w+180)/360,(s+90)/180,(e-w)/360,(n-s)/180);patch.mesh.visible=true;patch.key=P.key;patch.z=P.z;patch.box=P.box};
 if(shown)show();
 let left=cols*rows,got=0;const done=()=>{if(gen!==patch.gen)return;patch.n=got;if(--left>0){if(got%4===0)stat("Loaded "+got+" of "+cols*rows+" tiles from Mars Trek…");return}pendingKey="";stat()};
 // speed: request the tiles nearest the centre of the view first, so what you look at sharpens first
 const cc=Math.floor((wrapLon(CAM.lon)+180)/(180/2**P.z)),rc=Math.floor((90-CAM.lat)/(180/2**P.z)),list=[];
 for(let r=P.r0;r<=P.r1;r++)for(let c=P.c0;c<=P.c1;c++)list.push([r,c]);list.sort((a,b)=>Math.hypot(a[0]-rc,a[1]-cc)-Math.hypot(b[0]-rc,b[1]-cc));
 // speed: first a quick, softer preview from 2 zoom levels up (1 tile there covers 4x4 sharp tiles), drawn underneath so sharp tiles always stay on top.
 // Fresh CTX tiles can take seconds each from Esri, so a handful of preview tiles shows the area long before all sharp tiles arrive.
 if(P.z-2>=2){const zc=P.z-2,f=4,src=P.t||T;for(let r=Math.floor(P.r0/f);r<=Math.floor(P.r1/f);r++)for(let c=Math.floor(P.c0/f);c<=Math.floor(P.c1/f);c++)
  getTile(src,zc,r,c,im=>{if(gen!==patch.gen||!im)return;x.save();x.globalCompositeOperation="destination-over";x.drawImage(im,(c*f-P.c0)*ts,(r*f-P.r0)*ts,f*ts,f*ts);x.restore();tex.needsUpdate=true;if(!shown){shown=true;show()}})}
 // speed: show the close-up as soon as its first tile lands, then sharpen tile by tile (it used to wait for every tile)
 for(const[r,c]of list)getTile(P.t||T,P.z,r,c,im=>{if(gen!==patch.gen)return;if(!im){errs++;done();return}x.drawImage(im,(c-P.c0)*ts,(r-P.r0)*ts);tex.needsUpdate=true;got++;okTiles++;if(!shown){shown=true;show()}done()});
 if(left>0)stat("Loading "+left+" of "+cols*rows+" tiles from Mars Trek…")}
function rebuildPatch(){if(patch.box&&patch.mesh.visible){const[w,s,e,n]=patch.box;const segs=patch.mesh.geometry.parameters?100:Math.round(Math.sqrt(patch.mesh.geometry.attributes.position.count))-1;patch.mesh.geometry.dispose();patch.mesh.geometry=buildGeo(w,e,s,n,segs,segs,Math.max(.0005,(e-w)/segs/2),false)}}
let failMsg="";function stat(msg){const el=$("tk-stat");if(!el)return;if(!T){el.innerHTML=failMsg;return}
 if(msg){el.textContent=msg;return}
 if(errs>=3&&okTiles===0){const name=T.name;failMsg=`<span style="color:var(--warn)">Couldn't reach Mars Trek for “${name}”, so the built-in map is back on. Check your connection and try again.</span>`;selectTrek(null);return}
 const mpp=patch.mesh.visible?Math.round(180/2**patch.z/TS(T)*RM*D2R*1000):null;
 el.textContent=patch.mesh.visible?`Streaming ${patch.n} tiles at zoom ${patch.z} (about ${mpp<1000?mpp+" m":(mpp/1000).toFixed(1)+" km"} per pixel)`:T.local?"Fly to the area to stream this layer (it only covers a close-up).":"Zoom in to stream sharper tiles."}
function selectTrek(id){patch.mesh.scale.setScalar(1);if(id)failMsg="";T=TREK.find(t=>t.id===id)||null;errs=0;okTiles=0;patch.key="";resetPending();patch.mesh.visible=false;
 document.querySelectorAll("[data-trek]").forEach(b=>b.setAttribute("aria-pressed",b.dataset.trek===id));
 if(!T){if(layer==="trek")setLayer("viking");return}
 BASE.trek=T.local?BASE.viking:globalTex(T);setLayer("trek");needLOD=true;stat();if(T.local&&T.go){flyTo(...T.go)}}
window.selectTrek=selectTrek;
document.addEventListener("change",e=>{if(e.target&&e.target.id==="t-auto"){autoDetail=e.target.checked;needLOD=true}});
// Sharper imagery when zoomed: with the built-in photo map on, stream NASA Mars Trek tiles around the view automatically
// (Viking colour mosaic, 232 m, from about 1,400 km up). For even sharper black-and-white CTX (5 m), pick it in Layers. Close-up areas keep their own imagery.
let AUTO=null,autoDetail=true;
function autoText(){if(!AUTO)return"Imagery: NASA Viking colour mosaic, MRO CTX close-ups, MRO HiRISE at Jezero";const s={ctx:"MRO CTX about 5 m per pixel, coloured with the Viking mosaic (NASA/JPL/MSSS/Caltech Murray Lab, via Esri)",ghr:"MRO HiRISE under 1 m per pixel at the Curiosity site, coloured with the Viking mosaic (NASA/JPL/University of Arizona, via NASA Mars Trek)",vik:"Viking MDIM 2.1 detail (NASA/USGS, via NASA Mars Trek)"}[AUTO.id]||AUTO.name;return"Imagery: NASA Viking colour mosaic + live "+s}
function autoPatch(){if(layer!=="viking"||T){AUTO=null;return}
 const altKm=altCam()*RM,inHot=hotAt(CAM.lat,CAM.lon),jb=(TREK.find(t=>t.id==="jhr")||{}).bbox,inHi=jb&&CAM.lon>=jb[0]&&CAM.lon<=jb[2]&&CAM.lat>=jb[1]&&CAM.lat<=jb[3],
  gb=(TREK.find(t=>t.id==="ghr")||{}).bbox,inGh=gb&&CAM.lon>=gb[0]&&CAM.lon<=gb[2]&&CAM.lat>=gb[1]&&CAM.lat<=gb[3];
 const want=!autoDetail||altKm>=1400||inHi?null:inHot?(inGh&&altKm<25?"ghr":altKm<40?"ctx":null):(altKm<700?"ctx":"vik");
 if(!want){if(AUTO){AUTO=null;patch.mesh.visible=false;patch.key="";resetPending();$("st-src").textContent=autoText()}return}
 if(!AUTO||AUTO.id!==want){AUTO=TREK.find(t=>t.id===want);patch.key="";resetPending();errs=0;okTiles=0;$("st-src").textContent=autoText()}
 T=AUTO;{const vt=BASE.viking&&BASE.viking.tex;const ok=(AUTO.id==="ctx"||AUTO.id==="ghr")&&vt;pMat.uniforms.tint.value=ok?1:0;if(ok)pMat.uniforms.base.value=vt}patch.mesh.scale.setScalar(1+Math.min(.0005,Math.max(.00002,altKm/RM*.01)));try{updatePatch()}finally{T=null} // lifted ~1.7 km so the coarser globe surface never pokes through
 if(patch.key&&patch.key.startsWith(AUTO.id+","))patch.mesh.visible=true}
// loading chip: visible whenever sharp imagery or detail textures are still on their way
{const chip=document.createElement("div");chip.id="sharp-load";chip.setAttribute("role","status");chip.hidden=true;chip.innerHTML='<i></i><span>Loading sharp imagery…</span>';document.querySelector(".atlas").appendChild(chip);
 let since=0;setInterval(()=>{const busy=!!pendingKey||pending>0;if(busy&&!since)since=Date.now();if(!busy)since=0;
  chip.hidden=!(busy&&Date.now()-since>350);if(!chip.hidden)chip.lastChild.textContent=AUTO&&pendingKey?`Loading sharp ${AUTO.id==="ghr"?"HiRISE":AUTO.id==="ctx"?"CTX":"Viking"} imagery…`:"Loading detail…"},250)}
// hooks: LOD, terrain rebuild, base-layer switch
pMat.polygonOffset=true;pMat.polygonOffsetFactor=-6;pMat.polygonOffsetUnits=-6;
const baseLOD2=updateLOD;updateLOD=function(){baseLOD2();if(layer==="trek"){pMat.uniforms.tint.value=0;patch.mesh.scale.setScalar(1);updatePatch()}else{patch.mesh.visible=false;autoPatch()}};
const baseRT2=rebuildTerrain;rebuildTerrain=function(){baseRT2();rebuildPatch()};
const baseSL=setLayer;setLayer=function(l){baseSL(l);if(l!=="trek"){T=null;patch.mesh.visible=false;document.querySelectorAll("[data-trek]").forEach(b=>b.setAttribute("aria-pressed","false"));stat()}
 else if(T)$("st-src").textContent=`Imagery: ${T.name} · ${T.credit} · via NASA Mars Trek`};
// panel UI
const seg=document.querySelector('#layers .seg.three');
seg.insertAdjacentHTML("afterend",`<h3>Live from NASA Mars Trek</h3><div class="trek">${TREK.map(t=>`<button data-trek="${t.id}" aria-pressed="false"><b>${t.name}</b><small>${t.sub}</small></button>`).join("")}</div><p class="srcmini" id="tk-stat"></p>`);
document.querySelectorAll("[data-trek]").forEach(b=>b.onclick=()=>selectTrek(b.getAttribute("aria-pressed")==="true"?null:b.dataset.trek));
document.querySelector("#about-src .src").insertAdjacentHTML("beforeend",`<li><a href="https://trek.nasa.gov/mars/" target="_blank" rel="noopener">NASA Mars Trek</a> live tile service (WMTS): ${TREK.map(t=>`${t.name} (${t.credit})`).join("; ")}. CTX mosaic: free use with credit to NASA/JPL/MSSS/The Murray Lab.</li>`);
})();
