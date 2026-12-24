// One visible notice per dataset that fails to load (instead of failing silently). Listed in the footer; tap to see them.
(function(){const fit=()=>{const t=document.querySelector('.tools');if(!t)return;t.classList.toggle('ovf',t.scrollWidth>t.clientWidth+2);t.classList.toggle('end',t.scrollLeft+t.clientWidth>=t.scrollWidth-4)};addEventListener('resize',fit);addEventListener('load',fit);document.addEventListener('scroll',fit,true);setTimeout(fit,1500)})();
window.dataWarn=(function(){const seen=new Set();return function(msg){if(seen.has(msg))return;seen.add(msg);
 let b=document.getElementById("st-warn"),box=document.getElementById("warn-list");const f=document.querySelector("footer.status");if(!f)return;
 if(!b){b=document.createElement("button");b.id="st-warn";b.type="button";b.className="stwarn";b.setAttribute("aria-controls","warn-list");b.setAttribute("aria-expanded","false");f.insertBefore(b,document.getElementById("st-src"));
  box=document.createElement("div");box.id="warn-list";box.className="warnlist";box.setAttribute("role","status");box.hidden=true;f.parentNode.insertBefore(box,f);
  b.onclick=()=>{box.hidden=!box.hidden;b.setAttribute("aria-expanded",String(!box.hidden))}}
 box.insertAdjacentHTML("beforeend","<p></p>");box.lastChild.textContent=msg;b.textContent="⚠ "+seen.size+(seen.size===1?" dataset didn't load":" datasets didn't load");
 if(typeof toast==="function")try{toast(msg)}catch(e){}}})();
