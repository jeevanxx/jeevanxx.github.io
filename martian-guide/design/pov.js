// ---------- Phase 2b: helmet view (astronaut POV). Replaces the split screen with a full-screen visor:
// its own close-up 3D scene in metres around the astronaut (ground shape = the same elevation data as the planner,
// ground colour tinted from the Viking colour mosaic), a corner mini-map (the real map, heading-up), and a visor HUD.
// Decorative only, and labelled so: small rocks, fine ground texture, the habitat, the gloves, storm dust.
// Readouts come from the same simulated planner model as the safety bubble; suit pressure is NASA's EMU figure.
const POV={on:false,scene:new THREE.Scene(),cam:new THREE.PerspectiveCamera(70,1,.05,60000),ov:new THREE.Scene(),ovCam:new THREE.PerspectiveCamera(50,1,.01,10),
 lat0:null,lon0:null,e0:0,mLat:RM*1000*D2R,mLon:1,near:null,far:null,nc:null,fc:null,rocks:null,rc:null,hab:null,habP:new THREE.Vector3(),dust:null,
 yaw:null,lk:{yaw:0,pitch:0,drag:null,idle:0},bob:0,lastXZ:null,el:null,speed:10,scn:"",storm:0,stormT:0,alb:new THREE.Color(.62,.40,.27),built:false,ticks:null,lastNow:0,state:""};
const SUIT_KPA=29.6; // NASA EMU operating pressure, 29.6 kPa (4.3 psi): National Research Council (1997) "Advanced Technology for Human Support in Space"; NASA 2024 suit-pressure study keeps 4.3 psi as the preference
const SPEEDS=[[1,"1×",1/60],[10,"10×",1/6],[60,"60×",1],[300,"300×",5]];
// ---- local flat frame in metres around base: x east, y up, z south
function povOrigin(){const b=W.pts[0];if(!b)return false;if(POV.lat0===b.lat&&POV.lon0===b.lon)return true;
 POV.lat0=b.lat;POV.lon0=b.lon;POV.mLon=POV.mLat*Math.cos(b.lat*D2R);POV.e0=elev(b.lat,b.lon)||0;POV.near=POV.far=null;POV.yaw=null;POV.lastXZ=null;povHabitat();return true}
const pxz=(lat,lon)=>({x:(lon-POV.lon0)*POV.mLon,z:-(lat-POV.lat0)*POV.mLat});
const pll=(x,z)=>({lat:POV.lat0-z/POV.mLat,lon:POV.lon0+x/POV.mLon});
// small value noise, shared by the JS ground relief and rock scatter
function hsh(x,y){const s=Math.sin(x*127.1+y*311.7)*43758.5453;return s-Math.floor(s)}
function vn(x,y){const xi=Math.floor(x),yi=Math.floor(y),xf=x-xi,yf=y-yi,u=xf*xf*(3-2*xf),v=yf*yf*(3-2*yf);
 const a=hsh(xi,yi),b=hsh(xi+1,yi),c=hsh(xi,yi+1),d=hsh(xi+1,yi+1);return a+(b-a)*u+(c-a)*v+(a-b-c+d)*u*v}
// decorative micro-relief (labelled): gentle undulations finer than the elevation data
const micro=(x,z)=>(vn(x/34,z/34)-.5)*1.1+(vn(x/9,z/9)-.5)*.35;
function gH(x,z,dec){const ll=pll(x,z);return(elev(ll.lat,ll.lon)||POV.e0)-POV.e0+(dec?micro(x,z):0)}
// ---- ground shader: real shape, Viking-tinted colour, decorative fine texture, sun lighting, haze
const GVS=`varying vec3 vP;varying vec3 vN;void main(){vP=position;vN=normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`;
const GFS=`uniform vec3 sun,sunC,amb,fogC,alb,camP;uniform float fogD,det,storm;varying vec3 vP;varying vec3 vN;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n(vec2 p){vec2 i=floor(p),f=fract(p),u=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),u.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),u.x),u.y);}
float fb(vec2 p){float s=0.,a=.5;for(int k=0;k<5;k++){s+=a*n(p);p*=2.03;a*=.5;}return s;}
void main(){float d=length(vP-camP);vec3 N=normalize(vN);
 float fd=det*clamp(1.-d/220.,0.,1.);
 if(fd>0.){vec2 q=vP.xz*1.7;float e=.25,c=fb(q),gx=fb(q+vec2(e,0))-c,gz=fb(q+vec2(0,e))-c;N=normalize(N+vec3(-gx,0.,-gz)*1.6*fd);
  vec2 r=vP.xz*.35;float c2=n(r),hx=n(r+vec2(.3,0))-c2,hz=n(r+vec2(0,.3))-c2;N=normalize(N+vec3(-hx,0.,-hz)*.9*fd);}
 float slope=1.-N.y;
 vec3 dust=alb*vec3(1.18,1.05,.95),rock=alb*vec3(.55,.47,.44);
 float pt=fb(vP.xz*.012)*.6+fb(vP.xz*.09)*.4;
 vec3 col=mix(dust,rock,smoothstep(.12,.42,slope+(pt-.5)*.25));
 col*=.9+.2*fb(vP.xz*.18);
 float fn=det*clamp(1.-d/28.,0.,1.); // extra close-up grain (decorative)
 if(fn>0.){vec2 g2=vP.xz*7.;float c3=n(g2),ux=n(g2+vec2(.15,0))-c3,uz=n(g2+vec2(0,.15))-c3;N=normalize(N+vec3(-ux,0.,-uz)*.9*fn);}
 if(fd>0.){float sp=n(vP.xz*16.);col*=mix(1.,.72,smoothstep(.84,.96,sp)*fd);col*=1.+.08*(n(vP.xz*23.)-.5)*fd;}
 if(fn>0.){float pb=n(vP.xz*41.);col*=mix(1.,.8,smoothstep(.86,.97,pb)*fn);col*=1.+.1*(n(vP.xz*63.)-.5)*fn;}
 float dif=max(dot(N,sun),0.);
 vec3 L=sunC*dif+amb*(.55+.45*N.y);
 col*=L;
 float f=1.-exp(-d*fogD);f=clamp(f,0.,1.);
 col=mix(col,fogC,f);
 gl_FragColor=vec4(pow(col,vec3(1./2.2)),1.);}`;
const GU={sun:{value:new THREE.Vector3(0,1,0)},sunC:{value:new THREE.Color()},amb:{value:new THREE.Color()},fogC:{value:new THREE.Color()},alb:{value:POV.alb},camP:{value:new THREE.Vector3()},fogD:{value:.00008},det:{value:1},storm:{value:0}};
const gNear=new THREE.ShaderMaterial({uniforms:GU,vertexShader:GVS,fragmentShader:GFS});
const gFar=new THREE.ShaderMaterial({uniforms:Object.assign({},GU,{det:{value:0}}),vertexShader:GVS,fragmentShader:GFS});
function grid(cx,cz,size,N,dec,sinkIn){const g=new THREE.PlaneGeometry(size,size,N,N);g.rotateX(-Math.PI/2);const p=g.attributes.position;
 for(let i=0;i<p.count;i++){const x=p.getX(i)+cx,z=p.getZ(i)+cz;let y=gH(x,z,dec);
  if(sinkIn){const dx=Math.abs(x-sinkIn.x),dz=Math.abs(z-sinkIn.z),m=Math.max(dx,dz)/sinkIn.half;if(m<1)y-=2.5*Math.min(1,(1-m)*6)}
  p.setXYZ(i,x,y,z)}g.computeVertexNormals();g.computeBoundingSphere();return g}
function povGround(x,z){
 if(!POV.near||Math.hypot(x-POV.nc.x,z-POV.nc.z)>420){POV.nc={x:Math.round(x/40)*40,z:Math.round(z/40)*40};const g=grid(POV.nc.x,POV.nc.z,1800,220,true,null);POV.nh={x0:POV.nc.x-900,z0:POV.nc.z-900,st:1800/220,N:220,p:g.attributes.position.array};
  if(POV.near){POV.near.geometry.dispose();POV.near.geometry=g}else{POV.near=new THREE.Mesh(g,gNear);POV.scene.add(POV.near)}POV.fc=null}
 if(!POV.far||!POV.fc||Math.hypot(x-POV.fc.x,z-POV.fc.z)>4000){POV.fc={x:Math.round(x/500)*500,z:Math.round(z/500)*500};const g=grid(POV.fc.x,POV.fc.z,36000,190,false,{x:POV.nc.x,z:POV.nc.z,half:880});
  if(POV.far){POV.far.geometry.dispose();POV.far.geometry=g}else{POV.far=new THREE.Mesh(g,gFar);POV.scene.add(POV.far)}}}
// ground height under the astronaut, matching the drawn near mesh (bilinear on its grid)
const _ray=new THREE.Raycaster(),_dn=new THREE.Vector3(0,-1,0);
// read the height straight from the near grid (same triangles as drawn): fast enough for every rock and every frame
function groundY(x,z){const G=POV.nh;if(G){const fx=(x-G.x0)/G.st,fz=(z-G.z0)/G.st;if(fx>=0&&fz>=0&&fx<G.N&&fz<G.N){const i=Math.floor(fx),j=Math.floor(fz),u=fx-i,v=fz-j,W1=G.N+1,
 y=k=>G.p[k*3+1],a=y(j*W1+i),b=y(j*W1+i+1),c=y((j+1)*W1+i),d=y((j+1)*W1+i+1);
 return u+v<=1?a+(b-a)*u+(c-a)*v:d+(c-d)*(1-u)+(b-d)*(1-v)}}return gH(x,z,true)}
// ---- sky dome: butterscotch by day, blue around a low sun (as seen from Mars rovers), dark at night; dust storm turns it brown
const SKY=new THREE.Mesh(new THREE.SphereGeometry(50000,32,16),new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,uniforms:{sun:GU.sun,storm:{value:0},el:{value:20}},
 vertexShader:`varying vec3 vD;void main(){vD=normalize(position);vec4 p=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_Position=p.xyww;}`,
 fragmentShader:`uniform vec3 sun;uniform float storm,el;varying vec3 vD;
 void main(){float up=clamp(vD.y,-.1,1.),day=smoothstep(-6.,8.,el),mu=max(dot(normalize(vD),sun),0.);
  vec3 hor=vec3(.80,.62,.46),zen=vec3(.50,.36,.28);vec3 c=mix(hor,zen,pow(max(up,0.),.6));
  vec3 blue=vec3(.45,.62,.85);c=mix(c,blue,pow(mu,8.)*(.25+.55*(1.-smoothstep(0.,25.,el))));
  c+=vec3(1.,.97,.92)*smoothstep(.9994,.9998,mu)*1.4;
  vec3 night=vec3(.02,.02,.035);c=mix(night,c,day);
  c=mix(c,vec3(.55,.36,.22)*(.35+.65*day),storm*.85);
  gl_FragColor=vec4(pow(c,vec3(1./2.2)),1.);}`}));
SKY.frustumCulled=false;SKY.renderOrder=-1;POV.scene.add(SKY);
// ---- decorative rocks scattered on the ground near the astronaut (deterministic, so the same spot always looks the same)
const sunL=new THREE.DirectionalLight(0xffffff,1),ambL=new THREE.HemisphereLight(0xd8b08a,0x5a3a28,.6);POV.scene.add(sunL,ambL);
POV.scene.fog=new THREE.FogExp2(0xc8a07c,.00008);
(function(){const geo=new THREE.IcosahedronGeometry(1,1),p=geo.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),k=.75+.45*hsh(x*7.1+z,y*3.3);p.setXYZ(i,x*k,y*k*.62,z*k)}geo.computeVertexNormals();
 const m=new THREE.MeshLambertMaterial({color:0xffffff});POV.rocks=new THREE.InstancedMesh(geo,m,1400);POV.rocks.instanceMatrix.setUsage(THREE.DynamicDrawUsage);POV.rocks.instanceColor=new THREE.InstancedBufferAttribute(new Float32Array(1400*3).fill(1),3);POV.rocks.count=0;POV.rocks.frustumCulled=false;POV.scene.add(POV.rocks)})();
const _m4=new THREE.Matrix4(),_q=new THREE.Quaternion(),_s=new THREE.Vector3(),_e=new THREE.Euler(),_c=new THREE.Color();
function povRocks(x,z){if(POV.rc&&Math.hypot(x-POV.rc.x,z-POV.rc.z)<35)return;POV.rc={x,z};let n=0;const C=5,Rr=190;
 for(let gx=Math.floor((x-Rr)/C);gx<=Math.floor((x+Rr)/C);gx++)for(let gz=Math.floor((z-Rr)/C);gz<=Math.floor((z+Rr)/C);gz++){
  const r=hsh(gx*.731,gz*1.37);if(r>.42)continue;const px=(gx+hsh(gx,gz*2.1))*C,pz=(gz+hsh(gx*3.3,gz))*C;if((px-x)**2+(pz-z)**2>Rr*Rr)continue;
  if(Math.hypot(px-POV.habP.x,pz-POV.habP.z)<26)continue;
  const big=hsh(gx*9.1,gz*4.7),sz=.08+.5*Math.pow(big,6)+.12*r;const y=groundY(px,pz);
  _e.set(hsh(gx,gz*5)*.6,hsh(gx*2,gz)*6.28,hsh(gx*7,gz*3)*.6);_q.setFromEuler(_e);_s.set(sz*(1+hsh(gx,gz*9)*.6),sz,sz);
  _m4.compose(new THREE.Vector3(px,y+sz*.15,pz),_q,_s);POV.rocks.setMatrixAt(n,_m4);const t=.55+.35*hsh(gx*4,gz*4);_c.copy(POV.alb).multiplyScalar(t*1.1).lerp(new THREE.Color(.24,.18,.15),.35);POV.rocks.setColorAt(n,_c);if(++n>=1400)break}
 POV.rocks.count=n;POV.rocks.instanceMatrix.needsUpdate=true;if(POV.rocks.instanceColor)POV.rocks.instanceColor.needsUpdate=true}
// ---- concept habitat at base (decorative, labelled): two modules, a dome, a tunnel, solar arrays, a mast, a rover
function povHabitat(){if(POV.hab){POV.scene.remove(POV.hab)}const g=new THREE.Group(),wht=new THREE.MeshStandardMaterial({color:0xe6e1d8,roughness:.75,metalness:.1}),gry=new THREE.MeshStandardMaterial({color:0x8d8a86,roughness:.6,metalness:.4}),
 pan=new THREE.MeshStandardMaterial({color:0x1d2c4a,roughness:.35,metalness:.6}),win=new THREE.MeshStandardMaterial({color:0x223,emissive:0xffc98a,emissiveIntensity:.0,roughness:.2});
 const cyl=(r,l,m)=>{const c=new THREE.Mesh(new THREE.CylinderGeometry(r,r,l,28,1),m);c.rotation.z=Math.PI/2;return c};
 const A=cyl(2.1,9,wht);A.position.set(-6.5,2.6,0);const B=cyl(2.1,8,wht);B.position.set(7,2.6,0);
 const dome=new THREE.Mesh(new THREE.SphereGeometry(3.4,32,16,0,Math.PI*2,0,Math.PI/2),wht);dome.position.set(0,1.6,0);const ring=new THREE.Mesh(new THREE.CylinderGeometry(3.45,3.45,1.6,32),gry);ring.position.set(0,.8,0);
 const t1=cyl(1,3,gry);t1.position.set(-2.4,2.2,0);const t2=cyl(1,3.5,gry);t2.position.set(3,2.2,0);
 [A,B].forEach(m=>{for(const s of[-1,1])for(const k of[-1,1]){const leg=new THREE.Mesh(new THREE.CylinderGeometry(.12,.12,1.2,8),gry);leg.position.set(m.position.x+k*3,.6,s*1.3);g.add(leg)}
  const w=new THREE.Mesh(new THREE.BoxGeometry(1.2,.5,.05),win);w.position.set(m.position.x,3,2.12);g.add(w);POV.win=win});
 g.add(A,B,dome,ring,t1,t2);
 for(let a=0;a<2;a++){const arr=new THREE.Group();for(let k=0;k<4;k++){const p=new THREE.Mesh(new THREE.BoxGeometry(2.2,.06,1.3),pan);p.position.set(k*2.35,0,0);arr.add(p)}
  const post=new THREE.Mesh(new THREE.CylinderGeometry(.06,.06,1.1,6),gry);post.position.set(3.5,-.55,0);arr.add(post);arr.rotation.x=-.5;arr.position.set(-16+a*.2,1.3,-6+a*3.2);g.add(arr)}
 const mast=new THREE.Mesh(new THREE.CylinderGeometry(.08,.08,6,8),gry);mast.position.set(2,6.5,-1);const dish=new THREE.Mesh(new THREE.SphereGeometry(1,20,10,0,Math.PI*2,0,Math.PI/3),wht);dish.position.set(2,9.4,-1);dish.rotation.x=-.9;g.add(mast,dish);
 const rv=new THREE.Group(),body=new THREE.Mesh(new THREE.BoxGeometry(4.2,1.3,2.3),wht);body.position.y=1.5;const cab=new THREE.Mesh(new THREE.BoxGeometry(1.6,.9,2.1),gry);cab.position.set(1.4,2.5,0);rv.add(body,cab);
 for(let i=0;i<3;i++)for(const s of[-1,1]){const wl=new THREE.Mesh(new THREE.CylinderGeometry(.55,.55,.4,16),gry);wl.rotation.x=Math.PI/2;wl.position.set(-1.4+i*1.4,.55,s*1.35);rv.add(wl)}
 rv.position.set(15,0,3);rv.rotation.y=-.3;g.add(rv);
 // place it a little behind the start, so the walk begins outside and the return walk ends facing it
 const R0=R&&R.S&&R.S.length>1?R.S:null;let dx=0,dz=40;if(R0){const a=pxz(R0[0].lat,R0[0].lon),k=Math.min(R0.length-1,4),b=pxz(R0[k].lat,R0[k].lon),L=Math.hypot(b.x-a.x,b.z-a.z)||1;dx=-(b.x-a.x)/L*40;dz=-(b.z-a.z)/L*40}
 g.traverse(m=>{const mt=m.material;if(mt&&mt.color&&POV.lin&&!mt._lin){mt._lin=1;mt.color.convertSRGBToLinear();if(mt.emissive)mt.emissive.convertSRGBToLinear()}});POV.habP.set(dx,0,dz);POV.habP.y=gH(dx,dz,true);g.position.copy(POV.habP);g.rotation.y=Math.atan2(dx,dz);POV.hab=g;POV.scene.add(g);POV.rc=null}
// ---- dust (storm only)
(function(){const n=2600,geo=new THREE.BufferGeometry(),p=new Float32Array(n*3);for(let i=0;i<n;i++){p[i*3]=(Math.random()-.5)*160;p[i*3+1]=Math.random()*40;p[i*3+2]=(Math.random()-.5)*160}
 geo.setAttribute("position",new THREE.BufferAttribute(p,3));POV.dust=new THREE.Points(geo,new THREE.PointsMaterial({color:0xc89a6a,size:.16,transparent:true,opacity:0,depthWrite:false}));POV.dust.frustumCulled=false;POV.scene.add(POV.dust)})();
// ---- gloves (decorative): forearms, cuffs, hands; left wrist carries a small display
(function(){const o=POV.ov;o.add(new THREE.HemisphereLight(0xfff1e0,0x4a3226,1.1));const dl=new THREE.DirectionalLight(0xffffff,.8);dl.position.set(.4,1,.6);o.add(dl);POV.ovSun=dl;
 const fab=new THREE.MeshStandardMaterial({color:0xb9b1a4,roughness:.97}),glv=new THREE.MeshStandardMaterial({color:0x8f877c,roughness:.95}),dark=new THREE.MeshStandardMaterial({color:0x2e3238,roughness:.5,metalness:.5}),
  scr=new THREE.MeshStandardMaterial({color:0x0b1720,emissive:0x38bdf8,emissiveIntensity:.55,roughness:.3});
 // wrist at the group origin; forearm runs down and back out of view, hand points forward with a slight downward bend
 function hand(side){const g=new THREE.Group(),A=.95,ring=new THREE.MeshStandardMaterial({color:0x6b7a8f,roughness:.35,metalness:.75});
  // forearm (suit sleeve) runs down and back out of view
  const arm=new THREE.Mesh(new THREE.CylinderGeometry(.05,.064,.55,20),fab);arm.rotation.x=Math.PI/2+A;arm.position.set(0,-Math.sin(A)*.3,Math.cos(A)*.3);g.add(arm);
  // metal wrist ring (glove disconnect) and flared glove gauntlet
  const cuff=new THREE.Mesh(new THREE.TorusGeometry(.056,.012,10,28),ring);cuff.rotation.x=A;cuff.position.set(0,-Math.sin(A)*.03,Math.cos(A)*.03);g.add(cuff);
  const hd=new THREE.Group();hd.rotation.x=.1;g.add(hd);g.userData.hd=hd;
  // padded back of the hand
  const palm=new THREE.Mesh(new THREE.SphereGeometry(.07,24,16),glv);palm.scale.set(1.12,.52,1.3);palm.position.set(0,.004,-.07);hd.add(palm);
  const pad=new THREE.Mesh(new THREE.SphereGeometry(.05,20,12),new THREE.MeshStandardMaterial({color:0x6e675e,roughness:.95}));pad.scale.set(.85,.16,.95);pad.position.set(0,.034,-.075);hd.add(pad);
  const wr=new THREE.Mesh(new THREE.SphereGeometry(.058,20,14),glv);wr.scale.set(1,.8,1.1);wr.position.set(0,-.004,-.012);hd.add(wr);
  // four thick fingers, curled down
  for(let f=0;f<4;f++){const fg=new THREE.Group(),r=.0185,L1=.05-.004*Math.abs(f-1.5),seg1=new THREE.Mesh(new THREE.CylinderGeometry(r,r*1.04,L1,12),glv),kn=new THREE.Mesh(new THREE.SphereGeometry(r*1.02,12,10),glv),k2=new THREE.Group(),seg2=new THREE.Mesh(new THREE.SphereGeometry(r*.98,12,10),glv);
   seg1.rotation.x=Math.PI/2;seg1.position.z=-L1/2;k2.position.z=-L1;k2.rotation.x=-.85;seg2.scale.set(1,1,1.9);seg2.position.z=-.018;k2.add(seg2);kn.position.z=-L1;fg.add(seg1,kn,k2);
   fg.position.set((f-1.5)*.034*side,-.004,-.14+.008*Math.abs(f-1.5));fg.rotation.x=-.35;hd.add(fg)}
  // thumb along the inner side
  const th=new THREE.Group(),t1=new THREE.Mesh(new THREE.SphereGeometry(.02,12,10),glv);t1.scale.set(1,1,2.4);t1.position.z=-.035;th.add(t1);
  th.position.set(-.066*side,-.012,-.07);th.rotation.set(-.3,-side*.55,0);hd.add(th);
  return g}
 POV.gp={x:.23,y:.22,z:.52,rx:.25,ry:.06,rz:.25};
 POV.hL=hand(-1);POV.hR=hand(1);POV.hL.scale.setScalar(.72);POV.hR.scale.setScalar(.72);o.add(POV.hL,POV.hR)})();
// ---- sun position (real: elevation from the planner's sun model, azimuth from the same hour angle)
function sunDir(lat,dec,hr){const H=(hr-12)*15*D2R,phi=lat*D2R,de=dec*D2R;const el=Math.asin(Math.sin(phi)*Math.sin(de)+Math.cos(phi)*Math.cos(de)*Math.cos(H));
 const az=Math.atan2(Math.sin(H),Math.cos(H)*Math.sin(phi)-Math.tan(de)*Math.cos(phi))+Math.PI;return{el:el/D2R,v:new THREE.Vector3(Math.sin(az)*Math.cos(el),Math.sin(el),-Math.cos(az)*Math.cos(el))}}
// ---- Viking colour at the site: tints the ground so each place gets its own colour
function povAlbedo(){try{const im=BASE.viking&&BASE.viking.tex&&BASE.viking.tex.image;if(!im||!im.width)return;const cv=document.createElement("canvas");cv.width=cv.height=1;const x=cv.getContext("2d");
 const u=(POV.lon0+180)/360*im.width,v=(90-POV.lat0)/180*im.height;x.drawImage(im,u-3,v-3,6,6,0,0,1,1);const d=x.getImageData(0,0,1,1).data;
 const r=d[0]/255,g=d[1]/255,b=d[2]/255,l=.3*r+.59*g+.11*b;if(l<.02)return;POV.vik=[r,g,b];
 const red=Math.min(1,Math.max(0,((r-b)/(r+.001)-.1)*2.2)),k=Math.min(1.25,Math.max(.8,l/.3));
 POV.alb.setRGB(.46+.28*red,.36+.10*red,.32-.03*red).multiplyScalar(k).convertSRGBToLinear()}catch(e){}}
// ---- HUD (HTML over the canvas)
const CARD=["N","NE","E","SE","S","SW","W","NW"];
function povBuild(){if(POV.el)return;const el=document.createElement("div");el.className="pov";el.hidden=true;el.setAttribute("role","region");el.setAttribute("aria-label","Helmet view: what the astronaut sees, with simulated suit readouts");
 let tk="";for(let d=-360;d<=720;d+=5){const big=d%45===0,lab=big?CARD[((d%360)+360)%360/45]:(d%15===0?String(((d%360)+360)%360).padStart(3,"0"):"");tk+=`<i class="${big?"b":d%15===0?"m":""}" style="left:${(d+360)*4}px">${lab?`<em>${lab}</em>`:""}</i>`}
 el.innerHTML=`<div class="pv-visor" aria-hidden="true"></div><div class="pv-glare" aria-hidden="true"></div><div class="pv-tint" aria-hidden="true"></div>
 <div class="pv-cmp" aria-hidden="true"><div class="pv-tape">${tk}</div><b data-p="hdg"></b><span class="pv-car"></span><span class="pv-bm" data-p="bm" title="Base">⌂</span></div>
 <div class="pv-l pv-blk"><div class="pv-bar"><i></i></div><div class="pv-hd"><span class="pv-ic" aria-hidden="true"></span><span data-p="lt">Life support</span></div>
  <div class="pv-ln"><span>O₂</span><b data-p="o2"></b><span class="pv-sep">//</span><span>Suit p</span><b>${SUIT_KPA} kPa</b></div>
  <div class="pv-ln"><span>Suit time left</span><b data-p="tl"></b><span class="pv-sep">//</span><span>Reserve</span><b data-p="rs"></b></div>
  <div class="pv-ln"><span>CO₂</span><b data-p="co2"></b><span class="pv-sep">//</span><span>HR</span><b data-p="hr"></b><span class="pv-sim">SIM</span></div>
  <div class="pv-ln"><span>EVA time</span><b data-p="eva"></b><span class="pv-sep">//</span><span>Local time</span><b data-p="lt2"></b></div></div>
 <div class="pv-r pv-blk"><div class="pv-bar"><i></i></div>
  <div class="pv-ln"><span>Batt</span><b data-p="bat"></b><span class="pv-sep">//</span><span>Water</span><b data-p="h2o"></b></div>
  <div class="pv-ln"><span>Way home</span><b data-p="home"></b><span class="pv-sep">//</span><span data-p="bub"></span></div>
  <div class="pv-ln"><span>Comms</span><b data-p="com" class="pv-com"></b></div>
  <div class="pv-ln pv-dim"><span class="pv-simtag">SIMULATED</span> <button type="button" class="pv-info" aria-expanded="false">What is real?</button></div></div>
 <div class="pv-alert" role="alert" hidden><b data-p="at"></b><span data-p="as"></span></div>
 <div class="pv-mark" aria-hidden="true"><span class="pv-tri"></span><span><b>HAB-01</b> <i data-p="hd"></i></span><em data-p="hs"></em></div>
 <div class="pv-mini"><div class="pv-mf"></div><span class="pv-me" aria-hidden="true"></span><span class="pv-mn" aria-hidden="true">N</span><span class="pv-ms">mini-map</span></div>
 <div class="pv-ctl"><button type="button" class="pv-play">Walk ▶</button>
  <div class="pv-seg" role="group" aria-label="Walking speed">${SPEEDS.map(([k,l])=>`<button type="button" data-s="${k}" aria-pressed="${k===10}">${l}</button>`).join("")}</div>
  <span class="pv-clk" data-p="clk"></span>
  <select class="pv-scn" aria-label="Practice situation"><option value="">Nominal</option><option value="storm">Dust storm</option><option value="solar">Solar event</option><option value="leak">Suit leak</option></select>
  <button type="button" class="pv-map">Map</button><button type="button" class="pv-x" aria-label="Leave helmet view">Exit</button></div>
 <div class="pv-real" hidden><b>What is real here</b><p>Ground shape: real elevation data (the same used to plan the route). Ground colour: tinted from the NASA Viking colour mosaic. Sun position: computed for the planned date and time. Mini-map: the real map.</p>
  <p>Readouts: simulated from the planner's model (oxygen, water, battery, suit time). Suit pressure: NASA EMU operating pressure, 29.6 kPa (4.3 psi). CO₂ and heart rate: illustrative only (SIM).</p>
  <p>Decorative, not data: small rocks, fine ground texture, the habitat, the gloves, storm dust.</p></div>
 <div class="pv-hint" aria-hidden="true">Drag to look around</div>`;
 (document.querySelector(".atlas")||document.body).appendChild(el);POV.el=el;POV.tape=el.querySelector(".pv-tape");
 el.querySelector(".pv-x").onclick=()=>hudSet(false);
 el.querySelector(".pv-map").onclick=()=>{HUD.map=true;document.querySelector(".atlas")?.classList.add("hud-map");hudMapBtn();const hb=$("hud-back");if(hb)hb.textContent="Back to helmet view"};
 el.querySelector(".pv-play").onclick=()=>{const EP=EM.plan;if(EM.scn&&EP&&EP.pts&&EP.pts.length>1){if(!HUD.play&&EM.el>=EP.pts[EP.pts.length-1].tm-.01)EM.el=0;HUD.play=!HUD.play;HUD.lastT=0;if(HUD.play)requestAnimationFrame(hudTick);return}const tot=R&&R.S.length>1?R.S[R.S.length-1].t*60:0;if(!tot)return;if(!HUD.play&&BUB.tMin>=tot-.5)BUB.tMin=0;HUD.play=!HUD.play;HUD.lastT=0;if(HUD.play)requestAnimationFrame(hudTick)};
 el.querySelectorAll(".pv-seg button").forEach(b=>b.onclick=()=>{POV.speed=+b.dataset.s;HUD.speed=SPEEDS.find(s=>s[0]===POV.speed)[2];el.querySelectorAll(".pv-seg button").forEach(x=>x.setAttribute("aria-pressed",String(x===b)))});
 el.querySelector(".pv-scn").onchange=e=>{POV.scn=e.target.value;HUD.play=false;emSet(e.target.value)};
 const inf=el.querySelector(".pv-info"),real=el.querySelector(".pv-real");inf.onclick=()=>{real.hidden=!real.hidden;inf.setAttribute("aria-expanded",String(!real.hidden))};
 // drag to look around; it eases back to the walking direction after a few seconds
 el.addEventListener("pointerdown",e=>{if(e.target.closest("button,select,.pv-real,.pv-mini"))return;POV.lk.drag={x:e.clientX,y:e.clientY,yaw:POV.lk.yaw,pitch:POV.lk.pitch};el.setPointerCapture(e.pointerId);el.classList.add("pv-dragging")});
 el.addEventListener("pointermove",e=>{const d=POV.lk.drag;if(!d)return;POV.lk.yaw=d.yaw-(e.clientX-d.x)*.18;POV.lk.pitch=Math.max(-60,Math.min(50,d.pitch+(e.clientY-d.y)*.15));POV.lk.idle=performance.now()});
 const up=()=>{POV.lk.drag=null;POV.lk.idle=performance.now();el.classList.remove("pv-dragging")};el.addEventListener("pointerup",up);el.addEventListener("pointercancel",up);
 el.addEventListener("dblclick",e=>{if(!e.target.closest("button,select"))POV.lk.yaw=POV.lk.pitch=0});
 HUD.speed=SPEEDS[1][2]}
const pset=(k,v)=>{const n=POV.el.querySelector(`[data-p="${k}"]`);if(n&&n.textContent!==v)n.textContent=v};
const hms=m=>{m=Math.max(0,m);const h=Math.floor(m/60),mm=Math.floor(m%60),s=Math.floor(m*60%60);return`${String(h).padStart(2,"0")}:${String(mm).padStart(2,"0")}:${String(s).padStart(2,"0")}`};
const angDiff=(a,b)=>((b-a+540)%360)-180;
// ---- one frame of the helmet view
const _v=new THREE.Vector3(),_w=new THREE.Vector3(),_cc=new THREE.Color();
function povFrame(now){const host=renderer.domElement,Wd=host.clientWidth,Ht=host.clientHeight;if(!povOrigin())return false;const P=hudPose();if(!P)return false;
 if(!POV.built){POV.built=true;povAlbedo()}
 const dt=Math.min(.1,(now-(POV.lastNow||now))/1000);POV.lastNow=now;
 const a=pxz(P.lat,P.lon);povGround(a.x,a.z);povRocks(a.x,a.z);
 // heading along the route, smoothed
 let tYaw=POV.yaw??0;if(P.next){const b=pxz(P.next.lat,P.next.lon);if(Math.hypot(b.x-a.x,b.z-a.z)>1)tYaw=(Math.atan2(b.x-a.x,-(b.z-a.z))/D2R+360)%360}
 if(POV.yaw===null)POV.yaw=tYaw;POV.yaw=(POV.yaw+angDiff(POV.yaw,tYaw)*Math.min(1,dt*2.2)+360)%360;
 if(!POV.lk.drag&&now-POV.lk.idle>3500&&HUD.play){POV.lk.yaw*=Math.max(0,1-dt*1.5);POV.lk.pitch*=Math.max(0,1-dt*1.5)}
 // step bob from distance actually walked (off when fast-forwarding)
 let moved=0;if(POV.lastXZ)moved=Math.hypot(a.x-POV.lastXZ.x,a.z-POV.lastXZ.z);POV.lastXZ={x:a.x,z:a.z};
 const walkReal=HUD.play&&POV.speed<=60&&moved>0&&moved<40;if(walkReal)POV.bob+=dt*Math.PI*1.8;const bobA=walkReal?(POV.speed<=1?1:POV.speed<=10?.75:.4):0;POV.bobA=(POV.bobA||0)+(bobA-(POV.bobA||0))*Math.min(1,dt*4);
 const gy=groundY(a.x,a.z),by=Math.abs(Math.sin(POV.bob))*.045*POV.bobA,roll=Math.sin(POV.bob)*.012*POV.bobA;
 const yaw=(POV.yaw+POV.lk.yaw)*D2R,pitch=(-7+POV.lk.pitch)*D2R;
 POV.cam.position.set(a.x,gy+1.72+by,a.z);_v.set(Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),-Math.cos(yaw)*Math.cos(pitch));
 POV.cam.up.set(Math.cos(yaw)*roll,1,Math.sin(yaw)*roll).normalize();POV.cam.lookAt(_w.copy(POV.cam.position).add(_v));
 POV.cam.aspect=Wd/Ht;POV.cam.fov=Wd<=760?78:68;POV.cam.updateProjectionMatrix();GU.camP.value.copy(POV.cam.position);
 // sun, sky and haze for the planned time; storm blends in
 const hr=R&&R.sunH?R.sunH(BUB.tMin/60):12,MT=marsTime(planMs()),S=sunDir(P.lat,MT.dec,hr);GU.sun.value.copy(S.v);SKY.material.uniforms.el.value=S.el;
 POV.storm+=((POV.scn==="storm"?1:0)-POV.storm)*Math.min(1,dt*.6);const st=POV.storm,day=Math.min(1,Math.max(0,(S.el+4)/14));
 GU.sunC.value.setRGB(1.35,1.18,1.0).multiplyScalar(day*(1-.8*st)*Math.min(1,Math.max(.25,S.el/12)));GU.amb.value.setRGB(.50,.37,.29).multiplyScalar(.08+.36*day).lerp(_cc.setRGB(.42,.28,.18),st*.6);
 GU.fogC.value.setRGB(.66,.50,.38).multiplyScalar(.15+.85*day).lerp(_cc.setRGB(.45,.30,.19).multiplyScalar(.4+.6*day),st);GU.fogD.value=.00007+st*.006;SKY.material.uniforms.storm.value=st;
 gFar.uniforms.det.value=0;sunL.position.copy(S.v).multiplyScalar(100);sunL.intensity=1.2*day*(1-.75*st);ambL.intensity=.25+.5*day;
 POV.scene.fog.color.copy(GU.fogC.value);POV.scene.fog.density=GU.fogD.value;
 if(POV.win)POV.win.emissiveIntensity=day<.5?1.2:0;
 const D=POV.dust;D.material.opacity=st*.75;if(st>.02){const p=D.geometry.attributes.position;for(let i=0;i<p.count;i++){let x=p.getX(i)+dt*(18+6*Math.sin(i)),y=p.getY(i)-dt*.5,z=p.getZ(i)+dt*4;if(x>80)x-=160;if(y<0)y+=40;if(z>80)z-=160;p.setXYZ(i,x,y,z)}p.needsUpdate=true;D.position.set(a.x,gy-2,a.z)}
 // draw: world, then gloves on top
 renderer.setScissorTest(false);renderer.setViewport(0,0,Wd,Ht);renderer.setClearColor(0x000000,1);
 const enc=renderer.outputEncoding;renderer.outputEncoding=THREE.sRGBEncoding;if(!POV.lin){POV.lin=1;[POV.scene,POV.ov].forEach(o=>o.traverse(m=>{const mt=m.material;if(mt&&mt.color&&!mt.isShaderMaterial&&!mt._lin){mt._lin=1;mt.color.convertSRGBToLinear();if(mt.emissive)mt.emissive.convertSRGBToLinear()}}))}
 SKY.position.copy(POV.cam.position);_renderHud(POV.scene,POV.cam);
 renderer.clearDepth();POV.ovCam.aspect=Wd/Ht;POV.ovCam.updateProjectionMatrix();const ph=Wd<=760,sw=Math.sin(POV.bob*.5)*.012*POV.bobA;
 POV.ovCam.fov=POV.cam.fov;POV.ovCam.updateProjectionMatrix();POV.hL.visible=POV.hR.visible=!ph;const G=POV.gp;POV.hL.position.set(-G.x+sw,-G.y-by*.6,-G.z);POV.hL.rotation.set(G.rx,-G.ry,G.rz);POV.hR.position.set(G.x+.01+sw,-G.y-.01-by*.6,-G.z-.02);POV.hR.rotation.set(G.rx,G.ry,-G.rz);
 POV.ovSun.intensity=.3+.7*day*(1-.6*st);const ac=renderer.autoClear;renderer.autoClear=false;_renderHud(POV.ov,POV.ovCam);renderer.autoClear=ac;renderer.outputEncoding=enc;
 // mini-map: the real map, top-down, heading-up, around the astronaut
 const mm=POV.el&&POV.el.querySelector(".pv-mini");if(mm&&!mm.hidden){const r=mm.getBoundingClientRect(),hr2=host.getBoundingClientRect(),x=r.left-hr2.left,y=r.top-hr2.top,w=r.width,h=r.height;
  flight=null;vel=null;rangeTarget=null;spinning=false;CAM.lat=P.lat;CAM.lon=P.lon;CAM.range=(ph?2.2:3.2)/RM;CAM.tilt=0;CAM.heading=POV.yaw*D2R;applyCamera();camera.aspect=w/h;camera.updateProjectionMatrix();camera.updateMatrixWorld();
  atmU.C.value.set(0,0,0).applyMatrix4(camera.matrixWorldInverse);
  renderer.setScissorTest(true);renderer.setViewport(x,Ht-y-h,w,h);renderer.setScissor(x,Ht-y-h,w,h);renderer.setClearColor(0x06080f,1);renderer.clear();_renderHud(scene,camera);renderer.setScissorTest(false);renderer.setViewport(0,0,Wd,Ht)}
 povDrill();povDrillTick();povHud(P,a,now);return true}
// ---- drills in 3D: a ribbon on the ground along the escape route, and a light beacon at the destination
function povDrill(){const P=EM.plan,want=POV.scn&&P&&P.pts&&P.pts.length>1?P:null;if(want===POV.drillOf)return;POV.drillOf=want;
 (POV.drill||[]).forEach(o=>{POV.scene.remove(o);o.geometry.dispose()});POV.drill=[];if(!want)return;
 const col=want.scn==="storm"?0xf2b84b:0xff4b3a,pts=[];
 for(let i=0;i<want.pts.length;i++){const q=pxz(want.pts[i].lat,want.pts[i].lon);if(i){const p0=pts[pts.length-1],L=Math.hypot(q.x-p0.x,q.z-p0.z),n=Math.ceil(L/6);for(let k=1;k<n;k++)pts.push({x:p0.x+(q.x-p0.x)*k/n,z:p0.z+(q.z-p0.z)*k/n})}pts.push(q)}
 const pos=[],idx=[],w=.2;for(let i=0;i<pts.length;i++){const p=pts[i],q=pts[Math.min(pts.length-1,i+1)],r=pts[Math.max(0,i-1)],dx=q.x-r.x,dz=q.z-r.z,L=Math.hypot(dx,dz)||1,nx=-dz/L*w,nz=dx/L*w,y=groundY(p.x,p.z)+.06;
  pos.push(p.x+nx,y,p.z+nz,p.x-nx,y,p.z-nz);if(i){const b=(i-1)*2;idx.push(b,b+1,b+2,b+1,b+3,b+2)}}
 const g=new THREE.BufferGeometry();g.setAttribute("position",new THREE.Float32BufferAttribute(pos,3));g.setIndex(idx);
 const rib=new THREE.Mesh(g,new THREE.MeshBasicMaterial({color:col,transparent:true,opacity:.7,depthWrite:false,side:THREE.DoubleSide,fog:false,polygonOffset:true,polygonOffsetFactor:-2}));rib.renderOrder=2;POV.scene.add(rib);POV.drill.push(rib);
 const t=pxz(want.target.lat,want.target.lon),ty=groundY(t.x,t.z),bc=new THREE.Mesh(new THREE.CylinderGeometry(.6,.6,60,16,1,true),new THREE.MeshBasicMaterial({color:col,transparent:true,opacity:.35,depthWrite:false,side:THREE.DoubleSide,fog:false}));
 bc.position.set(t.x,ty+30,t.z);POV.scene.add(bc);POV.drill.push(bc);POV.drillT={x:t.x,y:ty,z:t.z};
 POV.drillRov=null;if(want.kind==="pickup"&&want.rover&&want.rover.length>1){const rp=want.rover.map(q=>pxz(q.lat,q.lon)),cum=[0];for(let i=1;i<rp.length;i++)cum.push(cum[i-1]+Math.hypot(rp[i].x-rp[i-1].x,rp[i].z-rp[i-1].z));
  const wht=new THREE.MeshStandardMaterial({color:0xe6e1d8,roughness:.75}),gry=new THREE.MeshStandardMaterial({color:0x8d8a86,roughness:.6,metalness:.4});[wht,gry].forEach(m=>{m.color.convertSRGBToLinear()});
  const rv=new THREE.Group(),body=new THREE.Mesh(new THREE.BoxGeometry(2.3,1.3,4.2),wht);body.position.y=1.5;const cab=new THREE.Mesh(new THREE.BoxGeometry(2.1,.9,1.6),gry);cab.position.set(0,2.5,-1.4);rv.add(body,cab);
  for(let i=0;i<3;i++)for(const sd of[-1,1]){const wl=new THREE.Mesh(new THREE.CylinderGeometry(.55,.55,.4,16),gry);wl.rotation.z=Math.PI/2;wl.position.set(sd*1.35,.55,-1.4+i*1.4);rv.add(wl)}
  const lamp=new THREE.Mesh(new THREE.SphereGeometry(.25,10,8),new THREE.MeshBasicMaterial({color:0x7dd3fc}));lamp.position.set(0,3.1,-1.4);rv.add(lamp);
  POV.scene.add(rv);POV.drill.push(rv);POV.drillRov={g:rv,p:rp,cum,L:cum[cum.length-1]}}}
function povDrillTick(){const R2=POV.drillRov,P=EM.plan;if(!R2||!P)return;const end=P.pts[P.pts.length-1].tm,f=EM.el>=end-.01?1:Math.max(0,Math.min(1,(EM.el-EMC.roverPrepMin)/Math.max(.01,P.tRover-EMC.roverPrepMin))),d=f*Math.max(0,R2.L-9);let i=1;while(i<R2.cum.length-1&&R2.cum[i]<d)i++;
 const a=R2.p[i-1],b=R2.p[i],u=Math.max(0,Math.min(1,(d-R2.cum[i-1])/Math.max(1e-6,R2.cum[i]-R2.cum[i-1]))),x=a.x+(b.x-a.x)*u,z=a.z+(b.z-a.z)*u;
 R2.g.position.set(x,groundY(x,z),z);R2.g.rotation.y=Math.atan2(-(b.x-a.x),-(b.z-a.z))}
// ---- HUD numbers, states and the HAB marker
function povHud(P,a,now){const el=POV.el;if(!el)return;const B=BUB.res,C=caps(),EP=EM.plan,drill=!!(POV.scn&&EP&&EP.pts&&EP.pts.length>1);
 const hdg=(POV.yaw+POV.lk.yaw+360)%360;POV.tape.style.transform=`translateX(${-(hdg+360)*4}px)`;pset("hdg",`${CARD[Math.round(hdg/45)%8]} [${String(Math.round(hdg)%360).padStart(3,"0")}°]`);
 const hp=POV.habP,dH=Math.hypot(hp.x-a.x,hp.z-a.z),bH=(Math.atan2(hp.x-a.x,-(hp.z-a.z))/D2R+360)%360,rel=angDiff(hdg,bH);
 el.querySelector(".pv-bm").style.transform=`translateX(${Math.max(-46,Math.min(46,rel))*4}px)`;el.querySelector(".pv-bm").classList.toggle("off",Math.abs(rel)>46);
 const u=B&&B.used,o2=u?Math.max(0,100*(1-u.o2/C.o2)):100,h2o=u?Math.max(0,100*(1-u.h2o/C.h2o)):100,bat=u?Math.max(0,100*(1-u.bat/C.bat)):100,tl=B?Math.max(0,B.left.t):W.suit,home=B&&B.homeAt?B.homeAt.t:dH/1000/3,inside=!B||B.here>=0;
 const marg=tl-home,link=radLinkNow(P);pset("com",link?"Link HAB-01":"No line of sight");el.querySelector(".pv-com").classList.toggle("lost",!link);const eva=BUB.tMin||0,hr=R&&R.sunH?R.sunH(eva/60):W.start;
 // illustrative only (SIM): heart rate and CO2 rise with walking effort and drop at rest
 const eff=HUD.play?Math.min(1,.4+.6*Math.max(0,(POV.slope||0))):0;const hrv=Math.round(72+eff*38+Math.sin(now/2300)*2),co2=(.4+eff*1.1+(POV.scn==="leak"?.8:0)).toFixed(1);
 if(POV.scn==="leak"&&drill){const o2l=Math.max(0,EMC.sopMin-EM.el);pset("o2","backup "+Math.floor(o2l)+":"+String(Math.floor(o2l%1*60)).padStart(2,"0"))}else pset("o2",n0(o2)+"%");pset("tl",fmtH(tl));pset("rs",fmtH(W.res));pset("co2",co2+" mmHg");pset("hr",hrv+" bpm");pset("eva",hms(eva));
 pset("lt2",`${String(Math.floor(hr)).padStart(2,"0")}:${String(Math.floor(hr%1*60)).padStart(2,"0")}`);
 pset("bat",n0(bat)+"%");pset("h2o",n0(h2o)+"%");pset("home",drill?Math.round(Math.max(0,EP.pts[EP.pts.length-1].tm-EM.el))+" min":fmtH(home));pset("bub",inside?"Inside safety bubble":"Outside safety bubble");
 pset("clk",drill&&HUD.play?"Drill · "+SPEEDS.find(s=>s[0]===POV.speed)[1]:HUD.play?(POV.speed>10?"Fast-forward "+SPEEDS.find(s=>s[0]===POV.speed)[1]:"Walking "+SPEEDS.find(s=>s[0]===POV.speed)[1]):"Paused");
 el.querySelector(".pv-play").textContent=HUD.play?"Pause":"Walk ▶";
 // states: normal, caution (low reserve), critical (outside bubble, or a practice emergency)
 const scn=POV.scn,crit=!inside&&!scn||scn==="leak"||scn==="solar",caut=!crit&&(scn==="storm"||marg<W.res+.5||!link);const state=crit?"crit":caut?"caut":"ok";
 if(state!==POV.state){POV.state=state;el.dataset.state=state}
 const AL={storm:["Alert: dust storm","Visibility dropping · return to HAB-01 by the safest path"],solar:["Alert: solar particle event","Radiation warning · return to HAB-01 for shelter"],leak:["Alert: suit leak","Life support emergency · return to HAB-01 immediately"]};
 const al=el.querySelector(".pv-alert");let at="",as="";
 if(drill){const end=EP.pts[EP.pts.length-1].tm,rem=Math.max(0,end-EM.el),done=EM.el>=end-.01,tgt=EP.target.label,mmss=m=>{m=Math.max(0,m);return Math.floor(m)+":"+String(Math.floor(m%1*60)).padStart(2,"0")};
  if(scn==="leak"){const o2l=EMC.sopMin-EM.el;at=done?(o2l>=0?"Reached "+tgt+" · "+mmss(o2l)+" backup O₂ left":"Backup oxygen ran out "+mmss(-o2l)+" before "+tgt):"Suit leak · backup O₂ "+mmss(o2l);
   as=done?"Simulated drill":(EP.kind==="pickup"?"Walk to the rover pickup · follow the red line · ":"Follow the red line to HAB-01 · ")+mmss(rem)+" to go";}
  else if(scn==="storm"){at=done?"Back at HAB-01":"Dust storm · low visibility";as=done?"Simulated drill":"Follow the marked safe path home · "+mmss(rem)+" at storm pace";}
  else{at=done?(EP.kind==="shelter"?"In terrain shelter · "+Math.round(EP.shelter.f*100)+"% of sky hidden":"Inside HAB-01"):"Solar storm warning";as=done?"Simulated drill":(EP.kind==="shelter"?"Get under the terrain · ":"Return to HAB-01 · ")+mmss(rem)+" to go · warning can be up to ~1 h"}
  at+=" (simulated)";}
 else if(AL[scn]){[at,as]=AL[scn];at+=" (simulated)"}else if(!inside){at="Outside safety bubble";as="Not enough left to get back with the reserve · turn back now"}
 al.hidden=!at;if(at){pset("at",at);pset("as",as)}
 pset("lt",crit?"Caution: "+(scn==="leak"?"O₂ supply":"return to base"):caut?"Caution: low reserve":"Life support");
 el.querySelector(".pv-l .pv-bar i").style.width=(POV.scn==="leak"&&drill?Math.max(0,100*(1-EM.el/EMC.sopMin)):o2).toFixed(1)+"%";el.querySelector(".pv-r .pv-bar i").style.width=bat.toFixed(1)+"%";
 // HAB-01 marker pinned to the habitat
 const mk=el.querySelector(".pv-mark");_v.copy(hp).setY(hp.y+9).project(POV.cam);const Wd=renderer.domElement.clientWidth,Ht=renderer.domElement.clientHeight;
 let mx=(_v.x+1)/2*Wd,my=(1-_v.y)/2*Ht;const relH=angDiff(hdg,bH),behind=_v.z>1||Math.abs(relH)>80;if(behind){mx=relH>0?Wd-230:60;my=Ht*.36}const edge=behind||mx<60||mx>Wd-60;mx=Math.max(60,Math.min(Wd-230,mx));my=Math.max(130,Math.min(Ht-200,my));
 mk.dataset.side=behind?(relH>0?"r":"l"):"";
 mk.style.transform=`translate(${mx}px,${my}px)`;mk.classList.toggle("edge",edge);pset("hd",dH<1000?Math.round(dH)+" m":(dH/1000).toFixed(1)+" km");
 pset("hs",(behind?"Behind you · ":"")+(crit?"Return now":caut?"Return recommended":""));
 // terrain slope under the astronaut (for the illustrative effort only)
 const ahead=groundY(a.x+Math.sin(POV.yaw*D2R)*8,a.z-Math.cos(POV.yaw*D2R)*8);POV.slope=Math.max(0,(ahead-groundY(a.x,a.z))/8)*3}
// ---- hook into the existing suit view: full-screen helmet when on, full map in "Map" mode
const _renderPrev=renderer.render;
renderer.render=function(sc,cam){if(cam!==camera||!HUD.on)return _renderPrev.call(renderer,sc,cam);const at=document.querySelector(".atlas");
 if(HUD.map){at&&at.classList.remove("pov");if(POV.el)POV.el.hidden=true;const w=host.clientWidth,h=host.clientHeight;if(Math.abs(camera.aspect-w/h)>1e-3){camera.aspect=w/h;camera.updateProjectionMatrix()}renderer.setScissorTest(false);renderer.setViewport(0,0,w,h);return _renderHud(sc,camera)}
 povBuild();at&&at.classList.add("pov");POV.el.hidden=false;if(!povFrame(performance.now()))return _renderPrev.call(renderer,sc,cam)};
screenOf=function(p,Wd,Hh){if(HUD.on&&!HUD.map)return{x:-999,y:-999,z:2};return _screenOfHud(p,Wd,Hh)};
pickAt=function(cx,cy){if(HUD.on&&!HUD.map)return null;return _pickAtHud(cx,cy)};
const _hudSetPrev=hudSet;
hudSet=function(on){POV.lk.yaw=POV.lk.pitch=0;POV.yaw=null;POV.lastXZ=null;if(on){const s=document.querySelector(".simseg button.on");POV.scn=EM.scn||(s?emScnOfQ(s.dataset.q):"");if(POV.scn!==EM.scn)emSet(POV.scn);povBuild();const sel=POV.el.querySelector(".pv-scn");sel.value=POV.scn;HUD.speed=SPEEDS.find(s=>s[0]===POV.speed)[2]}
 const wasOn=HUD.on;_hudSetPrev(on);if(!on){document.querySelector(".atlas")?.classList.remove("pov");if(POV.el)POV.el.hidden=true;resize();const P=wasOn&&hudPose();if(P){CAM.heading=0;flyTo(P.lat,P.lon,14/RM,45,0)}}};
(function(){const b=$("b-hud");if(b){const nb=b.cloneNode(true);b.replaceWith(nb);nb.addEventListener("click",()=>hudSet(!HUD.on))}})();
POV.gY=groundY;window._pov=POV;
