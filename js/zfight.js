'use strict';
/* v3.98 käyttäjä: "objektit jakaa saman pinnan eli lagivasti näyttäytyy kumpikin pinta" (esim. juhlapöydän liinat) – PÄÄLLEKKÄISET PINNAT (z-fighting).
   zfightScan(root) etsii mallista eri meshien kolmiot, jotka ovat samassa tasossa (alle ZF_EPS m) ja peittävät toisiaan yli ZF_AREA m²
   (kolmiot ryhmitellään tason mukaan, joten haku on nopea). zfightFix(root,key) korjaa löydökset: parin PIENEMPI osa paisutetaan ZF_GROW m
   (sivua kohden puolet) vain päällekkäisen pinnan suunnassa – yksityiskohta jää aina päälle eikä välky, eikä ohut osa paksunnu muihin suuntiin. Litteä osa siirretään pinnan normaalin suuntaan. Korjaus tallennetaan
   tyyppikohtaisesti (ZF_CACHE), joten haku tehdään kerran per malli. Käytössä: buildPieceMesh (pieces.js) ja makeHeld (models.js).
   Tarkistus: tools/zfight.mjs ja tarkistusrivi 'v3.98 ei päällekkäisiä pintoja'. KORJAUKSET 154. */
const ZF_EPS=.0015,ZF_AREA=2e-5,ZF_GROW=.004,ZF_CACHE=new Map();
const _zv=[new THREE.Vector3(),new THREE.Vector3(),new THREE.Vector3()],_zn=new THREE.Vector3(),_zt=new THREE.Vector3();
function zfVisible(o,root){for(let p=o;p&&p!==root.parent;p=p.parent)if(!p.visible)return false;return true;}
function zfMeshes(root){const L=[];root.traverse(o=>{if(o.isMesh&&o.geometry&&o.geometry.attributes&&o.geometry.attributes.position)L.push(o);});return L;}
function zfTris(root,meshes){root.updateMatrixWorld(true);const out=[];
  meshes.forEach((o,mi)=>{if(!zfVisible(o,root))return;const g=o.geometry,P=g.attributes.position,I=g.index,n=I?I.count:P.count,M=o.matrixWorld;
    const mats=Array.isArray(o.material)?o.material:[o.material],grp=g.groups&&g.groups.length?g.groups:[{start:0,count:n,materialIndex:0}];
    for(const G of grp){const m=mats[G.materialIndex||0]||mats[0];if(!m||m.visible===false||m.colorWrite===false||m.depthTest===false)continue;
      const ds=m.side===THREE.DoubleSide,tr=!!m.transparent&&m.opacity<.98;
      for(let k=G.start;k<Math.min(n,G.start+G.count);k+=3){const v=[0,1,2].map(j=>new THREE.Vector3().fromBufferAttribute(P,I?I.getX(k+j):k+j).applyMatrix4(M));
        _zn.subVectors(v[1],v[0]).cross(_zt.subVectors(v[2],v[0]));const a=_zn.length()/2;if(a<1e-7)continue;const nn=_zn.clone().normalize();
        out.push({mi,m,v,n:nn,d:nn.dot(v[0]),ds,tr});if(ds){const fn=nn.clone().negate();out.push({mi,m,v,n:fn,d:fn.dot(v[0]),ds,tr,flip:1});}}}});
  return out;}
function zfClip(poly,a,b){const out=[];const side=p=>(b.x-a.x)*(p.y-a.y)-(b.y-a.y)*(p.x-a.x);for(let i=0;i<poly.length;i++){const P=poly[i],Q=poly[(i+1)%poly.length],sp=side(P),sq=side(Q);
    if(sp>=0)out.push(P);if((sp>=0)!==(sq>=0)){const t=sp/(sp-sq);out.push({x:P.x+(Q.x-P.x)*t,y:P.y+(Q.y-P.y)*t});}}return out;}
function zfArea(p){let s=0;for(let i=0;i<p.length;i++){const a=p[i],b=p[(i+1)%p.length];s+=a.x*b.y-b.x*a.y;}return s/2;}
function zfOverlap(A,B,n){const u=Math.abs(n.x)<.9?new THREE.Vector3(1,0,0):new THREE.Vector3(0,1,0);u.sub(n.clone().multiplyScalar(u.dot(n))).normalize();const w=new THREE.Vector3().crossVectors(n,u);
  const pr=v=>({x:v.dot(u),y:v.dot(w)});let a=A.map(pr),b=B.map(pr);if(zfArea(a)<0)a.reverse();if(zfArea(b)<0)b.reverse();let p=a;for(let i=0;i<b.length&&p.length>2;i++)p=zfClip(p,b[i],b[(i+1)%b.length]);return p.length>2?Math.abs(zfArea(p)):0;}
/* palauttaa parit {i,j (meshien indeksit), area, dd, n}; opt.all = myös sama materiaali ilman tekstuuria (ei näy) */
function zfightScan(root,opt={}){const meshes=opt.meshes||zfMeshes(root),T=zfTris(root,meshes),eps=opt.eps||ZF_EPS,minA=opt.area||ZF_AREA,B=new Map(),res=new Map();
  const nk=n=>Math.round(n.x*50)+','+Math.round(n.y*50)+','+Math.round(n.z*50);
  for(const t of T){const k=nk(t.n)+'|'+Math.round(t.d/.004);(B.get(k)||B.set(k,[]).get(k)).push(t);}
  for(const [k,L] of B){const [nn,dq]=k.split('|');const cand=[L,B.get(nn+'|'+(+dq+1))||[]];
    for(let ci=0;ci<2;ci++){const L2=cand[ci];for(let i=0;i<L.length;i++){const A=L[i];for(let j=ci?0:i+1;j<L2.length;j++){const C=L2[j];if(A.mi===C.mi)continue;
      if(A.n.dot(C.n)<.9995)continue;const dd=Math.abs(A.d-C.d);if(dd>=eps-1e-6)continue;if(A.tr&&C.tr)continue;
      if(!opt.all){if(A.m===C.m&&!A.m.map)continue;const a=A.m,c=C.m;if(!a.map&&!c.map&&a.color&&c.color&&a.color.equals(c.color)&&a.type===c.type&&(!a.emissive||!c.emissive||a.emissive.equals(c.emissive)))continue;}
      const ar=zfOverlap(A.v,C.v,A.n);if(ar<minA*.05)continue;
      const i0=Math.min(A.mi,C.mi),j0=Math.max(A.mi,C.mi),key=i0+'|'+j0,r=res.get(key)||{i:i0,j:j0,area:0,dd,n:A.n.clone()};r.area+=ar;r.dd=Math.min(r.dd,dd);res.set(key,r);}}}}
  return [...res.values()].filter(r=>r.area>=minA).map(r=>Object.assign(r,{a:meshes[r.i],b:meshes[r.j]}));}
function zfSize(o){const g=o.geometry;if(!g.boundingBox)g.computeBoundingBox();const s=g.boundingBox.getSize(new THREE.Vector3()),ws=o.getWorldScale(new THREE.Vector3());return s.multiply(ws);}
/* korjausoperaatio meshille: paisutus vain niillä paikallisilla akseleilla, joiden suuntaan päällekkäisyys on (ax = {x,y,z: taso}), tai litteän siirto */
function zfOp(o,n,ax){const s=zfSize(o),flat=Math.min(s.x,s.y,s.z)<1e-4;if(flat){const k=Math.max(ax.x,ax.y,ax.z),G=ZF_GROW*k,ln=n.clone();if(o.parent){const q=o.parent.getWorldQuaternion(new THREE.Quaternion()).invert();ln.applyQuaternion(q);}
    const ps=o.parent?o.parent.getWorldScale(new THREE.Vector3()):new THREE.Vector3(1,1,1);return ['m',+(ln.x*G/2/ps.x).toFixed(5),+(ln.y*G/2/ps.y).toFixed(5),+(ln.z*G/2/ps.z).toFixed(5)];}
  const g=o.geometry;const ls=g.boundingBox.getSize(new THREE.Vector3()),ws=o.getWorldScale(new THREE.Vector3()),c=g.boundingBox.getCenter(new THREE.Vector3());
  const f=a=>ax[a]>0&&ls[a]>1e-5?1+ZF_GROW*ax[a]/(ls[a]*ws[a]):1;return ['s',+f('x').toFixed(5),+f('y').toFixed(5),+f('z').toFixed(5),+c.x.toFixed(4),+c.y.toFixed(4),+c.z.toFixed(4)];}
/* maailman normaali → meshin paikallinen akseli (x/y/z), jonka suuntaan pinta on */
function zfAxis(o,n){const q=o.getWorldQuaternion(new THREE.Quaternion()).invert(),l=n.clone().applyQuaternion(q),a=[Math.abs(l.x),Math.abs(l.y),Math.abs(l.z)];return a[0]>=a[1]&&a[0]>=a[2]?'x':a[1]>=a[2]?'y':'z';}
function zfApply(o,op){if(op[0]==='m'){o.position.x+=op[1];o.position.y+=op[2];o.position.z+=op[3];return;}
  /* paisutus geometrian keskipisteen ympäri: skaala + kompensoiva siirto (keskipiste pysyy paikallaan) */
  const sx=op[1],sy=op[2],sz=op[3],c=new THREE.Vector3(op[4],op[5],op[6]);const before=c.clone().multiply(o.scale);o.scale.x*=sx;o.scale.y*=sy;o.scale.z*=sz;
  const after=c.clone().multiply(o.scale),dv=before.sub(after).applyQuaternion(o.quaternion);o.position.add(dv);}
/* Tasot: parissa pienempi osa (tasapelissä myöhemmin lisätty) on "päällä". Taso = 1 + alla olevien suurin taso (pisin ketju), enintään ZF_LV_MAX.
   Paisutus taso·ZF_GROW → samankokoiset ja ketjuuntuvat osat eivät jää uudelleen samaan tasoon. */
const ZF_LV_MAX=4;
/* opt.allow = Set: vain näitä meshejä saa muuttaa (haarniska: ei koskaan hahmon kehoa) */
function zfightFix(root,key,opt={}){const meshes=zfMeshes(root),AL=opt.allow;if(key!=null)key+='#'+meshes.length;let C=key!=null?ZF_CACHE.get(key):null;
  if(C){for(const [i,op] of C.ops)if(meshes[i])zfApply(meshes[i],op);root.updateMatrixWorld(true);return C.ops.length;}
  const ops=[];for(let round=0;round<3;round++){const R=zfightScan(root,{meshes});if(!R.length)break;
    const vol=i=>{const v=zfSize(meshes[i]);return v.x*v.y*v.z+1e-6*(v.x+v.y+v.z);},below=new Map(),nrm=new Map();
    for(const r of R){const va=vol(r.i),vb=vol(r.j);let top=Math.abs(va-vb)<1e-9?r.j:(va<vb?r.i:r.j);if(AL){const ai=AL.has(meshes[r.i]),aj=AL.has(meshes[r.j]);if(!ai&&!aj)continue;if(!ai||!aj)top=ai?r.i:r.j;}const bot=top===r.i?r.j:r.i;(below.get(top)||below.set(top,[]).get(top)).push(bot);(nrm.get(top)||nrm.set(top,[]).get(top)).push(r.n);}
    const lv=new Map(),seen=new Set();const L=i=>{if(lv.has(i))return lv.get(i);if(seen.has(i))return 0;seen.add(i);let m=0;for(const b of below.get(i)||[])m=Math.max(m,L(b)+1);m=Math.min(m,ZF_LV_MAX);lv.set(i,m);return m;};
    for(const i of below.keys()){const k=L(i);if(k<=0)continue;const ax={x:0,y:0,z:0};for(const n of nrm.get(i))ax[zfAxis(meshes[i],n)]=k;const op=zfOp(meshes[i],nrm.get(i)[0],ax);zfApply(meshes[i],op);ops.push([i,op]);}root.updateMatrixWorld(true);}
  if(key!=null)ZF_CACHE.set(key,{n:meshes.length,ops});return ops.length;}
