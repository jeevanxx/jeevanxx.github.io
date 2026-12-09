/* Martian sunset: practice mode banner + phone bottom-sheet handle */
(function(){
 const atlas=document.querySelector(".atlas")||document.body;
 // 1. practice a situation: a calm red banner says what is being practised, with a way back
 const ban=document.createElement("div");ban.className="sun-practice";ban.hidden=true;ban.setAttribute("role","status");
 ban.innerHTML='<span class="ms" aria-hidden="true">warning</span><span class="t"></span><button type="button">Back to a normal day</button>';
 const askP=document.getElementById("ask"),head=askP&&askP.querySelector(".phead");
 if(head)head.after(ban);else if(askP)askP.prepend(ban);else atlas.appendChild(ban);
 const seg=()=>[...document.querySelectorAll(".simseg button")];
 function show(b){const q=b&&b.dataset.q;if(!q){ban.hidden=true;atlas.removeAttribute("data-sim");return}
  ban.querySelector(".t").textContent="Practising: "+b.textContent.toLowerCase()+". The assistant walks you through it as a training exercise.";
  ban.hidden=false;atlas.setAttribute("data-sim",b.textContent)}
 document.addEventListener("click",e=>{const b=e.target.closest(".simseg button");if(b)show(b)},true);
 ban.querySelector("button").onclick=()=>{const n=seg().find(x=>!x.dataset.q);if(n)n.click();show(null)};
 // 2. phones: drag a panel's top edge down to close it, up to make it taller
 const mq=matchMedia("(max-width:760px)");let st=null;
 document.addEventListener("pointerdown",e=>{if(!mq.matches)return;const p=e.target.closest(".panel");if(!p||p.hidden)return;
  const r=p.getBoundingClientRect();if(e.clientY-r.top>26||e.target.closest("button,input,select,a"))return;st={p,y:e.clientY}});
 document.addEventListener("pointerup",e=>{if(!st)return;const dy=e.clientY-st.y,p=st.p;st=null;
  if(dy>60){if(p.classList.contains("sun-tall"))p.classList.remove("sun-tall");else{const x=p.querySelector("button.x,button[id$='-close']");if(x)x.click()}}
  else if(dy<-30)p.classList.add("sun-tall");else if(Math.abs(dy)<6)p.classList.toggle("sun-tall")});
})();
