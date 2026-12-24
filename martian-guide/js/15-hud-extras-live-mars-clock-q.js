// ===== HUD extras: live Mars clock, quick-jump bar, cursor glint on panels =====
(function(){const A=window._atlasAPI,$=id=>document.getElementById(id);
 const clk=$("mclk");function tickClock(){if(!A)return;const mt=A.marsTime(Date.now()),h=mt.mst,H=Math.floor(h),M=Math.floor((h-H)*60),S=Math.floor(((h-H)*60-M)*60);
  clk.innerHTML=`<i></i>MSD ${Math.floor(mt.msd).toLocaleString("en-US")} · MTC ${String(H).padStart(2,"0")}:${String(M).padStart(2,"0")}:${String(S).padStart(2,"0")}`}
 tickClock();setInterval(tickClock,1000);
 document.querySelectorAll(".sitebar button").forEach(b=>b.onclick=()=>{
  if(b.dataset.jh){const h=HOT.find(x=>x.id===b.dataset.jh);if(h)goHot(h);return}
  if(b.dataset.js){const s=SITES.find(x=>x[0]===b.dataset.js);if(s)goSite(s);return}
  const ft=FEAT.find(x=>x.name===b.dataset.jf);if(ft)goFeature(ft)});
 if(!matchMedia("(pointer: fine)").matches)return;
 let last=null;document.addEventListener("pointermove",e=>{const p=e.target.closest&&e.target.closest(".panel,.brand,.tourcard,.menu,.lb-in");
  if(last&&last!==p){last.style.removeProperty("--mx");last.style.removeProperty("--my")}last=p;if(!p)return;const r=p.getBoundingClientRect();p.style.setProperty("--mx",(e.clientX-r.left)+"px");p.style.setProperty("--my",(e.clientY-r.top)+"px")},{passive:true});
})();
