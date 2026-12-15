// ---------- Phases 1b/1c: emergency responses from the astronaut's current point on the walk
// leak : backup oxygen only (NASA EMU Secondary Oxygen Pack: 30-minute emergency supply). Fastest way home; if that takes
//        longer, the soonest meeting point with a rover driving out from base (slopes under the rover limit).
// storm: dust storms on Mars cannot blow people over (NASA: winds top out near 60 mph in very thin air); the risk is poor
//        visibility. Safest way home under the slope limit at a reduced walking speed (assumption, labelled).
// solar: solar particle storms can arrive with up to about an hour of warning (NASA SOHO method) or much less.
//        Nearby spots where terrain blocks the most sky (computed from the elevation data) vs. getting back to base.
const EMC={sopMin:30,roverPrepMin:10,stormSpeed:.6,spaWarnMin:60};   // sop cited; the other three are assumptions (shown as such)
const EM={scn:"",plan:null,el:0,key:"",gl:[],pov:[]};
function emScnOfQ(q){return !q?"":/leak/i.test(q)?"leak":/dust/i.test(q)?"storm":/solar/i.test(q)?"solar":""}
// time-only Dijkstra on the bubble grid, with predecessors. reverse: cost of walking from each cell TO the source.
function emSearch(G,src,o){const{n,N,cell,Z}=G,t=new Float32Array(N).fill(Infinity),pr=new Int32Array(N).fill(-1),done=new Uint8Array(N);if(src<0)return{t,pr};
 const hp=[],hf=[],push=(k,v)=>{hp.push(k);hf.push(v);let i=hp.length-1;while(i>0){const p=(i-1)>>1;if(hf[p]<=hf[i])break;[hp[p],hp[i]]=[hp[i],hp[p]];[hf[p],hf[i]]=[hf[i],hf[p]];i=p}},
 pop=()=>{const k=hp[0],lk=hp.pop(),lf=hf.pop();if(hp.length){hp[0]=lk;hf[0]=lf;let i=0;for(;;){const l=2*i+1,r=l+1;let m=i;if(l<hp.length&&hf[l]<hf[m])m=l;if(r<hp.length&&hf[r]<hf[m])m=r;if(m===i)break;[hp[m],hp[i]]=[hp[i],hp[m]];[hf[m],hf[i]]=[hf[i],hf[m]];i=m}}return k};
 t[src]=0;push(src,0);
 while(hp.length){const k=pop();if(done[k])continue;done[k]=1;const x=k%n,y=(k/n)|0;
  for(const[dx,dy]of NB){const xx=x+dx,yy=y+dy;if(xx<0||yy<0||xx>=n||yy>=n)continue;const q=yy*n+xx;if(done[q])continue;
   const dk=Math.hypot(dx,dy)*cell,s=(o.reverse?Z[k]-Z[q]:Z[q]-Z[k])/(dk*1000),ang=Math.atan(Math.abs(s))/D2R;
   if((o.rover||o.limit)&&ang>W.slope)continue;
   const v=o.rover?W.rover:speedOf(s,"foot")*(o.k||1),nt=t[k]+dk/v;if(nt<t[q]){t[q]=nt;pr[q]=k;push(q,nt)}}}
 return{t,pr}}
const emChain=(pr,a,stop)=>{const c=[a];let k=a,g=0;while(k!==stop&&pr[k]>=0&&g++<5000){k=pr[k];c.push(k)}return c};
// timed points along a chain of cells (walking forward from first to last)
function emTimed(G,cells,k){const P=[];let tm=0;for(let i=0;i<cells.length;i++){const c=cells[i];if(i){const p=cells[i-1],dk=dist(G.LA[p],G.LO[p],G.LA[c],G.LO[c]),s=(G.Z[c]-G.Z[p])/(Math.max(1e-6,dk)*1000);tm+=dk/(speedOf(s,"foot")*(k||1))*60}P.push({lat:G.LA[c],lon:G.LO[c],tm})}return P}
// fraction of the sky hidden by terrain at a point (mean sine of the horizon angle in 16 directions, out to 800 m)
function emSkyBlock(lat,lon){const z0=elev(lat,lon)+1.7,cs=Math.cos(lat*D2R);let s=0;
 for(let a=0;a<16;a++){const az=a*Math.PI/8,dx=Math.sin(az),dy=Math.cos(az);let h=0;
  for(let d=30;d<=800;d+=d<200?30:60){const la=lat+dy*d/1000/KMD,lo=lon+dx*d/1000/(cs*KMD),e=elev(la,lo);const ang=Math.atan2(e-z0,d);if(ang>h)h=ang}s+=Math.sin(h)}
 return s/16}
function emPlan(scn){const B=BUB.res||(BUB.res=bubCompute());const G=BUB.grid;if(!scn||!G||!W.pts.length)return null;
 const{pos,left}=bubLeft(),a=G.id(pos.lat,pos.lon),b=G.id(G.base.lat,G.base.lon);if(a<0||b<0)return{scn,pos,out:true};
 const leftMin=Math.max(0,(left?left.t:W.suit-W.res)*60);
 if(scn==="leak"){const H=emSearch(G,b,{reverse:true}),tHome=H.t[a]*60,home=emTimed(G,emChain(H.pr,a,b));
  let plan={scn,pos,budget:EMC.sopMin,target:{lat:G.base.lat,lon:G.base.lon,label:"HAB-01"},pts:home,tGoal:tHome,kind:"home",tHome};
  if(tHome>EMC.sopMin){const A=emSearch(G,a,{}),Rv=emSearch(G,b,{rover:true});let best=-1,bt=Infinity;
   for(let k=0;k<G.N;k++){if(!isFinite(A.t[k])||!isFinite(Rv.t[k]))continue;const m=Math.max(A.t[k]*60,Rv.t[k]*60+EMC.roverPrepMin);if(m<bt){bt=m;best=k}}
   if(best>=0&&bt<tHome){plan.kind="pickup";plan.tGoal=bt;plan.pts=emTimed(G,emChain(A.pr,best,a).reverse());plan.tWalk=A.t[best]*60;plan.tRover=Rv.t[best]*60+EMC.roverPrepMin;
    plan.rover=emTimed(G,emChain(Rv.pr,best,b).reverse());plan.target={lat:G.LA[best],lon:G.LO[best],label:"Rover pickup"}}}
  plan.ok=plan.tGoal<=EMC.sopMin;return plan}
 if(scn==="storm"){const H=emSearch(G,b,{reverse:true,limit:true,k:EMC.stormSpeed}),t=H.t[a]*60;const ok=isFinite(t);
  return{scn,pos,kind:"home",budget:leftMin,tGoal:t,ok:ok&&t<=leftMin,pts:ok?emTimed(G,emChain(H.pr,a,b),EMC.stormSpeed):[],target:{lat:G.base.lat,lon:G.base.lon,label:"HAB-01"}}}
 if(scn==="solar"){const H=emSearch(G,b,{reverse:true}),tHome=H.t[a]*60,A=emSearch(G,a,{});
  // candidates: grid cells reachable within the warning time, scored by sky hidden; refine on the 20 m terrain where it exists
  const cand=[];for(let k=0;k<G.N;k++){const tk=A.t[k]*60;if(tk<=EMC.spaWarnMin)cand.push([k,tk])}
  cand.sort((x,y)=>x[1]-y[1]);const lim=cand.slice(0,900);let best=null;
  for(const[k,tk]of lim){const f=emSkyBlock(G.LA[k],G.LO[k]);const sc=f-tk/600;if(!best||sc>best.sc)best={k,tk,f,sc}}
  const here=emSkyBlock(pos.lat,pos.lon);
  const goHome=tHome<=EMC.spaWarnMin&&(!best||tHome<=best.tk+15);
  if(goHome||!best)return{scn,pos,kind:"home",budget:EMC.spaWarnMin,tGoal:tHome,ok:tHome<=EMC.spaWarnMin,pts:emTimed(G,emChain(H.pr,a,b)),target:{lat:G.base.lat,lon:G.base.lon,label:"HAB-01"},here,shelter:best,tHome};
  return{scn,pos,kind:"shelter",budget:EMC.spaWarnMin,tGoal:best.tk,ok:best.tk<=EMC.spaWarnMin,pts:emTimed(G,emChain(A.pr,best.k,a).reverse()),target:{lat:G.LA[best.k],lon:G.LO[best.k],label:"Shelter"},here,shelter:best,tHome}}
 return null}
// ---- drawing on the globe: escape route (red), rover route (cyan dashes), target ring
const emMat={leak:new THREE.LineBasicMaterial({color:0xff4b3a,transparent:true,opacity:.95,depthTest:false}),storm:new THREE.LineBasicMaterial({color:0xf2b84b,transparent:true,opacity:.95,depthTest:false}),
 solar:new THREE.LineBasicMaterial({color:0xff4b3a,transparent:true,opacity:.95,depthTest:false}),rov:new THREE.LineDashedMaterial({color:0x38bdf8,dashSize:.00006,gapSize:.00004,depthTest:false,transparent:true})};
function emGlobe(){EM.gl.forEach(o=>{scene.remove(o);o.geometry.dispose()});EM.gl=[];const P=EM.plan;if(!P||!P.pts||P.pts.length<2)return;
 const line=(pts,m)=>{const g=new THREE.BufferGeometry().setFromPoints(pts.map(p=>posOf(p.lat,p.lon,.00003)));const L=new THREE.Line(g,m);L.renderOrder=9;L.frustumCulled=false;if(m.isLineDashedMaterial)L.computeLineDistances();scene.add(L);EM.gl.push(L)};
 // wide ribbon under the thin line, so the escape route stands out at map zoom (width in km on the ground)
 const rib=(pts,col,wKm,op)=>{const V=pts.map(p=>posOf(p.lat,p.lon,.00003)),pos=[],idx=[],hw=wKm/3389.5/2;
  for(let i=0;i<V.length;i++){const t=V[Math.min(V.length-1,i+1)].clone().sub(V[Math.max(0,i-1)]).normalize(),sd=new THREE.Vector3().crossVectors(t,V[i].clone().normalize()).normalize().multiplyScalar(hw);
   pos.push(...V[i].clone().add(sd).toArray(),...V[i].clone().sub(sd).toArray());if(i){const k=i*2;idx.push(k-2,k-1,k,k-1,k+1,k)}}
  const g=new THREE.BufferGeometry();g.setAttribute("position",new THREE.Float32BufferAttribute(pos,3));g.setIndex(idx);
  const M=new THREE.Mesh(g,new THREE.MeshBasicMaterial({color:col,transparent:true,opacity:op,depthTest:false,depthWrite:false,side:THREE.DoubleSide}));M.renderOrder=8;M.frustumCulled=false;scene.add(M);EM.gl.push(M)};
 rib(P.pts,emMat[P.scn].color,.09,.55);if(P.rover&&P.rover.length>1)rib(P.rover,0x38bdf8,.06,.4);
 line(P.pts,emMat[P.scn]);if(P.rover&&P.rover.length>1)line(P.rover,emMat.rov);
 const c=P.target,ring=[];for(let i=0;i<=32;i++){const a=i/32*Math.PI*2;ring.push({lat:c.lat+Math.sin(a)*.12/KMD,lon:c.lon+Math.cos(a)*.12/(Math.cos(c.lat*D2R)*KMD)})}line(ring,emMat[P.scn])}
// ---- panel in the Marswalk drawer (under the safety bubble)
const fmtM=m=>!isFinite(m)?"no safe way":m<1?"under 1 min":Math.round(m)+" min";
function emPanel(){let box=$("w-em");const host=$("w-bub");if(!host)return;if(!box){box=document.createElement("div");box.id="w-em";host.appendChild(box)}
 const P=EM.plan;if(!EM.scn||!P){box.hidden=true;box.innerHTML="";return}box.hidden=false;
 const head={leak:"Suit leak drill",storm:"Dust storm drill",solar:"Solar storm drill"}[P.scn];
 if(P.out){box.innerHTML=`<div class="em-box ${P.scn}"><b>${head}</b><p>Too far from base for the model's area.</p></div>`;return}
 let body="";
 if(P.scn==="leak"){body=`<p><b>Backup oxygen: ${EMC.sopMin} min</b> (NASA suit's secondary oxygen pack). Fastest walk home from here: <b>${fmtM(P.tHome)}</b>.</p>`+
   (P.kind==="pickup"?`<p>Too far to walk back. <b>Meet the rover</b>: you walk ${fmtM(P.tWalk)}, the rover needs ${fmtM(P.tRover)} (incl. ${EMC.roverPrepMin} min to get going, assumed) on slopes under ${W.slope}°.</p>`:"")+
   `<p class="verdict ${P.ok?"go":"bad nogo"}"><b>${P.ok?"Survivable":"Not survivable"}</b> ${P.ok?`with ${fmtM(EMC.sopMin-P.tGoal)} of backup oxygen to spare.`:`: help arrives ${fmtM(P.tGoal-EMC.sopMin)} after the backup oxygen runs out. Plan the walk so a leak here stays survivable (shorter, or with a rover).`}</p>`}
 if(P.scn==="storm")body=`<p>Mars dust storms can't blow you over (the air is about 1% as dense as Earth's), but you can't see far. Safest way home under your ${W.slope}° slope limit, walking at ${Math.round(EMC.stormSpeed*100)}% speed (assumed for low visibility): <b>${fmtM(P.tGoal)}</b>.</p>`+
   `<p class="verdict ${P.ok?"go":"bad nogo"}"><b>${P.ok?"Get home with suit time to spare":"Not enough suit time"}</b>: ${fmtM(P.budget)} left before the reserve.</p>`;
 if(P.scn==="solar")body=`<p>Solar particle storms can arrive with up to about an hour of warning, sometimes much less. Terrain here hides <b>${Math.round((P.here||0)*100)}%</b> of the sky.</p>`+
   (P.kind==="shelter"?`<p>Base is ${fmtM(P.tHome)} away. Nearest good shelter: <b>${fmtM(P.tGoal)}</b> away, hides <b>${Math.round(P.shelter.f*100)}%</b> of the sky.</p>`:`<p>Head for base: <b>${fmtM(P.tGoal)}</b>${P.shelter?` (best terrain shelter nearby hides only ${Math.round(P.shelter.f*100)}% of the sky)`:""}.</p>`)+
   `<p class="verdict ${P.ok?"go":"bad nogo"}"><b>${P.ok?"Reachable within an hour":"More than an hour away"}</b></p>`;
 box.innerHTML=`<div class="em-box ${P.scn}"><b class="em-h">${head} <span class="simtag">SIMULATED</span></b>${body}
  <p class="note"><span class="simtag">MODEL</span> Fastest route on the planner's terrain grid from where the astronaut is on the walk (move the slider). ${P.scn==="solar"?"Sky hidden = average of the terrain horizon in 16 directions out to 800 m; how much dose it saves is not modelled.":P.scn==="leak"?"Backup oxygen time: NASA EMU fact sheet. Rover start-up time is an assumption.":"Storm walking speed is an assumption."}</p>
  <button type="button" class="btn-primary em-go">Walk it in the helmet view</button></div>`;
 box.querySelector(".em-go").onclick=()=>{EM.el=0;hudSet(true);setTimeout(()=>{if(window._pov){window._pov.scn=EM.scn;const s=document.querySelector(".pv-scn");if(s)s.value=EM.scn}},50)}}
function emUpdate(force){const scn=EM.scn;if(!scn){EM.plan=null;emGlobe();emPanel();return}
 const key=[scn,BUB.key,BUB.tMin,W.slope,W.rover].join("|");if(!force&&key===EM.key&&EM.plan)return;EM.key=key;
 try{EM.plan=emPlan(scn)}catch(e){EM.plan=null}EM.el=0;emGlobe();emPanel()}
function emSet(scn){if(scn===EM.scn)return;EM.scn=scn;EM.el=0;EM.key="";emUpdate(true);if(window._pov)window._pov.scn=scn}
// keep in step with the header Simulate menu and with the drawer's walk slider
document.addEventListener("click",e=>{const b=e.target.closest&&e.target.closest(".simseg button[data-q]");if(b)setTimeout(()=>emSet(emScnOfQ(b.dataset.q)),0)},true);
const _bubRefreshEm=bubRefresh;bubRefresh=function(){_bubRefreshEm();if(EM.scn&&!(HUD.on&&HUD.play&&EM.el>0))emUpdate(false);else emPanel()};
// helmet view: while a drill is on, Walk follows the escape route and the clock counts the drill's minutes
const _hudPoseEm=hudPose;hudPose=function(){const P=EM.plan;if(HUD.on&&EM.scn&&P&&P.pts&&P.pts.length>1){const T=EM.el;let i=0;while(i<P.pts.length-2&&P.pts[i+1].tm<=T)i++;
  const a=P.pts[i],b=P.pts[i+1],f=Math.max(0,Math.min(1,(T-a.tm)/Math.max(1e-6,b.tm-a.tm)));const c=P.pts[Math.min(P.pts.length-1,i+2)];
  return{lat:a.lat+(b.lat-a.lat)*f,lon:a.lon+(b.lon-a.lon)*f,next:f>.7?c:b}}return _hudPoseEm()};
const _hudTickEm=hudTick;hudTick=function(now){const P=EM.plan;if(EM.scn&&P&&P.pts&&P.pts.length>1){if(!HUD.play||!HUD.on)return;if(!HUD.lastT)HUD.lastT=now;const dt=(now-HUD.lastT)/1000;HUD.lastT=now;
  const end=P.pts[P.pts.length-1].tm;EM.el=Math.min(end,EM.el+dt*HUD.speed);if(EM.el>=end){HUD.play=false;return}requestAnimationFrame(hudTick);return}return _hudTickEm(now)};
window._em=EM;window._emSet=emSet;
