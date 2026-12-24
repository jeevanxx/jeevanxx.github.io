// ===== keyboard: Esc closes the top open panel; the page behind the intro can't be reached with Tab =====
(function(){const $=id=>document.getElementById(id);
 addEventListener("keydown",e=>{if(e.key!=="Escape")return;
  // these already have their own Esc handling
  if((typeof tourI!=="undefined"&&tourI>=0)||($("lightbox")&&!$("lightbox").hidden)||($("about")&&!$("about").hidden)||(typeof measuring!=="undefined"&&measuring))return;
  if(e.target.closest&&e.target.closest(".search"))return;
  const wl=$("warn-list");if(wl&&!wl.hidden){wl.hidden=true;return}
  const open=[...document.querySelectorAll(".panel:not([hidden])")].filter(p=>p.offsetParent!==null);if(!open.length)return;
  const p=open.find(x=>x.classList.contains("right"))||open[open.length-1];
  const x=p.querySelector("button.x,button[id$='-close'],button[aria-label^='Close']");if(x){x.click();e.preventDefault();const b=document.querySelector(`[aria-controls="${p.id}"]`)||$("btn-"+p.id);if(b&&b.focus)b.focus()}},true);
 const intro=$("intro");if(!intro)return;
 const sync=()=>{const on=!intro.classList.contains("out")&&!intro.hidden;for(const el of intro.parentNode.children){if(el===intro)continue;if(on)el.setAttribute("inert","");else el.removeAttribute("inert")}};
 new MutationObserver(sync).observe(intro,{attributes:true,attributeFilter:["class","hidden"]});sync();
})();
