// Factions, units, buildings.
// Unit stats: men, walk/run speed (m/s), atk, def (skill), arm (armour), sh (shield, front only), chg (charge), mor (morale)
const UNITS={
 levy:  {n:'Levy Spearmen',ic:'spear',k:'inf',men:60,walk:2.2,run:4.6,atk:5,def:4,arm:1,sh:4,chg:2,mor:42,cost:140,up:28,vsCav:9,look:{helm:0,mail:0,shield:'round',wpn:'spear'},b:'barracks',lv:0},
 spear: {n:'Armoured Spearmen',ic:'spear',k:'inf',men:60,walk:2.1,run:4.3,atk:7,def:7,arm:5,sh:6,chg:3,mor:58,cost:300,up:55,vsCav:12,look:{helm:1,mail:1,shield:'kite',wpn:'spear'},b:'barracks',lv:1},
 sword: {n:'Swordsmen',ic:'sword',k:'inf',men:60,walk:2.2,run:4.6,atk:10,def:8,arm:5,sh:6,chg:5,mor:62,cost:360,up:65,look:{helm:1,mail:1,shield:'kite',wpn:'sword'},b:'barracks',lv:2},
 heavy: {n:'Axemen',ic:'axe',k:'inf',men:54,walk:2.0,run:4.2,atk:15,def:9,arm:8,sh:2,chg:8,mor:80,hc:8,cost:560,up:95,look:{helm:1,mail:2,shield:null,wpn:'axe'},b:'barracks',lv:3},
 archer:{n:'Archers',ic:'bow',k:'arch',men:56,walk:2.3,run:4.9,atk:3,def:2,arm:1,sh:0,chg:1,mor:42,cost:260,up:45,range:92,ammo:26,rel:5.6,pow:7,wind:1.3,look:{helm:0,mail:0,shield:null,wpn:'bow'},b:'range',lv:1},
 xbow:  {n:'Crossbowmen',ic:'xbow',k:'arch',men:56,walk:2.1,run:4.4,atk:4,def:4,arm:4,sh:0,chg:1,mor:52,cost:400,up:65,range:86,ammo:20,rel:8.2,pow:14,wind:.62,look:{helm:1,mail:0,shield:null,wpn:'xbow'},b:'range',lv:2},
 lhorse:{n:'Light Horse',ic:'horse',k:'cav',men:32,walk:3.6,run:10,atk:8,def:6,arm:3,sh:4,chg:14,mor:54,cost:380,up:70,look:{horse:1,helm:1,mail:0,shield:'round',wpn:'lance'},b:'stables',lv:1},
 harch: {n:'Horse Archers',ic:'hbow',k:'cav',men:32,walk:3.6,run:10,atk:5,def:4,arm:2,sh:0,chg:5,mor:50,cost:440,up:75,range:70,ammo:26,rel:5.4,pow:7,wind:1.25,look:{horse:1,helm:0,mail:0,shield:null,wpn:'bow'},b:'stables',lv:1},
 knight:{n:'Knights',ic:'lance',k:'cav',men:30,walk:3.2,run:8.8,atk:12,def:9,arm:9,sh:5,chg:26,mor:78,hp:2,cost:680,up:115,look:{horse:2,helm:1,mail:2,shield:'kite',wpn:'lance'},b:'stables',lv:2},
 gen:   {n:'Lord\'s Bodyguard',ic:'crown',k:'cav',men:20,walk:3.3,run:9,atk:14,def:12,arm:10,sh:5,chg:26,mor:95,hp:3,cost:0,up:60,look:{horse:2,helm:2,mail:2,shield:'kite',wpn:'sword'},b:null},
 cat:   {n:'Catapults',ic:'cat',k:'siege',men:16,walk:1.4,run:1.4,atk:2,def:1,arm:0,sh:0,chg:0,mor:42,cost:520,up:80,range:175,minr:30,ammo:22,rel:9,look:{helm:0,mail:0,shield:null,wpn:'none'},b:'workshop',lv:1}
};
// c: main colour, c2: second colour, ch: charge drawn on the shield
const FACTIONS={
 samuil:{n:"Samuil's Realm",adj:'Samuil’s',ruler:'Tsar Samuil',c:'#b3212b',c2:'#f0c040',ch:'sun',cap:'ohrid',arms:'cavalry',
  d:'Highlanders around Ohrid and Prespa, with Basil II bearing down from the east. Hard start.',
  u:{levy:{n:'Mountain Levy',mor:48},sword:{n:'Komita Swordsmen'},heavy:{n:'Prespa Guard',atk:14,sh:5,look:{helm:1,mail:2,shield:'round',wpn:'axe'}},knight:{n:'Boyar Cavalry'}},no:['xbow'],
  gens:['Gavril Radomir','Ivan Vladislav','Aron','Ivats','Nikulitsa','Krakra','Nestoritsa','Dragshan','Elemag','Bogdan','Teodor','Dobromir']},
 byz:{n:'Byzantine Empire',ruler:'Basil II',c:'#6d2a86',c2:'#f0c040',ch:'cross',cap:'constant',
  d:'The richest army in Christendom: cataphracts, horse archers and the Varangian Guard. Easy start.',
  u:{spear:{n:'Skoutatoi'},sword:{n:'Menavlatoi',vsCav:5},heavy:{n:'Varangian Guard',atk:17,mor:92},archer:{n:'Toxotai'},knight:{n:'Kataphraktoi',arm:12,run:7.8}},no:['xbow'],
  gens:['Nikephoros Ouranos','Eustathios Daphnomeles','Nikephoros Xiphias','David Areianites','Theophylact Botaneiates','Leo Tornikios','Constantine Diogenes','Bardas Phokas','John Kourkouas','Michael Maleinos']},
 hre:{n:'Holy Roman Empire',ruler:'Otto III',c:'#e0b422',c2:'#1d1a18',ch:'eagle',cap:'mainz',
  d:'Wide, wealthy and central, with crossbows and heavy horse. Easy start, long borders.',
  u:{heavy:{n:'Dismounted Ritter',sh:4,look:{helm:1,mail:2,shield:'kite',wpn:'sword'}},knight:{n:'Ritter'}},no:['harch'],
  gens:['Henry of Bavaria','Eckard of Meissen','Hermann of Swabia','Bernard of Saxony','Otto of Carinthia','Gero','Dietrich','Siegfried','Conrad','Werner']},
 france:{n:'Kingdom of France',ruler:'Robert II',c:'#2450b5',c2:'#ffffff',ch:'fess',cap:'paris',
  d:'The best knights in Europe and rich land, but neighbours on every side.',
  u:{knight:{n:'Chevaliers',chg:31,mor:84},heavy:{n:'Dismounted Chevaliers',sh:4,look:{helm:1,mail:2,shield:'kite',wpn:'sword'}}},no:['harch'],
  gens:['Odo of Blois','Baldwin of Flanders','William of Aquitaine','Fulk Nerra','Raymond of Toulouse','Hugh','Bouchard','Drogo','Guy','Renaud']},
 eng:{n:'Kingdom of England',ruler:'Aethelred II',c:'#d8d4c8',c2:'#b3212b',ch:'cross',cap:'london',
  d:'An island realm with stubborn axemen. Safe start, slow to reach the continent.',
  u:{levy:{n:'Fyrd',mor:47},heavy:{n:'Housecarls',atk:17,mor:90},archer:{n:'Fyrd Archers',range:100}},no:['harch'],
  gens:['Edmund Ironside','Uhtred of Bamburgh','Leofric','Byrhtnoth','Ulfcytel','Aelfhelm','Godwin','Eadric','Wulfnoth','Osric']},
 hun:{n:'Kingdom of Hungary',ruler:'Stephen I',c:'#2f7d46',c2:'#ffffff',ch:'patr',cap:'esztergom',
  d:'Swift horse archers on the plain, newly crowned and surrounded by opportunity.',
  u:{harch:{n:'Magyar Horse Archers',ammo:32,mor:56},lhorse:{n:'Szekely Horse'}},no:['xbow'],
  gens:['Csanad','Gyula','Imre','Aba Samuel','Peter','Vecelin','Hont','Pazmany','Bela','Andras']},
 pol:{n:'Poland',ruler:'Boleslaw the Brave',c:'#e8e4dc',c2:'#c41f3a',ch:'pale',cap:'gniezno',
  d:'A hungry young state with weak neighbours to the north and rich ones to the west.',
  u:{lhorse:{n:'Druzhina Riders',atk:9}},no:[],
  gens:['Mieszko','Bezprym','Otto','Sieciech','Dobroslaw','Zbigniew','Wladyslaw','Kazimierz','Skarbimir','Jaksa']},
 rus:{n:"Kievan Rus'",ruler:'Vladimir the Great',c:'#1f8a92',c2:'#f0c040',ch:'trident',cap:'kiev',
  d:'Vast forests, few enemies, long marches. The Druzhina is worth the wait.',
  u:{heavy:{n:'Druzhina Axemen'},knight:{n:'Mounted Druzhina'}},no:['xbow'],
  gens:['Yaroslav','Mstislav','Boris','Gleb','Sviatopolk','Dobrynya','Vysheslav','Sudislav','Izyaslav','Vsevolod']},
 leon:{n:'Kingdom of Leon',ruler:'Alfonso V',c:'#9c4fa8',c2:'#ffffff',ch:'saltire',cap:'leon',
  d:'Four mountain provinces against the might of Cordoba. Very hard start.',
  u:{lhorse:{n:'Jinetes',run:10.6},spear:{n:'Asturian Spearmen',mor:66}},no:['harch'],
  gens:['Menendo Gonzalez','Sancho Garcia','Garcia Sanchez','Fernan Laynez','Rodrigo','Gonzalo','Alvar','Nuno','Diego','Ramiro']},
 cord:{n:'Caliphate of Cordoba',ruler:'Al-Mansur',c:'#e9efe6',c2:'#1f7a46',ch:'crescent',cap:'cordoba',
  d:'The greatest city in the west. Rich, strong and only the Pyrenees to cross. Easy start.',
  u:{spear:{n:'Andalusi Spearmen'},heavy:{n:'Saqaliba Guard',sh:4,look:{helm:1,mail:2,shield:'round',wpn:'sword'}},lhorse:{n:'Berber Horse',run:10.8},knight:{n:'Andalusi Lancers'}},no:['harch'],
  gens:['Abd al-Malik','Wadih','Ghalib','Sanchuelo','Hisham','Mujahid','Zawi ibn Ziri','Khayran','Mundhir','Sulayman']},
 fat:{n:'Fatimid Caliphate',ruler:'Al-Hakim',c:'#3a8f3a',c2:'#f4f1e6',ch:'crescent',cap:'cairo',
  d:'The wealth of the Nile and the Levant, with a long desert between its halves.',
  u:{sword:{n:'Daylami Infantry'},heavy:{n:'Nubian Axemen',arm:5,atk:16},harch:{n:'Turkish Ghulams',arm:4},knight:{n:'Ghulam Lancers'}},no:['xbow'],
  gens:['Jaysh ibn Samsama','Barjawan','Yarukh','Manjutakin','Fadl ibn Salih','Husayn ibn Jawhar','Anushtakin','Jafar','Raydan','Ali ibn Falah']},
 ind:{n:'Independent',ruler:'Local lords',c:'#8b8074',c2:'#5b5148',ch:'none',u:{},no:['xbow'],
  gens:['the local lord']}
};
const PLAYABLE=['samuil','byz','hre','france','eng','hun','pol','rus','leon','cord','fat'];
function utype(f,t){const b=UNITS[t],o=(FACTIONS[f]&&FACTIONS[f].u[t])||{};return Object.assign({t},b,o)}
const BUILD={
 farm:{n:'Farms',max:3,cost:[500,900,1500],d:'+20% income per level'},
 market:{n:'Market',max:3,cost:[600,1100,1900],d:'+25% income per level'},
 church:{n:'Temple',max:2,cost:[400,900],d:'Keeps public order up'},
 barracks:{n:'Barracks',max:3,cost:[500,1000,1800],d:'Unlocks spearmen, then swordsmen, then elite foot'},
 range:{n:'Archery range',max:2,cost:[450,1000],d:'Unlocks archers, then crossbows'},
 stables:{n:'Stables',max:2,cost:[650,1400],d:'Unlocks light horse, then knights'},
 workshop:{n:'Siege workshop',max:1,cost:[1200],d:'Unlocks catapults, which break walls'},
 walls:{n:'Walls',max:2,cost:[800,1900],d:'Forces attackers into a siege assault'}
};
const SEASONS=['Spring','Summer','Autumn','Winter'];
const clamp=(v,a,b)=>v<a?a:v>b?b:v,lerp=(a,b,t)=>a+(b-a)*t,rnd=(a=1,b)=>b===undefined?Math.random()*a:a+Math.random()*(b-a),pick=a=>a[Math.random()*a.length|0];
// Shield emblem drawn on a canvas: used for flags, buttons and map pins
function drawArms(g,f,x,y,w,h){const F=FACTIONS[f];g.save();g.translate(x,y);g.fillStyle=F.c;g.fillRect(0,0,w,h);g.fillStyle=g.strokeStyle=F.c2;const cx=w/2,cy=h/2,r=Math.min(w,h)*.36;g.lineWidth=r*.36;
 const L=(a,b,c,d)=>{g.beginPath();g.moveTo(a,b);g.lineTo(c,d);g.stroke()};
 switch(F.ch){
 case'sun':for(let i=0;i<8;i++){const a=i*Math.PI/4;g.beginPath();g.moveTo(cx+Math.cos(a-.2)*r*.4,cy+Math.sin(a-.2)*r*.4);g.lineTo(cx+Math.cos(a)*r*1.35,cy+Math.sin(a)*r*1.35);g.lineTo(cx+Math.cos(a+.2)*r*.4,cy+Math.sin(a+.2)*r*.4);g.fill()}g.beginPath();g.arc(cx,cy,r*.45,0,7);g.fill();break;
 case'cross':L(cx,0,cx,h);L(0,cy,w,cy);break;
 case'saltire':L(0,0,w,h);L(w,0,0,h);break;
 case'fess':g.fillRect(0,h*.2,w,h*.16);g.fillRect(0,h*.64,w,h*.16);break;
 case'pale':g.fillRect(0,h/2,w,h/2);break;
 case'patr':L(cx,cy-r*1.1,cx,cy+r*1.2);L(cx-r*.6,cy-r*.6,cx+r*.6,cy-r*.6);L(cx-r,cy,cx+r,cy);break;
 case'crescent':g.beginPath();g.arc(cx,cy,r,0,7);g.fill();g.fillStyle=F.c;g.beginPath();g.arc(cx+r*.4,cy-r*.1,r*.8,0,7);g.fill();break;
 case'trident':L(cx,cy-r,cx,cy+r);L(cx-r*.8,cy-r,cx-r*.8,cy+r*.3);L(cx+r*.8,cy-r,cx+r*.8,cy+r*.3);L(cx-r*.95,cy+r*.3,cx+r*.95,cy+r*.3);break;
 case'eagle':g.beginPath();g.moveTo(cx,cy-r*1.1);g.lineTo(cx+r*.3,cy-r*.4);g.lineTo(cx+r*1.2,cy-r*.8);g.lineTo(cx+r*.9,cy+r*.4);g.lineTo(cx+r*.3,cy+r*.3);g.lineTo(cx+r*.5,cy+r*1.2);g.lineTo(cx-r*.5,cy+r*1.2);g.lineTo(cx-r*.3,cy+r*.3);g.lineTo(cx-r*.9,cy+r*.4);g.lineTo(cx-r*1.2,cy-r*.8);g.lineTo(cx-r*.3,cy-r*.4);g.fill();break;}
 g.restore()}
// Small unit pictograms, 24x24 paths
const ICON={spear:'M4 20 17 7M15 4l5 0 0 5-4 1-2-2z',sword:'M5 19l3-3M6 14l4 4M9 15 19 5M19 5l1-1-4 .5',axe:'M6 20 16 6M12 5c4-3 8 0 8 4-3 0-6 0-8 2',bow:'M7 4c9 3 13 8 13 16M7 4 20 20M4 20 15 9M11 9h4v4',xbow:'M5 19 18 6M8 7c4-3 9 4 9 9M8 7l9 9',horse:'M6 20c0-6 2-8 1-11l5-6 2 3 6 4-2 3-4-1c1 4 1 5 0 8',hbow:'M4 20c0-6 2-8 1-10l4-5 2 2 5 3-2 3-3-1c1 3 1 5 0 8M17 3c5 5 5 11 0 16M17 3v16',lance:'M5 20c0-6 2-7 1-10l4-5 2 2 5 3-2 3-3-1c1 3 1 5 0 8M4 16 21 4',crown:'M4 18h16M4 18 3 8l5 4 4-7 4 7 5-4-1 10',cat:'M3 19h18M6 19l3-7h6l3 7M12 12 5 4M4 6l3-3'};
function icon(k,s=24){return `<svg class="ic" width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="${ICON[k]}"/></svg>`}
