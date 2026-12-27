// Campaign rules: provinces, armies, money, diplomacy, rival kingdoms.
const key=(a,b)=>a<b?a+'|'+b:b+'|'+a;
const GAR={1:['levy','levy'],2:['levy','levy','spear','archer'],3:['levy','spear','spear','archer','archer']};
class Campaign{
 constructor(me,diff){this.v=1;this.me=me;this.diff=diff;this.turn=0;this.nid=1;this.war={};this.truce={};this.trade={};this.ally={};this.rel={};this.log=[];this.fac={};this.armies=[];this.won=false;
  for(const f of PLAYABLE)this.fac[f]={gold:f===me?1800:1500,alive:true,tax:1,gi:0};
  this.prov=MAP.prov.map(p=>{const q={o:p.owner,b:{farm:p.lv>1?1:0,market:p.lv>2?1:0,church:p.lv>1?1:0,barracks:p.lv>1?p.lv-1:0,range:p.lv>1?1:0,stables:p.lv>1?1:0,workshop:p.lv>2?1:0,walls:p.lv>2?2:p.lv>1?1:0},un:0,gar:[],q:[],lost:0};q.gar=this.garFor(p.lv,p.owner);return q});
  for(const f of PLAYABLE){const c=pix(FACTIONS[f].cap);this.army(f,c,['spear','spear','levy','sword','archer','archer','lhorse'],FACTIONS[f].ruler,2);const own=this.of(f).filter(i=>i!==c);if(own.length>5){const b=own.sort((a,b)=>this.hostN(b,f)-this.hostN(a,f))[0];this.army(f,b,['spear','levy','levy','archer','lhorse'],this.gname(f),1)}}
  if(me==='samuil'){const a=this.armies.find(a=>a.o==='samuil');a.u.push(U('knight',1),U('heavy',1))}
  this.setWar('samuil','byz');this.setWar('leon','cord');this.addRel('pol','hre',-25);this.addRel('byz','fat',-30);this.addRel('hun','samuil',15);this.addRel('eng','france',-10)}
 static load(d){return Object.assign(Object.create(Campaign.prototype),d)}
 garFor(lv,o){const g=GAR[lv].map(t=>U(t));if(o==='ind'){g.push(U('spear'),U('spear'),U(lv>1?'sword':'archer'));if(lv>1)g.push(U('lhorse'),U('archer'))}return g}
 of(f){const r=[];this.prov.forEach((p,i)=>{if(p.o===f)r.push(i)});return r}
 nb(i){return MAP.prov[i].adj.concat(MAP.seaAdj[i])}
 sea(a,b){return !MAP.prov[a].adj.includes(b)}
 hostN(i,f){return this.nb(i).filter(j=>this.prov[j].o!==f).length}
 gname(f){const L=FACTIONS[f].gens;const g=this.fac[f];return L[g?g.gi++%L.length:0]}
 army(f,p,types,gen,star=0){const a={id:this.nid++,o:f,p,u:[U('gen',star>1?1:0),...types.map(t=>U(t))],gen:gen||this.gname(f),star,mv:2,sg:null};this.armies.push(a);return a}
 at(i,f){return this.armies.filter(a=>a.p===i&&(!f||a.o===f))}
 isWar(a,b){return a!==b&&(a==='ind'||b==='ind'||!!this.war[key(a,b)])}
 setWar(a,b){const k=key(a,b);this.war[k]=this.turn+1;delete this.trade[k];delete this.ally[k];delete this.truce[k];this.addRel(a,b,-60)}
 peace(a,b){const k=key(a,b);delete this.war[k];this.truce[k]=this.turn+8;this.addRel(a,b,25)}
 getRel(a,b){return this.rel[key(a,b)]||0}
 addRel(a,b,n){const k=key(a,b);this.rel[k]=clamp((this.rel[k]||0)+n,-100,100)}
 income(i){const p=this.prov[i],w=MAP.prov[i].w,b=p.b,t=this.fac[p.o]?[.7,1,1.35][this.fac[p.o].tax]:1;return Math.round(w*46*(1+.2*b.farm+.25*b.market)*t*(1-p.un/160))}
 trades(f){return Object.keys(this.trade).filter(k=>k.split('|').includes(f)).length}
 upkeep(f){let s=0;for(const a of this.armies)if(a.o===f)for(const u of a.u)s+=UNITS[u.t].up*(.4+.6*u.hp);return Math.round(s)}
 waste(f){return clamp((this.of(f).length-7)*.02,0,.45)}
 net(f){let s=0;for(const i of this.of(f))s+=this.income(i);s=s*(1-this.waste(f))+110;s+=this.trades(f)*130;if(f!==this.me)s*=[.8,1,1.3][this.diff];return Math.round(s-this.upkeep(f))}
 val(u,f){const T=utype(f,u.t);return(T.atk+T.def+T.arm+T.sh*.6+(T.range?8:0)+T.chg*.4+T.mor*.12)*T.men*u.hp*(T.hp||1)**.7*(1+u.xp*.12)}
 pow(L,f){return L.reduce((s,u)=>s+this.val(u,f),0)}
 total(f){return this.armies.filter(a=>a.o===f).reduce((s,a)=>s+this.pow(a.u,f),0)+this.of(f).length*2200}
 defenders(i){const p=this.prov[i],ar=this.at(i,p.o),L=[];for(const a of ar)L.push(...a.u);L.push(...p.gar);return{armies:ar,units:L.slice(0,14)}}
 can(i,t){const T=UNITS[t],b=this.prov[i].b;return !FACTIONS[this.prov[i].o].no.includes(t)&&(!T.b||(b[T.b]||0)>=T.lv)}
 cap(i){return MAP.prov[i].lv>2?4:MAP.prov[i].lv>1?3:2}
 recruit(i,t){const p=this.prov[i],T=utype(p.o,t),F=this.fac[p.o];if(p.q.length>=this.cap(i)||F.gold<T.cost||!this.can(i,t))return false;F.gold-=T.cost;p.q.push(t);return true}
 build(i,b){const p=this.prov[i],B=BUILD[b],l=p.b[b]||0,F=this.fac[p.o];if(l>=B.max||p.bq||F.gold<B.cost[l])return false;F.gold-=B.cost[l];p.bq=b;return true}
 // where an army can go now: {province: 'move'|'attack'}
 reach(a){const r={};if(a.mv<=0)return r;for(const j of this.nb(a.p)){const o=this.prov[j].o;if(o===a.o){if(!this.sea(a.p,j)||a.mv>1)r[j]='move'}else r[j]=this.isWar(a.o,o)?'attack':'war'}if(a.mv>1)for(const j of Object.keys(r))if(r[j]==='move'&&!this.sea(a.p,+j))for(const k of MAP.prov[j].adj)if(this.prov[k].o===a.o&&k!==a.p&&!(k in r))r[k]='move';return r}
 move(a,j){a.mv-=this.sea(a.p,j)||!this.nb(a.p).includes(j)?2:1;a.p=j;a.sg=null}
 merge(a,b){while(b.u.length&&a.u.length<12){const k=b.u.findIndex(u=>u.t!=='gen');if(k<0)break;a.u.push(...b.u.splice(k,1))}a.mv=Math.min(a.mv,b.mv);if(b.u.length<=1)this.kill(b)}
 kill(a){const i=this.armies.indexOf(a);if(i>=0)this.armies.splice(i,1)}
 walls(i,a){const w=this.prov[i].b.walls||0;return a&&a.sg&&a.sg.p===i&&a.sg.t>=3?0:w}
 auto(a,i){const D=this.defenders(i),f=a.o,g=this.prov[i].o,w=this.walls(i,a);const x=this.pow(a.u,f)*(1+a.star*.05)*rnd(.86,1.16),y=this.pow(D.units,g)*[1,1.35,1.75][w]*rnd(.86,1.16)*(1+(D.armies[0]?D.armies[0].star*.05:0));const win=x>y,r=win?x/y:y/x,lw=clamp(.42/r**1.4,.03,.6),ll=rnd(.55,.85);const hit=(L,l)=>L.map(u=>({ref:u,left:clamp(u.hp*(1-l*rnd(.6,1.4)),0,1),kills:win===(L===a.u)?9:3}));return{win,res:[hit(a.u,win?lw:ll),hit(D.units,win?ll:lw)],auto:1}}
 odds(a,i){const D=this.defenders(i);return this.pow(a.u,a.o)/((this.pow(D.units,this.prov[i].o)*[1,1.35,1.75][this.walls(i,a)])||1)}
 // r.res[0] is the attacker's side
 apply(a,i,r){const p=this.prov[i],old=p.o,D=this.defenders(i),men=L=>L.reduce((s,u)=>s+u.hp,0);for(const L of r.res)for(const x of L){x.ref.hp=x.left;if(x.kills>14&&x.ref.xp<3&&x.left>.1)x.ref.xp++}const cut=L=>L.filter(u=>u.hp>.1);a.u=cut(a.u);for(const d of D.armies)d.u=cut(d.u);p.gar=cut(p.gar);a.mv=0;const out={old};
  if(r.win){for(const d of D.armies){const safe=this.nb(i).filter(j=>this.prov[j].o===old&&!this.sea(i,j));if(d.u.length&&safe.length&&men(d.u)>.3){d.p=pick(safe);d.mv=0;d.sg=null}else{this.kill(d);out.killed=d.gen}}p.o=a.o;p.gar=[];p.q=[];p.bq=null;p.un=old==='ind'?28:42;p.lost=this.turn;a.p=i;a.sg=null;a.star=Math.min(5,a.star+(Math.random()<.6?1:0));if(!a.u.some(u=>u.t==='gen'))a.u.unshift(Object.assign(U('gen'),{hp:.5}));out.taken=true;this.checkDead(old,a.o)}
  else{for(const d of D.armies)d.star=Math.min(5,d.star+(Math.random()<.5?1:0));a.sg=null;if(!a.u.length||men(a.u)<.5)this.kill(a)}
  for(const d of D.armies)if(!d.u.length)this.kill(d);return out}
 checkDead(f,by){if(f==='ind'||!this.fac[f])return;const F=this.fac[f];if(F.alive&&!this.of(f).length){F.alive=false;this.armies=this.armies.filter(a=>a.o!==f);for(const o of['war','trade','ally'])for(const k in this[o])if(k.split('|').includes(f))delete this[o][k];this.log.push(FACTIONS[f].n+' has been destroyed by '+FACTIONS[by].n+'.')}}
 // start of a faction's turn
 upkeepPhase(f){const F=this.fac[f];F.gold+=this.net(f);if(F.gold<0){let w=null,wa=null;for(const a of this.armies)if(a.o===f)for(const u of a.u){u.hp*=.92;if(u.t!=='gen'&&(!w||this.val(u,f)<this.val(w,f))){w=u;wa=a}}if(w)wa.u=wa.u.filter(u=>u!==w);F.gold=Math.max(F.gold,-400);if(f===this.me)this.log.push('The treasury is empty. Unpaid men are deserting'+(w?', and your '+utype(f,w.t).n+' went home.':'.'))}
  for(const a of this.armies)if(a.o===f){a.mv=2;if(this.prov[a.p].o===f&&!a.sg)for(const u of a.u)u.hp=Math.min(1,u.hp+.12);if(a.sg){const q=a.sg.p;if(this.prov[q].o===f||!this.isWar(f,this.prov[q].o))a.sg=null;else{a.sg.t++;for(const u of this.defenders(q).units)u.hp*=.86}}}
  for(const i of this.of(f)){const p=this.prov[i],P=MAP.prov[i];if(p.bq){p.b[p.bq]=(p.b[p.bq]||0)+1;if(f===this.me)this.log.push(BUILD[p.bq].n+' finished in '+P.name+'.');p.bq=null}
   if(p.q.length){let a=this.at(i,f).find(a=>a.u.length<12);for(const t of p.q){if(!a||a.u.length>=12){a=this.army(f,i,[],null,0)}a.u.push(U(t))}if(f===this.me)this.log.push(p.q.length+' new regiment'+(p.q.length>1?'s':'')+' ready in '+P.name+'.');p.q=[]}
   const want=GAR[P.lv];if(!this.armies.some(a=>a.sg&&a.sg.p===i)){for(const u of p.gar)u.hp=Math.min(1,u.hp+.25);if(p.gar.length<want.length&&this.turn-p.lost>1)p.gar.push(Object.assign(U(want[p.gar.length]),{hp:.5}))}
   p.un=clamp(p.un-5-(p.b.church||0)*3+[-4,0,7][F.tax]-(this.at(i,f).length?6:0),0,100);if(p.un>62&&Math.random()<.22&&!this.at(i,f).length){p.o='ind';p.gar=this.garFor(P.lv,'ind');p.un=0;this.log.push(P.name+' has revolted against '+FACTIONS[f].n+'!');this.checkDead(f,'ind')}}}
 // ---- rival kingdoms. hook.fight(army, province) is called when the player is attacked.
 async ai(f,hook){const F=this.fac[f];if(!F.alive)return;this.upkeepPhase(f);if(!F.alive)return;const own=this.of(f),R=[1.55,1.3,1.12][this.diff];
  // money
  const gross=own.reduce((s,i)=>s+this.income(i),0)*(1-this.waste(f)),cost=this.upkeep(f),front=own.filter(i=>this.nb(i).some(j=>this.isWar(f,this.prov[j].o)));let guard=0;
  while(F.gold>450&&this.upkeep(f)<gross*.62&&guard++<5){let ar=this.armies.filter(a=>a.o===f&&a.u.length<12&&this.prov[a.p].o===f).sort((a,b)=>b.u.length-a.u.length)[0];if(!ar||(this.armies.filter(a=>a.o===f).length<1+own.length/6&&Math.random()<.3)){const b=front.length?pick(front):pick(own);ar=this.army(f,b,[],null,0)}
   const best=Math.max(...['barracks','range','stables'].map(b=>1)),pool=Object.keys(UNITS).filter(t=>UNITS[t].cost&&!FACTIONS[f].no.includes(t)&&own.some(i=>this.can(i,t))&&UNITS[t].cost<=F.gold),n=t=>ar.u.filter(u=>u.t===t).length;if(!pool.length)break;const w=t=>({levy:gross<900?2:.4,spear:2.2,sword:2,heavy:1.6,archer:1.8,xbow:1.6,lhorse:1,harch:1.2,knight:1.8,cat:n('cat')?0:.5})[t]/(1+n(t)*.8);const t=pool.sort((a,b)=>w(b)*rnd(.5,1.5)-w(a)*rnd(.5,1.5))[0];F.gold-=UNITS[t].cost;ar.u.push(U(t))}
  if(F.gold>900&&Math.random()<.6){const i=pick(own),o=Object.keys(BUILD).filter(b=>(this.prov[i].b[b]||0)<BUILD[b].max&&BUILD[b].cost[this.prov[i].b[b]||0]<F.gold*.7);if(o.length&&!this.prov[i].bq)this.build(i,pick(o))}
  // diplomacy
  const wars=PLAYABLE.filter(g=>g!==f&&this.war[key(f,g)]),nbf=[...new Set(own.flatMap(i=>this.nb(i).map(j=>this.prov[j].o)))].filter(g=>g!==f&&g!=='ind');
  // quiet borders make kings greedy, and whoever grows too large frightens his neighbours into a league
  const big=g=>this.of(g).length>=16;if(!wars.length)F.calm=(F.calm||0)+1;else F.calm=0;for(const g of nbf)if(big(g))this.addRel(f,g,-1-this.diff);
  if(!wars.length&&this.turn>5&&Math.random()<.05+.03*this.diff+Math.min(.16,F.calm*.012)){const c=nbf.filter(g=>!this.ally[key(f,g)]&&!((this.truce[key(f,g)]||0)>this.turn)&&this.getRel(f,g)<(big(g)?45:25)&&this.total(f)>this.total(g)*(big(g)?.45:.95));if(c.length){const g=c.sort((a,b)=>(big(b)-big(a))*2+rnd(-1,1))[0];this.setWar(f,g);if(big(g))for(const h of PLAYABLE)if(h!==f&&h!==g&&h!==this.me&&this.fac[h].alive&&!this.war[key(h,g)]&&!this.ally[key(h,g)]&&!((this.truce[key(h,g)]||0)>this.turn)&&this.getRel(h,g)<10&&this.of(h).some(i=>this.nb(i).some(j=>this.prov[j].o===g))&&Math.random()<.45){this.setWar(h,g);this.log.push(FACTIONS[h].n+' joins the war against '+(g===this.me?'you':FACTIONS[g].n)+'!')}this.log.push(FACTIONS[f].n+' declares war on '+(g===this.me?'you':FACTIONS[g].n)+'!');if(g===this.me)await hook.say('War',`${FACTIONS[f].ruler} of ${FACTIONS[f].n} has declared war on you.`)}}
  for(const g of wars){const age=this.turn-this.war[key(f,g)],weak=this.total(f)<this.total(g)*.75;if(age>7&&Math.random()<(weak?.2:.05)){if(g===this.me){if(await hook.peace(f))this.peace(f,g)}else{this.peace(f,g);this.log.push(FACTIONS[f].n+' and '+FACTIONS[g].n+' make peace.')}}}
  for(const g of PLAYABLE)if(g!==f&&this.getRel(f,g)<0&&!this.war[key(f,g)]&&Math.random()<.2)this.addRel(f,g,1);
  // armies: rivals prepare between campaigns, and leave the player alone at the very start
  let push=Math.random()<[.3,.42,.55][this.diff]?1:0;if(push&&Math.random()<.25)push=2;
  for(const a of this.armies.filter(a=>a.o===f)){let steps=0;while(this.armies.includes(a)&&a.mv>0&&steps++<3){
    for(const b of this.at(a.p,f))if(b!==a&&a.u.length<12&&b.u.length>1&&b.u.length<=a.u.length)this.merge(a,b);
    const opt=this.nb(a.p).filter(j=>this.isWar(f,this.prov[j].o)&&!(this.sea(a.p,j)&&Math.random()<.5)).map(j=>({j,r:this.odds(a,j)})).filter(x=>x.r>R).sort((x,y)=>MAP.prov[y.j].w*Math.min(y.r,2)-MAP.prov[x.j].w*Math.min(x.r,2));
    if(opt.length&&push>0&&!(this.turn<4&&this.prov[opt[0].j].o===this.me)){push--;const j=opt[0].j;if(this.prov[j].o===this.me)await hook.fight(a,j);else{const r=this.auto(a,j);this.apply(a,j,r)}break}
    // walk toward the nearest front, stay home when it is threatened
    const thr=this.nb(a.p).some(j=>this.at(j).some(b=>this.isWar(f,b.o)&&this.pow(b.u,b.o)>this.pow(a.u,f)*.7));if(thr)break;if(front.includes(a.p)&&Math.random()<.75)break;
    const prev={[a.p]:-1},Q=[a.p];let goal=-1;while(Q.length){const c=Q.shift();if(c!==a.p&&front.includes(c)){goal=c;break}for(const j of this.nb(c))if(this.prov[j].o===f&&!(j in prev)){prev[j]=c;Q.push(j)}}if(goal<0)break;while(prev[goal]!==a.p)goal=prev[goal];if(this.sea(a.p,goal)&&a.mv<2)break;this.move(a,goal)}}}
 // chance that faction g accepts a deal from the player
 accept(kind,g,gift=0){const me=this.me,r=this.getRel(me,g),s=this.total(me)/this.total(g),nb=this.of(g).some(i=>this.nb(i).some(j=>this.prov[j].o===me));if(kind==='trade')return r>-20;if(kind==='ally')return r>=30&&Object.keys(this.war).some(k=>k.includes(me))|| r>=45;if(kind==='peace')return s*35+gift/40+(this.turn-this.war[key(me,g)])*2.5+r*.2>45}
}
const U=(t,xp=0)=>({t,hp:1,xp});
const pix=id=>MAP.prov.findIndex(p=>p.id===id);
MAP.seaAdj=MAP.prov.map(()=>[]);for(const[a,b]of MAP.sea){MAP.seaAdj[a].push(b);MAP.seaAdj[b].push(a)}
