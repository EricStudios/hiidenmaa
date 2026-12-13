'use strict';
/* v4.20 METSÄN VALOPYLVÄÄT (käyttäjä 12.12.): harvinainen tunnelma metsässä. Kirkkaana (selkeä sää, ei pilvimattoa) ja tyynenä
   päivänä, kun aurinko on 45° ± 20° korkeudella (kirkkaimmillaan 45°:ssa), puiden latvusten reunoilta ja oksien väleistä laskeutuu
   kellertäviä valopylväitä vinosti auringon suunnasta maahan. Vain yhdessä lehtokeskittymässä (puuston tiheimmät kohdat metsäbiomeissa, ks. FR_BIO) (FR_N puuta, voimakkain keskellä,
   hiipuu reunoille). Läpinäkyvyys ja paksuus riippuvat etäisyydestä ja katsesuunnasta (vastavaloon katsoessa kirkkaampi ja leveämpi).
   Harvinaisuus: lehtokeskittymä vain puuston tiheimmissä kohdissa (FR_DENSE) ja vain osana päivistä (FR_DAY_P).
   Säteet ovat läpikuultavia, lähtevät kapeina latvuksen reunalta tai oksien/kerrosten välistä (FR_TREE) ja levenevät alaspäin.
   Suorituskyky: yksi instanssipiirto (enintään FR_N × 3 nelikulmiota), kääntö kameraa kohti ja pituus varjostimessa (ei matriisipäivityksiä);
   prosessorilla vain voimakkuudet ja 1,5 s välein lehdon puut. Asetus SET.forestRays (Grafiikka; v4.25 esiasetukset Medium … Ultra).
   Vain näkymä – ei vaikuta pelilogiikkaan. */
/* v4.25 käyttäjä ("en ole nähnyt vielä yhtäkään … toimii, selkeämpiä, voimakkaampia, useampia; DEV-lennossa myös; render distance 30 m"; "heti monta, erilaisia, sama kulma"):
   pylväät syntyvät PELAAJAN YMPÄRILLÄ olevista puista FR_RANGE m säteellä (ei enää yksi lehto jopa 100 m päässä). Enintään FR_N puuta, katseen
   suunnassa olevat ensin; kauempana FR_EDGE m matkalla häivytys (varjostimen uR), joten mikään ei ilmesty silmien eteen. Metsäbiomeissa (FR_BIO)
   aina, muualla puiden luona FR_ANY_P osassa 80 m ruuduista (seed), ei merelle/nummelle/huipuille (FR_NO). Vähintään FR_MIN_T puuta lähellä.
   Voimakkuus FR_A, useimpina kirkkaina päivinä (FR_DAY_P), aurinko FR_EL ± FR_EL_W, kohtalainen tuuli sallitaan.
   Korkeus: vain maan tasolla (FR_HI) – DEV-lennossa (P.flying) ei rajaa, ja haku/häivytysmatka kasvaa lentokorkeuden verran.
   Pimeys (käyttäjä: "näkyy selvemmin, jos olet itse pimeässä, kuten tiheässä metsässä tai Aarnimetsässä"): puiden määrä FR_DK_R m säteellä
   (FR_DK_N) ja Aarnimetsä (FR_DK_AARNI) → FR.dark 0…1, voimakkuus × (1 + FR_DK × FR.dark) – tiheikössä valo erottuu kirkkaampana. */
/* v4.26 käyttäjä ("puolet läpinäkyvämmäksi … lähtee oikeasta kohtaa puusta … läpinäkyvyys vaihtelee paljon, eri paksuisia, kellertävistä
   vaaleisiin … puiden reunojen kohdalta … reunaa mukailevia tai pitempiä kaarevia säteitä puun muodossa … sijainti ja kameran asento vaikuttaa
   paljon näkyvyyteen"): FR_A .6 → .38 (keskimäärin puolet himmeämpi), säteittäin läpinäkyvyys .12…1,6, leveys .3…2,2, väri kellertävä…vaalea
   (uCol → uCol2). Lajit (iC.x, FR_KIND_P): 0 suora; 1 reunaa mukaileva (alkaa latvuksen sisältä ylempää ja kaartuu reunalle, FR_HUG);
   2 pitkä kaareva (×FR_CURVE_L, kaari puun muodon mukaan: kuusi ulospäin kuten kartio, muut sisäänpäin rungolle, FR_BOW). Säde alkaa reunan
   kohdalta (ext .2, ennen .7) ja puun upotus rinteeseen huomioidaan (frBaseY). Näkyvyys: vastavalo voimakkaasti (pow 2) + jokaisella säteellä
   oma katselukulmansa (vaihe iP.w), joten liikkuessa ja kääntyessä säteet kirkastuvat ja himmenevät eri tahtiin. */
const FR_KIND_P=[.3,.5],FR_HUG=[.9,.55],FR_CURVE_L=1.45,FR_BOW=.1,FR_SEG=12;   // reunaa mukailevien/kaarevien osuus, mukailun nousu/sisennys (latvuksen säteestä), kaaren pituus, kaaren syvyys (pituudesta), jaot pituussuunnassa
const FR_DK_R=12,FR_DK_N=[3,16],FR_DK_AARNI=.6,FR_DK=1.1,FR_DK_T=.8;   // tiheyden säde, puita (alku/täysi), Aarnimetsän lisä, voimakkuuden lisä, pehmennys
const FR_N=40,FR_B=3,FR_CELL=80,FR_DAY_P=.8,FR_MIN_T=4,FR_RANGE=30,FR_EDGE=8,FR_FLY_MAX=150;   // puut, säteet/puu, ruutu (muut biomit), päivän todennäköisyys, vähintään puita, piirtomatka, häivytysmatka, DEV-lennon lisä enintään
const FR_BIO={koivu:1,forest:1,kangas:1,aarni:1};
const FR_ANY_P=.3,FR_BIO_ANY=.8,FR_NO={sea:1,moor:1,peak:1,rakka:1};
const frBioK=b=>FR_BIO[b]||(FR_NO[b]?0:FR_BIO_ANY);
const FR_HI=[14,30];   // pelaaja enintään 14 m maanpinnan yläpuolella (häviää 30 m:ssä) – paitsi DEV-lennossa
/* aurinko 42° ± 28° = noin klo 6.20–10.30 ja 13.30–17.40, kirkkaimmillaan viistossa valossa; keskipäivän 75° jää pois */
const FR_EL=42,FR_EL_W=28,FR_WIND=[7,5.5],FR_A=.38,FR_IN=1.2,FR_SLOT=2.5,FR_SCAN=.6;   // tuuli (häviää 7 m/s), huippuläpinäkyvyys, häivytysnopeudet, haku s välein
/* säteiden lähtökohdat puun mittakaavassa [korkeus, etäisyys rungosta, puoli]: valo kulkee muodon reunan ohi (auringosta katsottuna
   ääriviivalla, kohtisuoraan auringon suuntaa vasten) tai oksien/kerrosten välistä. Koivu: latvuspallo (keskipiste 4,7, säde 1,7) ja
   oksaryhmien väli latvuksen alla; kuusi: kerrosten alareunat (1,45 / 2,85 / 4,15 m, säteet 1,7 / 1,3 / 0,85). Puoli 0 = arvotaan.
   Mänty: latvus 7,3 m (leveys ~1,6) ja oksaryhmät sen alla; aarnipuu: oksakerrosten välit (5,8 / 8 / 10,2 / 12,4 m), leveämmät säteet (4. arvo). */
const FR_TREE={koivu:[[4.55,1.62,-1],[4.95,1.6,1],[3.2,1.35,0]],kuusi:[[1.5,1.65,0],[2.9,1.27,0],[4.2,.83,0]],
  manty:[[7.2,1.8,-1],[6.7,1.95,1],[6.1,1.05,0]],aarnipuu:[[6.9,5.5,-1,1.8],[9.1,4.9,1,1.8],[11.3,4.1,0,1.6]]};
const FR={iC:null,k:0,want:0,vis:1,dark:0,darkT:0,grove:null,scanT:0,slots:[],dayN:-1,day:false,mesh:null,g:null,iB:null,iP:null,iA:null,U:null,force:false,fly:0};
function frDay(){const n=typeof dayN==='number'?dayN:0;if(n!==FR.dayN){FR.dayN=n;const r=mulberry32(seedMix(Math.imul(n+4243,2654435761)^0x2f6b9a1d));r();FR.day=r()<FR_DAY_P;}return FR.day;}
function frBuild(){if(FR.mesh)return;const N=FR_N*FR_B,pl=new THREE.PlaneGeometry(1,1,1,FR_SEG),g=new THREE.InstancedBufferGeometry();g.index=pl.index;g.setAttribute('position',pl.attributes.position);
  const A=(k,dyn)=>{const a=new THREE.InstancedBufferAttribute(new Float32Array(N*k),k);if(dyn)a.setUsage(THREE.DynamicDrawUsage);return a;};
  FR.iB=A(4,true);FR.iP=A(4,true);FR.iA=A(1,true);FR.iC=A(4,true);g.setAttribute('iB',FR.iB);g.setAttribute('iP',FR.iP);g.setAttribute('iA',FR.iA);g.setAttribute('iC',FR.iC);g.instanceCount=N;
  FR.U={uSun:{value:new THREE.Vector3(0,1,0)},uK:{value:0},uCol:{value:new THREE.Color(1,.8,.48)},uCol2:{value:new THREE.Color(1,.97,.9)},uTime:{value:0},uFog:{value:new THREE.Vector2(60,160)},uR:{value:new THREE.Vector2(FR_RANGE-FR_EDGE,FR_RANGE)}};
  const mt=new THREE.ShaderMaterial({uniforms:FR.U,transparent:true,depthWrite:false,fog:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,
    vertexShader:`attribute vec4 iB;attribute vec4 iP;attribute float iA;attribute vec4 iC;uniform vec3 uSun;uniform float uK;uniform float uTime;uniform vec2 uFog;uniform vec2 uR;uniform vec3 uCol;uniform vec3 uCol2;
varying float vA;varying float vU;varying float vT;varying float vS;varying vec3 vC;
void main(){float s=iB.w,sg=sign(iP.z),k=iC.x;vec3 sh=vec3(uSun.x,0.,uSun.z);sh=length(sh)>1e-4?normalize(sh):vec3(0.,0.,1.);vec3 pp=vec3(-sh.z,0.,sh.x)*sg;   /* pp = ulospäin rungosta */
 float h1=fract(iP.w*5.17),h2=fract(iP.w*7.13),h3=fract(iP.w*3.71),h4=fract(iP.w*11.31),h5=fract(iP.w*17.93),h6=fract(iP.w*23.7);
 vec3 org=iB.xyz+vec3(0.,iP.x*s,0.)+pp*(iP.y*s);vec3 ax=-uSun;float sE=max(uSun.y,.25);bool hug=k>.5&&k<1.5,crv=k>1.5;
 float ext=hug?iC.y*s*${FR_HUG[0]}:.2*s,L=ext+iP.x*s/sE*(.6+.8*h1)*(crv?${FR_CURVE_L}:1.);
 vec3 top=org+uSun*ext;float t=.5-position.y;
 float off=0.,dof=0.;if(hug){float tE=min(.95,ext/L*1.4),u=clamp(t/tE,0.,1.),E=iC.y*s*${FR_HUG[1]};off=-E*(1.-u)*(1.-u);dof=t<tE?2.*E*(1.-u)/tE:0.;}   /* reunaa mukaileva: sisältä reunalle */
 else if(crv){float bw=iC.z*L*${FR_BOW}*(.5+h4);off=bw*sin(3.14159*t);dof=bw*3.14159*cos(3.14159*t);}   /* kaari puun muodon mukaan */
 vec3 mid=top+ax*(L*.5);vec3 toC=cameraPosition-mid;float d=max(length(toC),.01);vec3 v=toC/d;
 vec3 tg=normalize(ax*L+pp*dof);vec3 sd=cross(tg,v);float sl=length(sd);sd/=max(sl,1e-3);
 float sc=max(dot(-v,uSun),0.);float w=s*(.18+.8*t)*abs(iP.z)*(.3+1.9*pow(h2,1.4))*(hug?1.25:1.)*(1.+.6*sc*sc)*(1.+min(d,80.)/80.*.6);   /* eri paksuisia, levenee alas */
 vec3 wp=top+ax*(t*L)+pp*off+sd*(position.x*w);gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);
 float ph=h6*6.2832,va=.5+.5*sin(dot(v.xz,vec2(cos(ph),sin(ph)))*4.+ph*3.),own=.4+.6*smoothstep(.15,.85,va);   /* oma katselukulma: liike ja kääntyminen muuttavat */
 vA=iA*uK*(.12+1.5*h3*h3)*own*smoothstep(1.5,5.,d)*(1.-smoothstep(uR.x,uR.y,d))*(1.-smoothstep(mix(uFog.x,uFog.y,.45),uFog.y,d))*smoothstep(.12,.45,sl)*(.32+1.*pow(sc,1.6))*(.85+.15*sin(uTime*.45+iP.w*6.283));
 vU=position.x*2.;vT=t;vS=iP.w;vC=mix(uCol,uCol2,h5*h5*.4+h5*.6);}`,
    fragmentShader:`varying float vA;varying float vU;varying float vT;varying float vS;varying vec3 vC;
void main(){float x=vU;float a=max(0.,(exp(-x*x*3.2)-.0408)/.9592);a*=smoothstep(0.,.05,vT)*(1.-smoothstep(.5,1.,vT));a*=.78+.22*sin(vU*8.+vS*21.);gl_FragColor=vec4(vC,a*vA);}`});
  const m=new THREE.Mesh(g,mt);m.frustumCulled=false;m.visible=false;m.renderOrder=2;m.castShadow=m.receiveShadow=false;m.name='forestRays';scene.add(m);FR.mesh=m;FR.g=g;
  for(let i=0;i<FR_N;i++)FR.slots.push({n:null,a:0,t:0});}
const _frArr=[],_frF=new THREE.Vector3();
/* alueen kerroin puun kohdalla: metsäbiomi FR_BIO, muu biomi (ei FR_NO) vain FR_ANY_P osassa FR_CELL-ruutuja (seedin mukaan) */
function frAreaK(x,z){const b=biomeHere(x,z);if(FR_BIO[b])return FR_BIO[b];if(FR_NO[b])return 0;const gx=Math.floor(x/FR_CELL),gz=Math.floor(z/FR_CELL);
  const r=mulberry32(seedMix((Math.imul(gx,73856093)^Math.imul(gz,19349663)^0x0f0e57)>>>0));r();return r()<FR_ANY_P?FR_BIO_ANY:0;}
/* puut pelaajan ympärillä (vaakasuunnassa R m): katseen suuntaiset ensin, sitten lähimmät; FR_N parasta. DEV-lennossa R kasvaa korkeuden verran. */
function frScan(){const px=P.pos.x,pz=P.pos.z,R=FR_RANGE+FR.fly;FR.grove=null;FR.darkT=0;if(typeof nodesNear!=='function')return;nodesNear(px,pz,Math.max(R,FR_DK_R),_frArr);let nd=0;
  camera.getWorldDirection(_frF);_frF.y=0;if(_frF.lengthSq()<1e-6)_frF.set(0,0,1);_frF.normalize();const L=[],ak=new Map();
  for(const n of _frArr){if(n.isLog||!n.alive||!FR_TREE[n.type]||!(n.s>=.7))continue;const dx=n.x-px,dz=n.z-pz,d=Math.hypot(dx,dz);if(d<FR_DK_R)nd+=n.type==='aarnipuu'?2:1;if(d>R)continue;
    const ck=Math.floor(n.x/FR_CELL)+','+Math.floor(n.z/FR_CELL)+':'+biomeHere(n.x,n.z);let k=ak.get(ck);if(k===undefined){k=frAreaK(n.x,n.z);ak.set(ck,k);}if(k<=0)continue;
    const fw=(dx*_frF.x+dz*_frF.z)/Math.max(d,1e-3);L.push({n,d,k,sc:d+(fw<-.2?R*1.5:fw<.35?R*.35:0)});}
  FR.darkT=Math.min(1,sstep(FR_DK_N[0],FR_DK_N[1],nd)+(biomeHere(px,pz)==='aarni'?FR_DK_AARNI:0));   // v4.25 pimeys: tiheikkö / Aarnimetsä
  if(L.length<FR_MIN_T)return;L.sort((a,b)=>a.sc-b.sc);L.length=Math.min(L.length,FR_N);
  FR.grove={x:px,z:pz,y:terrainH(px,pz),T:L,dm:R};}
/* olosuhteet 0…1: kirkas päivä, ei kova tuuli, aurinko FR_EL ± FR_EL_W */
const FR_WX={selkea:1,pilvi:1};   // v4.22 sää, jossa voi syntyä (pilvisellä vain pilvien vähetessä, ks. clr)
function frCond(){if(!FR.U||!frDay()||typeof weather==='undefined'||!FR_WX[weather.cur])return 0;
  const sd=FR.U.uSun.value;if(sd.y<=0)return 0;const el=Math.asin(Math.min(1,sd.y))*180/Math.PI,ka=1-sstep(0,1,Math.abs(el-FR_EL)/FR_EL_W);if(ka<=0)return 0;
  const clr=(1-sstep(.4,.75,wCloud))*(1-sstep(.12,.3,wDark))*(1-Math.min(1,wRain*10))*(1-deckRnd);   /* v4.22 kirkas päivä: selkeä täysin, puolipilvinen heikommin */
  const w=windState(),calm=sstep(FR_WIND[0],FR_WIND[1],w.spd);return ka*clr*calm;}
function frOff(){if(FR.mesh){FR.mesh.visible=false;FR.U.uK.value=0;}FR.k=0;for(const s of FR.slots){s.a=0;s.t=0;s.n=null;}}
/* environment.js updateEnvironment kutsuu (kaikissa tiloissa) – sd = auringon suunta */
function fraysTick(dt,sd){const on=SET.forestRays===true&&!P.inDun&&(state==='play'||state==='ui'||state==='paused'||state==='dead')&&!(typeof CAM_UW==='number'&&CAM_UW>0)&&!(typeof ENDG!=='undefined'&&ENDG.lock);
  if(!on&&!FR.k){if(FR.mesh&&FR.mesh.visible)frOff();return;}
  frBuild();FR.U.uSun.value.copy(sd).normalize();
  const hg=P.pos.y-terrainH(P.pos.x,P.pos.z),fly=!!(P.flying&&typeof DEV!=='undefined'&&DEV);FR.fly=fly?clamp(hg,0,FR_FLY_MAX):0;   // v4.25 DEV-lento: ei korkeusrajaa
  if(on){FR.scanT-=dt;if(FR.scanT<=0){FR.scanT=FR_SCAN;frScan();}}
  const G=on?FR.grove:null,want=G?(FR.force?1:frCond())*(fly?1:1-sstep(FR_HI[0],FR_HI[1],hg)):0;FR.want=want;
  FR.k=lerp(FR.k,want,kExp(FR_IN,dt));if(FR.k<.003&&want<=0)FR.k=0;
  /* puut paikkoihin: poistuva puu häipyy ensin (t 0), uusi vapaaseen paikkaan */
  const T=G?G.T:[];for(const s of FR.slots)if(s.n){if(!s.n.alive){s.a=s.t=0;s.n=null;}else if(!T.some(o=>o.n===s.n))s.t=0;}   // kaadettu puu: säde pois heti
  for(const o of T){if(FR.slots.some(s=>s.n===o.n))continue;const f=FR.slots.find(s=>!s.n||s.a<.01&&s.t===0);if(!f)break;f.n=o.n;f.a=0;f.d=o.d;f.y=frBaseY(o.n);}
  const B=FR.iB.array,Pp=FR.iP.array,Aa=FR.iA.array,Cc=FR.iC.array;let dirty=false,mx=0;
  for(let i=0;i<FR_N;i++){const s=FR.slots[i];const o=s.n&&T.find(q=>q.n===s.n);if(o){s.d=o.d;s.t=o.k*(1-.35*Math.pow(Math.min(1,o.d/G.dm),1.5));}   // lähellä kirkkain, alueen kerroin
    s.a=lerp(s.a,s.t,kExp(FR_SLOT,dt));if(s.a<.004&&s.t===0){s.a=0;s.n=null;}mx=Math.max(mx,s.a);
    for(let b=0;b<FR_B;b++){const j=i*FR_B+b;const n=s.n;const av=n?s.a:0;if(Aa[j]!==av){Aa[j]=av;dirty=true;}if(!n)continue;
      const D=FR_TREE[n.type][b],sd0=(Math.imul(n.id|0,2654435761)>>>0)/4294967296,sb=frFract(sd0*(b+3.17)*13.7),side=(D[2]||(frFract(sd0*7.9+b*.61)<.5?-1:1))*(D[3]||1);   // merkki = puoli, suuruus = leveyskerroin
      const vals=[n.x,s.y!==undefined?s.y:n.y,n.z,n.s],pv=[D[0]*(.97+.06*sb),D[1]*(.97+.06*frFract(sb*5.3)),side,frFract(sd0*31.7+b*.37)];
      const q0=frFract(sd0*53.3+b*.291);let kd=q0<FR_KIND_P[0]?1:q0<FR_KIND_P[1]?2:0;if(kd===1&&!D[2]&&n.type!=='kuusi')kd=0;   // reunaa mukaileva vain reunasäteestä (kuusella kaikki ovat reunoja)
      const cv=[kd,D[1],n.type==='kuusi'?1:-1,0];
      for(let q=0;q<4;q++){if(B[j*4+q]!==vals[q]){B[j*4+q]=vals[q];dirty=true;}if(Pp[j*4+q]!==pv[q]){Pp[j*4+q]=pv[q];dirty=true;}if(Cc[j*4+q]!==cv[q]){Cc[j*4+q]=cv[q];dirty=true;}}}}
  if(dirty){FR.iB.needsUpdate=FR.iP.needsUpdate=FR.iA.needsUpdate=FR.iC.needsUpdate=true;}
  FR.dark=lerp(FR.dark,FR.fly>0?0:FR.darkT,kExp(FR_DK_T,dt));FR.U.uK.value=FR.k*FR_A*(1+FR_DK*FR.dark);if(scene.fog)FR.U.uFog.value.set(scene.fog.near,scene.fog.far);FR.U.uTime.value=typeof playTime==='number'?playTime:0;   // v4.25 pimeässä kirkkaampi
  FR.U.uR.value.set(FR_RANGE-FR_EDGE+FR.fly,FR_RANGE+FR.fly);   // piirtomatka (DEV-lennossa + korkeus)
  FR.U.uCol.value.setRGB(1,.8,.48).lerp(sun.color,.3);FR.U.uCol2.value.setRGB(1,.97,.9).lerp(sun.color,.12);
  FR.mesh.visible=FR.k>.003&&mx>.004;}
function frFract(x){return x-Math.floor(x);}
/* v4.26 puun tyven korkeus kuten resources.js setNodeMatrix (rinteessä puu upotetaan) */
function frBaseY(n){let k=.05;if(!n.dun&&typeof groundSlope==='function'){const [gx,gz]=groundSlope(n.x,n.z);k+=Math.min(.6,Math.hypot(gx,gz)*(n.def&&n.def.r||.3)*n.s*1.3);}return n.y-k;}
