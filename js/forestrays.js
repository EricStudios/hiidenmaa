'use strict';
/* v4.20 METSÄN VALOPYLVÄÄT (käyttäjä 12.12.): harvinainen tunnelma koivulehdossa. Kirkkaana (selkeä sää, ei pilvimattoa) ja tyynenä
   päivänä, kun aurinko on 45° ± 20° korkeudella (kirkkaimmillaan 45°:ssa), koivujen ja kuusten latvusten reunoilta laskeutuu
   kellertäviä valopylväitä vinosti auringon suunnasta maahan. Vain yhdessä lehtokeskittymässä (FR_N puuta, voimakkain keskellä,
   hiipuu reunoille). Läpinäkyvyys ja paksuus riippuvat etäisyydestä ja katsesuunnasta (vastavaloon katsoessa kirkkaampi ja leveämpi).
   Harvinaisuus: lehtokeskittymä vain osassa koivulehdon ruutuja (FR_CELL_P) ja vain osana päivistä (FR_DAY_P).
   Säteet ovat läpikuultavia, lähtevät kapeina latvuksen reunalta tai oksien/kerrosten välistä (FR_TREE) ja levenevät alaspäin.
   Suorituskyky: yksi instanssipiirto (enintään FR_N × 3 nelikulmiota), kääntö kameraa kohti ja pituus varjostimessa (ei matriisipäivityksiä);
   prosessorilla vain voimakkuudet ja 1,5 s välein lehdon puut. Asetus SET.forestRays (Grafiikka; esiasetukset High, High+ ja Ultra).
   Vain näkymä – ei vaikuta pelilogiikkaan. */
const FR_N=10,FR_B=3,FR_CELL=80,FR_CELL_P=.6,FR_TRY=6,FR_MIN_G=2,FR_DAY_P=.5,FR_R=24,FR_MIN_T=5,FR_NEAR=120;   // puut, säteet/puu, ruudun koko m, lehdon todennäköisyys, päivän todennäköisyys, lehdon säde, vähintään puita, aktivointietäisyys
const FR_EL=45,FR_EL_W=20,FR_WIND=[3.2,2.2],FR_A=.28,FR_IN=.22,FR_SLOT=.6,FR_SCAN=1.5;   // aurinko 45° ± 20°, tyyni alle 2,2 m/s (häviää 3,2), huippuläpinäkyvyys, häivytysnopeudet
/* säteiden lähtökohdat puun mittakaavassa [korkeus, etäisyys rungosta, puoli]: valo kulkee muodon reunan ohi (auringosta katsottuna
   ääriviivalla, kohtisuoraan auringon suuntaa vasten) tai oksien/kerrosten välistä. Koivu: latvuspallo (keskipiste 4,7, säde 1,7) ja
   oksaryhmien väli latvuksen alla; kuusi: kerrosten alareunat (1,45 / 2,85 / 4,15 m, säteet 1,7 / 1,3 / 0,85). Puoli 0 = arvotaan. */
const FR_TREE={koivu:[[4.55,1.76,-1],[4.85,1.76,1],[3.05,1.08,0]],kuusi:[[1.5,1.76,0],[2.9,1.36,0],[4.2,.9,0]]};
const FR={k:0,want:0,grove:null,cell:'',scanT:0,slots:[],map:null,dayN:-1,day:false,mesh:null,g:null,iB:null,iP:null,iA:null,U:null,force:false};
function frDay(){const n=typeof dayN==='number'?dayN:0;if(n!==FR.dayN){FR.dayN=n;const r=mulberry32(seedMix(Math.imul(n+4243,2654435761)^0x2f6b9a1d));r();FR.day=r()<FR_DAY_P;}return FR.day;}
function frBuild(){if(FR.mesh)return;const N=FR_N*FR_B,pl=new THREE.PlaneGeometry(1,1),g=new THREE.InstancedBufferGeometry();g.index=pl.index;g.setAttribute('position',pl.attributes.position);
  const A=(k,dyn)=>{const a=new THREE.InstancedBufferAttribute(new Float32Array(N*k),k);if(dyn)a.setUsage(THREE.DynamicDrawUsage);return a;};
  FR.iB=A(4,true);FR.iP=A(4,true);FR.iA=A(1,true);g.setAttribute('iB',FR.iB);g.setAttribute('iP',FR.iP);g.setAttribute('iA',FR.iA);g.instanceCount=N;
  FR.U={uSun:{value:new THREE.Vector3(0,1,0)},uK:{value:0},uCol:{value:new THREE.Color(1,.85,.55)},uTime:{value:0}};
  const mt=new THREE.ShaderMaterial({uniforms:FR.U,transparent:true,depthWrite:false,fog:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,
    vertexShader:`attribute vec4 iB;attribute vec4 iP;attribute float iA;uniform vec3 uSun;uniform float uK;uniform float uTime;varying float vA;varying float vU;varying float vT;varying float vS;
void main(){float s=iB.w;vec3 sh=vec3(uSun.x,0.,uSun.z);sh=length(sh)>1e-4?normalize(sh):vec3(0.,0.,1.);vec3 pp=vec3(-sh.z,0.,sh.x);
 vec3 org=iB.xyz+vec3(0.,iP.x*s,0.)+pp*(iP.y*s*iP.z);vec3 ax=-uSun;float sE=max(uSun.y,.25),ext=.7*s,L=ext+iP.x*s/sE;
 vec3 top=org+uSun*ext,mid=top+ax*(L*.5);vec3 toC=cameraPosition-mid;float d=max(length(toC),.01);vec3 v=toC/d;vec3 sd=cross(ax,v);float sl=length(sd);sd/=max(sl,1e-3);
 float sc=max(dot(-v,uSun),0.);float t=.5-position.y;float w=s*(.22+.8*t)*(.8+.4*fract(iP.w*7.13))*(1.+.6*sc*sc)*(1.+min(d,80.)/80.*.6);   /* kapea raosta, levenee alas */
 vec3 wp=top+ax*(t*L)+sd*(position.x*w);gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);
 vA=iA*uK*(.65+.35*fract(iP.w*3.71))*smoothstep(2.5,8.,d)*(1.-smoothstep(55.,95.,d))*smoothstep(.12,.45,sl)*(.3+.7*pow(sc,1.4))*(.85+.15*sin(uTime*.45+iP.w*6.283));vU=position.x*2.;vT=t;vS=iP.w;}`,
    fragmentShader:`uniform vec3 uCol;varying float vA;varying float vU;varying float vT;varying float vS;
void main(){float x=vU;float a=max(0.,(exp(-x*x*3.2)-.0408)/.9592);a*=smoothstep(0.,.09,vT)*(1.-smoothstep(.5,1.,vT));a*=.78+.22*sin(vU*8.+vS*21.);gl_FragColor=vec4(uCol,a*vA);}`});
  const m=new THREE.Mesh(g,mt);m.frustumCulled=false;m.visible=false;m.renderOrder=2;m.castShadow=m.receiveShadow=false;m.name='forestRays';scene.add(m);FR.mesh=m;FR.g=g;
  for(let i=0;i<FR_N;i++)FR.slots.push({n:null,a:0,t:0});}
/* lehtokeskittymät koko kartalle kerralla (seedin mukaan): ruudussa lehto todennäköisyydellä FR_CELL_P, jos jokin FR_TRY pisteestä osuu
   koivulehtoon. Vähintään FR_MIN_G lehtoa: puuttuvat otetaan arvonnan hylkäämistä koivulehtoruuduista (pienikin koivulehto saa omansa). */
function frMap(){if(FR.map)return FR.map;const M=new Map(),alt=[],n=Math.ceil(HALF/FR_CELL);
  for(let gx=-n;gx<n;gx++)for(let gz=-n;gz<n;gz++){const r=mulberry32(seedMix((Math.imul(gx,73856093)^Math.imul(gz,19349663)^0x0f0e57)>>>0));r();const pick=r()<FR_CELL_P;let res=null;
    for(let t=0;t<FR_TRY&&!res;t++){const x=(gx+.1+.8*r())*FR_CELL,z=(gz+.1+.8*r())*FR_CELL;if(Math.abs(x)<HALF&&Math.abs(z)<HALF&&biomeHere(x,z)==='koivu')res={x,z};}
    if(res){if(pick)M.set(gx+','+gz,res);else alt.push([gx+','+gz,res]);}}
  for(let i=0;M.size<FR_MIN_G&&i<alt.length;i++)M.set(alt[i][0],alt[i][1]);
  return FR.map=M;}
function frCell(gx,gz){return frMap().get(gx+','+gz)||null;}
const _frArr=[];
function frTrees(c){const L=[];if(typeof nodesNear!=='function')return L;nodesNear(c.x,c.z,FR_R,_frArr);
  for(const n of _frArr)if(!n.isLog&&n.alive&&FR_TREE[n.type]&&n.s>=.7){const d=Math.hypot(n.x-c.x,n.z-c.z);L.push({n,d});}
  L.sort((a,b)=>a.d-b.d);L.length=Math.min(L.length,FR_N);return L;}
/* lähin lehto pelaajan ympärillä (3 × 3 ruutua), jossa vähintään FR_MIN_T puuta */
function frScan(){const px=P.pos.x,pz=P.pos.z,cx=Math.floor(px/FR_CELL),cz=Math.floor(pz/FR_CELL);let best=null,bd=FR_NEAR;
  for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){const c=frCell(cx+i,cz+j);if(!c)continue;const d=Math.hypot(c.x-px,c.z-pz);if(d<bd){const T=frTrees(c);if(T.length>=FR_MIN_T){bd=d;best={x:c.x,z:c.z,T};}}}
  FR.grove=best;}
/* olosuhteet 0…1: selkeä ja kirkas, tyyni, aurinko 45° ± 20°, päivä */
function frCond(){if(!FR.U||!frDay()||typeof weather==='undefined'||weather.cur!=='selkea')return 0;
  const sd=FR.U.uSun.value;if(sd.y<=0)return 0;const el=Math.asin(Math.min(1,sd.y))*180/Math.PI,ka=1-sstep(0,1,Math.abs(el-FR_EL)/FR_EL_W);if(ka<=0)return 0;
  const clr=(1-sstep(.35,.75,wCloud))*(1-Math.min(1,wDark*3))*(1-Math.min(1,wRain*10))*(1-deckRnd)*(1-aarniK);
  const w=windState(),calm=sstep(FR_WIND[0],FR_WIND[1],w.spd);return ka*clr*calm;}
function frOff(){if(FR.mesh){FR.mesh.visible=false;FR.U.uK.value=0;}FR.k=0;for(const s of FR.slots){s.a=0;s.t=0;s.n=null;}}
/* environment.js updateEnvironment kutsuu (kaikissa tiloissa) – sd = auringon suunta */
function fraysTick(dt,sd){const on=SET.forestRays===true&&!P.inDun&&(state==='play'||state==='ui'||state==='paused'||state==='dead')&&!(typeof CAM_UW==='number'&&CAM_UW>0)&&!(typeof ENDG!=='undefined'&&ENDG.lock);
  if(!on&&!FR.k){if(FR.mesh&&FR.mesh.visible)frOff();return;}
  frBuild();FR.U.uSun.value.copy(sd).normalize();
  if(on){FR.scanT-=dt;if(FR.scanT<=0){FR.scanT=FR_SCAN;frScan();}}
  const G=on?FR.grove:null,want=G?(FR.force?1:frCond())*(1-sstep(FR_NEAR*.75,FR_NEAR,Math.hypot(G.x-P.pos.x,G.z-P.pos.z))):0;FR.want=want;
  FR.k=lerp(FR.k,want,kExp(FR_IN,dt));if(FR.k<.003&&want<=0)FR.k=0;
  /* puut paikkoihin: poistuva puu häipyy ensin (t 0), uusi vapaaseen paikkaan */
  const T=G?G.T:[];for(const s of FR.slots)if(s.n){if(!s.n.alive){s.a=s.t=0;s.n=null;}else if(!T.some(o=>o.n===s.n))s.t=0;}   // kaadettu puu: säde pois heti
  for(const o of T){if(FR.slots.some(s=>s.n===o.n))continue;const f=FR.slots.find(s=>!s.n||s.a<.01&&s.t===0);if(!f)break;f.n=o.n;f.a=0;f.d=o.d;}
  const B=FR.iB.array,Pp=FR.iP.array,Aa=FR.iA.array;let dirty=false,mx=0;
  for(let i=0;i<FR_N;i++){const s=FR.slots[i];const o=s.n&&T.find(q=>q.n===s.n);if(o){s.d=o.d;s.t=1-.75*Math.pow(Math.min(1,o.d/FR_R),1.2);}   // keskellä kirkkain, hiipuu lehdon reunoille
    s.a=lerp(s.a,s.t,kExp(FR_SLOT,dt));if(s.a<.004&&s.t===0){s.a=0;s.n=null;}mx=Math.max(mx,s.a);
    for(let b=0;b<FR_B;b++){const j=i*FR_B+b;const n=s.n;const av=n?s.a:0;if(Aa[j]!==av){Aa[j]=av;dirty=true;}if(!n)continue;
      const D=FR_TREE[n.type][b],sd0=(Math.imul(n.id|0,2654435761)>>>0)/4294967296,sb=frFract(sd0*(b+3.17)*13.7),side=D[2]||(frFract(sd0*7.9+b*.61)<.5?-1:1);
      const vals=[n.x,n.y,n.z,n.s],pv=[D[0]*(.97+.06*sb),D[1]*(.97+.06*frFract(sb*5.3)),side,frFract(sd0*31.7+b*.37)];
      for(let q=0;q<4;q++){if(B[j*4+q]!==vals[q]){B[j*4+q]=vals[q];dirty=true;}if(Pp[j*4+q]!==pv[q]){Pp[j*4+q]=pv[q];dirty=true;}}}}
  if(dirty){FR.iB.needsUpdate=FR.iP.needsUpdate=FR.iA.needsUpdate=true;}
  FR.U.uK.value=FR.k*FR_A;FR.U.uTime.value=typeof playTime==='number'?playTime:0;
  FR.U.uCol.value.setRGB(1,.85,.55).lerp(sun.color,.35);
  FR.mesh.visible=FR.k>.003&&mx>.004;}
function frFract(x){return x-Math.floor(x);}
