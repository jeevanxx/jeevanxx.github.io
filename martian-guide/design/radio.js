// <radio>
// ---------- Phase 3a: radio dead zones. Straight line of sight between the habitat's antenna and the astronaut's suit
// antenna, over the real elevation data and the curve of Mars (mean radius 3,389.5 km). Where the ground rises above
// that line the signal has to bend over it (diffraction). Loss from the highest obstacle uses the single knife-edge
// approximation of ITU-R P.526: J(v) = 6.9 + 20 log10( sqrt((v-0.1)^2+1) + v - 0.1 ) dB for v > -0.78.
// Radio: UHF near 401 MHz (what Mars rovers use to reach orbiters). A spot is a dead zone when the obstacle costs more than
// RAD.margin dB (assumed spare link margin). Other assumptions: mast height (user choice), suit antenna 2 m, no relay.
const RAD={on:true,mast:10,suit:2,fMHz:401,margin:20,key:"",G:null,blk:null,res:null,mesh:null,line:null};
const RAD_LAMBDA=299792458/(RAD.fMHz*1e6); // wavelength in metres (about 0.75 m)
const radJ=v=>v<=-.78?0:6.9+20*Math.log10(Math.sqrt((v-.1)*(v-.1)+1)+v-.1);
const RAD_R=RM*1000; // Mars mean radius in metres
const radU={wid:{value:.0001}};
const radRibMat=new THREE.ShaderMaterial({uniforms:radU,transparent:true,depthTest:false,
 vertexShader:`attribute vec3 sdir;attribute float side;varying float vS;uniform float wid;void main(){vS=side;gl_Position=projectionMatrix*modelViewMatrix*vec4(position+sdir*side*wid,1.);}`,
 fragmentShader:`varying float vS;void main(){float e=1.-smoothstep(.5,1.,abs(vS));gl_FragColor=vec4(vec3(.98,.45,.36),.95*e+.1);}`});
const radFillMat=new THREE.MeshBasicMaterial({color:0x8B5CF6,transparent:true,opacity:.26,depthTest:false,depthWrite:false,side:THREE.DoubleSide});
// height of the ground at a fractional grid position (bilinear), metres
function radZ(G,x,y){const n=G.n,i=Math.max(0,Math.min(n-2,Math.floor(x))),j=Math.max(0,Math.min(n-2,Math.floor(y))),fx=Math.min(1,Math.max(0,x-i)),fy=Math.min(1,Math.max(0,y-j)),Z=G.Z,k=j*n+i;
 return(Z[k]*(1-fx)+Z[k+1]*fx)*(1-fy)+(Z[k+n]*(1-fx)+Z[k+n+1]*fx)*fy}
// is the straight line from the antenna (grid point bx,by) to a receiver at (x,y) clear of the ground?
// heights are taken relative to the flat plane touching Mars at the habitat: a point d metres away sits d²/2R lower.
function radClear(G,bx,by,x,y){const cellM=G.cell*1000,dx=x-bx,dy=y-by,D=Math.hypot(dx,dy)*cellM;if(D<1)return true;
 const z0=radZ(G,bx,by)+RAD.mast,z1=radZ(G,x,y)+RAD.suit-D*D/(2*RAD_R),steps=Math.ceil(Math.max(Math.abs(dx),Math.abs(dy))*1.5);let vmax=-9;
 for(let s=1;s<steps;s++){const t=s/steps,d=t*D,g=radZ(G,bx+dx*t,by+dy*t)-d*d/(2*RAD_R),h=g-(z0+(z1-z0)*t); // h: how far the ground pokes above the straight line
  const v=h*Math.sqrt(2*D/(RAD_LAMBDA*d*(D-d)));if(v>vmax)vmax=v}
 return radJ(vmax)<=RAD.margin}
function radGrid(){const base=W.pts[0];if(!base)return null;
 if(BUB.grid&&BUB.key&&BUB.grid.base===base)return BUB.grid; // same grid as the safety bubble when it is ready
 const k=[base.lat,base.lon,W.mode,W.pace,W.rover,W.suit,W.res,exag].join(",");if(RAD.G&&RAD.gk===k)return RAD.G;RAD.G=bubGrid(base);RAD.gk=k;return RAD.G}
function radCompute(){const t0=performance.now(),G=radGrid();if(!G)return null;const n=G.n,c=(n-1)/2,key=G.base.lat+","+G.base.lon+","+RAD.mast+","+exag+","+G.cell;
 if(RAD.key!==key||!RAD.blk){const B=new Uint8Array(G.N);for(let j=0;j<n;j++)for(let i=0;i<n;i++)B[j*n+i]=radClear(G,c,c,i,j)?0:1;RAD.blk=B;RAD.key=key}
 let blocked=0;for(let k=0;k<G.N;k++)blocked+=RAD.blk[k];
 // along the planned route: time without direct contact and the longest single gap
 let tBlk=0,gap=0,gapMax=0,gapAt=null,cur0=null;const segs=[];const S=R&&R.S&&R.S.length>1?R.S:null;
 if(S){const toXY=p=>{const cs=Math.cos(G.base.lat*D2R);return{x:(wrapLon(p.lon-G.base.lon)*cs*KMD+G.Rk)/G.cell,y:((p.lat-G.base.lat)*KMD+G.Rk)/G.cell}};
  let prevB=null;for(let k=0;k<S.length;k++){const q=toXY(S[k]),inside=q.x>=0&&q.y>=0&&q.x<=n-1&&q.y<=n-1,b=inside?!radClear(G,c,c,q.x,q.y):true;S[k].radio=!b;
   if(k){const dt=S[k].t-S[k-1].t;if(b&&prevB){tBlk+=dt;gap+=dt;if(gap>gapMax){gapMax=gap;gapAt=cur0}segs.push(S[k-1],S[k])}else if(b){cur0=S[k];gap=0}else gap=0}else if(b)cur0=S[k];prevB=b}}
 const tot=S?S[S.length-1].t:0;
 return{G,blockedPct:100*blocked/G.N,tBlk,tot,gapMax,gapAt,segs,ms:performance.now()-t0}}
function radRibbon(pts,h){const ps=[],sd=[],sg=[],ix=[],dv=new THREE.Vector3(),sv=new THREE.Vector3();
 for(let s=0;s+1<pts.length;s+=2){const p1=posOf(pts[s].lat,pts[s].lon,h),p2=posOf(pts[s+1].lat,pts[s+1].lon,h);dv.subVectors(p2,p1);if(dv.lengthSq()<1e-20)continue;sv.crossVectors(dv,p1).normalize();const b0=ps.length/3;
  for(const p of[p1,p2])for(const g of[-1,1]){ps.push(p.x,p.y,p.z);sd.push(sv.x,sv.y,sv.z);sg.push(g)}ix.push(b0,b0+1,b0+2,b0+1,b0+3,b0+2)}
 if(!ix.length)return null;const g=new THREE.BufferGeometry();g.setAttribute("position",new THREE.Float32BufferAttribute(ps,3));g.setAttribute("sdir",new THREE.Float32BufferAttribute(sd,3));g.setAttribute("side",new THREE.Float32BufferAttribute(sg,1));g.setIndex(ix);
 const m=new THREE.Mesh(g,radRibMat);m.renderOrder=6;m.frustumCulled=false;return m}
function radDraw(X){for(const o of[RAD.mesh,RAD.line])if(o){scene.remove(o);o.geometry.dispose()}RAD.mesh=RAD.line=null;if(!X)return;
 const{G}=X,n=G.n,B=RAD.blk,h=.00002,pos=[],idx=[],vi=new Int32Array(G.N).fill(-1),V=k=>{if(vi[k]<0){const p=posOf(G.LA[k],G.LO[k],h);vi[k]=pos.length/3;pos.push(p.x,p.y,p.z)}return vi[k]};
 for(let j=0;j<n-1;j++)for(let i=0;i<n-1;i++){const a=j*n+i,b=a+1,c=a+n,d=c+1;if(B[a]&&B[b]&&B[c]&&B[d]){const A=V(a),Bb=V(b),C=V(c),D=V(d);idx.push(A,Bb,D,A,D,C)}}
 if(idx.length){const g=new THREE.BufferGeometry();g.setAttribute("position",new THREE.Float32BufferAttribute(pos,3));g.setIndex(idx);RAD.mesh=new THREE.Mesh(g,radFillMat);RAD.mesh.renderOrder=3;RAD.mesh.frustumCulled=false;scene.add(RAD.mesh)}
 RAD.line=radRibbon(X.segs,.000032);if(RAD.line)scene.add(RAD.line)}
function radPanel(X){const box=$("w-radio");if(!box)return;if(!W.pts.length){box.hidden=true;return}box.hidden=false;$("r-on").checked=RAD.on;$("r-mast").value=String(RAD.mast);
 if(!RAD.on||!X){$("r-out").innerHTML="";return}
 const routeTxt=X.tot?(X.tBlk<1/60?`<p class="verdict go"><b>Direct contact for the whole walk.</b> The habitat's antenna reaches every point of your route. To see a route lose contact, click inside a purple area to add a waypoint there.</p>`:
  `<p class="verdict bad"><b>${n0(100*X.tBlk/X.tot)}% of the walk (${fmtH(X.tBlk)}) has no direct radio contact.</b> Longest gap: ${fmtH(X.gapMax)}${X.gapAt?`, starting ${fmtH(X.gapAt.t)} into the walk`:""}. Those parts of the route are drawn in red.</p>`):
  `<p class="note">Plan a route to see which parts of it lose contact.</p>`;
 $("r-out").innerHTML=`<div class="wsum"><div><b>${n0(X.blockedPct)}%</b><span>Area around base in a dead zone</span></div><div><b>${X.tot?fmtH(X.tBlk):"–"}</b><span>Walk time without contact</span></div><div><b>${X.tot?fmtH(X.gapMax):"–"}</b><span>Longest gap</span></div></div>`+routeTxt+
  `<p class="note"><span class="simtag">MODEL</span> Uses the elevation data shown and the curve of Mars (radius 3,389.5 km). The radio is UHF near ${RAD.fMHz} MHz, the band Mars rovers use to talk to orbiters. When hills poke into the path, the signal loss from the highest one is worked out with the standard knife-edge method (ITU-R P.526). A spot counts as a dead zone when that costs more than ${RAD.margin} dB (assumed spare signal). Other assumptions: ${RAD.mast} m antenna mast, suit antenna 2 m up, no relay. An orbiter overhead or a rover parked on a ridge could relay the signal, so these are the places that would <b>need</b> a relay. Computed in ${Math.max(1,Math.round(X.ms))} ms.</p>`}
function radRefresh(){if(!RAD.on||!W.pts.length||$("walk").hidden){radDraw(null);RAD.res=null;radPanel(null);return}
 let X=null;try{X=radCompute()}catch(e){console.warn("radio:",e)}RAD.res=X;radDraw(X);radPanel(X)}
let radTimer=0;const radSoon=()=>{clearTimeout(radTimer);radTimer=setTimeout(radRefresh,120)};
(function(){const cb=$("r-on"),ms=$("r-mast");if(cb)cb.addEventListener("change",()=>{RAD.on=cb.checked;radRefresh()});if(ms)ms.addEventListener("change",()=>{RAD.mast=+ms.value;radRefresh()})})();
const _rwRad=renderWalk;renderWalk=function(){_rwRad();radSoon()};
const _ulRad=updateLabels;updateLabels=function(){_ulRad();const show=!!(RAD.res&&RAD.on&&!$("walk").hidden);for(const o of[RAD.mesh,RAD.line])if(o)o.visible=show;radU.wid.value=Math.max(2e-6,Math.max(.0004,altCam())*.005)};
window._radio={state:RAD,compute:()=>radCompute(),refresh:()=>radRefresh(),_clear:radClear};

// ---------- Radio extras, built on the radio dead-zone model in radio.js (same physics, same assumptions):
// 1) helmet view: is there radio contact with the habitat right now?  2) relay idea: where along the way out a small relay
// antenna, left on a spot the habitat can reach, would bring back the most contact later in the walk.
// Everything here only runs after the page has loaded, so it can use RAD / radGrid / radClear from radio.js.
const RADX={relayH:2,relay:null,rk:"",t:0,ok:true};
function radXY(G,p){const cs=Math.cos(G.base.lat*D2R);return{x:(wrapLon(p.lon-G.base.lon)*cs*KMD+G.Rk)/G.cell,y:((p.lat-G.base.lat)*KMD+G.Rk)/G.cell}}
const radIn=(G,q)=>q.x>=0&&q.y>=0&&q.x<=G.n-1&&q.y<=G.n-1;
// contact between the habitat antenna and the suit at point P (lat, lon); checked at most twice a second
function radLinkNow(P){const now=performance.now();if(now-RADX.t<500)return RADX.ok;RADX.t=now;
 try{if(!P||!W.pts.length)return RADX.ok=true;const G=radGrid();if(!G)return RADX.ok=true;const c=(G.n-1)/2,q=radXY(G,P);RADX.ok=radIn(G,q)&&radClear(G,c,c,q.x,q.y)}catch(e){RADX.ok=true}
 return RADX.ok}
// relay idea. Candidates: points on the way out that the habitat can reach. Gain: minutes AFTER the relay is placed
// in which the habitat can't reach the suit but the relay can (relay antenna height assumed 2 m).
function radRelay(X){const S=R&&R.S;if(!X||!S||S.length<3||!X.tBlk)return null;
 const G=X.G,c=(G.n-1)/2,key=RAD.key+"|"+S.length+"|"+S[S.length-1].t.toFixed(3);if(RADX.rk===key)return RADX.relay;RADX.rk=key;
 const Q=S.map(p=>radXY(G,p));let far=0;for(let k=1;k<S.length;k++)if(Math.hypot(Q[k].x-c,Q[k].y-c)>Math.hypot(Q[far].x-c,Q[far].y-c))far=k;
 const dead=[];for(let k=1;k<S.length;k++)if(!S[k].radio&&!S[k-1].radio&&radIn(G,Q[k]))dead.push(k);
 const step=Math.max(1,Math.floor(far/30)),m0=RAD.mast;let best=null;RAD.mast=RADX.relayH;
 try{for(let r=1;r<=far;r+=step){if(!S[r].radio||!radIn(G,Q[r]))continue;let gain=0;
   for(const k of dead)if(k>r&&radClear(G,Q[r].x,Q[r].y,Q[k].x,Q[k].y))gain+=S[k].t-S[k-1].t;
   if(gain>0&&(!best||gain>best.gain))best={k:r,gain,km:S[r].km,t:S[r].t,lat:S[r].lat,lon:S[r].lon}}}
 finally{RAD.mast=m0}
 return RADX.relay=best}
// add the relay idea under the radio section of the planner
const _radPanelX=radPanel;radPanel=function(X){_radPanelX(X);const out=$("r-out");if(!out||!RAD.on||!X||!X.tBlk)return;let b=null;try{b=radRelay(X)}catch(e){}
 out.insertAdjacentHTML("beforeend",b?`<p class="note rad-box"><b>Relay idea:</b> leave a small relay antenna at <b>${fmtKm(b.km)}</b> (${fmtH(b.t)} into the walk), a spot the habitat can reach. It would bring back <b>${fmtH(b.gain)}</b> of the ${fmtH(X.tBlk)} without contact. <span class="simtag">MODEL</span> Relay antenna ${RADX.relayH} m high (assumed), same radio method as above.</p>`:
  `<p class="note rad-box">No single relay spot on the way out helps here: the silent stretches are hidden from every reachable point.</p>`)};
window._radx={link:radLinkNow,relay:()=>RADX.relay};
// </radio>
