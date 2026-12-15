// ---------- Challenges for students: three small tasks in the Marswalk drawer, ticked off automatically by the planner's own results
const CHL={done:{}};
const chKm=(a,b)=>59.16*Math.hypot(a.lat-b.lat,wrapLon(a.lon-b.lon)*Math.cos((a.lat+b.lat)/2*D2R));
const chOk=r=>!!r&&!(r.need>r.lim||r.short.length>0);
const CHALL=[
 {id:"jz",t:"Safe on foot at Jezero",d:"The Jezero preset is too far to walk. Move or delete points (or add a closer stop) until a walk of at least 4 km is <b>doable on foot</b>.",
  test:()=>W.mode==="foot"&&W.pts.length>=2&&chKm(W.pts[0],{lat:18.44,lon:77.45})<25&&R&&R.km>=4&&chOk(R)},
 {id:"gl",t:"How far at Gale on foot?",d:"Pick Gale crater, switch to <b>On foot</b>, then shorten the route until it is doable while still reaching at least 3 km from base.",
  test:()=>W.mode==="foot"&&W.pts.length>=2&&chKm(W.pts[0],{lat:-4.59,lon:137.44})<40&&chOk(R)&&R.S.reduce((m,q)=>Math.max(m,chKm(q,W.pts[0])),0)>=3},
 {id:"lk",t:"Survive a suit leak",d:"In <b>Safety bubble</b>, move the astronaut at least 90 minutes into a walk, then run the <b>Suit leak</b> drill (Simulate emergency). Does she reach safety within the 30-minute backup oxygen?",
  test:()=>EM.scn==="leak"&&EM.plan&&!EM.plan.out&&(BUB.tMin||0)>=90,
  res:()=>{const P=EM.plan;return P&&isFinite(P.tGoal)?(P.tGoal<=EMC.sopMin?`Yes: ${P.kind==="pickup"?"rover pickup":"home"} in ${Math.round(P.tGoal)} min.`:`No: the best option takes ${Math.round(P.tGoal)} min.`):""}}];
function chRender(){const host=$("w-verdict");if(!host)return;let box=$("w-ch");
 if(!box){box=document.createElement("div");box.id="w-ch";box.className="sec";host.insertAdjacentElement("afterend",box)}
 let any=false;for(const c of CHALL){let ok=false;try{ok=!!c.test()}catch(e){}if(ok){CHL.done[c.id]=c.res?c.res():true;any=true}}
 const n=Object.keys(CHL.done).length,folded=box.classList.contains("fold");
 box.innerHTML=`<h3>Challenges · ${n} of ${CHALL.length} done</h3><ol class="chl">${CHALL.map(c=>{const d=CHL.done[c.id];return`<li class="${d?"ok":""}"><b>${d?"✓ ":""}${c.t}</b><span>${c.d}</span>${d&&typeof d==="string"?`<em>${d}</em>`:""}</li>`}).join("")}</ol><p class="note">Checked by the planner's own model, the same one that gives the verdict above.</p>`;
 if(folded)box.classList.add("fold")}
{const _rwCh=renderWalk;renderWalk=function(){const r=_rwCh.apply(this,arguments);try{chRender()}catch(e){}return r};
 const _emCh=emSet;emSet=function(){const r=_emCh.apply(this,arguments);try{chRender()}catch(e){}return r};window._emSet=emSet}
window._ch=()=>({done:CHL.done,n:W.pts.length,km:R?+R.km.toFixed(2):null,ok:chOk(R),mode:W.mode,p0:W.pts[0]||null,p1:W.pts[1]||null});
