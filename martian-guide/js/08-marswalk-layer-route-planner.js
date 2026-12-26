// ===== Marswalk layer: route planner, science stops, mission data layers, conditions =====
(function(){
// ---------- extra NASA data grids (0.5° cells, same grid as the survival model)
const TI=new Uint8Array(CW*CH).fill(255),DCI=new Uint8Array(CW*CH).fill(255);let gridsReady=false;
function loadGray(url,dst){return fetch(url).then(r=>r.blob()).then(b=>createImageBitmap(b,{colorSpaceConversion:"none",premultiplyAlpha:"none"})).then(bm=>{const c=document.createElement("canvas");c.width=CW;c.height=CH;const x=c.getContext("2d",{willReadFrequently:true});x.drawImage(bm,0,0);const p=x.getImageData(0,0,CW,CH).data;for(let i=0;i<CW*CH;i++)dst[i]=p[i*4]})}
Promise.all([loadGray("tiles/layers/ti.png",TI),loadGray("tiles/layers/dust.png",DCI)]).then(()=>{gridsReady=true;if(overlay==="ti"||overlay==="dust")paintOverlay();if(W.pts.length)renderWalk()}).catch(()=>{dataWarn("Ground firmness and dust maps didn't load.")});
const gridAt=(G,lat,lon)=>{const v=G[cellOf(lat,lon)];return v===255?null:v/250};
window.ovExtra=(o,i)=>o==="ti"?(TI[i]===255?-1:TI[i]/250):o==="dust"?(DCI[i]===255?-1:DCI[i]/250):o==="slope"?1-f.flat[i]:-1;
const OVINFO={none:null,
 score:{lab:"Survival score",lo:"Low",hi:"High",note:"Survival model built from the layers below.",src:"Model: MOLA + SWIM + Mars Odyssey neutrons + sunlight"},
 water:{lab:"Ice signal",lo:"None",hi:"Strong",note:"Each square is one data cell: 0.5° (about 30 km) between 60°N and 60°S, about 300 km near the poles. Between 60°N and 60°S: how consistently radar, neutron, thermal and imaging data point to buried ice (SWIM). Beyond 60°: hydrogen measured by Mars Odyssey's neutron spectrometer, much coarser (about 300 km), scaled to match SWIM where both overlap.",src:"SWIM project; Mars Odyssey Neutron Spectrometer (NASA PDS)"},
 sun:{lab:"Sunlight",lo:"Less",hi:"More",note:"Yearly average sunlight by latitude.",src:"Orbital geometry model"},
 ti:{lab:"Ground firmness",lo:"Dust, soft",hi:"Rock, firm",note:"Thermal inertia: how well the ground holds heat overnight. Low values mean loose dust or fine sand (soft footing). High values mean rock, crust or cemented ground.",src:"Mars Global Surveyor TES · Putzig et al. 2005"},
 dust:{lab:"Dust cover",lo:"Clean",hi:"Dusty",note:"Dust cover index: thick dust hides the rock underneath from spectrometers and coats suits and equipment.",src:"Mars Global Surveyor TES · Ruff & Christensen 2002"},
 slope:{lab:"Steepness",lo:"Flat",hi:"Rough",note:"Slope and roughness from laser altimetry at about 7 km scale. Close-ups use 200 m terrain on the route itself.",src:"Mars Global Surveyor MOLA"}};
// richer legend for every overlay
const baseSetOverlay=setOverlay;
setOverlay=function(o){baseSetOverlay(o);const I=OVINFO[o];$("legend").hidden=!I;if(!I)return;$("leg-lab").textContent=I.lab;$("leg-lo").textContent=I.lo;$("leg-hi").textContent=I.hi;$("leg-note").textContent=I.note;$("leg-src").textContent="Data: "+I.src;if((o==="ti"||o==="dust")&&!gridsReady)$("leg-note").textContent+=" (loading…)"};
const baseSetLayer=setLayer;
setLayer=function(l){baseSetLayer(l);$("st-src").textContent={viking:"Imagery: NASA Viking colour mosaic, MRO CTX close-ups, MRO HiRISE at Jezero",mola:"Map: MGS MOLA shaded elevation",themis:"Imagery: Mars Odyssey THEMIS daytime infrared, 100 m"}[l];const bt=BASE[l];if(bt&&bt.failed)$("st-src").textContent=(l==="viking"?"Imagery: colour map":"Map: elevation map")+" failed to load, showing elevation shading only"};
document.querySelectorAll("[data-ov]").forEach(b=>b.onclick=()=>setOverlay(b.dataset.ov));
document.querySelectorAll("[data-base]").forEach(b=>b.onclick=()=>setLayer(b.dataset.base));

// ---------- Mars clock (Allison & McEwen 2000, the algorithm behind NASA GISS Mars24)
function marsTime(ms){const jd=ms/864e5+2440587.5,D=jd+69.184/86400-2451545,M=(19.3871+.52402073*D)*D2R,a=270.3871+.524038496*D;
const A=[.0071,.0057,.0039,.0037,.0021,.0020,.0018],T=[2.2353,2.7543,1.1177,15.7866,2.1354,2.4694,32.8493],P=[49.409,168.173,191.837,21.736,15.704,95.528,49.095];
let pbs=0;for(let i=0;i<7;i++)pbs+=A[i]*Math.cos((.985626*D/T[i]+P[i])*D2R);
const vm=(10.691+3e-7*D)*Math.sin(M)+.623*Math.sin(2*M)+.050*Math.sin(3*M)+.005*Math.sin(4*M)+.0005*Math.sin(5*M)+pbs;
const Ls=((a+vm)%360+360)%360,L=Ls*D2R,eot=2.861*Math.sin(2*L)-.071*Math.sin(4*L)+.002*Math.sin(6*L)-vm;
const msd=(D-4.5)/1.0274912517+44796-.0009626,mst=((24*msd)%24+24)%24,dec=Math.asin(.42565*Math.sin(L))/D2R+.25*Math.sin(L);
return{Ls,eot,msd,mst,dec,my:Math.round((jd-2435208.5)/686.9726-Ls/360)+1}}
window.marsTime=marsTime;
const ltst=(mt,lon)=>(((mt.mst+lon/15+mt.eot/15)%24)+24)%24;
const sunElev=(lat,dec,h)=>Math.asin(Math.sin(lat*D2R)*Math.sin(dec*D2R)+Math.cos(lat*D2R)*Math.cos(dec*D2R)*Math.cos((h-12)*15*D2R))/D2R;
function dayLen(lat,dec){const x=-Math.tan(lat*D2R)*Math.tan(dec*D2R);return x<=-1?24:x>=1?0:2*Math.acos(x)/D2R/15}
const hm=h=>{h=((h%24)+24)%24;let H=Math.floor(h),m=Math.round((h-H)*60);if(m===60){H=(H+1)%24;m=0}return String(H).padStart(2,"0")+":"+String(m).padStart(2,"0")};
const season=Ls=>["Northern spring","Northern summer","Northern autumn","Northern winter"][Math.floor(Ls/90)%4];
const SOL_H=24.6597; // one sol in Earth hours (24 h 39 min 35 s)

// ---------- planner state
const W=window._walkW={safe:true,rmode:"safe",body:75,load:104,suitW:150,rovKWh:8.7,pts:[],mode:"foot",ret:true,start:9,suit:8,res:1,pace:.5,rover:8,slope:15,date:null,preset:null,arm:false};
window.walkOn=false;
const PRESETS={
 jezero:{mode:"foot",ret:true,start:9,pts:[
  {lat:18.4447,lon:77.4508,name:"Octavia E. Butler Landing",note:"Where Perseverance touched down on 18 February 2021. Base camp for this walk."},
  {lat:18.4825,lon:77.3705,name:"Belva crater, western rim",stop:true,dwell:45,note:"Belva is a 0.9 km wide impact crater inside Jezero. In April 2023 Perseverance imaged its walls from this rim: they expose layered sedimentary rock, some beds dipping steeply, which may be an old river sandbar. <a href=\"https://www.jpl.nasa.gov/news/nasas-perseverance-rover-captures-view-of-mars-belva-crater/\" target=\"_blank\" rel=\"noopener\">Source: JPL</a>"}]},
 gale:{mode:"rover",ret:true,start:8,pts:[
  {lat:-4.5895,lon:137.4417,name:"Bradbury Landing",note:"Where Curiosity landed in August 2012. Base camp for this traverse."},
  {lat:-4.854,lon:137.436,name:"Gediz Vallis channel",stop:true,dwell:60,note:"A channel cut into Mount Sharp by floods and debris flows. In 2024 Curiosity cracked open a rock here and found pure sulfur crystals, a first on Mars. <a href=\"https://science.nasa.gov/?p=407443\" target=\"_blank\" rel=\"noopener\">Source: NASA</a>"}]}};

// ---------- route analysis
function speedOf(s,mode){const foot=6*Math.exp(-3.5*Math.abs(s+.05))*W.pace;if(mode==="rover"&&Math.atan(Math.abs(s))/D2R<=W.slope)return W.rover;return foot}
// ---------- safer path: slope-aware A* over the terrain between two waypoints
const KMD=RM*D2R,pathCache=new Map();
function inCtx(p){return window.CTX20&&CTX20.D&&inBox(CTX20.dem,p.lat,p.lon)}
function safePath(A,B,rm){rm=rm||W.rmode||"safe";const eco=rm==="eco",key=[rm,A.lat,A.lon,B.lat,B.lon,W.slope,W.mode,W.pace,W.rover,window.CTX20&&CTX20.D?1:0,exag].concat(eco?[W.body,W.load,W.suitW,W.suit,W.rovKWh]:[]).join(",");if(pathCache.has(key))return pathCache.get(key);
 const lat0=(A.lat+B.lat)/2,cs=Math.cos(lat0*D2R),lon0=A.lon+wrapLon(B.lon-A.lon)/2;
 const toXY=p=>[wrapLon(p.lon-lon0)*cs*KMD,(p.lat-lat0)*KMD],toLL=(x,y)=>({lat:lat0+y/KMD,lon:wrapLon(lon0+x/(cs*KMD))});
 const[ax,ay]=toXY(A),[bx,by]=toXY(B),L=Math.hypot(bx-ax,by-ay),mg=Math.max(.6,L*.35);
 const x0=Math.min(ax,bx)-mg,y0=Math.min(ay,by)-mg,x1=Math.max(ax,bx)+mg,y1=Math.max(ay,by)+mg;
 const minCell=inCtx(A)&&inCtx(B)?.04:(hotAt(A.lat,A.lon)&&hotAt(B.lat,B.lon))?.12:.6;
 const cell=Math.max(minCell,Math.max(x1-x0,y1-y0)/170),nx=Math.ceil((x1-x0)/cell)+1,ny=Math.ceil((y1-y0)/cell)+1,N=nx*ny;
 const Z=new Float32Array(N),T=eco?new Float32Array(N):null;for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){const ll=toLL(x0+i*cell,y0+j*cell);Z[j*nx+i]=elev(ll.lat,ll.lon);if(eco){const t=gridAt(TI,ll.lat,ll.lon);T[j*nx+i]=t==null?-1:t}}
 const id=(x,y)=>Math.min(ny-1,Math.max(0,Math.round((y-y0)/cell)))*nx+Math.min(nx-1,Math.max(0,Math.round((x-x0)/cell)));
 const si=id(ax,ay),gi=id(bx,by),g=new Float64Array(N).fill(Infinity),came=new Int32Array(N).fill(-1),done=new Uint8Array(N);
 const vmax=Math.max(W.mode==="rover"?W.rover:0,6*W.pace),tanL=Math.tan(W.slope*D2R),gx=gi%nx,gy=(gi/nx)|0;
 // resource-saving mode: edge cost = share of suit O2 + suit battery (+ rover battery) used, so it is unit-free
 const C=eco?caps():null,frac=r=>r.o2/C.o2+r.bat/C.bat+(W.mode==="rover"?r.rov/C.rov:0),penK=eco?2/W.suit:1;
 const hK=eco?(o2g(1.5*W.body,1)/C.o2+W.suitW/C.bat):1;   // lower bound per hour (resting astronaut + suit electronics) keeps A* exact
 const H=k=>Math.hypot(k%nx-gx,((k/nx)|0)-gy)*cell/vmax*hK;
 // binary heap on f-scores
 const hp=[],hf=[];const push=(k,f)=>{hp.push(k);hf.push(f);let i=hp.length-1;while(i>0){const p=(i-1)>>1;if(hf[p]<=hf[i])break;[hp[p],hp[i]]=[hp[i],hp[p]];[hf[p],hf[i]]=[hf[i],hf[p]];i=p}};
 const pop=()=>{const k=hp[0],lk=hp.pop(),lf=hf.pop();if(hp.length){hp[0]=lk;hf[0]=lf;let i=0;for(;;){const l=2*i+1,r=l+1;let m=i;if(l<hp.length&&hf[l]<hf[m])m=l;if(r<hp.length&&hf[r]<hf[m])m=r;if(m===i)break;[hp[m],hp[i]]=[hp[i],hp[m]];[hf[m],hf[i]]=[hf[i],hf[m]];i=m}}return k};
 const D8=[[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1],[2,1],[2,-1],[-2,1],[-2,-1],[1,2],[1,-2],[-1,2],[-1,-2]];
 g[si]=0;push(si,H(si));let it=0;
 while(hp.length&&it++<N*3){const k=pop();if(done[k])continue;done[k]=1;if(k===gi)break;const kx=k%nx,ky=(k/nx)|0;
  for(const[dx,dy]of D8){const x=kx+dx,y=ky+dy;if(x<0||y<0||x>=nx||y>=ny)continue;const q=y*nx+x;if(done[q])continue;
   const dk=Math.hypot(dx,dy)*cell,s=(Z[q]-Z[k])/(dk*1000),dt=dk/speedOf(s,W.mode);let c=eco?frac(stepRes(dk,dt,s,T[q]<0?null:T[q],isRiding(s))):dt;if(rm!=="fast"&&Math.abs(s)>tanL)c+=penK*dk*4*(1+(Math.abs(s)-tanL)*10);if(rm==="safe"){const r=Math.abs(s)/tanL;c+=dt*1.5*r*r}  /* safest: steeper ground costs more even below the limit */
   if(g[k]+c<g[q]){g[q]=g[k]+c;came[q]=k;push(q,g[q]+H(q))}}}
 if(came[gi]<0&&gi!==si){const r=[A,B];pathCache.set(key,r);return r}
 const nodes=[];for(let k=gi;k>=0;k=came[k]){nodes.push(k);if(k===si)break}nodes.reverse();
 // string-pull: keep a straight line while it stays under the slope limit
 const xy=k=>[x0+(k%nx)*cell,y0+((k/nx)|0)*cell];
 const okLine=(a,b)=>{if(rm==="fast")return okFast(a,b);const[xa,ya]=xy(a),[xb,yb]=xy(b),n=Math.max(1,Math.ceil(Math.hypot(xb-xa,yb-ya)/cell));let pz=Z[a];for(let i=1;i<=n;i++){const q=id(xa+(xb-xa)*i/n,ya+(yb-ya)*i/n),dz=Z[q]-pz;if(Math.abs(dz)/(Math.hypot(xb-xa,yb-ya)/n*1000)>tanL*.92)return false;pz=Z[q]}return true};
 function okFast(a,b){const[xa,ya]=xy(a),[xb,yb]=xy(b),d=Math.hypot(xb-xa,yb-ya),n=Math.max(1,Math.ceil(d/cell));let tl=0,pz=Z[a],pk=a;for(let i=1;i<=n;i++){const q=id(xa+(xb-xa)*i/n,ya+(yb-ya)*i/n);tl+=(d/n)/speedOf((Z[q]-pz)/(d/n*1000),W.mode);pz=Z[q]}let tg=0;for(let i=nodes.indexOf(a)+1,p=a;i<nodes.length;i++){const q=nodes[i],[x1,y1]=xy(p),[x2,y2]=xy(q),dd=Math.hypot(x2-x1,y2-y1);tg+=dd/speedOf((Z[q]-Z[p])/(dd*1000),W.mode);p=q;if(q===b)break}return tl<=tg*1.02}
 const keep=[nodes[0]];let i=0;while(i<nodes.length-1){let j=Math.min(nodes.length-1,i+60);while(j>i+1&&!okLine(nodes[i],nodes[j]))j--;keep.push(nodes[j]);i=j}
 const out=[A,...keep.slice(1,-1).map(k=>{const[x,y]=xy(k);return toLL(x,y)}),B];pathCache.set(key,out);return out}
function densify(poly){const o=[poly[0]];for(let i=1;i<poly.length;i++){const a=poly[i-1],b=poly[i],d=dist(a.lat,a.lon,b.lat,b.lon),n=Math.max(1,Math.ceil(d/.08));for(let k=1;k<=n;k++)o.push(slerpLL(a,b,k/n))}return o}

// ---------- simulated resource model (educational estimates, not real suit data)
// effort: Pandolf, Givoni & Goldman (1977) load-carriage equation, weight-bearing terms scaled to Mars gravity
// oxygen: 20.1 kJ per litre O2 (mixed-diet energy equivalent), 1.429 g per litre
// cooling water: all body heat assumed removed by sublimating water (2.83 MJ per kg)
// rover: rolling resistance + climbing, drivetrain efficiency, constant electronics load
// suitML: extra oxygen cost of moving in a pressurised suit, suited minus unsuited, 10-18 ml/min/kg, mean 14 (Ogilvie et al. 2026, NASA ICES-2026-127, from NASA suited tests)
// workW: suit supplies sized for 1200 BTU/h (352 W) average, NASA planetary EVA sizing (ICES-2026-127 presentation); stopW: suited rest about 836 BTU/h (245 W) (NASA HS3, ICES 2023)
const RES={gM:3.71/9.81,kJperL:20.1,gPerL:1.429,subl:2.83e6,heatFrac:.8,workW:350,stopW:250,roverKg:900,roverEff:.7,roverAuxW:200,suitML:14};
const etaOf=ti=>ti==null?1.2:ti<.22?2.1:ti<.4?1.5:ti<.55?1.2:1.1;          // Pandolf terrain factor from relative firmness
const crrOf=ti=>ti==null?.08:ti<.22?.18:ti<.4?.12:ti<.55?.08:.06;          // rover rolling resistance from firmness (assumption)
// ---------- real suit models (Dec 2026)
// EMU figures: NASA EMU Hardware Data Book (ESOC-13 Rev V, JSC-E-DAA-TN55224): 1.217 lb usable primary O2, about 10 lb feedwater,
//   battery at least 26.6 A-h (16.8 V nominal; 26.6 x 16.8 = 447 Wh, our arithmetic) at up to 3.8 A, 7 h EVA, LiOH canister sized for 1.48 lb CO2, 4.3 psid.
//   EMU mass 251 lb Earth weight (114 kg): Ogilvie & Swartout, "Mars Spacesuit Mass Requirements", ICES-2026.
// Mars: sublimators need vacuum, so they cannot cool a suit in Mars air (0.2-9 Torr); the xEMU's evaporator (SWME) was tested to 10 Torr;
//   regenerable amine CO2 removal cannot regenerate in Mars's CO2 air, so a first Mars suit may use LiOH: Ogilvie et al., "Mars Portable Life Support System Status and Plan", ICES-2026-126.
//   Mars suit mass target 104 kg (229 lb): ICES-2026 mass paper. No published Mars-suit tank sizes exist, so the concept keeps EMU-sized O2, water, battery and scrubber.
const LB=453.592;
const SUITS={
 plan:{name:"Planner default (model)",suit:8,load:104,suitW:150,cool:"evap",short:"Capacities scaled from your suit time at 350 W (the model's own sizing); cooling by water evaporation, as a Mars suit must."},
 emu:{name:"NASA EMU (ISS spacesuit, real specs)",suit:7,load:114,suitW:64,o2:1.217*LB,h2o:10*LB,bat:26.6*16.8,co2:1.48*LB,cool:"sub",
  short:"Real data-book figures: 552 g usable oxygen, about 4.5 kg cooling water, 447 Wh battery, 671 g CO₂ scrubber, 7 h EVA, 114 kg. It cools with a sublimator, which needs vacuum."},
 mars:{name:"Mars suit concept (NASA 2026 targets)",suit:8,load:104,suitW:64,o2:1.217*LB,h2o:10*LB,bat:26.6*16.8,co2:1.48*LB,cool:"evap",
  short:"NASA's 2026 Mars-suit targets: 104 kg, 8 h, water-membrane evaporator cooling and a LiOH CO₂ scrubber. Oxygen, water and battery are EMU-sized (no Mars figures are published yet)."}};
W.suitModel=W.suitModel||"mars";
window.MG_SUITS=SUITS;
const LAT_SUB=2.83e6,LAT_EVAP=2.477e6; // J/kg: ice sublimation vs water evaporation at about 10 °C
let UK=1; // uncertainty multiplier on modelled energy (1 = central estimate)
// walking in a suit = Pandolf (weight terms at Mars gravity) + NASA-measured suit cost (14 ml O2/min per kg body, 20.1 J per ml O2)
function metW(v,s,ti){const Wb=W.body,L=W.load,G=Math.max(0,s*100);return UK*(1.5*Wb)+UK*RES.gM*(2*(Wb+L)*(L/Wb)**2+etaOf(ti)*(Wb+L)*(1.5*v*v+.35*v*G))+UK*RES.suitML*Wb*RES.kJperL/60}
window._mgModel={met:(Wb,L,v,gR,eta,suit)=>1.5*Wb+gR*(2*(Wb+L)*(L/Wb)**2+(eta||1)*(Wb+L)*1.5*v*v)+(suit?RES.suitML*Wb*RES.kJperL/60:0),RES,pace:()=>W.pace,tobler:s=>6*Math.exp(-3.5*Math.abs(s+.05))};
const o2g=(M,h)=>M*h*3600/(RES.kJperL*1000)*RES.gPerL, h2og=(M,h)=>RES.heatFrac*M*h*3600/(SUITS[W.suitModel].cool==='evap'?LAT_EVAP:LAT_SUB)*1000;
function caps(){const h=W.suit,S=SUITS[W.suitModel];if(S.o2)return{o2:S.o2,h2o:S.h2o,bat:S.bat,rov:W.rovKWh*1000,co2:S.co2};return{o2:o2g(RES.workW,h),h2o:h2og(RES.workW,h),bat:W.suitW*h,rov:W.rovKWh*1000}}
// one step of the route: returns resources used {o2 g, h2o g, bat Wh, rov Wh, M W}
function stepRes(dkKm,dtH,s,ti,riding){if(riding){const v=dkKm*1000/(dtH*3600),P=RES.roverKg*3.71*(crrOf(ti)+Math.max(0,Math.sin(Math.atan(s))))*v/RES.roverEff*UK+RES.roverAuxW,M=RES.stopW;
  return{o2:o2g(M,dtH),h2o:h2og(M,dtH),bat:W.suitW*dtH,rov:P*dtH,M}}
 const v=dkKm*1000/(dtH*3600),M=metW(v,s,ti);return{o2:o2g(M,dtH),h2o:h2og(M,dtH),bat:W.suitW*dtH,rov:0,M}}
const isRiding=s=>W.mode==="rover"&&Math.atan(Math.abs(s))/D2R<=W.slope;
// which terrain each route point is read from: 20 m (CTX Jezero), 200 m (close-up DEMs) or the global grid (~7 km, ~30 km if it failed)
function terrRes(lat,lon){const c=window.CTX20;if(c&&c.D&&inBox(c.dem,lat,lon))return 20;for(const h of HOT)if(h.D&&inBox(h.dem,lat,lon))return 200;return E8?7400:30000}
const resLab=r=>r===20?"20 m":r===200?"200 m":r===7400?"~7 km":"~30 km";
function analyze(safe,rm){if(safe===undefined)safe=W.safe;const P=W.pts;if(window.hotNeed)P.forEach(p=>hotNeed(p.lat,p.lon));if(P.length<2)return null;
 const legs=[];for(let i=1;i<P.length;i++)legs.push([i-1,i]);if(W.ret&&P.length>1)legs.push([P.length-1,0]);
 const S=[];let km=0,t=0;const U={o2:0,h2o:0,bat:0,rov:0};const addR=r=>{U.o2+=r.o2;U.h2o+=r.h2o;U.bat+=r.bat;U.rov+=r.rov},snap=o=>{o.o2=U.o2;o.h2o=U.h2o;o.bat=U.bat;o.rov=U.rov};const mt=marsTime(planMs()),startH=W.start;
 legs.forEach(([a,b],li)=>{const A=P[a],B=P[b];if(li===0)S.push({km:0,t:0,lat:A.lat,lon:A.lon,m:elev(A.lat,A.lon),slope:0,leg:0,wp:a,ret:false,o2:0,h2o:0,bat:0,rov:0});
  // dwell at the waypoint we are leaving
  if(A.stop){t+=A.dwell/60;S[S.length-1].dwell=A.dwell/60;S[S.length-1].t=t;addR({o2:o2g(RES.stopW,A.dwell/60),h2o:h2og(RES.stopW,A.dwell/60),bat:W.suitW*A.dwell/60,rov:W.mode==="rover"?RES.roverAuxW*A.dwell/60:0});snap(S[S.length-1])}
  const dens=densify(safe?safePath(A,B,rm):[A,B]);
  for(let k=1;k<dens.length;k++){const ll=dens[k],p=S[S.length-1],dk=Math.max(1e-6,dist(p.lat,p.lon,ll.lat,ll.lon)),m=elev(ll.lat,ll.lon),s=(m-p.m)/(dk*1000),dt=dk/speedOf(s,W.mode);km+=dk;t+=dt;addR(stepRes(dk,dt,s,gridAt(TI,ll.lat,ll.lon),isRiding(s)));
   const smp={km,t,lat:ll.lat,lon:ll.lon,m,slope:Math.atan(Math.abs(s))/D2R,leg:li,wp:k===dens.length-1?b:null,ret:W.ret&&li===legs.length-1};snap(smp);S.push(smp)}});
 if(!W.ret){const L=P[P.length-1];if(L.stop){t+=L.dwell/60;S[S.length-1].dwell=L.dwell/60;S[S.length-1].t=t;addR({o2:o2g(RES.stopW,L.dwell/60),h2o:h2og(RES.stopW,L.dwell/60),bat:W.suitW*L.dwell/60,rov:0});snap(S[S.length-1])}}
 // walk-back time from each sample to the start along the way you came (reverse direction speeds)
 const back=new Float64Array(S.length),backR=[{o2:0,h2o:0,bat:0,rov:0}];for(let k=1;k<S.length;k++){const dk=S[k].km-S[k-1].km,s=(S[k-1].m-S[k].m)/(Math.max(1e-6,dk)*1000),dt=dk/speedOf(s,W.mode);back[k]=back[k-1]+dt;const r=stepRes(dk,dt,s,gridAt(TI,S[k].lat,S[k].lon),isRiding(s)),q=backR[k-1];backR.push({o2:q.o2+r.o2,h2o:q.h2o+r.h2o,bat:q.bat+r.bat,rov:q.rov+r.rov})}
 const total=S[S.length-1].t,lim=W.suit-W.res,endBack=W.ret?0:back[S.length-1],need=total+endBack;
 // point of no return: first spot where elapsed + quickest way home exceeds suit time minus reserve
 let pnr=null;for(let k=0;k<S.length;k++){const home=W.ret?Math.min(back[k],total-S[k].t):back[k];if(S[k].t+home>lim){pnr=k;break}}
 // resource limits: turn back before any suit (or rover) supply would dip into the reserve on the way home (simulated estimate)
 const C=caps(),rf=W.res/W.suit,RK=W.mode==="rover"?["o2","h2o","bat","rov"]:["o2","h2o","bat"];let pnrBy=pnr!=null?"time":null;
 for(let k=0;k<(pnr==null?S.length:pnr);k++){let hit=null;for(const q of RK){const home=W.ret?Math.min(backR[k][q],U[q]-S[k][q]):backR[k][q];if(S[k][q]+home>C[q]*(1-rf)+1e-9){hit=q;break}}if(hit){pnr=k;pnrBy=hit;break}}
 let climb=0,desc=0,steepKm=0,maxSl=0,softKm=0,dustKm=0,darkKm=0;const lat0=P[0].lat;
 const sunH=t=>startH+t/(SOL_H/24); // elapsed Earth hours -> local Mars hours
 for(let k=1;k<S.length;k++){const a=S[k-1],b=S[k],dk=b.km-a.km,dz=b.m-a.m;if(dz>0)climb+=dz;else desc-=dz;if(b.slope>W.slope)steepKm+=dk;maxSl=Math.max(maxSl,b.slope);
  b.sun=sunElev(b.lat,mt.dec,sunH(b.t));if(b.sun<0)darkKm+=dk;const ti=gridAt(TI,b.lat,b.lon),dc=gridAt(DCI,b.lat,b.lon);if(ti!=null&&ti<.22)softKm+=dk;if(dc!=null&&dc>.6)dustKm+=dk}
 S[0].sun=sunElev(S[0].lat,mt.dec,startH);
 const dl=dayLen(lat0,mt.dec);
 const terr={};let polar=false;for(const s of S){const r=terrRes(s.lat,s.lon);terr[r]=(terr[r]||0)+1;if(Math.abs(s.lat)>88)polar=true}const endR=W.ret?{o2:0,h2o:0,bat:0,rov:0}:backR[S.length-1],used={o2:U.o2+endR.o2,h2o:U.h2o+endR.h2o,bat:U.bat+endR.bat,rov:U.rov+endR.rov};
 const short=RK.filter(q=>used[q]>C[q]*(1-rf)+1e-9),left=Object.fromEntries(RK.map(q=>[q,1-used[q]/C[q]]));
 // CO2 made by breathing: about 1.2 g per g of O2 (respiratory quotient 0.87 x 44/32), against the LiOH scrubber's capacity
 if(C.co2){used.co2=used.o2*0.87*44/32;left.co2=1-used.co2/C.co2;if(used.co2>C.co2*(1-rf)+1e-9)short.push("co2")}
 const coolFail=SUITS[W.suitModel].cool==="sub"&&W.suitModel!=="plan";if(coolFail)short.unshift("cool");
 return{coolFail,terr,polar,used,caps:C,short,left,pnrBy,backR,S,legs,km,total,need,lim,pnr,back,climb,desc,steepKm,maxSl,softKm,dustKm,darkKm,mt,sunrise:12-dl/2,sunset:12+dl/2,dl,endH:sunH(need),sunH}}
function planMs(){return W.date?W.date.getTime():Date.now()}

// ---------- science stop briefs from the data under each point
function nearestFeature(lat,lon,maxKm){let best=null,d=maxKm;for(const ft of FEAT){if(ft.d>150||ft.area)continue;const x=dist(lat,lon,ft.lat,ft.lon)-ft.d/2;if(x<d){d=x;best=ft}}return best}
function brief(p){const i=cellOf(p.lat,p.lon),o=[],ice=f.water[i],ti=gridAt(TI,p.lat,p.lon),dc=gridAt(DCI,p.lat,p.lon),v=f.variety[i];
 if(ice>=.6)o.push(["Ground ice","Strong buried-ice signal in the SWIM survey. Bring ground-penetrating radar and a shallow drill to look for ice within reach."]);
 else if(ice>=.3)o.push(["Possible ice","Moderate ice signal (SWIM). A shallow trench or radar sounding could test it."]);
 if(ti!=null&&ti>.55)o.push(["Bedrock","High thermal inertia (MGS TES): likely exposed rock or cemented ground. Good place to core fresh rock."]);
 else if(ti!=null&&ti<.22)o.push(["Loose fines","Low thermal inertia (MGS TES): dust or fine sand. Scoop soil samples, and expect soft footing."]);
 if(dc!=null&&dc<.25)o.push(["Clean rock faces","Little dust cover (MGS TES), so a handheld spectrometer can see the rock's true minerals."]);
 if(v>.5)o.push(["Layers and relief","Lots of local relief (MOLA): look for exposed layers that record the area's history."]);
 const ft=nearestFeature(p.lat,p.lon,12);if(ft&&!p.name)o.push(["Nearby",`${ftName(ft)} (${fmtKm(ft.d)} ${/Vall|Fossa|Rupes|Dors|Chasma|Catena|Labes/.test(ft.type)?"long":"across"}) is ${fmtKm(Math.max(0,dist(p.lat,p.lon,ft.lat,ft.lon)))} from its centre: worth a look on the way.`]);
 if(!o.length)o.push(["Context","Photograph the area and collect a soil sample to tie the walk to orbital data."]);
 return o}
const ftName=ft=>ft.type==="Crater"?ft.name+" crater":ft.name;
const wpName=(p,k)=>{if(p.name)return p.name;const ft=nearestFeature(p.lat,p.lon,3);return(k===0?"Start":p.stop?"Science stop":"Waypoint "+k)+(ft?" near "+ftName(ft):"")};

// ---------- globe drawing: colour-coded route, pins, turn-back flag
let walkLine=null,R=null;const PINS=[];let pnrPin=null;
function slopeCol(s){return s>W.slope?[1,.45,.32]:s>W.slope*.66?[1,.75,.45]:[.34,.88,.81]}
const ribU={wid:{value:.0001},uT:{value:0},uL:{value:1},uP:{value:matchMedia("(prefers-reduced-motion: reduce)").matches?0:1}};
const ribMat=new THREE.ShaderMaterial({uniforms:ribU,transparent:true,depthTest:false,vertexColors:true,
 vertexShader:`attribute vec3 sdir;attribute float side;attribute float along;varying vec3 vC;varying float vS;varying float vA;uniform float wid;void main(){vC=color;vS=side;vA=along;gl_Position=projectionMatrix*modelViewMatrix*vec4(position+sdir*side*wid,1.);}`,
 fragmentShader:`varying vec3 vC;varying float vS;varying float vA;uniform float uT;uniform float uL;uniform float uP;void main(){float e=1.-smoothstep(.55,1.,abs(vS));float p=fract(vA/uL*3.-uT*.22);float g=uP*exp(-pow((p-.5)*22.,2.));vec3 c=mix(vC*.35,vC,e)+vec3(.55,1.,1.)*g*e;gl_FragColor=vec4(c,.95);}`});
(function tick(t){ribU.uT.value=(t||0)/1000;requestAnimationFrame(tick)})();
function drawWalk(){if(walkLine){scene.remove(walkLine);walkLine.geometry.dispose();walkLine=null}if(!R)return;
 ribU.uL.value=Math.max(.01,R.km);const S=R.S,n=S.length,P=S.map(s=>posOf(s.lat,s.lon,.00002)),pos=[],sd=[],sg=[],col=[],idx=[],al=[],d=new THREE.Vector3(),sv=new THREE.Vector3();
 for(let k=0;k<n;k++){const a=P[Math.max(0,k-1)],b=P[Math.min(n-1,k+1)];d.subVectors(b,a);sv.crossVectors(d,P[k]).normalize();const c=S[k].ret?slopeCol(S[k].slope).map(x=>x*.75):slopeCol(S[k].slope);
  for(const s of[-1,1]){pos.push(P[k].x,P[k].y,P[k].z);sd.push(sv.x,sv.y,sv.z);sg.push(s);col.push(...c);al.push(S[k].km)}if(k)idx.push(2*k-2,2*k-1,2*k,2*k-1,2*k+1,2*k)}
 const g=new THREE.BufferGeometry();g.setAttribute("position",new THREE.Float32BufferAttribute(pos,3));g.setAttribute("sdir",new THREE.Float32BufferAttribute(sd,3));g.setAttribute("side",new THREE.Float32BufferAttribute(sg,1));g.setAttribute("along",new THREE.Float32BufferAttribute(al,1));g.setAttribute("color",new THREE.Float32BufferAttribute(col,3));g.setIndex(idx);
 walkLine=new THREE.Mesh(g,ribMat);walkLine.renderOrder=4;walkLine.frustumCulled=false;scene.add(walkLine)}
function pinEl(){const b=document.createElement("button");b.className="wpin";b.hidden=true;labelLayer.appendChild(b);return b}
function syncPins(){while(PINS.length<W.pts.length)PINS.push(pinEl());PINS.forEach((b,k)=>{const p=W.pts[k];if(!p){b.hidden=true;b._p=null;return}b._p=p;b.innerHTML=`<span class="pin ${k===0?"s":p.stop?"st":""}">${k===0?"S":p.stop?"★":k}</span>`;b.setAttribute("aria-label",(p.stop?"Science stop: ":"Waypoint: ")+wpName(p,k));b.onclick=()=>focusWp(k)});
 if(!pnrPin){pnrPin=pinEl();pnrPin.innerHTML=`<span class="pin pnr">↩ Turn back here</span>`}}
const baseUpdateLabels=updateLabels;
updateLabels=function(){baseUpdateLabels();const Wd=host.clientWidth,H=host.clientHeight,minF=CAM.tilt>.3?.02:.08;
 const place=(b,lat,lon,dx)=>{const q=posOf(lat,lon,.00003);if(facing(q)<minF){b.hidden=true;return}const sc=screenOf(q,Wd,H);if(sc.z>1||sc.x<-40||sc.x>Wd+40||sc.y<-40||sc.y>H+40){b.hidden=true;return}b.hidden=false;b.style.transform=`translate(${sc.x}px,${sc.y}px) translate(${dx},-50%)`};
 const vis=W.pts.length&&!$("walk").hidden;if(walkLine){walkLine.visible=!$("walk").hidden;ribU.wid.value=Math.max(2e-6,Math.max(.0004,altCam())*.006)}
 PINS.forEach(b=>{if(!b._p||!vis){b.hidden=true;return}place(b,b._p.lat,b._p.lon,"-50%")});
 if(pnrPin){if(vis&&R&&R.pnr!=null){const s=R.S[R.pnr];place(pnrPin,s.lat,s.lon,"8px")}else pnrPin.hidden=true}};
const basePlaceMarkers=placeMarkers;placeMarkers=function(){basePlaceMarkers();if(R){R=analyze();drawWalk()}};

// ---------- panel rendering
const fmtH=h=>{const H=Math.floor(h+1e-9),m=Math.round((h-H)*60);return m===60?`${H+1} h`:H?`${H} h ${String(m).padStart(2,"0")}`:`${m} min`};
window._renderWalk=()=>renderWalk();
const fmtG=g=>g>=1000?(g/1000).toFixed(g<1e4?2:1)+" kg":n0(g)+" g",fmtWh=w=>w>=1000?(w/1000).toFixed(2)+" kWh":n0(w)+" Wh";

// ---------- Monte Carlo walk check (Dec 2026): 1,000 simulated walks over the model's uncertainties.
// Uses the planner's own results at effort x0.8, x1.0 and x1.3 (the Methods range) and varies, per walk:
//  effort: triangular between 0.8 and 1.3, most likely 1.0 (the stated model range);
//  walking speed: normal, mean 1, sd 10% (clipped 0.75 to 1.25), which stretches suit time and battery use;
//  a stop for trouble (equipment, footing): 5% chance per hour on the move, 20 to 40 minutes at rest.
// All three are assumptions we chose and label as such; none is measured suit data.
function mcOdds(R,G,n){n=n||1000;if(!R||!G)return null;if(R.coolFail)return{n,ok:0,p:0,lim:{cool:n},o5:0,o50:0,o95:0};let seed=12345;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;
 const tri=(a,c,b)=>{const u=rnd(),f=(c-a)/(b-a);return u<f?a+Math.sqrt(u*(b-a)*(c-a)):b-Math.sqrt((1-u)*(b-a)*(b-c))};
 const gau=()=>{let u=0,v=0;while(!u)u=rnd();while(!v)v=rnd();return Math.sqrt(-2*Math.log(u))*Math.cos(2*Math.PI*v)};
 const rf=W.res/W.suit,C=R.caps,keys=Object.keys(R.left);const lerp=(q,k)=>k<=1?G.lo.used[q]+(R.used[q]-G.lo.used[q])*(k-.8)/.2:R.used[q]+(G.hi.used[q]-R.used[q])*(k-1)/.3;
 let ok=0;const lim={time:0},o2left=[];keys.forEach(q=>lim[q]=0);
 for(let i=0;i<n;i++){const k=tri(.8,1,1.3),v=Math.min(1.25,Math.max(.75,1+.1*gau()));let hrs=R.need/v,stopH=0;const moving=R.total/v;
  for(let h=0;h<moving;h+=1)if(rnd()<.05*Math.min(1,moving-h))stopH+=(20+20*rnd())/60;hrs+=stopH;
  const use={};keys.forEach(q=>{use[q]=q==="bat"?R.used.bat/v+W.suitW*stopH:lerp(q,k)+(q==="o2"?o2g(RES.stopW,stopH):q==="h2o"?h2og(RES.stopW,stopH):q==="rov"?RES.roverAuxW*stopH:0)});
  let fail=null;if(hrs>R.lim)fail="time";else for(const q of keys){if(use[q]>C[q]*(1-rf)+1e-9){fail=q;break}}
  if(fail)lim[fail]++;else ok++;if(use.o2!=null)o2left.push(1-use.o2/C.o2)}
 o2left.sort((a,b)=>a-b);const pc=x=>o2left[Math.min(o2left.length-1,Math.floor(x*o2left.length))];
 return{n,ok,p:ok/n,lim,o5:pc(.05),o50:pc(.5),o95:pc(.95)}}
window.mcOdds=mcOdds;
function rangeR(){const k0=UK;let lo=null,hi=null;try{UK=.8;lo=analyze();UK=1.3;hi=analyze()}finally{UK=k0}return lo&&hi?{lo,hi}:null}
function resRows(){const u=R.used,c=R.caps,rf=W.res/W.suit,G=rangeR(),q=k=>G?[G.lo.used[k],G.hi.used[k]]:null,rows=[["Oxygen",u.o2,c.o2,fmtG,q("o2")],["Cooling water",u.h2o,c.h2o,fmtG,q("h2o")],["Suit battery",u.bat,c.bat,fmtWh,null]];if(c.co2)rows.push(["CO₂ scrubber (LiOH)",u.co2,c.co2,fmtG,G&&G.lo.used.co2!=null?[G.lo.used.co2,G.hi.used.co2]:null]);if(W.mode==="rover")rows.push(["Rover battery",u.rov,c.rov,fmtWh,q("rov")]);
 return rows.map(([n,a,b,f,rg])=>({n,a,b,f,rg,frac:a/b,over:a>b*(1-rf),hiOver:!!rg&&rg[1]>b*(1-rf)}))}
const RNAME={safe:"Safest terrain",fast:"Fastest",eco:"Resource-saving",straight:"Straight line"};let cmpT=0;
function schedCmp(){clearTimeout(cmpT);cmpT=setTimeout(renderCmp,250)}
function renderCmp(){const el=$("w-cmp");if(!R||W.pts.length<2){el.hidden=true;return}
 const rows=["safe","fast","eco","straight"].map(k=>{const a=k==="straight"?analyze(false):analyze(true,k);return a&&{k,a,o2:a.used.o2/a.caps.o2}}).filter(Boolean);
 const cur=W.safe?W.rmode:"straight",min=f=>Math.min(...rows.map(f)),bt=min(r=>r.a.need),bo=min(r=>r.o2),bs=min(r=>r.a.steepKm);
 const td=(v,b,t)=>`<td class="${Math.abs(v-b)<1e-9?"cbest":""}">${t}</td>`;
 el.hidden=false;el.innerHTML=`<h3>Compare path choices</h3><table class="cmpt"><tr><th>Path</th><th>Distance</th><th>Suit time</th><th>Too steep</th><th>Oxygen*</th></tr>`+
  rows.map(r=>`<tr data-r="${r.k}" class="${r.k===cur?"on":""}"><td>${RNAME[r.k]}</td><td>${fmtKm(r.a.km)}</td>${td(r.a.need,bt,fmtH(r.a.need))}${td(r.a.steepKm,bs,r.a.steepKm<.005?"none":fmtKm(r.a.steepKm))}${td(r.o2,bo,Math.round(r.o2*100)+"%")}</tr>`).join("")+
  `</table><p class="note">Tap a row to use that path. Green marks the best in each column. "Too steep" is distance on slopes over your ${W.slope}° limit (Fastest ignores the limit). *Oxygen is the share of suit oxygen used, a simulated educational estimate. Differences of a few percent are within the precision of this model.</p>`;
 el.querySelectorAll("tr[data-r]").forEach(tr=>tr.onclick=()=>{const v=tr.dataset.r;W.safe=v!=="straight";if(W.safe)W.rmode=v;$("w-route").value=v;renderWalk()})}
function renderRes(){const el=$("w-res"),rf=W.res/W.suit;el.hidden=false;
 el.innerHTML=`<h3>Resources (estimate)</h3><span class="simtag">Simulated educational estimate — not real suit data</span>`+resRows().map(r=>`<div class="resrow"><span>${r.n}</span><div class="suitbar"><i class="${r.over?"over":""}" style="width:${Math.min(100,r.frac*100).toFixed(1)}%"></i><em style="left:${((1-rf)*100).toFixed(1)}%" title="Reserve starts here"></em></div><b>${r.f(r.a)} / ${r.f(r.b)}</b></div>${r.rg?`<div class="rng">Likely range ${r.f(r.rg[0])} – ${r.f(r.rg[1])}${r.hiOver&&!r.over?' <span class="rngw">· the high end cuts into your reserve</span>':""}</div>`:""}`).join("")+`<p class="note">Bars show use against capacity; the yellow line is where your reserve starts. <b>Likely range</b> = energy model 20% lower to 30% higher (an assumed spread, not a measured error). Average effort on this route: ${n0(R.used.o2/Math.max(1e-6,R.need)/1.429*20100/3600)} W. See Planning assumptions for how these are worked out.</p>`}
window.renderWalk=()=>renderWalk();
function renderWalk(){setTimeout(()=>window._tourRefresh&&window._tourRefresh(),0);R=analyze();let tiny=false;if(R){let oneWay=0;for(let k=1;k<W.pts.length;k++)oneWay+=dist(W.pts[k-1].lat,W.pts[k-1].lon,W.pts[k].lat,W.pts[k].lon);if(oneWay<.05){R=null;tiny=true}}window._walkR=R;const D0=W.safe&&R?analyze(false):null;syncPins();drawWalk();
 const P=W.pts;$("w-empty").textContent=P.length?"":"Click anywhere on Mars to place your start point (zoom into a close-up area for the sharpest terrain).";
 $("w-undo").disabled=!P.length;$("w-clear").disabled=!P.length;$("w-export").disabled=!R;
 $("w-list").innerHTML=P.map((p,k)=>{const s=R&&R.S.find(x=>x.wp===k&&!(k===0&&x.km>0));const eta=s?R.sunH(s.t-(s.dwell||0)):W.start;
  const ob=p.stop?`<ul class="obj">${brief(p).map(x=>`<li><b>${x[0]}.</b> ${x[1]}</li>`).join("")}</ul>`:"";
  return`<li class="wp ${p.stop?"stop":""}"><span class="pin ${k===0?"s":p.stop?"st":""}">${k===0?"S":p.stop?"★":k}</span><div><strong data-k="${k}">${wpName(p,k)}</strong><small>${k===0?"Leave":"Arrive"} ${hm(eta)} Mars time · ${fmtElev(elev(p.lat,p.lon))}${s&&k?` · ${fmtKm(s.km)} in`:""}</small>${p.note?`<p>${p.note}</p>`:""}${ob}</div>
  <div class="wpb">${k?`<button data-star="${k}" aria-pressed="${!!p.stop}" aria-label="${p.stop?"Make a plain waypoint":"Make a science stop"}">★</button>`:""}${p.stop?`<select data-dw="${k}" aria-label="Time at this stop">${[15,30,45,60,90,120].map(m=>`<option value="${m}" ${m===p.dwell?"selected":""}>${m} min</option>`).join("")}</select>`:""}<button data-del="${k}" aria-label="Remove this point">×</button></div></li>`}).join("");
 $("w-list").querySelectorAll("[data-star]").forEach(b=>b.onclick=()=>{const p=P[+b.dataset.star];p.stop=!p.stop;p.dwell=p.dwell||30;W.preset=null;markPreset();renderWalk()});
 $("w-list").querySelectorAll("[data-dw]").forEach(s=>s.onchange=()=>{P[+s.dataset.dw].dwell=+s.value;renderWalk()});
 $("w-list").querySelectorAll("[data-del]").forEach(b=>b.onclick=()=>{P.splice(+b.dataset.del,1);W.preset=null;markPreset();renderWalk()});
 $("w-list").querySelectorAll("strong[data-k]").forEach(s=>s.onclick=()=>focusWp(+s.dataset.k));
 if(!R){$("w-sum").innerHTML=`<div><b>—</b><span>Distance</span></div><div><b>—</b><span>Time</span></div><div><b>—</b><span>Climb</span></div>`;$("w-verdict").innerHTML=tiny?`<p class="verdict bad"><b>Add a second point further away.</b> Your points are less than 50 m apart, so there is no walk to plan yet.</p>`:"";$("w-res").hidden=true;$("w-cmp").hidden=true;$("w-flags").hidden=true;$("w-prof").hidden=true;return}
 const over=R.need>R.lim||R.short.length>0,pct=Math.min(100,R.need/W.suit*100);
 $("w-sum").innerHTML=`<div><b>${fmtKm(R.km)}</b><span>${W.ret?"Round trip":"One way"}</span></div><div><b>${fmtH(R.need)}</b><span>Suit time used</span></div><div><b>${n0(R.climb)} m</b><span>Total climb</span></div>
 <div class="suit"><div class="suitbar"><i class="${over?"over":""}" style="width:${pct}%"></i><em style="left:${(R.lim/W.suit*100).toFixed(1)}%" title="Reserve starts here"></em></div><div class="suitlab"><span>0 h</span><span>Reserve after ${fmtH(R.lim)}</span><span>${W.suit} h suit</span></div></div>`;
 renderRes();schedCmp();
 const pk=R.pnr!=null?R.S[R.pnr]:null;
 const cmpTxt=D0?(D0.steepKm>.05||D0.maxSl>R.maxSl+1?`<br><span style="color:var(--dust)">${RNAME[W.rmode]} path vs a straight line: steepest ${R.maxSl.toFixed(0)}° instead of ${D0.maxSl.toFixed(0)}°, ${R.km>D0.km?"+"+fmtKm(R.km-D0.km)+" walking":"same distance"}, ${fmtH(Math.abs(R.need-D0.need))} ${R.need>D0.need?"longer":"shorter"}.</span>`:`<br><span style="color:var(--dust)">The straight line is already the safest way here.</span>`):"";
 const RN={o2:"oxygen",h2o:"cooling water",bat:"suit battery",rov:"rover battery",time:"suit time",co2:"CO₂ scrubber",cool:"suit cooling (the EMU's sublimator needs vacuum and cannot work in Mars air)"},tooLong=R.need>R.lim,coolTxt=R.coolFail?` <b>This suit cannot cool you on Mars:</b> the EMU dumps heat by sublimating water ice into vacuum, and Mars air (about 4.6 Torr on average) is too thick for that (NASA ICES-2026-126). Pick the Mars suit concept, which uses an evaporator.`:"",resTxt=R.short.filter(q=>q!=="cool").length?` Estimated ${(a=>a.length>1?a.slice(0,-1).join(", ")+" and "+a[a.length-1]:a[0])(R.short.filter(q=>q!=="cool").map(q=>RN[q]))} would dip into the reserve before you get back.`:"";
 const G=rangeR(),pkm=r=>r&&r.pnr!=null?fmtKm(r.S[r.pnr].km):null,hiK=G&&pkm(G.hi),loK=G&&pkm(G.lo),loOver=G&&(G.lo.need>G.lo.lim||G.lo.short.length>0),hiOver=G&&(G.hi.need>G.hi.lim||G.hi.short.length>0);
  const rngTxt=over?(G&&hiK?` <span class="vrange">With the model's uncertainty (effort 20% lower to 30% higher, see Methods), turn back between <b>${hiK}</b> and <b>${loOver&&loK?loK:"the end of the walk"}</b>.</span>`:""):(G&&hiOver?` <span class="vrange">But if walking takes 30% more effort than modelled (the top of the uncertainty range), you'd have to turn back${hiK?` by <b>${hiK}</b>`:""}.</span>`:"");
  $("w-verdict").innerHTML=(over?`<p class="verdict bad"><b>${R.coolFail?"Wrong suit for Mars.":tooLong?"Too long for one EVA.":"Not enough supplies to get back safely."}</b>${coolTxt} ${tooLong?`You'd need ${fmtH(R.need)}, but the suit allows ${fmtH(R.lim)} before the reserve.`:""}${resTxt} ${pk?`Turn back by <b>${fmtKm(pk.km)}</b> (about ${hm(R.sunH(pk.t))} Mars time, limited by ${RN[R.pnrBy]}), marked ↩ on the globe.`:""} ${W.mode==="foot"?"Try a rover, a closer stop, or a shorter route.":"Try a closer stop, or split it into two EVAs."}${rngTxt}</p>`
  :`<p class="verdict"><b>Doable in one EVA.</b> Back by ${hm(R.endH)} Mars time with ${fmtH(R.lim-R.need)} spare before the ${fmtH(W.res)} reserve. Return to base looks feasible: estimated ${Object.entries(R.left).map(([q,v])=>`${Math.round(v*100)}% ${RN[q]}`).join(", ")} left (simulated).${rngTxt}</p>`).replace(/<\/p>$/,cmpTxt+"</p>");
 {const M=mcOdds(R,G);if(M){const pct=M.ok===M.n?100:M.ok===0?0:Math.min(99,Math.max(1,Math.round(M.p*100))),col=pct>=90?"var(--nom)":pct>=60?"var(--warnc)":"var(--bad)",RN2={o2:"oxygen",h2o:"cooling water",bat:"suit battery",rov:"rover battery",time:"suit time",co2:"CO₂ scrubber",cool:"suit cooling (the EMU's sublimator needs vacuum and cannot work in Mars air)"};
  const why=Object.entries(M.lim).filter(([,c])=>c>0).sort((a,b)=>b[1]-a[1]).map(([q,c])=>`${RN2[q]} (${c/M.n<.01?"under 1":Math.round(c/M.n*100)}% of runs)`).join(", ");const ol=x=>x<=0?"none":Math.round(x*100)+"%";
  $("w-verdict").insertAdjacentHTML("beforeend",`<div class="mc"><div class="mc-h"><b>Odds of getting home</b><span class="simtag">Simulated</span></div>
   <div class="mc-row"><b class="mc-p" style="color:${col}">${pct}%</b><span>${M.ok===0?`None of ${M.n.toLocaleString()} simulated walks get back with the ${fmtH(W.res)} reserve untouched. First to run short: ${why}.`:`of ${M.n.toLocaleString()} simulated walks get back with the ${fmtH(W.res)} reserve untouched${why?`. The rest ran short of ${why}`:""}.`}</span></div>
   <div class="mc-bar" aria-hidden="true"><i style="width:${pct}%;background:${col}"></i></div>
   <p class="srcmini">Each run draws effort (×0.8 to ×1.3, most likely ×1.0), walking speed (±10%) and a 5%-per-hour chance of a 20–40 min stop. Oxygen left at the end: ${ol(M.o5)} in a bad run, ${ol(M.o50)} typically, ${ol(M.o95)} in a good run. Assumptions, not suit test data.</p></div>`)}}
 {const ks=Object.keys(R.terr).map(Number).sort((a,b)=>a-b),coarse=ks.some(r=>r>=7400);
  $("w-verdict").insertAdjacentHTML("beforeend",`<p class="tbadge" title="Which elevation data this route was planned on">Terrain: ${ks.map(resLab).join(" + ")}</p>`+(R.polar?`<p class="note tcoarse">Near the pole the map's grid cells squeeze together, which creates fake steep slopes. Slope numbers on this route are unreliable.</p>`:"")+(coarse?`<p class="note tcoarse">${ks.length>1?"Part of this route uses":"This route uses"} coarse ${resLab(ks[ks.length-1])} terrain, so small slopes, boulders and cliffs don't show. Real slopes can be much steeper.</p>`:""))}
 // hazard flags
 const fl=[],steepPct=R.steepKm/R.km*100;
 if(R.steepKm>.05)fl.push(["hi",`${fmtKm(R.steepKm)} steeper than your ${W.slope}° limit (max ${R.maxSl.toFixed(0)}°). ${W.mode==="rover"?"The rover can't drive those parts, so they're walked.":"Look for a switchback or another line."}`]);
 else if(R.maxSl>W.slope*.66)fl.push(["md",`Steepest section about ${R.maxSl.toFixed(0)}°, close to your limit.`]);
 if(R.darkKm>.05)fl.push(["hi",`${fmtKm(R.darkKm)} after sunset (sunset ${hm(R.sunset)} Mars time). Start earlier or shorten the walk.`]);
 if(R.softKm>.2)fl.push(["md",`${Math.round(R.softKm/R.km*100)}% of the route is over low thermal inertia ground: likely loose dust or sand, so slower and tiring footing.`]);
 if(R.dustKm>.2)fl.push(["md",`${Math.round(R.dustKm/R.km*100)}% of the route is heavily dust-covered: expect dust on suits and seals.`]);
 if(R.mt.Ls>=180)fl.push(["md",`Dust storm season (Ls ${R.mt.Ls.toFixed(0)}°): most large dust storms happen between Ls 180° and 360°. Check the weather before you go.`]);
 const dose=R.need*.67/24;fl.push(["",`Radiation: about ${dose.toFixed(2)} mSv from cosmic rays during this EVA, using the 0.67 mSv per day Curiosity measured at Gale (no suit shielding, no solar storms).`]);
 if(!over&&!fl.some(x=>x[0]==="hi"))fl.unshift(["ok","No red flags at this map's resolution."]);
 $("w-flags").hidden=false;$("w-flags").innerHTML=`<h3>Hazards and checks</h3><ul class="risks">${fl.map(x=>`<li class="${x[0]}">${x[1]}</li>`).join("")}</ul>`;
 drawChart()}
function drawChart(){const S=R.S,total=R.km,Wd=340,H=170,l=46,r=8,t=14,b=24,pw=Wd-l-r,ph=H-t-b;let hi=-1e9,lo=1e9;S.forEach(p=>{hi=Math.max(hi,p.m);lo=Math.min(lo,p.m)});
 const span=Math.max(hi-lo,40),stp=[20,50,100,200,500,1000,2000,5000].find(v=>span/v<=4)||5000,y0=Math.floor(lo/stp)*stp,y1=Math.max(y0+stp,Math.ceil(hi/stp)*stp),xs=k=>l+k/total*pw,ys=m=>t+(y1-m)/(y1-y0)*ph;
 let o="";
 // steep and dark bands
 const band=(test,cls)=>{let a=null;S.forEach((p,k)=>{const on=k>0&&test(p);if(on&&a==null)a=S[k-1].km;if((!on||k===S.length-1)&&a!=null){const e=on?p.km:S[k-1].km;o+=`<rect class="${cls}" x="${xs(a).toFixed(1)}" y="${t}" width="${Math.max(1,xs(e)-xs(a)).toFixed(1)}" height="${ph}"/>`;a=null}})};
 band(p=>p.sun<0,"dark");band(p=>p.slope>W.slope,"steep");
 for(let v=y0;v<=y1+1e-6;v+=stp)o+=`<line x1="${l}" x2="${Wd-r}" y1="${ys(v).toFixed(1)}" y2="${ys(v).toFixed(1)}" class="grid"/><text x="${l-6}" y="${(ys(v)+3.5).toFixed(1)}" text-anchor="end">${stp<1000?n0(v):(v/1000).toLocaleString("en-US",{maximumFractionDigits:1})+"k"}</text>`;
 const kst=[.5,1,2,5,10,20,50].find(v=>total/v<=5)||100;for(let k=0;k<=total+1e-9;k+=kst)o+=`<text x="${xs(k).toFixed(1)}" y="${H-7}" text-anchor="${k?"middle":"start"}">${kst<1?k.toFixed(1):n0(k)}${k?"":" km"}</text>`;
 const pts=S.map(p=>xs(p.km).toFixed(1)+","+ys(p.m).toFixed(1)).join(" ");
 o+=`<polygon class="area" points="${l},${t+ph} ${pts} ${Wd-r},${t+ph}"/><polyline class="line" points="${pts}"/>`;
 S.forEach(p=>{if(p.wp!=null&&W.pts[p.wp]&&W.pts[p.wp].stop&&p.km>0){const x=xs(p.km).toFixed(1);o+=`<line class="stopl" x1="${x}" x2="${x}" y1="${t}" y2="${t+ph}"/><text class="stopt" x="${x}" y="${t-3}" text-anchor="middle">★</text>`}});
 if(R.pnr!=null){const x=xs(R.S[R.pnr].km).toFixed(1);o+=`<line class="pnrl" x1="${x}" x2="${x}" y1="${t}" y2="${t+ph}"/><text class="pnrt" x="${x}" y="${t+ph-4}" text-anchor="${+x>Wd-60?"end":"start"}" dx="${+x>Wd-60?-4:4}">↩ turn back</text>`}
 o+=`<line id="w-cur" class="cur" x1="0" x2="0" y1="${t}" y2="${t+ph}" visibility="hidden"/><text x="${Wd-r}" y="${t+10}" text-anchor="end" id="w-curt" class="curt"></text>`;
 $("w-chart").innerHTML=o;$("w-chart")._s={l,pw,total,xs};$("w-prof").hidden=false}
$("w-chart").addEventListener("pointermove",e=>{const s=$("w-chart")._s;if(!s||!R)return;const r=$("w-chart").getBoundingClientRect(),x=(e.clientX-r.left)/r.width*340,km=cl((x-s.l)/s.pw,0,1)*s.total;
 const p=R.S.reduce((a,b)=>Math.abs(b.km-km)<Math.abs(a.km-km)?b:a);$("w-cur").setAttribute("x1",s.xs(p.km));$("w-cur").setAttribute("x2",s.xs(p.km));$("w-cur").setAttribute("visibility","visible");
 $("w-curt").textContent=`${fmtKm(p.km)} · ${fmtElev(p.m)} · ${p.slope.toFixed(0)}° · ${hm(R.sunH(p.t))}`;probe.visible=true;probe.position.copy(posOf(p.lat,p.lon,.0003))});
$("w-chart").addEventListener("pointerleave",()=>{probe.visible=false;const c=$("w-cur");if(c)c.setAttribute("visibility","hidden");if($("w-curt"))$("w-curt").textContent=""});

// ---------- interaction
function routeView(){const P=W.pts;if(!P.length)return;let la=0,lo=0,x=0,y=0;P.forEach(p=>{la+=p.lat;x+=Math.cos(p.lon*D2R);y+=Math.sin(p.lon*D2R)});la/=P.length;lo=Math.atan2(y,x)/D2R;
 let span=0;P.forEach(a=>P.forEach(b=>span=Math.max(span,dist(a.lat,a.lon,b.lat,b.lon))));return{lat:la,lon:lo,range:Math.max(.0045,span/RM*2.6)}}
function focusWp(k){const p=W.pts[k];if(p)flyTo(p.lat,p.lon,Math.min(CAM.range,.012),Math.max(50,CAM.tilt/D2R),CAM.heading/D2R)}
window.walkClick=ll=>{W.pts.push({lat:ll.lat,lon:ll.lon,stop:W.arm&&W.pts.length>0,dwell:30});if(W.arm){W.arm=false;$("w-arm").setAttribute("aria-pressed","false")}W.preset=null;markPreset();renderWalk()};
function markPreset(){document.querySelectorAll("[data-preset]").forEach(b=>b.setAttribute("aria-pressed",b.dataset.preset===W.preset))}
function markMode(){document.querySelectorAll("#w-mode button").forEach(b=>b.setAttribute("aria-pressed",b.dataset.mode===W.mode));$("w-ret").checked=W.ret}
function loadPreset(id,fly){const P=PRESETS[id];W.preset=id;W.mode=P.mode;W.ret=P.ret;W.start=P.start;W.pts=P.pts.map(p=>({...p,dwell:p.dwell||30,stop:!!p.stop}));syncAssume();markPreset();markMode();renderWalk();
 if(fly!==false){const v=routeView(),h=id==="gale"?185:255;setLayer("viking");flyTo(v.lat,v.lon,v.range,58,h)}}
function setWalk(on){window.walkOn=on;atlasEl.classList.toggle("walking",on);if(on){if(measuring)setMeasure(false);$("info").hidden=true;ring.visible=false;picked=null;drawIce();renderWalk()}else{probe.visible=false}}
document.querySelectorAll("[data-preset]").forEach(b=>b.onclick=()=>loadPreset(b.dataset.preset));
document.querySelectorAll("#w-mode button").forEach(b=>b.onclick=()=>{W.mode=b.dataset.mode;markMode();renderWalk()});
$("w-ret").onchange=e=>{W.ret=e.target.checked;renderWalk()};$("w-route").onchange=e=>{const v=e.target.value;W.safe=v!=="straight";if(W.safe)W.rmode=v;renderWalk()};
$("w-arm").onclick=()=>{W.arm=!W.arm;$("w-arm").setAttribute("aria-pressed",W.arm)};
$("w-undo").onclick=()=>{W.pts.pop();W.preset=null;markPreset();renderWalk()};
$("w-clear").onclick=()=>{W.pts=[];W.preset=null;markPreset();renderWalk()};
$("w-close").onclick=()=>openPanel("walk",false);
$("btn-walk").onclick=()=>{const on=$("walk").hidden;openPanel("walk",on);if(on&&!W.pts.length)loadPreset("jezero")};
// assumptions
const AS=[["a-start","start",v=>hm(v)],["a-suit","suit",v=>v+" h"],["a-res","res",v=>fmtH(v)],["a-pace","pace",v=>"×"+v.toFixed(2)],["a-rover","rover",v=>v+" km/h"],["a-slope","slope",v=>v+"°"],["a-body","body",v=>v+" kg"],["a-load","load",v=>v+" kg"],["a-suitW","suitW",v=>v+" W"],["a-rovKWh","rovKWh",v=>v.toFixed(1)+" kWh"]];
function syncAssume(){AS.forEach(([id,k,fm])=>{$(id).value=W[k];$(id+"-o").textContent=fm(W[k])});const d=W.date||new Date();$("a-date").value=d.toISOString().slice(0,10)}
AS.forEach(([id,k,fm])=>$(id).addEventListener("input",e=>{W[k]=+e.target.value;$(id+"-o").textContent=fm(W[k]);renderWalk()}));
{const sel=$("w-suit"),note=$("w-suitnote");if(sel){const show=()=>{const S=SUITS[W.suitModel];sel.value=W.suitModel;note.textContent=S.short};
 sel.onchange=()=>{W.suitModel=sel.value;const S=SUITS[W.suitModel];if(S.suit){W.suit=S.suit;W.load=S.load;W.suitW=S.suitW}syncAssume();show();renderWalk()};show()}}
$("a-date").addEventListener("change",e=>{const v=e.target.value;W.date=v?new Date(v+"T12:00:00Z"):null;renderWalk();renderCond()});
syncAssume();
// copy a plain-text EVA briefing (downloads are blocked inside the artifact frame)
const ll4=p=>`${p.lat.toFixed(4)}°, ${p.lon.toFixed(4)}°E`;
function briefingText(){const P=W.pts,mt=R.mt,pk=R.pnr!=null?R.S[R.pnr]:null,L=[];
 L.push("MARSWALK PLAN (Martian Guide concept planner)");
 L.push(`Route: ${P.map((p,k)=>wpName(p,k)).join(" > ")}${W.ret?" > back to start":""}`);
 L.push(`Path choice: ${W.safe?RNAME[W.rmode]:"Straight line"}`);
 L.push(`Suit: ${SUITS[W.suitModel].name}${R.coolFail?" | WRONG SUIT FOR MARS: its sublimator needs vacuum and cannot cool you in Mars air":""}`);
 L.push(`Mode: ${W.mode==="foot"?"on foot":"with a rover"} | ${fmtKm(R.km)} ${W.ret?"round trip":"one way"} | climb ${n0(R.climb)} m | steepest ${R.maxSl.toFixed(0)} deg`);
 L.push(`Season: Mars Year ${mt.my}, Ls ${mt.Ls.toFixed(0)} deg | sunrise ${hm(R.sunrise)}, sunset ${hm(R.sunset)} local solar time`);
 L.push(`Timing: leave ${hm(W.start)}, back by ${hm(R.endH)} | suit time ${fmtH(R.need)} of ${W.suit} h (reserve ${fmtH(W.res)})`);
 L.push("Resources (SIMULATED educational estimate, not real suit data): "+resRows().map(r=>`${r.n.toLowerCase()} ${r.f(r.a)} of ${r.f(r.b)}`).join(", "));
 L.push(pk?`TURN BACK by ${fmtKm(pk.km)} (about ${hm(R.sunH(pk.t))}, limited by ${({time:"suit time",o2:"oxygen",h2o:"cooling water",bat:"suit battery",rov:"rover battery",co2:"CO2 scrubber"})[R.pnrBy]||R.pnrBy} (simulated)) at ${ll4(pk)}`:"Within the suit budget the whole way.");
 L.push("","Points:");
 P.forEach((p,k)=>{const s=R.S.find(x=>x.wp===k&&!(k===0&&x.km>0));L.push(`${k===0?"S":k}. ${wpName(p,k)} | ${ll4(p)} | ${fmtElev(elev(p.lat,p.lon))}${s&&k?` | arrive ${hm(R.sunH(s.t-(s.dwell||0)))}`:""}${p.stop?` | stop ${p.dwell} min`:""}`);
  if(p.stop)brief(p).forEach(x=>L.push(`   - ${x[0]}: ${x[1].replace(/<[^>]+>/g,"")}`))});
 L.push("","Checks:");document.querySelectorAll("#w-flags li").forEach(li=>L.push("- "+li.textContent));
 L.push("","Data: MOLA/HRSC terrain, MGS TES, SWIM ice, MRO CTX, Mars Odyssey THEMIS, Curiosity REMS and RAD. Concept plan only, not for real mission use.");
 return L.join("\n")}
$("w-export").onclick=async()=>{if(!R)return;try{await navigator.clipboard.writeText(briefingText());toast("EVA plan copied. Paste it into a doc or message.")}catch(e){toast("Couldn't copy here. Your browser blocked the clipboard.")}};

// ---------- conditions panel
const REMS=[{"terrestrial_date":"2026-08-25","sol":"4995","ls":"341","min_temp":"-71","max_temp":"-5","pressure":"777","atmo_opacity":"Sunny","sunrise":"06:46","sunset":"18:51","local_uv_irradiance_index":"Moderate"},{"terrestrial_date":"2026-08-24","sol":"4994","ls":"340","min_temp":"-70","max_temp":"-7","pressure":"777","atmo_opacity":"Sunny","sunrise":"06:46","sunset":"18:52","local_uv_irradiance_index":"Moderate"},{"terrestrial_date":"2026-08-23","sol":"4993","ls":"340","min_temp":"-70","max_temp":"-6","pressure":"780","atmo_opacity":"Sunny","sunrise":"06:46","sunset":"18:52","local_uv_irradiance_index":"Moderate"},{"terrestrial_date":"2026-08-22","sol":"4992","ls":"339","min_temp":"-69","max_temp":"-6","pressure":"780","atmo_opacity":"Sunny","sunrise":"06:47","sunset":"18:52","local_uv_irradiance_index":"Moderate"},{"terrestrial_date":"2026-08-21","sol":"4991","ls":"339","min_temp":"-69","max_temp":"-11","pressure":"779","atmo_opacity":"Sunny","sunrise":"06:47","sunset":"18:52","local_uv_irradiance_index":"Moderate"},{"terrestrial_date":"2026-08-20","sol":"4990","ls":"338","min_temp":"-72","max_temp":"-8","pressure":"779","atmo_opacity":"Sunny","sunrise":"06:47","sunset":"18:52","local_uv_irradiance_index":"Moderate"},{"terrestrial_date":"2026-08-19","sol":"4989","ls":"337","min_temp":"-72","max_temp":"-6","pressure":"778","atmo_opacity":"Sunny","sunrise":"06:47","sunset":"18:53","local_uv_irradiance_index":"Moderate"},{"terrestrial_date":"2026-08-18","sol":"4988","ls":"337","min_temp":"-70","max_temp":"-10","pressure":"780","atmo_opacity":"Sunny","sunrise":"06:47","sunset":"18:53","local_uv_irradiance_index":"Moderate"},{"terrestrial_date":"2026-08-17","sol":"4987","ls":"336","min_temp":"-70","max_temp":"-9","pressure":"781","atmo_opacity":"Sunny","sunrise":"06:47","sunset":"18:53","local_uv_irradiance_index":"Moderate"},{"terrestrial_date":"2026-08-16","sol":"4986","ls":"336","min_temp":"-71","max_temp":"-9","pressure":"782","atmo_opacity":"Sunny","sunrise":"06:47","sunset":"18:53","local_uv_irradiance_index":"Moderate"},{"terrestrial_date":"2026-08-15","sol":"4985","ls":"335","min_temp":"-70","max_temp":"-6","pressure":"781","atmo_opacity":"Sunny","sunrise":"06:47","sunset":"18:53","local_uv_irradiance_index":"Moderate"},{"terrestrial_date":"2026-08-14","sol":"4984","ls":"335","min_temp":"-71","max_temp":"-6","pressure":"780","atmo_opacity":"Sunny","sunrise":"06:47","sunset":"18:53","local_uv_irradiance_index":"Moderate"},{"terrestrial_date":"2026-08-13","sol":"4983","ls":"334","min_temp":"-70","max_temp":"-4","pressure":"782","atmo_opacity":"Sunny","sunrise":"06:47","sunset":"18:54","local_uv_irradiance_index":"Moderate"},{"terrestrial_date":"2026-08-12","sol":"4982","ls":"334","min_temp":"-69","max_temp":"-6","pressure":"780","atmo_opacity":"Sunny","sunrise":"06:47","sunset":"18:54","local_uv_irradiance_index":"Moderate"},{"terrestrial_date":"2026-08-11","sol":"4981","ls":"333","min_temp":"-69","max_temp":"-8","pressure":"783","atmo_opacity":"Sunny","sunrise":"06:47","sunset":"18:54","local_uv_irradiance_index":"Moderate"},{"terrestrial_date":"2026-08-09","sol":"4980","ls":"332","min_temp":"-78","max_temp":"-7","pressure":"781","atmo_opacity":"Sunny","sunrise":"06:47","sunset":"18:54","local_uv_irradiance_index":"Moderate"},{"terrestrial_date":"2026-08-08","sol":"4979","ls":"332","min_temp":"-71","max_temp":"-7","pressure":"785","atmo_opacity":"Sunny","sunrise":"06:47","sunset":"18:54","local_uv_irradiance_index":"Moderate"},{"terrestrial_date":"2026-08-07","sol":"4978","ls":"331","min_temp":"-72","max_temp":"-7","pressure":"781","atmo_opacity":"Sunny","sunrise":"06:47","sunset":"18:54","local_uv_irradiance_index":"Moderate"},{"terrestrial_date":"2026-08-06","sol":"4977","ls":"331","min_temp":"-70","max_temp":"-4","pressure":"786","atmo_opacity":"Sunny","sunrise":"06:47","sunset":"18:54","local_uv_irradiance_index":"Moderate"},{"terrestrial_date":"2026-08-05","sol":"4976","ls":"330","min_temp":"-72","max_temp":"-5","pressure":"781","atmo_opacity":"Sunny","sunrise":"06:47","sunset":"18:54","local_uv_irradiance_index":"Moderate"},{"terrestrial_date":"2026-08-04","sol":"4975","ls":"330","min_temp":"-71","max_temp":"-6","pressure":"786","atmo_opacity":"Sunny","sunrise":"06:46","sunset":"18:54","local_uv_irradiance_index":"Moderate"},{"terrestrial_date":"2026-08-03","sol":"4974","ls":"329","min_temp":"-72","max_temp":"-8","pressure":"783","atmo_opacity":"Sunny","sunrise":"06:46","sunset":"18:55","local_uv_irradiance_index":"Moderate"},{"terrestrial_date":"2026-08-02","sol":"4973","ls":"328","min_temp":"-69","max_temp":"-3","pressure":"784","atmo_opacity":"Sunny","sunrise":"06:46","sunset":"18:55","local_uv_irradiance_index":"Moderate"},{"terrestrial_date":"2026-08-01","sol":"4972","ls":"328","min_temp":"-69","max_temp":"-6","pressure":"784","atmo_opacity":"Sunny","sunrise":"06:46","sunset":"18:55","local_uv_irradiance_index":"Moderate"},{"terrestrial_date":"2026-07-31","sol":"4971","ls":"327","min_temp":"-70","max_temp":"-4","pressure":"782","atmo_opacity":"Sunny","sunrise":"06:46","sunset":"18:55","local_uv_irradiance_index":"Moderate"},{"terrestrial_date":"2026-07-30","sol":"4970","ls":"327","min_temp":"-72","max_temp":"-5","pressure":"786","atmo_opacity":"Sunny","sunrise":"06:46","sunset":"18:55","local_uv_irradiance_index":"Moderate"},{"terrestrial_date":"2026-07-29","sol":"4969","ls":"326","min_temp":"-71","max_temp":"-4","pressure":"783","atmo_opacity":"Sunny","sunrise":"06:46","sunset":"18:55","local_uv_irradiance_index":"Moderate"},{"terrestrial_date":"2026-07-28","sol":"4968","ls":"326","min_temp":"-70","max_temp":"-3","pressure":"791","atmo_opacity":"Sunny","sunrise":"06:46","sunset":"18:55","local_uv_irradiance_index":"Moderate"},{"terrestrial_date":"2026-07-27","sol":"4967","ls":"325","min_temp":"-72","max_temp":"-3","pressure":"784","atmo_opacity":"Sunny","sunrise":"06:46","sunset":"18:55","local_uv_irradiance_index":"Moderate"},{"terrestrial_date":"2026-07-26","sol":"4966","ls":"325","min_temp":"-71","max_temp":"-3","pressure":"786","atmo_opacity":"Sunny","sunrise":"06:46","sunset":"18:55","local_uv_irradiance_index":"Moderate"},{"terrestrial_date":"2026-07-25","sol":"4965","ls":"324","min_temp":"-71","max_temp":"0","pressure":"785","atmo_opacity":"Sunny","sunrise":"06:46","sunset":"18:55","local_uv_irradiance_index":"Moderate"},{"terrestrial_date":"2026-07-24","sol":"4964","ls":"323","min_temp":"-70","max_temp":"-3","pressure":"784","atmo_opacity":"Sunny","sunrise":"06:45","sunset":"18:55","local_uv_irradiance_index":"Moderate"},{"terrestrial_date":"2026-07-23","sol":"4963","ls":"323","min_temp":"-70","max_temp":"-2","pressure":"786","atmo_opacity":"Sunny","sunrise":"06:45","sunset":"18:55","local_uv_irradiance_index":"Moderate"},{"terrestrial_date":"2026-07-22","sol":"4962","ls":"322","min_temp":"-74","max_temp":"-7","pressure":"786","atmo_opacity":"Sunny","sunrise":"06:45","sunset":"18:55","local_uv_irradiance_index":"Moderate"},{"terrestrial_date":"2026-07-21","sol":"4961","ls":"322","min_temp":"-72","max_temp":"-10","pressure":"793","atmo_opacity":"Sunny","sunrise":"06:45","sunset":"18:55","local_uv_irradiance_index":"Moderate"},{"terrestrial_date":"2026-07-20","sol":"4960","ls":"321","min_temp":"-72","max_temp":"-9","pressure":"786","atmo_opacity":"Sunny","sunrise":"06:45","sunset":"18:55","local_uv_irradiance_index":"Moderate"},{"terrestrial_date":"2026-07-19","sol":"4959","ls":"320","min_temp":"-72","max_temp":"-7","pressure":"788","atmo_opacity":"Sunny","sunrise":"06:45","sunset":"18:55","local_uv_irradiance_index":"Moderate"},{"terrestrial_date":"2026-07-18","sol":"4958","ls":"320","min_temp":"-72","max_temp":"-12","pressure":"787","atmo_opacity":"Sunny","sunrise":"06:44","sunset":"18:55","local_uv_irradiance_index":"Moderate"},{"terrestrial_date":"2026-07-17","sol":"4957","ls":"319","min_temp":"-71","max_temp":"-16","pressure":"792","atmo_opacity":"Sunny","sunrise":"06:44","sunset":"18:55","local_uv_irradiance_index":"Moderate"},{"terrestrial_date":"2026-07-16","sol":"4956","ls":"319","min_temp":"-66","max_temp":"-11","pressure":"782","atmo_opacity":"Sunny","sunrise":"06:44","sunset":"18:55","local_uv_irradiance_index":"Moderate"}];
function condSite(){if(W.pts.length&&!$("walk").hidden)return{lat:W.pts[0].lat,lon:W.pts[0].lon,name:wpName(W.pts[0],0)};if(picked)return{lat:picked.lat,lon:picked.lon,name:$("i-title").textContent};return{lat:CAM.lat,lon:CAM.lon,name:"centre of view"}}

// ===== Section 3 simulations (Dec 2026) =====
// Planet positions: JPL "Keplerian elements for approximate positions of the major planets" (Standish), J2000 elements and rates per century, valid 1800-2050.
const KEP={earth:[1.00000261,.00000562,.01671123,-.00004392,-.00001531,-.01294668,100.46457166,35999.37244981,102.93768193,.32327364,0,0],
 mars:[1.52371034,.00001847,.09339410,.00007882,1.84969142,-.00813131,-4.55343205,19140.30268499,-23.94362959,.44441088,49.55953891,-.29257343]};
function helio(k,ms){const T=(ms/864e5+2440587.5-2451545)/36525,e0=KEP[k],a=e0[0]+e0[1]*T,e=e0[2]+e0[3]*T,I=(e0[4]+e0[5]*T)*D2R,L=e0[6]+e0[7]*T,w=e0[8]+e0[9]*T,O=(e0[10]+e0[11]*T)*D2R;
 let M=((L-w)%360+540)%360-180;M*=D2R;let E=M+e*Math.sin(M);for(let i=0;i<8;i++)E-=(E-e*Math.sin(E)-M)/(1-e*Math.cos(E));
 const x=a*(Math.cos(E)-e),y=a*Math.sqrt(1-e*e)*Math.sin(E),ww=w*D2R-O,cw=Math.cos(ww),sw=Math.sin(ww),cO=Math.cos(O),sO=Math.sin(O),cI=Math.cos(I),sI=Math.sin(I);
 return[(cw*cO-sw*sO*cI)*x+(-sw*cO-cw*sO*cI)*y,(cw*sO+sw*cO*cI)*x+(-sw*sO+cw*cO*cI)*y,(sw*sI)*x+(cw*sI)*y]}
const AU_KM=149597870.7,C_KMS=299792.458;
function earthLink(ms){const E=helio("earth",ms),M=helio("mars",ms),d=[M[0]-E[0],M[1]-E[1],M[2]-E[2]],dd=Math.hypot(...d),re=Math.hypot(...E),rm=Math.hypot(...M);
 const elong=Math.acos(Math.max(-1,Math.min(1,-(E[0]*d[0]+E[1]*d[1]+E[2]*d[2])/(re*dd))))/D2R; // Sun-Earth-Mars angle seen from Earth
 return{au:dd,min:dd*AU_KM/C_KMS/60,elong,rm}}
function nextConj(ms){let best=null;for(let dd=0;dd<800;dd++){const t=ms+dd*864e5,a=earthLink(t).elong;if(a<2.5){let lo=t;while(earthLink(lo-864e5).elong<2.5)lo-=864e5;let hi=t;while(earthLink(hi+864e5).elong<2.5)hi+=864e5;best={start:lo,end:hi,inNow:dd===0};break}}return best}
window.earthLink=earthLink;window.nextConj=nextConj;
// Solar power on the ground. Sun distance from the orbit above; sun path from the Mars24 clock.
// Light through dust: direct beam exp(-tau/mu) plus an approximate forward-scattered part 0.6(1-exp(-tau/mu))exp(-0.25 tau).
// A first-order model, not the Appelbaum & Flood (1990) tables used for mission design.
function solarSol(lat,dec,tau,ms){const S=1361/Math.pow(earthLink(ms).rm,2),ph=lat*D2R,de=dec*D2R;let Wh=0,clear=0,peak=0;
 for(let m=0;m<1480;m+=4){const h=(m/1480*24-12)*15*D2R,mu=Math.sin(ph)*Math.sin(de)+Math.cos(ph)*Math.cos(de)*Math.cos(h);if(mu<=0.01)continue;
  const dir=Math.exp(-tau/mu),T=dir+.6*(1-dir)*Math.exp(-.25*tau),g=S*mu*T;Wh+=g*4*61.65/3600;clear+=S*mu*4*61.65/3600;peak=Math.max(peak,g)}
 return{S,Wh,clear,peak}}
window.solarSol=solarSol;
let condTau=null;
function renderExtra(){const box=$("k-extra");if(!box||$("cond").hidden)return;const now=Date.now(),mt=marsTime(now),s=condSite();
 if(condTau===null)condTau=mt.Ls>=180?0.9:0.5;
 if(!box.dataset.built){box.dataset.built=1;box.innerHTML=`<details open class="kx"><summary>Solar power here <span class="lbl m">Model</span></summary>
  <label class="sl" for="k-tau"><span>Dust in the air (optical depth τ): <b id="k-tauv"></b></span><input id="k-tau" type="range" min="0.2" max="5" step="0.1"></label>
  <p class="note" id="k-taun"></p><div class="kx-grid" id="k-sol"></div><p class="srcmini">Sunlight reaching Mars from the date's Sun–Mars distance; sun path from the Mars24 clock. Dust dimming is a first-order model (direct beam plus approximate scattered light), not the Appelbaum &amp; Flood (1990) tables used for missions. Panels: 1 m², 20% efficient, flat, no dust on the panel.</p></details>
  <details open class="kx"><summary>Link to Earth <span class="lbl d">Derived</span></summary><div class="kx-grid" id="k-earth"></div><p class="note" id="k-conj"></p>
  <p class="srcmini">Earth and Mars positions from JPL's approximate planet orbit elements (Standish). Radio signals travel at the speed of light, so mission control always hears an EVA late. Near solar conjunction the Sun sits between the planets and missions pause commands.</p></details>`;
  const r=$("k-tau");r.value=condTau;r.oninput=()=>{condTau=+r.value;box.dataset.t=0;renderExtra()}}
 if(now-(+box.dataset.t||0)<4000)return;box.dataset.t=now;
 $("k-tauv").textContent=condTau.toFixed(1);$("k-taun").textContent=condTau<.7?"Clear for Mars (typical outside the dusty season).":condTau<1.5?"Hazy: typical of the dusty season (Ls 180°–360°).":condTau<3?"A regional dust storm.":"A global dust storm, like the one that ended Opportunity in 2018 (τ above 10 at its peak).";
 const P=solarSol(s.lat,mt.dec,condTau,now),kwh=P.Wh*.2/1000,pct=P.clear?P.Wh/P.clear*100:0,bkWh=caps().bat/1000,bat=kwh*10/bkWh;
 $("k-sol").innerHTML=`<div><span>Sunlight at the top of the air</span><b>${Math.round(P.S)} W/m²</b></div><div><span>Peak on the ground</span><b>${Math.round(P.peak)} W/m²</b></div>
  <div><span>1 m² panel per sol</span><b>${kwh.toFixed(2)} kWh</b></div><div><span>Versus a dust-free sky</span><b>${Math.round(pct)}%</b></div>
  <div class="wide"><span>A 10 m² array would recharge the ${bkWh.toFixed(2)} kWh suit battery</span><b>${bat<.1?"less than once":bat.toFixed(1)+" times"} per sol</b></div>`;
 const L=earthLink(now),c=nextConj(now),f=d=>new Date(d).toLocaleDateString(undefined,{day:"numeric",month:"short",year:"numeric"});
 $("k-earth").innerHTML=`<div><span>Distance to Earth</span><b>${(L.au*AU_KM/1e6).toFixed(0)} million km</b></div><div><span>Radio delay, one way</span><b>${L.min.toFixed(1)} min</b></div>
  <div><span>Question and answer</span><b>${(2*L.min).toFixed(0)} min</b></div><div><span>Sun–Earth–Mars angle</span><b>${L.elong.toFixed(1)}°</b></div>`;
 $("k-conj").innerHTML=c?(c.inNow?`<b style="color:var(--bad)">Solar conjunction now:</b> the Sun is within 2.5° of Mars as seen from Earth until about ${f(c.end)}. Expect no new commands from Earth.`:`Next solar conjunction (Mars within 2.5° of the Sun, commands paused): about <b>${f(c.start)}</b> to <b>${f(c.end)}</b>.`):"No solar conjunction in the next two years."}
{const base=renderCond;renderCond=function(){base();renderExtra()}}

function renderCond(){if($("cond").hidden)return;const now=Date.now(),mt=marsTime(now),s=condSite(),lt=ltst(mt,s.lon),el=sunElev(s.lat,mt.dec,lt),dl=dayLen(s.lat,mt.dec),z=elev(s.lat,s.lon),pr=636*Math.exp(-z/11000);
 $("k-where").textContent=`At ${s.name} · ${fmtPt(s.lat,s.lon)}`;
 const r=REMS[0],dust=mt.Ls>=180;
 const tmin=REMS.map(x=>+x.min_temp).filter(isFinite),tmax=REMS.map(x=>+x.max_temp).filter(isFinite);
 $("k-body").innerHTML=`<div class="kbig"><b>${hm(lt)}</b><span>local solar time here · Sun ${el>0?`${el.toFixed(0)}° up`:"below the horizon"}</span></div>
 <dl class="kgrid"><div><dt>Sunrise</dt><dd>${dl<=0?"—":dl>=24?"Sun up all sol":hm(12-dl/2)}</dd></div><div><dt>Sunset</dt><dd>${dl<=0?"Polar night":dl>=24?"—":hm(12+dl/2)}</dd></div><div><dt>Daylight</dt><dd>${fmtH(dl*SOL_H/24)}</dd></div><div><dt>Air pressure here</dt><dd>~${n0(pr)} Pa</dd></div></dl>
 <div class="sec"><h3>Mars calendar now</h3><dl class="kgrid"><div><dt>Mars year</dt><dd>${mt.my}</dd></div><div><dt>Season (Ls)</dt><dd>${mt.Ls.toFixed(1)}°</dd></div><div><dt>Season</dt><dd style="font-family:var(--body)">${season(mt.Ls)}</dd></div><div><dt>Dust storms</dt><dd><span class="tag ${dust?"hot":"ok"}">${dust?"Storm season":"Quieter season"}</span></dd></div></dl>
 <p class="note">${dust?"Most big dust storms happen between Ls 180° and 360°, during southern spring and summer.":`Dust storm season starts around Ls 180°, about ${n0((180-mt.Ls)/360*687)} Earth days from now.`}</p></div>
 <div class="sec"><h3>Newest public weather report from Curiosity</h3><p class="srcmini">REMS station, Gale crater · sol ${r.sol} · ${new Date(r.terrestrial_date+"T00:00:00Z").toLocaleDateString("en-GB",{day:"numeric",month:"short",year:"numeric",timeZone:"UTC"})}${(()=>{const d=Math.floor((Date.now()-Date.parse(r.terrestrial_date+"T00:00:00Z"))/864e5);return d>1?` · ${d} days old. Copy stored in the app; NASA's feed still showed this as its newest report when checked on 16 Nov 2026`:""})()}</p>
 <dl class="kgrid"><div><dt>Air temp</dt><dd>${r.min_temp}° to ${r.max_temp}°C</dd></div><div><dt>Pressure</dt><dd>${r.pressure} Pa</dd></div><div><dt>Sky</dt><dd style="font-family:var(--body)">${r.atmo_opacity}</dd></div><div><dt>UV</dt><dd style="font-family:var(--body)">${r.local_uv_irradiance_index}</dd></div></dl>
 <svg id="k-spark" viewBox="0 0 320 92" role="img" aria-label="Daily low and high air temperature at Gale for the ${REMS.length} reports before ${r.terrestrial_date}">${spark()}</svg>
 <p class="note">Why not live? Weather from Mars has to be downlinked through orbiters, processed and published, and NASA's public REMS feed is updated irregularly. This is its newest report when the page was built (checked 14 Nov 2026). A real crew would read their own weather station. Curiosity's landing site sits about ${(Math.abs(elev(-4.59,137.44))/1000).toFixed(1)} km below the datum, so Gale's air is thicker than most places.</p></div>
 <div class="sec"><h3>Radiation</h3><p class="note">Curiosity's RAD measured an average of <b style="color:var(--sand)">0.67 mSv per day</b> from cosmic rays on the surface (2012–13). An 8 hour EVA adds about ${(8*.67/24).toFixed(2)} mSv before suit shielding. Solar storms can spike this, so EVAs need a shelter plan.</p></div>
 <p class="srcmini">Mars time: Allison & McEwen (2000) algorithm used by NASA's Mars24. Pressure: 6.36 mb at mean radius and 11 km scale height, scaled by this spot's height; it varies with season.</p>
 <div class="sec"><h3>Sources</h3><ul class="src"><li><a href="https://mars.nasa.gov/msl/mission/weather/" target="_blank" rel="noopener">NASA Curiosity REMS weather</a></li><li><a href="https://www.swri.org/press-release/swri-scientists-publish-first-radiation-measurements-surface-mars" target="_blank" rel="noopener">Hassler et al. 2014 radiation results</a></li><li><a href="https://nssdc.gsfc.nasa.gov/planetary/factsheet/marsfact.html?embed=true" target="_blank" rel="noopener">NASA Mars fact sheet</a></li><li><a href="https://trek.nasa.gov/mars/" target="_blank" rel="noopener">NASA Mars Trek</a> (THEMIS, TES and MOLA layers)</li></ul></div>`}
function spark(){const D=[...REMS].reverse(),n=D.length,Wd=320,H=92,l=30,r=6,t=8,b=16,pw=Wd-l-r,ph=H-t-b,lo=Math.min(...D.map(x=>+x.min_temp)),hi=Math.max(...D.map(x=>+x.max_temp)),y0=Math.floor(lo/20)*20,y1=Math.ceil(hi/20)*20,xs=i=>l+i/(n-1)*pw,ys=v=>t+(y1-v)/(y1-y0)*ph;
 let o="";for(let v=y0;v<=y1;v+=20)o+=`<line class="grid" x1="${l}" x2="${Wd-r}" y1="${ys(v).toFixed(1)}" y2="${ys(v).toFixed(1)}"/><text x="${l-5}" y="${(ys(v)+3.5).toFixed(1)}" text-anchor="end">${v}°</text>`;
 const line=(k,c)=>`<polyline fill="none" stroke="${c}" stroke-width="1.8" points="${D.map((x,i)=>xs(i).toFixed(1)+","+ys(+x[k]).toFixed(1)).join(" ")}"/>`;
 o+=line("max_temp","#F2B544")+line("min_temp","#69C3EC");o+=`<text x="${l}" y="${H-3}">sol ${D[0].sol}</text><text x="${Wd-r}" y="${H-3}" text-anchor="end">sol ${D[n-1].sol} · daily high and low</text>`;return o}
$("btn-cond").onclick=()=>{const on=$("cond").hidden;openPanel("cond",on);renderCond()};$("k-close").onclick=()=>openPanel("cond",false);
setInterval(renderCond,30000);

// ---------- panels: include the new ones, and keep walk mode in step with its panel
const PANELS=["surv","layers","places","cmp","walk","cond"],LEFT=new Set(["walk"]);
openPanel=function(id,on){for(const p of PANELS)if(p!==id&&on&&LEFT.has(p)===LEFT.has(id)){$(p).hidden=true;$("btn-"+p).setAttribute("aria-expanded","false")}$(id).hidden=!on;$("btn-"+id).setAttribute("aria-expanded",on);
 if(id==="walk"){setWalk(on);if(on){$("info").hidden=true}}if(on&&id!=="walk"&&LEFT.has(id)===false&&!$("walk").hidden&&innerWidth<=760){$("walk").hidden=true;$("btn-walk").setAttribute("aria-expanded","false");setWalk(false)}};
const baseSetMeasure=setMeasure;setMeasure=function(on){if(on&&!$("walk").hidden)openPanel("walk",false);baseSetMeasure(on)};
const baseShowInfo2=showInfo;showInfo=function(lat,lon,ft,site){if(window.walkOn&&!$("walk").hidden&&tourI<0)return;baseShowInfo2(lat,lon,ft,site);if(!$("cond").hidden)renderCond()};
closeAll=function(){for(const p of PANELS)openPanel(p,false);if(measuring)setMeasure(false)};

// ---------- guided tour: Marswalk chapter
const iDecide=TOUR.findIndex(s=>s.k==="Decide");
TOUR.splice(iDecide+1,0,
{k:"Marswalk · Plan",t:"A walk to Belva crater",run(){closeAll();setOverlay("none");loadPreset("jezero");openPanel("walk",true);$("w-assume").open=false},
 p:()=>`Martian Guide turns a route into an EVA plan. From Perseverance's landing site to the rim of Belva crater and back is <b>${fmtKm(R.km)}</b> on foot: about <b>${fmtH(R.need)}</b> of suit time with a 45 minute science stop, back by <b>${hm(R.endH)}</b> Mars time. The line is coloured by slope from 200 m terrain.`},
{k:"Marswalk · Layers",t:"Stack the data under the route",run(){setOverlay("ti");const v=routeView();flyTo(v.lat-.01,v.lon,v.range*2.2,45,250)},
 p:()=>`Each science stop gets objectives from the data under it. This overlay is <b>thermal inertia</b> from Mars Global Surveyor: soft dust shows dark purple, firm rock bright. Ice from the SWIM survey, dust cover from TES, terrain from MOLA and HRSC, and imagery from MRO CTX and Mars Odyssey THEMIS all feed the same plan.`},
{k:"Marswalk · Safety",t:"Know when to turn back",run(){setOverlay("none");loadPreset("gale");this._r={km:R.km,need:R.need};W.mode="foot";markMode();renderWalk()},
 p(){const pk=R.pnr!=null?R.S[R.pnr]:null,r=this._r||{km:R.km,need:R.need};return`From Curiosity's landing site to Gediz Vallis, where it found pure sulfur in 2024, is <b>${fmtKm(r.km)}</b> there and back. With a rover that takes about <b>${fmtH(r.need)}</b>. On foot it would take <b>${fmtH(R.need)}</b>, far beyond an ${W.suit} hour suit${pk?`, so the planner marks a <b>turn-back point at ${fmtKm(pk.km)}</b> on the globe`:""}. Switch between <b>On foot</b> and <b>With a rover</b> to compare.`}},
{k:"Marswalk · Conditions",t:"Check the sky before you step out",run(){openPanel("cond",true);renderCond()},
 p:()=>{const mt=marsTime(Date.now());return`It's <b>Mars Year ${mt.my}, Ls ${mt.Ls.toFixed(0)}°</b> (${season(mt.Ls).toLowerCase()}). The conditions panel shows local solar time, sunrise and sunset for the route, Curiosity's latest REMS weather report and the radiation dose for the EVA. Pick a walk date in the planner to see a different season.`}});
// tour steps that move the camera should not leave the walk pins floating
// ===== Jezero detail: CTX 20 m terrain, HiRISE imagery, Perseverance's real drives, water-formed minerals =====
window.CTX20={id:"ctx20",dem:[77.16046545922367,18.211027390963398,77.69897516629472,18.721194481872804],W:1596,H:1512,D:null};
const baseElevJ=elev;
elev=function(lat,lon){let e=baseElevJ(lat,lon);const c=CTX20;if(c.D&&inBox(c.dem,lat,lon)){const[w,s,ee,n]=c.dem,fw=.12*Math.min(ee-w,n-s);let t=Math.min(1,Math.min(lon-w,ee-lon,lat-s,n-lat)/fw);if(t>0){t=t*t*(3-2*t);const v=sampleHot(c,lat,lon);if(v!=null)e+=(v-e)*t}}return e};
// HiRISE patch: its own mesh drawn over the CTX close-up
const HIR={box:[77.2229331,18.3067994,77.583964,18.669315],mesh:null,tex:null};
const hirMat=new THREE.ShaderMaterial({uniforms:{map:{value:blank},rect:{value:new THREE.Vector4((HIR.box[0]+180)/360,(HIR.box[1]+90)/180,(HIR.box[2]-HIR.box[0])/360,(HIR.box[3]-HIR.box[1])/180)},ov:SH.ov,ovOn:SH.ovOn,haze:SH.haze},vertexShader:VS,
 fragmentShader:FS.replace("vec3 c=texture2D(map,l).rgb;","vec3 c=texture2D(map,l).rgb;if(c.r<.035)discard;c*=vec3(1.02,.9,.8);"),polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-16});
function hirGeo(){const[w,s,e,n]=HIR.box;return buildGeo(w,e,s,n,220,220,.002,false)}
HIR.mesh=new THREE.Mesh(hirGeo(),hirMat);HIR.mesh.renderOrder=2;HIR.mesh.visible=false;scene.add(HIR.mesh);
const baseRebuild=rebuildTerrain;rebuildTerrain=function(){baseRebuild();HIR.mesh.geometry.dispose();HIR.mesh.geometry=hirGeo();if(tracks)drawTracks()};
const baseLOD=updateLOD;updateLOD=function(){baseLOD();const alt=altCam(),vis=layer==="viking"&&alt<.06&&frustum.intersectsSphere(HIR.mesh.geometry.boundingSphere);
 if(vis){if(!HIR.tex)HIR.tex=getTex("tiles/hot/jezero_hirise.jpg",true);if(HIR.tex.ready)hirMat.uniforms.map.value=HIR.tex.tex}HIR.mesh.visible=vis&&!!(HIR.tex&&HIR.tex.ready)};
loadDem("tiles/hot/jezero_ctx20_dem.png",CTX20.W,CTX20.H).then(d=>{CTX20.D=d;pathCache.clear();rebuildTerrain();if(W.pts.length)renderWalk()}).catch(()=>{dataWarn("Jezero 20 m terrain didn't load, so Jezero routes use 200 m terrain.")});
// Perseverance's actual drives (NASA Mars Trek traverse, sols 14–1176)
let tracks=null,trackLine=null,showTracks=true;
function drawTracks(){if(trackLine){scene.remove(trackLine);trackLine.geometry.dispose()}const pos=[];tracks.forEach(p=>{const v=posOf(p[1],p[0],.000015);pos.push(v.x,v.y,v.z)});
 const g=new THREE.BufferGeometry();g.setAttribute("position",new THREE.Float32BufferAttribute(pos,3));trackLine=new THREE.Line(g,new THREE.LineDashedMaterial({color:0xfff1dc,dashSize:.00003,gapSize:.00002,depthTest:false,transparent:true,opacity:.9}));trackLine.computeLineDistances();trackLine.renderOrder=3;scene.add(trackLine)}
fetch("tiles/hot/perseverance_path.json").then(r=>r.json()).then(a=>{tracks=a;window._persTracks=a;drawTracks()}).catch(()=>{dataWarn("Perseverance's drive path didn't load.")});
// water-formed minerals (Ehlmann & Edwards 2014 compilation: CRISM, OMEGA, THEMIS)
const MINCOL={phyllosilicate:"#5aa9ff",sulfate:"#ff9a3c",silica:"#c77dff",chloride:"#ffe066",carbonate:"#5ee08a"},MINNAME={phyllosilicate:"Clays",sulfate:"Sulfates",silica:"Silica",chloride:"Chlorides",carbonate:"Carbonates"};
let MIN=[],minPts=null,showMin=false;
function drawMin(){if(minPts){scene.remove(minPts);minPts.geometry.dispose()}const pos=[],col=[],c=new THREE.Color();MIN.forEach(m=>{const v=posOf(m[1],m[2],.0006);pos.push(v.x,v.y,v.z);c.set(MINCOL[m[0]]||"#fff");col.push(c.r,c.g,c.b)});
 const g=new THREE.BufferGeometry();g.setAttribute("position",new THREE.Float32BufferAttribute(pos,3));g.setAttribute("color",new THREE.Float32BufferAttribute(col,3));
 minPts=new THREE.Points(g,new THREE.PointsMaterial({size:7,sizeAttenuation:false,vertexColors:true,depthTest:true,transparent:true,opacity:.95}));minPts.renderOrder=3;minPts.visible=showMin;scene.add(minPts)}
fetch("tiles/layers/aqueous.json").then(r=>r.json()).then(a=>{MIN=a;drawMin();if(W.pts.length)renderWalk()}).catch(()=>{dataWarn("The water-formed mineral map didn't load.")});
const baseLabels2=updateLabels;updateLabels=function(){baseLabels2();const alt=altCam();if(trackLine)trackLine.visible=showTracks&&alt<.12;if(minPts){minPts.visible=showMin;}};
function nearMinerals(lat,lon,km){const o={};for(const m of MIN){const d=dist(lat,lon,m[1],m[2]);if(d<=km&&(o[m[0]]==null||d<o[m[0]]))o[m[0]]=d}return Object.entries(o).sort((a,b)=>a[1]-b[1])}
const baseBrief=brief;brief=function(p){const o=baseBrief(p),nm=nearMinerals(p.lat,p.lon,15);if(nm.length){const[k,d]=nm[0];o.unshift(["Water-formed minerals",`${MINNAME[k]} detected from orbit ${d<1?"right here":fmtKm(d)+" away"} (CRISM, OMEGA or THEMIS${nm.length>1?"; also "+nm.slice(1).map(x=>MINNAME[x[0]].toLowerCase()).join(", "):""}). Rocks that formed in water are the best place to look for signs of past life, so sample them.`])}
 if(tracks&&tracks.length){let best=1e9,sol=null;for(const t of tracks){const d=dist(p.lat,p.lon,t[1],t[0]);if(d<best){best=d;sol=t[2]}}if(best<.3)o.push(["Rover ground truth",`Perseverance drove within ${n0(best*1000)} m of here around sol ${sol}, so this ground is proven passable.`])}return o};
// layer toggles
(function(){const box=document.querySelector('#layers label[for="t-sites"]');box.insertAdjacentHTML("afterend",`<label class="check" for="t-tracks"><input id="t-tracks" type="checkbox" checked> Perseverance's drives</label><label class="check" for="t-min"><input id="t-min" type="checkbox"> Water-formed minerals</label><div id="min-leg" class="wlegend" hidden>${Object.keys(MINCOL).map(k=>`<span><i style="background:${MINCOL[k]};border-radius:50%"></i>${MINNAME[k]}</span>`).join("")}</div>`);
 $("t-tracks").onchange=e=>showTracks=e.target.checked;$("t-min").onchange=e=>{showMin=e.target.checked;$("min-leg").hidden=!showMin}})();
document.querySelector("#about-src .src").insertAdjacentHTML("beforeend",`<li><a href="https://astrogeology.usgs.gov/search/map/mars_2020_terrain_relative_navigation_hirise_orthorectified_image_mosaic" target="_blank" rel="noopener">MRO HiRISE Jezero mosaic</a> and <a href="https://astrogeology.usgs.gov/search/map/mars_2020_terrain_relative_navigation_context_camera_dtm_mosaic" target="_blank" rel="noopener">CTX 20 m terrain</a> (Mars 2020 landing maps, via NASA Mars Trek and USGS)</li><li><a href="https://trek.nasa.gov/mars/" target="_blank" rel="noopener">NASA Mars Trek</a>: Perseverance traverse path, sols 14–1176</li><li><a href="https://trek.nasa.gov/mars/" target="_blank" rel="noopener">NASA Mars Trek</a>: aqueous mineral distribution, Ehlmann &amp; Edwards 2014 (CRISM, OMEGA, THEMIS)</li>`);

// ---------- toolbar: tuck the analysis tools into one menu
(function(){const tools=document.querySelector(".tools"),ids=["btn-surv","btn-cmp","btn-measure","btn-places"];
 tools.insertAdjacentHTML("beforeend",`<div class="more"><button id="btn-more" aria-expanded="false" aria-haspopup="true">Analyze ▾</button><div class="menu" id="more-menu" hidden role="menu"></div></div>`);
 const menu=$("more-menu");ids.forEach(i=>{const b=$(i);b.setAttribute("role","menuitem");menu.appendChild(b);b.addEventListener("click",()=>{menu.hidden=true;$("btn-more").setAttribute("aria-expanded","false")})});
 tools.appendChild($("btn-layers"));tools.appendChild(document.querySelector(".more"));
 $("btn-more").onclick=e=>{e.stopPropagation();menu.hidden=!menu.hidden;$("btn-more").setAttribute("aria-expanded",!menu.hidden)};
 addEventListener("click",e=>{if(!e.target.closest(".more")){menu.hidden=true;$("btn-more").setAttribute("aria-expanded","false")}})})();

// ---------- tours: a 1-minute demo (5 steps, 10 s each) and the full story
const FULL=[...TOUR];
const QUICK=[
 {k:"Demo · 1 of 5",t:"Plan the first walk on Mars",run(){closeAll();$("info").hidden=true;ring.visible=false;picked=null;drawIce();setLayer("viking");setOverlay("water");setMission("base");flyTo(25,40,2.0,0,0)},
  p:()=>`Martian Guide stacks data from <b>six NASA missions and ESA's Mars Express</b> on one globe. This layer is buried ice: astronauts' water, oxygen and fuel. It sits far from the equator's sunlight, and that tradeoff decides where we land.`},
 {k:"Demo · 2 of 5",t:"Zoom to where we'd walk",run(){setOverlay("none");loadPreset("jezero",false);openPanel("walk",true);$("w-assume").open=false;flyTo(18.462,77.415,.0042,60,255)},
  p:()=>`Jezero crater in <b>5 m HiRISE imagery</b> on ${window.CTX20&&CTX20.D?"<b>20 m CTX terrain</b>":"coarser terrain (the 20 m terrain is still loading, so these numbers will update)"}. The dashed line is Perseverance's real path. Our walk to Belva crater is <b>${fmtKm(R.km)}</b>, about <b>${fmtH(R.need)}</b> of suit time, on a safer route that keeps under a ${W.slope}° slope.`},
 {k:"Demo · 3 of 5",t:"Science stops pick their own goals",run(){setOverlay("ti");const s=W.pts[1];flyTo(s.lat,s.lon,.0035,62,250)},
  p:()=>{const b=brief(W.pts[1]).map(x=>x[0].toLowerCase());return`Each stop reads the data under it: here that's <b>${b.slice(0,3).join(", ")}</b>. The overlay shows ground firmness from Mars Global Surveyor, so the crew knows where footing turns soft.`}},
 {k:"Demo · 4 of 5",t:"Know when to turn back",run(){setOverlay("none");loadPreset("gale");this._r={km:R.km,need:R.need};W.mode="foot";markMode();renderWalk()},
  p(){const pk=R.pnr!=null?R.S[R.pnr]:null,r=this._r||R;return`Gale crater to Gediz Vallis: <b>${fmtKm(r.km)}</b> round trip. A rover makes it in <b>${fmtH(r.need)}</b>. On foot it needs ${fmtH(R.need)}, so the planner flags a <b>turn-back point at ${pk?fmtKm(pk.km):"—"}</b> before the suit runs low.`}},
 {k:"Demo · 5 of 5",t:"Check conditions, then go",run(){openPanel("cond",true);renderCond()},
  p:()=>{const mt=marsTime(Date.now());return`Live Mars clock: <b>Mars Year ${mt.my}, Ls ${mt.Ls.toFixed(0)}°</b>. Sunrise and sunset at the route, Curiosity's latest weather and the EVA radiation dose. Everything is sourced, and every guess is labelled. Try it yourself.`}}];
window._QUICK=QUICK;function useTour(list){TOUR.splice(0,TOUR.length,...list)}
const startQuick=()=>{useTour(QUICK);leaveIntro(false);startTour()},startFull=()=>{useTour(FULL);leaveIntro(false);startTour()};
$("go-tour").onclick=startQuick;$("go-tour").textContent="Watch the 1-minute demo";
$("go-explore").insertAdjacentHTML("afterend",`<button id="go-full" class="btn-ghost">Full tour (${FULL.length} steps)</button>`);$("go-full").onclick=startFull;
$("btn-tour").onclick=startQuick;$("btn-tour").querySelector("span").textContent="Demo";
// demo step 3 needs the Jezero walk even if started from elsewhere

// ===== USGS global geologic map (Tanaka et al. 2014, SIM 3292), Perseverance raw images, Curiosity's route =====
let GEO=null,GEOI=null;const GW=2880,GH=1440;
const geoTex=new THREE.TextureLoader().load("tiles/layers/geology.png",()=>{needLOD=true});geoTex.wrapS=THREE.RepeatWrapping;
fetch("tiles/layers/geology.json").then(r=>r.json()).then(d=>{GEO=d;return fetch("tiles/layers/geology_idx.png")}).then(r=>r.blob()).then(b=>createImageBitmap(b,{colorSpaceConversion:"none",premultiplyAlpha:"none"})).then(bm=>{const c=document.createElement("canvas");c.width=GW;c.height=GH;const x=c.getContext("2d",{willReadFrequently:true});x.drawImage(bm,0,0);const p=x.getImageData(0,0,GW,GH).data;GEOI=new Uint8Array(GW*GH);for(let i=0;i<GW*GH;i++)GEOI[i]=p[i*4];if(W.pts.length)renderWalk()}).catch(()=>{dataWarn("The geology map didn't load.")});
window.geoRef=()=>({GEO,GEOI});window.geoAt=(...a)=>geoAt(...a);
function geoAt(lat,lon){if(!GEO||!GEOI)return null;{const ex=window.geoExactCache&&geoExactCache.get(lat.toFixed(4)+","+lon.toFixed(4)),j=ex?GEO.codes.indexOf(ex):-1;if(j>=0)return{code:ex,desc:GEO.desc[j],color:GEO.color[j],exact:true}}const r=Math.min(GH-1,Math.max(0,Math.floor((90-lat)*GH/180))),c=Math.min(GW-1,Math.floor((((lon+180)%360+360)%360)*GW/360)),k=GEOI[r*GW+c];return k?{code:GEO.codes[k-1],desc:GEO.desc[k-1],color:GEO.color[k-1]}:null}
const ERA=d=>{const N=/Noachian/.test(d),Hs=/Hesperian/.test(d),Am=/Amazonian/.test(d);return N&&Hs?"It spans the Noachian–Hesperian transition, around 3.7 billion years ago, when Mars was losing its surface water":Am&&Hs?"It spans the Hesperian and Amazonian periods (roughly the last 3.7 billion years)":N?"Noachian rocks are the oldest on Mars (roughly 4.1 to 3.7 billion years old), from when water was most active":Hs?"Hesperian units date from roughly 3.7 to 3 billion years ago, when Mars was drying out":Am?"Amazonian units are the youngest (roughly the last 3 billion years)":""};
const prevSetOverlay=setOverlay;
setOverlay=function(o){prevSetOverlay(o);SH.ov.value=o==="geo"?geoTex:ovTex;const heat=$("legend").querySelector(".heat"),sc=$("legend").querySelector(".scale-w");
 if(o==="geo"){$("legend").hidden=false;heat.style.display="none";sc.style.display="none";$("leg-note").textContent="44 rock units, mapped by age and origin. Click any place, or add a science stop, to see its unit.";$("leg-src").textContent="Data: USGS–NASA Planetary Geologic Mapping Program · Tanaka et al. 2014, SIM 3292"}
 else{heat.style.display="";sc.style.display=""}};
document.querySelector('.ovgrid').insertAdjacentHTML("beforeend",`<button data-ov="geo" aria-pressed="false">Geology<small>USGS</small></button>`);
document.querySelectorAll("[data-ov]").forEach(b=>b.onclick=()=>setOverlay(b.dataset.ov));
// science stops and place cards name the rock unit
const prevBrief=brief;brief=function(p){const o=prevBrief(p),g=geoAt(p.lat,p.lon);
 if(g)o.splice(Math.min(1,o.length),0,["Geology",`${g.desc} (${g.code}) on the USGS geologic map. ${ERA(g.desc)}${ERA(g.desc)?".":""}`]);
 const rt=o.find(x=>x[0]==="Rover ground truth");if(rt){const sol=(rt[1].match(/sol (\d+)/)||[])[1];rt[1]+=` See what it saw: ${sol?`<a href="#" data-gsol="${sol}">its photos from sol ${sol}</a> (in Rover images), or the <a href="https://mars.nasa.gov/mars2020/multimedia/raw-images/" target="_blank" rel="noopener">official gallery</a>`:`the <a href="https://mars.nasa.gov/mars2020/multimedia/raw-images/" target="_blank" rel="noopener">official gallery</a>`}.`}
 return o};
$("i-origin").insertAdjacentHTML("afterend",`<p class="note" id="i-geo" hidden></p>`);
const prevShowInfo=showInfo;showInfo=function(lat,lon,ft,site){prevShowInfo(lat,lon,ft,site);const g=geoAt(lat,lon),e=$("i-geo");if(!e)return;if(g){e.hidden=false;e.innerHTML=`<span style="display:inline-block;width:10px;height:10px;border-radius:2px;background:${g.color};margin-right:6px;vertical-align:-1px"></span>Geology: ${g.desc} (${g.code})`}else e.hidden=true};
// Curiosity's real planned route for comparison
PRESETS.gale.pts[1].note+=` NASA has published Curiosity's <a href="https://science.nasa.gov/resource/curiositys-proposed-path-up-mount-sharp/" target="_blank" rel="noopener">proposed path up Mount Sharp</a>: compare it with this plan.`;
document.querySelector("#about-src .src").insertAdjacentHTML("beforeend",`<li><a href="https://astrogeology-usgs.hub.arcgis.com/pages/interactive-maps-mars" target="_blank" rel="noopener">USGS–NASA Planetary Geologic Mapping Program</a>: global geologic map of Mars (Tanaka et al. 2014, SIM 3292, via NASA Mars Trek)</li><li><a href="https://mars.nasa.gov/mars2020/multimedia/raw-images/" target="_blank" rel="noopener">Mars Perseverance raw images gallery</a>: linked from science stops along Perseverance's path</li><li><a href="https://science.nasa.gov/resource/curiositys-proposed-path-up-mount-sharp/" target="_blank" rel="noopener">Curiosity's proposed path up Mount Sharp</a>: NASA route map, compared with the Gale crater plan</li><li><a href="https://worldview.earthdata.nasa.gov/" target="_blank" rel="noopener">NASA Worldview</a>: Earth imagery explorer that inspired the layer-switching design (no Worldview data is used, since it covers Earth)</li>`);


// read-only hooks for the Mission Assistant (it only reads these; nothing here changes the app)
// ---------- safety bubble (Phase 1a): everywhere the astronaut can still reach AND get back to base from,
// with what is left in the suit (keeping the reserve). Same effort / oxygen / water / battery model as the planner
// (Pandolf 1977 etc., labelled SIMULATED). Two Dijkstra searches on a local grid around base camp:
//   "home": cost from every cell back to base (walking direction reversed, so uphill-home costs more)
//   "out" : cost from the astronaut's current position to every cell
// A cell is inside if out + home <= what is left, for every supply and for suit time.
// (Suit battery drains at a fixed rate per hour, so its limit is the same as suit time and is reported with it.)
const BUB={on:true,tMin:0,grid:null,home:null,key:"",res:null,mesh:null,edge:null,pin:null,ms:0};
const bubU={wid:{value:.0001}};
const bubEdgeMat=new THREE.ShaderMaterial({uniforms:bubU,transparent:true,depthTest:false,
 vertexShader:`attribute vec3 sdir;attribute float side;varying float vS;uniform float wid;void main(){vS=side;gl_Position=projectionMatrix*modelViewMatrix*vec4(position+sdir*side*wid,1.);}`,
 fragmentShader:`varying float vS;void main(){float e=1.-smoothstep(.45,1.,abs(vS));gl_FragColor=vec4(vec3(.22,.74,.97)*(.55+.45*e)+vec3(.35)*e*e,.95*e+.15);}`});
const bubFillMat=new THREE.MeshBasicMaterial({color:0x38BDF8,transparent:true,opacity:.2,depthTest:false,depthWrite:false,side:THREE.DoubleSide});
const BK=["o2","h2o","bat","rov","t"],BLAB={o2:"oxygen",h2o:"cooling water",bat:"suit battery",rov:"rover battery",t:"suit time (and battery)"};
function bubGrid(base){const rover=W.mode==="rover",vmax=Math.max(rover?W.rover:0,6*W.pace),lim=W.suit-W.res;
 const Rk=Math.min(rover?60:25,Math.max(.5,vmax*lim/2*1.02)),n=161,cell=2*Rk/(n-1),cs=Math.cos(base.lat*D2R);
 const toLL=(i,j)=>({lat:base.lat+(-Rk+j*cell)/KMD,lon:wrapLon(base.lon+(-Rk+i*cell)/(cs*KMD))});
 const N=n*n,Z=new Float32Array(N),TIc=new Float32Array(N),LA=new Float32Array(N),LO=new Float32Array(N);
 for(let j=0;j<n;j++)for(let i=0;i<n;i++){const k=j*n+i,ll=toLL(i,j);LA[k]=ll.lat;LO[k]=ll.lon;Z[k]=elev(ll.lat,ll.lon);const t=gridAt(TI,ll.lat,ll.lon);TIc[k]=t==null?-1:t}
 const id=(lat,lon)=>{const i=Math.round((wrapLon(lon-base.lon)*cs*KMD+Rk)/cell),j=Math.round(((lat-base.lat)*KMD+Rk)/cell);return i<0||j<0||i>=n||j>=n?-1:j*n+i};
 return{n,N,cell,Rk,Z,TIc,LA,LO,id,lim,base}}
const NB=[[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1],[2,1],[2,-1],[-2,1],[-2,-1],[1,2],[1,-2],[-1,2],[-1,-2]];
// Dijkstra on a unit-free score (share of each budget used, like the planner's resource-saving mode), carrying every supply along the chosen path
function bubSearch(G,src,reverse,left){const{n,N,cell,Z,TIc}=G,C=caps(),rover=W.mode==="rover";
 const sc=r=>r.o2/C.o2+r.h2o/C.h2o+r.bat/C.bat+(rover?r.rov/C.rov:0)+r.t/G.lim;
 const A={o2:new Float32Array(N).fill(Infinity),h2o:new Float32Array(N),bat:new Float32Array(N),rov:new Float32Array(N),t:new Float32Array(N)};
 const f=new Float64Array(N).fill(Infinity),done=new Uint8Array(N);if(src<0)return A;
 const hp=[],hf=[];const push=(k,v)=>{hp.push(k);hf.push(v);let i=hp.length-1;while(i>0){const p=(i-1)>>1;if(hf[p]<=hf[i])break;[hp[p],hp[i]]=[hp[i],hp[p]];[hf[p],hf[i]]=[hf[i],hf[p]];i=p}};
 const pop=()=>{const k=hp[0],lk=hp.pop(),lf=hf.pop();if(hp.length){hp[0]=lk;hf[0]=lf;let i=0;for(;;){const l=2*i+1,r=l+1;let m=i;if(l<hp.length&&hf[l]<hf[m])m=l;if(r<hp.length&&hf[r]<hf[m])m=r;if(m===i)break;[hp[m],hp[i]]=[hp[i],hp[m]];[hf[m],hf[i]]=[hf[i],hf[m]];i=m}}return k};
 f[src]=0;for(const q of BK)A[q][src]=0;push(src,0);
 while(hp.length){const k=pop();if(done[k])continue;done[k]=1;
  if(left&&(A.o2[k]>left.o2||A.h2o[k]>left.h2o||A.bat[k]>left.bat||A.t[k]>left.t||(rover&&A.rov[k]>left.rov)))continue; // already over budget one way: no need to go further
  const x=k%n,y=(k/n)|0;
  for(const[dx,dy]of NB){const xx=x+dx,yy=y+dy;if(xx<0||yy<0||xx>=n||yy>=n)continue;const q=yy*n+xx;if(done[q])continue;
   const dk=Math.hypot(dx,dy)*cell,s=(reverse?Z[k]-Z[q]:Z[q]-Z[k])/(dk*1000),dt=dk/speedOf(s,W.mode),ti=TIc[reverse?k:q];
   const r=stepRes(dk,dt,s,ti<0?null:ti,isRiding(s)),nr={o2:A.o2[k]+r.o2,h2o:A.h2o[k]+r.h2o,bat:A.bat[k]+r.bat,rov:A.rov[k]+r.rov,t:A.t[k]+dt},v=sc(nr);
   if(v<f[q]){f[q]=v;for(const z of BK)A[z][q]=nr[z];push(q,v)}}}
 return A}
// what is left at the chosen moment of the walk (keeping the reserve), from the planner's own numbers
function bubLeft(){const C=caps(),rf=W.res/W.suit,u={o2:0,h2o:0,bat:0,rov:0,t:0};let pos=W.pts[0];
 if(R&&R.S.length>1){const T=Math.min(BUB.tMin/60,R.S[R.S.length-1].t);let k=0;while(k<R.S.length-1&&R.S[k+1].t<=T)k++;const s=R.S[k];pos={lat:s.lat,lon:s.lon};u.o2=s.o2;u.h2o=s.h2o;u.bat=s.bat;u.rov=s.rov;u.t=s.t}
 return{pos,left:{o2:C.o2*(1-rf)-u.o2,h2o:C.h2o*(1-rf)-u.h2o,bat:C.bat*(1-rf)-u.bat,rov:C.rov*(1-rf)-u.rov,t:W.suit-W.res-u.t},used:u}}
function bubCompute(){const t0=performance.now(),base=W.pts[0];if(!base)return null;
 const key=[base.lat,base.lon,W.mode,W.pace,W.rover,W.slope,W.suit,W.res,W.body,W.load,W.suitW,W.rovKWh,UK,window.CTX20&&CTX20.D?1:0,exag].join(",");
 if(BUB.key!==key){BUB.grid=bubGrid(base);BUB.home=bubSearch(BUB.grid,BUB.grid.id(base.lat,base.lon),true,null);BUB.key=key}
 const G=BUB.grid,H=BUB.home,{pos,left,used}=bubLeft(),src=G.id(pos.lat,pos.lon),rover=W.mode==="rover";
 const ks=["o2","h2o","t"].concat(rover?["rov"]:[]),C=caps(),capOf=q=>q==="t"?G.lim:C[q];
 const out=src<0?null:bubSearch(G,src,false,left),M=new Float32Array(G.N).fill(-1),fail={};ks.forEach(q=>fail[q]=0);let inside=0,far=0;
 if(out)for(let k=0;k<G.N;k++){if(!isFinite(out.o2[k])||!isFinite(H.o2[k])){M[k]=-1;continue}let m=Infinity;
  for(const q of ks){const v=(left[q]-(out[q][k]+H[q][k]))/capOf(q);if(v<0)fail[q]++;if(v<m)m=v}M[k]=m;if(m>=0){inside++;far=Math.max(far,dist(G.base.lat,G.base.lon,G.LA[k],G.LO[k]))}}
 const here=src>=0&&out?M[src]:-1,lim=ks.reduce((a,q)=>fail[q]>fail[a]?q:a,ks[0]);
 BUB.ms=performance.now()-t0;return{G,M,pos,left,used,inside,areaKm2:inside*G.cell*G.cell,far,here,limit:lim,homeAt:src>=0?{t:H.t[src],o2:H.o2[src]}:null,outside:src<0}}
function bubDraw(B){for(const o of[BUB.mesh,BUB.edge])if(o){scene.remove(o);o.geometry.dispose()}BUB.mesh=BUB.edge=null;if(!B||!B.inside)return;
 const{G,M}=B,n=G.n,h=.000025,P=k=>posOf(G.LA[k],G.LO[k],h);
 // fill: grid squares whose four corners are all inside
 const pos=[],idx=[],vi=new Int32Array(G.N).fill(-1),V=k=>{if(vi[k]<0){const p=P(k);vi[k]=pos.length/3;pos.push(p.x,p.y,p.z)}return vi[k]};
 for(let j=0;j<n-1;j++)for(let i=0;i<n-1;i++){const a=j*n+i,b=a+1,c=a+n,d=c+1;if(M[a]>=0&&M[b]>=0&&M[c]>=0&&M[d]>=0){const A=V(a),Bb=V(b),Cc=V(c),D=V(d);idx.push(A,Bb,D,A,D,Cc)}}
 if(idx.length){const g=new THREE.BufferGeometry();g.setAttribute("position",new THREE.Float32BufferAttribute(pos,3));g.setIndex(idx);BUB.mesh=new THREE.Mesh(g,bubFillMat);BUB.mesh.renderOrder=3;BUB.mesh.frustumCulled=false;scene.add(BUB.mesh)}
 // edge: marching squares on the margin field, drawn as a thin glowing ribbon
 const segs=[],ll=(k1,k2)=>{const m1=M[k1],m2=M[k2],t=m1===m2?.5:Math.max(0,Math.min(1,m1/(m1-m2)));return slerpLL({lat:G.LA[k1],lon:G.LO[k1]},{lat:G.LA[k2],lon:G.LO[k2]},t)};
 for(let j=0;j<n-1;j++)for(let i=0;i<n-1;i++){const a=j*n+i,b=a+1,c=a+n,d=c+1,ins=[M[a]>=0,M[b]>=0,M[d]>=0,M[c]>=0],cnt=ins.filter(Boolean).length;if(cnt===0||cnt===4)continue;
  const E=[[a,b],[b,d],[d,c],[c,a]],cross=[];for(let e=0;e<4;e++){const[p,q]=E[e];if((M[p]>=0)!==(M[q]>=0))cross.push(ll(p,q))}
  for(let e=0;e+1<cross.length;e+=2)segs.push(cross[e],cross[e+1])}
 if(segs.length){const ps=[],sd=[],sg=[],ix=[],dv=new THREE.Vector3(),sv=new THREE.Vector3();
  for(let s=0;s<segs.length;s+=2){const p1=posOf(segs[s].lat,segs[s].lon,h*1.2),p2=posOf(segs[s+1].lat,segs[s+1].lon,h*1.2);dv.subVectors(p2,p1);sv.crossVectors(dv,p1).normalize();const b0=ps.length/3;
   for(const p of[p1,p2])for(const sgn of[-1,1]){ps.push(p.x,p.y,p.z);sd.push(sv.x,sv.y,sv.z);sg.push(sgn)}ix.push(b0,b0+1,b0+2,b0+1,b0+3,b0+2)}
  const g=new THREE.BufferGeometry();g.setAttribute("position",new THREE.Float32BufferAttribute(ps,3));g.setAttribute("sdir",new THREE.Float32BufferAttribute(sd,3));g.setAttribute("side",new THREE.Float32BufferAttribute(sg,1));g.setIndex(ix);
  BUB.edge=new THREE.Mesh(g,bubEdgeMat);BUB.edge.renderOrder=5;BUB.edge.frustumCulled=false;scene.add(BUB.edge)}}
function bubPanel(B){const box=$("w-bub");if(!box)return;const P=W.pts;
 if(!P.length){box.hidden=true;return}box.hidden=false;
 const tot=R&&R.S.length>1?R.S[R.S.length-1].t:0,sl=$("b-t");sl.max=String(Math.max(0,Math.round(tot*60)));sl.disabled=!tot;if(BUB.tMin>tot*60)BUB.tMin=Math.round(tot*60);sl.value=String(BUB.tMin);
 $("b-t-o").textContent=tot?(BUB.tMin?fmtH(BUB.tMin/60)+" into the walk":"At base camp, before leaving"):"At base camp (plan a route to move along it)";
 $("b-on").checked=BUB.on;
 if(!BUB.on||!B){$("b-out").innerHTML="";return}
 const L=B.left,lim=BLAB[B.limit],safe=B.here>=0;
 $("b-out").innerHTML=B.outside?`<p class="verdict bad nogo"><b>Too far from base for the model's area.</b> Head back now.</p>`:
  `<div class="wsum"><div><b>${B.inside?(B.areaKm2<10?B.areaKm2.toFixed(1):n0(B.areaKm2))+" km²":"0"}</b><span>Area still safe</span></div><div><b>${fmtKm(B.far)}</b><span>Farthest safe point from base</span></div><div><b>${fmtH(Math.max(0,L.t))}</b><span>Suit time left (after reserve)</span></div></div>`+
  (safe?`<p class="verdict go"><b>Inside the bubble.</b> From here the astronaut can still reach anywhere in the blue area and get back to base. The tightest supply is <b>${lim}</b>.</p>`:
   `<p class="verdict bad nogo"><b>Outside the bubble.</b> At this point the way home already needs more ${lim} than the suit has left above the reserve. Turn back earlier.</p>`)+
  `<p class="note"><span class="simtag">Model</span> Uses the planner's effort model (Pandolf et al. 1977, scaled to Mars gravity) on the terrain shown, counting the climb back to base, and keeps your ${fmtH(W.res)} reserve. Real suit consumption varies; this is a planning estimate, not suit data. Computed in ${Math.max(1,Math.round(BUB.ms))} ms.</p>`}
function bubRefresh(){if(!BUB.on||!W.pts.length||$("walk").hidden){bubDraw(null);BUB.res=null;bubPanel(null);return}
 let B=null;try{B=bubCompute()}catch(e){console.warn("safety bubble:",e)}BUB.res=B;bubDraw(B);bubPanel(B)}
let bubTimer=0;const bubSoon=()=>{clearTimeout(bubTimer);bubTimer=setTimeout(bubRefresh,60)};
(function(){const sl=$("b-t"),cb=$("b-on");if(sl)sl.addEventListener("input",()=>{BUB.tMin=+sl.value;bubSoon()});if(cb)cb.addEventListener("change",()=>{BUB.on=cb.checked;bubRefresh()})})();
const _rwBub=renderWalk;renderWalk=function(){_rwBub();bubSoon()};
// astronaut marker + ribbon width follow the camera
const _ulBub=updateLabels;updateLabels=function(){_ulBub();const show=BUB.res&&!$("walk").hidden&&BUB.on;
 for(const o of[BUB.mesh,BUB.edge])if(o)o.visible=!!show;bubU.wid.value=Math.max(2e-6,Math.max(.0004,altCam())*.004);
 if(!BUB.pin){BUB.pin=pinEl();BUB.pin.classList.add("astro");BUB.pin.innerHTML='<span class="pin astro" aria-hidden="true"></span>';BUB.pin.setAttribute("aria-label","Astronaut position for the safety bubble")}
 if(!show||!R){BUB.pin.hidden=true;return}const p=BUB.res.pos,q=posOf(p.lat,p.lon,.00003);if(facing(q)<(CAM.tilt>.3?.02:.08)){BUB.pin.hidden=true;return}
 const sc=screenOf(q,host.clientWidth,host.clientHeight);if(sc.z>1){BUB.pin.hidden=true;return}BUB.pin.hidden=false;BUB.pin.style.transform=`translate(${sc.x}px,${sc.y}px) translate(-50%,-50%)`};
window._bubble={compute:()=>bubCompute(),state:BUB,refresh:()=>bubRefresh()};
// ---------- Phase 2: "Mission Control vs Suit view" split screen. One canvas, two cameras:
// left = the usual mission-control camera, right = a camera at the astronaut's eye on the real terrain,
// with only the critical readouts (from the same simulated planner model as the safety bubble).
// Phones: the suit view fills the screen, with a button to switch back to the map.
const HUD={on:false,map:false,cam:new THREE.PerspectiveCamera(62,1,2e-7,.03),play:false,speed:6,lastT:0,lastBub:0,el:null,hdg:0};
const hudRects=()=>{const w=host.clientWidth,h=host.clientHeight,phone=w<=760;
 if(phone)return HUD.map?{main:[0,0,w,h],hud:null,w,h}:{main:null,hud:[0,0,w,h],w,h};
 const hw=Math.round(w*.46);return{main:[0,0,w-hw,h],hud:[w-hw,0,hw,h],w,h}};
// labels and clicks follow the mission-control half
const _screenOfHud=screenOf;
screenOf=function(p,Wd,Hh){if(!HUD.on)return _screenOfHud(p,Wd,Hh);const R2=hudRects();if(!R2.main)return{x:-999,y:-999,z:2};const[x,y,w,h]=R2.main;tv.copy(p).project(camera);
 return{x:x+(tv.x+1)/2*w,y:y+(1-tv.y)/2*h,z:Math.abs(tv.x)>1.02||Math.abs(tv.y)>1.02?2:tv.z}};
const _pickAtHud=pickAt;
pickAt=function(cx,cy){if(!HUD.on)return _pickAtHud(cx,cy);const R2=hudRects();if(!R2.main)return null;const[x,y,w,h]=R2.main,r=host.getBoundingClientRect(),lx=cx-r.left-x,ly=cy-r.top-y;
 if(lx<0||ly<0||lx>w||ly>h)return null;return _pickAtHud(r.left+lx/w*r.width,r.top+ly/h*r.height)};
// where the astronaut is and which way they face, smoothly along the planned route
function hudPose(){const S=R&&R.S;if(!S||S.length<2){const p=W.pts[0];return p?{lat:p.lat,lon:p.lon,next:null}:null}
 const T=BUB.tMin/60;let k=0;while(k<S.length-2&&S[k+1].t<=T)k++;const a=S[k],b=S[k+1],f=b.t>a.t?Math.min(1,Math.max(0,(T-a.t)/(b.t-a.t))):0;
 const p=slerpLL(a,b,f);let j=k+1;while(j<S.length-1&&dist(p.lat,p.lon,S[j].lat,S[j].lon)<.06)j++;return{lat:p.lat,lon:p.lon,next:S[j]}}
const hv=new THREE.Vector3(),hu=new THREE.Vector3();
function hudCamera(){const P=hudPose();if(!P)return false;const eye=(2.2*exag)/(RM*1000);
 const E=posOf(P.lat,P.lon,eye),up=hu.copy(E).normalize();let T;
 if(P.next){const ahead=posOf(P.next.lat,P.next.lon,eye*.35);T=ahead}else{T=posOf(P.lat+.01,P.lon,0)}
 // look along the route, a little below the horizon
 hv.subVectors(T,E);hv.addScaledVector(up,-hv.dot(up));if(hv.lengthSq()<1e-18)hv.set(0,1,0);hv.normalize();const look=E.clone().add(hv.clone().multiplyScalar(1e-4)).addScaledVector(up,-1e-4*Math.tan(2.5*D2R));
 HUD.cam.position.copy(E);HUD.cam.up.copy(up);HUD.cam.lookAt(look);HUD.cam.updateMatrixWorld();
 // compass heading (degrees from north) for the readout
 const e=posOf(P.lat,P.lon+.01,eye).sub(E),n=posOf(P.lat+.01,P.lon,eye).sub(E);e.addScaledVector(up,-e.dot(up)).normalize();n.addScaledVector(up,-n.dot(up)).normalize();
 HUD.hdg=(Math.atan2(hv.dot(e),hv.dot(n))/D2R+360)%360;HUD.pos=P;return true}
// draw both halves
const _renderHud=renderer.render.bind(renderer),hcc=new THREE.Color();
renderer.render=function(sc,cam){if(!HUD.on||cam!==camera)return _renderHud(sc,cam);const R2=hudRects();
 renderer.setScissorTest(true);
 if(R2.main){const[x,y,w,h]=R2.main;if(Math.abs(camera.aspect-w/h)>1e-3){camera.aspect=w/h;camera.updateProjectionMatrix()}renderer.setViewport(x,R2.h-y-h,w,h);renderer.setScissor(x,R2.h-y-h,w,h);_renderHud(sc,camera)}
 if(R2.hud&&hudCamera()){const[x,y,w,h]=R2.hud;HUD.cam.aspect=w/h;HUD.cam.updateProjectionMatrix();
  const s0=atmU.sky.value,o0=starU.uO.value,hz=SH.haze.value;renderer.getClearColor(hcc);const ca=renderer.getClearAlpha();
  const sun=HUD.pos&&R?sunElev(HUD.pos.lat,marsTime(planMs()).dec,R.sunH(BUB.tMin/60)):20;
  // anything drawn to show through the terrain (route, bubble, rover traverses, markers) is for the map view, not the eye view
  const hide=[];sc.traverse(o=>{const m=o.material;if(o.visible&&m&&!Array.isArray(m)&&m.depthTest===false)hide.push(o)});hide.forEach(o=>o.visible=false);
  atmU.sky.value=1;SH.haze.value=.35;starU.uO.value=sun<0?.6:0;atmU.C.value.set(0,0,0).applyMatrix4(HUD.cam.matrixWorldInverse);
  // daytime Mars sky is butterscotch; it darkens towards dusk (simple visual cue, not a measurement)
  renderer.setClearColor(sun>6?0xb89a7c:sun>0?0x8a7a78:0x1b1820);
  renderer.setViewport(x,R2.h-y-h,w,h);renderer.setScissor(x,R2.h-y-h,w,h);_renderHud(sc,HUD.cam);
  hide.forEach(o=>o.visible=true);atmU.sky.value=s0;starU.uO.value=o0;SH.haze.value=hz;atmU.C.value.set(0,0,0).applyMatrix4(camera.matrixWorldInverse);renderer.setClearColor(hcc,ca)}
 renderer.setScissorTest(false);renderer.setViewport(0,0,R2.w,R2.h);hudOverlay(R2)};
// readouts (simulated): only what an astronaut needs at a glance
function hudOverlay(R2){const el=HUD.el;if(!el)return;if(!R2.hud){el.hidden=true;return}el.hidden=false;const[x,y,w,h]=R2.hud;el.style.left=x+"px";el.style.top=y+"px";el.style.width=w+"px";el.style.height=h+"px";
 const B=BUB.res;if(!B||!HUD.pos)return;const C=caps(),u=B.used,o2=Math.max(0,100*(1-u.o2/C.o2)),tl=Math.max(0,B.left.t),dB=dist(HUD.pos.lat,HUD.pos.lon,W.pts[0].lat,W.pts[0].lon);
 const bb=(()=>{const a=HUD.pos,b=W.pts[0],y1=Math.sin((b.lon-a.lon)*D2R)*Math.cos(b.lat*D2R),x1=Math.cos(a.lat*D2R)*Math.sin(b.lat*D2R)-Math.sin(a.lat*D2R)*Math.cos(b.lat*D2R)*Math.cos((b.lon-a.lon)*D2R);return(Math.atan2(y1,x1)/D2R+360)%360})();
 let rel=((bb-HUD.hdg+540)%360)-180;const safe=B.here>=0;
 const set=(k,v)=>{const n=el.querySelector(`[data-h="${k}"]`);if(n&&n.textContent!==v)n.textContent=v};
 set("o2",n0(o2)+"%");set("time",fmtH(tl));set("base",fmtKm(dB));set("home",B.homeAt?fmtH(B.homeAt.t):"–");set("hdg",String(Math.round(HUD.hdg)).padStart(3,"0")+"°");
 set("dir",Math.abs(rel)<12?"Base ahead":rel>0?`Base ${Math.round(rel)}° right`:`Base ${Math.round(-rel)}° left`);
 set("clock",(BUB.tMin?fmtH(BUB.tMin/60):"0 min")+" into the walk");
 const st=el.querySelector(".hud-state");st.classList.toggle("bad",!safe);set("state",safe?"Inside safety bubble":"Outside safety bubble: turn back");
 el.querySelector(".hud-o2 i").style.width=o2.toFixed(1)+"%";el.querySelector(".hud-play").textContent=HUD.play?"Pause":"Walk ▶"}
function hudBuild(){if(HUD.el)return;const el=document.createElement("div");el.className="hud";el.hidden=true;el.setAttribute("role","region");el.setAttribute("aria-label","Suit view: what the astronaut sees, with simulated suit readouts");
 el.innerHTML=`<div class="hud-top"><span class="hud-tag">Suit view</span><span class="simtag">Simulated</span><span class="hud-hdg"><b data-h="hdg"></b> <span data-h="dir"></span></span><button class="hud-map" type="button">Map</button><button class="hud-x" type="button" aria-label="Close suit view">×</button></div>
 <div class="hud-ret" aria-hidden="true"></div>
 <div class="hud-bottom"><div class="hud-state" role="status"><span data-h="state"></span></div>
  <div class="hud-row"><div class="hud-o2"><span>Oxygen</span><b data-h="o2"></b><em><i></i></em></div><div><span>Suit time left</span><b data-h="time"></b></div><div><span>Base</span><b data-h="base"></b></div><div><span>Way home</span><b data-h="home"></b></div></div>
  <div class="hud-ctl"><button class="hud-play" type="button">Walk ▶</button><span data-h="clock"></span></div></div>`;
 (document.querySelector(".atlas")||document.body).appendChild(el);HUD.el=el;
 el.querySelector(".hud-x").onclick=()=>hudSet(false);el.querySelector(".hud-map").onclick=()=>{HUD.map=true;el.hidden=true;document.querySelector(".atlas")?.classList.add("hud-map");hudMapBtn()};
 el.querySelector(".hud-play").onclick=()=>{const tot=R&&R.S.length>1?R.S[R.S.length-1].t*60:0;if(!tot)return;if(!HUD.play&&BUB.tMin>=tot-.5)BUB.tMin=0;HUD.play=!HUD.play;HUD.lastT=0;if(HUD.play)requestAnimationFrame(hudTick)}}
// phone: a button on the map to go back to the suit view
function hudMapBtn(){let b=$("hud-back");if(!b){b=document.createElement("button");b.id="hud-back";b.type="button";b.className="hud-back";b.textContent="Suit view";b.onclick=()=>{HUD.map=false;b.hidden=true;document.querySelector(".atlas")?.classList.remove("hud-map")};(document.querySelector(".atlas")||document.body).appendChild(b)}b.hidden=!(HUD.on&&HUD.map)}
// "Walk": the astronaut moves along the route (6 route-minutes per second), the bubble follows
function hudTick(now){if(!HUD.play||!HUD.on)return;const tot=R&&R.S.length>1?R.S[R.S.length-1].t*60:0;if(!HUD.lastT)HUD.lastT=now;const dt=(now-HUD.lastT)/1000;HUD.lastT=now;
 BUB.tMin=Math.min(tot,BUB.tMin+dt*HUD.speed);const sl=$("b-t");if(sl){sl.value=String(Math.round(BUB.tMin));$("b-t-o").textContent=fmtH(BUB.tMin/60)+" into the walk"}
 if(now-HUD.lastBub>450){HUD.lastBub=now;bubRefresh()}if(BUB.tMin>=tot){HUD.play=false;bubRefresh();return}requestAnimationFrame(hudTick)}
function hudSet(on){hudBuild();HUD.on=on;HUD.play=false;HUD.map=false;document.querySelector(".atlas")?.classList.remove("hud-map");document.querySelector(".atlas")?.classList.toggle("hud-on",on);hudMapBtn();
 if(!on){HUD.el.hidden=true;resize();const b=$("b-hud");if(b){b.setAttribute("aria-pressed","false");b.textContent="Open suit view"}return}
 if(!BUB.on){BUB.on=true;const cb=$("b-on");if(cb)cb.checked=true}bubRefresh();
 // bring mission control close to the astronaut so the detailed terrain is loaded for both views
 const P=hudPose();if(P)flyTo(P.lat,P.lon,12/RM,50,CAM.heading?CAM.heading/D2R:0);
 const b=$("b-hud");if(b){b.setAttribute("aria-pressed","true");b.textContent="Close suit view"}}
(function(){const b=$("b-hud");if(b)b.addEventListener("click",()=>hudSet(!HUD.on))})();
addEventListener("keydown",e=>{if(e.key==="Escape"&&HUD.on&&!e.defaultPrevented){e.preventDefault();e.stopImmediatePropagation();hudSet(false)}},true); // Esc closes the suit view first, not the planner
// closing the planner closes the suit view
new MutationObserver(()=>{if(HUD.on&&$("walk").hidden)hudSet(false)}).observe($("walk"),{attributes:true,attributeFilter:["hidden"]});
// <radio>
// ---------- Phase 3a: radio dead zones. Straight line of sight between the habitat's antenna and the astronaut's suit
// antenna, over the real elevation data and the curve of Mars (mean radius 3,389.5 km). Where the ground rises above
// that line the signal has to bend over it (diffraction). Loss from the highest obstacle uses the single knife-edge
// approximation of ITU-R P.526: J(v) = 6.9 + 20 log10( sqrt((v-0.1)^2+1) + v - 0.1 ) dB for v > -0.78.
// Radio: UHF near 401 MHz (what Mars rovers use to reach orbiters). A spot is a dead zone when the obstacle costs more than
// RAD.margin dB (assumed spare link margin). Other assumptions: mast height (user choice), suit antenna 2 m, no relay.
const RAD={on:true,mast:10,suit:2,fMHz:401,margin:20,key:"",G:null,blk:null,res:null,mesh:null,line:null};
const RAD_LAMBDA=299792458/(RAD.fMHz*1e6); // wavelength in metres (about 0.75 m)
const radJ=v=>v<=-.78?0:6.9+20*Math.log10(Math.sqrt((v-.1)*(v-.1)+1)+v-.1);
const RAD_R=RM*1000; // Mars mean radius in metres
const radU={wid:{value:.0001}};
const radRibMat=new THREE.ShaderMaterial({uniforms:radU,transparent:true,depthTest:false,
 vertexShader:`attribute vec3 sdir;attribute float side;varying float vS;uniform float wid;void main(){vS=side;gl_Position=projectionMatrix*modelViewMatrix*vec4(position+sdir*side*wid,1.);}`,
 fragmentShader:`varying float vS;void main(){float e=1.-smoothstep(.5,1.,abs(vS));gl_FragColor=vec4(vec3(.98,.45,.36),.95*e+.1);}`});
const radFillMat=new THREE.MeshBasicMaterial({color:0x8B5CF6,transparent:true,opacity:.26,depthTest:false,depthWrite:false,side:THREE.DoubleSide});
// height of the ground at a fractional grid position (bilinear), metres
function radZ(G,x,y){const n=G.n,i=Math.max(0,Math.min(n-2,Math.floor(x))),j=Math.max(0,Math.min(n-2,Math.floor(y))),fx=Math.min(1,Math.max(0,x-i)),fy=Math.min(1,Math.max(0,y-j)),Z=G.Z,k=j*n+i;
 return(Z[k]*(1-fx)+Z[k+1]*fx)*(1-fy)+(Z[k+n]*(1-fx)+Z[k+n+1]*fx)*fy}
// is the straight line from the antenna (grid point bx,by) to a receiver at (x,y) clear of the ground?
// heights are taken relative to the flat plane touching Mars at the habitat: a point d metres away sits d²/2R lower.
function radClear(G,bx,by,x,y){const cellM=G.cell*1000,dx=x-bx,dy=y-by,D=Math.hypot(dx,dy)*cellM;if(D<1)return true;
 const z0=radZ(G,bx,by)+RAD.mast,z1=radZ(G,x,y)+RAD.suit-D*D/(2*RAD_R),steps=Math.ceil(Math.max(Math.abs(dx),Math.abs(dy))*1.5);let vmax=-9;
 for(let s=1;s<steps;s++){const t=s/steps,d=t*D,g=radZ(G,bx+dx*t,by+dy*t)-d*d/(2*RAD_R),h=g-(z0+(z1-z0)*t); // h: how far the ground pokes above the straight line
  const v=h*Math.sqrt(2*D/(RAD_LAMBDA*d*(D-d)));if(v>vmax)vmax=v}
 return radJ(vmax)<=RAD.margin}
function radGrid(){const base=W.pts[0];if(!base)return null;
 if(BUB.grid&&BUB.key&&BUB.grid.base===base)return BUB.grid; // same grid as the safety bubble when it is ready
 const k=[base.lat,base.lon,W.mode,W.pace,W.rover,W.suit,W.res,exag].join(",");if(RAD.G&&RAD.gk===k)return RAD.G;RAD.G=bubGrid(base);RAD.gk=k;return RAD.G}
function radCompute(){const t0=performance.now(),G=radGrid();if(!G)return null;const n=G.n,c=(n-1)/2,key=G.base.lat+","+G.base.lon+","+RAD.mast+","+exag+","+G.cell;
 if(RAD.key!==key||!RAD.blk){const B=new Uint8Array(G.N);for(let j=0;j<n;j++)for(let i=0;i<n;i++)B[j*n+i]=radClear(G,c,c,i,j)?0:1;RAD.blk=B;RAD.key=key}
 let blocked=0;for(let k=0;k<G.N;k++)blocked+=RAD.blk[k];
 // along the planned route: time without direct contact and the longest single gap
 let tBlk=0,gap=0,gapMax=0,gapAt=null,cur0=null;const segs=[];const S=R&&R.S&&R.S.length>1?R.S:null;
 if(S){const toXY=p=>{const cs=Math.cos(G.base.lat*D2R);return{x:(wrapLon(p.lon-G.base.lon)*cs*KMD+G.Rk)/G.cell,y:((p.lat-G.base.lat)*KMD+G.Rk)/G.cell}};
  let prevB=null;for(let k=0;k<S.length;k++){const q=toXY(S[k]),inside=q.x>=0&&q.y>=0&&q.x<=n-1&&q.y<=n-1,b=inside?!radClear(G,c,c,q.x,q.y):true;S[k].radio=!b;
   if(k){const dt=S[k].t-S[k-1].t;if(b&&prevB){tBlk+=dt;gap+=dt;if(gap>gapMax){gapMax=gap;gapAt=cur0}segs.push(S[k-1],S[k])}else if(b){cur0=S[k];gap=0}else gap=0}else if(b)cur0=S[k];prevB=b}}
 const tot=S?S[S.length-1].t:0;
 return{G,blockedPct:100*blocked/G.N,tBlk,tot,gapMax,gapAt,segs,ms:performance.now()-t0}}
function radRibbon(pts,h){const ps=[],sd=[],sg=[],ix=[],dv=new THREE.Vector3(),sv=new THREE.Vector3();
 for(let s=0;s+1<pts.length;s+=2){const p1=posOf(pts[s].lat,pts[s].lon,h),p2=posOf(pts[s+1].lat,pts[s+1].lon,h);dv.subVectors(p2,p1);if(dv.lengthSq()<1e-20)continue;sv.crossVectors(dv,p1).normalize();const b0=ps.length/3;
  for(const p of[p1,p2])for(const g of[-1,1]){ps.push(p.x,p.y,p.z);sd.push(sv.x,sv.y,sv.z);sg.push(g)}ix.push(b0,b0+1,b0+2,b0+1,b0+3,b0+2)}
 if(!ix.length)return null;const g=new THREE.BufferGeometry();g.setAttribute("position",new THREE.Float32BufferAttribute(ps,3));g.setAttribute("sdir",new THREE.Float32BufferAttribute(sd,3));g.setAttribute("side",new THREE.Float32BufferAttribute(sg,1));g.setIndex(ix);
 const m=new THREE.Mesh(g,radRibMat);m.renderOrder=6;m.frustumCulled=false;return m}
function radDraw(X){for(const o of[RAD.mesh,RAD.line])if(o){scene.remove(o);o.geometry.dispose()}RAD.mesh=RAD.line=null;if(!X)return;
 const{G}=X,n=G.n,B=RAD.blk,h=.00002,pos=[],idx=[],vi=new Int32Array(G.N).fill(-1),V=k=>{if(vi[k]<0){const p=posOf(G.LA[k],G.LO[k],h);vi[k]=pos.length/3;pos.push(p.x,p.y,p.z)}return vi[k]};
 for(let j=0;j<n-1;j++)for(let i=0;i<n-1;i++){const a=j*n+i,b=a+1,c=a+n,d=c+1;if(B[a]&&B[b]&&B[c]&&B[d]){const A=V(a),Bb=V(b),C=V(c),D=V(d);idx.push(A,Bb,D,A,D,C)}}
 if(idx.length){const g=new THREE.BufferGeometry();g.setAttribute("position",new THREE.Float32BufferAttribute(pos,3));g.setIndex(idx);RAD.mesh=new THREE.Mesh(g,radFillMat);RAD.mesh.renderOrder=3;RAD.mesh.frustumCulled=false;scene.add(RAD.mesh)}
 RAD.line=radRibbon(X.segs,.000032);if(RAD.line)scene.add(RAD.line)}
function radPanel(X){const box=$("w-radio");if(!box)return;if(!W.pts.length){box.hidden=true;return}box.hidden=false;$("r-on").checked=RAD.on;$("r-mast").value=String(RAD.mast);
 if(!RAD.on||!X){$("r-out").innerHTML="";return}
 const routeTxt=X.tot?(X.tBlk<1/60?`<p class="verdict go"><b>Direct contact for the whole walk.</b> The habitat's antenna reaches every point of your route. To see a route lose contact, click inside a purple area to add a waypoint there.</p>`:
  `<p class="verdict bad"><b>${n0(100*X.tBlk/X.tot)}% of the walk (${fmtH(X.tBlk)}) has no direct radio contact.</b> Longest gap: ${fmtH(X.gapMax)}${X.gapAt?`, starting ${fmtH(X.gapAt.t)} into the walk`:""}. Those parts of the route are drawn in red.</p>`):
  `<p class="note">Plan a route to see which parts of it lose contact.</p>`;
 $("r-out").innerHTML=`<div class="wsum"><div><b>${n0(X.blockedPct)}%</b><span>Area around base in a dead zone</span></div><div><b>${X.tot?fmtH(X.tBlk):"–"}</b><span>Walk time without contact</span></div><div><b>${X.tot?fmtH(X.gapMax):"–"}</b><span>Longest gap</span></div></div>`+routeTxt+
  `<p class="note"><span class="simtag">Model</span> Uses the elevation data shown and the curve of Mars (radius 3,389.5 km). The radio is UHF near ${RAD.fMHz} MHz, the band Mars rovers use to talk to orbiters. When hills poke into the path, the signal loss from the highest one is worked out with the standard knife-edge method (ITU-R P.526). A spot counts as a dead zone when that costs more than ${RAD.margin} dB (assumed spare signal). Other assumptions: ${RAD.mast} m antenna mast, suit antenna 2 m up, no relay. An orbiter overhead or a rover parked on a ridge could relay the signal, so these are the places that would <b>need</b> a relay. Computed in ${Math.max(1,Math.round(X.ms))} ms.</p>`}
function radRefresh(){if(!RAD.on||!W.pts.length||$("walk").hidden){radDraw(null);RAD.res=null;radPanel(null);return}
 let X=null;try{X=radCompute()}catch(e){console.warn("radio:",e)}RAD.res=X;radDraw(X);radPanel(X)}
let radTimer=0;const radSoon=()=>{clearTimeout(radTimer);radTimer=setTimeout(radRefresh,120)};
(function(){const cb=$("r-on"),ms=$("r-mast");if(cb)cb.addEventListener("change",()=>{RAD.on=cb.checked;radRefresh()});if(ms)ms.addEventListener("change",()=>{RAD.mast=+ms.value;radRefresh()})})();
const _rwRad=renderWalk;renderWalk=function(){_rwRad();radSoon()};
const _ulRad=updateLabels;updateLabels=function(){_ulRad();const show=!!(RAD.res&&RAD.on&&!$("walk").hidden);for(const o of[RAD.mesh,RAD.line])if(o)o.visible=show;radU.wid.value=Math.max(2e-6,Math.max(.0004,altCam())*.005)};
window._radio={state:RAD,compute:()=>radCompute(),refresh:()=>radRefresh(),_clear:radClear};

// ---------- Radio extras, built on the radio dead-zone model in radio.js (same physics, same assumptions):
// 1) helmet view: is there radio contact with the habitat right now?  2) relay idea: where along the way out a small relay
// antenna, left on a spot the habitat can reach, would bring back the most contact later in the walk.
// Everything here only runs after the page has loaded, so it can use RAD / radGrid / radClear from radio.js.
const RADX={relayH:2,relay:null,rk:"",t:0,ok:true};
function radXY(G,p){const cs=Math.cos(G.base.lat*D2R);return{x:(wrapLon(p.lon-G.base.lon)*cs*KMD+G.Rk)/G.cell,y:((p.lat-G.base.lat)*KMD+G.Rk)/G.cell}}
const radIn=(G,q)=>q.x>=0&&q.y>=0&&q.x<=G.n-1&&q.y<=G.n-1;
// contact between the habitat antenna and the suit at point P (lat, lon); checked at most twice a second
function radLinkNow(P){const now=performance.now();if(now-RADX.t<500)return RADX.ok;RADX.t=now;
 try{if(!P||!W.pts.length)return RADX.ok=true;const G=radGrid();if(!G)return RADX.ok=true;const c=(G.n-1)/2,q=radXY(G,P);RADX.ok=radIn(G,q)&&radClear(G,c,c,q.x,q.y)}catch(e){RADX.ok=true}
 return RADX.ok}
// relay idea. Candidates: points on the way out that the habitat can reach. Gain: minutes AFTER the relay is placed
// in which the habitat can't reach the suit but the relay can (relay antenna height assumed 2 m).
function radRelay(X){const S=R&&R.S;if(!X||!S||S.length<3||!X.tBlk)return null;
 const G=X.G,c=(G.n-1)/2,key=RAD.key+"|"+S.length+"|"+S[S.length-1].t.toFixed(3);if(RADX.rk===key)return RADX.relay;RADX.rk=key;
 const Q=S.map(p=>radXY(G,p));let far=0;for(let k=1;k<S.length;k++)if(Math.hypot(Q[k].x-c,Q[k].y-c)>Math.hypot(Q[far].x-c,Q[far].y-c))far=k;
 const dead=[];for(let k=1;k<S.length;k++)if(!S[k].radio&&!S[k-1].radio&&radIn(G,Q[k]))dead.push(k);
 const step=Math.max(1,Math.floor(far/30)),m0=RAD.mast;let best=null;RAD.mast=RADX.relayH;
 try{for(let r=1;r<=far;r+=step){if(!S[r].radio||!radIn(G,Q[r]))continue;let gain=0;
   for(const k of dead)if(k>r&&radClear(G,Q[r].x,Q[r].y,Q[k].x,Q[k].y))gain+=S[k].t-S[k-1].t;
   if(gain>0&&(!best||gain>best.gain))best={k:r,gain,km:S[r].km,t:S[r].t,lat:S[r].lat,lon:S[r].lon}}}
 finally{RAD.mast=m0}
 return RADX.relay=best}
// add the relay idea under the radio section of the planner
const _radPanelX=radPanel;radPanel=function(X){_radPanelX(X);const out=$("r-out");if(!out||!RAD.on||!X||!X.tBlk)return;let b=null;try{b=radRelay(X)}catch(e){}
 out.insertAdjacentHTML("beforeend",b?`<p class="note rad-box"><b>Relay idea:</b> leave a small relay antenna at <b>${fmtKm(b.km)}</b> (${fmtH(b.t)} into the walk), a spot the habitat can reach. It would bring back <b>${fmtH(b.gain)}</b> of the ${fmtH(X.tBlk)} without contact. <span class="simtag">Model</span> Relay antenna ${RADX.relayH} m high (assumed), same radio method as above.</p>`:
  `<p class="note rad-box">No single relay spot on the way out helps here: the silent stretches are hidden from every reachable point.</p>`)};
window._radx={link:radLinkNow,relay:()=>RADX.relay};
// </radio>
// <pov>
// ---------- Phases 1b/1c: emergency responses from the astronaut's current point on the walk
// leak : backup oxygen only (NASA EMU Secondary Oxygen Pack: 30-minute emergency supply). Fastest way home; if that takes
//        longer, the soonest meeting point with a rover driving out from base (slopes under the rover limit).
// storm: dust storms on Mars cannot blow people over (NASA: winds top out near 60 mph in very thin air); the risk is poor
//        visibility. Safest way home under the slope limit at a reduced walking speed (assumption, labelled).
// solar: solar particle storms can arrive with up to about an hour of warning (NASA SOHO method) or much less.
//        Nearby spots where terrain blocks the most sky (computed from the elevation data) vs. getting back to base.
const EMC={sopMin:30,roverPrepMin:10,stormSpeed:.6,spaWarnMin:60};   // sop cited; the other three are assumptions (shown as such)
const EM={scn:"",plan:null,el:0,key:"",gl:[],pov:[]};
function emScnOfQ(q){return !q?"":/leak/i.test(q)?"leak":/dust/i.test(q)?"storm":/solar/i.test(q)?"solar":""}
// time-only Dijkstra on the bubble grid, with predecessors. reverse: cost of walking from each cell TO the source.
function emSearch(G,src,o){const{n,N,cell,Z}=G,t=new Float32Array(N).fill(Infinity),pr=new Int32Array(N).fill(-1),done=new Uint8Array(N);if(src<0)return{t,pr};
 const hp=[],hf=[],push=(k,v)=>{hp.push(k);hf.push(v);let i=hp.length-1;while(i>0){const p=(i-1)>>1;if(hf[p]<=hf[i])break;[hp[p],hp[i]]=[hp[i],hp[p]];[hf[p],hf[i]]=[hf[i],hf[p]];i=p}},
 pop=()=>{const k=hp[0],lk=hp.pop(),lf=hf.pop();if(hp.length){hp[0]=lk;hf[0]=lf;let i=0;for(;;){const l=2*i+1,r=l+1;let m=i;if(l<hp.length&&hf[l]<hf[m])m=l;if(r<hp.length&&hf[r]<hf[m])m=r;if(m===i)break;[hp[m],hp[i]]=[hp[i],hp[m]];[hf[m],hf[i]]=[hf[i],hf[m]];i=m}}return k};
 t[src]=0;push(src,0);
 while(hp.length){const k=pop();if(done[k])continue;done[k]=1;const x=k%n,y=(k/n)|0;
  for(const[dx,dy]of NB){const xx=x+dx,yy=y+dy;if(xx<0||yy<0||xx>=n||yy>=n)continue;const q=yy*n+xx;if(done[q])continue;
   const dk=Math.hypot(dx,dy)*cell,s=(o.reverse?Z[k]-Z[q]:Z[q]-Z[k])/(dk*1000),ang=Math.atan(Math.abs(s))/D2R;
   if((o.rover||o.limit)&&ang>W.slope)continue;
   const v=o.rover?W.rover:speedOf(s,"foot")*(o.k||1),nt=t[k]+dk/v;if(nt<t[q]){t[q]=nt;pr[q]=k;push(q,nt)}}}
 return{t,pr}}
const emChain=(pr,a,stop)=>{const c=[a];let k=a,g=0;while(k!==stop&&pr[k]>=0&&g++<5000){k=pr[k];c.push(k)}return c};
// timed points along a chain of cells (walking forward from first to last)
function emTimed(G,cells,k){const P=[];let tm=0;for(let i=0;i<cells.length;i++){const c=cells[i];if(i){const p=cells[i-1],dk=dist(G.LA[p],G.LO[p],G.LA[c],G.LO[c]),s=(G.Z[c]-G.Z[p])/(Math.max(1e-6,dk)*1000);tm+=dk/(speedOf(s,"foot")*(k||1))*60}P.push({lat:G.LA[c],lon:G.LO[c],tm})}return P}
// fraction of the sky hidden by terrain at a point (mean sine of the horizon angle in 16 directions, out to 800 m)
function emSkyBlock(lat,lon){const z0=elev(lat,lon)+1.7,cs=Math.cos(lat*D2R);let s=0;
 for(let a=0;a<16;a++){const az=a*Math.PI/8,dx=Math.sin(az),dy=Math.cos(az);let h=0;
  for(let d=30;d<=800;d+=d<200?30:60){const la=lat+dy*d/1000/KMD,lo=lon+dx*d/1000/(cs*KMD),e=elev(la,lo);const ang=Math.atan2(e-z0,d);if(ang>h)h=ang}s+=Math.sin(h)}
 return s/16}
function emPlan(scn){const B=BUB.res||(BUB.res=bubCompute());const G=BUB.grid;if(!scn||!G||!W.pts.length)return null;
 const{pos,left}=bubLeft(),a=G.id(pos.lat,pos.lon),b=G.id(G.base.lat,G.base.lon);if(a<0||b<0)return{scn,pos,out:true};
 const leftMin=Math.max(0,(left?left.t:W.suit-W.res)*60);
 if(scn==="leak"){const H=emSearch(G,b,{reverse:true}),tHome=H.t[a]*60,home=emTimed(G,emChain(H.pr,a,b));
  let plan={scn,pos,budget:EMC.sopMin,target:{lat:G.base.lat,lon:G.base.lon,label:"HAB-01"},pts:home,tGoal:tHome,kind:"home",tHome};
  if(tHome>EMC.sopMin){const A=emSearch(G,a,{}),Rv=emSearch(G,b,{rover:true});let best=-1,bt=Infinity;
   for(let k=0;k<G.N;k++){if(!isFinite(A.t[k])||!isFinite(Rv.t[k]))continue;const m=Math.max(A.t[k]*60,Rv.t[k]*60+EMC.roverPrepMin);if(m<bt){bt=m;best=k}}
   if(best>=0&&bt<tHome){plan.kind="pickup";plan.tGoal=bt;plan.pts=emTimed(G,emChain(A.pr,best,a).reverse());plan.tWalk=A.t[best]*60;plan.tRover=Rv.t[best]*60+EMC.roverPrepMin;
    plan.rover=emTimed(G,emChain(Rv.pr,best,b).reverse());plan.target={lat:G.LA[best],lon:G.LO[best],label:"Rover pickup"}}}
  plan.ok=plan.tGoal<=EMC.sopMin;return plan}
 if(scn==="storm"){const H=emSearch(G,b,{reverse:true,limit:true,k:EMC.stormSpeed}),t=H.t[a]*60;const ok=isFinite(t);
  return{scn,pos,kind:"home",budget:leftMin,tGoal:t,ok:ok&&t<=leftMin,pts:ok?emTimed(G,emChain(H.pr,a,b),EMC.stormSpeed):[],target:{lat:G.base.lat,lon:G.base.lon,label:"HAB-01"}}}
 if(scn==="solar"){const H=emSearch(G,b,{reverse:true}),tHome=H.t[a]*60,A=emSearch(G,a,{});
  // candidates: grid cells reachable within the warning time, scored by sky hidden; refine on the 20 m terrain where it exists
  const cand=[];for(let k=0;k<G.N;k++){const tk=A.t[k]*60;if(tk<=EMC.spaWarnMin)cand.push([k,tk])}
  cand.sort((x,y)=>x[1]-y[1]);const lim=cand.slice(0,900);let best=null;
  for(const[k,tk]of lim){const f=emSkyBlock(G.LA[k],G.LO[k]);const sc=f-tk/600;if(!best||sc>best.sc)best={k,tk,f,sc}}
  const here=emSkyBlock(pos.lat,pos.lon);
  const goHome=tHome<=EMC.spaWarnMin&&(!best||tHome<=best.tk+15);
  if(goHome||!best)return{scn,pos,kind:"home",budget:EMC.spaWarnMin,tGoal:tHome,ok:tHome<=EMC.spaWarnMin,pts:emTimed(G,emChain(H.pr,a,b)),target:{lat:G.base.lat,lon:G.base.lon,label:"HAB-01"},here,shelter:best,tHome};
  return{scn,pos,kind:"shelter",budget:EMC.spaWarnMin,tGoal:best.tk,ok:best.tk<=EMC.spaWarnMin,pts:emTimed(G,emChain(A.pr,best.k,a).reverse()),target:{lat:G.LA[best.k],lon:G.LO[best.k],label:"Shelter"},here,shelter:best,tHome}}
 return null}
// ---- drawing on the globe: escape route (red), rover route (cyan dashes), target ring
const emMat={leak:new THREE.LineBasicMaterial({color:0xff4b3a,transparent:true,opacity:.95,depthTest:false}),storm:new THREE.LineBasicMaterial({color:0xf2b84b,transparent:true,opacity:.95,depthTest:false}),
 solar:new THREE.LineBasicMaterial({color:0xff4b3a,transparent:true,opacity:.95,depthTest:false}),rov:new THREE.LineDashedMaterial({color:0x38bdf8,dashSize:.00006,gapSize:.00004,depthTest:false,transparent:true})};
function emGlobe(){EM.gl.forEach(o=>{scene.remove(o);o.geometry.dispose()});EM.gl=[];const P=EM.plan;if(!P||!P.pts||P.pts.length<2)return;
 const line=(pts,m)=>{const g=new THREE.BufferGeometry().setFromPoints(pts.map(p=>posOf(p.lat,p.lon,.00003)));const L=new THREE.Line(g,m);L.renderOrder=9;L.frustumCulled=false;if(m.isLineDashedMaterial)L.computeLineDistances();scene.add(L);EM.gl.push(L)};
 // wide ribbon under the thin line, so the escape route stands out at map zoom (width in km on the ground)
 const rib=(pts,col,wKm,op)=>{const V=pts.map(p=>posOf(p.lat,p.lon,.00003)),pos=[],idx=[],hw=wKm/3389.5/2;
  for(let i=0;i<V.length;i++){const t=V[Math.min(V.length-1,i+1)].clone().sub(V[Math.max(0,i-1)]).normalize(),sd=new THREE.Vector3().crossVectors(t,V[i].clone().normalize()).normalize().multiplyScalar(hw);
   pos.push(...V[i].clone().add(sd).toArray(),...V[i].clone().sub(sd).toArray());if(i){const k=i*2;idx.push(k-2,k-1,k,k-1,k+1,k)}}
  const g=new THREE.BufferGeometry();g.setAttribute("position",new THREE.Float32BufferAttribute(pos,3));g.setIndex(idx);
  const M=new THREE.Mesh(g,new THREE.MeshBasicMaterial({color:col,transparent:true,opacity:op,depthTest:false,depthWrite:false,side:THREE.DoubleSide}));M.renderOrder=8;M.frustumCulled=false;scene.add(M);EM.gl.push(M)};
 rib(P.pts,emMat[P.scn].color,.09,.55);if(P.rover&&P.rover.length>1)rib(P.rover,0x38bdf8,.06,.4);
 line(P.pts,emMat[P.scn]);if(P.rover&&P.rover.length>1)line(P.rover,emMat.rov);
 const c=P.target,ring=[];for(let i=0;i<=32;i++){const a=i/32*Math.PI*2;ring.push({lat:c.lat+Math.sin(a)*.12/KMD,lon:c.lon+Math.cos(a)*.12/(Math.cos(c.lat*D2R)*KMD)})}line(ring,emMat[P.scn])}
// ---- panel in the Marswalk drawer (under the safety bubble)
const fmtM=m=>!isFinite(m)?"no safe way":m<1?"under 1 min":Math.round(m)+" min";
function emPanel(){let box=$("w-em");const host=$("w-bub");if(!host)return;if(!box){box=document.createElement("div");box.id="w-em";host.appendChild(box)}
 const P=EM.plan;if(!EM.scn||!P){box.hidden=true;box.innerHTML="";return}box.hidden=false;
 const head={leak:"Suit leak drill",storm:"Dust storm drill",solar:"Solar storm drill"}[P.scn];
 if(P.out){box.innerHTML=`<div class="em-box ${P.scn}"><b>${head}</b><p>Too far from base for the model's area.</p></div>`;return}
 let body="";
 if(P.scn==="leak"){body=`<p><b>Backup oxygen: ${EMC.sopMin} min</b> (NASA suit's secondary oxygen pack). Fastest walk home from here: <b>${fmtM(P.tHome)}</b>.</p>`+
   (P.kind==="pickup"?`<p>Too far to walk back. <b>Meet the rover</b>: you walk ${fmtM(P.tWalk)}, the rover needs ${fmtM(P.tRover)} (incl. ${EMC.roverPrepMin} min to get going, assumed) on slopes under ${W.slope}°.</p>`:"")+
   `<p class="verdict ${P.ok?"go":"bad nogo"}"><b>${P.ok?"Survivable":"Not survivable"}</b> ${P.ok?`with ${fmtM(EMC.sopMin-P.tGoal)} of backup oxygen to spare.`:`: help arrives ${fmtM(P.tGoal-EMC.sopMin)} after the backup oxygen runs out. Plan the walk so a leak here stays survivable (shorter, or with a rover).`}</p>`}
 if(P.scn==="storm")body=`<p>Mars dust storms can't blow you over (the air is about 1% as dense as Earth's), but you can't see far. Safest way home under your ${W.slope}° slope limit, walking at ${Math.round(EMC.stormSpeed*100)}% speed (assumed for low visibility): <b>${fmtM(P.tGoal)}</b>.</p>`+
   `<p class="verdict ${P.ok?"go":"bad nogo"}"><b>${P.ok?"Get home with suit time to spare":"Not enough suit time"}</b>: ${fmtM(P.budget)} left before the reserve.</p>`;
 if(P.scn==="solar")body=`<p>Solar particle storms can arrive with up to about an hour of warning, sometimes much less. Terrain here hides <b>${Math.round((P.here||0)*100)}%</b> of the sky.</p>`+
   (P.kind==="shelter"?`<p>Base is ${fmtM(P.tHome)} away. Nearest good shelter: <b>${fmtM(P.tGoal)}</b> away, hides <b>${Math.round(P.shelter.f*100)}%</b> of the sky.</p>`:`<p>Head for base: <b>${fmtM(P.tGoal)}</b>${P.shelter?` (best terrain shelter nearby hides only ${Math.round(P.shelter.f*100)}% of the sky)`:""}.</p>`)+
   `<p class="verdict ${P.ok?"go":"bad nogo"}"><b>${P.ok?"Reachable within an hour":"More than an hour away"}</b></p>`;
 box.innerHTML=`<div class="em-box ${P.scn}"><b class="em-h">${head} <span class="simtag">Simulated</span></b>${body}
  <p class="note"><span class="simtag">Model</span> Fastest route on the planner's terrain grid from where the astronaut is on the walk (move the slider). ${P.scn==="solar"?"Sky hidden = average of the terrain horizon in 16 directions out to 800 m; how much dose it saves is not modelled.":P.scn==="leak"?"Backup oxygen time: NASA EMU fact sheet. Rover start-up time is an assumption.":"Storm walking speed is an assumption."}</p>
  <button type="button" class="btn-primary em-go">Walk it in the helmet view</button></div>`;
 box.querySelector(".em-go").onclick=()=>{EM.el=0;hudSet(true);setTimeout(()=>{if(window._pov){window._pov.scn=EM.scn;const s=document.querySelector(".pv-scn");if(s)s.value=EM.scn}},50)}}
function emUpdate(force){const scn=EM.scn;if(!scn){EM.plan=null;emGlobe();emPanel();return}
 const key=[scn,BUB.key,BUB.tMin,W.slope,W.rover].join("|");if(!force&&key===EM.key&&EM.plan)return;EM.key=key;
 try{EM.plan=emPlan(scn)}catch(e){EM.plan=null}EM.el=0;emGlobe();emPanel()}
function emSet(scn){if(scn===EM.scn)return;EM.scn=scn;EM.el=0;EM.key="";emUpdate(true);if(window._pov)window._pov.scn=scn}
// keep in step with the header Simulate menu and with the drawer's walk slider
document.addEventListener("click",e=>{const b=e.target.closest&&e.target.closest(".simseg button[data-q]");if(b)setTimeout(()=>emSet(emScnOfQ(b.dataset.q)),0)},true);
const _bubRefreshEm=bubRefresh;bubRefresh=function(){_bubRefreshEm();if(EM.scn&&!(HUD.on&&HUD.play&&EM.el>0))emUpdate(false);else emPanel()};
// helmet view: while a drill is on, Walk follows the escape route and the clock counts the drill's minutes
const _hudPoseEm=hudPose;hudPose=function(){const P=EM.plan;if(HUD.on&&EM.scn&&P&&P.pts&&P.pts.length>1){const T=EM.el;let i=0;while(i<P.pts.length-2&&P.pts[i+1].tm<=T)i++;
  const a=P.pts[i],b=P.pts[i+1],f=Math.max(0,Math.min(1,(T-a.tm)/Math.max(1e-6,b.tm-a.tm)));const c=P.pts[Math.min(P.pts.length-1,i+2)];
  return{lat:a.lat+(b.lat-a.lat)*f,lon:a.lon+(b.lon-a.lon)*f,next:f>.7?c:b}}return _hudPoseEm()};
const _hudTickEm=hudTick;hudTick=function(now){const P=EM.plan;if(EM.scn&&P&&P.pts&&P.pts.length>1){if(!HUD.play||!HUD.on)return;if(!HUD.lastT)HUD.lastT=now;const dt=(now-HUD.lastT)/1000;HUD.lastT=now;
  const end=P.pts[P.pts.length-1].tm;EM.el=Math.min(end,EM.el+dt*HUD.speed);if(EM.el>=end){HUD.play=false;return}requestAnimationFrame(hudTick);return}return _hudTickEm(now)};
window._em=EM;window._emSet=emSet;

// ---------- guided demo (about 2 minutes): act 1 = where to live (first 4 site steps), act 2 = staying alive on a walk
(function(){const QUICK=window._QUICK;if(!QUICK||QUICK._eva)return;
 const site=QUICK.slice(0,3);
 const openWalk=()=>{if($("walk").hidden)$("btn-walk").click()};
 const setT=m=>{BUB.tMin=m;const s=$("b-t");if(s){if(+s.max<m)s.max=String(Math.max(m,R?Math.floor(R.need*60/5)*5:m));s.value=String(m);s.dispatchEvent(new Event("input",{bubbles:true}))}};
 const pickPreset=k=>{if(W._demoP!==k||W.mode!=="foot"){loadPreset(k,false);W.mode="foot";markMode();W._demoP=k}openPanel("walk",true);renderWalk()};
 const frame=()=>(typeof setOverlay==="function"&&setOverlay("none"),flyTo(18.462,77.398,.0048,32,0));
 const radSet=on=>{RAD.on=on;radRefresh()};
 // zoom to the whole escape: the route on foot plus the rover's drive
 const frameDrill=()=>{const P=EM.plan;if(!P||!P.pts)return;const L=P.pts.concat(P.rover||[]);let a=90,b=-90,c=180,d=-180;L.forEach(q=>{a=Math.min(a,q.lat);b=Math.max(b,q.lat);c=Math.min(c,q.lon);d=Math.max(d,q.lon)});
  const ext=Math.max((b-a)*59.2,(d-c)*59.2*Math.cos((a+b)/2*Math.PI/180));flyTo((a+b)/2-(b-a)*.15,(c+d)/2,Math.min(.0048,Math.max(.0024,.0012+ext*.0006)),32,0)};
 const helmetOff=()=>{if(HUD.on)hudSet(false)};
 const verdict=()=>{const v=document.querySelector("#walk .verdict");return v?v.innerText.split(/\.\s/)[0]:""};
 const later=()=>[700,1600,3000].forEach(t=>setTimeout(()=>window._tourRefresh&&window._tourRefresh(),t));
 const E=[
 {k:"EVA · Plan",t:"A 10 km walk at Jezero",dur:13000,run(){helmetOff();emSet("");radSet(false);pickPreset("jezero");setT(0);frame()},
  p:()=>{const pk=R&&R.pnr!=null?R.S[R.pnr]:null;return`Now plan a real spacewalk: <b>${R?fmtKm(R.km):"10 km"}</b> round trip on foot from base to Belva crater, on NASA's 20 m terrain. The planner says <b>no</b>: ${pk?`the astronaut must <b>turn back at ${fmtKm(pk.km)}</b> or run short of oxygen.`:"supplies run short before the end."} Walking far in a suit is the problem.`}},
 {k:"EVA · Checked",t:"Why: suits are hard work",dur:12000,run(){helmetOff();pickPreset("jezero");setT(0)},
  p:()=>{const M=window._mgModel,w=M?Math.round(M.met(75,104,M.tobler(0)*M.pace()/3.6,3.71/9.81,1,true)):770;return`Walking in a pressurised suit on Mars takes about <b>${w} W</b>, roughly <b>double</b> the 352 W average NASA sizes suit supplies for. This effort model was checked against <b>NASA's suited walking tests</b> and agrees within 16%.`}},
 {k:"EVA · Safety bubble",t:"Where you can still get back from",dur:11000,run(){helmetOff();emSet("");pickPreset("jezero");setT(60);frame()},
  p:()=>{const B=BUB.res;return`One hour into the walk, the <b>blue area</b> is everywhere the astronaut can still reach <i>and</i> get back to base from, keeping the reserve${B&&B.inside?` (${B.areaKm2<10?B.areaKm2.toFixed(1):n0(B.areaKm2)} km² right now)`:""}. It shrinks with every step.`}},
 {k:"EVA · Radio",t:"Radio shadows behind the ridges",dur:12000,run(){helmetOff();emSet("");pickPreset("jezero");setT(0);radSet(true);frame()},
  p:()=>{const X=RAD.res,b=window._radx&&_radx.relay();if(!X)return"Radio contact with the habitat, worked out over the real terrain.";const sh=`Purple = radio shadow: on <b>${n0(X.blockedPct)}%</b> of the ground around base, hills block the signal from the habitat's antenna to a suit.`;return X.tot&&X.tBlk>1/60?`${sh} <b>${n0(100*X.tBlk/X.tot)}%</b> of this walk (${fmtH(X.tBlk)}) loses contact.${b?` A small relay left at <b>${fmtKm(b.km)}</b> brings back <b>${fmtH(b.gain)}</b>.`:""}`:`${sh} This route stays <b>in contact the whole way</b>, checked over the real terrain with the standard ITU radio method. Click inside a purple area to see a walk go silent.`}},
 {k:"EVA · Emergency",t:"Suit leak, 90 minutes out",dur:12000,run(){helmetOff();radSet(false);pickPreset("jezero");setT(90);emSet("leak");frame();setTimeout(()=>{emSet("");emSet("leak");frameDrill();window._tourRefresh&&window._tourRefresh()},700)},
  p:()=>{const P=EM.plan;if(!P||!P.pts)return"Suit leak drill.";return`A leak leaves only the backup oxygen: <b>30 minutes</b> (NASA's suit spec). Walking home takes <b>${Math.round(P.tHome)} min</b>, too long. ${P.kind==="pickup"?`The app finds a <b>rover pickup</b>: meet in ${Math.round(P.tGoal)} min, with <b>${Math.max(0,Math.round(EMC.sopMin-P.tGoal))} min</b> to spare.`:`Home in ${Math.round(P.tGoal)} min.`}`}},
 {k:"EVA · Helmet view",t:"What the astronaut sees",dur:30000,run(){pickPreset("jezero");setT(90);emSet("leak");EM.el=0;hudSet(true);setTimeout(()=>{const s=document.querySelector('.pv-seg button[data-s="60"]');if(s)s.click();const p=document.querySelector(".pv-play");if(p&&!HUD.play)p.click()},900)},
  p:()=>`Follow the red line on the ground. The visor counts down the backup oxygen, the mini-map tracks you, and the rover drives out from base to meet you. Every readout is marked <b>Simulated</b> or cited.`},
 {k:"EVA · Trust",t:"Every number has a source",dur:12000,run(){helmetOff();emSet("");window._methods&&window._methods()},
  p:()=>`<b>About the data → Methods & model check</b>: every number with its NASA source or a clear label, the comparison with NASA suit tests, the formulas and the limits. Martian Guide is a research prototype, honest about what it doesn't know.`}];
 E.forEach(s=>{const r=s.run;s.run=function(){r.call(this);later()}});
 const ALL=site.concat(E);ALL.forEach((s,i)=>s.k=(i<3?"Act 1 · Where to land":"Act 2 · "+s.k.replace(/^EVA · /,"")));
 QUICK.length=0;ALL.forEach(s=>QUICK.push(s));QUICK._eva=true;
 const g=$("go-tour");if(g)g.textContent="Watch the 2-minute demo";
 const _end=endTour;endTour=function(){HUD.play=false;helmetOff();emSet("");if(!RAD.on)radSet(true);const ab=$("about");if(ab&&!ab.hidden){const x=$("ab-close");x&&x.click()}_end()};
 $("t-exit").onclick=()=>endTour();
})();

// ---------- Challenges for students: three small tasks in the Marswalk drawer, ticked off automatically by the planner's own results
const CHL={done:{}};
const chKm=(a,b)=>59.16*Math.hypot(a.lat-b.lat,wrapLon(a.lon-b.lon)*Math.cos((a.lat+b.lat)/2*D2R));
const chOk=r=>!!r&&!(r.need>r.lim||r.short.length>0);
const CHALL=[
 {id:"jz",t:"Safe on foot at Jezero",d:"The Jezero preset is too far to walk. Move or delete points (or add a closer stop) until a walk of at least 4 km is <b>doable on foot</b>.",
  test:()=>W.mode==="foot"&&W.pts.length>=2&&chKm(W.pts[0],{lat:18.44,lon:77.45})<25&&R&&R.km>=4&&chOk(R)},
 {id:"gl",t:"How far at Gale on foot?",d:"Pick Gale crater, switch to <b>On foot</b>, then shorten the route until it is doable while still reaching at least 3 km from base.",
  test:()=>W.mode==="foot"&&W.pts.length>=2&&chKm(W.pts[0],{lat:-4.59,lon:137.44})<40&&chOk(R)&&R.S.reduce((m,q)=>Math.max(m,chKm(q,W.pts[0])),0)>=3},
 {id:"lk",t:"Survive a suit leak",d:"In <b>Safety bubble</b>, move the astronaut at least 90 minutes into a walk, then run the <b>Suit leak</b> drill (Simulate emergency). Does she reach safety within the 30-minute backup oxygen?",
  test:()=>EM.scn==="leak"&&EM.plan&&!EM.plan.out&&(BUB.tMin||0)>=90,
  res:()=>{const P=EM.plan;return P&&isFinite(P.tGoal)?(P.tGoal<=EMC.sopMin?`Yes: ${P.kind==="pickup"?"rover pickup":"home"} in ${Math.round(P.tGoal)} min.`:`No: the best option takes ${Math.round(P.tGoal)} min.`):""}}];
function chRender(){const host=$("w-verdict");if(!host)return;let box=$("w-ch");
 if(!box){box=document.createElement("div");box.id="w-ch";box.className="sec";host.insertAdjacentElement("afterend",box)}
 let any=false;for(const c of CHALL){let ok=false;try{ok=!!c.test()}catch(e){}if(ok){CHL.done[c.id]=c.res?c.res():true;any=true}}
 const n=Object.keys(CHL.done).length,folded=box.classList.contains("fold");
 box.innerHTML=`<h3>Challenges · ${n} of ${CHALL.length} done</h3><ol class="chl">${CHALL.map(c=>{const d=CHL.done[c.id];return`<li class="${d?"ok":""}"><b>${d?"✓ ":""}${c.t}</b><span>${c.d}</span>${d&&typeof d==="string"?`<em>${d}</em>`:""}</li>`}).join("")}</ol><p class="note">Checked by the planner's own model, the same one that gives the verdict above.</p>`;
 if(folded)box.classList.add("fold")}
{const _rwCh=renderWalk;renderWalk=function(){const r=_rwCh.apply(this,arguments);try{chRender()}catch(e){}return r};
 const _emCh=emSet;emSet=function(){const r=_emCh.apply(this,arguments);try{chRender()}catch(e){}return r};window._emSet=emSet}
window._ch=()=>({done:CHL.done,n:W.pts.length,km:R?+R.km.toFixed(2):null,ok:chOk(R),mode:W.mode,p0:W.pts[0]||null,p1:W.pts[1]||null});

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
const GFS=`vec3 aces(vec3 x){x*=.92;return clamp(x*(2.51*x+.03)/(x*(2.43*x+.59)+.14),0.,1.);}
uniform vec3 sun,sunC,amb,fogC,alb,camP;uniform float fogD,det,storm;varying vec3 vP;varying vec3 vN;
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
 gl_FragColor=vec4(pow(aces(col),vec3(1./2.2)),1.);}`;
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
const SKY=new THREE.Mesh(new THREE.SphereGeometry(50000,32,16),new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,uniforms:{sun:GU.sun,storm:{value:0},el:{value:20},m1:{value:new THREE.Vector3(0,-1,0)},m2:{value:new THREE.Vector3(0,-1,0)},r1:{value:.002},r2:{value:.0005},e1:{value:1},e2:{value:1}},
 vertexShader:`varying vec3 vD;void main(){vD=normalize(position);vec4 p=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_Position=p.xyww;}`,
 fragmentShader:`uniform vec3 sun,m1,m2;uniform float storm,el,r1,r2,e1,e2;varying vec3 vD;
vec3 aces(vec3 x){x*=.92;return clamp(x*(2.51*x+.03)/(x*(2.43*x+.59)+.14),0.,1.);}
vec3 moon(vec3 rd,vec3 m,float r,vec3 sky,vec3 L,float ec){float cm=dot(rd,m);if(cm<cos(r))return sky;vec3 q=(rd-m*cm)/sin(r);float qq=dot(q,q);if(qq>1.)return sky;vec3 n=q-m*sqrt(1.-qq);float lit=max(dot(n,L),0.)*ec;vec3 mc=vec3(.46,.41,.37)*(.04+1.25*lit);float a=smoothstep(1.,.86,qq);return mix(sky,mc+sky*.55,a);}

 void main(){float up=clamp(vD.y,-.1,1.),day=smoothstep(-6.,8.,el),mu=max(dot(normalize(vD),sun),0.);
  vec3 hor=vec3(.80,.62,.46),zen=vec3(.50,.36,.28);vec3 c=mix(hor,zen,pow(max(up,0.),.6));
  vec3 blue=vec3(.45,.62,.85);c=mix(c,blue,pow(mu,8.)*(.25+.55*(1.-smoothstep(0.,25.,el))));
  c=moon(normalize(vD),m1,r1,c,sun,e1);c=moon(normalize(vD),m2,r2,c,sun,e2);
  float clear=1.-storm*.85;c+=vec3(1.,.97,.92)*smoothstep(.999975,.999990,mu)*3.2*clear;c+=vec3(1.,.86,.66)*(pow(mu,60.)*.28+pow(mu,700.)*.6)*clear*smoothstep(-2.,6.,el);
  vec3 night=vec3(.02,.02,.035);c=mix(night,c,day);
  c=mix(c,vec3(.55,.36,.22)*(.35+.65*day),storm*.85);
  vec3 tc=c/(1.+max(c-vec3(.9),0.)*.9);gl_FragColor=vec4(pow(clamp(tc,0.,1.),vec3(1./2.2)),1.);}`}));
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

// ---- moons in the helmet sky (Dec 2026): direction and size from the real orbits; phase lit by the real sun direction.
// Phobos (11 km, 6,000 km up when overhead) looks about a third the width of the Moon from Earth; Deimos looks like a bright star.
// Where each moon is along its orbit is a fixed guess, not an ephemeris.
const _up=new THREE.Vector3(),_ea=new THREE.Vector3(),_no=new THREE.Vector3(),_mp=new THREE.Vector3(),_rel=new THREE.Vector3();
// the Earth time (ms) of the planned local solar time hr at longitude lon, on the planned day
function povMs(lon,hr){const m0=planMs(),t=window.marsTime(m0),lt=(((t.mst+lon/15+t.eot/15)%24)+24)%24;let dh=hr-lt;if(dh<-12)dh+=24;if(dh>12)dh-=24;return m0+dh*3698968}
window.povMs=povMs;
function povMoons(lat,lon,ms){if(!window.moonLon)return;const U=SKY.material.uniforms,ml=moonLon(ms);
 dirOf(lat,lon,_up);dirOf(lat,lon+.01,_ea).sub(_up).normalize();dirOf(lat+.01,lon,_no).sub(_up).normalize();
 const ss=subSolar(ms),sw=dirOf(ss.lat,ss.lon,new THREE.Vector3());
 MOONS.forEach((m,i)=>{dirOf(0,ml[i],_mp).multiplyScalar(m.a/RM);
  // eclipse: the moon is in Mars's shadow when it is behind the planet and within one Mars radius of the shadow axis
  const along=_mp.dot(sw),off=Math.sqrt(Math.max(0,_mp.lengthSq()-along*along));U[i?"e2":"e1"].value=along<0?Math.min(1,Math.max(.02,(off-.97)/.06)):1;
  _rel.copy(_mp).sub(_up);const dk=_rel.length()*RM,v=U[i?"m2":"m1"].value;
  v.set(_rel.dot(_ea),_rel.dot(_up),-_rel.dot(_no)).normalize();U[i?"r2":"r1"].value=Math.max(Math.atan(m.r/dk),i?.0016:.0034);
  // visor tag when the moon is above the horizon and in front of the camera
  const tag=povMoonTag(i,m.n);if(tag){_mp.copy(v).multiplyScalar(5000).add(POV.cam.position).project(POV.cam);const vis=v.y>0&&_mp.z<1&&Math.abs(_mp.x)<.92&&Math.abs(_mp.y)<.85;tag.hidden=!vis;
   if(vis){const r=POV.el.getBoundingClientRect();tag.style.left=((_mp.x*.5+.5)*r.width)+"px";tag.style.top=((-_mp.y*.5+.5)*r.height)+"px";tag.querySelector("i").textContent=U[i?"e2":"e1"].value<.5?"in Mars's shadow":Math.round(Math.asin(v.y)/D2R)+"° up"}}})}
function povMoonTag(i,n){if(!POV.el)return null;let t=POV.el.querySelector('.pv-moon[data-m="'+i+'"]');if(!t){t=document.createElement("div");t.className="pv-moon";t.dataset.m=i;t.innerHTML="<b></b><i></i>";t.querySelector("b").textContent=n;t.hidden=true;POV.el.appendChild(t)}return t}
// ---- dust devils: common on Mars from late morning to mid afternoon (seen by Spirit, Curiosity and Perseverance). Decorative; not from data.
const DEV=[];(function(){for(let k=0;k<3;k++){const n=1400,g=new THREE.BufferGeometry(),p=new Float32Array(n*3),ph=new Float32Array(n);for(let i=0;i<n;i++){ph[i]=Math.random()}
 g.setAttribute("position",new THREE.BufferAttribute(p,3));const pt=new THREE.Points(g,new THREE.PointsMaterial({color:0x9c7658,size:24,transparent:true,opacity:0,depthWrite:false,fog:false}));pt.frustumCulled=false;POV.scene.add(pt);
 const ang=k*2.3+.7,dist=650+k*420;DEV.push({pt,ph,ang,dist,h:380+k*160,w:22+k*10,t:Math.random()*100})}})();
const RM_DEV=matchMedia("(prefers-reduced-motion: reduce)");
function povDevils(dt,a,gy,hr,el,st){const on=RM_DEV.matches?0:!st||st<.05?(hr>10.5&&hr<16.5&&el>15?1:0):0;
 DEV.forEach((d,k)=>{d.vis=(d.vis||0)+(on-(d.vis||0))*Math.min(1,dt*.4);d.pt.material.opacity=.09*d.vis;if(d.vis<.01)return;d.t+=dt;
  d.ang+=dt*.004*(k%2?1:-1);const cx=a.x+Math.sin(d.ang)*d.dist,cz=a.z-Math.cos(d.ang)*d.dist,cy=groundY(cx,cz),p=d.pt.geometry.attributes.position;
  for(let i=0;i<p.count;i++){const f=(d.ph[i]+d.t*.05)%1,r=d.w*(.45+f*f*2.2)*(.8+.4*Math.sin(i*1.7)),th=d.ph[i]*60+d.t*(2.6-f);p.setXYZ(i,cx+Math.cos(th)*r,cy+f*d.h,cz+Math.sin(th)*r)}p.needsUpdate=true})}

// ---- EVA buddy (Dec 2026): NASA never sends one person out alone, so a second astronaut walks a few metres ahead.
// The 3D suit is NASA's Z2 planetary spacesuit prototype from NASA 3D Resources (free, no copyright; github.com/nasa/NASA-3D-Resources),
// compressed for the web (textures 1024 px). It loads only the first time the helmet view opens.
const BUD={state:0,obj:null};
function loadScript(src){return new Promise((ok,no)=>{const e=document.createElement("script");e.src=src;e.onload=ok;e.onerror=no;document.head.appendChild(e)})}
function povBuddy(a,dt){if(BUD.state===0){BUD.state=1;(window.THREE.GLTFLoader?Promise.resolve():loadScript("vendor/GLTFLoader.js")).then(()=>window.MeshoptDecoder?0:loadScript("vendor/meshopt_decoder.js"))
  .then(()=>MeshoptDecoder.ready).then(()=>{const L=new THREE.GLTFLoader();L.setMeshoptDecoder(MeshoptDecoder);fetch("models/walk-cmu.json").then(r=>r.ok?r.json():null).then(j=>{if(j&&j.hipL&&j.hipL.length===100)BUD.MC=j}).catch(()=>{});
   L.load("models/z2-spacesuit.glb",g=>{const o=g.scene;
   o.traverse(m=>{if(m.isMesh){m.castShadow=false;m.frustumCulled=false;if(m.material){m.material._lin=1;m.material.envMapIntensity=0}}});BUD.obj=o;POV.scene.add(o);BUD.state=2;try{povRealArms(o)}catch(e){}try{BUD.B=buddyRig(o)}catch(e){BUD.B=null}},undefined,()=>{BUD.state=3})}).catch(()=>{BUD.state=3})}
 const o=BUD.obj;if(!o)return;o.visible=!!HUD.on;if(!HUD.on){BUD.yaw=null;BUD.last=null;BUD.dodge=0;if(BSH)BSH.visible=false;return}
 const bp=buddyPose(7,1.8,a);if(!bp)return;const dg=buddyDodge(bp.x,bp.z,bp.fx,bp.fz,dt),x=bp.x-bp.fz*dg,z=bp.z+bp.fx*dg,y=groundY(x,z);
 const moved=BUD.last?Math.hypot(x-BUD.last.x,z-BUD.last.z):0;BUD.last={x,z};BUD.lastMoved=moved<50?moved:0;
 buddyShadow(x,y,z);
 if(BUD.B)buddyAnimate(BUD.B,o,bp,x,y,z,moved<50?moved:0,dt);
 else{BUD.yaw=BUD.yaw==null?bp.yaw:(BUD.yaw+angDiff(BUD.yaw,bp.yaw)*Math.min(1,dt*3)+360)%360;o.position.set(x,y,z);o.rotation.set(0,Math.PI-BUD.yaw*D2R,0)}}
// where the buddy is: a fixed distance further along the real route than you (so he walks the path, turns where it turns,
// stops when you stop at a point, and waits at the finish), a little to one side of the path.
function buddyPose(aheadM,sideM,me){const S=R&&R.S;if(!S||S.length<2)return null;const T=BUB.tMin/60;let k=0;while(k<S.length-2&&S[k+1].t<=T)k++;
 const s0=S[k],s1=S[k+1],f=s1.t>s0.t?Math.min(1,Math.max(0,(T-s0.t)/(s1.t-s0.t))):0,myKm=s0.km+(s1.km-s0.km)*f,end=S[S.length-1].km;
 const at=km=>{km=Math.min(end,Math.max(0,km));let i=0;while(i<S.length-2&&S[i+1].km<km)i++;const A=S[i],B=S[i+1],g=B.km>A.km?(km-A.km)/(B.km-A.km):0;const p=slerpLL(A,B,g);return pxz(p.lat,p.lon)};
 const bk=Math.min(end,myKm+aheadM/1000),p=at(bk),q=at(bk+.003),q0=at(bk-.003);let dx=q.x-q0.x,dz=q.z-q0.z;const L=Math.hypot(dx,dz);
 if(L<.5){dx=p.x-me.x;dz=p.z-me.z}const n=Math.hypot(dx,dz)||1;dx/=n;dz/=n;
 // right of the walking direction (dx,dz) is (-dz,dx)
 const segV=s1.t>s0.t?(s1.km-s0.km)/(s1.t-s0.t)/3.6:0; // m/s on this part of the plan (0 while stopped at a point)
 return{x:p.x-dz*sideM,z:p.z+dx*sideM,yaw:(Math.atan2(dx,-dz)/D2R+360)%360,fx:dx,fz:dz,v:segV,atEnd:end-myKm<.004,atStop:segV<.05&&end-myKm>=.004}}

// ---- your own arms: the forearms and gloves cut from the same NASA Z2 model (no rig, so each arm is cut at the elbow and raised into view).
// Model frame: front is +z, y up; the wearer's right arm is at -x. Wrists sit near (+/-0.28, 1.13, 0.50) m.
POV.ra={th:1.15,k:.72};
function povRealArms(src){let mesh=null;src.updateMatrixWorld(true);src.traverse(m=>{if(m.isMesh&&!mesh)mesh=m});if(!mesh)return;
 const g=mesh.geometry,pos=g.attributes.position,idx=g.index,M=mesh.matrixWorld,arr=pos.array||(pos.data&&pos.data.array),sc=pos.normalized?(arr instanceof Int16Array?1/32767:arr instanceof Int8Array?1/127:arr instanceof Uint16Array?1/65535:1/255):1,v=new THREE.Vector3();
 const W=new Float32Array(pos.count*3);for(let i=0;i<pos.count;i++){v.set(pos.getX(i)*sc,pos.getY(i)*sc,pos.getZ(i)*sc).applyMatrix4(M);W[i*3]=v.x;W[i*3+1]=v.y;W[i*3+2]=v.z}
 [[POV.hR,-1],[POV.hL,1]].forEach(([hand,sx])=>{const keep=[],I=idx?idx.array:null,n=I?I.length:pos.count;
  for(let t=0;t<n;t+=3){const a=I?I[t]:t,b=I?I[t+1]:t+1,c=I?I[t+2]:t+2,x=(W[a*3]+W[b*3]+W[c*3])/3,y=(W[a*3+1]+W[b*3+1]+W[c*3+1])/3,z=(W[a*3+2]+W[b*3+2]+W[c*3+2])/3;
   if(x*sx>.15&&z>.36&&y>.95&&y<1.36)keep.push(a,b,c)}
  if(keep.length<300)return;
  const sub=new THREE.BufferGeometry();for(const k in g.attributes)sub.setAttribute(k,g.attributes[k]);sub.setIndex(keep);
  const mat=mesh.material.clone();mat.side=THREE.DoubleSide;const m=new THREE.Mesh(sub,mat);m.matrixAutoUpdate=false;m.matrix.copy(M);m.frustumCulled=false;
  const P=new THREE.Group();P.position.set(-.28*sx,-1.13,-.50);P.add(m);
  const R=new THREE.Group();R.rotation.set(POV.ra.th,Math.PI,0);R.add(P);R.scale.setScalar(POV.ra.k/hand.scale.x);R.userData.real=1;
  hand.children.forEach(c=>c.visible=false);hand.add(R);hand.userData.real=R});Object.assign(POV.gp,{x:.25,y:.25,z:.6})}

// ---- your hands move (Dec 2026): they swing opposite each other with every step, rise and fall a little as you breathe when standing,
// lag behind quick head turns, and lift slightly when you look down at the ground. Decorative, like the gloves themselves.
const HM={t:0,lagY:0,lagP:0,py:0,pp:0};
function povHands(G,sw,by,dt){HM.t+=dt;const a=POV.bobA||0,ph=(POV.bob||0)*.5,idle=1-Math.min(1,a*1.5),br=Math.sin(HM.t*2*Math.PI*.25)*.006*idle;
 const yw=POV.lk.yaw||0,pt=POV.lk.pitch||0,k=Math.min(1,dt*6);HM.lagY+=((yw-HM.py)*.0016-HM.lagY)*k;HM.lagP+=((pt-HM.pp)*.0016-HM.lagP)*k;HM.py=yw;HM.pp=pt;
 const look=Math.max(0,-pt)/40*.05;
 [[POV.hL,-1,0],[POV.hR,1,Math.PI]].forEach(([h,s,o])=>{const sg=Math.sin(ph*2+o),swing=sg*.05*a,lift=Math.max(0,sg)*.012*a;
  h.position.set(s*G.x+(s>0?.01:0)+sw-HM.lagY*s*.3-HM.lagY,-G.y-(s>0?.01:0)-by*.6+lift+br+look-HM.lagP,-G.z-(s>0?.02:0)-swing);
  h.rotation.set(G.rx+swing*1.4+br*2,s*G.ry,-s*G.rz+Math.sin(HM.t*.9+o)*.015*idle)})}
// ---- buddy rig (Dec 2026): the Z2 model has no skeleton, so we add one. Joints measured on the model (metres, model frame, front = +z):
// hips (+/-0.10, 0.78, 0.02), knees (+/-0.17, 0.45, 0.04), shoulders (+/-0.28, 1.36, 0.08), elbows (+/-0.30, 1.22, 0.38).
// Each vertex is weighted to its nearest bones with smooth blends across every joint, so the suit bends instead of breaking.
const sst=(e0,e1,x)=>{const t=Math.min(1,Math.max(0,(x-e0)/(e1-e0)));return t*t*(3-2*t)};
function buddyRig(root){let mesh=null;root.updateMatrixWorld(true);root.traverse(m=>{if(m.isMesh&&!m.isSkinnedMesh&&!mesh)mesh=m});if(!mesh)return null;
 const g=mesh.geometry,pos=g.attributes.position,arr=pos.array||(pos.data&&pos.data.array),sc=pos.normalized?(arr instanceof Int16Array?1/32767:arr instanceof Int8Array?1/127:arr instanceof Uint16Array?1/65535:1/255):1,M=mesh.matrixWorld,v=new THREE.Vector3(),n=pos.count;
 const J=[["root",null,0,.85,.02],["hipL",0,.10,.78,.02],["kneeL",1,.17,.45,.04],["hipR",0,-.10,.78,.02],["kneeR",3,-.17,.45,.04],["shL",0,.28,1.36,.08],["elL",5,.30,1.22,.38],["shR",0,-.28,1.36,.08],["elR",7,-.30,1.22,.38]];
 const bones=J.map(([nm,p,x,y,z])=>{const b=new THREE.Bone();b.name=nm;b.userData.w=new THREE.Vector3(x,y,z);return b});
 J.forEach(([nm,p],i)=>{const b=bones[i];if(p===null){b.position.copy(b.userData.w);root.add(b)}else{b.position.copy(b.userData.w).sub(bones[p].userData.w);bones[p].add(b)}});
 const SI=new Uint16Array(n*4),SW=new Float32Array(n*4);
 for(let i=0;i<n;i++){v.set(pos.getX(i)*sc,pos.getY(i)*sc,pos.getZ(i)*sc).applyMatrix4(M);const x=v.x,y=v.y,z=v.z,L=x>=0;let w=[[0,1]];
  if(y<.88&&z<.35){const h=sst(.88,.70,y),kn=sst(.52,.38,y),hb=L?1:3;w=[[0,1-h],[hb,h*(1-kn)],[hb+1,h*kn]]}
  else if(y>.95&&y<1.47&&((Math.abs(x)>.2&&z>.12)||Math.abs(x)>.31)){const s=sst(1.47,1.32,y)*sst(.18,.26,Math.abs(x)),el=sst(.33,.43,z),sb=L?5:7;w=[[0,1-s],[sb,s*(1-el)],[sb+1,s*el]]}
  w=w.filter(q=>q[1]>1e-4);const tot=w.reduce((a,q)=>a+q[1],0)||1;for(let k=0;k<4;k++){const q=w[k];SI[i*4+k]=q?q[0]:0;SW[i*4+k]=q?q[1]/tot:0}}
 const geo=g.clone();geo.setAttribute("skinIndex",new THREE.Uint16BufferAttribute(SI,4));geo.setAttribute("skinWeight",new THREE.Float32BufferAttribute(SW,4));
 const mat=mesh.material.clone();mat.skinning=true;const sk=new THREE.SkinnedMesh(geo,mat);sk.position.copy(mesh.position);sk.quaternion.copy(mesh.quaternion);sk.scale.copy(mesh.scale);sk.frustumCulled=false;
 mesh.parent.add(sk);mesh.parent.remove(mesh);root.updateMatrixWorld(true);const skel=new THREE.Skeleton(bones);sk.bind(skel);
 const B={};bones.forEach(b=>{B[b.name]=b;b.userData.q0=b.quaternion.clone();b.userData.p0=b.position.clone()});return B}
// one frame of the walk: phase from the distance walked (a stride is about 1.4 m at suit pace), capped at a real cadence when the sim runs fast
const _eB=new THREE.Euler(),_qq=new THREE.Quaternion();
function boneRot(b,x,y,z){_qq.setFromEuler(_eB.set(x,y,z));b.quaternion.copy(b.userData.q0).multiply(_qq)}
function buddyWalk(B,moved,dt){const st=BUD.st||(BUD.st={ph:0,amp:0,t:0});st.t+=dt;
 const dph=Math.min(moved/1.4*2*Math.PI,dt*2*Math.PI*.95);st.ph+=dph;const target=moved>.002?1:0;st.amp+=(target-st.amp)*Math.min(1,dt*3);
 const a=st.amp,p=st.ph,breath=Math.sin(st.t*2*Math.PI*.25)*(1-a);
 // legs: hip swing about 20 deg each way; the knee bends most while the leg swings forward, about 35 deg
 [["hipL","kneeL",0],["hipR","kneeR",Math.PI]].forEach(([h,k,o])=>{const s=Math.sin(p+o),swingFwd=Math.max(0,Math.cos(p+o));boneRot(B[h],-.34*s*a,0,0);boneRot(B[k],(.12+.5*swingFwd*swingFwd)*a,0,0)});
 // arms swing opposite to the legs, elbows flex a little on the back swing
 [["shL","elL",Math.PI],["shR","elR",0]].forEach(([sh,el,o])=>{const s=Math.sin(p+o);boneRot(B[sh],-.22*s*a+.02*breath,0,0);boneRot(B[el],(.08+.1*Math.max(0,-s))*a,0,0)});
 // pelvis bob (lowest at heel strike), a little torso roll, breathing when standing
 const R=B.root;R.position.copy(R.userData.p0);R.position.y+=(Math.abs(Math.cos(p))*.035-.02)*a+.003*breath;boneRot(R,.04*a,.05*Math.sin(p)*a,.025*Math.sin(p)*a)}


// ---- contact shadow under the buddy (the helmet view has no real shadows): a soft dark patch stretched away from the sun,
// longer when the sun is low, fainter in a dust storm (diffuse light) and gone at night.
let BSH=null;
function buddyShadow(x,y,z){if(!BSH){const c=document.createElement("canvas");c.width=c.height=128;const g=c.getContext("2d"),rg=g.createRadialGradient(64,64,4,64,64,62);
  rg.addColorStop(0,"rgba(0,0,0,.72)");rg.addColorStop(.55,"rgba(0,0,0,.34)");rg.addColorStop(1,"rgba(0,0,0,0)");g.fillStyle=rg;g.fillRect(0,0,128,128);
  BSH=new THREE.Mesh(new THREE.PlaneGeometry(1,1),new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(c),transparent:true,depthWrite:false,fog:true,polygonOffset:true,polygonOffsetFactor:-2}));
  BSH.rotation.x=-Math.PI/2;BSH.renderOrder=1;POV.scene.add(BSH)}
 const S=BUD.sun,el=S?S.el:40,day=Math.min(1,Math.max(0,(el+2)/8)),storm=BUD.storm||0;BSH.visible=!!HUD.on&&day>.02;if(!BSH.visible)return;
 const sv=S?S.v:{x:0,y:1,z:0},h=Math.hypot(sv.x,sv.z)||1,len=Math.min(4.5,.9/Math.tan(Math.max(8,el)*D2R)),ax=-sv.x/h,az=-sv.z/h;
 BSH.position.set(x+ax*len*.45,y+.03,z+az*len*.45);BSH.scale.set(.85,1,1);BSH.scale.y=.85+len;BSH.rotation.set(-Math.PI/2,0,Math.atan2(ax,az));
 BSH.material.opacity=day*(1-.8*storm)}

// ---- rocks the buddy must deal with. Rocks are placed from a hash of 5 m grid cells (see povRocks), so the same rock can be
// recomputed anywhere without storing it. Radius ~1.3 x size; a rock's top is about 1.15 x size above the ground.
function rocksNear(x,z,r){const C=5,out=[];for(let gx=Math.floor((x-r)/C);gx<=Math.floor((x+r)/C);gx++)for(let gz=Math.floor((z-r)/C);gz<=Math.floor((z+r)/C);gz++){
  const h=hsh(gx*.731,gz*1.37);if(h>.42)continue;const px=(gx+hsh(gx,gz*2.1))*C,pz=(gz+hsh(gx*3.3,gz))*C;
  if(POV.habP&&Math.hypot(px-POV.habP.x,pz-POV.habP.z)<26)continue;const sz=.08+.5*Math.pow(hsh(gx*9.1,gz*4.7),6)+.12*h;
  if(Math.hypot(px-x,pz-z)<r+sz*1.6)out.push({x:px,z:pz,sz,rad:sz*1.3*(1+hsh(gx,gz*9)*.3),top:groundY(px,pz)+sz*1.15})}return out}
// the ground a foot lands on: the terrain, or the top of a pebble if the foot comes down on one (he steps onto it, not through it)
function footGround(x,z){let g=groundY(x,z);for(const k of rocksNear(x,z,.6))if(k.sz<.2&&Math.hypot(k.x-x,k.z-z)<k.rad*.8)g=Math.max(g,k.top-.02);return g}
// steering: look 4 m ahead on his line; if a rock bigger than a pebble is in the way, step sideways just enough to pass it
function buddyDodge(x,z,fx,fz,dt){let want=0;const rx=-fz,rz=fx;
 for(const k of rocksNear(x+fx*3,z+fz*3,4.5)){if(k.sz<.2)continue;const ax=(k.x-x)*fx+(k.z-z)*fz,lt=(k.x-x)*rx+(k.z-z)*rz;if(ax<-1||ax>6)continue;
  const clear=k.rad+.55;if(Math.abs(lt)<clear){const sh=(lt>=0?-1:1)*(clear-Math.abs(lt))+.0;if(Math.abs(sh)>Math.abs(want))want=sh}}
 // ease in by distance walked (about 1.2 m to fully side-step), so it works at any playback speed
 want=Math.max(-2.5,Math.min(2.5,want));const k=Math.min(1,Math.max(dt*.8,(BUD.lastMoved||0)/1.2));BUD.dodge=(BUD.dodge||0)+(want-(BUD.dodge||0))*k;return BUD.dodge}
// ===== EVA buddy motion, Mars edition (Dec 2026) =====
// Gait from dynamic similarity (Alexander's rule for walking animals): stride = 2.3 x hip height x (v^2 / (g x hip height))^0.3.
// In Mars gravity (3.71 m/s^2) that makes strides about a third longer and steps about a quarter slower than on Earth at the same speed.
// Hip swing and the rise and fall of the body follow from the stride. A normal walk (not a lope) fits suited walking speeds on Mars:
// the walk-to-run switch comes at a Froude number near 0.5, about 4.6 km/h here, above a suit pace of 2.5-3 km/h.
// Feet: two-bone leg IK. A foot on the ground stays planted (no sliding) and lands on the real terrain height, slopes included;
// the swinging foot arcs to the next footprint. When fast-forwarding, feet are placed under the hips instead.
// Gestures: at a stop he turns to you and points at the ground near the point; at the finish he waves;
// when the radio drops he turns to you and taps his helmet (the usual hand signal for comm trouble).
const GM=3.71,HIP=.78,THIGH=.338,SHIN=.333,ANK=.11;
const _vA=new THREE.Vector3(),_vB=new THREE.Vector3();
function marsStride(v){if(v<.05)return 1.1;return 2.3*HIP*Math.pow(v*v/(GM*HIP),.3)}
function legIK(B,hipName,kneeName,H,T){ // H, T in model frame; solve in the sagittal (y-z) plane
 const dy=T.y-H.y,dz=T.z-H.z;let d=Math.hypot(dy,dz);d=Math.min(THIGH+SHIN-.002,Math.max(.12,d));
 const al=Math.atan2(dz,-dy),be=Math.acos(Math.min(1,Math.max(-1,(THIGH*THIGH+d*d-SHIN*SHIN)/(2*THIGH*d)))),ga=Math.acos(Math.min(1,Math.max(-1,(THIGH*THIGH+SHIN*SHIN-d*d)/(2*THIGH*SHIN))));
 boneRot(B[hipName],-(al+be),0,0);boneRot(B[kneeName],Math.PI-ga,0,0)}
// Real human walking from motion capture: one average stride (10 strides, CMU Graphics Lab Motion Capture Database,
// subjects 07 and 35, free for all uses), measured from joint positions and stored as 100 samples per stride
// starting at left heel strike (models/walk-cmu.json). Used for the swinging foot's path, arm swing, elbow bend,
// pelvis twist, roll and bob; timing is stretched to the Mars stride above and stance feet stay planted.
const mcAt=(arr,ph)=>{const x=((ph%1)+1)%1*100,i=Math.floor(x),f=x-i;return arr[i%100]*(1-f)+arr[(i+1)%100]*f};
const mcMean=arr=>arr.reduce((a,b)=>a+b,0)/arr.length;
function buddyAnimate(B,o,bp,x,y,z,moved,dt){const st=BUD.st||(BUD.st={ph:0,amp:0,t:0,feet:[{},{}],g:{pt:0,wave:0,tap:0}});st.t+=dt;
 const me=POV.cam.position,lost=!!(POV.el&&POV.el.querySelector(".pv-com.lost"));
 // ---- gestures and which way to face
 const G=st.g,ease=(k,on)=>G[k]+=((on?1:0)-G[k])*Math.min(1,dt*2.5);
 const still=st.amp<.25;ease("tap",lost);ease("pt",!lost&&still&&bp.atStop);ease("wave",!lost&&still&&bp.atEnd);
 const toMe=(Math.atan2(me.x-x,-(me.z-z))/D2R+360)%360,face=Math.max(G.tap,G.pt,G.wave)>.3?toMe:bp.yaw;
 BUD.yaw=BUD.yaw==null?face:(BUD.yaw+angDiff(BUD.yaw,face)*Math.min(1,dt*2.4)+360)%360;const yr=BUD.yaw*D2R;
 // ---- gait timing from Mars gravity
 const v=Math.max(bp.v,.0),lam=marsStride(v||.8),fast=moved>lam*.35;
 // steps follow the distance actually walked; only when fast-forwarding (feet not planted) is the step rate capped at a real cadence
 const dph=fast?Math.min(moved/lam,dt*(v||.8)/lam*1.05):moved/lam;st.ph=(st.ph+dph)%1;st.amp+=((moved>.002?1:0)-st.amp)*Math.min(1,dt*3);
 const a=st.amp,thSw=Math.atan(lam/4/HIP),bob=HIP*(1-Math.cos(thSw)),breath=Math.sin(st.t*2*Math.PI*.25)*(1-a);
 // body height: lowest at heel strike, highest at mid-stance; lowered further if a foot must reach down a slope
 const fwdX=Math.sin(yr),fwdZ=-Math.cos(yr),rgX=Math.cos(yr),rgZ=Math.sin(yr);
 const gL=groundY(x-rgX*.17,z-rgZ*.17),gR=groundY(x+rgX*.17,z+rgZ*.17),drop=Math.max(0,y-Math.min(gL,gR)-.06);
 o.position.set(x,y-Math.min(.18,drop)*.8,z);o.rotation.set(0,Math.PI-yr,0);
 o.updateMatrixWorld(true);
 // ---- feet: planted in stance (62% of the stride), arcing in swing. Pass 1 finds each foot's target on the ground.
 const TG=[];
 const MC=BUD.MC,SF=MC?MC.stanceFrac:.62,Lr=THIGH+SHIN,kf=MC?(lam/Lr)/MC.earth.strideOverLeg:1;
 [0,1].forEach(i=>{const f=st.feet[i],phi=(st.ph+(i?.5:0))%1,stance=phi<SF;let T;
  if(fast||a<.05||!f.P){ // standing or fast-forward: foot under the hip, a gentle cycle when moving
   const swing=Math.sin(Math.PI*2*(st.ph+(i?.5:0)))*.31*lam*a;const wx=x+fwdX*swing+(i?rgX:-rgX)*.15,wz=z+fwdZ*swing+(i?rgZ:-rgZ)*.15;
   f.P=new THREE.Vector3(wx,groundY(wx,wz),wz);f.st=stance;T=f.P.clone()}
  else{
   if(stance&&!f.st){f.P=f.land?f.land.clone():f.P}  // touchdown: plant here
   if(!stance&&f.st){f.lift=f.P.clone()}             // lift-off
   f.st=stance;
   // safety: a planted foot that ends up out of reach (a jump in time, a sharp turn) is lifted and placed again
   if(stance&&Math.hypot(f.P.x-x,f.P.z-z)>(THIGH+SHIN)*.9){f.P=new THREE.Vector3(x+(i?rgX:-rgX)*.15,0,z+(i?rgZ:-rgZ)*.15);f.P.y=groundY(f.P.x,f.P.z)}
   if(stance)T=f.P.clone();
   else{const u=(phi-SF)/(1-SF),rem=(1-phi)*lam+(SF/2)*lam,lx=x+fwdX*rem+(i?rgX:-rgX)*.15,lz=z+fwdZ*rem+(i?rgZ:-rgZ)*.15;
    f.land=new THREE.Vector3(lx,footGround(lx,lz),lz);const s0=f.lift||f.P,k=u*u*(3-2*u);
    T=s0.clone().lerp(f.land,k);T.y+=Math.sin(Math.PI*u)*.09;   // synthetic arc (fallback): about 9 cm of toe clearance
    if(MC){ // recorded ankle path relative to the hip, scaled to this leg and the Mars stride, settling onto the footprint at the end
     const sd=i?"R":"L",hp=o.localToWorld(_vB.copy(B.root.userData.p0).add(B[i?"hipR":"hipL"].position)),af=mcAt(MC["ankF"+sd],phi)*Lr*kf,au=mcAt(MC["ankU"+sd],phi)*Lr;
     const mx=hp.x+fwdX*af+(i?rgX:-rgX)*.05,mz=hp.z+fwdZ*af+(i?rgZ:-rgZ)*.05,my=Math.max(footGround(mx,mz),hp.y+au-ANK);
     const w=u<.7?1:1-sst(.7,1,u);T=new THREE.Vector3(mx,my,mz).lerp(T,1-w)}}}
  T.y+=ANK;TG.push(o.worldToLocal(T))});
 // Pass 2: the pelvis sinks just enough for both legs to reach (lowest when the feet are far apart, as in a real walk)
 const R=B.root,reach=(THIGH+SHIN)*.985;let need=0;
 [0,1].forEach(i=>{const hp=_vB.copy(R.userData.p0).add(B[i?"hipR":"hipL"].position),T=TG[i],hz=T.z-hp.z,avail=Math.sqrt(Math.max(0,reach*reach-hz*hz));need=Math.max(need,(hp.y-T.y)-avail)});
 R.position.copy(R.userData.p0);R.position.y-=Math.max(0,need);R.position.y+=.003*breath;
 if(MC){R.position.y+=mcAt(MC.pelY,st.ph)*Lr*a*.6;boneRot(R,.03*a,mcAt(MC.yaw,st.ph)*a*kf,-mcAt(MC.roll,st.ph)*a*.8)}
 else boneRot(R,.03*a,(.05*Math.sin(st.ph*Math.PI*2)*a),.02*Math.sin(st.ph*Math.PI*2)*a);
 o.updateMatrixWorld(true);
 // Pass 3: solve each leg in the body's untwisted frame (the pelvis twists and rolls as in the recording), then cancel the
 // pelvis rotation at the hip so a planted foot does not get dragged by the twist
 const qInv=R.quaternion.clone().invert();
 [0,1].forEach(i=>{const hb=B[i?"hipR":"hipL"],H=_vA.copy(hb.position).applyQuaternion(R.quaternion).add(R.position),T=TG[i];
  const dy=T.y-H.y,dz=T.z-H.z;let d=Math.hypot(dy,dz);d=Math.min(THIGH+SHIN-.002,Math.max(.12,d));
  const al=Math.atan2(dz,-dy),be=Math.acos(Math.min(1,Math.max(-1,(THIGH*THIGH+d*d-SHIN*SHIN)/(2*THIGH*d)))),ga=Math.acos(Math.min(1,Math.max(-1,(THIGH*THIGH+SHIN*SHIN-d*d)/(2*THIGH*SHIN))));
  _qq.setFromEuler(_eB.set(-(al+be),0,0));hb.quaternion.copy(hb.userData.q0).multiply(qInv).multiply(_qq);boneRot(B[i?"kneeR":"kneeL"],Math.PI-ga,0,0)});
 // ---- arms: swing opposite the legs (scaled to the stride), then gestures on top
 const swA=thSw*.75;[["shL","elL",.5,1],["shR","elR",0,-1]].forEach(([sh,el,o2,sd])=>{const s=Math.sin(Math.PI*2*(st.ph+o2));
  let ax=-swA*s*a+.02*breath,ae=(.08+.1*Math.max(0,-s))*a,az=0;
  if(MC){const sd2=sh==="shL"?"L":"R",A=MC["sh"+sd2],E=MC["el"+sd2];ax=-(mcAt(A,st.ph)-mcMean(A))*a*Math.max(.8,kf)*1.2+.02*breath;ae=-(mcAt(E,st.ph)-mcMean(E))*a+.06*a}
  if(sd<0){ // right arm does the gestures
   const pt=G.pt,wv=G.wave,tp=G.tap,wag=Math.sin(st.t*7);
   ax=ax*(1-pt)+(-.35)*pt;ae=ae*(1-pt)+(-.15)*pt;                                   // point at the ground near the stop
   ax=ax*(1-wv)+(-2.3)*wv;az=az*(1-wv)+(-.35)*wv;ae=ae*(1-wv)+(.35+.35*wag)*wv;       // wave
   ax=ax*(1-tp)+(-1.9)*tp;az=az*(1-tp)+(-.55)*tp;ae=ae*(1-tp)+(1.45+.12*Math.max(0,wag))*tp} // tap the helmet
  boneRot(B[sh],ax,0,az);boneRot(B[el],ae,0,0)})}
// ---- helmet sound (off until the user turns it on): breathing, suit fan, thin muffled wind, radio static when the link drops.
// Mars air is about 1% as thick as Earth's, so outside sound is faint and loses its highs (as Perseverance's microphones recorded).
const SND={ctx:null,on:false,g:{}};
function sndStart(){try{const C=SND.ctx||(SND.ctx=new (window.AudioContext||window.webkitAudioContext)());C.resume();if(SND.g.master){SND.g.master.gain.setTargetAtTime(.9,C.currentTime,.2);SND.on=true;return}
 const buf=C.createBuffer(1,C.sampleRate*2,C.sampleRate),d=buf.getChannelData(0);let b=0;for(let i=0;i<d.length;i++){const w=Math.random()*2-1;b=.97*b+.03*w;d[i]=w*.6+b*3}
 const noise=()=>{const n=C.createBufferSource();n.buffer=buf;n.loop=true;n.start();return n};
 const master=C.createGain();master.gain.value=0;master.connect(C.destination);master.gain.setTargetAtTime(.9,C.currentTime,.3);
 const bf=C.createBiquadFilter();bf.type="bandpass";bf.frequency.value=650;bf.Q.value=.7;const bg=C.createGain();bg.gain.value=0;noise().connect(bf).connect(bg).connect(master);
 const fan=C.createOscillator();fan.type="sawtooth";fan.frequency.value=118;const ff=C.createBiquadFilter();ff.type="lowpass";ff.frequency.value=320;const fg=C.createGain();fg.gain.value=.018;fan.connect(ff).connect(fg).connect(master);fan.start();
 const fn=C.createBiquadFilter();fn.type="lowpass";fn.frequency.value=900;const fng=C.createGain();fng.gain.value=.03;noise().connect(fn).connect(fng).connect(master);
 const wf=C.createBiquadFilter();wf.type="lowpass";wf.frequency.value=180;const wg=C.createGain();wg.gain.value=.04;noise().connect(wf).connect(wg).connect(master);
 const hp=C.createBiquadFilter();hp.type="highpass";hp.frequency.value=2200;const rg=C.createGain();rg.gain.value=0;noise().connect(hp).connect(rg).connect(master);
 SND.g={master,bg,wg,rg,fg};SND.on=true}catch(e){SND.on=false}}
function sndStop(){if(SND.ctx&&SND.g.master)SND.g.master.gain.setTargetAtTime(0,SND.ctx.currentTime,.15);SND.on=false}
function povSound(st,day){if(!SND.on||!SND.ctx)return;const C=SND.ctx,t=C.currentTime,G=SND.g;
 const br=.5+.5*Math.sin(t*2*Math.PI*.27),fast=POV.scn==="leak"?1.7:1;G.bg.gain.setTargetAtTime(.10*Math.pow(Math.max(0,Math.sin(t*2*Math.PI*.27*fast)),2),t,.05);
 G.wg.gain.setTargetAtTime(.035+.22*st,t,.4);const lost=POV.el&&POV.el.querySelector(".pv-com.lost");G.rg.gain.setTargetAtTime(lost?.05+.04*Math.random():0,t,.05)}
setInterval(()=>{if(SND.on&&!HUD.on)sndStop()},600);
// ---- dust (everyday haze, thicker in a storm)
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
  <button type="button" class="pv-snd" aria-pressed="false">Sound</button><button type="button" class="pv-map">Map</button><button type="button" class="pv-x" aria-label="Leave helmet view">Exit</button></div>
 <div class="pv-real" hidden><b>What is real here</b><p>Ground shape: real elevation data (the same used to plan the route). Ground colour: tinted from the NASA Viking colour mosaic. Sun position: computed for the planned date and time, drawn at its real size from Mars (0.35° across, about two-thirds of what we see from Earth). Moons: Phobos and Deimos at their real orbit sizes and speeds, lit by the real sun so their phases are right, and dark when they pass into Mars's shadow. Each is drawn at least about twice its real size so it shows on screen. Where each is along its orbit is a guess, not an ephemeris. Mini-map: the real map.</p><p>Your arms and gloves, and your EVA buddy walking a few metres ahead (EVAs are done in pairs): NASA's Z2 planetary spacesuit prototype, a real NASA 3D model. The arms are cut from it at the elbow and raised into view. Your buddy has a skeleton we added: his stride and step rate follow Mars gravity, his feet stay planted and land on the real terrain (or step onto pebbles), he steps around bigger rocks, his leg, arm and hip motion comes from real human motion capture (CMU Graphics Lab Motion Capture Database), and he gestures (points at a stop, waves at the finish, taps his helmet if the radio drops). The capture is of ordinary walking on Earth, re-timed for Mars gravity; it is not a recording of a suited astronaut. Decorative: everyday dust haze, afternoon dust devils (common on Mars, but not placed from data) and the sound (breathing, suit fan, thin muffled wind, radio static when the link drops).</p>
  <p>Readouts: simulated from the planner's model (oxygen, water, battery, suit time). Suit pressure: NASA EMU operating pressure, 29.6 kPa (4.3 psi). CO₂ and heart rate: illustrative only (SIM).</p>
  <p>Decorative, not data: small rocks, fine ground texture, the habitat, the gloves, storm dust.</p></div>
 <div class="pv-hint" aria-hidden="true">Drag to look around</div>`;
 (document.querySelector(".atlas")||document.body).appendChild(el);POV.el=el;POV.tape=el.querySelector(".pv-tape");
 el.querySelector(".pv-x").onclick=()=>{sndStop();hudSet(false)};
 el.querySelector(".pv-snd").onclick=e=>{const b=e.currentTarget;if(SND.on){sndStop();b.setAttribute("aria-pressed","false");b.textContent="Sound"}else{sndStart();b.setAttribute("aria-pressed","true");b.textContent="Sound on"}};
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
 povMoons(P.lat,P.lon,povMs(P.lon,hr));povDevils(dt,a,gy,hr,S.el,st);BUD.sun=S;BUD.storm=st;povBuddy(a,dt);povSound(st,day);
 const D=POV.dust;D.material.opacity=Math.max(.10*day,st*.75);{const wv=.25+st;const p=D.geometry.attributes.position;for(let i=0;i<p.count;i++){let x=p.getX(i)+dt*(18+6*Math.sin(i))*wv,y=p.getY(i)-dt*.5*wv,z=p.getZ(i)+dt*4*wv;if(x>80)x-=160;if(y<0)y+=40;if(z>80)z-=160;p.setXYZ(i,x,y,z)}p.needsUpdate=true;D.position.set(a.x,gy-2,a.z)}
 // draw: world, then gloves on top
 renderer.setScissorTest(false);renderer.setViewport(0,0,Wd,Ht);renderer.setClearColor(0x000000,1);
 const enc=renderer.outputEncoding;renderer.outputEncoding=THREE.sRGBEncoding;if(!POV.lin){POV.lin=1;[POV.scene,POV.ov].forEach(o=>o.traverse(m=>{const mt=m.material;if(mt&&mt.color&&!mt.isShaderMaterial&&!mt._lin){mt._lin=1;mt.color.convertSRGBToLinear();if(mt.emissive)mt.emissive.convertSRGBToLinear()}}))}
 SKY.position.copy(POV.cam.position);const tmO=renderer.toneMapping;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=.92;_renderHud(POV.scene,POV.cam);
 renderer.clearDepth();POV.ovCam.aspect=Wd/Ht;POV.ovCam.updateProjectionMatrix();const ph=Wd<=760,sw=Math.sin(POV.bob*.5)*.012*POV.bobA;
 POV.ovCam.fov=POV.cam.fov;POV.ovCam.updateProjectionMatrix();POV.hL.visible=POV.hR.visible=!ph;const G=POV.gp;povHands(G,sw,by,dt);
 POV.ovSun.intensity=.3+.7*day*(1-.6*st);const ac=renderer.autoClear;renderer.autoClear=false;_renderHud(POV.ov,POV.ovCam);renderer.autoClear=ac;renderer.outputEncoding=enc;renderer.toneMapping=tmO;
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

// </pov>
window._hud={state:HUD,set:hudSet,pose:()=>hudPose()};
window._atlasAPI={ti:(la,lo)=>gridAt(TI,la,lo),dci:(la,lo)=>gridAt(DCI,la,lo),gridsReady:()=>gridsReady,marsTime,ltst,sunElev,dayLen,rems:()=>REMS,era:d=>ERA(d),
 nearMinerals:(la,lo,km)=>MIN.length?nearMinerals(la,lo,km):null,minName:k=>MINNAME[k]||k,ovInfo:o=>OVINFO[o]||null,panels:PANELS,
 analyze:(safe,rm)=>analyze(safe,rm),range:()=>rangeR(),routeName:k=>RNAME[k],W,geo:c=>{if(!GEO)return null;const j=GEO.codes.indexOf(c);return j<0?null:{interp:GEO.interp?GEO.interp[j]:null,group:GEO.group?GEO.group[j]:null}},wpName:(p,k)=>wpName(p,k),openWalk:()=>{if($("walk").hidden)$("btn-walk").click()}};
})();
