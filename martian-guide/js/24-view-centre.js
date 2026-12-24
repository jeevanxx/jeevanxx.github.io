/* Keep the globe and routes centred in the part of the screen that side panels leave free (screens wider than 760 px),
   and close "About the data" when another panel opens. */
(function(){if(typeof camera==="undefined"||typeof renderer==="undefined")return;let cur=0,want=0,lastW=0,lastH=0,t=0;
 function measure(){const cv=renderer.domElement,r0=cv.getBoundingClientRect();if(r0.width<=760||document.querySelector(".atlas.pov")){want=0;return}
  let L=r0.left,R=r0.right;document.querySelectorAll(".panel.left,.panel.right").forEach(p=>{if(p.hidden||!p.offsetParent)return;const r=p.getBoundingClientRect();if(r.width<60||r.height<140||r.right<=r0.left||r.left>=r0.right)return;
   if(p.classList.contains("left"))L=Math.max(L,r.right);else if(p.classList.contains("right"))R=Math.min(R,r.left)});
  want=(R-L)>280?Math.round(((L-r0.left)-(r0.right-R))/2):0}
 function step(now){requestAnimationFrame(step);if(now-t>200){t=now;measure()}const cv=renderer.domElement,W=cv.clientWidth,H=cv.clientHeight;
  if(want===cur&&W===lastW&&H===lastH)return;cur=Math.abs(want-cur)<1?want:cur+(want-cur)*.2;lastW=W;lastH=H;
  if(cur===0){if(camera.view&&camera.view.enabled)camera.clearViewOffset()}else camera.setViewOffset(W,H,-cur,0,W,H)}
 requestAnimationFrame(step);window._viewCentre=()=>({want,cur});
 if(typeof openPanel==="function"){const _op=openPanel;openPanel=function(id,on){if(on){const a=document.getElementById("about"),x=document.getElementById("ab-close");if(a&&!a.hidden&&x)x.click()}return _op.apply(this,arguments)}}
})();
