// ===== c01
ENDG.god=1;P.dead=false;P.hp=maxHp();if(P.inDun)devLeaveDun();for(const m of [...mobs])mobRemove(m);const L=LOC.circle;place(L.x+30,L.z+10,.77);settle(150);fig.g.visible=false;const y=terrainH(L.x,L.z);return cam([L.x+17,y+2.6,L.z+8],[L.x,y+3.4,L.z],55);
// ===== c02
ENDG.god=1;P.dead=false;P.hp=maxHp();if(P.inDun)devLeaveDun();for(const m of [...mobs])mobRemove(m);const s=findB('meadow',{seed:3});place(s.x+5,s.z,.33);settle(60);const d=spawnDrop('rautamiekka',1,s.x,s.h+1,s.z);for(let i=0;i<60;i++)g.update(1/30);fig.g.visible=false;const q=d.mesh.position;return cam([q.x+1.2,q.y+.6,q.z+.7],[q.x-.1,q.y,q.z],40);
// ===== c03
ENDG.god=1;P.dead=false;P.hp=maxHp();if(P.inDun)devLeaveDun();for(const m of [...mobs])mobRemove(m);let sp=null;for(let i=0;i<40000&&!sp;i++){const x=(Math.random()-.5)*600,z=(Math.random()-.5)*600;if(terrainH(x,z)<-1.6&&wbAt(x,z)&&wbAt(x,z).type==='lake'){for(let a=0;a<16;a++){const px=x+Math.cos(a/16*TAU)*9,pz=z+Math.sin(a/16*TAU)*9;if(terrainH(px,pz)>.4){sp={x,z,px,pz};break;}}}}
place(sp.px,sp.pz,.74);invAdd('onki',1);const o=inv.find(q=>q&&q.id==='onki');const rg=rigOf(o);if(!rg.line){rg.line='pellavasiima';rg.lw=1;}if(!o.eq)toggleEquip(o);updateGear();
camYaw=Math.atan2(-(sp.x-P.pos.x),-(sp.z-P.pos.z));P.yaw=camYaw+Math.PI;settle(40);try{fishClick();for(let i=0;i<200&&FS.st==='fly';i++)g.update(1/30);}catch(e){}settle(30);
const dx=sp.x-P.pos.x,dz=sp.z-P.pos.z,l=Math.hypot(dx,dz),ux=dx/l,uz=dz/l;const Y=P.pos.y;return cam([P.pos.x-ux*3.2+uz*2.4,Y+2.1,P.pos.z-uz*3.2-ux*2.4],[P.pos.x+ux*5,Y+.6,P.pos.z+uz*5],50);
// ===== c04
ENDG.god=1;P.dead=false;P.hp=maxHp();if(P.inDun)devLeaveDun();for(const m of [...mobs])mobRemove(m);const s=findB('meadow',{seed:11});place(s.x+1.6,s.z,.93);addPiece('nuotio',s.x,terrainH(s.x,s.z),s.z,0);const pc=pieces[pieces.length-1];pc.data.fuel=200;pc.data.burn=1;camYaw=-Math.PI/2;P.yaw=camYaw+Math.PI;settle(120);
const Y=terrainH(s.x,s.z);return cam([s.x-2.6,Y+1.3,s.z+2.4],[s.x+.6,Y+.8,s.z],50);
// ===== c05
ENDG.god=1;P.dead=false;P.hp=maxHp();if(P.inDun)devLeaveDun();for(const m of [...mobs])mobRemove(m);const s=findB('forest',{seed:5});place(s.x+14,s.z,.79);settle(60);fig.g.visible=false;const m=spawnMob('susi',s.x,s.z,{noBorn:1});m.yaw=Math.PI/2;for(let i=0;i<3;i++)g.update(1/30);const q=m.pos;return cam([q.x+3.4,q.y+1.1,q.z+1.6],[q.x,q.y+.6,q.z],48);
// ===== c06
ENDG.god=1;P.dead=false;P.hp=maxHp();if(P.inDun)devLeaveDun();for(const m of [...mobs])mobRemove(m);const C=CAMPS[0];place(C.x+9,C.z+4,.38);settle(150);fig.g.visible=false;const Y=terrainH(C.x,C.z);return cam([C.x+8,Y+2.4,C.z+6],[C.x,Y+.8,C.z],52);
// ===== c07
ENDG.god=1;P.dead=false;P.hp=maxHp();if(P.inDun)devLeaveDun();for(const m of [...mobs])mobRemove(m);const s=findB('beach',{seed:7,test:(x,z,h)=>h<2.5&&terrainH(x+12,z)<-1||terrainH(x-12,z)<-1||terrainH(x,z+12)<-1||terrainH(x,z-12)<-1});place(s.x,s.z,.765);
let bx=0,bz=0;for(let a=0;a<16;a++){const X=s.x+Math.cos(a/16*TAU)*20,Z=s.z+Math.sin(a/16*TAU)*20;if(terrainH(X,Z)<-1.5){bx+=Math.cos(a/16*TAU);bz+=Math.sin(a/16*TAU);}}const l=Math.hypot(bx,bz)||1;bx/=l;bz/=l;
camYaw=Math.atan2(-bx,-bz);P.yaw=camYaw+Math.PI;settle(120);const Y=P.pos.y;return cam([P.pos.x-bx*4.5+bz*1.5,Y+2,P.pos.z-bz*4.5-bx*1.5],[P.pos.x+bx*20,Y+1.2,P.pos.z+bz*20],55);
// ===== c08
ENDG.god=1;P.dead=false;P.hp=maxHp();if(P.inDun)devLeaveDun();for(const m of [...mobs])mobRemove(m);const s=findB('mountain',{seed:2,hmin:22,hmax:30});place(s.x,s.z,.42);settle(120);fig.g.visible=false;let best=null;for(let a=0;a<24;a++){const X=s.x+Math.cos(a/24*TAU)*60,Z=s.z+Math.sin(a/24*TAU)*60,h=terrainH(X,Z);if(!best||h>best.h)best={X,Z,h};}
return cam([s.x,s.h+3,s.z],[best.X,best.h,best.Z],55);
// ===== c09
ENDG.god=1;P.dead=false;P.hp=maxHp();if(P.inDun)devLeaveDun();for(const m of [...mobs])mobRemove(m);const s=findB('meadow',{seed:21});place(s.x+22,s.z+6,.3);settle(80);fig.g.visible=false;const a=spawnMob('peura',s.x,s.z,{noBorn:1}),b2=spawnMob('peura',s.x+2.5,s.z+1.6,{noBorn:1});a.yaw=1;b2.yaw=2.4;for(let i=0;i<3;i++)g.update(1/30);const y=terrainH(s.x,s.z);return cam([s.x+6,y+1.6,s.z+3],[s.x+1,y+1,s.z+.6],50);
// ===== c10
ENDG.god=1;P.dead=false;P.hp=maxHp();if(P.inDun)devLeaveDun();for(const m of [...mobs])mobRemove(m);const s=findB('forest',{seed:23});place(s.x+15,s.z,.45);settle(80);fig.g.visible=false;const m=spawnMob('hiisi',s.x,s.z,{noBorn:1});m.yaw=1.4;for(let i=0;i<3;i++)g.update(1/30);const q=m.pos;return cam([q.x+3.2,q.y+1.4,q.z+1.4],[q.x,q.y+1,q.z],50);
// ===== c11
ENDG.god=1;P.dead=false;P.hp=maxHp();if(P.inDun)devLeaveDun();for(const m of [...mobs])mobRemove(m);const L=LOC.barrow;place(L.x+30,L.z+8,.72);settle(150);fig.g.visible=false;const Y=terrainH(L.x+28,L.z+7);return cam([L.x+28,Y+3,L.z+7],[L.x,Y+1.5,L.z],55);
// ===== c12
ENDG.god=1;P.dead=false;P.hp=maxHp();if(P.inDun)devLeaveDun();for(const m of [...mobs])mobRemove(m);devTpPortal('portal1');dayT=.8;weather={cur:'selkea',until:playTime+1e6};const F=portalFront('portal1');camYaw=Math.atan2(F.fx,F.fz);settle(150);const Lp=LOC.portal1,Y=terrainH(F.x,F.z);
return cam([F.x+(F.x-Lp.x)*.6,Y+1.9,F.z+(F.z-Lp.z)*.6],[Lp.x,Y+2.3,Lp.z],55);
// ===== c13
ENDG.god=1;P.dead=false;P.hp=maxHp();if(P.inDun)devLeaveDun();for(const m of [...mobs])mobRemove(m);const L=LOC.circle;place(L.x+20,L.z+20,.75);settle(100);fig.g.visible=false;const m=spawnMob('vartija',L.x+2,L.z+2,{noBorn:1});m.devSpawn=1;m.yaw=.8;for(let i=0;i<3;i++)g.update(1/30);const q=m.pos;const L2=LOC.circle,dx=q.x-L2.x,dz=q.z-L2.z,dl=Math.hypot(dx,dz)||1;return cam([q.x+dx/dl*7.5+dz/dl*1.5,q.y+1.3,q.z+dz/dl*7.5-dx/dl*1.5],[q.x,q.y+2.6,q.z],55);
// ===== c14
ENDG.god=1;P.dead=false;P.hp=maxHp();if(P.inDun)devLeaveDun();for(const m of [...mobs])mobRemove(m);const R=LOC.rune2;place(R.x+5,R.z+3,.7);settle(150);fig.g.visible=false;const Y=terrainH(R.x,R.z);return cam([R.x+3.6,Y+1.5,R.z+2.4],[R.x,Y+1.3,R.z],50);
// ===== c15
ENDG.god=1;P.dead=false;P.hp=maxHp();if(P.inDun)devLeaveDun();for(const m of [...mobs])mobRemove(m);const s=findB('koivu',{seed:8});place(s.x,s.z,.28);settle(150);camYaw=.6;P.yaw=camYaw+Math.PI;settle(10);return cam([s.x+3.2,s.h+1.8,s.z+3.2],[s.x-6,s.h+2,s.z-6],55);
// ===== c16
ENDG.god=1;P.dead=false;P.hp=maxHp();if(P.inDun)devLeaveDun();for(const m of [...mobs])mobRemove(m);const s=findB('suo',{seed:6});place(s.x,s.z,.26,'sumu');settle(150);fig.g.visible=false;return cam([s.x,s.h+1.6,s.z],[s.x+10,s.h+1,s.z+3],55);
// ===== c17
ENDG.god=1;P.dead=false;P.hp=maxHp();if(P.inDun)devLeaveDun();for(const m of [...mobs])mobRemove(m);const s=findB('forest',{seed:13});place(s.x+16,s.z,.55);settle(80);fig.g.visible=false;const m=spawnMob('karhu',s.x,s.z,{noBorn:1});m.yaw=1.2;for(let i=0;i<3;i++)g.update(1/30);const q=m.pos;return cam([q.x+4.2,q.y+1.4,q.z+2.6],[q.x,q.y+.9,q.z],50);
// ===== c18
ENDG.god=1;P.dead=false;P.hp=maxHp();if(P.inDun)devLeaveDun();for(const m of [...mobs])mobRemove(m);const s=findB('kangas',{seed:9});place(s.x,s.z,.68);invAdd('jousi',1);invAdd('nuolet',20);const o=inv.find(q=>q&&q.id==='jousi');if(!o.eq)toggleEquip(o);updateGear();camYaw=0;P.yaw=Math.PI;settle(20);
mouseR=true;locked=true;for(let i=0;i<40;i++)g.update(1/30);const Y=P.pos.y;const r=cam([P.pos.x+3.2,Y+1.6,P.pos.z-2.2],[P.pos.x,Y+1.3,P.pos.z-1],50);mouseR=false;return r;
// ===== c19
const R=devEnterRealm('portal1');const Q=R.room;let bi=0;for(let i=1;i<Q.rays.length;i++)if(Q.rays[i]>Q.rays[bi])bi=i;const a=bi/Q.rays.length*TAU,dd=Math.max(2.5,Q.rays[bi]*.8),x=Q.x+Math.cos(a)*dd,z=Q.z+Math.sin(a)*dd;
P.pos.set(x,DUN.y+.05,z);camYaw=Math.atan2(x-Q.x,z-Q.z);P.yaw=camYaw+Math.PI;settle(120);fig.g.visible=true;const ux=Math.cos(a),uz=Math.sin(a);return cam([x+ux*2.6,DUN.y+2.1,z+uz*2.6],[Q.x,DUN.y+1.2,Q.z],62);
// ===== c20
ENDG.god=1;P.dead=false;P.hp=maxHp();if(P.inDun)devLeaveDun();for(const m of [...mobs])mobRemove(m);devLeaveDun();const L=LOC.ruinF;place(L.x+14,L.z+6,.36);settle(150);fig.g.visible=false;const Y=terrainH(L.x+12,L.z+5);return cam([L.x+12,Y+2.2,L.z+5],[L.x,Y+1.4,L.z],55);
// ===== c21
ENDG.god=1;P.dead=false;P.hp=maxHp();if(P.inDun)devLeaveDun();for(const m of [...mobs])mobRemove(m);const s=findB('forest',{seed:17});place(s.x+12,s.z,.3);settle(80);fig.g.visible=false;const m=spawnMob('metso',s.x,s.z,{noBorn:1});m.yaw=2;for(let i=0;i<3;i++)g.update(1/30);const q=m.pos;return cam([q.x+1.7,q.y+.6,q.z+1.2],[q.x,q.y+.35,q.z],45);
// ===== c22
ENDG.god=1;P.dead=false;P.hp=maxHp();if(P.inDun)devLeaveDun();for(const m of [...mobs])mobRemove(m);const L=LOC.circle;const s=findB('moor',{seed:3,test:(x,z)=>Math.hypot(x-L.x,z-L.z)>35});flags.moorHeal=0;place(s.x+8,s.z,.8);settle(200);fig.g.visible=false;const a=spawnMob('kalmo',s.x,s.z,{noBorn:1}),b2=spawnMob('kalmo',s.x-3,s.z+4,{noBorn:1});for(let i=0;i<4;i++)g.update(1/30);
return cam([s.x+8,s.h+1.7,s.z+1],[s.x-4,s.h+1.4,s.z+1],52);
// ===== c23
const R=devEnterRealm('portal2');const Q=R.room;P.pos.set(Q.x+3,DUN.y+.05,Q.z+2);settle(120);fig.g.visible=false;return cam([Q.x+5,DUN.y+2.4,Q.z+4],[Q.x,DUN.y+1.5,Q.z],62);
