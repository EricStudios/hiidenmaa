'use strict';
/* v3.61 LOPPUJAKSO JA LOPPUTEKSTIT (käyttäjä 10.12.). Kalmanvartijan ENSIMMÄINEN kaatuminen (actions.js killMob → endBegin):
   vaihe 1 (peli jatkuu): heti kuolemattomuus (ENDG.god), valikot/paneelit/tauko estetty (ENDG.lock), ei tallennusta (ENDG.noSave → poistuminen =
     pomo palaa maahan, save.js bossPending) eikä ilmoituksia (ENDG.mute, jono endMsgQ). Voittokappale (vartijan_voitto) soi; kun se ALKAA, Kalmanummi
     paranee 20 s (END_T.heal): usva ja harmaus pois (MOOR_HEAL), maa vaalenee tummanvihreäksi (HEAL_U render.js), ruoho vihertyy ja alttarin
     ympärille kasvaa kukkia (flags.moorHeal pysyvä). Kun kappale PÄÄTTYY → vaihe 2.
   vaihe 2: hallinta pois (state 'end'), maailma pysähtyy ja häipyy mustaan (END_T.fade).
   vaihe 3: mustavalkoiset lopputekstit (lopputekstit-kappale, kesto kappale + 15 s, ei ohitusta): valoanimaatio (kanvaasi), taustalla valuvat kuvat
     (img/credits/ + 3 pelaajan omaa kuvakaappausta shot*), automaattitallennus ennen loppua (flags.endPend).
   vaihe 4: tekstit häipyvät mustaan; vaihe 5: HIIDENMAA-logo kuten pitkässä introssa (hitaasti esiin, vielä hitaammin pois); vaihe 6: häivytys peliin.
   Lopuksi kuolemattomuus pois ja voittoruutu (ai.js winShow); sen sulkemisen jälkeen jonon ilmoitukset ja 10 s kohdalla muistutus keräämättömistä saaliista. */
const END_T={fade:3,dark:2.5,logoIn:4.5,logoHold:3,logoOut:6.5,back:3.5,heal:20,extra:15,save:4,remind:10};
const END={ph:0,t:0,peace:false,seen:false,tv:0,healT:-1,healK:0,prev:false,D:119,el:null,op:0,saved:false,post:null,imgs:[],ph3:null};
function endManDur(k,d){try{const m=window.__mus&&window.__mus._bs&&window.__mus._bs.man;return m&&m[k]&&m[k].dur||d;}catch(e){return d;}}

/* ---------------- käynnistys ---------------- */
function endFonts(){try{if(document.fonts&&document.fonts.load){document.fonts.load('500 14px "EB Garamond"');document.fonts.load('800 16px "Cinzel"');document.fonts.load('600 10px "Cinzel"');}}catch(e){}}   // v3.61 fontit ladataan ennen tekstejä (ei vaihtoa kesken rullauksen)
function endBegin(m){if(END.ph)return;endFonts();END.ph=1;END.t=0;END.healT=-1;END.seen=false;END.tv=0;END.peace=false;END.prev=false;END.saved=false;END.post=null;
  ENDG.god=1;ENDG.lock=1;ENDG.noSave=1;ENDG.mute=1;ENDG.q=[];
  if(openPanel)closePanels(true);if(typeof tipDismiss==='function')tipDismiss();P.hp=Math.max(P.hp,1);
  // v3.64 voittokappale käynnistyy aina (ennen vain jos pomopalkki oli ehtinyt rekisteröidä pomon – nopea kaato jätti kappaleen soimatta, KORJAUKSET 132)
  const M=window.__mus;if(typeof MUS_FB!=='undefined'&&!MUS_FB.vd&&M&&M.has&&M.has('mu/pomot/vartijan_voitto_')){MUS_FB.m=null;MUS_FB.vd={t:playTime,seen:false};}}
// DEV: lopputekstien esikatselu (ei tallennusta, ei voittoruutua)
function endPreview(){if(END.ph)return;endFonts();END.prev=true;END.peace=false;END.post=null;ENDG.god=1;ENDG.lock=1;ENDG.noSave=1;ENDG.mute=1;ENDG.q=[];if(openPanel)closePanels(true);endPh(2);}
function endSkip3d(){return END.ph>=2&&END.op>=.999;}

function endPh(n){END.ph=n;END.t=0;
  if(n===2){state='end';releaseLock();for(const k in keys)keys[k]=false;mouseL=mouseR=false;P.drawing=false;$('#hud').hidden=true;
    if(typeof MUS_FB!=='undefined')MUS_FB.vd=null;if(window.__mus)window.__mus.stop(2.5);endBuild();END.el.hidden=false;END.ct.style.opacity=0;END.logo.style.opacity=0;}
  if(n===3){END.D=endManDur('mu/tapahtumat/lopputekstit_0',104.1)+END_T.extra;if(window.__mus)window.__mus.set('cred');endRollStart();}
  if(n===5){if(window.__bootSnd)try{window.__bootSnd('aloitus','otsikko');}catch(e){}}
  if(n===7)endFinish();}

function endFinish(){const prev=END.prev;END.ph=0;END.op=0;if(END.el){END.el.hidden=true;END.el.style.opacity=0;}endImgsClear();
  ENDG.god=ENDG.lock=ENDG.noSave=ENDG.mute=0;state='play';
  if(prev){$('#hud').hidden=false;requestLock();return;}
  END.post={t:0,q:false};winShow(END.peace);}

/* ---------------- tila joka ruudussa (main.js frame) ---------------- */
function endTick(raw){const dt=Math.min(.1,raw||0);healTick(dt);shotTick(dt);
  if(!END.ph){endPostTick(dt);if(flags.endPend&&started&&state==='play'&&!P.dead&&$('#winS').hidden){flags.endPend=0;winShow(!!flags.peacePend);}return;}   // tallennettu kesken lopputekstien
  END.t+=dt;const T=END_T;
  if(END.ph===1){const M=window.__mus,st=M&&M.state,tr=st&&st.track||'',dV=endManDur('mu/pomot/vartijan_voitto_0',53.6);
    if(tr.indexOf('vartijan_voitto')>=0&&!END.seen){END.seen=true;END.tv=END.t;}
    if(END.healT<0&&(END.seen||END.t>4))END.healT=0;   // parantuminen alkaa voittokappaleen alkaessa (varalla 4 s)
    const done=END.seen?END.t-END.tv>3&&(!st.playing||tr.indexOf('vartijan_voitto')<0):END.t>12+dV;
    if(done||END.t>dV+45)endPh(2);return;}
  if(END.ph===2){END.op=sstep(0,1,END.t/T.fade);END.el.style.opacity=END.op;if(END.t>=T.fade+.6)endPh(3);return;}
  if(END.ph===3){END.ct.style.opacity=sstep(0,2.5,END.t);endRollTick(dt);
    if(!END.saved&&!END.prev&&END.t>=END.D-T.save){END.saved=true;endAutoSave();}
    if(END.t>=END.D)endPh(4);return;}
  if(END.ph===4){END.ct.style.opacity=1-sstep(0,T.dark,END.t);endRollTick(dt);if(END.t>=T.dark+.8){END.ct.style.opacity=0;endImgsClear();endPh(5);}return;}
  if(END.ph===5){const a=T.logoIn,b=a+T.logoHold,c=b+T.logoOut;const k=END.t<a?sstep(0,a,END.t):END.t<b?1:1-sstep(b,c,END.t);
    END.logo.style.opacity=k.toFixed(4);END.logo.style.transform='translate(-50%,-50%) scale('+(1.035-.035*sstep(0,c,END.t)).toFixed(4)+')';if(END.t>=c+1.2)endPh(6);return;}
  if(END.ph===6){END.op=1-sstep(0,T.back,END.t);END.el.style.opacity=END.op;if(END.t>=T.back)endPh(7);}}

// voittoruudun jälkeen: jonon ilmoitukset ja muistutus keräämättömistä saaliista (10 s pelin jatkuttua)
function endPostTick(dt){const Q=END.post;if(!Q||state!=='play'||!$('#winS').hidden)return;Q.t+=dt;
  if(!Q.q&&Q.t>=1.5){Q.q=true;ENDG.q.splice(0).forEach(([t,c],i)=>setTimeout(()=>msg(t,c),i*1200));}
  if(Q.t>=END_T.remind){END.post=null;if(drops.some(d=>d.endL))msg('Kalmanvartijan saaliit ovat yhä keräämättä Kalmankehällä.','loot');}}

function endAutoSave(){flags.won=1;flags.endPend=1;if(END.healT>=0)flags.moorHeal=1;ENDG.noSave=0;try{saveGame(true);}catch(e){console.error(e);}ENDG.noSave=1;}

/* ---------------- KALMANUMMEN PARANTUMINEN ---------------- */
const FLOWER={im:null,st:null,n:0,d:null,k:-1,cols:[0xffffff,0xfff07a,0xc58bff,0x6fa8ff,0xff8fb8,0xff6a55,0xffb347,0xf4f4c8]};
const GRASS_MOOR0=GRASS_DEF[GRASS_BIOMES.indexOf('moor')],GRASS_MOOR1=[.5,.85,0x2c5424,0x78a646];
function healTick(dt){let k;
  if(END.healT>=0&&END.ph){END.healT+=dt;k=sstep(0,END_T.heal,END.healT);if(END.healT>=END_T.heal)flags.moorHeal=1;}
  else k=flags&&flags.moorHeal?1:0;
  if(k!==END.healK){END.healK=k;HEAL_U.uHeal.value=k;MOOR_HEAL=k;const gm=GRASS_BIOMES.indexOf('moor'),gw=k>=.5?GRASS_MOOR1:GRASS_MOOR0;if(GRASS_DEF[gm]!==gw){GRASS_DEF[gm]=gw;grassDirty=true;}}
  flowerTick(END.healT>=0&&END.ph?END.healT:k>0?1e3:-1);}
// alttarin ympärille kukkia (vartta + 5-terälehtinen kukinto, instanssit), kasvavat alttarilta ulospäin parantumisen aikana
function flowerGeo(){const g=new THREE.BufferGeometry(),p=[],c=[],N=10;const cx=[1,.93,.6];
  for(let i=0;i<N;i++){const a0=i/N*TAU,a1=(i+1)/N*TAU,r0=i%2?.034:.1,r1=(i+1)%2?.034:.1,y0=i%2?0:.03,y1=(i+1)%2?0:.03;
    p.push(0,0,0,Math.cos(a0)*r0,y0,Math.sin(a0)*r0,Math.cos(a1)*r1,y1,Math.sin(a1)*r1);c.push(...cx,1,1,1,1,1,1);}
  g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('color',new THREE.Float32BufferAttribute(c,3));g.computeVertexNormals();return g;}
function flowerBuild(){const L=LOC.circle,R=mulberry32(seedMix(0x6b0a11)),D=[];
  for(let i=0;i<2400&&D.length<950;i++){const a=R()*TAU,r=2.3+Math.sqrt(R())*19,x=L.x+Math.cos(a)*r,z=L.z+Math.sin(a)*r,y=terrainH(x,z);
    if(y<.35||pointBlocked(x,y+.25,z,false,true))continue;D.push({x,y,z,r,del:(r-2.3)/19*13+R()*3.5,s:.75+R()*.6,h:.12+R()*.13,ry:R()*TAU,tl:(R()-.5)*.35,c:FLOWER.cols[R()*FLOWER.cols.length|0]});}
  const n=D.length,hm=new THREE.InstancedMesh(flowerGeo(),new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide}),n),
    sm=new THREE.InstancedMesh(new THREE.BoxGeometry(.01,1,.01).translate(0,.5,0),new THREE.MeshLambertMaterial({color:0x6a9a44}),n);
  const col=new THREE.Color();for(let i=0;i<n;i++){hm.setColorAt(i,col.setHex(D[i].c));}
  for(const m of [hm,sm]){m.castShadow=false;m.receiveShadow=true;m.frustumCulled=false;scene.add(m);}
  FLOWER.im=hm;FLOWER.st=sm;FLOWER.n=n;FLOWER.d=D;}
const _flM=new THREE.Matrix4(),_flQ=new THREE.Quaternion(),_flE=new THREE.Euler(),_flP=new THREE.Vector3(),_flS=new THREE.Vector3(),_flV=new THREE.Vector3();
function flowerTick(ht){if(ht<0){if(FLOWER.im&&FLOWER.im.visible){FLOWER.im.visible=FLOWER.st.visible=false;FLOWER.k=-1;}return;}
  if(!FLOWER.im)flowerBuild();FLOWER.im.visible=FLOWER.st.visible=true;if(FLOWER.k>=1e3&&ht>=1e3)return;FLOWER.k=ht;
  for(let i=0;i<FLOWER.n;i++){const f=FLOWER.d[i],u=clamp((ht-f.del)/1.1,0,1),g=u<=0?0:1+2.7*Math.pow(u-1,3)+1.7*Math.pow(u-1,2),s=Math.max(1e-4,g*f.s),h=f.h*s;   // easeOutBack: pieni ylitys
    _flE.set(f.tl,f.ry,f.tl*.6);_flQ.setFromEuler(_flE);_flP.set(f.x,f.y-.02,f.z);_flS.set(s,h,s);_flM.compose(_flP,_flQ,_flS);FLOWER.st.setMatrixAt(i,_flM);
    _flP.set(0,h,0).applyQuaternion(_flQ).add(_flV.set(f.x,f.y-.02,f.z));_flS.set(s,s,s);_flM.compose(_flP,_flQ,_flS);FLOWER.im.setMatrixAt(i,_flM);}
  FLOWER.im.instanceMatrix.needsUpdate=FLOWER.st.instanceMatrix.needsUpdate=true;}

/* ---------------- LOPPUTEKSTIEN SISÄLTÖ (v3.61 käyttäjä: kokonaan suomeksi, kymmeniä rooleja, kansainväliset nimet;
   v3.63 käyttäjä: 1–4 nimeä / tehtävä, tarkat ammattitehtävät, samaan aiheeseen liittyvät tehtävät vierekkäin ryhmässä, iso väli ryhmien välissä,
   paljon nimiä eri maista – Aasiasta useita kirjoitusjärjestelmiä, suurin osa ruotsalaisia, suomalaisia ja amerikkalaisia) ----------------
   Nimet ovat keksittyjä (pelin sanoista kootut tai harvinaiset yhdistelmät), jotta ne eivät vahingossa ole oikeita henkilöitä.
   Kiinalaiset nimet: “kutsumanimi” merkit (pinyin) – käyttäjän malli “Elia” 艾力尔 (Àilì'ěr); v3.64 käyttäjä: kiinalainen nimi saa olla eri kuin kutsumanimi (ei äänteellistä vastinetta); muut kirjoitusjärjestelmät: alkuperäinen (latinointi).
   Rakenne: [osaston otsikko, [ryhmä, ryhmä, …], iso, huomautus]; ryhmä = [[tehtävä, [1–4 nimeä]], …]. */
const EL='“Elia” 艾力尔 (Àilì\'ěr)';
const CR_N={   // toistuvat kansainväliset nimet (kirjoitusasu yhdessä paikassa)
  mira:'“Mira” 韩霁岚 (Hán Jìlán)',kai:'“Kai” 宋砚秋 (Sòng Yànqiū)',ivy:'“Ivy” 程芷汀 (Chéng Zhǐtīng)',leo:'“Leo” 邵临川 (Shào Línchuān)',nora:'“Nora” 方晚汐 (Fāng Wǎnxī)',
  sam:'“Sam” 霍知远 (Huò Zhīyuǎn)',luna:'“Luna” 苏星芜 (Sū Xīngwú)',jade:'“Jade” 叶清漪 (Yè Qīngyī)',ann:'“Ann” 顾南汀 (Gù Nántīng)',zoe:'“Zoe” 柏苒 (Bǎi Rǎn)',
  ben:'“Ben” 祁峻屹 (Qí Jùnyì)',emily:'“Emily” 过艾米来 (Guò Àimǐlái)',ray:'“Ray” 卓怀瑾 (Zhuó Huáijǐn)',lily:'“Lily” 温霜序 (Wēn Shuāngxù)',tom:'“Tom” 邱野渡 (Qiū Yědù)',
  wei:'“Vivian” 鄭霧嵐 (Zhèng Wùlán)',ian:'“Ian” 彭澗舟 (Péng Jiànzhōu)',                                   // Taiwan (perinteiset merkit)
  sumi:'苔川 澄 (Kokegawa Sumi)',minato:'灯森 湊 (Hitomori Minato)',ruri:'雪見坂 瑠璃 (Yukimizaka Ruri)',sota:'篝野 颯太 (Kagarino Sōta)',haruka:'苔庭 遥 (Kokeniwa Haruka)',   // Japani
  yun:'윤바람결 (Yun Baramgyeol)',han:'한별솔 (Han Byeolsol)',seo:'서안개 (Seo An-gae)',do_:'도하늘빛 (Do Haneulbit)',                                        // Korea
  chon:'ชลธิชา หมอกวารี (Chonthicha Mokwari)',krit:'กฤติน ไฟป่าแสง (Krittin Faipasaeng)',                                                                   // Thaimaa
  ananya:'अनन्या दीपवन (Ananya Deepvan)',aarav:'आरव धुंधगिरि (Aarav Dhundhgiri)',                                                                             // Intia
  arun:'অরুণিমা নদীপাড় (Arunima Nodipar)',                                                                                                                 // Bangladesh
  sarnai:'Сарнай Мананцэцэг (Sarnai Manantsetseg)',temu:'Тэмүүлэн Мөсөнгол (Temuulen Mösöngol)',                                                              // Mongolia
  noa:'נועה ערפילי (Noa Arpili)',shirin:'شیرین مه‌کوهی (Shirin Mehkuhi)',nino:'ნინო ბურუსაშვილი (Nino Burusashvili)',vu:'Vũ Thảo Nguyên Sương',             // Israel, Iran, Georgia, Vietnam
  laila:'ليلى نجم الضباب (Laila Najm al-Dabab)',elpida:'Ελπίδα Ομιχλάκη (Elpida Omichlaki)',timo:'Тимофей Снегокрылов (Timofei Snegokrylov)',uljana:'Ульяна Мхова-Ветрова (Uljana Mhova-Vetrova)'};
const CREDITS=[
  ['Pääosissa',[[['',['EricStudios']]]],1],
  ['Ohjaus',[
    [['Pelin ohjaaja',['EricStudios']],['1. apulaisohjaaja (AD)',['KSPK-Tech']],['2. apulaisohjaaja (AD)',['Kielo Vuorenlumme','Quinn Ashwhistle']]],
    [['Luova johtaja',['EricStudios']],['Luovan johtajan assistentit',[EL,'Ebba Lyktfjäll']]],
    [['Tekninen johtaja',['KSPK-Tech']],['Teknisen johtajan assistentti',['Tucker Emberfield']]]]],
  ['Tuotanto',[
    [['Vastaava tuottaja (EP)',['KSPK-Tech']],['Tuottajat',['EricStudios-tiimi','KSPK-Tech -tiimi']],['Apulaistuottajat',[EL,'Madison Quarrystone']]],
    [['Tuotantopäällikkö (UPM)',['Leif Dimvägen']],['Tuotantoassistentti (PA)',['Brody Larkspurne']]],
    [['Projektipäällikkö (PM)',['Saaga Hiilosniemi']],['Tuotantokoordinaattorit',[CR_N.mira,'Ottavia Fiammaluce','Hugo Dimvass']],['Sprinttien suunnittelu',['Kaarel Udusoo','Harper Lanternhill']],
      ['Tehtävienhallinta ja seuranta',['Aatu Sammalvuori']]],
    [['Riippuvuuksien ja virstanpylväiden hallinta',['Alva Snöbräcka']],['Versionhallinta ja haarastrategia',['KSPK-Tech','Cody Ravenmarsh']],['Julkaisuversioiden koonti',['Ture Glödhammar']]]]],
  ['Pelisuunnittelu',[
    [['Johtava pelisuunnittelija',['EricStudios']],['Pelisuunnittelijat',['KSPK-Tech -tiimi','Bartholomew Quillspark','Veera Kanervala']]],
    [['Ydinsilmukan suunnittelu',['EricStudios',EL]],['Järjestelmäsuunnittelu',['Bartholomew Quillspark','Gustav Ljungtorpare']],['Pelaajan liikkeen tuntuma',['Urho Luotikallio','Jaxon Wildercombe']],
      ['Kameran tuntuma ja rajaus',['Elsa Vinterdröm']]],
    [['Taistelusuunnittelu',['Dmitri Frostkettle',CR_N.kai]],['Osumaikkunat ja torjunnan ajoitus',['Dmitri Frostkettle']],['Aseiden tuntuma ja iskun paino',['Tapani Kirvesmarja','Caleb Thistlewood']],
      ['Jousen ballistiikka',['Avery Coldbrook',CR_N.sota]]],
    [['Selviytymismekaniikat',['Aino Pihkalampi','Yusuf Emberline']],['Nälkä, kylmä ja lepo',['Aino Pihkalampi','Nils Furudimma']],['Kodin lämpö ja suoja',['Linnea Mosstjärn','Jalmari Uomakivi']]],
    [['Valmistus ja reseptit',['Orvo Kuokkaniitty',EL]],['Keittopata ja ruoanlaitto',['Pihla Mesimarja','Brooklyn Ashgrove']],['Sulatusuuni ja metallit',['Topias Ahjokivi']],
      ['Viljely ja puiden kasvu',['Inkeri Pajukorpi',CR_N.chon]],['Pihkankeräys',['Iivari Kaislaranta']]],
    [['Rakentamisen suunnittelu',['Mateo Brasaleña','Sigrid Mosegrav']],['Ruudukko ja reunakohdistus',['Axel Granhyddan']],['Rakenteiden kestävyys',['Holger Stenkummel','Dakota Fernhollow']]],
    [['Eteneminen ja tasot',['Kauko Tervapata']],['Saavutukset ja tavoitteet',['Helmi Usvakorpi','Freja Myrlykta']],['Saaliit ja pudotustaulukot',['Nadia Fernsworth','Ödön Ködvári']]],
    [['Kalastuksen suunnittelu',['Väinö Siimanpää','Vieno Viehekoski']],['Tärppikuviot ja koho',['Vieno Viehekoski','Saga Islyckan']],['Väsytys ja siiman kireys',['Väinö Siimanpää',CR_N.sam]],
      ['Kalalajit ja esiintyvyys',['Oiva Karhunkämmen','Logan Pinehaven']]],
    [['Ulottuvuuksien suunnittelu',['Kerttu Routakivelä','Clementine Barrowby']],['Pomotaistelujen suunnittelu',['Lauri Kalmankivi',EL]],['Pomojen vaiheet ja hyökkäyskuviot',['Lauri Kalmankivi',CR_N.temu]],
      ['Ei-pelattavien hahmojen suunnittelija (NPC)',['Aatu Sammalvuori']]]]],
  ['Tarina ja käsikirjoitus',[
    [['Tarinan suunnittelu',['EricStudios']],['Käsikirjoitus',['Ilmari Riimuvaara','Leila Moonbarrow']],['Lisäkäsikirjoitus',['Agnes Nordskymning']]],
    [['Riimukivien tekstit',['Ilmari Riimuvaara']],['Kylttien ja muistiinpanojen tekstit',['Hertta Kanervikko']],['Ilmoitukset ja chat-viestit',['Lyydia Tuohikontti','Peyton Mossridge']]],
    [['Tarusto ja mytologia',['Helmi Usvakorpi','Saoirse Ní Cheothánach']],['Paikannimistö',['Raili Jäkälänummi','Veikko Louhenkorpi']],['Olentojen nimistö',['Raili Jäkälänummi']],['Kielenhuolto',['Lyydia Tuohikontti']]]]],
  ['Maailma ja tasosuunnittelu',[
    [['Maailman arkkitehti',['KSPK-Tech']],['Johtava tasosuunnittelija',['Oskar von Mossgard']]],
    [['Proseduraalinen maasto',['Oskar von Mossgard','Jiří Mlhovský']],['Korkeuskartat ja kohina',['Jiří Mlhovský','Wyatt Hollowbriar']],['Rinteet ja eroosiokuviot',['Nils Furudimma']],
      ['Merenpohja ja rantaviiva',['Martta Kuohulahti']]],
    [['Biomien suunnittelu',['Raili Jäkälänummi',CR_N.ivy]],['Biomien rajat ja sekoitus',['Wilma Ljusmyren']],['Metsät ja kasvillisuus',['Impi Koivunkerä','Wendelin Nebelhorn']],
      ['Ruohon ja aluskasvillisuuden tiheys',['Impi Koivunkerä','Savannah Brightwater']]],
    [['Vesistöt ja rannat',['Martta Kuohulahti','Rhydian ap Niwlwyn']],['Järvet, lammet ja suolammet',['Iida Sammalkorpi']],['Kalavesien nimeäminen',['Väinö Siimanpää']]],
    [['Löytöpaikat ja kohteiden sijoittelu',['Clementine Barrowby','Edvin Brasvik']],['Leirit ja linnakkeet',['Holger Stenkummel']],['Arkut ja kätköt',['Riley Frostmeadow']],
      ['Siemenet ja maailmojen satunnaisuus',['KSPK-Tech',EL]]],
    [['Luolastot ja Hautakumpu',['Clementine Barrowby',CR_N.sumi]],['Ulottuvuuksien generaattorit',['Kerttu Routakivelä','Lempi Huurrekallio']],['Kalmankehä',['Lauri Kalmankivi']]]]],
  ['Ohjelmointi',[
    [['Johtava ohjelmoija',['KSPK-Tech']],['Pääohjelmoijat',['KSPK-Tech -tiimi','Chen Lumenbrook',EL]]],
    [['Pelimoottori ja pääsilmukka',['KSPK-Tech -tiimi','Chen Lumenbrook']],['Latausjärjestys ja käynnistys',['Ture Glödhammar']],['Muistinhallinta ja roskienkeruu',['Defne Sisdağı','Måns Ropvind']],
      ['Ajoitus ja ruudunpäivitys',['Garrett Oakhurst-Vale']]],
    [['Grafiikkaohjelmointi',['Toivo Kelokanerva',EL]],['Varjostimet',['Giulia Ventoluce',CR_N.leo]],['Varjokartat ja kaskadit',['Toivo Kelokanerva','Ivar Kolbrännare']],
      ['Yksityiskohtaisuustasot (LOD)',['Akseli Nuotiola','Chase Kindlewood']],['Instanssipiirto ja yhdistäminen',[CR_N.wei]],['Veden renderöinti',['Martta Kuohulahti','Toivo Kelokanerva']]],
    [['Fysiikka',['Urho Luotikallio',CR_N.timo]],['Törmäystunnistus',['Urho Luotikallio']],['Uinti ja kelluvuus',['Senja Laavunsuu']],['Ballistiikka ja lentoradat',['Avery Coldbrook']]],
    [['Tekoälyohjelmoijat (AI)',['Aiko Riverfern','Arvo Halkopinola']],['Reitinhaku',['Arvo Halkopinola',CR_N.aarav]],['Havainnointi ja aggro',['Aiko Riverfern']],
      ['Laumat ja perhekäyttäytyminen',['Wanjiru Embergale','Zawadi Mwezi-Moto']],['Syöminen ja juominen',['Bailey Driftwell']]],
    [['Animaatiojärjestelmä',[CR_N.nora]],['Käänteinen kinematiikka',['Henrik Bogwhistle','Valter Ekdungberg']],['Raajojen törmäys ja läpäisyn esto',['Henrik Bogwhistle']]],
    [['Pelijärjestelmät',['KSPK-Tech','Bartholomew Quillspark']],['Reppu ja esineiden siirto',['Tove Rimskog']],['Rakennusjärjestelmä',['Orvo Kuokkaniitty','Axel Granhyddan']],
      ['Kalastusfysiikka',['Väinö Siimanpää',CR_N.sam]],['Siiman simulaatio',[CR_N.zoe]]],
    [['Tallennus ja maailmat',['Lyydia Tuohikontti','Tomasz Ashkettle']],['Tallennusmuodon versiointi',['Tomasz Ashkettle']],['Selaimen tallennustila',['Hunter Gravelpine']]],
    [['Ääniohjelmointi',['Sven Hjortlykta','Edvin Brasvik']],['Musiikkijärjestelmä',['KSPK-Tech',EL]],['Käyttöliittymäohjelmointi',['Priya Lanternwick','Alice Fjällgläntan']]],
    [['Mobiiliversio',['KSPK-Tech','Anouk van Nevelrand']],['Kosketusohjaus ja eleet',[CR_N.yun]],['Näytön kierto ja turva-alueet',['Anouk van Nevelrand','Jordyn Smokebrook']]],
    [['Suorituskyky ja optimointi',['KSPK-Tech -tiimi','Defne Sisdağı']],['Profilointi',['Defne Sisdağı','Måns Ropvind']],['Automaattinen laadunsäätö',['Garrett Oakhurst-Vale']]],
    [['Kehitystyökalut',['Kaarel Udusoo']],['Kehittäjävalikot',['Kaarel Udusoo','Ukko Salamaluoto']],['Testiautomaatio',['Mikael Tiderunner','KSPK-Tech']]]]],
  ['Grafiikka',[
    [['Taiteellinen johtaja',['EricStudios']],['Apulaistaiteellinen johtaja',['Elodie Brumeval']]],
    [['Konseptitaide',['Elodie Brumeval','Aurèle Brumecœur',CR_N.ruri]],['Värikäsikirjoitus',['Aurèle Brumecœur']],['Tunnelmakuvat',['Agnes Nordskymning']]],
    [['Hahmomallit',['Lucía Pinecandle']],['Haarniskat ja varusteet',['Lucía Pinecandle','Mckenzie Stormcrest']],['Olentomallit',['Amara Stonequill',CR_N.luna]],['Pomojen mallit',['Elodie Brumeval','Amara Stonequill']]],
    [['Esineet ja aseet',['Tapani Kirvesmarja']],['Kalastusvälineet',['Vieno Viehekoski']],['Rakennusosat',['Sigrid Mosegrav']],['Ympäristömallit',['Wendelin Nebelhorn']],
      ['Ympäristöartisti',['Þórdís Hrímnirsdóttir']],['Tekninen artisti',['Ivar Kolbrännare']]],
    [['Tekstuurit ja materiaalit',['Nelli Paasiranta']],['Proseduraaliset tekstuurit',['Nelli Paasiranta',CR_N.ben]],['Maaston väritys',['Wilma Ljusmyren']]],
    [['Logo',['EricStudios']],['Typografia',['Siiri Hiidenhovi']],['Valikkotaustat',['Ximena Bruma del Lago']]]]],
  ['Kamera ja valaisu',[   // v3.69 käyttäjä: elokuvatuotannon kamerakunta
    [['Pääkuvaaja (DP)',['Joonatan Revontaival']],['1. kamera-assistentti / tarkentaja (AC)',['Elsa Vinterdröm']],['2. kamera-assistentti (AC)',['Reino Tuulenkaato']]],
    [['Digitaalisen kuvan teknikko (DIT)',['Maj-Britt Ljungfrost']],['Kakkoskameran operaattori (B-Cam)',['Rowan Mistbrook']]],
    [['Intron kameralento',['Elsa Vinterdröm']],['Valikon kamerakierros',['Rowan Mistbrook']],['Kuolinkamera',['Lauri Kalmankivi']]],
    [['Valaistus',['Giulia Ventoluce']],['Auringonsäteet ja linssiheijastukset',['Joonatan Revontaival']],['Soihdut ja tulen valo',['Onni Kipinäsalo']]]]],
  ['Visuaaliset tehosteet',[
    [['Visuaalisten tehosteiden johtaja / artisti (VFX)',['Onni Kipinäsalo']],['Tehostetaiteilijat',['Olumide Starforge','Kalervo Myrskyluoto',EL]]],
    [['Fyysisten erikoistehosteiden tekijä (SPFX)',['Kalervo Myrskyluoto']],['Tietokonegrafiikka-artisti (CG)',['Nelli Paasiranta',CR_N.ben]],
      ['Liikkeenkaappausteknikko / -animaattori (Mocap)',['Henrik Bogwhistle',CR_N.elpida]],['Digitaalisen jälkikäsittelyn värimäärittelijä (DI)',['Aurèle Brumecœur']]],
    [['Partikkelijärjestelmät',['Onni Kipinäsalo','Olumide Starforge']],['Tuli, kipinät ja hiillos',['Onni Kipinäsalo']],['Savu ja höyry',['Kalervo Myrskyluoto']],['Veri ja haavat',['Signe Dimmudde']]],
    [['Taivas, pilvet ja sää',['Joonatan Revontaival',EL]],['Sade ja lumi',['Joonatan Revontaival']],['Usva ja sumu',['Helmi Usvakorpi',CR_N.arun]],['Vedenalaiset tehosteet',['Senja Laavunsuu']]],
    [['Kuolema- ja syntytehosteet',['Lauri Kalmankivi']],['Kalmanummen parantuminen',['Impi Koivunkerä',CR_N.ann]]]]],
  ['Animaatio',[
    [['Johtava animaattori',[CR_N.nora]],['Animaattorit',['Henrik Bogwhistle','Aiko Riverfern',CR_N.elpida]]],
    [['Pelaajan liikeanimaatiot',['Henrik Bogwhistle']],['Lyönnit ja iskut',['Caleb Thistlewood']],['Uinti ja kiipeily',['Senja Laavunsuu']],['Tarkasteluanimaatiot',[CR_N.elpida]]],
    [['Olentojen animaatiot',['Aiko Riverfern',CR_N.elpida]],['Nelijalkaisten askelsyklit',['Oiva Karhunkämmen']],['Pomojen herätys ja kuolema',['Lauri Kalmankivi',CR_N.noa]]],
    [['Kalastuksen animaatiot',['Vieno Viehekoski',EL]],['Heitto ja vavan taipuma',['Vieno Viehekoski']],['Kalan liike siimassa',[CR_N.zoe]]]]],
  ['Ääni',[
    [['Äänisuunnittelun johtaja',['EricStudios']],['Äänisuunnittelijat',['EricStudios-tiimi','Sven Hjortlykta','Hilja Marjanvarpu']],['Ääniteknillinen johtaja',['KSPK-Tech']]],
    [['Foley-äänitys',['Hilja Marjanvarpu','Paavo Pajunpilli']],['Foley: askeleet ja pinnat',['Hilja Marjanvarpu','Tucker Emberfield']],['Foley: kankaat, nahka ja varusteet',['Ingrid Thornwhistle']],
      ['Kenttä-äänitys',['Rhydian ap Niwlwyn','Måns Ropvind']]],
    [['Olentojen vokalisaatiot',['Ingrid Thornwhistle','Paavo Pajunpilli']],['Ääninäyttely: örähdykset ja huudot',['Oiva Karhunkämmen',CR_N.sarnai]],['Pomojen äänimaailma',['Lauri Kalmankivi',EL]]],
    [['Ääniefektien (SFX) editointi',['KSPK-Tech','Hilja Marjanvarpu']],['Transienttien rajaus ja trimmaus',['KSPK-Tech']],['Iskuäänten kerrostus',['Sven Hjortlykta','Dakota Fernhollow']],
      ['Äänekkyyden normalisointi (LUFS)',['KSPK-Tech',EL]],['Dynamiikan käsittely ja limitointi',['Paavo Pajunpilli']],['Taajuuskorjaus (EQ)',['Ivar Kolbrännare']],
      ['Silmukoiden saumaus ja ristihäivytys',['KSPK-Tech','Sven Hjortlykta']]],
    [['Äänitehosteiden leikkaaja / suunnittelija (SFX)',['Hilja Marjanvarpu','Dakota Fernhollow']],['Jälkiäänittäjä / -miksaaja (ADR)',['Paavo Pajunpilli']],
      ['Ääninäyttelijä / -ohjaaja (VO)',['Oiva Karhunkämmen',CR_N.sarnai]],['Dialogileikkaaja (DX)',['Lyydia Tuohikontti']]],
    [['Taustaäänien leikkaaja (BG)',['Rhydian ap Niwlwyn']],['Musiikki- ja tehostemiksaaja (M&E)',['KSPK-Tech','Paavo Pajunpilli']],['Ääniassistentti (PA)',['Nooa Kaikulampi']]],
    [['Ambienssit ja huonesävyt',['Rhydian ap Niwlwyn']],['Sää- ja tunnelmakerrokset',['Ingrid Thornwhistle']],['Vedenalainen ääniväylä',['Senja Laavunsuu']],
      ['Käyttöliittymän äänet (UI SFX)',[CR_N.jade,'Maja Rimfrostén']]],
    [['Spatiaalinen ääni ja 3D-panorointi',['Sven Hjortlykta',CR_N.minato]],['Etäisyysvaimennus',['Sven Hjortlykta']],['Konvoluutiokaiku',['Edvin Brasvik']]],
    [['Äänimiksaus',['KSPK-Tech','Paavo Pajunpilli']],['Masterointi',['KSPK-Tech']],['Äänen integrointi',['Edvin Brasvik',EL]],['Äänidatan hallinta ja manifestit',['Kaarel Udusoo']]]]],
  ['Musiikki',[
    [['Säveltäjä',['EricStudios']],['Musiikkituotanto',['EricStudios-tiimi']]],
    [['Musiikkileikkaaja / -koordinaattori (MX)',['KSPK-Tech',EL]],['Musiikin editointi',['KSPK-Tech']],['Lopetuskohtien leikkaus',['KSPK-Tech']],['Stereokuva ja tasot',['Paavo Pajunpilli']]],
    [['Soittolistat ja siirtymät',[EL]],['Adaptiivinen musiikki',['KSPK-Tech',EL]],['Toiston jäähdytys',['Mikael Tiderunner']]]]],
  ['Käyttöliittymä ja käyttökokemus',[
    [['Käyttöliittymäsuunnittelu',['Priya Lanternwick']],['Käyttöliittymäartisti (UI)',['Siiri Hiidenhovi']],['Käyttäjäkokemussuunnittelija (UX)',['Harper Lanternhill']]],
    [['HUD',['Siiri Hiidenhovi']],['Kuvakkeet',['Siiri Hiidenhovi',CR_N.han]],['Kartta ja minikartta',['Veikko Louhenkorpi']],['Valikot ja siirtymät',['Alice Fjällgläntan']]],
    [['Käytettävyystutkimus',[CR_N.ananya]],['Saavutettavuus',['Ottavia Fiammaluce']],['Opastus ja vihjeet',['Saaga Hiilosniemi',CR_N.ann]],['Näppäinsidonnat',['Ukko Salamaluoto']]],
    [['Mobiilikäyttöliittymä',['Anouk van Nevelrand',CR_N.krit]],['Napit ja symbolit',[CR_N.han]]]]],
  ['Tasapainotus ja pelitalous',[
    [['Tasapainotuksen johtaja',['KSPK-Tech -tiimi']],['Tasapainosuunnittelijat',['Kauko Tervapata','Nadia Fernsworth']]],
    [['Taistelu ja vahinko',['Kauko Tervapata']],['Olentojen terveys ja vahinko',['Kauko Tervapata','Gustav Ljungtorpare']],['Pomojen vaikeustaso',['Lauri Kalmankivi']]],
    [['Talous ja resurssit',['Nadia Fernsworth']],['Uusiutumisajat',['Iivari Kaislaranta']],['Pudotustodennäköisyydet',['Ödön Ködvári']]],
    [['Kalat ja painot',['Väinö Siimanpää']],['Kokemuskäyrä',['Kauko Tervapata',CR_N.shirin]]]]],
  ['Laadunvarmistus',[
    [['Laadunvarmistuksen johtaja',['EricStudios']],['Testauspäällikkö',[EL]],['Apulaistestauspäällikkö',['Madison Quarrystone']]],
    [['Automaattitestaus',['KSPK-Tech','Mikael Tiderunner']],['Regressiotestaus',['Mikael Tiderunner','Freja Myrlykta']],['Seed- ja karttatestaus',['Cody Ravenmarsh']],['Tallennustestaus',['Tomasz Ashkettle']]],
    [['Suorituskykytestaus',['Defne Sisdağı']],['Laitteistoyhteensopivuus',['Jordyn Smokebrook',CR_N.ian]],['Mobiilitestaus',[CR_N.yun,'João Lanterneiro']]],
    [['Pelattavuustestaus',['Elli Kumpurinne','Eemil Padankansi']],['Kalastustestaus',['Väinö Siimanpää','Rasmus Hirsilampi']],['Pomotaistelujen testaus',['Björn Isbrygga','Astrid Vargskugga']]],
    [['Pelitestaajat (QA)',['Martta Kuohulahti','Eemil Padankansi','Elli Kumpurinne','Tuulikki Varpusniitty']],['',['Björn Isbrygga','Astrid Vargskugga','Holger Stenkummel','Saga Islyckan']],
      ['',['Ravi Moss-Kettleworth','Fiona McTinderbox','Rafael Duskwillow','Brooklyn Ashgrove']],['',[CR_N.emily,CR_N.ray,CR_N.lily,CR_N.tom]],
      ['',[CR_N.seo,CR_N.do_,CR_N.haruka,CR_N.vu]],['',[CR_N.laila,CR_N.uljana,'Zbigniew Mchowiecki','Ines Carvalhosa-Neve']],['',['Pedro Fogaréu','Zofia Kremenlight',EL]]]]],
  ['Lokalisointi ja kieli',[
    [['Suomenkielinen teksti',['EricStudios-tiimi']],['Oikoluku',['Lyydia Tuohikontti','Kaarel Udusoo']],['Termistö ja sanasto',['Raili Jäkälänummi']]],
    [['Tekstien pituusrajat',['Peyton Mossridge']],['Kansainväliset merkistöt',[CR_N.wei,CR_N.nino]],['Lokalisointitestaaja (Loc QA)',['Tuulikki Varpusniitty']]]]],
  ['Julkaisu, markkinointi ja yhteisö',[
    [['Julkaisupäällikkö',['KSPK-Tech']],['Julkaisuputki',['KSPK-Tech -tiimi',EL]],['Verkkosivut',['Cody Ravenmarsh']]],
    [['Yhteisöpäällikkö',['EricStudios']],['Videotuotanto',['EricStudios-tiimi']],['Traileri ja leikkaus',['EricStudios','Hugo Dimvass']],['Kuvakaappaukset ja mainoskuvat',['Avery Coldbrook']]],
    [['Palautteen käsittely',['Venla Kotkanpesä',CR_N.sarnai]],['Virheraporttien luokittelu',['Venla Kotkanpesä']]]]],
  ['Hallinto ja tuki',[
    [['Talous',['Ödön Ködvári']],['Henkilöstö',['Ottavia Fiammaluce']],['Lakiasiat',['Brooklyn Ashgrove']]],
    [['Toimistopäällikkö',['Holger Stenkummel']],['Toimiston kahvinkeitin',['Pannu II']],['Toimiston kasvien kastelu',['Inkeri Pajukorpi']]]]],
  ['Kalastuskonsultti',[[['',['Väinö Siimanpää']]]],0,'(väittää yhä, että se hauki oli kaksi metriä)'],
  ['Erityiskiitokset',[[['',['Saaren peurat ja villikarjut','Jokainen susi, joka hävisi']],['',['Metso, joka ei koskaan lentänyt kauas','Kalmanvartija – lepää rauhassa']]]]],
  ['Hiidenmaan tekivät',[[['',['EricStudios-tiimi','KSPK-Tech -tiimi']]]],1]];
function endEsc(s){return String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[c]);}
function endName(n){const m=/^(.*?)\s*(\([^()]*\))$/.exec(n);return m?'<bdi>'+endEsc(m[1])+'</bdi> <span class="enPy">'+endEsc(m[2])+'</span>':'<bdi>'+endEsc(n)+'</bdi>';}   // pinyin / latinointi pienemmällä
function endRole(r){const m=/^(.*?)\s*\(([^()]*)\)$/.exec(r);return m?endEsc(m[1])+' <span class="enAb">'+endEsc(m[2])+'</span>':endEsc(r);}   // v3.69 lyhenne (SFX, AD …) pienempänä
/* v3.69 käyttäjä: ennen tekijöitä kappale (kiitos pelaajalle + tarinan synty), lopussa tekijänoikeudet, vuosiluku ja oikeudet */
const END_INTRO='Kiitos, että lähdit kanssamme matkaan. Hiidenmaan tarina sai alkunsa yhdestä ajatuksesta – saaresta, jonka muinaiset kalmat eivät saaneet levätä – '+
  'ja kasvoi luonnos luonnokselta, riimu riimulta siksi maailmaksi, jonka juuri kuljit läpi.';
const END_YEAR=2026;
const END_COPY=['© '+END_YEAR+' EricStudios ja KSPK-Tech. Kaikki oikeudet pidätetään.',
  'Hiidenmaa, Hiidenmaa-logo, pelin tarina, hahmot, kuvat, musiikki ja äänet ovat tekijöidensä omaisuutta. Pelin tai sen osien luvaton kopiointi, levitys ja muokkaus on kielletty.',
  'Pelin tarina, hahmot ja tapahtumat ovat kuvitteellisia; yhtäläisyydet todellisiin henkilöihin tai tapahtumiin ovat sattumaa.',
  'three.js © three.js-tekijät (MIT-lisenssi) · Fontit Alegreya Sans, Cinzel, Cinzel Decorative, EB Garamond ja Uncial Antiqua (SIL Open Font License)'];
function endRollHtml(){let h='<svg class="enLogoS" viewBox="0 0 1000 230" aria-label="Hiidenmaa">'+(window.__logoSvg?window.__logoSvg('R'):'')+'</svg><div class="enPre">EricStudios ja KSPK-Tech esittävät</div>';
  h+='<div class="enIntro">'+endEsc(END_INTRO)+'</div>';
  for(const [hd,groups,big,note] of CREDITS){h+='<div class="enSec"><div class="enH">'+endEsc(hd)+'</div>';
    for(const rows of groups){h+='<div class="enG">';   // v3.63 ryhmä: samaan aiheeseen liittyvät tehtävät tiiviisti, iso väli ryhmien välissä
      for(const [role,ns] of rows)h+='<div class="enR">'+(role?'<div class="enRole">'+endRole(role)+'</div>':'')+ns.map(n=>'<div class="enN'+(big?' big':'')+'">'+endName(n)+'</div>').join('')+'</div>';
      h+='</div>';}
    if(note)h+='<div class="enSm">'+endEsc(note)+'</div>';h+='</div>';}
  const nm=typeof pName==='function'&&pName();h+='<div class="enSec enFin" id="enFin"><div class="enH">Suurimmat kiitokset:</div><div class="enN fin">'+endEsc(nm||'Sinulle')+'</div><div class="enSm">– joka kuljit Hiidenmaan loppuun asti. Kiitos, että pelasit.</div></div>';
  h+='<div class="enCopy" id="enCopy">'+END_COPY.map((t,i)=>'<div'+(i?' class="enCopyS"':'')+'>'+endEsc(t)+'</div>').join('')+'</div>';   // v3.69 viimeisenä (pysähtyy kiitosten kanssa ruutuun)
  return h;}

/* ---------------- RUUTU ---------------- */
const END_IMG_N=23;   // img/credits/c01.jpg … (pelistä renderöidyt kuvat, v3.61)
function endBuild(){if(END.el)return;const d=document.createElement('div');d.id='endS';d.hidden=true;
  d.innerHTML='<div class="enCt"><div class="enBack"></div><div class="enBack"></div><div class="enPhs"></div><canvas class="enFx"></canvas><div class="enVig"></div><div class="enRoll"></div></div>'+
    '<svg class="enLogo" viewBox="0 0 1000 230" aria-label="Hiidenmaa"></svg>';
  document.body.appendChild(d);END.el=d;END.ct=d.querySelector('.enCt');END.backs=[...d.querySelectorAll('.enBack')];END.phs=d.querySelector('.enPhs');
  END.fx=d.querySelector('.enFx');END.roll=d.querySelector('.enRoll');END.logo=d.querySelector('.enLogo');
  END.logo.innerHTML=window.__logoSvg?window.__logoSvg('E'):'<text x="500" y="160" text-anchor="middle" font-size="150" fill="#bbb" font-family="Uncial Antiqua,serif">HIIDENMAA</text>';
  for(const ev of ['mousedown','mouseup','click','touchstart','touchend','wheel','contextmenu'])d.addEventListener(ev,e=>{e.stopPropagation();if(e.cancelable)e.preventDefault();},{passive:false});}
function endRollStart(){const R=END.roll;R.innerHTML=endRollHtml();const H=innerHeight,fin=R.querySelector('#enFin'),cp=R.querySelector('#enCopy');
  const fc=fin?(fin.offsetTop+(cp?cp.offsetTop+cp.offsetHeight:fin.offsetTop+fin.offsetHeight))/2:R.offsetHeight;   /* v3.69 kiitokset + tekijänoikeudet keskelle */END.y0=H+20;END.y1=H/2-fc;END.ry=END.y0;R.style.transform='translate(-50%,'+END.y0+'px)';
  END.fxS=null;END.imgs=[];END.imgI=0;END.imgT=-1.5;END.backI=0;endImgList(l=>{END.list=l;});}
function endRollTick(dt){const t=END.t,D=END.D,T0=2,T1=Math.max(T0+10,D-9);const k=END.ph===3?clamp((t-T0)/(T1-T0),0,1):1;
  END.ry=lerp(END.y0,END.y1,k);END.roll.style.transform='translate(-50%,'+END.ry.toFixed(1)+'px)';endFxTick(dt);endImgsTick(dt);}

/* valoanimaatio: hitaasti huojuvat valokiilat ylhäältä ja leijuva pöly (mustavalkoinen, kevyt 2D-kanvaasi puolikkaalla tarkkuudella) */
function endFxTick(dt){const c=END.fx,W=Math.max(2,innerWidth>>1),H=Math.max(2,innerHeight>>1);if(c.width!==W||c.height!==H){c.width=W;c.height=H;}const g=c.getContext('2d'),t=performance.now()/1000;
  if(!END.fxS){const R=mulberry32(77);END.fxS={b:[0,1,2,3].map(i=>({x:.18+i*.22+R()*.08,w:.05+R()*.06,s:.05+R()*.05,p:R()*TAU,a:.05+R()*.05})),m:Array.from({length:110},()=>({x:R(),y:R(),z:.3+R()*.7,p:R()*TAU,v:.006+R()*.012}))};}
  const S=END.fxS;g.clearRect(0,0,W,H);g.globalCompositeOperation='lighter';
  for(const b of S.b){const sw=Math.sin(t*b.s+b.p),x0=(b.x+sw*.05)*W,x1=(b.x+sw*.05+.18*Math.sin(t*b.s*.7+b.p))*W,w0=b.w*W*.4,w1=b.w*W*2.2,al=b.a*(.65+.35*Math.sin(t*.31+b.p*2));
    const gr=g.createLinearGradient(0,0,0,H);gr.addColorStop(0,'rgba(255,255,255,'+al.toFixed(3)+')');gr.addColorStop(.7,'rgba(255,255,255,'+(al*.25).toFixed(3)+')');gr.addColorStop(1,'rgba(255,255,255,0)');
    g.fillStyle=gr;g.beginPath();g.moveTo(x0-w0,0);g.lineTo(x0+w0,0);g.lineTo(x1+w1,H);g.lineTo(x1-w1,H);g.closePath();g.fill();}
  {const gr=g.createRadialGradient(W*.5,-H*.1,0,W*.5,-H*.1,H*.9);gr.addColorStop(0,'rgba(255,255,255,'+(.07+.03*Math.sin(t*.4)).toFixed(3)+')');gr.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=gr;g.fillRect(0,0,W,H);}
  for(const m of S.m){m.y-=m.v*m.z*dt;m.x+=Math.sin(t*.3+m.p)*.004*dt;if(m.y<-.02){m.y=1.02;m.x=Math.random();}const a=(.25+.5*Math.abs(Math.sin(t*.8+m.p)))*m.z,s=(.6+m.z*1.6);
    g.fillStyle='rgba(255,255,255,'+(a*.55).toFixed(3)+')';g.fillRect(m.x*W,m.y*H,s,s);}
  g.globalCompositeOperation='source-over';}

/* taustakuvat: pelistä renderöidyt kuvat + pelaajan omat kuvakaappaukset (kohdissa 2, 9 ja 16; puuttuvat korvataan muilla) */
function endImgList(cb){const base=[];for(let i=1;i<=END_IMG_N;i++)base.push('img/credits/c'+String(i).padStart(2,'0')+'.jpg');
  shotLoad(sh=>{const l=base.slice();[2,9,16].forEach((p,i)=>{if(sh[i])l.splice(p,0,sh[i]);});cb(l);});}
/* v3.61 käyttäjä: kuvat sivuilla (vuorotellen vasen/oikea) nousevat alhaalta ylös HITAAMMIN kuin teksti (jäävät jälkeen, parallaksi) ja katoavat yläreunaan */
function endImgsTick(dt){const L=END.list;if(!L||!L.length)return;END.imgT-=dt;const W=innerWidth,H=innerHeight,w=Math.min(W*.23,440),h=w*9/16;
  const vT=Math.max(1,(END.y0-END.y1)/Math.max(10,END.D-11)),v=Math.max((H+h)/26,vT*.42);   // kuvat ~42 % tekstin nopeudesta
  if(END.imgT<=0&&END.ph===3&&END.t<END.D-(H+h)/v*.6){END.imgT=Math.max(3.2,(END.D-16)/L.length);const src=L[END.imgI%L.length],side=END.imgI%2?1:-1;END.imgI++;
    const e=document.createElement('div');e.className='enPh';const im=new Image();im.decoding='async';im.src=src;e.appendChild(im);END.phs.appendChild(e);const R=Math.random;
    END.imgs.push({e,im,y:H+12,x:W/2+side*W*(.33+(R()-.5)*.03)-w/2,w,h,rot:(R()-.5)*2.4,z0:1.03+R()*.04,dx:(R()-.5)*W*.015});
    const B=END.backs[END.backI++%2],O=END.backs[END.backI%2];B.style.backgroundImage='url("'+src+'")';B.style.opacity=.2;O.style.opacity=0;}
  for(let i=END.imgs.length-1;i>=0;i--){const q=END.imgs[i];q.y-=v*dt;const u=clamp(1-(q.y+q.h)/(H+q.h),0,1),a=sstep(0,.14,u)*(1-sstep(.86,1,u));
    q.e.style.width=q.w+'px';q.e.style.height=q.h+'px';q.e.style.opacity=(a*.85).toFixed(3);
    q.e.style.transform='translate('+(q.x+q.dx*u).toFixed(1)+'px,'+q.y.toFixed(1)+'px) rotate('+q.rot.toFixed(2)+'deg)';q.im.style.transform='scale('+(q.z0+.08*u).toFixed(4)+')';
    if(q.y<-q.h-20){q.e.remove();END.imgs.splice(i,1);}}}
function endImgsClear(){for(const q of END.imgs)q.e.remove();END.imgs=[];if(END.backs)for(const b of END.backs){b.style.opacity=0;}}

/* ---------------- PELAAJAN KUVAKAAPPAUKSET (3 / maailma, IndexedDB 'hiidenmaa_kuvat') ----------------
   Otetaan automaattisesti hyvällä hetkellä (päivä, ulkona, ei paneelia, ei veden alla): ensimmäinen 4 min pelin jälkeen, sitten 9 min välein kunnes 3,
   sen jälkeen vanhin vaihdetaan 30 min välein. Kuva 640 × 360 JPEG piirron jälkeen (main.js frame → shotGrab). */
const SHOT={acc:0,want:false,db:null,busy:false,gap:[240,540,540],re:1800,n:-1,slot:-2};
function shotDb(cb){if(SHOT.db)return cb(SHOT.db);try{const r=indexedDB.open('hiidenmaa_kuvat',1);r.onupgradeneeded=()=>r.result.createObjectStore('shots');r.onsuccess=()=>{SHOT.db=r.result;cb(SHOT.db);};r.onerror=()=>cb(null);}catch(e){cb(null);}}
function shotKey(){return 'slot'+(typeof curSlot==='number'?curSlot:0)+':'+MAP_ID+':'+SEED;}
function shotGet(cb){shotDb(db=>{if(!db)return cb([]);try{const q=db.transaction('shots').objectStore('shots').get(shotKey());q.onsuccess=()=>cb(Array.isArray(q.result)?q.result:[]);q.onerror=()=>cb([]);}catch(e){cb([]);}});}
function shotPut(a){shotDb(db=>{if(!db)return;try{db.transaction('shots','readwrite').objectStore('shots').put(a,shotKey());}catch(e){}});}
function shotLoad(cb){let done=false;const fin=v=>{if(!done){done=true;cb(v);}};setTimeout(()=>fin([]),1500);shotGet(a=>fin(a.map(s=>s.d).filter(Boolean)));}
function shotTick(dt){if(state!=='play'||!started||END.ph||openPanel||P.dead||P.inDun||typeof curSlot!=='number'||curSlot<0)return;
  if(SHOT.slot!==shotKey()){SHOT.slot=shotKey();SHOT.n=-1;SHOT.acc=0;shotGet(a=>{SHOT.n=a.length;});return;}if(SHOT.n<0)return;
  SHOT.acc+=dt;const need=SHOT.n<3?SHOT.gap[SHOT.n]:SHOT.re;if(SHOT.acc<need||SHOT.busy)return;
  if(lightK<.7||P.swim||(typeof CAM_UW!=='undefined'&&CAM_UW>0)||P.subm||mobs.some(m=>!m.dead&&m.def.ai!=='flee'&&m.def.ai!=='neutral'&&dist2(m.pos.x,m.pos.z,P.pos.x,P.pos.z)<400))return;
  SHOT.want=true;}
function shotGrab(){SHOT.want=false;SHOT.acc=0;try{const src=renderer.domElement,W=640,H=360,c=document.createElement('canvas');c.width=W;c.height=H;const sw=src.width,sh=src.height,k=Math.max(W/sw,H/sh),w=sw*k,h=sh*k;
    c.getContext('2d').drawImage(src,(W-w)/2,(H-h)/2,w,h);const d=c.toDataURL('image/jpeg',.74);if(d.length<8000)return;SHOT.busy=true;
    shotGet(a=>{a=a.slice();if(a.length>=3){a.sort((x,y)=>x.t-y.t);a.shift();}a.push({t:Date.now(),d});shotPut(a);SHOT.n=a.length;SHOT.busy=false;});}catch(e){SHOT.busy=false;}}
