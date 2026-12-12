/* Hiidenmaa – collision.js
   Törmäysruudukko: laatikot ja ympyrät, maan korkeus, kattojen tarkistus */
'use strict';

/* ---------------- COLLISION GRID ---------------- */
const CELL=8, CG=new Map();
const ck=(cx,cz)=>(cx+600)*2000+(cz+600);
function gridAdd(c){const x0=Math.floor(c.minX/CELL),x1=Math.floor(c.maxX/CELL),z0=Math.floor(c.minZ/CELL),z1=Math.floor(c.maxZ/CELL);c.cells=[];for(let x=x0;x<=x1;x++)for(let z=z0;z<=z1;z++){const k=ck(x,z);let a=CG.get(k);if(!a){a=[];CG.set(k,a);}a.push(c);c.cells.push(k);}}
function gridRemove(c){for(const k of c.cells||[]){const a=CG.get(k);if(a){const i=a.indexOf(c);if(i>=0)a.splice(i,1);}}c.cells=[];}
let qid=0;
function gridQuery(x,z,r,out){out.length=0;qid++;const x0=Math.floor((x-r)/CELL),x1=Math.floor((x+r)/CELL),z0=Math.floor((z-r)/CELL),z1=Math.floor((z+r)/CELL);for(let gx=x0;gx<=x1;gx++)for(let gz=z0;gz<=z1;gz++){const a=CG.get(ck(gx,gz));if(a)for(const c of a){if(c.q!==qid&&!c.off){c.q=qid;out.push(c);}}}return out;}
function addCircle(x,z,r,y0,y1,owner){const c={t:'c',x,z,r,minX:x-r,maxX:x+r,minZ:z-r,maxZ:z+r,minY:y0,maxY:y1,owner};gridAdd(c);return c;}
function addBox(minX,minY,minZ,maxX,maxY,maxZ,owner){const c={t:'b',minX,minY,minZ,maxX,maxY,maxZ,owner};gridAdd(c);return c;}
const STEPUP=.55, _cl=[];
function groundAt(x,z,r,feet){
  let g=terrainH(x,z);
  gridQuery(x,z,r+.1,_cl);
  for(const c of _cl){if(c.t==='c'&&c.ground){if(c.off||c.maxY>feet+STEPUP+.01||c.maxY<=g)continue;const d2=dist2(x,z,c.x,c.z),rr=c.r*(c.gr||1)+r*.35;if(d2<rr*rr){const gy=c.maxY-(c.dr?c.dr*Math.min(1,d2/(c.r*c.r)):0);if(gy>g)g=gy;}continue;}   // v2.04: ympyrä lattiana (linnakkeen muurin harja); v2.63 kivet (gr = kantava osuus säteestä, dr = pinnan lasku reunalle), tynnyrit
    if(c.t!=='b'||c.noGround)continue;if(c.maxY>feet+STEPUP+.01)continue;
    const cx=clamp(x,c.minX,c.maxX),cz=clamp(z,c.minZ,c.maxZ);if(dist2(x,z,cx,cz)<(r*.7)**2&&c.maxY>g)g=c.maxY;}
  return g;
}
/* v2.98 teltta: 'crouch'-laatikko on matala sisäkatto (seisova pelaaja ei mahdu, kyykyssä mahtuu). COL_CROUCH asetetaan pelaajan
   törmäyksen ajaksi (player.js). tentCeil = onko pelaajan kohdalla tällainen katto (pakotettu kyykky, olennot eivät näe, ei hyppyä). */
let COL_CROUCH=false;
function tentCeil(x,z,feet){gridQuery(x,z,.4,_cl);for(const c of _cl)if(c.crouchOk&&x>c.minX-.05&&x<c.maxX+.05&&z>c.minZ-.05&&z<c.maxZ+.05&&c.minY>feet+.6&&c.minY<feet+1.85){
    const o=c.owner;if(o&&o.t==='teltta'){const a=o.rot*Math.PI/4,dx=x-o.x,dz=z-o.z,lx=dx*Math.cos(a)-dz*Math.sin(a),lz=dx*Math.sin(a)+dz*Math.cos(a);if(Math.abs(lx)>TENT_IN+.05||Math.abs(lz)>TENT.L/2+.05)continue;}   // tarkka: teltan omissa koordinaateissa (vinossa laatikot ovat isompia)
    return c;}return null;}
function collideXZ(p,r,h,feet,hitList){
  gridQuery(p.x,p.z,r+1.5,_cl);
  for(const c of _cl){
    if(c.crouchOk&&COL_CROUCH)continue;   // v2.98 teltan matala katto: kyykyssä mahtuu alle
    if(c.maxY<=feet+STEPUP||c.minY>=feet+h)continue;
    if(c.t==='c'){const dx=p.x-c.x,dz=p.z-c.z,d=Math.hypot(dx,dz),m=r+c.r;if(d<m&&d>1e-5){p.x+=dx/d*(m-d);p.z+=dz/d*(m-d);if(hitList)hitList.push(c);}}
    else{const cx=clamp(p.x,c.minX,c.maxX),cz=clamp(p.z,c.minZ,c.maxZ),dx=p.x-cx,dz=p.z-cz,d2=dx*dx+dz*dz;
      if(d2<r*r){if(hitList)hitList.push(c);
        if(d2>1e-8){const d=Math.sqrt(d2);p.x+=dx/d*(r-d);p.z+=dz/d*(r-d);}
        else{const l=p.x-c.minX,rr=c.maxX-p.x,b=p.z-c.minZ,f=c.maxZ-p.z,mn=Math.min(l,rr,b,f);if(mn===l)p.x=c.minX-r;else if(mn===rr)p.x=c.maxX+r;else if(mn===b)p.z=c.minZ-r;else p.z=c.maxZ+r;}}}
  }
}
function ceilingAt(x,z,r,head){let m=Infinity;gridQuery(x,z,r,_cl);for(const c of _cl){if(c.t!=='b'||c.crouchOk)continue;if(c.minY>=head-.3&&c.minY<m){const cx=clamp(x,c.minX,c.maxX),cz=clamp(z,c.minZ,c.maxZ);if(dist2(x,z,cx,cz)<r*r*.5)m=c.minY;}}return m;}
// Näköyhteys pisteestä A pisteeseen B: ei rakenteita välissä (päiden .4 m ohitetaan).
// doors=true: ovet (myös suljetut) estävät, esim. iskuissa. Ilman sitä ovet eivät estä näköyhteyttä.
function losClear(ax,ay,az,bx,by,bz,doors){const dx=bx-ax,dy=by-ay,dz=bz-az,L=Math.hypot(dx,dy,dz);
  for(let t=.4;t<L-.4;t+=.3){const k=t/L;if(pointBlocked(ax+dx*k,ay+dy*k,az+dz*k,doors,false,true))return false;}return true;}   // v2.07: lasi ei estä näkemistä
/* v4.14 PUDOTETUT ESINEET JA ULOTTUMA (käyttäjä 12.12.: esine ei saa mennä seinän läpi, KORJAUKSET 165).
   dropHit = esineen (säde DROP_R) kohdalla on rakenne: laatikot (seinät, ovet, katot, kalusteet) ja ympyrät (puut, kivet). Avoin ovi on `off`.
   reachClear = käden ulottuma A → B: rakennetun osan laatikko (ei kohteen omaa `ex`) tai linnakkeen muuri estää; lasi estää, kyykkykatto ei. */
const DROP_R=.15,REACH_END=.3;
function dropHit(x,y,z,r){r=r??DROP_R;gridQuery(x,z,r+.1,_cl);for(const c of _cl){if(c.t==='c'){if(y>c.minY-.05&&y<c.maxY+.05&&(x-c.x)**2+(z-c.z)**2<(c.r+r)**2)return true;continue;}
    if(x>c.minX-r&&x<c.maxX+r&&z>c.minZ-r&&z<c.maxZ+r&&y>c.minY-.05&&y<c.maxY+.05)return true;}return false;}
function reachClear(ax,ay,az,bx,by,bz,ex){const dx=bx-ax,dy=by-ay,dz=bz-az,L=Math.hypot(dx,dy,dz);
  for(let t=.25;t<L-REACH_END;t+=.12){const k=t/L,x=ax+dx*k,y=ay+dy*k,z=az+dz*k;gridQuery(x,z,.1,_cl);
    for(const c of _cl){if(c.t==='c'){if(c.lw&&y>c.minY&&y<c.maxY&&(x-c.x)**2+(z-c.z)**2<c.r*c.r)return false;continue;}
      const o=c.owner;if(c.crouchOk||!o||o===ex||!o.t||!PIECES[o.t])continue;if(x>c.minX&&x<c.maxX&&z>c.minZ&&z<c.maxZ&&y>c.minY&&y<c.maxY)return false;}}
  return true;}
/* v1.98: nuolen tarkka osuma – laatikot ilman 15 cm:n marginaalia (2 cm), ympyrät (puut, kivet, tukit) tarkalleen, suljetut ovet estävät (avoin ovi on `off`).
   Nuoli pysähtyy siihen pintaan, johon kärki osuu (ei seinän sisään eikä sen läpi; liike pilkotaan askeliin, ks. state.js arrowStep). */
function arrowBlocked(x,y,z){gridQuery(x,z,.1,_cl);for(const c of _cl){if(c.t==='c'){if(y>c.minY&&y<c.maxY&&(x-c.x)**2+(z-c.z)**2<c.r*c.r)return true;continue;}
  if(c.t==='b'&&x>c.minX-.02&&x<c.maxX+.02&&z>c.minZ-.02&&z<c.maxZ+.02&&y>c.minY-.02&&y<c.maxY+.02)return true;}return false;}
// v1.39 (lista 4, extra 1): circ = myös ympyräosumat (puut, kivet, tukit, linnakkeen muuri) – nuolet ja veripisarat eivät mene niiden läpi
function pointBlocked(x,y,z,doors,circ,seeThru){gridQuery(x,z,.2,_cl);for(const c of _cl){if(c.t==='c'){if(!circ&&!c.lw)continue;   /* v2.63 lw = linnakkeen muuri estää aina (näköyhteys) */if(y>c.minY&&y<c.maxY&&(x-c.x)**2+(z-c.z)**2<(c.r+.05)**2)return true;continue;}if(c.t!=='b'||(c.door&&!doors)||(seeThru&&c.glass))continue;if(x>c.minX-.15&&x<c.maxX+.15&&z>c.minZ-.15&&z<c.maxZ+.15&&y>c.minY-.15&&y<c.maxY+.15)return true;}return false;}
