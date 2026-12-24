// ===== Operations rail (desktop): navigation + sensor cards filled only with real data =====
(function(){const $=id=>document.getElementById(id),A=window._atlasAPI;if(!A)return;
 const tools=document.querySelector(".tools");tools.insertAdjacentHTML("beforeend",`<button id="btn-sos" class="sosbtn" type="button"><span class="ms" aria-hidden="true">warning</span>Simulate emergency</button>`);
 $("btn-sos").onclick=()=>window._sosMenu&&window._sosMenu();
 $("btn-sos").insertAdjacentHTML("beforebegin",`<div class="simseg" role="group" aria-label="Simulate a situation"><span>SIM:</span><button type="button" class="on" data-q="">Nominal</button><button type="button" data-q="Dust storm coming">Dust storm</button><button type="button" data-q="Solar flare warning">Solar event</button><button type="button" data-q="My suit is leaking">Suit leak</button></div>`);
 document.querySelectorAll(".simseg button").forEach(b=>b.onclick=()=>{document.querySelectorAll(".simseg button").forEach(x=>x.classList.toggle("on",x===b));if(!b.dataset.q)return;if($("ask").hidden)$("btn-ask").click();setTimeout(()=>window._ask(b.dataset.q),60)});
 const NAV=[["MAP","Atlas globe",null],["EVA","Marswalk planner","btn-walk"],["ENV","Conditions","btn-cond"],["SRV","Survival sites","btn-surv"],["LYR","Data layers","btn-layers"],["AST","Mission assistant","btn-ask"],["HRS","Close-ups","btn-places"],["CMP","Compare places","btn-cmp"],["MSR","Measure","btn-measure"],["RVR","Rover routes","btn-routes"],["IMG","Rover images","btn-gallery"],["DOC","About the data","btn-about"]];
 const rail=document.createElement("nav");rail.className="rail chrome";rail.setAttribute("aria-label","Operations");
 const GRP=[["Explore",[0,4,6,9,10]],["Plan a walk",[1,8,7]],["Stay alive",[2,3,5]]],NM={0:"Globe",1:"Marswalk planner",2:"Conditions",3:"Survival sites",4:"Layers",5:"Mission assistant",6:"Close-ups",7:"Compare places",8:"Measure",9:"Rover routes",10:"Rover photos",11:"About the data"},IC={0:"explore",1:"hiking",2:"device_thermostat",3:"health_and_safety",4:"layers",5:"forum",6:"zoom_in_map",7:"compare_arrows",8:"straighten",9:"route",10:"photo_library",11:"info"};
 const RI=k=>`<button class="ri" type="button" data-k="${k}"><span class="ms" aria-hidden="true">${IC[k]}</span><span>${NM[k]}</span></button>`;
 rail.innerHTML=GRP.map(([g,ks])=>`<div class="grp"><div class="gh">${g}</div>${ks.map(RI).join("")}</div>`).join("")+`<div class="grp grp-about">${RI(11)}</div>`+
  `<div class="grp grp-now"><div class="gh">Right now on Mars</div><div id="rail-sens"></div></div>`;
 document.querySelector(".atlas").appendChild(rail);
 rail.querySelectorAll(".ri").forEach(b=>b.onclick=()=>{const it=NAV[+b.dataset.k];
  if(!it[2]){[...document.querySelectorAll(".panel:not([hidden])")].forEach(p=>{const x=p.querySelector("button.x,button[id$='-close']");if(x)x.click()});return}
  const t=$(it[2]);if(t)t.click()});
 function sync(){NAV.forEach(([,,b],k)=>{const el=rail.querySelector(`[data-k="${k}"]`);const t=b&&$(b);el.classList.toggle("on",b?!!(t&&t.getAttribute("aria-expanded")==="true"):!document.querySelector(".panel:not([hidden])"))})}
 new MutationObserver(sync).observe(document.querySelector(".atlas"),{subtree:true,attributes:true,attributeFilter:["aria-expanded","hidden"]});sync();
 function sens(){const r=A.rems()&&A.rems()[0];const box=$("rail-sens");if(!box)return;
  const card=(k,tag,v,u,s,bar)=>`<div class="sens"><div class="k">${k}<b>${tag}</b></div><div class="v">${v}<small>${u}</small></div>${bar!=null?`<div class="bar"><i style="width:${bar}%"></i></div>`:""}<div class="s">${s}</div></div>`;
  let o="";
  if(r){o+=card("Air temp","Gale",`${r.min_temp}° / ${r.max_temp}°`,"C",`Curiosity REMS · sol ${r.sol} · ${r.terrestrial_date}. Measured at Gale crater only.`);
   o+=card("Pressure","Gale",r.pressure,"Pa",`Curiosity REMS · same report`,Math.min(100,r.pressure/1000*100))}
  else o+=card("Weather","Gale","—","","Curiosity REMS report loading…");
  o+=card("Radiation","Gale","0.67","mSv/day","Curiosity RAD surface average (Hassler et al. 2014)");
  const mt=A.marsTime(Date.now());o+=card("Season","Mars",`Ls ${mt.Ls.toFixed(0)}°`,`MY ${mt.my}`,mt.Ls>=180?"Dust storm season (Ls 180°–360°)":"Outside the main dust storm season",mt.Ls/3.6);
  box.innerHTML=o}
 sens();setInterval(sens,30000);setTimeout(sens,4000);
})();
