'use strict';
/* v4.20 METSÄN VALOPYLVÄÄT (käyttäjä 12.12.): harvinainen tunnelma metsässä. Kirkkaana (selkeä sää, ei pilvimattoa) ja tyynenä
   päivänä, kun aurinko on 45° ± 20° korkeudella (kirkkaimmillaan 45°:ssa), puiden latvusten reunoilta ja oksien väleistä laskeutuu
   kellertäviä valopylväitä vinosti auringon suunnasta maahan. Vain yhdessä lehtokeskittymässä (puuston tiheimmät kohdat metsäbiomeissa, ks. FR_BIO) (FR_N puuta, voimakkain keskellä,
   hiipuu reunoille). Läpinäkyvyys ja paksuus riippuvat etäisyydestä ja katsesuunnasta (vastavaloon katsoessa kirkkaampi ja leveämpi).
   Harvinaisuus: lehtokeskittymä vain puuston tiheimmissä kohdissa (FR_DENSE) ja vain osana päivistä (FR_DAY_P).
   Säteet ovat läpikuultavia, lähtevät kapeina latvuksen reunalta tai oksien/kerrosten välistä (FR_TREE) ja levenevät alaspäin.
   Suorituskyky: yksi instanssipiirto (enintään FR_N × 3 nelikulmiota), kääntö kameraa kohti ja pituus varjostimessa (ei matriisipäivityksiä);
   prosessorilla vain voimakkuudet ja 1,5 s välein lehdon puut. Asetus SET.forestRays (Grafiikka; esiasetukset High, High+ ja Ultra).
   Vain näkymä – ei vaikuta pelilogiikkaan. */
const FR_N=10,FR_B=3,FR_CELL=80,FR_TRY=8,FR_MIN_G=2,FR_DAY_P=.5,FR_R=24,FR_MIN_T=5,FR_NEAR=100;   // puut, säteet/puu, ruudun koko m, tiheyspisteitä/ruutu, vähintään lehtoja, päivän todennäköisyys, puiden hakusäde, vähintään puita, aktivointietäisyys
/* v4.20 käyttäjä: lehdot paikkoihin, joissa puita luonnostaan tiheästi – kaikki metsäbiomit (FR_BIO = läpinäkyvyyskerroin; Aarnimetsässä
   hyvin läpikuultavat). Tiheys = puut FR_DR m säteellä (aarnipuu FR_TW kertaa); lehto, jos ruudun tihein kohta ≥ FR_DENSE × biomin keskiarvo. */
const FR_BIO={koivu:1,forest:1,kangas:1,aarni:.5},FR_TW={aarnipuu:4},FR_DR=14,FR_DENSE=1.35;
/* v4.22 käyttäjä: "voi tulla minne vaan, mutta yleensä kunnon metsiin": tiheiden lisäksi FR_ANY_P osa muista ruuduista, joissa on puita
   (myös niitty, suo, tunturi, vuoret, ranta – läpinäkyvyys FR_BIO_ANY); ei merelle, nummelle eikä paljaalle huipulle/rakkaan (FR_NO). */
const FR_ANY_P=.3,FR_BIO_ANY=.8,FR_NO={sea:1,moor:1,peak:1,rakka:1};
const frBioK=b=>FR_BIO[b]||(FR_NO[b]?0:FR_BIO_ANY);
/* v4.22 näkyvyys: vain maan tasolla (pelaaja enintään FR_HI[0] m lehdon maanpinnan yläpuolella, häviää FR_HI[1]:ssä); lehto katseen
   ulkopuolella (selkä päin) → ei piirretä lainkaan; näkyviin palatessa kaukainen (yli FR_POP m reunasta) häivytetään esiin FR_VIS_IN-tahdilla,
   lähellä oleva näkyy heti (ei välähdystä silmien edessä). */
const FR_HI=[14,30],FR_POP=25,FR_VIS_IN=2.2,_frFr=new THREE.Frustum(),_frPM=new THREE.Matrix4(),_frSp=new THREE.Sphere();
/* v4.22 käyttäjä: päivällä mutta ei keskipäivällä, voimakkain viistossa valossa: aurinko 42° ± 22° = noin klo 6.50–10 ja 14–17.10,
   kirkkaimmillaan noin klo 7.45 ja 16.15 (keskipäivällä 75° → ei säteitä). Tuuli: selkeän päivän tuuli (1–4 m/s) sallitaan. */
const FR_EL=42,FR_EL_W=22,FR_WIND=[4.8,3.8],FR_A=.28,FR_IN=.22,FR_SLOT=.6,FR_SCAN=1.5;   // aurinko 45° ± 20°, tyyni alle 2,2 m/s (häviää 3,2), huippuläpinäkyvyys, häivytysnopeudet
/* säteiden lähtökohdat puun mittakaavassa [korkeus, etäisyys rungosta, puoli]: valo kulkee muodon reunan ohi (auringosta katsottuna
   ääriviivalla, kohtisuoraan auringon suuntaa vasten) tai oksien/kerrosten välistä. Koivu: latvuspallo (keskipiste 4,7, säde 1,7) ja
   oksaryhmien väli latvuksen alla; kuusi: kerrosten alareunat (1,45 / 2,85 / 4,15 m, säteet 1,7 / 1,3 / 0,85). Puoli 0 = arvotaan.
   Mänty: latvus 7,3 m (leveys ~1,6) ja oksaryhmät sen alla; aarnipuu: oksakerrosten välit (5,8 / 8 / 10,2 / 12,4 m), leveämmät säteet (4. arvo). */
const FR_TREE={koivu:[[4.55,1.76,-1],[4.85,1.76,1],[3.05,1.08,0]],kuusi:[[1.5,1.76,0],[2.9,1.36,0],[4.2,.9,0]],
  manty:[[7.2,1.8,-1],[6.7,1.95,1],[6.1,1.05,0]],aarnipuu:[[6.9,5.5,-1,1.8],[9.1,4.9,1,1.8],[11.3,4.1,0,1.6]]};
const FR={k:0,want:0,vis:0,grove:null,cell:'',scanT:0,slots:[],map:null,dayN:-1,day:false,mesh:null,g:null,iB:null,iP:null,iA:null,U:null,force:false};
function frDay(){const n=typeof dayN==='number'?dayN:0;if(n!==FR.dayN){FR.dayN=n;const r=mulberry32(seedMix(Math.imul(n+4243,2654435761)^0x2f6b9a1d));r();FR.day=r()<FR_DAY_P;}return FR.day;}
function frBuild(){if(FR.mesh)return;const N=FR_N*FR_B,pl=new THREE.PlaneGeometry(1,1),g=new THREE.InstancedBufferGeometry();g.index=pl.index;g.setAttribute('position',pl.attributes.position);
  const A=(k,dyn)=>{const a=new THREE.InstancedBufferAttribute(new Float32Array(N*k),k);if(dyn)a.setUsage(THREE.DynamicDrawUsage);return a;};
  FR.iB=A(4,true);FR.iP=A(4,true);FR.iA=A(1,true);g.setAttribute('iB',FR.iB);g.setAttribute('iP',FR.iP);g.setAttribute('iA',FR.iA);g.instanceCount=N;
  FR.U={uSun:{value:new THREE.Vector3(0,1,0)},uK:{value:0},uCol:{value:new THREE.Color(1,.85,.55)},uTime:{value:0},uFog:{value:new THREE.Vector2(60,160)}};
  const mt=new THREE.ShaderMaterial({uniforms:FR.U,transparent:true,depthWrite:false,fog:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,
    vertexShader:`attribute vec4 iB;attribute vec4 iP;attribute float iA;uniform vec3 uSun;uniform float uK;uniform float uTime;uniform vec2 uFog;varying float vA;varying float vU;varying float vT;varying float vS;
void main(){float s=iB.w;vec3 sh=vec3(uSun.x,0.,uSun.z);sh=length(sh)>1e-4?normalize(sh):vec3(0.,0.,1.);vec3 pp=vec3(-sh.z,0.,sh.x);
 vec3 org=iB.xyz+vec3(0.,iP.x*s,0.)+pp*(iP.y*s*sign(iP.z));vec3 ax=-uSun;float sE=max(uSun.y,.25),ext=.7*s,L=ext+iP.x*s/sE;
 vec3 top=org+uSun*ext,mid=top+ax*(L*.5);vec3 toC=cameraPosition-mid;float d=max(length(toC),.01);vec3 v=toC/d;vec3 sd=cross(ax,v);float sl=length(sd);sd/=max(sl,1e-3);
 float sc=max(dot(-v,uSun),0.);float t=.5-position.y;float w=s*(.22+.8*t)*abs(iP.z)*(.8+.4*fract(iP.w*7.13))*(1.+.6*sc*sc)*(1.+min(d,80.)/80.*.6);   /* kapea raosta, levenee alas */
 vec3 wp=top+ax*(t*L)+sd*(position.x*w);gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);
 vA=iA*uK*(.65+.35*fract(iP.w*3.71))*smoothstep(2.5,8.,d)*(1.-smoothstep(45.,80.,d))*(1.-smoothstep(mix(uFog.x,uFog.y,.45),uFog.y,d))*smoothstep(.12,.45,sl)*(.3+.7*pow(sc,1.4))*(.85+.15*sin(uTime*.45+iP.w*6.283));vU=position.x*2.;vT=t;vS=iP.w;}`,
    fragmentShader:`uniform vec3 uCol;varying float vA;varying float vU;varying float vT;varying float vS;
void main(){float x=vU;float a=max(0.,(exp(-x*x*3.2)-.0408)/.9592);a*=smoothstep(0.,.09,vT)*(1.-smoothstep(.5,1.,vT));a*=.78+.22*sin(vU*8.+vS*21.);gl_FragColor=vec4(uCol,a*vA);}`});
  const m=new THREE.Mesh(g,mt);m.frustumCulled=false;m.visible=false;m.renderOrder=2;m.castShadow=m.receiveShadow=false;m.name='forestRays';scene.add(m);FR.mesh=m;FR.g=g;
  for(let i=0;i<FR_N;i++)FR.slots.push({n:null,a:0,t:0});}
const _frArr=[];
/* lehtokeskittymät koko kartalle kerralla (seedin mukaan; puut ovat olemassa kartan alusta): ruudun FR_TRY pisteestä metsäbiomissa
   tihein; lehto, jos tiheys ≥ FR_DENSE × saman biomin pisteiden keskiarvo. Vähintään FR_MIN_G lehtoa (suhteellisesti tiheimmät). */
function frDens(x,z){nodesNear(x,z,FR_DR,_frArr);let c=0;for(const n of _frArr)if(!n.isLog&&n.alive&&FR_TREE[n.type]&&n.s>=.7)c+=FR_TW[n.type]||1;return c;}
function frMap(){if(FR.map)return FR.map;const M=new Map(),C=[],sum={},cnt={},n=Math.ceil(HALF/FR_CELL);if(typeof nodesNear!=='function')return M;
  for(let gx=-n;gx<n;gx++)for(let gz=-n;gz<n;gz++){const r=mulberry32(seedMix((Math.imul(gx,73856093)^Math.imul(gz,19349663)^0x0f0e57)>>>0));r();let best=null;
    for(let t=0;t<FR_TRY;t++){const x=(gx+.1+.8*r())*FR_CELL,z=(gz+.1+.8*r())*FR_CELL;if(Math.abs(x)>=HALF||Math.abs(z)>=HALF)continue;const b=biomeHere(x,z);if(!frBioK(b))continue;
      const d=frDens(x,z);sum[b]=(sum[b]||0)+d;cnt[b]=(cnt[b]||0)+1;if(!best||d>best.d)best={x,z,b,d};}
    if(best&&best.d>=FR_MIN_T){best.any=r()<FR_ANY_P;C.push([gx+','+gz,best]);}}
  for(const [,c] of C)c.rel=c.d/Math.max(1,sum[c.b]/cnt[c.b]);C.sort((a,b)=>b[1].rel-a[1].rel);
  for(const [k,c] of C)if((FR_BIO[c.b]&&(c.rel>=FR_DENSE||M.size<FR_MIN_G))||c.any)M.set(k,c);   // v4.22 tiheät metsät aina, muut arvalla
  return FR.map=M;}
function frCell(gx,gz){return frMap().get(gx+','+gz)||null;}
function frTrees(c){const L=[];if(typeof nodesNear!=='function')return L;nodesNear(c.x,c.z,FR_R,_frArr);
  for(const n of _frArr)if(!n.isLog&&n.alive&&FR_TREE[n.type]&&n.s>=.7){const d=Math.hypot(n.x-c.x,n.z-c.z);L.push({n,d});}
  L.sort((a,b)=>a.d-b.d);L.length=Math.min(L.length,FR_N);return L;}
/* lähin lehto pelaajan ympärillä (3 × 3 ruutua), jossa vähintään FR_MIN_T puuta */
function frScan(){const px=P.pos.x,pz=P.pos.z,cx=Math.floor(px/FR_CELL),cz=Math.floor(pz/FR_CELL);let best=null,bd=FR_NEAR;
  for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){const c=frCell(cx+i,cz+j);if(!c)continue;const d=Math.hypot(c.x-px,c.z-pz);if(d<bd){const T=frTrees(c);if(T.length>=FR_MIN_T){bd=d;best={x:c.x,z:c.z,y:terrainH(c.x,c.z),b:c.b,T,dm:Math.max(4,T[T.length-1].d)};}}}
  FR.grove=best;}
/* olosuhteet 0…1: selkeä ja kirkas, tyyni, aurinko 45° ± 20°, päivä */
const FR_WX={selkea:1,pilvi:1};   // v4.22 sää, jossa voi syntyä (pilvisellä vain pilvien vähetessä, ks. clr)
function frCond(){if(!FR.U||!frDay()||typeof weather==='undefined'||!FR_WX[weather.cur])return 0;
  const sd=FR.U.uSun.value;if(sd.y<=0)return 0;const el=Math.asin(Math.min(1,sd.y))*180/Math.PI,ka=1-sstep(0,1,Math.abs(el-FR_EL)/FR_EL_W);if(ka<=0)return 0;
  const clr=(1-sstep(.4,.75,wCloud))*(1-sstep(.12,.3,wDark))*(1-Math.min(1,wRain*10))*(1-deckRnd);   /* v4.22 kirkas päivä: selkeä täysin, puolipilvinen heikommin */   /* Aarnimetsä: lehdon oma kerroin FR_BIO */
  const w=windState(),calm=sstep(FR_WIND[0],FR_WIND[1],w.spd);return ka*clr*calm;}
function frOff(){if(FR.mesh){FR.mesh.visible=false;FR.U.uK.value=0;}FR.k=0;FR.vis=0;for(const s of FR.slots){s.a=0;s.t=0;s.n=null;}}
/* environment.js updateEnvironment kutsuu (kaikissa tiloissa) – sd = auringon suunta */
function fraysTick(dt,sd){const on=SET.forestRays===true&&!P.inDun&&(state==='play'||state==='ui'||state==='paused'||state==='dead')&&!(typeof CAM_UW==='number'&&CAM_UW>0)&&!(typeof ENDG!=='undefined'&&ENDG.lock);
  if(!on&&!FR.k){if(FR.mesh&&FR.mesh.visible)frOff();return;}
  frBuild();FR.U.uSun.value.copy(sd).normalize();
  if(on){FR.scanT-=dt;if(FR.scanT<=0){FR.scanT=FR_SCAN;frScan();}}
  const G=on?FR.grove:null,want=G?(FR.force?1:frCond())*(1-sstep(FR_NEAR*.7,FR_NEAR,Math.hypot(G.x-P.pos.x,G.z-P.pos.z)))*(1-sstep(FR_HI[0],FR_HI[1],P.pos.y-G.y)):0;FR.want=want;
  if(G){_frPM.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);_frFr.setFromProjectionMatrix(_frPM);_frSp.center.set(G.x,G.y+7,G.z);_frSp.radius=G.dm+12;   // v4.22 katseen suunta
    if(!_frFr.intersectsSphere(_frSp))FR.vis=0;else if(Math.hypot(G.x-camera.position.x,G.z-camera.position.z)-G.dm<FR_POP)FR.vis=1;else FR.vis=lerp(FR.vis,1,kExp(FR_VIS_IN,dt));}
  FR.k=lerp(FR.k,want,kExp(FR_IN,dt));if(FR.k<.003&&want<=0)FR.k=0;
  /* puut paikkoihin: poistuva puu häipyy ensin (t 0), uusi vapaaseen paikkaan */
  const T=G?G.T:[];for(const s of FR.slots)if(s.n){if(!s.n.alive){s.a=s.t=0;s.n=null;}else if(!T.some(o=>o.n===s.n))s.t=0;}   // kaadettu puu: säde pois heti
  for(const o of T){if(FR.slots.some(s=>s.n===o.n))continue;const f=FR.slots.find(s=>!s.n||s.a<.01&&s.t===0);if(!f)break;f.n=o.n;f.a=0;f.d=o.d;}
  const B=FR.iB.array,Pp=FR.iP.array,Aa=FR.iA.array;let dirty=false,mx=0;
  for(let i=0;i<FR_N;i++){const s=FR.slots[i];const o=s.n&&T.find(q=>q.n===s.n);if(o){s.d=o.d;s.t=1-.75*Math.pow(Math.min(1,o.d/G.dm),1.2);}   // keskellä kirkkain, hiipuu lehdon reunoille
    s.a=lerp(s.a,s.t,kExp(FR_SLOT,dt));if(s.a<.004&&s.t===0){s.a=0;s.n=null;}mx=Math.max(mx,s.a);
    for(let b=0;b<FR_B;b++){const j=i*FR_B+b;const n=s.n;const av=n?s.a:0;if(Aa[j]!==av){Aa[j]=av;dirty=true;}if(!n)continue;
      const D=FR_TREE[n.type][b],sd0=(Math.imul(n.id|0,2654435761)>>>0)/4294967296,sb=frFract(sd0*(b+3.17)*13.7),side=(D[2]||(frFract(sd0*7.9+b*.61)<.5?-1:1))*(D[3]||1);   // merkki = puoli, suuruus = leveyskerroin
      const vals=[n.x,n.y,n.z,n.s],pv=[D[0]*(.97+.06*sb),D[1]*(.97+.06*frFract(sb*5.3)),side,frFract(sd0*31.7+b*.37)];
      for(let q=0;q<4;q++){if(B[j*4+q]!==vals[q]){B[j*4+q]=vals[q];dirty=true;}if(Pp[j*4+q]!==pv[q]){Pp[j*4+q]=pv[q];dirty=true;}}}}
  if(dirty){FR.iB.needsUpdate=FR.iP.needsUpdate=FR.iA.needsUpdate=true;}
  FR.U.uK.value=FR.k*FR.vis*FR_A*(G?frBioK(G.b):FR.bk||1);if(G)FR.bk=frBioK(G.b);if(scene.fog)FR.U.uFog.value.set(scene.fog.near,scene.fog.far);FR.U.uTime.value=typeof playTime==='number'?playTime:0;
  FR.U.uCol.value.setRGB(1,.85,.55).lerp(sun.color,.35);
  FR.mesh.visible=FR.k>.003&&mx>.004&&FR.vis>.003;}
function frFract(x){return x-Math.floor(x);}
