/* Suit view: keep its top bar below the header buttons on any laptop width (they move and can wrap between 761 and 1279 px) */
(function(){
  function fit(){
    var h=document.querySelector(".hud"),t=h&&h.querySelector(".hud-top");if(!t)return;
    if(innerWidth<=760||!document.querySelector(".atlas.hud-on")){t.style.paddingTop="";return}
    var r=h.getBoundingClientRect(),b=0;
    document.querySelectorAll(".tools,.simseg,.top .search").forEach(function(e){
      var q=e.getBoundingClientRect();
      if(q.width&&q.height&&q.top<240&&q.right>r.left+4&&q.left<r.right)b=Math.max(b,q.bottom)});
    t.style.paddingTop=Math.max(92,Math.round(b-r.top+16))+"px";
  }
  /* drawers: when the header buttons wrap to a second row (laptops 761-1279 px), start the open drawer below them */
  function drawers(){
    var tools=document.querySelector(".tools"),q=tools&&tools.getBoundingClientRect(),wide=innerWidth>760&&innerWidth<1280;
    document.querySelectorAll(".panel").forEach(function(p){
      if(!wide||!q||!q.height||p.hidden){if(p.dataset.fitTop){p.style.removeProperty("top");delete p.dataset.fitTop}return}
      if(p.dataset.fitTop)p.style.removeProperty("top");
      var r=p.getBoundingClientRect();
      if(r.width&&r.left<q.right&&r.right>q.left&&r.top<q.bottom+8&&r.bottom>q.top){p.style.setProperty("top",Math.round(q.bottom+10)+"px","important");p.dataset.fitTop="1"}
      else delete p.dataset.fitTop;
    });
  }
  var fitAll=function(){fit();drawers()};
  addEventListener("resize",fitAll);
  function hook(){var a=document.querySelector(".atlas");if(!a)return setTimeout(hook,300);
    new MutationObserver(function(){requestAnimationFrame(fitAll)}).observe(a,{attributes:true,subtree:true,attributeFilter:["class","hidden"]});fitAll()}
  hook();
})();
