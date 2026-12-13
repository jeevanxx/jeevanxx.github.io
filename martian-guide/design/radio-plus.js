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
