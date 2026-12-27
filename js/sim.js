// Battle simulation: every man is tracked on his own; regiments give the orders.
const HALF=158,b64=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
const SLOW={wall:.62,ring:.45};
class Sim{
 constructor(o){Object.assign(this,o);this.t=0;this.units=[];this.shots=[];this.fx=[];this.over=null;this.noise=Gfx.noise2(o.seed||1);this.started=false;this.limit=(o.siege?14:11)*60;this.msgs=[];
  const A={plain:4,hill:15,mountain:22,forest:7,desert:6}[o.terrain]||5;this.amp=this.siege?3:A;
  this.woods=[];const nW={plain:2,hill:3,mountain:3,forest:7,desert:0}[o.terrain]||2;const R=mul(o.seed||1);for(let i=0;i<nW;i++){const x=(R()-.5)*270,z=(R()-.5)*(this.siege?90:200);if(this.siege&&Math.abs(x)<50)continue;this.woods.push({x,z,r:13+R()*15})}
  if(o.siege){const d=o.siege.def,wz=d?-42:42;this.wall={def:d,z:wz,lv:o.siege.walls,segs:[],towers:[]};for(let k=-11;k<=11;k++)this.wall.segs.push({x:k*14,k,gate:k===0,hp:k?90+60*o.siege.walls:200+130*o.siege.walls,max:k?90+60*o.siege.walls:200+130*o.siege.walls,open:false});for(let k=-10;k<=10;k+=2)this.wall.towers.push({x:k*14+7,cd:rnd(2)})}
  if(this.wall){const W=this.wall;W.plaza={x:0,z:W.z+(W.def?-1:1)*60,t:0,need:40}}this.gw=166;this.cell=2;this.head=new Int32Array(this.gw*this.gw);this.men=[];
  this.sides.forEach((S,i)=>this.deploy(S,i));this.next=new Int32Array(this.men.length);this.start0=[0,1].map(i=>this.str(i));this.aiT=[0,0];this.phase=['form','form'];
 }
 height(x,z){const n=this.noise(x*.0095+5,z*.0095+9,3);let h=(n-.5)*2*this.amp;const e=Math.max(Math.abs(x),Math.abs(z))-190;if(e>0)h+=Math.min(1,e/160)*this.amp*2.2*this.noise(x*.006,z*.006+40,2);if(this.wall){const d=Math.abs(z-this.wall.z);h*=clamp((d-6)/40,0,1)}return h}
 inWood(x,z){for(const w of this.woods)if((x-w.x)**2+(z-w.z)**2<w.r*w.r)return true;return false}
 deploy(S,side){const us=S.units.map((q,i)=>this.mk(q,side,S.f,i)),d=side?-1:1;let z0=this.wall?(side===this.wall.def?this.wall.z+d*26:-this.wall.z+d*30):62*d;const face=side?0:Math.PI;
  const row=(L,z,gap=4)=>{let w=L.reduce((a,u)=>a+u.w()+gap,-gap),x=-w/2;for(const u of L){const c=x+u.w()/2;this.place(u,c*(side?-1:1),z,face);x+=u.w()+gap}return w};
  const inf=us.filter(u=>u.T.k==='inf'),arch=us.filter(u=>u.T.k==='arch'),cav=us.filter(u=>u.T.k==='cav'&&u.t!=='gen'),gen=us.filter(u=>u.t==='gen'),cat=us.filter(u=>u.T.k==='siege');
  inf.sort((a,b)=>b.T.atk+b.T.arm-a.T.atk-a.T.arm);const mid=[];inf.forEach((u,i)=>i%2?mid.push(u):mid.unshift(u));
  const front=mid.slice(0,7),back=mid.slice(7);const behind=this.wall&&side===this.wall.def;
  const w=Math.max(front.length?row(front,z0):0,30);if(back.length)row(back,z0+d*14);if(arch.length)row(arch,z0+(behind?d*13:-d*14)*(front.length?1:0),5);
  cav.forEach((u,i)=>{const s=i%2?1:-1,k=i>>1;this.place(u,s*Math.min(w/2+22+k*30,135),z0+d*(k>2?20:2),face)});if(cat.length)row(cat,z0+d*24,12);if(gen.length)row(gen,z0+d*30)}
 mk(q,side,f,i){const T=utype(f,q.t),n=Math.max(1,Math.round(T.men*(this.scale||1)*q.hp)),u=new Regiment(this,q,T,side,f,i,n,Math.round(T.men*(this.scale||1)));this.units.push(u);return u}
 place(u,x,z,face){x=clamp(x,-HALF+8,HALF-8);z=clamp(z,-HALF+6,HALF-6);u.x=x;u.z=z;u.face=u.dface=face;u.order=null;u.reslot();for(const s of u.men){const p=u.slot(s.i);s.x=s.px=p[0];s.z=p[1];s.r=face;s.vx=s.vz=0}u.centroid()}
 str(i){let s=0;for(const u of this.units)if(u.side===i&&!u.gone&&!u.rout)s+=u.alive*u.val;return s}
 say(t,bad,u){this.msgs.push({t,bad,x:u&&u.cx,z:u&&u.cz})}
 // ---- walls
 openings(side){const o=[];if(this.wall)for(const g of this.wall.segs)if(g.open||(g.gate&&side===this.wall.def))o.push(g);return o}
 openAt(x,side){for(const g of this.wall.segs)if((g.open||(g.gate&&side===this.wall.def))&&Math.abs(x-g.x)<(g.gate?3.4:6.4))return true;return false}
 steer(x,z,tx,tz,side){const W=this.wall;if(!W)return null;const a=z-W.z,b=tz-W.z;if(a*b>=0&&Math.abs(a)>1)return null;const s=Math.sign(a)||1;let best=null,bd=1e9;for(const g of this.openings(side)){const d=Math.abs(x-g.x)+Math.abs(tx-g.x)*.6;if(d<bd){bd=d;best=g}}
  if(!best)return[clamp(x*.3,-7,7),W.z+s*3.2,1];const hw=best.gate?2.6:5.6;if(Math.abs(x-best.x)<hw)return[clamp(tx,best.x-hw,best.x+hw),W.z-s*5];return[best.x+clamp(x-best.x,-hw*.7,hw*.7),W.z+s*(Math.abs(a)>9?6:Math.max(3,Math.abs(a)))]}
 // ---- main step
 step(dt){this.t+=dt;const M=this.men,H=this.head,N=this.next,gw=this.gw;H.fill(-1);for(let i=0;i<M.length;i++){const s=M[i];if(!s.on)continue;const c=this.ci(s.x)+this.ci(s.z)*gw;N[i]=H[c];H[c]=i}
  for(const u of this.units)if(!u.gone)u.update(dt);
  for(let i=0;i<M.length;i++)if(M[i].on)this.man(M[i],dt);else{const m=M[i];if(!m.alive&&m.dead<1){m.dead=Math.min(1,m.dead+dt*.68);if(m.dead<.45){m.x+=m.vx*dt;m.z+=m.vz*dt;m.vx*=.93;m.vz*=.93;this.keep(m)}}}
  this.shotsStep(dt);if(this.wall)this.wallStep(dt);
  this.mt=(this.mt||0)+dt;if(this.mt>.5){this.mt=0;for(const u of this.units)if(!u.gone)u.moraleTick();this.check()}
  for(let i=0;i<2;i++)if(this.sides[i].ai||this.started&&this.units.some(u=>u.side===i&&u.auto&&!u.gone&&!u.rout)){this.aiT[i]-=dt;if(this.aiT[i]<=0){this.aiT[i]=.9;AI.think(this,i,!this.sides[i].ai)}}}
 ci(v){return clamp((v+HALF+6)/this.cell|0,0,this.gw-1)}
 foe(s,r){const M=this.men,gw=this.gw,k=Math.ceil(r/this.cell),cx=this.ci(s.x),cz=this.ci(s.z),W=this.wall;let b=null,bd=r*r;for(let j=Math.max(0,cz-k);j<=Math.min(gw-1,cz+k);j++)for(let i=Math.max(0,cx-k);i<=Math.min(gw-1,cx+k);i++)for(let q=this.head[i+j*gw];q>=0;q=this.next[q]){const o=M[q];if(o.u.side===s.u.side||!o.alive)continue;const d=(o.x-s.x)**2+(o.z-s.z)**2;if(d<bd){if(W&&(s.z-W.z)*(o.z-W.z)<0&&!this.openAt(s.x,1-W.def)&&!this.openAt(o.x,1-W.def)&&!(this.wall.segs[11].open))continue;bd=d;b=o}}return b}
 man(s,dt){const u=s.u,T=u.T,cav=T.k==='cav';let tx,tz,spd,want=null;s.cd-=dt;s.scan-=dt;if(s.pf){s.pt-=dt;if(s.pt<=0){const f=s.pf;s.pf=null;if(f.alive&&f.on&&s.stun<=0&&Math.hypot(f.x-s.x,f.z-s.z)<(cav?3.6:3))this.land(s,f)}}if(s.stun>0){s.stun-=dt;s.vx*=.9;s.vz*=.9;s.x+=s.vx*dt;s.z+=s.vz*dt;s.mv*=.9;this.keep(s);return}
  const tired=1-.25*u.fat/100;
  if(u.rout){const d=u.side?-1:1;tx=s.x+(s.x*.15);tz=(HALF+12)*d;const st=this.steer(s.x,s.z,tx,tz,u.side);if(st){tx=st[0];tz=st[1]}spd=T.run*.92;if(Math.abs(s.z)>HALF+2){s.on=false;s.fled=true;u.fled++;u.alive--;return}s.foe=null}
  else{
   const leaving=u.order&&u.order.k==='move'&&!u.order.fight;
   if(s.scan<=0){s.scan=rnd(.18,.34);s.foe=leaving?null:this.foe(s,u.hold?(cav?3:2.3):u.eng>0?(cav?9:6.5):cav?4.2:3.2);if(leaving&&T.k!=='siege'){const f=this.foe(s,1.5);if(f&&Math.random()<.5)s.foe=f}}
   const f=s.foe;if(f&&(!f.alive||!f.on))s.foe=null;
   if(s.foe){const dx=f.x-s.x,dz=f.z-s.z,d=Math.hypot(dx,dz)||.01,reach=cav?2.6:(T.vsCav&&!cav?2.35:1.85);want=Math.atan2(dx,dz);u.engN++;
    if(d<reach){if(s.cd<=0)this.strike(s,f,d);if(cav&&s.sp>4){tx=s.x+Math.sin(s.r)*6;tz=s.z+Math.cos(s.r)*6;spd=s.sp*(1-dt*2.2)}else{tx=s.x;tz=s.z;spd=0}}
    else{tx=f.x;tz=f.z;spd=cav&&u.charge?T.run:Math.max(T.walk*1.25,Math.min(s.sp+dt*4,T.run*.75));if(s.blk>this.t&&!cav)spd=0;const st=this.steer(s.x,s.z,tx,tz,u.side);if(st){tx=st[0];tz=st[1]}}}
   else{const p=u.slot(s.i);tx=p[0];tz=p[1];const st=this.steer(s.x,s.z,tx,tz,u.side);if(st){tx=st[0];tz=st[1]}const d=Math.hypot(tx-s.x,tz-s.z);const base=u.running?T.run:T.walk;spd=d<.12?0:Math.min(u.moving?base*(d>2.5?1.28:.86+d*.12):Math.min(u.form==='circle'?T.run*.8:T.walk*1.35,d*2.2+.25),d/dt);if(d<.5&&!u.moving&&u.form!=='circle')want=u.form==='ring'?Math.atan2(s.x-u.x,s.z-u.z):u.face}}
  spd*=tired;if(!u.rout)spd*=SLOW[u.form]||1;if(cav&&spd>4&&this.woods.length&&this.inWood(s.x,s.z))spd*=.55;
  const dx=tx-s.x,dz=tz-s.z,d=Math.hypot(dx,dz)||1;const h0=this.height(s.x,s.z);if(spd>1&&this.amp>4&&!(s.hc-->0)){s.hc=12;const h1=this.height(s.x+dx/d*3,s.z+dz/d*3);s.sl=clamp(1-(h1-h0)*.22,.62,1.15)}spd*=spd>1?s.sl:1;
  const acc=cav?5.5:9,wx=dx/d*spd,wz=dz/d*spd;const k=Math.min(1,dt*(cav?2.6:6));s.vx+=(wx-s.vx)*k;s.vz+=(wz-s.vz)*k;
  // keep men from standing inside each other
  const M=this.men,rad=cav?1.36:.82,gw=this.gw,ci=this.ci(s.x),cj=this.ci(s.z);let ox=0,oz=0;
  for(let j=Math.max(0,cj-1);j<=Math.min(gw-1,cj+1);j++)for(let i=Math.max(0,ci-1);i<=Math.min(gw-1,ci+1);i++)for(let q=this.head[i+j*gw];q>=0;q=this.next[q]){const o=M[q];if(o===s)continue;const ax=s.x-o.x,az=s.z-o.z,r=(rad+(o.cav?1.36:.82))*.5*(o.u.side!==u.side?(cav||o.cav?1.15:1.55):u.eng>2&&!cav?1.14:1),e=ax*ax+az*az;if(!cav&&e<1.3&&o.u.side===u.side&&s.foe&&-(ax*dx+az*dz)>.72*d*Math.sqrt(e))s.blk=this.t+.16;if(e<r*r&&e>1e-5){const l=Math.sqrt(e),f=(r-l)/l;ox+=ax*f;oz+=az*f;if(cav&&!o.cav&&o.u.side!==u.side&&s.sp>5&&o.stun<=0&&Math.random()<.25){if(Math.random()<.16)this.floor(o);else o.stun=.8;o.vx=s.vx*.6;o.vz=s.vz*.6}}}
  const pk=Math.min(1,dt*7);const X=s.x,Z=s.z;s.x+=s.vx*dt+clamp(ox*pk,-.3,.3);s.z+=s.vz*dt+clamp(oz*pk,-.3,.3);this.keep(s,Z);
  s.sp=Math.hypot(s.vx,s.vz);const real=Math.hypot(s.x-X,s.z-Z)/dt;s.mv+=((real>.35?Math.min(1,.45+real/(cav?9:5)*.6):0)-s.mv)*Math.min(1,dt*8);s.ph+=dt*(cav?3.4+real*.95:2.2+real*2.1);
  if(want===null)want=s.sp>.5?Math.atan2(s.vx,s.vz):s.r;let a=want-s.r;a=Math.atan2(Math.sin(a),Math.cos(a));s.r+=a*Math.min(1,dt*(cav?3.4:8));if(s.str>0)s.str=Math.max(0,s.str-dt*2.1)}
 keep(s,Z){if(!s.u.rout){s.z=clamp(s.z,-HALF,HALF)}s.x=clamp(s.x,-HALF,HALF);const W=this.wall;if(W){const z0=Z===undefined?s.z:Z,sd=Math.sign(z0-W.z)||1;if((s.z-W.z)*sd<1.5&&!this.openAt(s.x,s.u.side)){s.z=W.z+sd*1.5}}}
 strike(s,f,d){const u=s.u,T=u.T,V=f.u,E=V.T;if(!(u.hzT>this.t)){u.hzT=this.t+1;u.fz=this.height(f.x,f.z)}s.cd=rnd(1.05,1.7);u.fought=V.fought=this.t;if(s.sp>T.run*.5&&this.t>s.chT){s.nA=(s.nA|0)+1;return this.land(s,f)}s.nA=(s.nA|0)+1;s.pf=f;s.pt=.42}
 // the blow arrives when the swing does
 land(s,f){const u=s.u,T=u.T,V=f.u,E=V.T;
  const back=Math.cos(s.r-f.r),pos=f.kd>this.t?1:V.form==='ring'?0:back>.45?2:back>-.35?1:0; // 2 rear, 1 flank, 0 front
  let atk=T.atk+u.xp*1.6+(u.t==='gen'?2:0),pb=.068;if(f.cav)atk+=T.vsCav||T.hc||0;
  if(this.height(s.x,s.z)>this.height(f.x,f.z)+.35)atk+=2;
  let ch=0;if(s.sp>T.run*.5&&this.t>s.chT){ch=T.chg*(u.form==='wedge'?1.25:1)*clamp(s.sp/T.run,.5,1);s.chT=this.t+(T.k==='cav'?.5:6);
   if(T.k==='cav'&&E.vsCav&&pos===0&&V.sp<1.6){ch*=.2;if(Math.random()<.34+(V.form==='wall'?.14:V.form==='ring'?.2:0))this.hurt(s,f,2)}
   if(T.k==='cav')s.cd=.4;if(ch>8){pb=.24;f.stun=.7;f.vx=s.vx*.45;f.vz=s.vz*.45;if(T.k==='cav'&&!f.cav&&Math.random()<.26)this.floor(f);Snd.thump()}}
  atk=(atk+ch)*(1-.32*u.fat/100);let def=E.arm+(pos===0?E.sh+E.def+(V.form==='wall'?5:V.form==='ring'?2:0):pos===1?E.def*.6:E.def*.2);
  if(u.k==='arch'&&0)atk-=2;if(pos)V.flank=Math.max(V.flank,pos);const p=clamp(pb*Math.exp((atk-def)/11),.012,.85);Snd.clash(this.near?this.near(s.x,s.z):.5);if(Math.random()<p)this.hurt(f,s,1);else if(pos===0&&Math.random()<.6)f.nB=(f.nB|0)+1}
 floor(f){if(f.kd>this.t)return;f.kd=this.t+2.3;f.stun=2.3;f.nK=(f.nK|0)+1;f.pf=null}
 hurt(f,by,n){f.hp-=n;if(f.hp>0){f.stun=.25;f.nH=(f.nH|0)+1;return}this.kill(f,by);if(by&&by.u){by.u.kills++}}
 kill(f,by){if(!f.alive)return;const c=by&&by.r!=null?Math.cos(by.r-f.r):rnd(-1,1);f.dk=c<-.3?(Math.random()<.6?0:3):c>.4?1:2;f.pf=null;if(f.cav)f.loose=Math.random()<.4;const u=f.u;f.alive=f.on=false;f.dead=.01;u.alive--;u.recent++;u.lost(f);if(u.alive<=0){u.gone=true;if(u.t==='gen')this.genDead(u)}}
 genDead(u){if(u.genDown)return;u.genDown=true;for(const v of this.units)if(v.side===u.side&&!v.gone)v.morale-=16;this.say(u.side?'The enemy general is slain!':'Our general has fallen!',!u.side,u);Snd.horn(u.side?1.2:.8)}
 // ---- missiles
 shoot(u,tg){const T=u.T;u.ammo--;u.cd=T.rel*rnd(.92,1.1)*(u.flame?1.35:1);const live=tg.men.filter(m=>m.on);if(!live.length)return;const v=tg.vel();for(const s of u.men){if(!s.on||s.foe)continue;const m=pick(live),d=Math.hypot(m.x-s.x,m.z-s.z),fl=d/42+.25,sc=(.7+d*.031)*(u.flame?1.25:1);s.nS=(s.nS|0)+1;s.sdl=rnd(.5);const n=()=>(Math.random()+Math.random()+Math.random()-1.5)*1.3;
   this.shots.push({k:0,x0:s.x,z0:s.z,y0:this.height(s.x,s.z)+1.5+(s.cav?.7:0),x1:m.x+v[0]*fl+n()*sc,z1:m.z+v[1]*fl+n()*sc,t:-s.sdl-(T.wind||1),m:s,T:fl,h:d*(T.t==='xbow'?.07:.2)+.5,pow:T.pow,side:u.side,u,f:u.flame,mix:tg.eng>4})}}
 hurl(u,x,z,seg){const T=u.T;u.ammo--;u.cd=T.rel*rnd(.9,1.15);const E=u.engines();for(let i=0;i<E.length;i++){const e=E[i],d=Math.hypot(x-e[0],z-e[1]),fl=d/36+.8,sc=seg?.018:.03;this.shots.push({k:1,x0:e[0],z0:e[1],y0:4,x1:x+rnd(-1,1)*d*sc*1.6,z1:z+rnd(-1,1)*d*sc,t:-i*.35-.2,T:fl,h:d*.24,pow:20,side:u.side,u,seg,f:u.flame})}u.fire=1;for(const s of u.men)if(s.on&&Math.random()<.5){s.nS=(s.nS|0)+1;s.sdl=rnd(.3)}}
 shotsStep(dt){const S=this.shots;for(let i=S.length-1;i>=0;i--){const q=S[i];const t0=q.t;q.t+=dt;if(t0<0&&q.t>=0&&q.m){const m=q.m;if(!m.on||m.foe||m.stun>0||m.sp>2.4&&!m.cav){S[i]=S[S.length-1];S.pop();continue}Snd.volley();q.x0=m.x;q.z0=m.z}if(q.t<q.T)continue;S[i]=S[S.length-1];S.pop();if(q.k){this.fx.push({k:'dust',x:q.x1,z:q.z1,n:14,y:q.seg?3:0});Snd.boom();if(q.seg&&!q.seg.open){if(Math.abs(q.x1-q.seg.x)<9)this.hitSeg(q.seg,24)}else this.splash(q)}else{const m=this.at(q.x1,q.z1,1-q.side,.85);if(q.f){const n=m||this.at(q.x1,q.z1,1-q.side,2.6);if(n)n.u.morale-=.13}if(!m&&q.mix){const w=this.at(q.x1,q.z1,q.side,.7);if(w&&Math.random()<.3*Math.exp(-w.u.T.arm/q.pow))this.hurt(w,null,1)}if(m){m.u.shot=this.t;const E=m.u.T,fr=Math.cos(Math.atan2(q.x1-q.x0,q.z1-q.z0)-m.r)<-.2;let df=E.arm+(fr?E.sh*(m.u.form==='wall'?1.7:1):0);let p=.37*Math.exp(-df/q.pow);if(this.woods.length&&this.inWood(m.x,m.z))p*=.5;if(m.u.form==='circle')p*=.5;else if(m.u.form==='loose')p*=.8;if(Math.random()<p){this.hurt(m,q.u&&{u:q.u},1)}else if(fr&&E.sh)m.nB=(m.nB|0)+1}}}}
 at(x,z,side,r){const s={x,z,u:{side:1-side}};const W=this.wall;this.wall=null;const f=this.foe(s,r);this.wall=W;return f}
 splash(q){let k=0;for(const m of this.men){if(!m.on||m.u.side===q.side)continue;const d=Math.hypot(m.x-q.x1,m.z-q.z1);if(d<3.4&&k<7&&Math.random()<.62-d*.12){k++;this.hurt(m,{u:q.u},2);m.u.morale-=q.f?2.2:1.2;m.u.shot=this.t}}}
 hitSeg(g,n){if(g.open)return;g.hp-=n;if(g.hp<=0){g.open=true;g.fell=true;Snd.boom();this.fx.push({k:'dust',x:g.x,z:this.wall.z,n:40,y:2});const mine=this.wall.def===0;this.say(g.gate?(mine?'The gate is broken!':'The gate is down! Storm the city!'):(mine?'The wall is breached!':'A breach! The wall has fallen!'),mine)}}
 wallStep(dt){this.plazaStep(dt);const W=this.wall,g=W.segs[11];if(!g.open){let n=0;for(const s of this.men)if(s.on&&s.u.side!==W.def&&s.u.T.k==='inf'&&Math.abs(s.z-W.z)<8&&Math.abs(s.x)<9&&s.u.order&&!s.u.rout&&!s.foe){n++;if(s.cd<=0){s.cd=1.4;s.str=1;Snd.thump()}}if(n>3){g.ram=1;this.hitSeg(g,Math.min(n,18)*.52*dt)}else g.ram=0}
  const s=W.def?1:-1;for(const t of W.towers){t.cd-=dt;if(t.cd>0)continue;t.cd=rnd(1.2,2.4)/W.lv;const m=this.at(t.x+rnd(-30,30),W.z+s*rnd(8,70),1-W.def,22);if(m&&m.on){const d=Math.hypot(m.x-t.x,m.z-W.z);this.shots.push({k:0,x0:t.x,z0:W.z,y0:11,x1:m.x+rnd(-1.4,1.4),z1:m.z+rnd(-1.4,1.4),t:0,T:d/42+.2,h:1.5,pow:10,side:W.def,u:null})}}}
 plazaStep(dt){const P=this.wall.plaza,D=this.wall.def;let a=0,b=0;for(const s of this.men)if(s.on&&!s.u.rout&&(s.x-P.x)**2+(s.z-P.z)**2<196)s.u.side===D?b++:a++;P.a=a;P.b=b;if(a>=12&&!b){if(!P.t&&!(P.sd>this.t))P.sd=this.t+25,this.say(D?'Our men are taking the city square!':'The enemy is in the city square!',!D,{cx:P.x,cz:P.z});P.t+=dt}else P.t=Math.max(0,P.t-dt*(b?2:.5));if(P.t>=P.need&&!this.over)this.over={win:D===1,plaza:true,t:this.t}}
 check(){if(this.over)return;const a=this.str(0),b=this.str(1);if(!a||!b){this.over={win:!b&&a>0,t:this.t};this.endT=0}else if(this.t>this.limit||this.wall&&!this.openings(1-this.wall.def).length&&!this.units.some(u=>u.side!==this.wall.def&&!u.gone&&!u.rout&&(u.k==='inf'||u.k==='siege'&&u.ammo>0))){this.over={win:this.attacker!==0,time:true};}
 }
 result(side){return this.units.filter(u=>u.side===side).map(u=>({ref:u.ref,left:clamp(((u.wd?0:u.alive)+(u.wd?u.fled+u.alive:u.fled)*(u.wd?.98:this.over&&(this.over.win===(side===0))?.95:.6))/u.max,0,1),kills:u.kills,lost:u.n0-u.alive-u.fled,n0:u.n0,t:u.t,n:u.T.n}))}
}
function mul(a){a=a*7919|0;return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
class Regiment{
 constructor(sim,ref,T,side,f,i,n,max){Object.assign(this,{sim,ref,T,t:ref.t,k:T.k,side,f,idx:i,n0:n,max,alive:n,xp:ref.xp||0,kills:0,fled:0,recent:0,flank:0,fat:0,ammo:T.ammo||0,cd:rnd(1,3),eng:0,engN:0,order:null,form:'line',run:false,rout:false,gone:false,fire:0,fought:-99,far:true,skirm:false,hold:false,faw:true,flame:false,mel:false,auto:false,q:[],ab:0,fxs:[],shot:-99,gs:0,wd:false,rallies:0,sp:0,x:0,z:0,face:0,dface:0,files:0});
  this.val=(T.atk+T.def+T.arm+T.sh*.6+(T.range?7:0)+T.chg*.25)*(T.hp||1)**.7+T.mor*.12;this.mor=this.morale=T.mor+this.xp*5+(sim.sides[side].bonus||0);const cav=T.k==='cav';
  this.men=[];for(let k=0;k<n;k++){const s={u:this,i:k,x:0,z:0,vx:0,vz:0,r:0,ph:rnd(6.28),mv:0,str:0,dead:0,alive:true,on:true,hp:T.hp||1,cd:rnd(.8),scan:rnd(.3),foe:null,stun:0,sp:0,sl:1,hc:0,chT:0,cav,sz:rnd(.95,1.06),jx:rnd(-.13,.13),jz:rnd(-.13,.13),sd:.5,ox:.1,oz:.1,or:.1,sl0:0,sl1:0,an:null,ah:null,acc:.1,lx:undefined,ly:undefined,lz:undefined,rs:.1,lv:3,wasSeen:true,posed:0,frozen:false,fy:.1,nA:0,nS:0,nH:0,nB:0,nK:0,sdl:.1,pf:null,pt:.1,kd:-1.1,dk:0,loose:false,gone:false,bx:null,bz:null,br:.1,bt:.1,blk:-1.1,_f:.1,_l:.1,fled:false,px:0};this.men.push(s);sim.men.push(s)}this.slots=this.men.slice()}
 gap(){const c=this.T.k==='cav',f=this.form==='loose'?1.8:this.form==='wall'?.82:1;return this.T.k==='siege'?[3.4,3]:c?[1.8*f,3.35*f]:[1.18*f,1.45*f]}
 cols(){const n=Math.max(1,this.alive);if(this.form==='ring')return Math.ceil(n*.2)+3;if(this.form==='circle')return Math.ceil(n*.4)+2;if(this.form==='wedge')return Math.ceil(Math.sqrt(n));let c=this.files||(this.T.k==='cav'?Math.ceil(n/(n>30?3:2.4)):this.T.k==='siege'?4:Math.ceil(n/(this.T.k==='arch'?(n>70?4:3):n>95?6:n>58?5:4)));if(this.form==='wall')c=Math.ceil(c*1.15);return clamp(c,2,n)}
 w(){return this.cols()*this.gap()[0]}
 setWidth(w){this.files=clamp(Math.round(w/this.gap()[0]),4,Math.ceil(this.alive/1.6));this.reslot()}
 slot(i){const[gx,gz]=this.gap(),n=this.alive;if(this.form==='ring'){const o=Math.ceil(n*.6),out=i<o,c=out?o:n-o,r=Math.max(1.4,o*1.02/6.283)-(out?0:1.5),a=(out?i:i-o)/c*6.283;return[this.x+Math.sin(a)*r,this.z+Math.cos(a)*r]}if(this.form==='circle'){const r=Math.max(7,n*2.7/6.283),a=i/n*6.283+(this.sim.t*this.T.run*.62/r);return[this.x+Math.sin(a)*r,this.z+Math.cos(a)*r]}let lx,lz;if(this.form==='wedge'){let r=0,k=i;while(k>r){k-=r+1;r++}lx=(k-r/2)*gx*1.3;lz=(3-r)*gz*.72}else{const c=this.cols(),r=i/c|0,q=i%c,rows=Math.ceil(n/c),inrow=r===rows-1?n-r*c:c;lx=(q-(inrow-1)/2)*gx;lz=((rows-1)/2-r)*gz}
  const s=this.slots[i];if(s){lx+=s.jx;lz+=s.jz}const S=Math.sin(this.face),C=Math.cos(this.face);return[this.x+C*lx+S*lz,this.z-S*lx+C*lz]}
 reslot(){const L=this.slots.filter(s=>s.on),S=Math.sin(this.face),C=Math.cos(this.face),c=this.cols();for(const s of L){s._f=(s.x*S+s.z*C);s._l=(s.x*C-s.z*S)}if(this.form==='ring'||this.form==='circle'){L.sort((a,b)=>Math.atan2(a.x-this.x,a.z-this.z)-Math.atan2(b.x-this.x,b.z-this.z))}else if(this.form!=='wedge'){L.sort((a,b)=>b._f-a._f);for(let r=0;r*c<L.length;r++){const p=L.slice(r*c,r*c+c).sort((a,b)=>a._l-b._l);for(let k=0;k<p.length;k++)L[r*c+k]=p[k]}}this.slots=L;L.forEach((s,i)=>s.i=i)}
 lost(s){const L=this.slots,i=s.i;if(L[i]!==s)return;const l=L.pop();if(l!==s){L[i]=l;l.i=i}}
 centroid(){let x=0,z=0,n=0;for(const s of this.men)if(s.on){x+=s.x;z+=s.z;n++}if(n){this.cx=x/n;this.cz=z/n}else{this.cx??=this.x;this.cz??=this.z}}
 vel(){const o=this.order;return this.moving?[Math.sin(this.face)*this.sp,Math.cos(this.face)*this.sp]:[0,0]}
 engines(){const o=[],n=Math.max(1,Math.ceil(this.alive/this.n0*3)),S=Math.sin(this.face),C=Math.cos(this.face);for(let i=0;i<n;i++){const l=(i-(n-1)/2)*7.5;o.push([this.x+C*l+S*2.2,this.z-S*l+C*2.2])}return o}
 // ---- orders
 go(x,z,face,run,fight){if(this.rout||this.gone)return;this.q=[];this.gs=0;this.run=!!run;if(face==null)face=Math.hypot(x-this.x,z-this.z)>6?Math.atan2(x-this.x,z-this.z):this.face;x=clamp(x,-HALF+4,HALF-4);z=clamp(z,-HALF+4,HALF-4);if(this.eng<3){this.x=this.cx;this.z=this.cz}else{this.x=this.cx;this.z=this.cz}this.order={k:'move',x,z,face,fight};this.face0()}
 face0(){const o=this.order;if(!o)return;const d=Math.hypot(o.x-this.x,o.z-this.z);if(d>5){const a=Math.atan2(o.x-this.x,o.z-this.z);if(Math.abs(Math.atan2(Math.sin(a-this.face),Math.cos(a-this.face)))>1.2){this.face=a;this.reslot()}}}
 attack(t,run,melee){if(this.rout||this.gone||!t||t.gone)return;this.q=[];this.gs=0;if(this.order&&this.order.k==='att'&&this.order.t===t&&this.order.melee===melee){this.run=this.run||run;return}this.x=this.cx;this.z=this.cz;this.run=!!run;this.order={k:'att',t,melee,chase:t.rout};}
 siegeAt(g){this.order={k:'seg',g}}
 next(){const n=this.q.shift();if(!n)return;const q=this.q;if(n.t){if(n.t.gone)return this.next();this.attack(n.t,n.run,n.m)}else this.go(n.x,n.z,n.f,n.run);this.q=q}
 ability(){return this.t==='gen'?'rally':this.t==='heavy'?'cry':null}
 useAbility(){const S=this.sim,k=this.ability();if(!k||S.t<this.ab||this.rout||this.gone)return false;const near=(u,r)=>!u.gone&&Math.hypot(u.cx-this.cx,u.cz-this.cz)<r;if(k==='rally'){this.ab=S.t+75;for(const u of S.units)if(u.side===this.side&&near(u,55)&&!u.wd){if(u.rout){if(u.alive>u.n0*.2){u.rout=false;u.morale=Math.max(u.morale,u.mor*.45);u.x=u.cx;u.z=u.cz;u.order=null;u.reslot()}}else u.morale=Math.min(u.mor,u.morale+u.mor*.3)}Snd.horn(this.side?.95:1.25)}else{this.ab=S.t+90;for(const u of S.units)if(near(u,34)){if(u.side===this.side)u.morale=Math.min(u.mor,u.morale+6);else if(!u.rout)u.morale-=9}Snd.cry()}S.fx.push({k:'wave',x:this.cx,z:this.cz,r:k==='rally'?55:34,c:k==='rally'?0:1,n:0});return true}
 withdraw(){if(this.rout||this.gone)return;this.wd=this.rout=true;this.order=null;this.q=[];this.rt=this.sim.t}
 halt(){this.order=null;this.run=false;this.x=this.cx;this.z=this.cz}
 setForm(f){this.form=f;this.reslot()}
 // ---- per tick
 update(dt){const T=this.T,sim=this.sim;this.centroid();this.eng=this.engN;this.engN=0;this.cd-=dt;this.fire=Math.max(0,this.fire-dt*.9);const o=this.order;let tx,tz,face=null,stop=0;this.moving=false;this.charge=false;this.running=false;
  if(this.rout){this.sp=T.run;return}
  if(o){if(o.k==='move'){tx=o.x;tz=o.z;face=o.face}else if(o.k==='seg'){tx=o.g.x;tz=sim.wall.z;if(o.g.open)this.order=null;const d=Math.hypot(tx-this.x,tz-this.z);if(d<T.range){tx=null;this.turn(Math.atan2(o.g.x-this.x,sim.wall.z-this.z),dt);if(this.cd<=0&&this.ammo>0)sim.hurl(this,o.g.x,sim.wall.z,o.g)}}
   else{const t=o.t;if(t.gone||(t.rout&&this.eng<2&&Math.hypot(t.cx-this.cx,t.cz-this.cz)>(o.chase?120:45))){this.halt();if(this.q.length)this.next()}else{const d=Math.hypot(t.cx-this.cx,t.cz-this.cz);tx=t.cx;tz=t.cz;
     if(T.range&&this.ammo>0&&!o.melee&&T.k!=='siege'){const los=d<T.range*.94;if(los){tx=null;this.turn(Math.atan2(t.cx-this.x,t.cz-this.z),dt);if(this.cd<=0&&this.eng<this.alive*.3)sim.shoot(this,t)}}
     else if(T.k==='siege'){if(d<T.range&&d>T.minr){tx=null;this.turn(Math.atan2(t.cx-this.x,t.cz-this.z),dt);if(this.cd<=0&&this.ammo>0)sim.hurl(this,t.cx,t.cz)}else if(d<=T.minr)tx=null}
     else{if(d<48&&(this.run||T.k==='cav')&&!sim.steer(this.x,this.z,tx,tz,this.side)){this.running=this.charge=true;if(!this.hrn&&d<42){this.hrn=1;if(T.k==='cav')Snd.horn(1.1)}}stop=0}}}}
  else{ // idle: archers fire at will
   if(T.range&&this.faw&&!this.mel&&this.ammo>0&&this.cd<=0&&this.eng<3){if(T.k==='siege'&&sim.wall&&this.side!==sim.wall.def&&!sim.wall.segs.some(g=>g.open)){const g=sim.wall.segs.filter(g=>!g.gate&&Math.abs(g.x-this.x)<60).sort((a,b)=>a.hp-b.hp||Math.abs(a.x-this.x)-Math.abs(b.x-this.x))[0];if(g&&Math.hypot(g.x-this.x,sim.wall.z-this.z)<T.range){sim.hurl(this,g.x,sim.wall.z,g);this.turn(Math.atan2(g.x-this.x,sim.wall.z-this.z),1)}}
    else{let b=null,bd=T.range*.96;for(const e of sim.units)if(e.side!==this.side&&!e.gone&&!e.rout){const d=Math.hypot(e.cx-this.cx,e.cz-this.cz);if(d<bd&&!(T.minr&&d<T.minr)&&!(e.eng>6&&d<60&&T.k!=='siege')){bd=d;b=e}}if(b){if(Math.abs(angd(Math.atan2(b.cx-this.x,b.cz-this.z),this.face))>.5)this.turn(Math.atan2(b.cx-this.x,b.cz-this.z),.4);T.k==='siege'?sim.hurl(this,b.cx,b.cz):sim.shoot(this,b)}else this.cd=.6}}
   if(this.skirm&&T.range&&T.k!=='siege'){for(const e of sim.units)if(e.side!==this.side&&!e.gone&&!e.rout&&!e.T.range&&Math.hypot(e.cx-this.cx,e.cz-this.cz)<(T.k==='cav'?36:24)){const a=Math.atan2(this.cx-e.cx,this.cz-e.cz);this.go(this.cx+Math.sin(a)*34,this.cz+Math.cos(a)*34,a+Math.PI,true);break}}}
  if(this.eng>2&&!(o&&o.k==='move')){this.fat=Math.min(100,this.fat+dt*.75);if(tx!=null&&o){const d=Math.hypot(tx-this.x,tz-this.z);if(d>2){this.x+=(tx-this.x)/d*dt*.9;this.z+=(tz-this.z)/d*dt*.9}}else{this.x+=(this.cx-this.x)*dt*.5;this.z+=(this.cz-this.z)*dt*.5}this.sp=.5;return}
  if(tx!=null){const st=sim.steer(this.x,this.z,tx,tz,this.side);let gx=tx,gz=tz;if(st){gx=st[0];gz=st[1]}const dx=gx-this.x,dz=gz-this.z,d=Math.hypot(dx,dz),lead=Math.hypot(this.x-this.cx,this.z-this.cz);
   if(d<.4&&!st){if(o&&o.k==='move'){this.face=face;this.order=null;this.gs=0;if(this.files||1)this.reslot();if(this.q.length)this.next();else this.run=false}this.sp=0}
   else if(d>.05){const run=this.run&&!(T.k==='siege');this.running=this.running||run;let v=(this.running?T.run:T.walk)*(1-.25*this.fat/100)*(SLOW[this.form]||1)*(this.gs&&!this.running?this.gs:1);if(lead>(sim.wall?15:this.charge?14:6))v*=.12;v=Math.min(v,d/dt);this.x+=dx/d*v*dt;this.z+=dz/d*v*dt;this.moving=true;this.sp=v;if(d>2.5||o.k!=='move')this.turn(Math.atan2(dx,dz),dt);
    this.fat=clamp(this.fat+dt*(this.running?(T.k==='cav'?.95:1.35):.08),0,100)}}
  else{this.sp=0}
  if(!this.running&&this.eng<2)this.fat=Math.max(0,this.fat-dt*(this.moving?.2:1.1))}
 turn(a,dt){const d=angd(a,this.face);this.face+=clamp(d,-dt*1.5,dt*1.5)}
 moraleTick(){const sim=this.sim;if(!this.rout){const F=this.fxs=[];if(this.flank)F.push(this.flank===2?'Attacked from the rear':'Flanked');if(this.recent/this.n0>.03)F.push('Heavy losses');if(sim.t-this.shot<3)F.push('Under missile fire');if(this.fat>75)F.push('Exhausted');let d=-this.recent/this.n0*78;if(this.flank)d-=this.flank===2?1.7:.8;const loss=1-this.alive/this.n0;let fr=0,en=0,ro=0;for(const u of sim.units){if(u===this||u.gone)continue;const q=Math.hypot(u.cx-this.cx,u.cz-this.cz);if(q>42)continue;if(u.side===this.side){if(u.rout)ro++;else{fr+=u.alive;if(u.t==='gen'){d+=.45;if(!F.includes('General nearby'))F.push('General nearby')}}}else if(!u.rout)en+=u.alive}
   d-=Math.min(2,ro)*.45;if(ro)F.push('Friends are fleeing');if(this.eng>2&&this.fz!=null&&sim.height(this.cx,this.cz)>this.fz+.5)F.push('High ground');if(this.eng>2){if(en>(fr+this.alive)*1.7){d-=.6;F.push('Outnumbered')}}else d+=.8;if(this.fat>75)d-=.3;const me=sim.str(this.side)/sim.start0[this.side],op=sim.str(1-this.side);if(me<.22&&op>sim.str(this.side)*2)d-=2.2;
   this.morale=Math.min(this.morale+d,this.mor-loss**1.35*this.mor*.62);if(this.morale<=0){this.rout=true;this.order=null;this.rt=sim.t;for(const u of sim.units)if(u.side===this.side&&u!==this&&!u.gone&&Math.hypot(u.cx-this.cx,u.cz-this.cz)<50)u.morale-=4;sim.say((this.side?'Enemy ':'Our ')+this.T.n+(this.side?' are fleeing!':' are routing!'),!this.side,this)}else{const k=this.morale/this.mor;if(!this.side&&k<.25&&!this.wv){this.wv=1;sim.say('Our '+this.T.n+' are wavering!',true,this)}else if(k>.5)this.wv=0}}
  else if(this.wd){if(this.alive<=0)this.gone=true}
  else{let near=false;for(const u of sim.units)if(u.side!==this.side&&!u.gone&&!u.rout&&Math.hypot(u.cx-this.cx,u.cz-this.cz)<38){near=true;break}this.morale+=near?-.2:1.2;if(!near&&sim.t-this.rt>9&&this.morale>10&&this.rallies<1&&this.alive>this.n0*.3&&Math.abs(this.cz)<HALF-14&&sim.str(this.side)>sim.start0[this.side]*.25){this.rout=false;this.rallies++;this.morale=22;this.x=this.cx;this.z=this.cz;this.reslot();if(!this.side)sim.say('Our '+this.T.n+' have rallied',false,this)}if(this.alive<=0){this.gone=true}}
  this.recent=0;this.flank=0;if(this.alive<=0)this.gone=true}
}
const angd=(a,b)=>Math.atan2(Math.sin(a-b),Math.cos(a-b));
// ---- battlefield AI
const AI={
 think(S,i,part){const me=S.units.filter(u=>u.side===i&&!u.gone&&!u.rout&&(!part||u.auto)),en=S.units.filter(u=>u.side!==i&&!u.gone&&!u.rout);if(!me.length||!en.length)return;const W=S.wall,D=(a,b)=>Math.hypot(a.cx-b.cx,a.cz-b.cz),near=(u,L)=>L.reduce((b,e)=>!b||D(u,e)<D(u,b)?e:b,null),d=i?1:-1;
  const attacker=S.attacker===i||(S.t>150&&!W),siegeDef=W&&W.def===i,siegeAtt=W&&W.def!==i;
  const inf=me.filter(u=>u.k==='inf'),arch=me.filter(u=>u.k==='arch'||u.t==='harch'),cav=me.filter(u=>u.k==='cav'&&u.t!=='gen'&&u.t!=='harch'),gen=me.find(u=>u.t==='gen');
  // leaders steady the line, axemen shout, spears brace, archers burn what they cannot break
  if(!part||S.t%3<1){if(gen&&S.t>gen.ab&&S.units.filter(u=>u.side===i&&!u.gone&&!u.wd&&D(u,gen)<50&&(u.rout||u.morale<u.mor*.35)).length>1)gen.useAbility();
   for(const u of me){if(u.t==='heavy'&&u.eng>5&&S.t>u.ab&&en.filter(e=>D(u,e)<32).length>1)u.useAbility();if(u.k==='arch'&&!part)u.flame=!!W&&u.ammo>4||en.some(e=>e.morale<e.mor*.45&&D(u,e)<u.T.range);
    if(u.T.vsCav&&!u.rout&&!part){const c=en.some(e=>e.k==='cav'&&D(u,e)<42&&e.sp>4);if(c&&u.form==='line'&&u.eng<3){u.setForm('wall');u.br=S.t}else if(u.form==='wall'&&S.t-(u.br||0)>9&&!c)u.setForm('line')}}}
  let gap=1e9;for(const u of me)for(const e of en)gap=Math.min(gap,D(u,e));
  const melee=(u,e)=>{const run=D(u,e)<(u.k==='cav'?70:34);u.attack(e,run,true)};
  const score=(u,e)=>{let s=-D(u,e)*.5;if(u.k==='cav'){if(e.T.vsCav)s-=e.eng>4?4:34;if(e.k==='arch')s+=30;if(e.k==='siege')s+=26;if(e.eng>4)s+=20}else{if(e.k==='cav'&&u.T.vsCav)s+=14;if(e.k==='cav'&&!u.T.vsCav)s-=8}s-=S.units.filter(v=>v.side===i&&v!==u&&v.order&&v.order.t===e).length*13;return s};
  const best=(u,L)=>L.reduce((b,e)=>!b||score(u,e)>score(u,b)?e:b,null);
  if(siegeDef){const inside=W.segs.some(g=>g.open)?en.filter(e=>(e.cz-W.z)*d<3):[],ops=W.segs.filter(g=>g.open);
   inf.forEach((u,k)=>{const L=inside.filter(e=>D(u,e)<60);if(L.length){if(u.eng<3)melee(u,best(u,L))}else if(!u.order){const g=ops.length?ops[k%ops.length]:W.segs[11];const x=g.x+((k%3)-1)*9,z=W.z-d*(12+(k/3|0)*9);if(Math.hypot(u.cx-x,u.cz-z)>5)u.go(x,z,d>0?0:Math.PI,ops.length)}});
   arch.forEach(u=>{const e=near(u,en);if(u.eng>3)return;if(u.ammo<=0&&inside.length)melee(u,best(u,inside));else if(!u.order&&Math.abs(u.cz-W.z)>24)u.go(u.cx,W.z-d*20,d>0?0:Math.PI)});
   for(const u of cav.concat(gen||[])){const L=inside.filter(e=>D(u,e)<70);if(L.length&&u.eng<3&&!(u.order&&u.order.k==='att'))melee(u,best(u,L))}return}
  if(siegeAtt){const open=W.segs.some(g=>g.open),cats=me.filter(u=>u.k==='siege'&&u.ammo>0);const wait=!open&&cats.length&&S.t<200;
   arch.forEach(u=>{if(u.eng>3)return;if(u.ammo<=0){if(open)melee(u,near(u,en));return}const e=near(u,en);if(!u.order&&D(u,e)>u.T.range*.9)u.attack(e,false)});
   if(!wait)inf.forEach((u,k)=>{if(u.eng>3)return;if(!open&&k>3){if(!u.order)u.go(((k%4)-1.5)*20,W.z-(-d)*-1*0-(d)*34,d>0?0:Math.PI);return}const e=near(u,en);if(!u.order||u.order.k!=='att')u.attack(e,open,true)});
   if(open)for(const u of cav.concat(S.t>240&&gen||[]))if(u.eng<3&&!(u.order&&u.order.k==='att'))melee(u,near(u,en));return}
  // open field
  const lineZ=inf.length?inf.reduce((a,u)=>a+u.cz,0)/inf.length:me[0].cz,lineX=inf.length?inf.reduce((a,u)=>a+u.cx,0)/inf.length:0,ex=en.reduce((a,u)=>a+u.cx,0)/en.length;const contact=inf.some(u=>u.eng>3)||gap<20;const shot=me.some(u=>u.alive<u.n0*.86&&u.eng<2);
  if(!S.go)S.go=[0,0];if(attacker||gap<58||shot&&!arch.some(a=>a.ammo>0))S.go[i]=1;
  if(S.go[i]&&!contact&&gap>46){const adv=8;inf.forEach(u=>{if(u.order&&u.order.k==='att')u.order=null;const lag=(u.cz-lineZ)*d;u.go(u.cx+clamp(ex-lineX,-3,3),u.cz+d*(adv-clamp(lag,-6,6)),i?0:Math.PI)})}
  else if(S.go[i])inf.forEach(u=>{if(u.eng>3)return;const e=best(u,en);if(e&&(D(u,e)<52||contact)){if(!(u.order&&u.order.k==='att'&&!u.order.t.gone&&!u.order.t.rout&&S.t%6>1))melee(u,e)}});
  else inf.forEach(u=>{const L=en.filter(e=>D(u,e)<34);if(L.length&&u.eng<3)melee(u,best(u,L))});
  arch.forEach(u=>{if(u.eng>4&&u.k==='arch')return;const e=near(u,en.filter(e=>!e.T.range||1)),dd=D(u,e);if(u.ammo<=0){if(S.go[i])melee(u,best(u,en));return}const thr=en.find(v=>!v.T.range&&D(u,v)<(u.k==='cav'?32:20)&&(v.order||1)&&v.eng<3);if(thr&&!(u.order&&u.order.k==='move')&&S.t-(u.fl||-99)>7){u.fl=S.t;const a=Math.atan2(u.cx-thr.cx,u.cz-thr.cz);u.go(u.cx+Math.sin(a)*(u.k==='cav'?48:26),u.cz+Math.cos(a)*(u.k==='cav'?48:26),a+Math.PI,true)}else if(!u.order&&dd>u.T.range*.92&&S.go[i])u.attack(e,false)});
  cav.forEach((u,k)=>{if(u.eng>3&&S.t-(u.cy||0)<9)return;const go=contact||gap<40||S.t>75&&attacker&&gap<90;if(go){if(u.eng>3&&u.T.chg>20&&S.t-(u.cy||0)>14){u.cy=S.t;const e=near(u,en),a=Math.atan2(u.cx-e.cx,u.cz-e.cz);u.go(u.cx+Math.sin(a)*38,u.cz+Math.cos(a)*38,a+Math.PI,true);return}if(u.order&&u.order.k==='move'&&u.order.x!==undefined&&S.t-(u.cy||-99)<6)return;const e=best(u,en);if(e&&!(u.order&&u.order.k==='att'&&!u.order.t.gone&&!u.order.t.rout)){u.cy=S.t;melee(u,e)}}else if(S.go[i]&&!u.order){u.go(clamp(u.cx,-130,130),lineZ+d*4,i?0:Math.PI)}});
  if(gen){const cr=S.str(i)<S.str(1-i)*.6||S.t>200;if(gen.eng>3)return;if(cr&&contact){if(!(gen.order&&gen.order.k==='att'))melee(gen,best(gen,en))}else if(Math.hypot(gen.cx-lineX,gen.cz-(lineZ-d*26))>14&&!gen.order)gen.go(lineX,lineZ-d*26,i?0:Math.PI)}
  me.filter(u=>u.k==='siege').forEach(u=>{if(!u.order&&u.ammo>0){const e=near(u,en);if(D(u,e)>u.T.range*.95&&S.go[i])u.attack(e)}})}
};
