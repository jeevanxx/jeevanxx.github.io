/* ===== UX fixes (Dec 2026) ===== */
(function(){
const $=id=>document.getElementById(id),atlas=document.querySelector(".atlas")||document.body,API=()=>window._atlasAPI;
const shown=el=>!!el&&!el.hidden&&el.offsetParent!==null;
const touring=()=>atlas.classList.contains("touring");
const closeP=p=>{const x=p.querySelector("button.x,button[id$='-close']");if(x)x.click();else p.hidden=true};
const openPanels=()=>[...document.querySelectorAll(".panel")].filter(shown);

/* 3. a soft dark band behind the header */
const top=document.querySelector(".top");
if(top){const s=document.createElement("div");s.className="ux-scrim";s.setAttribute("aria-hidden","true");top.before(s);
 const z=getComputedStyle(top).zIndex;s.style.zIndex=z==="auto"?"2":String(Math.max(0,+z));}

/* 2. centre the fly-to bar in the free space between drawers; hide it when there is no room */
const bar=document.querySelector(".sitebar");
function placeBar(){if(!bar)return;bar.style.removeProperty("left");bar.style.removeProperty("transform");bar.classList.remove("ux-nofit");
 if(innerWidth<=760||getComputedStyle(bar).display==="none")return;
 let L=0,R=innerWidth;
 document.querySelectorAll(".panel,.rail").forEach(p=>{if(!shown(p))return;const r=p.getBoundingClientRect();if(r.width<1||r.bottom<innerHeight-160)return;
  if(r.left+r.width/2<innerWidth/2)L=Math.max(L,r.right);else R=Math.min(R,r.left)});
 const w=bar.offsetWidth;if(R-L<w+32){bar.classList.add("ux-nofit");return}
 bar.style.setProperty("left",Math.round(L+(R-L)/2)+"px","important");bar.style.setProperty("transform","translateX(-50%)","important")}

/* 4. which overlay is on, with one-click reset */
const NAMES={score:"Survival score",water:"Ice",sun:"Sunlight"};
const chip=document.createElement("div");chip.className="ux-ovchip";chip.hidden=true;chip.setAttribute("role","status");
chip.innerHTML='<i aria-hidden="true"></i><span></span><button type="button" aria-label="Turn off the overlay" title="Turn off the overlay">×</button>';
chip.querySelector("button").onclick=()=>{const n=document.querySelector('[data-ov="none"]');if(n)n.click();else if(window.setOverlay)window.setOverlay("none");sync()};
const curOv=()=>{try{return overlay}catch(e){return"none"}};
function ovName(o){const i=API()&&API().ovInfo&&API().ovInfo(o);return(i&&i.lab)||NAMES[o]||o}
const seen=el=>{if(!shown(el))return false;const r=el.getBoundingClientRect();return r.width>0&&r.height>0&&getComputedStyle(el).visibility==="visible"};
function placeChip(){const lb=$("btn-layers"),rl=document.querySelector('.rail .ri[data-k="4"]');
 chip.style.removeProperty("left");chip.style.removeProperty("top");chip.style.removeProperty("transform");
 if(seen(lb)){ // just below the Layers button, so the header row never wraps
  if(chip.parentNode!==atlas)atlas.appendChild(chip);chip.classList.add("float");const r=lb.getBoundingClientRect(),a=atlas.getBoundingClientRect();
  chip.style.setProperty("left",(r.left-a.left)+"px");chip.style.setProperty("top",(r.bottom-a.top+8)+"px");chip.style.setProperty("transform","none")}
 else if(seen(rl)){if(chip.previousElementSibling!==rl){chip.classList.remove("float");rl.after(chip)}}
 else{chip.classList.add("float");if(chip.parentNode!==atlas)atlas.appendChild(chip)}}
function sync(){const o=curOv();const on=o&&o!=="none"&&!touring()&&!atlas.matches(":has(#intro:not(.out))");chip.hidden=!on;
 if(on){chip.querySelector("span").textContent=ovName(o)+" overlay";placeChip()}}
setInterval(sync,500);

/* 4b. leaving the demo with Exit or Esc puts the overlay, base map and camera back */
let snap=null,exiting=false;
function snapshot(){let lay=null;try{lay=layer}catch(e){}snap={ov:curOv(),layer:lay,lat:CAM.lat,lon:CAM.lon,range:CAM.range,tilt:(CAM.tilt||0)*180/Math.PI,head:(CAM.heading||0)*180/Math.PI}}
function restore(){if(!snap)return;const s=snap;snap=null;
 [...document.querySelectorAll(".panel")].filter(p=>!p.hidden).forEach(closeP);
 const putOv=()=>{try{if(overlay===s.ov)return}catch(e){}if(window.setOverlay)window.setOverlay(s.ov);else{const b=document.querySelector(`[data-ov="${s.ov}"]`);if(b)b.click()}sync()};
 putOv();setTimeout(putOv,500);setTimeout(putOv,1500); // the demo's own last step can re-apply its overlay a moment later
 if(s.layer&&window.setLayer){try{window.setLayer(s.layer)}catch(e){}}
 if(window.flyTo)window.flyTo(s.lat,s.lon,s.range,s.tilt,s.head);sync()}
// save the view the moment a demo or tour button is pressed (before its first step changes anything)
["btn-tour","go-tour","go-full"].forEach(id=>{const x=$(id);if(x)x.addEventListener("click",()=>{if(!touring())snapshot()},true)});
const exitBtn=$("t-exit");if(exitBtn)exitBtn.addEventListener("click",()=>{exiting=true},true);
addEventListener("keydown",e=>{if(e.key==="Escape"&&touring())exiting=true},true);
new MutationObserver(()=>{if(touring()){if(!snap)snapshot()}else if(snap){if(exiting)restore();else snap=null;exiting=false}})
 .observe(atlas,{attributes:true,attributeFilter:["class"]});

/* 5. below 1440 px only one big drawer at a time (left or right) */
let order=[];
new MutationObserver(rs=>{for(const r of rs){const p=r.target;if(!p.classList||!p.classList.contains("panel"))continue;
  if(p.hidden){order=order.filter(x=>x!==p);continue}
  order=order.filter(x=>x!==p);order.push(p);
  if(innerWidth<1440&&innerWidth>760&&!touring()){const left=p.classList.contains("left");
   openPanels().forEach(q=>{if(q!==p&&(q.classList.contains("left")!==left))closeP(q)})}}
 requestAnimationFrame(placeBar);setTimeout(placeBar,350)}).observe(document.body,{subtree:true,attributes:true,attributeFilter:["hidden"]});
addEventListener("resize",()=>{placeBar();placeChip()});setTimeout(placeBar,600);

/* 6. waypoint preview while the Marswalk planner is open */
const cv=document.querySelector(".atlas canvas")||document.querySelector("canvas"),walk=$("walk"),arm=$("w-arm");
const ghost=document.createElement("div");ghost.className="ux-ghost";ghost.hidden=true;ghost.setAttribute("aria-hidden","true");ghost.innerHTML="<b></b><span></span>";atlas.appendChild(ghost);
let down=false;
const planning=()=>shown(walk)&&!touring()&&!(window.matchMedia&&matchMedia("(pointer: coarse)").matches);
if(cv){cv.addEventListener("pointerdown",()=>{down=true;ghost.hidden=true});addEventListener("pointerup",()=>{down=false});
 cv.addEventListener("pointerleave",()=>{ghost.hidden=true});
 cv.addEventListener("pointermove",e=>{const on=planning();atlas.classList.toggle("ux-planning",on);if(!on||down){ghost.hidden=true;return}
  const stop=arm&&arm.getAttribute("aria-pressed")==="true",ar=atlas.getBoundingClientRect();
  ghost.classList.toggle("stop",stop);ghost.querySelector("b").textContent=stop?"★":"";ghost.querySelector("span").textContent=stop?"Click to add a science stop":"Click to add a waypoint";
  ghost.style.left=(e.clientX-ar.left)+"px";ghost.style.top=(e.clientY-ar.top)+"px";ghost.hidden=false})}

/* 7. analyse menu in three labelled groups */
const menu=$("more-menu");
if(menu){const G=[["Explore",["btn-gallery","btn-routes","btn-places"]],["Plan and analyse",["btn-surv","btn-cmp","btn-measure"]],["Reference",["btn-about"]]];
 const inMenu=[...menu.querySelectorAll("button")];
 G.forEach(([g,ids])=>{const bs=ids.map($).filter(b=>b&&inMenu.includes(b));if(!bs.length)return;
  const h=document.createElement("span");h.className="ux-mgrp";h.setAttribute("role","presentation");h.textContent=g;menu.appendChild(h);bs.forEach(b=>menu.appendChild(b))});
 inMenu.filter(b=>!G.some(([,ids])=>ids.includes(b.id))).forEach(b=>menu.appendChild(b))}

/* 7b. keyboard: "/" focuses search; Esc closes the newest open drawer */
addEventListener("keydown",e=>{const t=e.target,typing=t&&(t.isContentEditable||/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName));
 if(e.key==="/"&&!typing&&!e.ctrlKey&&!e.metaKey&&!e.altKey){const q=$("q");if(q&&q.offsetParent){e.preventDefault();q.focus()}return}
 if(e.key==="Escape"&&!typing&&!touring()&&!e.defaultPrevented){
  if(document.querySelector(".lightbox:not([hidden]),#about:not([hidden]),#debrief:not([hidden])"))return;
  const m=$("more-menu");if(m&&!m.hidden){m.hidden=true;const b=$("btn-more");if(b){b.setAttribute("aria-expanded","false");b.focus()}return}
  const p=[...order].reverse().find(shown)||openPanels().pop();if(p){closeP(p);e.preventDefault()}}});
})();
