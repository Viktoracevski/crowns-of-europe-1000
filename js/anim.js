// Skeletal animation for whole armies. The CPU blends each man's clips into bone matrices, stored in one texture that the vertex shader reads.
{
const T=THREE,raw=b64(ANIM.data),D=new Int16Array(raw.buffer),ST=79,W=1020,BN=20;
const Skel=(par,rest)=>({par,n:par.length,r:rest.flat()});
const SK={foot:Skel(ANIM.par,ANIM.rest),ride:Skel(ANIM.par,ANIM.rider),horse:Skel(ANIM.hpar,ANIM.hrest)};
// a bow is held in the left hand
const lefty=(par,rest)=>{par=par.slice();par[17]=10;rest=rest.map(v=>v.slice());rest[17]=rest[18].slice();return Skel(par,rest)};SK.footBow=lefty(ANIM.par,ANIM.rest);SK.rideBow=lefty(ANIM.par,ANIM.rider);
const C=Gfx.clips={};for(const c in ANIM.clips){C[c]={};for(const n in ANIM.clips[c]){const[a,len,dur,stride,hit]=ANIM.clips[c][n];C[c][n]={n,a,len,dur,stride,hit,loop:/idle|ready|walk|run|charge|flee|cheer|brace/.test(n)}}}
Gfx.animClass=l=>l.horse?(l.wpn==='lance'?'rlance':l.wpn==='bow'?'rbow':'rsword'):l.wpn==='axe'?(l.shield?'axe1':'axe2'):C[l.wpn]?l.wpn:'none';
const Q=new Float64Array(80),Q2=new Float64Array(80),P=new Float64Array(60),rt=new Float64Array(3),rt2=new Float64Array(3);
// sample one clip at phase p (0..1) into quaternions
function samp(c,p,n,q,r){let f=c.loop?(p-Math.floor(p))*c.len:Math.min(.9999,Math.max(0,p))*(c.len-1),i=f|0,w=f-i;const j=c.loop?(i+1)%c.len:Math.min(i+1,c.len-1),a=(c.a+i)*ST,b=(c.a+j)*ST,v=1-w;for(let k=0;k<3;k++)r[k]=(D[a+k]*v+D[b+k]*w)/8000;for(let k=0;k<n*4;k+=4){const A=a+3+k,B=b+3+k;let s=v,t=w;if(D[A]*D[B]+D[A+1]*D[B+1]+D[A+2]*D[B+2]+D[A+3]*D[B+3]<0)t=-w;q[k]=D[A]*s+D[B]*t;q[k+1]=D[A+1]*s+D[B+1]*t;q[k+2]=D[A+2]*s+D[B+2]*t;q[k+3]=D[A+3]*s+D[B+3]*t}}
function mixQ(k,w){let t=w;const v=1-w;if(Q[k]*Q2[k]+Q[k+1]*Q2[k+1]+Q[k+2]*Q2[k+2]+Q[k+3]*Q2[k+3]<0)t=-w;Q[k]=Q[k]*v+Q2[k]*t;Q[k+1]=Q[k+1]*v+Q2[k+1]*t;Q[k+2]=Q[k+2]*v+Q2[k+2]*t;Q[k+3]=Q[k+3]*v+Q2[k+3]*t}
const LEG=[0,11,12,13,14,15,16];
Gfx.Poser=class{
 constructor(n){this.h=Math.ceil(n*BN*3/W)||1;this.a=new Float32Array(W*this.h*4);this.t=[0,1].map(()=>{const t=new T.DataTexture(this.a,W,this.h,T.RGBAFormat,T.FloatType);t.minFilter=t.magFilter=T.NearestFilter;t.needsUpdate=true;return t});this.u={uBn:{value:this.t[0]},uBp:{value:this.t[1]}}}
 flip(){this.t.reverse();this.t[0].needsUpdate=true;this.u.uBn.value=this.t[0];this.u.uBp.value=this.t[1]}
 dispose(){this.t.forEach(t=>t.dispose())}
 // a: animation state. main clip, clip being left, and legs that keep walking under a strike
 write(slot,sk,a){const n=sk.n;samp(a.c,a.p,n,Q,rt);
  if(a.legs){samp(a.legs,a.lp,n,Q2,rt2);const w=a.lw;for(const b of LEG)mixQ(b*4,w);mixQ(4,w*.5);for(let k=0;k<3;k++)rt[k]+=(rt2[k]-rt[k])*w}
  if(a.w>0){const e=a.w*a.w*(3-2*a.w);samp(a.o,a.op,n,Q2,rt2);for(let b=0;b<n;b++)mixQ(b*4,e);for(let k=0;k<3;k++)rt[k]+=(rt2[k]-rt[k])*e}
  const A=this.a,r=sk.r,par=sk.par;let o=slot*BN*12;for(let b=0;b<n;b++,o+=12){const k=b*4;let x=Q[k],y=Q[k+1],z=Q[k+2],w=Q[k+3];const l=2/(x*x+y*y+z*z+w*w),xx=x*x*l,yy=y*y*l,zz=z*z*l,xy=x*y*l,xz=x*z*l,yz=y*z*l,wx=w*x*l,wy=w*y*l,wz=w*z*l;
   const m0=1-yy-zz,m1=xy-wz,m2=xz+wy,m4=xy+wz,m5=1-xx-zz,m6=yz-wx,m8=xz-wy,m9=yz+wx,m10=1-xx-yy,q=b*3,p=par[b];let X,Y,Z;
   if(p<0){X=rt[0];Y=rt[1];Z=rt[2]}else{const g=p*3,j=slot*BN*12+p*12,dx=r[q]-r[g],dy=r[q+1]-r[g+1],dz=r[q+2]-r[g+2];X=P[g]+A[j]*dx+A[j+1]*dy+A[j+2]*dz;Y=P[g+1]+A[j+4]*dx+A[j+5]*dy+A[j+6]*dz;Z=P[g+2]+A[j+8]*dx+A[j+9]*dy+A[j+10]*dz}P[q]=X;P[q+1]=Y;P[q+2]=Z;
   const a0=r[q],b0=r[q+1],c0=r[q+2];A[o]=m0;A[o+1]=m1;A[o+2]=m2;A[o+3]=X-m0*a0-m1*b0-m2*c0;A[o+4]=m4;A[o+5]=m5;A[o+6]=m6;A[o+7]=Y-m4*a0-m5*b0-m6*c0;A[o+8]=m8;A[o+9]=m9;A[o+10]=m10;A[o+11]=Z-m8*a0-m9*b0-m10*c0}}
};
Gfx.SK=SK;
const play=(a,c,p,bl=.18)=>{if(a.c===c&&c.loop)return;a.o=a.c;a.op=a.p;a.w=a.c?1:0;a.bl=bl;a.c=c;a.p=p};
Gfx.newAnim=(k,sd)=>({k,c:C[k].idle,p:sd,o:null,op:0,w:0,bl:.2,ph:sd,legs:null,lp:0,lw:0,act:0,rate:1,nA:0,nS:0,nH:0,nB:0,nK:0,wait:0});
const WIND=Gfx.WIND=.42;
// choose and advance clips for one man. sp is his real speed over the ground
Gfx.animate=function(a,s,u,sim,dt,sp){const K=C[a.k],cav=s.cav,Z=Gfx.SIZE*s.sz;
 if(!s.alive){if(!a.dead){a.dead=1;a.legs=null;play(a,K['die'+(s.dk??0)],0,.12);a.act=0}a.p=Math.min(1,a.p+dt/a.c.dur)}
 else{const run=u.T.run,mv=sp>.35,fast=sp>(cav?4.4:3.05),loco=!mv?null:u.rout?(fast?K.flee:K.walk):fast?(u.charge||s.foe&&sp>run*.6?K.charge:K.run):K.walk;
  if(mv)a.ph+=dt*sp/(loco.stride*Z);
  if(a.nK!==(s.nK|0)){a.nK=s.nK|0;if(K.down){play(a,K.down,0,.1);a.act=2;a.rate=1/K.down.dur}}
  else if(a.act!==2){if(a.nA!==(s.nA|0)){a.nA=s.nA|0;const c=K['atk'+((s.sd*97+a.nA*7)%3|0)];play(a,c,0,.12);a.act=1;a.rate=c.hit/WIND;a.r2=1.05/c.dur}
   else if(a.nS!==(s.nS|0)){a.nS=s.nS|0;a.wait=s.sdl||0;a.sh=1}
   else if(a.nH!==(s.nH|0)){a.nH=s.nH|0;if(!(a.act===1&&a.p<a.c.hit)){play(a,K.hit,0,.07);a.act=1;a.rate=a.r2=1/K.hit.dur}}
   else if(a.nB!==(s.nB|0)){a.nB=s.nB|0;if(!a.act){play(a,K.block,0,.08);a.act=1;a.rate=a.r2=1/K.block.dur}}
   if(a.sh){a.wait-=dt;if(a.wait<=0){a.sh=0;const c=K.shoot;if(c&&!s.foe){play(a,c,0,.25);a.act=1;a.rate=c.hit/(u.T.wind||1);a.r2=1/c.dur}}}}
  if(a.act){a.p+=dt*(a.act===1&&a.p>=a.c.hit?a.r2:a.rate);if(a.p>=1||a.act===1&&a.c===K.shoot&&(fast&&!cav||s.foe)){a.act=0}}
  if(!a.act){const c=loco||(sim.over&&(sim.over.win===(u.side===0))&&s.sd<.8?K.cheer:u.T.vsCav&&(u.form==='wall'||u.form==='ring')&&K.brace?K.brace:u.eng>2||s.foe||sim.t-u.shot<4?K.ready:K.idle);if(a.c!==c)play(a,c,loco?a.ph:s.sd,loco&&a.c&&a.c.stride?.22:.26);if(loco)a.p=a.ph;else a.p+=dt/c.dur*(.85+s.sd*.3)}
  const want=a.act===1&&loco&&!cav?1:0;if(want||a.lw>0){if(loco)a.legs=loco;a.lp=a.ph;a.lw=Math.max(0,Math.min(1,a.lw+(want?dt*7:-dt*7)));if(a.lw<=0)a.legs=null}}
 if(a.w>0)a.w=Math.max(0,a.w-dt/a.bl)};
Gfx.animateHorse=function(a,s,u,dt,sp){const K=C.horse,Z=Gfx.SIZE*s.sz;if(!s.alive&&!s.loose){if(!a.dead){a.dead=1;play(a,K[s.sd<.5?'die0':'die1'],0,.12)}a.p=Math.min(1,a.p+dt/a.c.dur)}
 else{const mv=sp>.35,c0=!mv?null:sp>4.4?(u.charge?K.charge:K.run):K.walk;if(mv)a.ph+=dt*sp/(c0.stride*Z);if(a.nA!==(s.nA|0)){a.nA=s.nA|0;if(!mv&&(s.sd*31+a.nA*3.7)%1<.22&&!a.act){play(a,K.atk0,0,.15);a.act=1}}if(a.act){a.p+=dt/K.atk0.dur;if(a.p>=1||mv)a.act=0}if(!a.act){const c=c0||(u.eng>2?K.ready:K.idle);if(a.c!==c)play(a,c,c0?a.ph:s.sd,.3);if(c0)a.p=a.ph;else a.p+=dt/c.dur}}if(a.w>0)a.w=Math.max(0,a.w-dt/a.bl)};
// ---- skinned material
const SKIN=`attribute vec3 aL,aBn;attribute vec4 aD;attribute float aS,aB;varying float vHt;uniform highp sampler2D uBn,uBp;
vec4 bx(highp sampler2D t,int i){return texelFetch(t,ivec2(i%${W},i/${W}),0);}
void bone(highp sampler2D t,float b,vec3 p,vec3 n,out vec3 P,out vec3 M){int i=int(aB+.5)*${BN*3}+int(b+.5)*3;vec4 x=bx(t,i),y=bx(t,i+1),z=bx(t,i+2);P=vec3(dot(x.xyz,p)+x.w,dot(y.xyz,p)+y.w,dot(z.xyz,p)+z.w);M=vec3(dot(x.xyz,n),dot(y.xyz,n),dot(z.xyz,n));}
vec3 bone0(highp sampler2D t,float b,vec3 p){int i=int(aB+.5)*${BN*3}+int(b+.5)*3;vec4 q=vec4(p,1.);return vec3(dot(bx(t,i),q),dot(bx(t,i+1),q),dot(bx(t,i+2),q));}
vec3 pre(vec3 p){float id=aL.x;if(id>11.5&&id<12.5&&fract(aS*13.7)<.42||id>12.5&&id<13.5&&fract(aS*23.1)<.4)return vec3(0.,aL.y,aL.z);
if(id>10.5&&id<11.5){float t=max(0.,aL.y-p.y);p.z-=sin(uT*3.6+aS*30.+p.x*5.+t*4.)*.045*t+t*t*.03*(1.+sin(uT*2.3+aS*9.));}if(id>13.5)p.x+=sin(uT*2.1+aS*30.)*.07*max(0.,1.3-p.y);return p;}
void skin(vec3 p,vec3 n,out vec3 P,out vec3 M){p=pre(p);bone(uBn,aBn.x,p,n,P,M);if(aBn.z>.004){vec3 a,b;bone(uBn,aBn.y,p,n,a,b);P=mix(P,a,aBn.z);M=mix(M,b,aBn.z);}}
vec3 skinP(vec3 p){p=pre(p);vec3 P=bone0(uBp,aBn.x,p);if(aBn.z>.004)P=mix(P,bone0(uBp,aBn.y,p),aBn.z);return P;}`;
Gfx.skinMat=function(horse,f,po){
 const o={key:'skin'+horse,u:po.u,vp:SKIN,vn:'vec3 pP,objectNormal;skin(position,normal,pP,objectNormal);objectNormal=normalize(objectNormal);',vs:'vec3 transformed=pP;vHt=position.y;',
  vc:`float hs=fract(aS*7.13);vColor.rgb*=.88+.24*fract(aS*3.7);if(aM<.5){float cl=dot(vColor.rgb,vec3(.3,.6,.1));vColor.rgb=mix(vColor.rgb,vec3(cl)*vec3(1.1,1.,.88),.08+.34*fract(aS*11.9)*fract(aS*5.3))*(.7+.24*fract(aS*17.));}if(aM>5.5&&aM<6.5){${horse?'vec3 coat=hs<.4?vec3(.95):hs<.62?vec3(1.6,1.1,.75):hs<.8?vec3(.34):vec3(2.3,3.1,4.2);vColor.rgb*=coat;':'vColor.rgb*=hs<.35?vec3(.45):hs<.7?vec3(1.):hs<.88?vec3(2.3,1.9,1.2):vec3(1.9,.95,.5);'}}if(aM>4.5&&aM<5.5)vColor.rgb*=mix(vec3(.72,.66,.62),vec3(1.06),fract(aS*31.));`,
  prev:'wQ=modelMatrix*(instanceMatrix*vec4(skinP(position),1.));wQ.xyz-=aD.xyz;',fp:'varying float vHt;',fc:`diffuseColor.rgb*=mix(vec3(.6,.53,.46),vec3(1.),smoothstep(.0,${horse?'.75':'.6'},vHt));`};
 const dm=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking});dm.onBeforeCompile=s=>{Object.assign(s.uniforms,po.u);s.uniforms.uT=PL.time;s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nuniform float uT;\n'+SKIN).replace('#include <begin_vertex>','vec3 transformed,dN;skin(position,vec3(0.,1.,0.),transformed,dN);')};dm.customProgramCacheKey=()=>'skin'+horse;
 return[PL.std({vertexColors:true,...(f?{map:Gfx.kitTex(f)}:{})},o),dm]};
// ---- which bones move each vertex of a finished model
const ss=(a,b,x)=>{x=Math.max(0,Math.min(1,(x-a)/(b-a)));return x*x*(3-2*x)};
Gfx.bind=function(G,kind){const n=G.p.length/3,out=new Float32Array(n*3),Y=kind==='ride'?.62:0;for(let i=0;i<n;i++)G.p[i*3]*=-1,G.n[i*3]*=-1;if(G.ix)for(let i=0;i<G.ix.length;i+=3){const t=G.ix[i];G.ix[i]=G.ix[i+1];G.ix[i+1]=t}
 for(let i=0;i<n;i++){const x=G.p[i*3],y=G.p[i*3+1]-Y,z=G.p[i*3+2],l=G.l[i*3],w=G.w[i];let a=0,b=0,t=0;const L=x>0;
  if(w>=0)a=w;
  else if(kind==='horse'){if(l>4.5&&l<6.5){const fr=G.l[i*3+2]>0,u=(fr?(L?6:9):(L?12:15));if(y>.9){a=fr?0:1;b=u;t=1-ss(.98,1.2,y)}else if(y>.4){a=u;b=u+1;t=1-ss(fr?.56:.6,fr?.68:.72,y)}else{a=u+1;b=u+2;t=1-ss(.14,.2,y)}}
   else if(l>13.5){a=4;b=5;t=1-ss(.92,1.15,y)}
   else if(z>.42&&y>1.3){const k=((y-1.36)*.6+(z-.6)*.48)/(.36+.23);if(k<.5){a=0;b=2;t=ss(-.25,.28,k)}else{a=2;b=3;t=ss(.84,1.06,k)}}
   else{a=0;b=1;t=1-ss(-.55,-.1,z)}}
  else if(l>.5&&l<2.5&&!Y||l>20){const u=L?14:11,yy=y+Y;if(Y){if(yy>1.4){a=0;b=u;t=1-ss(1.5,1.62,yy)}else if(yy>1.02){a=u;b=u+1;t=1-ss(1.2,1.33,yy)}else{a=u+1;b=u+2;t=1-ss(.88,.95,yy)}}else if(y>.7){a=0;b=u;t=1-ss(.84,1.,y)}else if(y>.28){a=u;b=u+1;t=1-ss(.43,.57,y)}else{a=u+1;b=u+2;t=Math.max(1-ss(.07,.13,y),z>.07?1:0)}}
  else if(l>9.5&&l<10.5&&!Y){a=0;b=L?14:11;t=ss(.0,.42,.97-y)*.82*ss(0,.09,Math.abs(x))}
  else if(l>10.5&&l<11.5){a=2;b=0;t=1-ss(.75,1.3,y)}
  else if(l>11.5&&l<13.5)a=4;
  else if(l>2.5&&l<8.5){const E=[.262,1.155,-.02],f=[-.024,-.073,.255],q=[Math.abs(x)-E[0],y-E[1],z-E[2]],k=(q[0]*f[0]+q[1]*f[1]+q[2]*f[2])/.267,u=L?8:5;if(k>.19){a=u+1;b=u+2;t=ss(.2,.26,k)}else if(y>1.3&&k<.02){a=2;b=u;t=ss(.15,.215,Math.abs(x)+(1.4-y)*.35)}else{a=u;b=u+1;t=ss(-.055,.055,k)}}
  else{if(y<1.08){a=0;b=1;t=ss(.97,1.08,y)}else if(y<1.36){a=1;b=2;t=ss(1.1,1.28,y)}else if(y<1.5){a=2;b=3;t=ss(1.42,1.5,y)}else{a=3;b=4;t=ss(1.5,1.56,y)}if(z>.03&&y>1.49&&y<1.56&&t<1&&l>.5)t=1}
  out[i*3]=a;out[i*3+1]=b;out[i*3+2]=t}
 const g=G.build(true);g.setAttribute('aBn',new T.Float32BufferAttribute(out,3));return g};
}
