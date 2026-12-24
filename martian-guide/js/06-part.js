const dec=(s,T)=>{const b=Uint8Array.from(atob(s),c=>c.charCodeAt(0));return new T(b.buffer)};
const EL=dec(F_ELEV,Int16Array),ICE=dec(F_ICE,Int8Array),SLOPE=dec(F_SLOPE,Uint8Array),VAR=dec(F_VAR,Uint8Array);
const CW=720,CH=360,N=CW*CH,R=3389.5,clamp=x=>Math.min(1,Math.max(0,x));
const KEYS=["water","landing","flat","sun","variety"],NAMES={water:"Water ice",landing:"Thick air",flat:"Flat ground",sun:"Sunlight",variety:"Terrain variety"};
const sunMax=Math.max(...SUN),sunMin=SUN[180]*.45;
const f={water:new Float32Array(N),landing:new Float32Array(N),flat:new Float32Array(N),sun:new Float32Array(N),variety:new Float32Array(N)};
for(let i=0;i<N;i++){const r=Math.floor(i/CW);f.water[i]=ICE[i]===-128?-1:clamp(ICE[i]/80);f.landing[i]=clamp((2000-EL[i])/4000);f.flat[i]=clamp((2-SLOPE[i]/50)/1.7);f.sun[i]=clamp((SUN[r]-sunMin)/(sunMax-sunMin));f.variety[i]=clamp(VAR[i]*10/800)}
// Ice beyond SWIM's 60°N-60°S coverage: Mars Odyssey Neutron Spectrometer (PDS ODY-M-GRS-5-AND v2, corrected epithermal counts,
// averaged over local-summer seasons of Mars Years 26-33). Fewer epithermal neutrons = more hydrogen. Turned into a hydrogen index
// (0 = as dry as typical mid-latitudes, 1 = as hydrogen-rich as the polar caps), then matched to the SWIM scale where both overlap (47.5-57.5°).
const POLAR_ICE=[1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,.98,.94,.91,.90,.91,.90,.93,.94,.98,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,.97,.92,.86,.83,.82,.81,.80,.82,.85,.89,.91,.98,1,1,1,.99,.99,.99,1,.99,.97,.94,.93,.91,.90,.90,.88,.86,.86,.87,.85,.87,.87,.90,.93,.94,.95,.97,.97,.97,.97,.98,.99,1,1,1,1,.99,.99,.99,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,.95,.88,.82,.77,.72,.70,.70,.70,.70,.73,.75,.79,.87,.90,.94,.97,.84,.83,.81,.78,.75,.72,.70,.69,.69,.65,.64,.64,.61,.62,.61,.59,.58,.60,.63,.69,.73,.74,.77,.77,.80,.82,.84,.88,.89,.88,.88,.87,.85,.84,.83,.84,.86,.91,.94,.98,1,1,1,1,1,1,1,1,1,1,1,1,1,.99,.93,.84,.78,.72,.66,.60,.54,.50,.46,.48,.50,.53,.59,.64,.70,.74,.78,.81,.65,.65,.63,.57,.53,.50,.48,.46,.45,.41,.40,.40,.40,.40,.40,.40,.40,.40,.40,.42,.48,.51,.53,.59,.62,.69,.74,.79,.81,.81,.77,.74,.71,.69,.67,.69,.73,.78,.83,.88,.92,.93,.96,.94,.94,.94,.92,.90,.90,.90,.89,.89,.86,.83,.74,.66,.58,.53,.49,.43,.40,.40,.40,.40,.40,.40,.42,.47,.53,.58,.62,.64,.54,.55,.54,.50,.47,.46,.41,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.43,.50,.58,.64,.71,.76,.75,.72,.66,.62,.58,.55,.59,.61,.68,.74,.79,.83,.84,.84,.81,.80,.76,.69,.67,.67,.68,.68,.68,.67,.64,.60,.55,.47,.41,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.43,.48,.52,.52,.51,.53,.54,.53,.52,.51,.48,.44,.41,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.47,.51,.57,.63,.66,.67,.63,.60,.56,.48,.47,.52,.56,.62,.67,.73,.78,.78,.76,.73,.68,.60,.54,.54,.59,.61,.59,.57,.54,.54,.55,.53,.48,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.42,.45,.49,.51,.57,.59,.61,.61,.59,.58,.56,.52,.48,.43,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.42,.46,.50,.51,.54,.56,.57,.55,.54,.50,.42,.41,.45,.50,.55,.61,.67,.71,.73,.70,.65,.60,.52,.46,.49,.55,.58,.56,.51,.47,.48,.50,.51,.46,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.44,.47,.51,.53,.55,.62,.65,.65,.68,.65,.65,.60,.57,.52,.45,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.41,.43,.46,.47,.47,.49,.50,.52,.54,.54,.53,.51,.47,.41,.41,.44,.46,.48,.50,.55,.58,.61,.62,.62,.58,.50,.42,.40,.44,.48,.46,.43,.43,.42,.44,.42,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.48,.52,.58,.60,.62,.63,.65,.67,.69,.69,.66,.64,.61,.57,.52,.46,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.41,.46,.47,.48,.49,.53,.57,.58,.58,.52,.47,.44,.40,.40,.42,.41,.40,.40,.42,.44,.47,.55,.59,.54,.44,.40,.40,.40,.40,.40,.40,.40,.42,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.44,.54,.60,.63,.63,.64,.66,.69,.68,.69,.68,.68,.66,.64,.60,.53,.43,.40,.40,.40,.40,.40,.40,.40,.40,.40,.41,.46,.47,.48,.50,.53,.57,.56,.53,.49,.43,.40,.40,.40,.42,.40,.40,.40,.41,.40,.40,.52,.58,.49,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.54,.59,.62,.63,.64,.68,.69,.69,.69,.68,.70,.70,.68,.64,.56,.44,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.43,.48,.49,.50,.53,.51,.50,.47,.43,.40,.40,.40,.40,.40,.40,.40,.47,.49,.46,.44,.51,.55,.44,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.48,.54,.59,.62,.64,.68,.73,.74,.73,.73,.72,.71,.69,.68,.60,.48,.40,.40,.44,.40,.40,.40,.40,.40,.40,.40,.40,.43,.50,.54,.53,.47,.40,.40,.40,.40,.40,.40,.40,.40,.40,.44,.51,.56,.54,.48,.52,.55,.48,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.49,.58,.63,.68,.70,.73,.76,.74,.75,.73,.69,.68,.65,.59,.48,.41,.41,.46,.40,.40,.40,.40,.40,.40,.40,.40,.42,.47,.53,.51,.43,.40,.40,.40,.40,.40,.40,.40,.40,.40,.46,.52,.59,.59,.54,.57,.58,.53,.47,.45,.42,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.41,.42,.40,.40,.40,.40,.40,.40,.45,.61,.66,.69,.68,.70,.72,.75,.75,.72,.69,.64,.63,.57,.49,.41,.41,.43,.42,.40,.40,.40,.40,.40,.40,.43,.49,.49,.51,.48,.42,.40,.40,.40,.40,.40,.40,.40,.40,.50,.55,.52,.56,.57,.57,.58,.58,.54,.50,.46,.43,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.45,.44,.40,.40,.40,.40,.40,.45,.60,.67,.68,.69,.68,.74,.77,.77,.74,.70,.66,.62,.58,.54,.47,.45,.44,.44,.42,.40,.41,.40,.44,.47,.48,.52,.56,.56,.53,.55,.59,.57,.47,.40,.40,.40,.48,.62,.69,.65,.63,.61,.59,.60,.59,.58,.54,.51,.47,.42,.40,.40,.40,.40,.40,.40,.40,.40,.41,.42,.40,.40,.40,.40,.41,.45,.41,.40,.40,.42,.46,.50,.61,.66,.66,.68,.71,.73,.76,.75,.71,.68,.64,.60,.52,.49,.47,.44,.42,.40,.40,.40,.40,.41,.45,.51,.51,.51,.53,.55,.57,.61,.65,.64,.57,.48,.49,.54,.63,.74,.75,.73,.73,.69,.64,.62,.62,.57,.53,.49,.42,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.41,.45,.51,.59,.63,.66,.71,.74,.75,.73,.71,.68,.65,.61,.55,.42,.40,.40,.40,.40,.40,.40,.40,.40,.40,.45,.50,.50,.48,.46,.48,.52,.58,.65,.63,.59,.58,.61,.66,.69,.74,.74,.74,.75,.75,.70,.66,.63,.59,.52,.44,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.45,.52,.58,.63,.64,.68,.71,.71,.67,.64,.61,.58,.51,.47,.41,.40,.40,.40,.40,.40,.44,.43,.40,.40,.40,.43,.47,.46,.42,.41,.44,.50,.56,.58,.58,.60,.64,.68,.71,.73,.71,.69,.68,.70,.70,.67,.64,.59,.51,.42,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.47,.49,.53,.58,.59,.62,.65,.64,.56,.52,.51,.48,.42,.40,.40,.40,.40,.40,.40,.40,.45,.45,.45,.40,.40,.40,.40,.40,.40,.40,.40,.44,.49,.47,.48,.55,.61,.66,.69,.67,.62,.60,.57,.61,.62,.63,.60,.56,.48,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.47,.50,.51,.55,.57,.58,.58,.56,.51,.45,.42,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.41,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.46,.54,.62,.63,.59,.55,.52,.51,.51,.53,.51,.52,.49,.43,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.46,.52,.55,.56,.50,.49,.49,.48,.45,.43,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.43,.49,.49,.50,.47,.48,.45,.45,.43,.41,.40,.41,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.43,.49,.52,.52,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.41,.40,.40,.40,.40,.40,.40,.40,.40,.40,.41,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.43,.42,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.42,.42,.40,.40,.40,.40,.40,.40,.40,.48,.48,.49,.46,.46,.44,.43,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.47,.54,.58,.58,.55,.52,.49,.48,.53,.62,.68,.71,.69,.64,.62,.60,.57,.52,.46,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.49,.62,.71,.78,.81,.81,.82,.82,.81,.85,.90,.93,.97,.97,.93,.91,.85,.80,.75,.69,.64,.58,.56,.53,.52,.51,.47,.42,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.40,.41,.40,.40,.40,.45,.53,.59,.66,.75,.85,.91,.95,1,1,1,1,1,1,1,1,1,1,1,1,1,.99,.94,.90,.86,.87,.85,.83,.80,.78,.76,.71,.70,.69,.71,.72,.70,.71,.66,.63,.59,.58,.54,.51,.49,.49,.48,.54,.54,.53,.51,.51,.54,.60,.60,.61,.58,.58,.56,.60,.63,.65,.65,.66,.63,.59,.53,.46,.72,.73,.74,.80,.82,.85,.89,.90,.93,.98,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,.99,1,.99,.99,.99,.98,.98,.98,.97,.96,.95,.91,.89,.88,.87,.86,.89,.88,.88,.89,.88,.91,.92,.92,.94,.93,.94,.95,.93,.94,.95,.94,.94,.92,.89,.82,.77,.74,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,.99,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1];f.wsrc=new Uint8Array(N);
for(let i=0;i<N;i++){if(f.water[i]>=0)continue;const r=Math.floor(i/CW),c=i%CW,la=89.75-r*.5,lo=((-179.75+c*.5)%360+360)%360;
 const y=Math.min(35,Math.max(0,(87.5-la)/5)),x=(lo-2.5)/5,y0=Math.floor(y),y1=Math.min(35,y0+1),fy=y-y0,x0=((Math.floor(x)%72)+72)%72,x1=(x0+1)%72,fx=x-Math.floor(x),g=(a,b)=>POLAR_ICE[a*72+b];
 f.water[i]=clamp((g(y0,x0)*(1-fx)+g(y0,x1)*fx)*(1-fy)+(g(y1,x0)*(1-fx)+g(y1,x1)*fx)*fy);f.wsrc[i]=1}
const MISSIONS={base:{label:"First base",w:{water:40,landing:25,flat:20,sun:10,variety:5}},solar:{label:"Solar camp",w:{water:25,landing:20,flat:15,sun:35,variety:5}},science:{label:"Science",w:{water:30,landing:15,flat:10,sun:10,variety:35}}};
const REGIONS=[["Arcadia Planitia",46.7,-170],["Utopia Planitia",49.7,118],["Acidalia Planitia",46.7,-22],["Amazonis Planitia",24.8,-164],["Chryse Planitia",28.4,-40],["Isidis Planitia",12.9,87],["Elysium Planitia",3,155],["Deuteronilus Mensae",43.9,23.9],["Protonilus Mensae",43.9,49.4],["Hellas Planitia",-42.4,70.5],["Argyre Planitia",-49.7,-44],["Meridiani Planum",.2,-2.5],["Phlegra Montes",40.4,170],["Erebus Montes",35.7,-175]];
const MISSION_SITES=[["Perseverance",18.44,77.45],["Curiosity",-4.59,137.44],["InSight",4.502384,135.623447],["Opportunity",-1.9483,-5.52583],["Spirit",-14.571892,175.47848],["Viking 1",22.269,-47.951],["Viking 2",47.668,134.28],["Pathfinder",19.095,-33.253]];
const cellLat=i=>90-(Math.floor(i/CW)+.5)/2,cellLon=i=>-180+(i%CW+.5)/2,cellOf=(lat,lon)=>Math.min(CH-1,Math.max(0,Math.floor((90-lat)*2)))*CW+Math.min(CW-1,Math.floor((((lon+180)%360+360)%360)*2));
const dist=(a,o,b,p)=>{const r=Math.PI/180,h=Math.sin((b-a)*r/2)**2+Math.cos(a*r)*Math.cos(b*r)*Math.sin((p-o)*r/2)**2;return 2*R*Math.asin(Math.min(1,Math.sqrt(h)))};
const score=new Float32Array(N);let weights={...MISSIONS.base.w};
function compute(){const t=KEYS.reduce((s,k)=>s+weights[k],0)||1;const w=KEYS.map(k=>weights[k]/t);for(let i=0;i<N;i++){if(f.water[i]<0){score[i]=-1;continue}let s=0;for(let k=0;k<5;k++)s+=w[k]*Math.log(Math.max(.02,f[KEYS[k]][i]));score[i]=100*Math.exp(s)}}
function topSites(n){const idx=[];for(let i=0;i<N;i++)if(score[i]>=0)idx.push(i);idx.sort((a,b)=>score[b]-score[a]);const out=[];for(const i of idx){const a=cellLat(i),o=cellLon(i);if(out.every(p=>dist(a,o,p.lat,p.lon)>700)){out.push({i,lat:a,lon:o});if(out.length===n)break}}return out}
const nearestIce=(lat,lon)=>{let best=null,d=1e9;for(let i=0;i<N;i++)if(f.water[i]>=.6){const x=dist(lat,lon,cellLat(i),cellLon(i));if(x<d){d=x;best=i}}return best==null?null:{km:d,lat:cellLat(best),lon:cellLon(best)}};
const regionOf=(lat,lon)=>{let b=null,d=800;for(const r of REGIONS){const x=dist(lat,lon,r[1],r[2]);if(x<d){d=x;b=r[0]}}return b};
const $=id=>document.getElementById(id),fmtPt=(a,o)=>`${Math.abs(a).toFixed(1)}°${a>=0?"N":"S"}, ${Math.abs(o).toFixed(1)}°${o>=0?"E":"W"}`,n0=x=>Math.round(x).toLocaleString("en-US");
// ---------- constants and helpers (scoring code above defines $, EL, f, score, compute, topSites, nearestIce, dist, fmtPt, n0, KEYS, NAMES, MISSIONS, weights)
const RM=3389.5,D2R=Math.PI/180,MAXRANGE=6,FARMIN=.03,NEARMIN=.0022;
const reduceMotion=matchMedia("(prefers-reduced-motion: reduce)").matches;
const cl=(x,a,b)=>Math.min(b,Math.max(a,x));
const SITES=[["Perseverance",18.44,77.45,2021,"NASA rover"],["Curiosity",-4.59,137.44,2012,"NASA rover"],["InSight",4.502384,135.623447,2018,"NASA lander"],["Opportunity",-1.9483,-5.52583,2004,"NASA rover"],["Spirit",-14.571892,175.47848,2004,"NASA rover"],["Viking 1",22.269,-47.951,1976,"NASA lander"],["Viking 2",47.668,134.28,1976,"NASA lander"],["Pathfinder",19.095,-33.253,1997,"NASA lander and rover"],["Phoenix",68.22,-125.75,2008,"NASA lander"],["Zhurong",25.066,109.925,2021,"CNSA rover"]];
// sharp close-up areas: CTX imagery (NASA Trek) and 200 m HRSC/MOLA terrain (USGS); view = [lat, lon, range, tilt°, heading°]
const HOT=[
 {id:"jezero",name:"Jezero crater",box:[76.79,17.72,78.21,19.07],dem:[76.7874658,17.7229577,78.2079707,19.072606],W:421,H:400,view:[18.47,77.62,.0145,62,290],about:"Perseverance's landing site. An ancient lake bed with a river delta on its western edge."},
 {id:"gale",name:"Gale crater and Mount Sharp",box:[135.9,-6.55,139.2,-3.25],dem:[135.8986886,-6.5470934,139.1985788,-3.2472033],W:978,H:978,view:[-4.75,137.75,.038,58,175],about:"Curiosity has been climbing Mount Sharp, a mound of layered rock about 5 km high, since 2012."},
 {id:"olympus",name:"Olympus Mons caldera",box:[-135.05,17.47,-132.55,19.83],dem:[-135.0499623,17.4732727,-132.5497388,19.8317832],W:741,H:699,view:[18.4,-133.8,.032,55,10],about:"The summit of the tallest volcano in the solar system, about 22 km above Mars' average surface level."},
 {id:"deuteronilus",name:"Deuteronilus Mensae glaciers",box:[22.09,38.87,24.51,40.73],dem:[22.089593,38.8719471,24.5088377,40.7310876],W:717,H:551,view:[39.75,23.3,.024,60,15],about:"Flat-topped mesas wrapped in debris-covered glaciers. Radar shows they are mostly buried water ice."}];
const inBox=(b,lat,lon)=>lon>=b[0]&&lon<=b[2]&&lat>=b[1]&&lat<=b[3];
const hotAt=(lat,lon)=>HOT.find(h=>inBox(h.box,lat,lon));
let exag=2,E8=null,FEAT=[],layer="viking",overlay="none",showNames=true,showSites=true,measuring=false;
const wrapLon=l=>((l+540)%360)-180;
function sampleGrid(G,W,H,ppd,lat,lon){const x=(((lon+180)%360+360)%360)*ppd-.5,y=Math.min(H-1,Math.max(0,(90-lat)*ppd-.5)),x0=Math.floor(x),y0=Math.floor(y),y1=Math.min(H-1,y0+1),fx=x-x0,fy=y-y0,a=(x0%W+W)%W,b=((x0+1)%W+W)%W;return(G[y0*W+a]*(1-fx)+G[y0*W+b]*fx)*(1-fy)+(G[y1*W+a]*(1-fx)+G[y1*W+b]*fx)*fy}
const elevG=(lat,lon)=>E8?sampleGrid(E8,2880,1440,8,lat,lon):sampleGrid(EL,720,360,2,lat,lon);
function sampleHot(h,lat,lon){const[w,s,e,n]=h.dem,x=cl((lon-w)/(e-w)*h.W-.5,0,h.W-1.001),y=cl((n-lat)/(n-s)*h.H-.5,0,h.H-1.001),x0=Math.floor(x),y0=Math.floor(y),fx=x-x0,fy=y-y0,D=h.D,W=h.W;
const a=D[y0*W+x0],b=D[y0*W+x0+1],c=D[(y0+1)*W+x0],d=D[(y0+1)*W+x0+1];if(a<-30000||b<-30000||c<-30000||d<-30000)return null;return(a*(1-fx)+b*fx)*(1-fy)+(c*(1-fx)+d*fx)*fy}
function elev(lat,lon){let e=elevG(lat,lon);for(const h of HOT){if(!h.D||!inBox(h.dem,lat,lon))continue;const[w,s,ee,n]=h.dem,fw=.18*Math.min(ee-w,n-s);let t=Math.min(1,Math.min(lon-w,ee-lon,lat-s,n-lat)/fw);if(t<=0)continue;t=t*t*(3-2*t);const v=sampleHot(h,lat,lon);if(v!=null)e+=(v-e)*t}return e}
const radiusAt=(lat,lon)=>1+exag*elev(lat,lon)/(RM*1000);
function dirOf(lat,lon,o){const ph=(lon+180)*D2R,th=(90-lat)*D2R,s=Math.sin(th);return o.set(-Math.cos(ph)*s,Math.cos(th),Math.sin(ph)*s)}
const posOf=(lat,lon,h=0)=>dirOf(lat,lon,new THREE.Vector3()).multiplyScalar(radiusAt(lat,lon)+h);
function latLonOf(v){const n=v.clone().normalize();return{lat:Math.asin(Math.max(-1,Math.min(1,n.y)))/D2R,lon:wrapLon(Math.atan2(n.z,-n.x)/D2R-180)}}
const fmtElev=m=>`${m<0?"−":"+"}${n0(Math.abs(m))} m`;
const fmtKm=k=>k<10?k.toFixed(1)+" km":n0(k)+" km";

// ---------- renderer and scene
const host=$("globe"),labelLayer=$("labels");
const renderer=new THREE.WebGLRenderer({antialias:true});
renderer.setPixelRatio(Math.min(innerWidth<760?1.5:2,devicePixelRatio));renderer.setClearColor(0x07050a);
host.prepend(renderer.domElement);
const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(36,1,.0005,300);
const starU={uT:{value:0},uO:{value:.75},uPR:{value:Math.min(2,devicePixelRatio)}};
const starMat=new THREE.ShaderMaterial({uniforms:starU,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,
 vertexShader:`attribute float ph;attribute vec3 tint;attribute float big;uniform float uT;uniform float uPR;varying vec3 vT;varying float vA;
 void main(){vT=tint;float w=sin(uT*(.6+fract(ph*7.31)*1.8)+ph*6.2831);vA=big>.5?.25+.75*pow(max(0.,w),6.):.55+.35*w;
 gl_PointSize=(big>.5?3.2:1.6)*uPR;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
 fragmentShader:`uniform float uO;varying vec3 vT;varying float vA;void main(){vec2 c=gl_PointCoord-.5;float d=length(c);float a=smoothstep(.5,.0,d);a+=smoothstep(.06,.0,abs(c.x))*smoothstep(.5,.0,abs(c.y))*.5+smoothstep(.06,.0,abs(c.y))*smoothstep(.5,.0,abs(c.x))*.5;gl_FragColor=vec4(vT,a*vA*uO);}`});
{const n=2600,p=new Float32Array(n*3),ph=new Float32Array(n),tn=new Float32Array(n*3),bg=new Float32Array(n);
 for(let i=0;i<n;i++){const u=Math.random()*2-1,t=Math.random()*Math.PI*2,s=Math.sqrt(1-u*u),r=120;p.set([r*s*Math.cos(t),r*u,r*s*Math.sin(t)],i*3);ph[i]=Math.random();
  const g=Math.random(),c=g<.03?[1,.82,.4]:g<.05?[.88,.67,1]:[.85,.88,.95];tn.set(c,i*3);bg[i]=g<.05?1:0}
 const g=new THREE.BufferGeometry();g.setAttribute("position",new THREE.BufferAttribute(p,3));g.setAttribute("ph",new THREE.BufferAttribute(ph,1));g.setAttribute("tint",new THREE.BufferAttribute(tn,3));g.setAttribute("big",new THREE.BufferAttribute(bg,1));scene.add(new THREE.Points(g,starMat))}
// atmosphere glow from space, butterscotch sky when close to the ground
const atmU={C:{value:new THREE.Vector3()},sky:{value:0},S:{value:new THREE.Vector3(0,0,1)},real:{value:1}};
scene.add(new THREE.Mesh(new THREE.SphereGeometry(1.06,96,64),new THREE.ShaderMaterial({uniforms:atmU,side:THREE.BackSide,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,
vertexShader:`varying vec3 vP;void main(){vec4 mv=modelViewMatrix*vec4(position,1.);vP=mv.xyz;gl_Position=projectionMatrix*mv;}`,
fragmentShader:`uniform vec3 C;uniform float sky;uniform vec3 S;uniform float real;varying vec3 vP;void main(){vec3 rd=normalize(vP);float t=dot(C,rd);float d=sqrt(max(dot(C,C)-t*t,0.));vec3 col=vec3(0.);
if(t>0.){float g=d<1.?exp(-(1.-d)/.004)*.9:exp(-(d-1.)/.016);vec3 ln=normalize(rd*t-C);float lit=mix(1.,.15+1.05*smoothstep(-.25,.35,dot(ln,S)),real);col+=mix(vec3(1.,.72,.52),vec3(.66,.76,.9),clamp((d-1.)/.03,0.,1.))*g*.55*(1.-sky*.7)*lit;}
if(sky>0.){vec3 up=normalize(-C);float el=dot(rd,up);float hz=1.-clamp(el*1.5,0.,1.);col+=sky*mix(vec3(.26,.16,.12),vec3(.86,.6,.43),pow(hz,2.2));}
gl_FragColor=vec4(col,1.);}`})));

// ---------- textures
const loader=new THREE.TextureLoader(),cache=new Map(),maxAniso=renderer.capabilities.getMaxAnisotropy();let pending=0,needLOD=true;
function prepTex(t){t.anisotropy=maxAniso;t.wrapS=t.wrapT=THREE.ClampToEdgeWrapping;return t}
let tileFails=0;const tileRetry=new Map(); // a tile that fails (e.g. a brief 503 from the host) is retried twice, 2 s and 5 s later
function getTex(url,keep){let e=cache.get(url);if(!e){e={tex:null,ready:false,t:0,keep};cache.set(url,e);pending++;updateStatus();e.tex=prepTex(loader.load(url,()=>{e.ready=true;pending--;needLOD=true;updateStatus()},undefined,()=>{e.failed=true;pending--;updateStatus();{const n=tileRetry.get(url)||0;if(n<2&&!keep){tileRetry.set(url,n+1);setTimeout(()=>{if(cache.get(url)===e){cache.delete(url);needLOD=true}},n?5000:2000)}}if(/tiles\/base\/viking/.test(url)){dataWarn("The Viking colour map didn't load.");if(typeof layer!=="undefined"&&layer==="viking"&&$("st-src"))$("st-src").textContent="Imagery: colour map failed to load, showing elevation shading only"}else if(/tiles\/base\/mola/.test(url))dataWarn("The MOLA elevation map didn't load.");else{tileFails=(tileFails||0)+1;if(tileFails>=3)dataWarn("Some detailed map tiles didn't load, so parts of the globe look blurrier.")}}))}e.t=performance.now();return e}
function evict(){if(cache.size<=64)return;const now=performance.now(),old=[...cache.entries()].filter(([,e])=>!e.keep&&e.ready&&now-e.t>4000).sort((a,b)=>a[1].t-b[1].t);for(const[u,e]of old.slice(0,cache.size-64)){e.tex.dispose();cache.delete(u)}}
const BASE={viking:getTex("tiles/base/viking.jpg",true)}; // other base maps load the first time they are chosen
const blank=new THREE.DataTexture(new Uint8Array([92,58,44,255]),1,1);blank.needsUpdate=true;

// overlay canvas (survival score, ice, sunlight)
const ovCanvas=document.createElement("canvas");ovCanvas.width=CW;ovCanvas.height=CH;const ovCtx=ovCanvas.getContext("2d"),ovImg=ovCtx.createImageData(CW,CH);
const ovTex=new THREE.CanvasTexture(ovCanvas);ovTex.wrapS=THREE.RepeatWrapping;
const SH={ov:{value:ovTex},ovOn:{value:0},haze:{value:0},uS:{value:new THREE.Vector3(0,0,1)},uReal:{value:1}};
const STOPS=[[43,27,78],[122,44,134],[217,72,110],[255,179,92],[255,247,194]];
const rampC=t=>{const x=clamp(t)*(STOPS.length-1),i=Math.min(STOPS.length-2,Math.floor(x)),u=x-i;return STOPS[i].map((v,k)=>v+(STOPS[i+1][k]-v)*u)};
function paintOverlay(){SH.ovOn.value=overlay==="none"?0:1;if(overlay==="none")return;for(let i=0;i<N;i++){const v=overlay==="score"?(score[i]<0?-1:score[i]/100):overlay==="water"?f.water[i]:overlay==="sun"?f.sun[i]:window.ovExtra?window.ovExtra(overlay,i):-1,o=i*4;if(v<0){ovImg.data[o+3]=0;continue}const c=rampC(v);ovImg.data[o]=c[0];ovImg.data[o+1]=c[1];ovImg.data[o+2]=c[2];ovImg.data[o+3]=overlay==="score"?195:175}ovCtx.putImageData(ovImg,0,0);ovTex.needsUpdate=true}

// ---------- terrain: 8x4 regions (45°) -> 2x2 detail patches (22.5°) -> sharp close-up areas
const VS=`varying vec2 vG;varying vec3 vN;varying float vD;void main(){vG=uv;vN=normalize(normalMatrix*normal);vec4 mv=modelViewMatrix*vec4(position,1.);vD=-mv.z;gl_Position=projectionMatrix*mv;}`;
const FS=`uniform sampler2D map;uniform vec4 rect;uniform sampler2D ov;uniform float ovOn;uniform float haze;uniform vec3 uS;uniform float uReal;varying vec2 vG;varying vec3 vN;varying float vD;
void main(){vec2 l=(vG-rect.xy)/rect.zw;vec3 c=texture2D(map,l).rgb;vec4 o=texture2D(ov,vG);c=mix(c,o.rgb,o.a*ovOn);
vec3 N=normalize(vN);vec3 L=normalize(vec3(-.42,.5,.76));float d=max(dot(N,L),0.);float head=.46+.62*d;
float mu=dot(N,uS);float day=smoothstep(-.10,.16,mu);float sunlit=.30+.78*max(mu,0.)+.10*d;
vec3 real=c*mix(vec3(.13,.11,.13),vec3(sunlit),day);real+=c*vec3(.30,.10,.04)*(smoothstep(-.10,.02,mu)-smoothstep(.02,.16,mu))*.6;
c=mix(c*head,real,uReal);
c=mix(c,vec3(.8,.58,.44),haze*(1.-exp(-vD/.07)));gl_FragColor=vec4(c,1.);}`;
const makeMat=()=>new THREE.ShaderMaterial({uniforms:{map:{value:blank},rect:{value:new THREE.Vector4(0,0,1,1)},ov:SH.ov,ovOn:SH.ovOn,haze:SH.haze,uS:SH.uS,uReal:SH.uReal},vertexShader:VS,fragmentShader:FS});
function buildGeo(lo0,lo1,la0,la1,sx,sy,e,holes){const n=(sx+1)*(sy+1),pos=new Float32Array(n*3),nor=new Float32Array(n*3),uv=new Float32Array(n*2),ins=holes?new Uint8Array(n):null;
const d=new THREE.Vector3(),a=new THREE.Vector3(),b=new THREE.Vector3(),c=new THREE.Vector3(),q=new THREE.Vector3(),P=(la,lo,o)=>dirOf(la,lo,o).multiplyScalar(radiusAt(la,lo));let k=0;
for(let j=0;j<=sy;j++){const lat=la1-(la1-la0)*j/sy;for(let i=0;i<=sx;i++){const lon=lo0+(lo1-lo0)*i/sx;P(lat,lon,d);pos[k*3]=d.x;pos[k*3+1]=d.y;pos[k*3+2]=d.z;
P(lat,lon+e,a);P(lat,lon-e,b);a.sub(b);P(Math.min(90,lat+e),lon,c);P(Math.max(-90,lat-e),lon,q);c.sub(q);a.cross(c);if(a.lengthSq()<1e-18)a.copy(d);a.normalize();if(a.dot(d)<0)a.negate();
nor[k*3]=a.x;nor[k*3+1]=a.y;nor[k*3+2]=a.z;uv[k*2]=(lon+180)/360;uv[k*2+1]=(lat+90)/180;if(ins)ins[k]=HOT.some(h=>inBox(h.box,lat,lon))?1:0;k++}}
const idx=[];for(let j=0;j<sy;j++)for(let i=0;i<sx;i++){const p=j*(sx+1)+i;if(ins&&ins[p]&&ins[p+1]&&ins[p+sx+1]&&ins[p+sx+2])continue;idx.push(p,p+sx+1,p+1,p+1,p+sx+1,p+sx+2)}
const g=new THREE.BufferGeometry();g.setAttribute("position",new THREE.BufferAttribute(pos,3));g.setAttribute("normal",new THREE.BufferAttribute(nor,3));g.setAttribute("uv",new THREE.BufferAttribute(uv,2));g.setIndex(new THREE.BufferAttribute(new Uint32Array(idx),1));g.computeBoundingSphere();return g}
const regGeo=g=>buildGeo(g.lo0,g.lo1,g.la0,g.la1,80,80,.125,true);
const REG=[];
for(let r=0;r<4;r++)for(let c=0;c<8;c++){const g={c,r,lo0:-180+45*c,lo1:-135+45*c,la0:45-45*r,la1:90-45*r,dir:dirOf(67.5-45*r,-157.5+45*c,new THREE.Vector3()),mesh:new THREE.Mesh(undefined,makeMat()),kids:null,kidsAt:-1};
g.mesh.geometry=regGeo(g);scene.add(g.mesh);REG.push(g)}
function hotGeo(h){const[w,s,e,n]=h.box,ar=(e-w)*Math.cos((s+n)/2*D2R)/(n-s),sx=Math.round(230*Math.min(1,ar)/Math.max(1,ar)*Math.max(1,ar)),sy=Math.round(sx/ar);return buildGeo(w,e,s,n,Math.max(60,sx),Math.max(60,sy),.008,false)}
for(const h of HOT){const m=makeMat();m.polygonOffset=true;m.polygonOffsetFactor=-2;m.polygonOffsetUnits=-8;h.mesh=new THREE.Mesh(hotGeo(h),m);h.mesh.renderOrder=1;scene.add(h.mesh);
h.rect=[(h.box[0]+180)/360,(h.box[1]+90)/180,(h.box[2]-h.box[0])/360,(h.box[3]-h.box[1])/180];const cLat=(h.box[1]+h.box[3])/2,cLon=(h.box[0]+h.box[2])/2;h.rc=Math.floor((cLon+180)/45);h.rr=Math.floor((90-cLat)/45);
h.mpp=Math.round((h.box[2]-h.box[0])*Math.cos(cLat*D2R)*RM*D2R*1000/4096)}
let terrainVersion=0;
function rebuildTerrain(){terrainVersion++;for(const g of REG){g.mesh.geometry.dispose();g.mesh.geometry=regGeo(g)}for(const h of HOT){h.mesh.geometry.dispose();h.mesh.geometry=hotGeo(h)}FEAT.forEach(x=>x.p=null);placeMarkers();needLOD=true}
function ensureKids(g){if(g.kids&&g.kidsAt===terrainVersion)return;if(!g.kids)g.kids=[0,1,2,3].map(k=>{const kc=g.c*2+(k&1),kr=g.r*2+(k>>1),m=new THREE.Mesh(undefined,makeMat());m.visible=false;scene.add(m);return{kc,kr,m,dir:dirOf(78.75-22.5*kr,-168.75+22.5*kc,new THREE.Vector3())}});
for(const k of g.kids){if(k.m.geometry)k.m.geometry.dispose();const lo0=-180+22.5*k.kc,la1=90-22.5*k.kr;k.m.geometry=buildGeo(lo0,lo0+22.5,la1-22.5,la1,72,72,.125,true)}g.kidsAt=terrainVersion}
const frustum=new THREE.Frustum(),pm=new THREE.Matrix4(),camDir=new THREE.Vector3();
function setMap(mat,e,rect){if(e&&e.ready){mat.uniforms.map.value=e.tex;mat.uniforms.rect.value.set(...rect);return true}return false}
function updateLOD(){needLOD=false;camera.updateMatrixWorld();pm.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);frustum.setFromProjectionMatrix(pm);
const dist=camera.position.length(),alt=altCam(),hor=Math.acos(Math.min(1,1/dist));camDir.copy(camera.position).normalize();
if(!BASE[layer])BASE[layer]=getTex(`tiles/base/${layer}.jpg`,true);const base=BASE[layer],pre=layer==="viking"?"v":"m";
for(const g of REG){const ang=Math.acos(cl(camDir.dot(g.dir),-1,1)),vis=ang<hor+.62&&frustum.intersectsSphere(g.mesh.geometry.boundingSphere);
const rect4=[g.c/8,1-(g.r+1)/4,1/8,1/4];let e4=null;if(vis&&alt<1.7&&(layer==="viking"||layer==="mola"))e4=getTex(`tiles/${pre}4/${g.c}_${g.r}.jpg`);g.e4=e4;
if(!setMap(g.mesh.material,e4,rect4))setMap(g.mesh.material,base,[0,0,1,1]);
const useKids=vis&&alt<.6&&layer==="viking";
if(useKids){ensureKids(g);for(const k of g.kids){const kv=Math.acos(cl(camDir.dot(k.dir),-1,1))<hor+.34&&frustum.intersectsSphere(k.m.geometry.boundingSphere);let ok=false;
if(kv)ok=setMap(k.m.material,getTex(`tiles/v5/${k.kc}_${k.kr}.jpg`),[k.kc/16,1-(k.kr+1)/8,1/16,1/8]);if(!ok&&!setMap(k.m.material,e4,rect4))setMap(k.m.material,base,[0,0,1,1]);k.m.visible=true}}
else if(g.kids)g.kids.forEach(k=>k.m.visible=false);
g.mesh.visible=!useKids}
for(const h of HOT){const vis=frustum.intersectsSphere(h.mesh.geometry.boundingSphere),m=h.mesh.material;let ok=false;
if(vis&&alt<.4&&(layer==="viking"||layer==="themis"))ok=setMap(m,getTex(`tiles/hot/${h.id}${layer==="themis"?"_themis":""}.jpg`),h.rect);
if(!ok){const rg=REG[h.rr*8+h.rc];if(!(rg&&setMap(m,rg.e4,[rg.c/8,1-(rg.r+1)/4,1/8,1/4])))setMap(m,base,[0,0,1,1])}}
evict()}

// ---------- camera: target point, range, heading and tilt (like a desktop globe)
const CAM={lat:12,lon:-70,range:2.15,heading:0,tilt:0};
const _U=new THREE.Vector3(),_E=new THREE.Vector3(),_N=new THREE.Vector3(),_F=new THREE.Vector3(),_T=new THREE.Vector3();
function frame(lat,lon){dirOf(lat,lon,_U);const ph=(lon+180)*D2R;_E.set(Math.sin(ph),0,Math.cos(ph)).normalize();_N.crossVectors(_U,_E).normalize()}
const minRangeAt=(lat,lon)=>hotAt(lat,lon)?NEARMIN:FARMIN;
const maxTilt=r=>D2R*cl(78*(2.3-r)/1.9,0,78);
function altCam(){const ll=latLonOf(camera.position);return camera.position.length()-radiusAt(ll.lat,ll.lon)}
function applyCamera(){CAM.range=cl(CAM.range,NEARMIN*.9,MAXRANGE);CAM.lat=cl(CAM.lat,-89.5,89.5);CAM.tilt=cl(CAM.tilt,0,maxTilt(CAM.range));
for(let it=0;it<14;it++){frame(CAM.lat,CAM.lon);_T.copy(_U).multiplyScalar(radiusAt(CAM.lat,CAM.lon));const h=CAM.heading,t=CAM.tilt;
_F.copy(_N).multiplyScalar(Math.cos(h)).addScaledVector(_E,Math.sin(h));camera.position.copy(_T).addScaledVector(_U,CAM.range*Math.cos(t)).addScaledVector(_F,-CAM.range*Math.sin(t));
if(t<=0||altCam()>Math.max(.0006,CAM.range*.12))break;CAM.tilt=Math.max(0,t-3*D2R)}
camera.up.copy(_F).multiplyScalar(Math.cos(CAM.tilt)).addScaledVector(_U,Math.sin(CAM.tilt));camera.lookAt(_T);
const a=Math.max(1e-5,altCam());camera.near=cl(a*.25,2e-6,.05);camera.updateProjectionMatrix();
$("compass").style.transform=`rotate(${-CAM.heading/D2R}deg)`;$("tilt").setAttribute("aria-pressed",CAM.tilt>.05)}
let spinning=!reduceMotion,flight=null,rangeTarget=null,vel=null;
function stopAuto(){spinning=false;$("spin").setAttribute("aria-pressed","false");$("hint").classList.add("gone")}
function panBy(dx,dy){const s=2*CAM.range*Math.tan(camera.fov*D2R/2)/host.clientHeight*(CAM.range>1?.75:1),ft=1/Math.max(.3,Math.cos(CAM.tilt));frame(CAM.lat,CAM.lon);const h=CAM.heading;
const R=_E.clone().multiplyScalar(Math.cos(h)).addScaledVector(_N,-Math.sin(h)),F=_N.clone().multiplyScalar(Math.cos(h)).addScaledVector(_E,Math.sin(h));
const v=_U.clone().addScaledVector(R,-dx*s).addScaledVector(F,dy*s*ft),ll=latLonOf(v);CAM.lat=ll.lat;CAM.lon=ll.lon;needLOD=true}
function turnBy(dx,dy){CAM.heading+=dx*.006;CAM.tilt=cl(CAM.tilt-dy*.005,0,maxTilt(CAM.range));needLOD=true}
function zoomBy(fac){stopAuto();flight=null;rangeTarget=cl((rangeTarget??CAM.range)*fac,minRangeAt(CAM.lat,CAM.lon),MAXRANGE)}
function flyTo(lat,lon,range,tiltDeg,headDeg){stopAuto();rangeTarget=null;vel=null;const s0=dirOf(CAM.lat,CAM.lon,new THREE.Vector3()),t=dirOf(lat,lon,new THREE.Vector3()),ang=Math.acos(cl(s0.dot(t),-1,1)),far=ang>.3;
const r1=cl(range,minRangeAt(lat,lon),MAXRANGE),h1=headDeg!=null?headDeg*D2R:far?0:CAM.heading;let dh=((h1-CAM.heading)%(2*Math.PI)+3*Math.PI)%(2*Math.PI)-Math.PI;
flight={s0,t,ang,r0:CAM.range,r1,peak:Math.max(CAM.range,r1,Math.min(2.4,ang*1.1)),h0:CAM.heading,dh,t0:CAM.tilt,t1:tiltDeg!=null?tiltDeg*D2R:far?0:CAM.tilt,st:performance.now(),dur:reduceMotion?1:Math.min(3600,1300+ang*1000)}}
function stepFlight(now){if(!flight)return;const F=flight,u=Math.min(1,(now-F.st)/F.dur),e=u<.5?4*u*u*u:1-(-2*u+2)**3/2;let d;
if(F.ang<1e-6)d=F.t.clone();else{const s1=Math.sin((1-e)*F.ang)/Math.sin(F.ang),s2=Math.sin(e*F.ang)/Math.sin(F.ang);d=F.s0.clone().multiplyScalar(s1).add(F.t.clone().multiplyScalar(s2))}
const ll=latLonOf(d);CAM.lat=ll.lat;CAM.lon=ll.lon;let lr=Math.log(F.r0)*(1-e)+Math.log(F.r1)*e;const mx=Math.max(F.r0,F.r1);if(F.peak>mx*1.02)lr+=(Math.log(F.peak)-Math.log(mx))*Math.sin(Math.PI*e);CAM.range=Math.exp(lr);
CAM.heading=F.h0+F.dh*e;const te=F.t1>F.t0?cl((e-.55)/.45,0,1):cl(e/.5,0,1);CAM.tilt=F.t0+(F.t1-F.t0)*te;needLOD=true;if(u>=1)flight=null}

// pointer controls: drag = move, right-drag or Shift-drag = turn and tilt, two fingers = pinch, twist, tilt
const cv=renderer.domElement,ptr=new Map();let mode=null,two=null,down=null;
cv.addEventListener("contextmenu",e=>e.preventDefault());
const twoGeom=()=>{const[a,b]=[...ptr.values()];return{d:Math.hypot(a.x-b.x,a.y-b.y),ang:Math.atan2(b.y-a.y,b.x-a.x),cy:(a.y+b.y)/2}};
cv.addEventListener("pointerdown",e=>{cv.setPointerCapture(e.pointerId);ptr.set(e.pointerId,{x:e.clientX,y:e.clientY});stopAuto();flight=null;vel=null;
if(ptr.size===1){mode=(e.button===2||e.button===1||e.shiftKey||e.ctrlKey)?"turn":"pan";down={x:e.clientX,y:e.clientY,multi:false}}else{mode="multi";two=twoGeom();if(down)down.multi=true}});
cv.addEventListener("pointermove",e=>{const p=ptr.get(e.pointerId);if(!p){if(e.pointerType==="mouse")hoverEv=e;return}const dx=e.clientX-p.x,dy=e.clientY-p.y;p.x=e.clientX;p.y=e.clientY;
if(mode==="pan"){panBy(dx,dy);vel={dx,dy,t:performance.now()}}else if(mode==="turn")turnBy(dx,dy);else if(mode==="multi"&&ptr.size===2){const g=twoGeom();if(g.d>0&&two.d>0)rangeTarget=cl((rangeTarget??CAM.range)*two.d/g.d,minRangeAt(CAM.lat,CAM.lon),MAXRANGE);
CAM.heading-=g.ang-two.ang;const sameDir=Math.abs(g.d-two.d)<4;if(sameDir)CAM.tilt=cl(CAM.tilt-(g.cy-two.cy)*.006,0,maxTilt(CAM.range));two=g;needLOD=true}});
function endPtr(e){if(!ptr.has(e.pointerId))return;ptr.delete(e.pointerId);if(ptr.size===1){mode="pan";vel=null}if(ptr.size===0){if(mode==="pan"&&vel&&performance.now()-vel.t<60&&Math.hypot(vel.dx,vel.dy)>2)vel.coast=true;else vel=null;mode=null;
if(down&&!down.multi&&Math.hypot(e.clientX-down.x,e.clientY-down.y)<6&&e.button!==2){vel=null;const ll=pickAt(e.clientX,e.clientY);if(ll){if(window.walkOn){walkClick(ll)}else if(measuring){measurePts.push(ll);drawMeasure();renderMeasure()}else showInfo(ll.lat,ll.lon)}}down=null}}
cv.addEventListener("pointerup",endPtr);cv.addEventListener("pointercancel",endPtr);
cv.addEventListener("dblclick",e=>{const ll=pickAt(e.clientX,e.clientY);if(ll)flyTo(ll.lat,ll.lon,CAM.range*.35,CAM.tilt/D2R,CAM.heading/D2R)});
cv.addEventListener("wheel",e=>{e.preventDefault();zoomBy(Math.exp(e.deltaY*(e.deltaMode?.05:.0013)))},{passive:false});
addEventListener("keydown",e=>{if(e.target.closest&&e.target.closest("input,textarea,select,.panel,.tourcard,.lightbox,.menu,#sugg,.sitebar,.warnlist"))return;const k=e.key,st=40;
if(k==="ArrowLeft"||k==="ArrowRight"||k==="ArrowUp"||k==="ArrowDown"){stopAuto();flight=null;const dx=k==="ArrowLeft"?st:k==="ArrowRight"?-st:0,dy=k==="ArrowUp"?st:k==="ArrowDown"?-st:0;if(e.shiftKey)turnBy(-dx,dy);else panBy(dx,dy);e.preventDefault()}
else if(k==="+"||k==="=")zoomBy(.6);else if(k==="-"||k==="_")zoomBy(1/.6);else if(k==="Escape"&&measuring)setMeasure(false)});
function stepCamera(now,dt){if(spinning)CAM.lon=wrapLon(CAM.lon+dt*.0012*cl(altCam(),.02,1)); // close up the globe drifts slowly, so sharp tiles can keep up (full speed from ~3,400 km up)

if(vel&&vel.coast){vel.dx*=.9;vel.dy*=.9;panBy(vel.dx,vel.dy);if(Math.hypot(vel.dx,vel.dy)<.15)vel=null}
if(rangeTarget!=null){const r=rangeTarget/CAM.range;CAM.range*=Math.pow(r,.2);needLOD=true;if(Math.abs(r-1)<.003)rangeTarget=null}
const mn=minRangeAt(CAM.lat,CAM.lon);if(!flight&&CAM.range<mn*.995&&rangeTarget==null)CAM.range+=(mn-CAM.range)*.12}

// ---------- markers
const ring=new THREE.Mesh(new THREE.RingGeometry(.0105,.0145,48),new THREE.MeshBasicMaterial({color:0x56e0cf,side:THREE.DoubleSide,depthTest:false,transparent:true}));ring.visible=false;ring.renderOrder=5;scene.add(ring);
const probe=new THREE.Mesh(new THREE.SphereGeometry(.009,16,12),new THREE.MeshBasicMaterial({color:0xffc078,depthTest:false,transparent:true}));probe.visible=false;probe.renderOrder=6;scene.add(probe);
let picked=null,iceLine=null,measurePts=[],measureLine=null,topList=[];
function orient(m,lat,lon,h){m.position.copy(posOf(lat,lon,h));m.lookAt(m.position.clone().multiplyScalar(2))}
function slerpLL(a,b,t){const A=dirOf(a.lat,a.lon,new THREE.Vector3()),B=dirOf(b.lat,b.lon,new THREE.Vector3()),w=Math.acos(cl(A.dot(B),-1,1));if(w<1e-9)return{lat:a.lat,lon:a.lon};const s1=Math.sin((1-t)*w)/Math.sin(w),s2=Math.sin(t*w)/Math.sin(w);return latLonOf(A.multiplyScalar(s1).add(B.multiplyScalar(s2)))}
function arc(a,b,h){const w=dist(a.lat,a.lon,b.lat,b.lon)/RM,n=Math.max(2,Math.ceil(w*400)),pts=[];for(let i=0;i<=n;i++){const ll=slerpLL(a,b,i/n);pts.push(posOf(ll.lat,ll.lon,h))}return pts}
function lineOf(pts,color,dashed){const g=new THREE.BufferGeometry().setFromPoints(pts),m=dashed?new THREE.LineDashedMaterial({color,dashSize:.008,gapSize:.006,depthTest:false,transparent:true}):new THREE.LineBasicMaterial({color,depthTest:false,transparent:true}),l=new THREE.Line(g,m);if(dashed)l.computeLineDistances();l.renderOrder=4;return l}
function drawIce(){if(iceLine){scene.remove(iceLine);iceLine=null}if(picked&&picked.ice){iceLine=lineOf(arc(picked,picked.ice,.004),0x56e0cf,true);scene.add(iceLine)}}
function drawMeasure(){if(measureLine){scene.remove(measureLine);measureLine=null}if(measurePts.length>1){let pts=[];for(let i=1;i<measurePts.length;i++)pts=pts.concat(arc(measurePts[i-1],measurePts[i],.0004));measureLine=lineOf(pts,0xffc078,false);scene.add(measureLine)}}
function placeMarkers(){if(picked){orient(ring,picked.lat,picked.lon,.0003);drawIce()}drawMeasure()}

// ---------- labels
const measureCtx=document.createElement("canvas").getContext("2d");
const AREA=new Set(["Terra","Planitia","Planum","Vastitas","Labyrinthus","Palus"]);
const POOL=[];for(let i=0;i<70;i++){const el=document.createElement("button");el.className="lab";el.hidden=true;el.onclick=()=>el._f&&goFeature(el._f);labelLayer.appendChild(el);POOL.push(el)}
const SPOOL=SITES.map(s=>{const el=document.createElement("button");el.className="site";el.innerHTML=`<i></i><span>${s[0]} <em>${s[3]}</em></span>`;el.hidden=true;el.onclick=()=>goSite(s);labelLayer.appendChild(el);return el});
const TPOOL=[0,1,2,3,4].map(k=>{const el=document.createElement("button");el.className="rank";el.textContent=k+1;el.hidden=true;el.setAttribute("aria-label","Top site "+(k+1));el.onclick=()=>{const p=topList[k];if(p){flyTo(p.lat,p.lon,.35);showInfo(p.lat,p.lon)}};labelLayer.appendChild(el);return el});
const tv=new THREE.Vector3(),tw=new THREE.Vector3();
function screenOf(p,W,H){tv.copy(p).project(camera);return{x:(tv.x+1)/2*W,y:(1-tv.y)/2*H,z:tv.z}}
function facing(p){tw.copy(camera.position).sub(p);return p.clone().normalize().dot(tw)/tw.length()}
function updateLabels(){const W=host.clientWidth,H=host.clientHeight,k=(H/2)/Math.tan(camera.fov*D2R/2),placed=[],hit=r=>placed.some(q=>r.x<q.x+q.w&&r.x+r.w>q.x&&r.y<q.y+q.h&&r.y+r.h>q.y),minF=CAM.tilt>.3?.02:.08;
SITES.forEach((s,i)=>{const el=SPOOL[i];if(!showSites){el.hidden=true;return}const p=posOf(s[1],s[2],.00003),fc=facing(p);if(fc<minF){el.hidden=true;return}const sc=screenOf(p,W,H);if(sc.z>1||sc.x<-50||sc.x>W+50||sc.y<0||sc.y>H){el.hidden=true;return}el.hidden=false;el.style.transform=`translate(${sc.x}px,${sc.y}px)`;placed.push({x:sc.x-6,y:sc.y-9,w:s[0].length*7+52,h:18})});
const showTop=overlay==="score"||!$("surv").hidden;TPOOL.forEach((el,i)=>{const p=topList[i];if(!showTop||!p){el.hidden=true;return}const q=posOf(p.lat,p.lon,.00003);if(facing(q)<minF){el.hidden=true;return}const sc=screenOf(q,W,H);if(sc.z>1){el.hidden=true;return}el.hidden=false;el.style.transform=`translate(${sc.x}px,${sc.y}px) translate(-50%,-50%)`;placed.push({x:sc.x-13,y:sc.y-13,w:26,h:26})});
let n=0;if(showNames)for(const ft of FEAT){if(n>=Math.min(POOL.length,CAM.range>1.2?12:CAM.range>.3?18:28))break;if(!ft.p)ft.p=posOf(ft.lat,ft.lon,.00003);tw.copy(camera.position).sub(ft.p);const dc=tw.length(),fc=ft.p.clone().normalize().dot(tw)/dc;if(fc<minF+.04)continue;
const px=ft.d/RM/dc*k;if(px<(ft.area?150:ft.type==="Crater"?70:110))continue;const sc=screenOf(ft.p,W,H);if(sc.z>1||sc.x<0||sc.x>W||sc.y<0||sc.y>H)continue;
const big=px>520,font=big?"600 13px 'Inter'":"12px 'Inter'";if(!ft.w)ft.w={};const key=big?"b":"s";if(!ft.w[key]){measureCtx.font=font;ft.w[key]=measureCtx.measureText(big&&ft.area?ft.name.toUpperCase():ft.name).width*(big&&ft.area?1.18:1)+8}
const w=ft.w[key],r={x:sc.x-w/2,y:sc.y-9,w,h:18};if(hit(r))continue;placed.push(r);const el=POOL[n++];el._f=ft;if(el.textContent!==ft.name)el.textContent=ft.name;el.className="lab"+(ft.area?" area":"")+(big?" lg":"")+(ft.type==="Crater"?" crater":"");el.hidden=false;el.style.transform=`translate(${sc.x}px,${sc.y}px) translate(-50%,-50%)`}
for(;n<POOL.length;n++)POOL[n].hidden=true}

// ---------- picking (ray against the real terrain height)
const ray=new THREE.Raycaster();
function pickAt(cx,cy){const r=cv.getBoundingClientRect();ray.setFromCamera({x:(cx-r.left)/r.width*2-1,y:-(cy-r.top)/r.height*2+1},camera);const o=ray.ray.origin,d=ray.ray.direction;
let rad=radiusAt(CAM.lat,CAM.lon),hitP=null;for(let it=0;it<8;it++){const b=o.dot(d),c=o.dot(o)-rad*rad,disc=b*b-c;if(disc<0)return hitP?latLonOf(hitP):null;const t=-b-Math.sqrt(disc);if(t<0)return null;hitP=o.clone().add(d.clone().multiplyScalar(t));const ll=latLonOf(hitP);rad=radiusAt(ll.lat,ll.lon)}return latLonOf(hitP)}
let hoverEv=null;
cv.addEventListener("pointerleave",()=>{hoverEv=null;$("st-cursor").textContent=matchMedia("(pointer: coarse)").matches?"Tap Mars to read coordinates":"Point at Mars to read coordinates"});
function updateHover(){if(!hoverEv)return;const ll=pickAt(hoverEv.clientX,hoverEv.clientY);hoverEv=null;$("st-cursor").textContent=ll?`${fmtPt(ll.lat,ll.lon)} · ${fmtElev(elev(ll.lat,ll.lon))}`:"Off the planet"}

// ---------- features, search and info card
function featureAt(lat,lon){let best=null;for(const ft of FEAT){if(ft.area&&ft.d>2500)continue;const d=dist(lat,lon,ft.lat,ft.lon);if(d<ft.d*.5&&(!best||ft.d<best.d))best=ft}return best}
function nearName(lat,lon){const inF=featureAt(lat,lon);if(inF)return(inF.type==="Crater"?inF.name+" crater":inF.name);let best=null,bd=1e9;for(const ft of FEAT){if(ft.d<60)continue;const d=dist(lat,lon,ft.lat,ft.lon)-ft.d/2;if(d<bd){bd=d;best=ft}}return best&&bd<400?"Near "+best.name:null}
const rangeFor=dkm=>cl(dkm*1.5/(2*Math.tan(18*D2R))/RM,FARMIN,2.4);
function goFeature(ft){const h=hotAt(ft.lat,ft.lon);flyTo(ft.lat,ft.lon,h?Math.max(NEARMIN*2,rangeFor(ft.d)*.8):rangeFor(ft.d),h?55:null);showInfo(ft.lat,ft.lon,ft);closeSearch()}
function goSite(s){const h=hotAt(s[1],s[2]);flyTo(s[1],s[2],h?.01:.12,h?58:null);showInfo(s[1],s[2],null,s);closeSearch()}
function goHot(h){const v=h.view;flyTo(v[0],v[1],v[2],v[3],v[4]);showInfo(v[0],v[1]);closeSearch();openPanel("places",false)}
const TYPE_WORD={Crater:"Crater",Mons:"Mountain",Vallis:"Valley",Fossa:"Trough",Mensa:"Mesa",Dorsum:"Ridge",Planum:"Plain (high)",Patera:"Volcanic crater",Chaos:"Broken terrain",Cavus:"Hollow",Tholus:"Small volcano",Rupes:"Cliff",Chasma:"Canyon",Collis:"Hills",Catena:"Crater chain",Sulcus:"Grooves",Scopulus:"Scarp",Terra:"Highland region",Planitia:"Lowland plain",Labes:"Landslide",Unda:"Dunes",Palus:"Plain",Labyrinthus:"Canyon maze",Lingula:"Tongue-shaped plateau",Serpens:"Sinuous ridge",Fluctus:"Lava flow field",Vastitas:"Northern plains",Macula:"Dark spot"};
function showInfo(lat,lon,ft,site){if(measuring)return;picked={lat,lon,ice:null};ring.visible=true;orient(ring,lat,lon,.0003);
const i=cellOf(lat,lon),explicitF=ft;ft=ft||featureAt(lat,lon);site=site||(explicitF?null:SITES.find(s=>dist(lat,lon,s[1],s[2])<40));
$("i-title").textContent=site?`${site[0]} landing site`:ft?(ft.type==="Crater"?`${ft.name} crater`:ft.name):(nearName(lat,lon)||"Unnamed area");
$("i-sub").textContent=site?`${site[4]}, landed ${site[3]}`:ft?`${TYPE_WORD[ft.type]||ft.type} · ${fmtKm(ft.d)} across`:"";
$("i-origin").hidden=!ft||!!site;$("i-origin").textContent=ft?"Name origin: "+ft.origin:"";
const h=hotAt(lat,lon);$("i-hot").hidden=!h;if(h)$("i-hot").textContent=`Sharp close-up area · about ${h.mpp} m per pixel`;
$("i-coord").textContent=fmtPt(lat,lon);$("i-elev").textContent=fmtElev(elev(lat,lon));
const mname=document.querySelector(".mission button[aria-pressed=true]");$("i-mission").textContent=mname?mname.textContent:"Custom weights";
if(score[i]<0){$("i-score").textContent="—";$("i-bars").innerHTML="";$("i-note").textContent=KEYS.some(k=>weights[k]>0)?"No ice data for this place, so it has no survival score.":"Every survival factor is set to zero, so there is no score. Raise at least one in the survival panel."}
else{$("i-score").textContent=Math.round(score[i]);$("i-bars").innerHTML=KEYS.map(k=>{const v=Math.round(f[k][i]*100);return`<div class="bar ${v<30?"low":""}"><span>${NAMES[k]}</span><i><b style="width:${v}%"></b></i><span>${v}</span></div>`}).join("");
const ne=nearestIce(lat,lon),w=KEYS.reduce((a,k)=>f[k][i]<f[a][i]?k:a,"water");if(ne&&ne.km>20){picked.ice=ne;$("i-note").textContent=`Nearest strong ice signal: ${n0(ne.km)} km (dashed line). Weakest factor: ${NAMES[w].toLowerCase()}.`}else $("i-note").textContent=`Strong ice signal right here. Weakest factor: ${NAMES[w].toLowerCase()}.`;if(f.wsrc[i])$("i-note").textContent+=" Ice beyond 60° comes from Mars Odyssey neutron data, about 300 km resolution."}
drawIce();$("info").hidden=false}
$("i-close").onclick=()=>{$("info").hidden=true;ring.visible=false;picked=null;drawIce()};
$("i-zoom").onclick=()=>{if(picked)flyTo(picked.lat,picked.lon,CAM.range*.35,Math.max(45,CAM.tilt/D2R),CAM.heading/D2R)};
// search
const q=$("q"),sugg=$("sugg");let results=[],active=-1;
function closeSearch(){sugg.hidden=true;active=-1;q.setAttribute("aria-expanded","false")}
function renderSugg(){sugg.innerHTML=results.map((r,i)=>`<li role="option" id="sg${i}" aria-selected="${i===active}"><button tabindex="-1" data-i="${i}"><span>${r.label}</span><small>${r.sub}</small></button></li>`).join("")||`<li class="none">No place called that. Try a crater, mountain or rover name.</li>`;
sugg.hidden=false;q.setAttribute("aria-expanded","true");q.setAttribute("aria-activedescendant",active>=0?"sg"+active:"");sugg.querySelectorAll("button").forEach(b=>b.onmousedown=e=>{e.preventDefault();choose(+b.dataset.i)})}
function choose(i){const r=results[i];if(!r)return;q.value=r.label;r.go();q.blur()}
function suggest(){const s=q.value.trim().toLowerCase();if(!s){results=HOT.map(h=>({label:h.name,sub:"Sharp close-up",go:()=>goHot(h)}));active=-1;renderSugg();return}
const hs=HOT.filter(h=>h.name.toLowerCase().includes(s)).map(h=>({label:h.name,sub:"Sharp close-up",go:()=>goHot(h),rank:-1}));
const st=SITES.filter(x=>x[0].toLowerCase().includes(s)).map(x=>({label:x[0],sub:`Landing site · ${x[3]}`,go:()=>goSite(x),rank:x[0].toLowerCase().startsWith(s)?0:2}));
const fe=[];for(const ft of FEAT){const nm=ft.name.toLowerCase();if(nm.includes(s))fe.push({label:ft.type==="Crater"?ft.name+" crater":ft.name,sub:`${TYPE_WORD[ft.type]||ft.type} · ${fmtKm(ft.d)}`,go:()=>goFeature(ft),rank:(nm.startsWith(s)?0:1)+(nm===s?-1:0),d:ft.d})}
results=hs.concat(st,fe).sort((a,b)=>a.rank-b.rank||(b.d||1e5)-(a.d||1e5)).slice(0,8);active=results.length?0:-1;renderSugg()}
q.addEventListener("input",suggest);q.addEventListener("focus",suggest);
q.addEventListener("keydown",e=>{if(sugg.hidden)return;if(e.key==="ArrowDown"){active=Math.min(results.length-1,active+1);renderSugg();e.preventDefault()}else if(e.key==="ArrowUp"){active=Math.max(0,active-1);renderSugg();e.preventDefault()}else if(e.key==="Enter"){choose(Math.max(0,active));e.preventDefault()}else if(e.key==="Escape")closeSearch()});
q.addEventListener("blur",()=>setTimeout(closeSearch,120));

// ---------- measure tool with elevation profile
let prof=[];
function buildProfile(){prof=[];if(measurePts.length<2)return;const seg=[];let tot=0;for(let i=1;i<measurePts.length;i++){const d=dist(measurePts[i-1].lat,measurePts[i-1].lon,measurePts[i].lat,measurePts[i].lon);seg.push(d);tot+=d}
const n=260;let si=0,acc=0;for(let k=0;k<=n;k++){const km=tot*k/n;while(si<seg.length-1&&km>acc+seg[si]){acc+=seg[si];si++}const t=seg[si]?cl((km-acc)/seg[si],0,1):0,ll=slerpLL(measurePts[si],measurePts[si+1],t);prof.push({km,lat:ll.lat,lon:ll.lon,m:elev(ll.lat,ll.lon)})}}
function renderMeasure(){buildProfile();const total=prof.length?prof[prof.length-1].km:0;
$("m-total").textContent=measurePts.length>1?fmtKm(total):"—";$("m-help").textContent=measurePts.length?`${measurePts.length} point${measurePts.length>1?"s":""}. Click to add another, or press Undo.`:"Click on Mars to drop the first point.";
$("m-undo").disabled=!measurePts.length;$("m-prof").hidden=prof.length<2;if(prof.length<2)return;
let up=0,dn=0,steep=0,hi=-1e9,lo=1e9;for(let i=0;i<prof.length;i++){const p=prof[i];hi=Math.max(hi,p.m);lo=Math.min(lo,p.m);if(i){const dz=p.m-prof[i-1].m,dk=(p.km-prof[i-1].km)*1000;if(dz>0)up+=dz;else dn-=dz;if(dk>0)steep=Math.max(steep,Math.atan(Math.abs(dz)/dk)/D2R)}}
$("m-stats").innerHTML=`<div><dt>Climb</dt><dd>${n0(up)} m</dd></div><div><dt>Descent</dt><dd>${n0(dn)} m</dd></div><div><dt>Highest</dt><dd>${fmtElev(hi)}</dd></div><div><dt>Lowest</dt><dd>${fmtElev(lo)}</dd></div><div><dt>Steepest</dt><dd>${steep.toFixed(1)}°</dd></div><div><dt>Height change</dt><dd>${fmtElev(prof[prof.length-1].m-prof[0].m)}</dd></div>`;
const W=320,H=150,l=46,r=8,t=10,b=24,pw=W-l-r,ph=H-t-b,span=Math.max(hi-lo,50),stp=[50,100,200,500,1000,2000,5000,10000].find(v=>span/v<=4)||10000,y0=Math.floor(lo/stp)*stp,y1=Math.max(y0+stp,Math.ceil(hi/stp)*stp),xs=k=>l+k/total*pw,ys=m=>t+(y1-m)/(y1-y0)*ph;
let o="";for(let v=y0;v<=y1+1e-6;v+=stp)o+=`<line x1="${l}" x2="${W-r}" y1="${ys(v).toFixed(1)}" y2="${ys(v).toFixed(1)}" class="grid"/><text x="${l-6}" y="${(ys(v)+3.5).toFixed(1)}" text-anchor="end">${stp<1000?n0(v):(v/1000).toLocaleString("en-US",{maximumFractionDigits:1})+"k"}</text>`;
const kst=[.5,1,2,5,10,20,50,100,200,500,1000,2000].find(v=>total/v<=5)||5000;for(let k=0;k<=total+1e-9;k+=kst)o+=`<text x="${xs(k).toFixed(1)}" y="${H-7}" text-anchor="${k?"middle":"start"}">${k<10&&kst<1?k.toFixed(1):n0(k)}</text>`;
const pts=prof.map(p=>xs(p.km).toFixed(1)+","+ys(p.m).toFixed(1)).join(" ");
o+=`<polygon class="area" points="${l},${t+ph} ${pts} ${W-r},${t+ph}"/><polyline class="line" points="${pts}"/><line id="m-cur" class="cur" x1="0" x2="0" y1="${t}" y2="${t+ph}" visibility="hidden"/><text x="${W-r}" y="${t+9}" text-anchor="end" id="m-curt" class="curt"></text>`;
$("m-chart").innerHTML=o;$("m-chart")._s={l,pw,total,xs}}
$("m-chart").addEventListener("pointermove",e=>{const s=$("m-chart")._s;if(!s||!prof.length)return;const r=$("m-chart").getBoundingClientRect(),x=(e.clientX-r.left)/r.width*320,km=cl((x-s.l)/s.pw,0,1)*s.total;
const p=prof.reduce((a,b)=>Math.abs(b.km-km)<Math.abs(a.km-km)?b:a);$("m-cur").setAttribute("x1",s.xs(p.km));$("m-cur").setAttribute("x2",s.xs(p.km));$("m-cur").setAttribute("visibility","visible");$("m-curt").textContent=`${fmtKm(p.km)} · ${fmtElev(p.m)}`;probe.visible=true;probe.position.copy(posOf(p.lat,p.lon,.0002))});
$("m-chart").addEventListener("pointerleave",()=>{probe.visible=false;const c=$("m-cur");if(c)c.setAttribute("visibility","hidden");if($("m-curt"))$("m-curt").textContent=""});
function setMeasure(on){measuring=on;$("btn-measure").setAttribute("aria-pressed",on);$("measure").hidden=!on;probe.visible=false;if(on){$("info").hidden=true;ring.visible=false;picked=null;drawIce();measurePts=[];renderMeasure()}else{measurePts=[];drawMeasure()}}
$("btn-measure").onclick=()=>setMeasure(!measuring);$("m-clear").onclick=()=>{measurePts=[];drawMeasure();renderMeasure()};$("m-undo").onclick=()=>{measurePts.pop();drawMeasure();renderMeasure()};$("m-done").onclick=()=>setMeasure(false);

// ---------- survival analysis panel
function updateSurvival(fly){compute();
 if(!KEYS.some(k=>weights[k]>0)){score.fill(-1);topList=[];$("best-score").textContent="—";$("best-name").textContent="Set at least one factor above zero";$("best-coord").textContent="With every factor at zero there is nothing to rank.";$("sites").innerHTML="";paintOverlay();if(picked&&!$("info").hidden)showInfo(picked.lat,picked.lon);return}
 {const seen=new Set();topList=[];for(const p of topSites(15)){const nm=nearName(p.lat,p.lon)||fmtPt(p.lat,p.lon);if(seen.has(nm))continue;seen.add(nm);topList.push(p);if(topList.length===5)break}}const b=topList[0];
$("best-score").textContent=Math.round(score[b.i]);$("best-name").textContent=nearName(b.lat,b.lon)||"Unnamed area";$("best-coord").textContent=fmtPt(b.lat,b.lon);
$("sites").innerHTML=topList.map((p,k)=>`<li><button data-k="${k}"><span>${k+1}</span><span>${nearName(p.lat,p.lon)||fmtPt(p.lat,p.lon)}</span><span>${Math.round(score[p.i])}</span></button></li>`).join("");
$("sites").querySelectorAll("button").forEach(x=>x.onclick=()=>{const p=topList[+x.dataset.k];flyTo(p.lat,p.lon,.35);showInfo(p.lat,p.lon)});
paintOverlay();if(fly){flyTo(b.lat,b.lon,.9);showInfo(b.lat,b.lon)}else if(picked&&!$("info").hidden)showInfo(picked.lat,picked.lon)}
function syncSliders(){KEYS.forEach(k=>{$("w-"+k).value=weights[k];$("o-"+k).textContent=weights[k]})}
$("sliders").innerHTML=KEYS.map(k=>`<label class="sl" for="w-${k}"><span>${NAMES[k]}</span><input id="w-${k}" type="range" min="0" max="50" step="5"><output id="o-${k}"></output></label>`).join("");
KEYS.forEach(k=>$("w-"+k).addEventListener("input",e=>{weights[k]=+e.target.value;markMission(null);syncSliders();updateSurvival(false)}));
function markMission(m){document.querySelectorAll(".mission button").forEach(b=>b.setAttribute("aria-pressed",b.dataset.m===m))}
document.querySelectorAll(".mission button").forEach(b=>b.onclick=()=>{markMission(b.dataset.m);weights={...MISSIONS[b.dataset.m].w};syncSliders();updateSurvival(true)});
function openPanel(id,on){for(const p of["surv","layers","places"])if(p!==id&&on){$(p).hidden=true;$("btn-"+p).setAttribute("aria-expanded","false")}$(id).hidden=!on;$("btn-"+id).setAttribute("aria-expanded",on)}
$("btn-surv").onclick=()=>{const on=$("surv").hidden;openPanel("surv",on);if(on&&overlay==="none")setOverlay("score")};
$("s-close").onclick=()=>openPanel("surv",false);
$("btn-layers").onclick=()=>openPanel("layers",$("layers").hidden);$("l-close").onclick=()=>openPanel("layers",false);
$("btn-places").onclick=()=>openPanel("places",$("places").hidden);$("p-close").onclick=()=>openPanel("places",false);
$("i-surv").onclick=()=>{openPanel("surv",true);if(overlay==="none")setOverlay("score")};
$("p-list").innerHTML=HOT.map((h,k)=>`<li><button data-k="${k}"><strong>${h.name}</strong><span>${h.about}</span><small>CTX imagery about ${h.mpp} m per pixel · 200 m terrain</small></button></li>`).join("");
$("p-list").querySelectorAll("button").forEach(b=>b.onclick=()=>goHot(HOT[+b.dataset.k]));

// ---------- layers and view buttons
function setLayer(l){layer=l;document.querySelectorAll("[data-base]").forEach(b=>b.setAttribute("aria-pressed",b.dataset.base===l));$("st-src").textContent=l==="viking"?"Imagery: NASA Viking colour mosaic, MRO CTX close-ups":"Map: MGS MOLA shaded elevation";needLOD=true}
function setOverlay(o){overlay=o;document.querySelectorAll("[data-ov]").forEach(b=>b.setAttribute("aria-pressed",b.dataset.ov===o));$("legend").hidden=o==="none";$("leg-lab").textContent={score:"Survival score",water:"Ice signal",sun:"Sunlight"}[o]||"";paintOverlay()}
document.querySelectorAll("[data-base]").forEach(b=>b.onclick=()=>setLayer(b.dataset.base));
document.querySelectorAll("[data-ov]").forEach(b=>b.onclick=()=>setOverlay(b.dataset.ov));
$("t-names").onchange=e=>showNames=e.target.checked;$("t-sites").onchange=e=>showSites=e.target.checked;
let relTimer=0;$("relief").addEventListener("input",e=>{$("relief-o").textContent="×"+e.target.value;exag=+e.target.value;clearTimeout(relTimer);relTimer=setTimeout(()=>{rebuildTerrain();if(measuring)renderMeasure()},60)});
$("zin").onclick=()=>zoomBy(.5);$("zout").onclick=()=>zoomBy(2);
$("home").onclick=()=>{flyTo(12,-70,2.15,0,0);$("info").hidden=true;ring.visible=false;picked=null;drawIce()};
$("spin").onclick=()=>{spinning=!spinning&&!reduceMotion;$("spin").setAttribute("aria-pressed",spinning)};
$("compass").parentElement.onclick=()=>flyTo(CAM.lat,CAM.lon,CAM.range,CAM.tilt/D2R,0);
$("tilt").onclick=()=>{if(CAM.tilt>.05)flyTo(CAM.lat,CAM.lon,CAM.range,0,CAM.heading/D2R);else flyTo(CAM.lat,CAM.lon,Math.min(CAM.range,.5),58,CAM.heading/D2R)};


// ---------- real sunlight and moons (Dec 2026)
// Sun: the subsolar point comes from the Mars24 clock (marsTime): latitude = solar declination, longitude where local true solar time is 12:00.
// Moons: real orbit radii and periods (Phobos 9,376 km / 0.31891 d, Deimos 23,463 km / 1.26244 d), in Mars's equatorial plane, drawn 4x size so they show.
// Where along its orbit each moon is right now is NOT from an ephemeris (phase is a fixed guess), so moon positions are illustrative.
const SUNW=new THREE.Vector3(0,0,1),_sv=new THREE.Vector3();let sunOn=true,sunT=-1e9;
try{const v=localStorage.getItem("mg-sun");if(v==="0")sunOn=false}catch(e){}
const MOONS=[{n:"Phobos",a:9376,P:.31891,r:11.1,ph:0},{n:"Deimos",a:23463,P:1.26244,r:6.2,ph:2.1}];
const MROT=1.0259568; // Mars sidereal day in Earth days
const moonMat=new THREE.MeshLambertMaterial({color:0x8a8078});
const moonLight=new THREE.DirectionalLight(0xfff4e8,1.25);scene.add(moonLight);scene.add(new THREE.AmbientLight(0x2a2220,.35));
MOONS.forEach(m=>{const g=new THREE.IcosahedronGeometry(1,2),q=g.attributes.position;for(let i=0;i<q.count;i++){const x=q.getX(i),y=q.getY(i),z=q.getZ(i),k=.82+.18*Math.sin(x*5.1+y*3.7)*Math.cos(z*4.3);q.setXYZ(i,x*k*1.18,y*k*.86,z*k)}g.computeVertexNormals();
 m.mesh=new THREE.Mesh(g,moonMat);m.mesh.scale.setScalar(m.r/RM*4);scene.add(m.mesh);
 const pts=[];for(let i=0;i<=128;i++){const t=i/128*Math.PI*2;pts.push(new THREE.Vector3(Math.cos(t),0,Math.sin(t)).multiplyScalar(m.a/RM))}
 m.orbit=new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts),new THREE.LineBasicMaterial({color:0xBCA89A,transparent:true,opacity:.16,depthWrite:false}));scene.add(m.orbit)});
// planet-fixed east longitude below each moon: it moves at (orbit rate - Mars spin rate); Phobos outruns Mars, so it rises in the west
window.moonLon=(ms)=>{const d=(ms-946728000000)/864e5;return MOONS.map(m=>((m.ph/D2R+(360/m.P-360/MROT)*d)%360+540)%360-180)};
window.MOONS=MOONS;
function subSolar(ms){const t=window.marsTime(ms);let lon=(12-t.mst-t.eot/15)*15;lon=((lon%360)+540)%360-180;return{lat:t.dec,lon}}
window.subSolar=subSolar;
function skyNow(now,alt){
 if(typeof window.marsTime!=="function")return;
 if(now-sunT>1000){sunT=now;const ss=subSolar(Date.now());dirOf(ss.lat,ss.lon,SUNW);
  if(!skyNow.aimed){skyNow.aimed=1;const it=document.getElementById("intro");if(sunOn&&it&&!it.hidden)CAM.lon=((ss.lon-35)%360+540)%360-180}
  const ml=moonLon(Date.now());MOONS.forEach((m,i)=>{dirOf(0,ml[i],m.mesh.position).multiplyScalar(m.a/RM);m.mesh.rotation.y=-ml[i]*D2R})}
 moonLight.position.copy(SUNW).multiplyScalar(50);
 _sv.copy(SUNW).transformDirection(camera.matrixWorldInverse);SH.uS.value.copy(_sv);atmU.S.value.copy(_sv);
 const r=sunOn?cl((alt-.03)/.05,0,1):0;SH.uReal.value=r;atmU.real.value=r;
 const far=cl((alt-.15)/.4,0,1);MOONS.forEach(m=>{m.mesh.visible=far>0;m.orbit.material.opacity=.16*far})}
{const b=$("sunbtn");if(b){const set=()=>{b.setAttribute("aria-pressed",String(sunOn));b.classList.toggle("on",sunOn)};set();
 b.onclick=()=>{sunOn=!sunOn;try{localStorage.setItem("mg-sun",sunOn?"1":"0")}catch(e){}set()}}}

// ---------- status bar and loop
function updateStatus(){$("st-load").hidden=pending<=0;$("st-load").textContent=`Loading detail (${pending})`}
function resize(){const w=host.clientWidth,h=host.clientHeight;renderer.setSize(w,h);camera.aspect=w/h;camera.updateProjectionMatrix();needLOD=true}
new ResizeObserver(resize).observe(host);resize();
let lastLOD=0,lastT=0;const lastCam=new THREE.Vector3();
function loop(now){now=now||0;const dt=Math.min(64,now-lastT||16);lastT=now;stepFlight(now);if(!flight)stepCamera(now,dt);applyCamera();
const alt=altCam(),sky=cl((.05-alt)/.038,0,1)*cl(CAM.tilt/(30*D2R),0,1);atmU.sky.value=sky;SH.haze.value=sky*.55;starU.uO.value=.75*(1-sky);if(!reduceMotion)starU.uT.value=now/1000;
camera.updateMatrixWorld();atmU.C.value.set(0,0,0).applyMatrix4(camera.matrixWorldInverse);skyNow(now,alt);
if(!lastCam.equals(camera.position)){lastCam.copy(camera.position);needLOD=true;$("st-alt").textContent="Eye altitude "+(alt*RM<20?(alt*RM).toFixed(1):n0(alt*RM))+" km"}
if(needLOD&&now-lastLOD>110){lastLOD=now;updateLOD()}
if(ring.visible)ring.scale.setScalar(Math.max(.002,camera.position.distanceTo(ring.position)*.9));if(probe.visible)probe.scale.setScalar(Math.max(.001,camera.position.distanceTo(probe.position)*.9));
updateLabels();updateHover();renderer.render(scene,camera);requestAnimationFrame(loop)}

// ---------- start
syncSliders();markMission("base");weights={...MISSIONS.base.w};updateSurvival(false);setLayer("viking");setOverlay("none");applyCamera();requestAnimationFrame(loop);
fetch("tiles/names.json").then(r=>r.json()).then(a=>{FEAT=a.map(([name,type,lat,lon,d,origin])=>({name,type,lat,lon,d,origin,area:AREA.has(type)}));updateSurvival(false)}).catch(()=>{$("st-cursor").textContent="Place names couldn't load."});
function loadDem(url,W,H){if(/\.png$/.test(url))return loadDem(url.replace(/\.png$/,".webp"),W,H).catch(()=>loadDem(url+"?png",W,H)); // lossless WebP first (same values, ~30% smaller), PNG if WebP fails
 return fetch(url).then(r=>{if(!r.ok)throw 0;return r.blob()}).then(b=>createImageBitmap(b,{colorSpaceConversion:"none",premultiplyAlpha:"none"})).then(bm=>{if(bm.width!==W||bm.height!==H)throw 0;const c=document.createElement("canvas");c.width=W;c.height=H;const x=c.getContext("2d",{willReadFrequently:true});x.drawImage(bm,0,0);const px=x.getImageData(0,0,W,H).data,d=new Int16Array(W*H);for(let i=0;i<W*H;i++){const v=(px[i*4]<<8|px[i*4+1]);d[i]=v===0?-32768:v-32768}return d})}
Promise.all([loadDem("tiles/elev8.png",2880,1440).then(d=>{if(Math.abs(d[720*2880+1440]-sampleGrid(EL,720,360,2,0,0))>1500)throw 0;E8=d}).catch(()=>{dataWarn("Detailed global terrain didn't load, so slopes and heights use a coarse ~30 km grid.")}),
 ]).then(()=>{rebuildTerrain();if(measuring)renderMeasure()});
// close-up terrain (0.2-1.6 MB each) loads only when needed: the camera comes close, or a plan or measurement uses a point inside the area.
// Until it arrives the area uses the global terrain, then the map and any open plan are redrawn on the detailed terrain.
function hotLoad(h){if(h.D||h.req)return;h.req=1;loadDem(`tiles/hot/${h.id}_dem.png`,h.W,h.H).then(d=>{h.D=d;rebuildTerrain();if(measuring)renderMeasure();
 setTimeout(()=>{try{if(window.renderWalk&&window.walkOn)window.renderWalk()}catch(e){}},0)}).catch(()=>{dataWarn(`${h.name}: close-up terrain didn't load, so the area uses the coarser global terrain.`)})}
window.hotNeed=(lat,lon)=>{for(const h of HOT)if(!h.D&&!h.req&&inBox(h.dem,lat,lon))hotLoad(h)};
setInterval(()=>{const a=altCam();if(a>.35)return;for(const h of HOT){if(h.D||h.req)continue;const[w,s,e,n]=h.dem,cl2=(s+n)/2,co=(w+e)/2,r=Math.max(n-s,e-w)*.5+(a<.08?6:3);if(dist(CAM.lat,CAM.lon,cl2,co)<r*59.3)hotLoad(h)}},400);
