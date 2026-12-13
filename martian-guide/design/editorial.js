/* Editorial layer helpers (looks and layout only, no data or wording changes):
   - filled slider tracks
   - foldable drawer sections (click a section heading); Marswalk sections start folded, the summary stays open
   - long explanations show two lines + "Read more"
   - assistant shows 4 suggestion chips + "More" */
(function(){
  var $=function(id){return document.getElementById(id)};
  /* sliders */
  function fill(r){var lo=+r.min||0,hi=+r.max||100,v=+r.value;r.style.setProperty("--fill",((v-lo)/(hi-lo||1)*100)+"%")}
  document.addEventListener("input",function(e){if(e.target.matches&&e.target.matches("input[type=range]"))fill(e.target)},true);

  /* folding: remembered per drawer + heading text, so a re-drawn drawer keeps what you opened */
  var FOLD={};
  var START_FOLDED={walk:true,cond:{"Sources":1}};
  function key(panel,h){return panel.id+"|"+h.textContent.trim().toLowerCase()}
  function folds(panel,h){
    var k=key(panel,h);if(k in FOLD)return FOLD[k];
    if(panel.id==="walk"&&/^(Safety bubble|Radio contact)$/.test(h.textContent.trim()))return false; /* the hero section starts open */
    var d=START_FOLDED[panel.id];
    return d===true?true:!!(d&&d[h.textContent.trim()]);
  }
  function setupSecs(panel){
    panel.querySelectorAll("h3").forEach(function(h){
      var sec=h.parentElement;
      if(!sec||sec===panel||sec.id==="k-body"||sec.tagName==="DETAILS"||sec.firstElementChild!==h)return;
      if(!h.classList.contains("foldh")){h.classList.add("foldh");h.setAttribute("role","button");h.tabIndex=0}
      var f=folds(panel,h);sec.classList.toggle("fold",f);sec.classList.add("foldsec");h.setAttribute("aria-expanded",String(!f));
    });
  }
  function toggle(h){var sec=h.parentElement,panel=h.closest(".panel");if(!panel)return;
    var f=!sec.classList.contains("fold");FOLD[key(panel,h)]=f;sec.classList.toggle("fold",f);h.setAttribute("aria-expanded",String(!f))}
  document.addEventListener("click",function(e){var h=e.target.closest&&e.target.closest(".panel h3.foldh");if(h)toggle(h)});
  document.addEventListener("keydown",function(e){if((e.key==="Enter"||e.key===" ")&&e.target.classList&&e.target.classList.contains("foldh")){e.preventDefault();toggle(e.target)}});

  /* long text: two lines + Read more (never safety warnings, verdicts or sub-lines) */
  var OPEN={};
  function clampText(panel){
    panel.querySelectorAll("p").forEach(function(p){
      if(p.closest(".verdict,.warn,.disc,.warnbox,.amsg,.phead,#w-verdict,.em-box,.rad-box,.mg-methods")||p.classList.contains("warn")||p.classList.contains("sub"))return;
      var t=p.textContent.trim();if(t.length<200)return;
      var k=t.slice(0,48);
      var nx=p.nextElementSibling,has=nx&&nx.classList&&nx.classList.contains("rmore");
      if(OPEN[k]){p.classList.remove("clamp");if(has)nx.remove();return}
      p.classList.add("clamp");
      if(!has){var b=document.createElement("span");b.className="rmore";b.setAttribute("role","button");b.tabIndex=0;b.textContent="Read more";
        b.onclick=function(){OPEN[k]=1;p.classList.remove("clamp");b.remove()};
        b.onkeydown=function(e){if(e.key==="Enter"||e.key===" "){e.preventDefault();b.onclick()}};
        p.after(b)}
    });
  }

  /* assistant chips: first 4 + More */
  function chips(){var c=$("a-chips");if(!c)return;var bs=c.querySelectorAll("button:not(.cmore)"),m=c.querySelector(".cmore");
    if(bs.length<=4){if(m)m.remove();c.classList.remove("few","all");return}
    if(!m){m=document.createElement("button");m.type="button";m.className="cmore";
      m.onclick=function(){c.classList.toggle("all");chips()};}
    if(m!==c.lastElementChild)c.appendChild(m);
    m.textContent=c.classList.contains("all")?"Less":"More ("+(bs.length-4)+")";
    c.classList.add("few");
  }

  var busy=false;
  function run(){if(busy)return;busy=true;
    try{
      document.querySelectorAll("input[type=range]").forEach(fill);
      document.querySelectorAll(".panel:not([hidden])").forEach(function(p){setupSecs(p);clampText(p)});
      chips();
    }finally{setTimeout(function(){busy=false},0)}}
  var t=0;
  function later(){clearTimeout(t);t=setTimeout(run,90)}
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",run);else run();
  window.addEventListener("load",function(){run();
    var atlas=document.querySelector(".atlas")||document.body;
    new MutationObserver(function(ms){for(var i=0;i<ms.length;i++){var n=ms[i].target;
      if(ms[i].attributeName==="hidden"&&n.classList&&n.classList.contains("panel")){later();return}
      if(n.closest&&n.closest(".panel")){later();return}}})
      .observe(atlas,{childList:true,subtree:true,attributes:true,attributeFilter:["hidden"]});
  });
})();

/* fix 6: the SIM switch becomes one compact "Simulate" menu (same buttons inside, so their actions are unchanged) */
(function(){
  function build(){
    var seg=document.querySelector(".simseg");if(!seg||seg.querySelector(".simtoggle"))return !!seg;
    var opts=document.createElement("div");opts.className="simopts";opts.setAttribute("role","menu");
    [].slice.call(seg.querySelectorAll("button")).forEach(function(b){b.setAttribute("role","menuitemradio");opts.appendChild(b)});
    var tg=document.createElement("button");tg.type="button";tg.className="simtoggle";tg.setAttribute("aria-haspopup","true");tg.setAttribute("aria-expanded","false");
    seg.appendChild(tg);seg.appendChild(opts);
    function label(){var on=opts.querySelector("button.on")||opts.querySelector("button");var bad=on&&on.dataset.q;
      tg.innerHTML='<i></i><span class="sk">Simulate</span><b>'+(on?on.textContent:"")+'</b><svg class="chev" viewBox="0 0 10 6" width="10" height="6" aria-hidden="true"><path d="M1 1l4 4 4-4" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>';
      tg.classList.toggle("alert",!!bad);
      opts.querySelectorAll("button").forEach(function(b){b.setAttribute("aria-checked",String(b.classList.contains("on")))})}
    function close(){seg.classList.remove("open");tg.setAttribute("aria-expanded","false")}
    tg.addEventListener("click",function(e){e.stopPropagation();var o=!seg.classList.contains("open");seg.classList.toggle("open",o);tg.setAttribute("aria-expanded",String(o))});
    opts.addEventListener("click",function(){setTimeout(function(){label();close()},0)});
    document.addEventListener("click",function(e){if(!seg.contains(e.target))close()});
    document.addEventListener("keydown",function(e){if(e.key==="Escape")close()});
    new MutationObserver(label).observe(opts,{attributes:true,subtree:true,attributeFilter:["class"]});
    label();return true;
  }
  if(!build()){var n=0,iv=setInterval(function(){if(build()||++n>40)clearInterval(iv)},250)}
})();
