// v3.54 väsytyksen simulaatio ("vapa vastaan kala"): ajaa pelin oman fpFxStep-funktion (js/fishphys.js) ilman selainta.
// Käyttö: node docs/testit/vasytys_sim.mjs  → taulukko: onnistumis-%, keskikesto, katkeamiset (hyvä vs. huono pelitapa, onki vs. virveli).
import fs from 'fs';
const src=fs.readFileSync(new URL('../../js/fishphys.js',import.meta.url),'utf8');
const grab=n=>{const i=src.indexOf(n);if(i<0)throw n;let d=0,j=src.indexOf('{',i);for(;j<src.length;j++){if(src[j]==='{')d++;else if(src[j]==='}'&&--d===0)break;}return src.slice(i,j+1)+(n.startsWith('const')?';':'');};
const code=['const FPX=','function fpWrap(','function fpTurn(','function fpFxNew(','function fpFxStep('].map(grab).join('\n');
const M=new Function(code+';return {FPX,fpFxNew,fpFxStep,fpWrap};')();
let seed=1;const R=()=>{seed=(seed*16807)%2147483647;return (seed-1)/2147483646;};
function run(kg,S,lineKg,virv,good,maxT=180){const dt=1/30,F=M.fpFxNew(kg,S,0,12,0,0);let L=12,lift=0,px=0,pz=0,t=0,tired=-1,maxT_=0;
  for(;t<maxT;t+=dt){const out=Math.atan2(F.x-px,F.z-pz),r=Math.hypot(F.x-px,F.z-pz);
    let look=out,hold=false,walk=0;
    /* v3.58: nappi ei tee mitään väsytyksessä (FPX.BTN 0) → ohjaus vain kävelyllä ja katseella */
    if(good){look=F.mode==='run'&&F.lat?out-F.lat*.6:out+.35;
      if(F.T>.8&&F.mode!=='roll')walk=2.5;else if(F.mode==='roll'||F.T<.5)walk=-1.6;}   // hyvä: vapa vastaan kala, antaa siimaa kävelemällä kohti punaisella, raahaa vihreällä
    else{look=out;walk=-1.2;}   // huono: vapa suoraan kalaan, raahaa koko ajan
    hold=!!M.FPX.BTN&&hold;
    if(walk){const k=walk*dt/Math.max(.5,r);px+=(F.x-px)*k;pz+=(F.z-pz)*k;}
    if(!virv){lift=hold?Math.min(1,lift+dt*.9):Math.max(0,lift-dt*M.FPX.LOWER_V);}
    const Le=Math.max(.5,L-(virv?0:lift*2.2));
    const res=M.fpFxStep(F,{tx:px,tz:pz,L:Le,hold,virv,reelV:virv?2.2:0,lineKg,keep:false,look},dt,R);
    if(virv)L=Math.max(1.2,L+res.dL);maxT_=Math.max(maxT_,F.T);
    if(res.ev)return {ok:false,ev:res.ev,t};
    if(F.mode==='roll'&&tired<0)tired=t;
    const rr=Math.hypot(F.x-px,F.z-pz),lk=kg<=M.FPX.LIFT_KG*lineKg/M.FPX.LINE_KG;   // nostettava (pelissä fpLiftKg)
    if(F.z<.5||rr<2.2&&(lk||F.mode==='roll'))return {ok:true,t,tired};   // ranta = z 0 (pelaaja seisoi rannalla): kala raahattu rantaan tai nostettu
  }return {ok:false,ev:'aika',t};}
const fish=[['ahven',.2,.2],['lahna',1.5,.45],['hauki',4,.55],['hauki',8,.78],['lohi',11,.92]];
const gear=[['onki (pellava)',3,false],['virveli kupari',3*1.25,true],['hiidenvapa+hiidensiima',3*1.5*1.9,false]];
for(const [gn,lk,virv] of gear){console.log(`\n== ${gn} (siima ${lk.toFixed(1)} kg) ==`);
  for(const [n,kg,S] of fish){const row=[];for(const good of [true,false]){let ok=0,tt=0,ev={};const N=200;for(let i=0;i<N;i++){const r=run(kg,S,lk,virv,good);if(r.ok){ok++;tt+=r.t;}else ev[r.ev]=(ev[r.ev]||0)+1;}
      row.push(`${good?'hyvä':'huono'}: ${Math.round(ok/N*100)} % ${ok?(tt/ok).toFixed(1)+' s':''} ${JSON.stringify(ev)}`);}
    console.log(`${n} ${kg} kg`.padEnd(14),row.join(' | '));}}
