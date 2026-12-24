/* zoom/3D buttons always sit just left of whatever right-hand panel is open */
(function(){const nav=document.querySelector(".nav");if(!nav)return;
function fit(){const p=[...document.querySelectorAll(".panel.right")].find(e=>!e.hidden&&e.offsetParent);
 if(p&&innerWidth>700){nav.style.setProperty("right",(innerWidth-p.getBoundingClientRect().left+12)+"px","important")}else nav.style.removeProperty("right")}
new MutationObserver(fit).observe(document.body,{subtree:true,attributes:true,attributeFilter:["hidden","class"]});addEventListener("resize",fit);setTimeout(fit,500)})();
