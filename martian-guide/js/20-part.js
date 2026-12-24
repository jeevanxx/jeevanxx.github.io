/* Home: brand logo, rail item and phone tab all return to the welcome screen */
(function(){const $=id=>document.getElementById(id);const atlas=document.querySelector(".atlas")||document.body;
const brand=document.querySelector(".brand");if(brand){brand.setAttribute("role","button");brand.tabIndex=0;brand.title="Back to the home page";brand.setAttribute("aria-label","Martian Guide - back to the home page");
 brand.onclick=()=>window.goHome&&window.goHome();brand.onkeydown=e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();window.goHome()}}}
const r1=document.querySelector(".rail .ri");if(r1){const hb=document.createElement("button");hb.className="ri";hb.type="button";hb.innerHTML=`<span class="ms" aria-hidden="true">home</span><span>Home</span>`;hb.onclick=()=>window.goHome();r1.before(hb)}
const T=[["home","Home",null],["hiking","Walk","btn-walk"],["device_thermostat","Weather","btn-cond"],["forum","Assistant","btn-ask"],["layers","Layers","btn-layers"],["more_horiz","More","btn-more"]];
const bar=document.createElement("nav");bar.className="tabbar";bar.setAttribute("aria-label","Main sections");
bar.innerHTML=T.map(([i,l,b])=>`<button type="button" data-b="${b||""}"><span class="ms" aria-hidden="true">${i}</span>${l}</button>`).join("");
atlas.appendChild(bar);
bar.querySelectorAll("button").forEach(x=>x.onclick=e=>{e.stopPropagation();const b=x.dataset.b;if(!b){window.goHome();return}const t=$(b);if(t)t.click()});
const sos=document.createElement("button");sos.type="button";sos.className="phsos";sos.innerHTML='<span class="ms" aria-hidden="true">warning</span>Emergency';
sos.onclick=()=>window._sosMenu&&window._sosMenu();atlas.appendChild(sos);
const sync=()=>bar.querySelectorAll("button").forEach(x=>{const t=x.dataset.b&&$(x.dataset.b);x.classList.toggle("on",!!t&&t.getAttribute("aria-expanded")==="true")});
new MutationObserver(sync).observe(document.body,{subtree:true,attributes:true,attributeFilter:["aria-expanded"]});sync()})();
