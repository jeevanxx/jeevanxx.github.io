/* one shared source line under the 2x2 sensor grid, built from the cards' own source notes */
(function(){const g=document.getElementById("rail-sens");if(!g)return;const f=document.createElement("div");f.className="sfoot";g.after(f);
function up(){const s=[...g.querySelectorAll(".sens .s")].map(e=>e.textContent.trim());if(!s.length)return;
 f.textContent="Gale = measured by Curiosity at Gale crater only. "+[s[0].replace(/\s*Measured at Gale crater only\.?/,""),s[2]].map(x=>x.replace(/\.$/,"")).filter(Boolean).join(" · ")+(s[3]?" · Season: "+s[3]+".":"")}
new MutationObserver(up).observe(g,{childList:true,subtree:true,characterData:true});up()})();
