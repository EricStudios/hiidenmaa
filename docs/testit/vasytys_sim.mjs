// v3.59 (v3.81 kela) väsytyksen simulaatio ("kävele taaksepäin ja odota"): ajaa pelin oman fpFxStep-funktion (js/fishphys.js) ilman selainta.
// Käyttö: node docs/testit/vasytys_sim.mjs  → taulukko: onnistumis-%, keskikesto, katkeamiset eri pelitavoilla.
// Onki (ei kelaa): hyvä = kävelee taaksepäin ja pysähtyy, kun kala vetää (tauko-merkki); huono = kävelee koko ajan; juoksija = juoksee, mutta pysähtyy vedon ajaksi.
// v3.81 kelallinen vapa (vasen pohjassa koko ajan): hyvä = kävelee taaksepäin vain, kun merkki näyttää nuolet (vahva kala jumissa);
//   kelaa aina = ei kävele koskaan; huono = kävelee koko ajan (myös syöksyissä → katkeaa).
import fs from 'fs';
const src=fs.readFileSync(new URL('../../js/fishphys.js',import.meta.url),'utf8');
const grab=n=>{const i=src.indexOf(n);if(i<0)throw n;let d=0,j=src.indexOf('{',i);for(;j<src.length;j++){if(src[j]==='{')d++;else if(src[j]==='}'&&--d===0)break;}return src.slice(i,j+1)+(n.startsWith('const')?';':'');};
const code=['const FPX=','function fpWrap(','function fpTurn(','function fpFxNew(','function fpFxWait(','function fpFxWalk(','function fpFxStep('].map(grab).join('\n');
const M=new Function(code+';return {FPX,fpFxNew,fpFxStep,fpFxWait,fpFxWalk};')();
let seed=1;const R=()=>{seed=(seed*16807)%2147483647;return (seed-1)/2147483646;};
function run(kg,S,lineKg,virv,hard,pol,reelSpd=1.25,maxT=180){const dt=1/30,F=M.fpFxNew(kg,S,0,12,0,0,hard);let L=12,px=0,pz=0,t=0;
  for(;t<maxT;t+=dt){const r=Math.hypot(F.x-px,F.z-pz);
    let v,reel=false;if(!virv)v=pol==='huono'?4.6:M.fpFxWait(F)?0:pol==='juoksija'?8:4.6;   // m/s taaksepäin
    else{reel=true;v=pol==='huono'?4.6:pol==='hyvä'&&M.fpFxWalk(F)?4.6:0;}
    if(v){const k=v*dt/Math.max(.5,r);px-=(F.x-px)*k;pz-=(F.z-pz)*k;}
    const res=M.fpFxStep(F,{tx:px,tz:pz,L,bv:v,virv,reel,reelV:virv?1.1*reelSpd*1.4:0,give:virv?null:12+M.FPX.GIVE-L,lineKg,keep:false},dt,R);
    L=Math.max(1.2,L+res.dL);
    if(res.ev)return {ok:false,ev:res.ev,t};
    if(F.z<.5||virv&&Math.hypot(F.x-px,F.z-pz)<1.4)return {ok:true,t};   // v3.81 kelalla kala kelataan kärjen alle (peli nostaa alle 1,4 m:stä)   // ranta = z 0 (pelaaja aloitti rannalta ja käveli maalle): kala vedetty rantaan
  }return {ok:false,ev:'aika',t};}
const fish=[['ahven',.4,.3],['lahna',2.2,.6],['hauki',6,.75],['hauki',10,.9],['lohi',13,.95]];
const gear=[['onki (pellava)',3,false],['virveli kupari',3*1.25,true,1.25],['virveli hiisikela',3*1.25,true,1.6],['hiidenvapa+hiidensiima',3*1.5*1.9,false]];
for(const [gn,lk,virv,rs] of gear){const pols=virv?['hyvä','kelaa aina','huono']:['hyvä','huono','juoksija'];console.log(`\n== ${gn} (siima ${lk.toFixed(1)} kg) ==`);
  for(const [n,kg,S] of fish)for(const hard of [false,true]){const row=[];for(const pol of pols){let ok=0,tt=0,ev={};const N=200;for(let i=0;i<N;i++){const r=run(kg,S,lk,virv,hard,pol,rs);if(r.ok){ok++;tt+=r.t;}else ev[r.ev]=(ev[r.ev]||0)+1;}
      row.push(`${pol}: ${Math.round(ok/N*100)} % ${ok?(tt/ok).toFixed(1)+' s':''}${Object.keys(ev).length?' '+JSON.stringify(ev):''}`);}
    console.log(`${n} ${kg} kg ${hard?'HAASTAVA':'tavallinen'}`.padEnd(26),row.join(' | '));}}
