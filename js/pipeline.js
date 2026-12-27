// HDR render pipeline shared by the campaign map and the battles.
// scene (colour + velocity) -> ambient occlusion + contact shadows -> atmosphere -> temporal AA -> motion blur -> bloom -> grade and tone map
const PL={time:{value:0},frame:0};
{
const T=THREE,V2=T.Vector2,V3=T.Vector3,M4=T.Matrix4;
const SUN=PL.sun=new V3(-.74,.78,-.42).normalize();
const G=PL.g={uVP:{value:new M4()},uPVP:{value:new M4()},uFr:{value:0},uDt:{value:.016},uDet:{value:null},uT:PL.time,uLT:{value:[]}};
// Surface layers: 0 cloth 1 mail 2 steel 3 leather 4 wood 5 skin 6 hide 7 stone 8 roof 9 plaster 10 bark 11 rock 12 paint 13 grass 14 dirt 15 snow 16 sand 17 litter 18 water
// each: repeats per metre, metalness, normal strength, contrast of the shade map
const LT=[[2.4,0,.9,.55],[3.4,.92,1.3,1.1],[1.5,1,.45,.5],[2.6,0,.8,.7],[.9,0,.8,.9],[3,0,.35,.35],[1.7,0,.6,.5],[.2,0,1.25,.9],[.34,0,1.3,.9],[.3,0,.7,.6],[.55,0,1.5,1],[.32,0,1.3,1],[1.2,0,.6,.6],[.3,0,.75,.85],[.27,0,1.1,.8],[.2,0,.8,.3],[.24,0,1,.5],[.3,0,1,.9],[.1,0,1,0]];
const NL=LT.length;G.uLT.value=LT.map(a=>new T.Vector4(...a));PL.LAYER={cloth:0,mail:1,steel:2,leather:3,wood:4,skin:5,hide:6,stone:7,roof:8,plaster:9,bark:10,rock:11,paint:12,none:-1};
// ---- soft shadows whose edge widens with distance from the caster
const chunk=T.ShaderChunk.shadowmap_pars_fragment;
T.ShaderChunk.shadowmap_pars_fragment=chunk.replace(/#if defined\( SHADOWMAP_TYPE_PCF \)[\s\S]*?#endif/,`
 float tx=1./shadowMapSize.x,an=fract(52.9829189*fract(dot(gl_FragCoord.xy+5.588238*uFr,vec2(.06711056,.00583715))))*6.2831853,bz=0.,bn=0.;
 #ifndef SHQ
 #define SHQ 8
 #endif
 for(int i=0;i<SHQ/2;i++){float r=sqrt((float(i)+.5)/float(SHQ/2)),a=an+float(i)*2.3999632;float z=unpackRGBAToDepth(texture2D(shadowMap,shadowCoord.xy+vec2(cos(a),sin(a))*r*tx*7.));if(z<shadowCoord.z){bz+=z;bn+=1.;}}
 if(bn>0.){float pen=clamp((shadowCoord.z-bz/bn)*shadowRadius,1.25*tx,9.*tx);shadow=0.;for(int i=0;i<SHQ;i++){float r=sqrt((float(i)+.5)/float(SHQ)),a=an+float(i)*2.3999632;shadow+=texture2DCompare(shadowMap,shadowCoord.xy+vec2(cos(a),sin(a))*r*pen,shadowCoord.z);}shadow/=float(SHQ);}
`);
T.ShaderChunk.shadowmap_pars_fragment='uniform float uFr;\n'+T.ShaderChunk.shadowmap_pars_fragment;
// ---- fullscreen pass helper
const cam0=new T.OrthographicCamera(-1,1,1,-1,0,1),tri=new T.BufferGeometry();tri.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,3,-1,0,-1,3,0],3));const qs=new T.Scene(),qm=new T.Mesh(tri);qm.frustumCulled=false;qs.add(qm);
const VS='in vec3 position;out vec2 uv;void main(){uv=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}';
const pass=(fs,u,x={})=>new T.RawShaderMaterial({glslVersion:T.GLSL3,vertexShader:VS,fragmentShader:'precision highp float;precision highp int;precision highp sampler2D;in vec2 uv;layout(location=0) out vec4 o;\n'+fs,uniforms:u,depthTest:false,depthWrite:false,...x});
function blit(R,m,t,layer){qm.material=m;R.setRenderTarget(t,layer);R.render(qs,cam0)}
// ---- surface textures are generated on the GPU: normal in RG, roughness in B, shade in A
const BAKE=`uniform int uL;uniform float uN;
float h1(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}vec2 h2(vec2 p){return vec2(h1(p),h1(p+37.7));}
float vn(vec2 p,vec2 P){vec2 i=floor(p),f=p-i;f=f*f*f*(f*(f*6.-15.)+10.);
#define W(a) mod(i+a,P)
return mix(mix(h1(W(vec2(0,0))),h1(W(vec2(1,0))),f.x),mix(h1(W(vec2(0,1))),h1(W(vec2(1,1))),f.x),f.y);}
float fb(vec2 u,vec2 P,int n){float a=.5,s=0.,t=0.;for(int i=0;i<n;i++){s+=a*vn(u*P+float(i)*0.,P);t+=a;a*=.5;P*=2.;}return s/t;}
float fb(vec2 u,float P,int n){return fb(u,vec2(P),n);}
vec3 wo(vec2 u,float P){vec2 p=u*P,i=floor(p),f=p-i;float a=9.,b=9.;float id=0.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 g=vec2(x,y),c=mod(i+g,P);float d=length(g+h2(c)-f);if(d<a){b=a;a=d;id=h1(c+7.);}else if(d<b)b=d;}return vec3(a,b,id);}
float rd(float x){return 1.-abs(2.*x-1.);}
vec3 S(vec2 u){float h=.5,m=.5,r=.8;const float P2=6.2831853;
if(uL==0){float wx=sin(u.x*P2*56.),wy=sin(u.y*P2*56.);float w=mix(abs(wx),abs(wy),step(0.,wx*wy));float f=fb(u,vec2(5,2),4);h=w*.05+f*1.1;m=.32+f*.36+w*.12;r=.86+.1*f;}
else if(uL==1){vec2 p=u*vec2(30,34);p.x+=.5*mod(floor(p.y),2.);vec2 f=fract(p)-.5;float d=abs(length(f*vec2(1.,1.15))-.34);float a=smoothstep(.17,.02,d);vec2 q=u*vec2(30,34)+vec2(.5,.5);q.x+=.5*mod(floor(q.y),2.);vec2 g=fract(q)-.5;float b=smoothstep(.17,.02,abs(length(g*vec2(1.,1.15))-.34))*.8;h=max(a,b)*.55;m=.2+max(a,b)*.55+.14*fb(u,6.,3);r=.34+.25*fb(u,8.,3);}
else if(uL==2){float d=fb(u,7.,3),s=fb(u,vec2(6,170),2);vec3 w=wo(u,9.);h=d*.5+smoothstep(.35,.0,w.x)*-.12+s*.03;m=.42+.16*d+.08*s;r=.2+.22*fb(u,5.,4)+.1*s;}
else if(uL==3){vec3 w=wo(u,26.);h=smoothstep(.0,.16,w.y-w.x)*.18+fb(u,8.,3)*.5;m=.3+.3*fb(u,6.,4)+.12*smoothstep(0.,.16,w.y-w.x);r=.55+.2*fb(u,9.,3);}
else if(uL==4||uL==12){float g=fb(u+vec2(0.,.02*fb(u,3.,2)),vec2(26,2),4),k=fb(u,vec2(90,4),2);h=g*.45+k*.2;m=.24+g*.4+k*.12;r=.72+.15*g;if(uL==12){float c=smoothstep(.64,.7,fb(u,9.,4));h=h*.4+(1.-c)*.12;m=mix(.5+.1*(g-.5),.2,c);r=mix(.46+.2*fb(u,12.,3),.85,c);}}
else if(uL==5){vec3 w=wo(u,40.);h=w.x*.06+fb(u,6.,3)*.3;m=.42+.16*fb(u,5.,3);r=.46+.12*w.x;}
else if(uL==6){float g=fb(u,vec2(80,9),3),f=fb(u,3.,3);h=g*.12+f*.6;m=.32+.2*f+.16*g;r=.42+.18*g;}
else if(uL==7){vec2 p=u*vec2(5,9);float row=floor(p.y);p.x+=.5*mod(row,2.)+.12*h1(vec2(row,3.))*0.;vec2 c=vec2(mod(floor(p.x),5.),row),f=fract(p)+(fb(u,24.,3)-.5)*vec2(.07,.11);vec2 e=min(f,1.-f)*vec2(1.,.56);float j=smoothstep(.02,.1,min(e.x,e.y));float t=h1(c+11.),n=fb(u,18.,5);h=j*(.8+.4*t)+n*.5;m=mix(.16,.34+.24*t+.24*(n-.4),j);r=.84+.1*n;}
else if(uL==8){vec2 p=u*vec2(14,16);float row=floor(p.y);p.x+=.5*mod(row,2.);vec2 c=vec2(mod(floor(p.x),14.),row),f=fract(p);float t=h1(c+5.);float a=sqrt(max(0.,1.-pow(abs(f.x-.5)*2.,2.)));float lip=smoothstep(0.,.12,f.y-(1.-a)*.35);h=(1.-f.y)*.9*lip+a*.55;m=.14+lip*(.26+.34*t)+.1*fb(u,16.,3);r=.74+.18*t;}
else if(uL==9){float n=fb(u,6.,6);vec3 w=wo(u,5.);float c=smoothstep(.03,.0,w.y-w.x-.01)*step(.55,fb(u,3.,3));h=n*.8-c*.4;m=.34+.36*n-.2*c;r=.88+.08*n;}
else if(uL==10){float a=fb(u+vec2(.05*fb(u,4.,3),0.),vec2(14,2),5);h=pow(rd(a),1.5)*1.8+fb(u,30.,3)*.3;m=.1+.6*pow(rd(a),1.4);r=.93;}
else if(uL==11){float a=fb(u,4.,7),b=rd(fb(u+.07*a,5.,6));vec3 w=wo(u+.03*a,5.);h=b*1.2+a*1.+smoothstep(0.,.08,w.y-w.x)*.35;m=.12+.42*b+.22*a;r=.78+.16*a;}
else if(uL==13){vec2 w=vec2(fb(u,7.,3),fb(u+.4,7.,3))-.5;float a=0.;vec2 q=u+w*.09;
a=max(vn(q*vec2(96,22),vec2(96,22)),vn((q.yx+w.yx*.12)*vec2(88,20),vec2(88,20))*.96);vec2 dg=vec2(q.x+q.y,q.x-q.y);a=max(a,vn(dg*vec2(70,18),vec2(70,18))*.98);a=max(a,vn(dg.yx*vec2(74,17),vec2(74,17))*.95);a=a*.75+.25*fb(u,80.,2);float c=fb(u,4.,5),t=fb(u,11.,4);h=a*.8*(.5+t)+c*.8+t*.6;m=.02+.5*a*(.45+.9*t)+.22*c;r=.84+.1*a;}
else if(uL==14){vec3 w=wo(u,22.),q=wo(u,9.);float n=fb(u,5.,6);float s=step(.7,w.z)*smoothstep(.38,.1,w.x);h=n*1.2+s*.55+step(.82,q.z)*smoothstep(.3,.05,q.x)*.25;m=.2+.5*n+.18*s;r=.93-.18*s;}
else if(uL==15){float n=fb(u,4.,5);h=n*1.3+.1*fb(u,60.,2);m=.42+.16*n;r=.5+.22*fb(u,30.,3);}
else if(uL==16){float w=fb(u,3.,4);float s=sin((u.y*14.+w*1.6)*P2);h=s*.3+w*.9+fb(u,90.,2)*.12;m=.44+.08*s+.12*w;r=.86+.08*w;}
else if(uL==17){vec3 w=wo(u,17.),q=wo(u+.37,11.);h=w.z*.5*smoothstep(.6,.1,w.x)+q.z*.4*smoothstep(.55,.2,q.x);m=.08+.5*w.z*smoothstep(.7,.1,w.x)+.2*q.z;r=.88;}
else{h=fb(u,6.,5)*1.6+fb(u+.31,13.,3)*.5;m=fb(u,5.,4);r=.1;}
return vec3(h,m,r);}
void main(){float e=1./uN;vec3 a=S(uv);float x=S(uv+vec2(e,0.)).x-S(uv-vec2(e,0.)).x,y=S(uv+vec2(0.,e)).x-S(uv-vec2(0.,e)).x;vec3 n=normalize(vec3(-x*uN*.028,-y*uN*.028,1.));o=vec4(n.xy*.5+.5,clamp(a.z,.05,1.),clamp(a.y,0.,1.));}`;
PL.bake=function(R,N){const t=new T.WebGLArrayRenderTarget(N,N,NL,{depthBuffer:false});const x=t.texture;x.wrapS=x.wrapT=T.RepeatWrapping;x.magFilter=T.LinearFilter;x.minFilter=T.LinearMipmapLinearFilter;x.anisotropy=Math.min(8,R.capabilities.getMaxAnisotropy());x.generateMipmaps=false;const m=pass(BAKE,{uL:{value:0},uN:{value:N}});for(let i=0;i<NL;i++){m.uniforms.uL.value=i;blit(R,m,t,i)}R.setRenderTarget(null);const gl=R.getContext(),id=R.properties.get(x).__webglTexture;gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D_ARRAY,id);gl.generateMipmap(gl.TEXTURE_2D_ARRAY);R.resetState();m.dispose();G.uDet.value=x;PL.det=t};
// ---- image based lighting from captured skies
const envs={};PL.env=function(R,k){if(envs[k])return envs[k];const s=atob(ENV[k]),w=ENV.w,h=ENV.h,d=new Uint16Array(w*h*4),H=T.DataUtils.toHalfFloat;for(let i=0;i<w*h*4;i+=4){const e=Math.pow(2,s.charCodeAt(i+3)-128)/255;for(let c=0;c<3;c++)d[i+c]=H(s.charCodeAt(i+c)*e);d[i+3]=H(1)}const eq=new T.DataTexture(d,w,h,T.RGBAFormat,T.HalfFloatType,T.EquirectangularReflectionMapping);eq.minFilter=eq.magFilter=T.LinearFilter;eq.wrapS=T.RepeatWrapping;eq.needsUpdate=true;const p=new T.PMREMGenerator(R),rt=p.fromEquirectangular(eq);p.dispose();return envs[k]={tex:rt.texture,eq}};
// ---- materials. Every one writes a velocity next to its colour.
const VEL='layout(location=1) out highp vec4 gVel;varying highp vec4 vCp,vPp;',VOUT=a=>`gVel=vec4((vCp.xy/vCp.w-vPp.xy/vPp.w)*.5,0.,${a});`;PL.VEL=VEL;PL.VOUT=VOUT;
const DETV='attribute float aM;varying float vLay;varying vec3 vOP,vON;';
const DETF=`precision highp sampler2DArray;uniform sampler2DArray uDet;uniform vec4 uLT[${NL}];varying float vLay;varying vec3 vOP,vON;vec4 dT;vec2 dUx,dUy;float dN;
mat3 dF(vec3 p,vec3 N,vec2 a,vec2 b){vec3 q0=dFdx(p),q1=dFdy(p),r1=cross(q1,N),r0=cross(N,q0),t=r1*a.x+r0*b.x,s=r1*a.y+r0*b.y;float d=max(dot(t,t),dot(s,s));return mat3(t,s,N*(d>0.?1./(inversesqrt(d)*d>0.?1.:1.):1.))*1.;}`;
PL.patch=function(m,o={}){const key=JSON.stringify([o.key||'',o.layer??'a',o.det!==false,!!o.alpha,PL.shq||8]);
 m.onBeforeCompile=s=>{Object.assign(s.uniforms,G,o.u||{});let v=s.vertexShader,f=s.fragmentShader;const det=o.det!==false;
  v=v.replace('#include <common>','#include <common>\nuniform mat4 uVP,uPVP;uniform float uDt,uT;varying highp vec4 vCp,vPp;\n'+(det?DETV:'')+(o.vp||''));
  if(o.vn)v=v.replace('#include <beginnormal_vertex>',o.vn);if(o.vs)v=v.replace('#include <begin_vertex>',o.vs);
  if(o.vc)v=v.replace('#include <color_vertex>','#include <color_vertex>\n'+o.vc);
  v=v.replace('#include <fog_vertex>',`${det?`vLay=${o.layer!=null?o.layer.toFixed(1):'aM'};vOP=position;vON=normal;`:''}vec4 wP=vec4(transformed,1.);
#ifdef USE_INSTANCING
wP=instanceMatrix*wP;
#endif
wP=modelMatrix*wP;vec4 wQ=wP;${o.prev||''}vCp=uVP*wP;vPp=uPVP*wQ;${o.ve||''}`);
  f=`#define SHQ ${PL.shq||8}\n`+f.replace('#include <common>','#include <common>\n'+VEL+(det?DETF:'')+'uniform float uT;'+(o.fp||''));
  if(det){f=f.replace('#include <color_fragment>',`#include <color_fragment>
{vec3 a=abs(vON),dx=dFdx(vOP),dy=dFdy(vOP);vec2 q;if(a.x>a.y&&a.x>a.z){q=vOP.zy;dUx=dx.zy;dUy=dy.zy;}else if(a.y>a.z){q=vOP.xz;dUx=dx.xz;dUy=dy.xz;}else{q=vOP.xy;dUx=dx.xy;dUy=dy.xy;}
float L=floor(vLay+.5);dN=0.;dT=vec4(.5,.5,.72,.5);if(L>-.5){vec4 t=uLT[int(L)];dUx*=t.x;dUy*=t.x;dT=textureGrad(uDet,vec3(q*t.x,L),dUx,dUy);dN=t.z;diffuseColor.rgb*=1.+(dT.a-.42)*2.1*t.w;}}`)
   .replace('#include <roughnessmap_fragment>','float roughnessFactor=roughness*dT.b;').replace('#include <metalnessmap_fragment>','float metalnessFactor=vLay>-.5?uLT[int(vLay+.5)].y:0.;')
   .replace('#include <normal_fragment_maps>',`if(dN>0.){vec3 p=-vViewPosition,q0=dFdx(p),q1=dFdy(p),r1=cross(q1,normal),r0=cross(normal,q0),t=r1*dUx.x+r0*dUy.x,b=r1*dUx.y+r0*dUy.y;float d=max(dot(t,t),dot(b,b));if(d>0.){float k=inversesqrt(d);vec2 n=(dT.xy*2.-1.)*dN;normal=normalize(normal+(t*n.x+b*n.y)*k*faceDirection);}}`)}
  if(o.fc)f=f.replace('#include <color_fragment>','#include <color_fragment>\n'+o.fc);if(o.fr)f=f.replace(/float roughnessFactor=roughness\*dT\.b;|#include <roughnessmap_fragment>/,o.fr);if(o.fn)f=f.replace('#include <normal_fragment_maps>',o.fn);if(o.fe)f=f.replace('#include <emissivemap_fragment>',o.fe);
  const i=f.lastIndexOf('}');f=f.slice(0,i)+VOUT(o.alpha?'0.':'1.')+'}';s.vertexShader=v;s.fragmentShader=f};
 m.customProgramCacheKey=()=>key+m.type;return m};
PL.std=(p={},o={})=>PL.patch(new T.MeshStandardMaterial({roughness:1,metalness:1,...p}),o);
PL.basic=(p={},o={})=>PL.patch(new T.MeshBasicMaterial(p),{det:false,key:'b',alpha:p.transparent,...o});
// ---- post shaders
const REC='uniform sampler2D tD;uniform mat4 uIP;vec3 vpos(vec2 u){float d=texture(tD,u).r;vec4 p=uIP*vec4(vec3(u,d)*2.-1.,1.);return p.xyz/p.w;}float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}\n';
const AO=n=>REC+`uniform mat4 uP;uniform vec2 uS;uniform vec3 uL;uniform vec4 uA;uniform float uFr;
void main(){float d=texture(tD,uv).r;if(d>=1.){o=vec4(1.,1.,-1e4,1.);return;}vec3 p=vpos(uv);vec2 e=1./uS;vec3 a=vpos(uv+vec2(e.x,0.))-p,b=p-vpos(uv-vec2(e.x,0.)),c=vpos(uv+vec2(0.,e.y))-p,f=p-vpos(uv-vec2(0.,e.y));vec3 n=normalize(cross(abs(a.z)<abs(b.z)?a:b,abs(c.z)<abs(f.z)?c:f));
float rn=ign(gl_FragCoord.xy+5.588238*uFr),rad=max(uA.x,-p.z*uA.y),sr=min(rad*uP[1][1]*.5/-p.z,.12),s=0.,asp=uS.y/uS.x;
if(sr*uS.y>1.)for(int i=0;i<${n};i++){float k=(float(i)+rn)/${n}.,t=rn*6.28318+float(i)*2.39996;vec2 u=uv+vec2(cos(t)*asp,sin(t))*sr*k;vec3 v=vpos(u)-p;float vv=dot(v,v),q=max(0.,rad*rad-vv);s+=q*q*q*max(0.,dot(v,n)-.004*-p.z*.5-.01*rad)/(vv+.0004*rad);}
float ao=max(0.,1.-s*uA.z*5./(pow(rad,6.)*${n}.));
float cs=1.,ln=max(uA.w,-p.z*uA.w*.03);vec3 r0=p+n*(ln*.03+.0015*-p.z);if(dot(n,uL)>0.)for(int i=0;i<${n>8?12:7};i++){float k=(float(i)+rn+.15)/${n>8?12:7}.;vec3 q=r0+uL*ln*k;vec4 h=uP*vec4(q,1.);vec2 u=h.xy/h.w*.5+.5;if(u.x<0.||u.y<0.||u.x>1.||u.y>1.)break;float z=vpos(u).z-q.z;if(z>.002*-p.z&&z<ln*.55){cs=k*k*.75;break;}}
o=vec4(ao,cs,p.z,1.);}`;
const NOI='float hh(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hh(i),hh(i+vec2(1,0)),f.x),mix(hh(i+vec2(0,1)),hh(i+vec2(1,1)),f.x),f.y);}float fbm(vec2 p){float s=0.,a=.5;for(int i=0;i<4;i++){s+=a*ns(p);p=p*2.03+vec2(17.3,9.1);a*=.5;}return s/.94;}\n';PL.NOI=NOI;
const LIGHT=REC+NOI+`uniform sampler2D tC,tA;uniform mat4 uIV;uniform vec3 uCam,uSun,uFogC,uSunC;uniform vec4 uF,uCl;uniform vec2 uE;uniform float uT,uHasAO;
float cl(vec2 p){return smoothstep(.5,.74,fbm(p*uCl.x+vec2(uT*.012,uT*.005)));}
void main(){vec3 c=max(texture(tC,uv).rgb,0.);float d=texture(tD,uv).r;if(d>=1.){o=vec4(c,1.);return;}vec3 p=vpos(uv);
if(uHasAO>.5){vec2 e=1./vec2(textureSize(tA,0));vec2 s=vec2(0.);float w=0.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec4 a=texture(tA,uv+vec2(x,y)*e);float k=exp(-abs(a.z-p.z)*24./max(.5,-p.z))+1e-4;s+=a.xy*k;w+=k;}s/=w;c*=mix(vec3(1.),mix(vec3(s.x),vec3(1.),.12+c*.12),.95)*mix(1.,s.y,.5);}
vec3 wp=(uIV*vec4(p,1.)).xyz,rd=wp-uCam;float L=length(rd);rd/=L;
if(uCl.y>0.){float h=(uCl.w-wp.y)/uSun.y;c*=1.-uCl.y*cl(wp.xz+uSun.xz*h);}
float k=uF.y,dy=rd.y*k,int_=abs(dy)>1e-4?(1.-exp(-L*dy))/dy:L;float f=1.-exp(-uF.x*exp(-uCam.y*k)*int_);f=clamp(f*uF.z,0.,1.);float mu=max(dot(rd,uSun),0.);vec3 fc=uFogC+uSunC*(pow(mu,6.)*.35+pow(mu,48.)*.6);
c=c*(1.-f)+fc*f;
if(uE.x>0.){float ed=max(abs(wp.x)-uE.x,abs(wp.z)-uE.y)+(fbm(wp.xz*.07+uT*.01)-.5)*22.;float m=smoothstep(-3.,16.,ed);vec3 cc=uFogC*1.25*(.72+.5*fbm(wp.xz*.11-uT*.012));c=mix(c,cc,m);}
if(uCl.z>0.){float t=(uCl.w-uCam.y)/rd.y;if(t>0.&&t<L){vec2 q=(uCam+rd*t).xz;float a=cl(q),b=cl(q+uSun.xz*1.2);c=mix(c,uFogC*.9+uSunC*(.55-.4*b),a*uCl.z);}}
o=vec4(c,1.);}`;
const TAA=`uniform sampler2D tC,tH,tV,tD;uniform vec2 uS;uniform float uB;
vec3 tm(vec3 c){return c/(1.+max(c.r,max(c.g,c.b)));}vec3 it(vec3 c){return c/max(1e-3,1.-max(c.r,max(c.g,c.b)));}
vec3 Y(vec3 c){return vec3(.25*c.r+.5*c.g+.25*c.b,.5*c.r-.5*c.b,-.25*c.r+.5*c.g-.25*c.b);}vec3 X(vec3 c){float t=c.x-c.z;return vec3(t+c.y,c.x+c.z,t-c.y);}
vec3 cr(vec2 u){vec2 p=u*uS,c=floor(p-.5)+.5,f=p-c,w0=f*(-.5+f*(1.-.5*f)),w1=1.+f*f*(-2.5+1.5*f),w2=f*(.5+f*(2.-1.5*f)),w3=f*f*(-.5+.5*f),w=w1+w2,t=(c+w2/w)/uS,a=(c-1.)/uS,b=(c+2.)/uS;vec4 r=vec4(texture(tH,t).rgb,1.)*w.x*w.y+vec4(texture(tH,vec2(t.x,a.y)).rgb,1.)*w.x*w0.y+vec4(texture(tH,vec2(a.x,t.y)).rgb,1.)*w0.x*w.y+vec4(texture(tH,vec2(b.x,t.y)).rgb,1.)*w3.x*w.y+vec4(texture(tH,vec2(t.x,b.y)).rgb,1.)*w.x*w3.y;return max(r.rgb/r.a,0.);}
void main(){ivec2 q=ivec2(gl_FragCoord.xy),mx=ivec2(uS)-1;vec3 cc=vec3(0),m1=vec3(0),m2=vec3(0);float zd=2.;ivec2 zq=q;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){ivec2 k=clamp(q+ivec2(x,y),ivec2(0),mx);vec3 c=Y(tm(max(texelFetch(tC,k,0).rgb,0.)));m1+=c;m2+=c*c;if(x==0&&y==0)cc=c;float z=texelFetch(tD,k,0).r;if(z<zd){zd=z;zq=k;}}
vec2 v=texelFetch(tV,zq,0).xy,pu=uv-v;if(uB>=1.||pu.x<0.||pu.y<0.||pu.x>1.||pu.y>1.){o=vec4(max(texelFetch(tC,q,0).rgb,0.),1.);return;}
m1/=9.;vec3 sg=sqrt(max(m2/9.-m1*m1,0.))*1.15+.001;vec3 h=Y(tm(cr(pu)));vec3 dl=h-m1,ts=abs(dl/sg);float mm=max(ts.x,max(ts.y,ts.z));if(mm>1.)h=m1+dl/mm;
float sp=length(v*uS),a=clamp(uB+min(sp*.012,.16),0.,1.);a=mix(a,.24,clamp((mm-1.)*.25,0.,1.)*step(1.,sp));vec3 r=it(X(mix(h,cc,a)));o=vec4(any(isnan(r))?vec3(0.):max(r,0.),1.);}`;
const VMAX=`uniform sampler2D tV;uniform vec2 uS;void main(){vec2 m=vec2(0.);float b=0.;for(int y=0;y<4;y++)for(int x=0;x<4;x++){vec2 v=texture(tV,uv+(vec2(x,y)-1.5)*4./uS).xy*uS;float l=dot(v,v);if(l>b){b=l;m=v;}}o=vec4(m,0.,1.);}`;
const MB=`uniform sampler2D tC,tV,tM,tD;uniform vec2 uS;uniform float uK,uFr;float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
void main(){vec3 c=texture(tC,uv).rgb;vec2 e=1./vec2(textureSize(tM,0)),v=vec2(0.);float b=0.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 q=texture(tM,uv+vec2(x,y)*e).xy;float l=dot(q,q);if(l>b){b=l;v=q;}}v*=uK;float l=length(v);if(l<1.){o=vec4(c,1.);return;}float mx=min(22.,uS.y*.015);v*=min(1.,mx/l);l=min(l,mx);
float zc=texture(tD,uv).r,vc=length(texture(tV,uv).xy*uS)*uK,j=ign(gl_FragCoord.xy+5.588*uFr)-.5,w=1.;for(int i=0;i<9;i++){float t=(float(i)+.5+j)/9.-.5;if(i==4)continue;vec2 u=uv+v*t/uS;float zs=texture(tD,u).r,vs=length(texture(tV,u).xy*uS)*uK,ds=abs(t)*l;float k=(zs<=zc+1e-5?clamp(vs-ds+1.,0.,1.):clamp(vc-ds+1.,0.,1.));c+=texture(tC,u).rgb*k;w+=k;}o=vec4(c/w,1.);}`;
const DOWN=`uniform sampler2D tC;uniform vec2 uS;uniform float uK;vec3 s(float x,float y){return min(texture(tC,uv+vec2(x,y)/uS).rgb,vec3(40.));}void main(){vec3 a=s(-1.,-1.),b=s(1.,-1.),c=s(-1.,1.),d=s(1.,1.),e=s(0.,0.),f=s(-2.,0.),g=s(2.,0.),h=s(0.,-2.),i=s(0.,2.);if(uK>.5){
#define K(q) q/=1.+.25*max(q.r,max(q.g,q.b));
K(a)K(b)K(c)K(d)K(e)K(f)K(g)K(h)K(i)}o=vec4((a+b+c+d)*.155+e*.14+(f+g+h+i)*.06,1.);}`;
const UP=`uniform sampler2D tC;uniform vec2 uS;uniform float uK;void main(){vec2 e=1./uS;vec3 c=texture(tC,uv).rgb*4.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++)if(x!=0||y!=0)c+=texture(tC,uv+vec2(x,y)*e).rgb*((x==0||y==0)?2.:1.);o=vec4(c/16.*uK,1.);}`;
const FINAL=`uniform sampler2D tC,tB;uniform vec2 uS;uniform float uX,uBl,uSh,uFr,uVg;uniform vec3 uGa;uniform float uSa;
vec3 aces(vec3 c){c=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777)*c;c=(c*(c+.0245786)-.000090537)/(c*(.983729*c+.432951)+.238081);return clamp(mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*c,0.,1.);}
void main(){vec2 e=1./uS;vec3 c=texture(tC,uv).rgb;if(uSh<=0.){
#define LM(q) dot(q/(1.+q),vec3(.3,.6,.1))
vec3 nw=texture(tC,uv+vec2(-.5,-.5)*e).rgb,ne=texture(tC,uv+vec2(.5,-.5)*e).rgb,sw=texture(tC,uv+vec2(-.5,.5)*e).rgb,se=texture(tC,uv+vec2(.5,.5)*e).rgb;float a=LM(nw),b=LM(ne),g=LM(sw),h=LM(se),mn=min(min(a,b),min(g,h)),mx=max(max(a,b),max(g,h));if(mx-mn>.03){vec2 d=vec2((g+h)-(a+b),(a+g)-(b+h));d=clamp(d/(min(abs(d.x),abs(d.y))+max((a+b+g+h)*.03,.008)),-6.,6.)*e;vec3 r=.5*(texture(tC,uv-d*.167).rgb+texture(tC,uv+d*.167).rgb);c=r*.5+.25*(texture(tC,uv-d*.5).rgb+texture(tC,uv+d*.5).rgb);}}
if(uSh>0.){vec3 a=texture(tC,uv+vec2(e.x,0.)).rgb,b=texture(tC,uv-vec2(e.x,0.)).rgb,g=texture(tC,uv+vec2(0.,e.y)).rgb,d=texture(tC,uv-vec2(0.,e.y)).rgb;vec3 mn=min(c,min(min(a,b),min(g,d))),mx=max(c,max(max(a,b),max(g,d)));c=clamp(c+(c*4.-a-b-g-d)*uSh,mn,mx);}
if(uBl>0.)c=mix(c,texture(tB,uv).rgb,uBl);c*=uX;c*=uGa;float l=dot(c,vec3(.2126,.7152,.0722));c=max(mix(vec3(l),c,uSa),0.);vec2 q=uv-.5;c*=1.-uVg*smoothstep(.12,.75,dot(q,q)*1.7);c=aces(c*1.12);
c=mix(c*12.92,1.055*pow(max(c,vec3(1e-5)),vec3(1./2.4))-.055,step(.0031308,c));float n=fract(52.9829189*fract(dot(gl_FragCoord.xy+uFr*7.13,vec2(.06711056,.00583715))))-.5;c+=n*(.012+1./255.);o=vec4(c,1.);}`;
const HAL=[];for(let i=1;i<=16;i++){const h=(i,b)=>{let f=1,r=0;while(i){f/=b;r+=f*(i%b);i=i/b|0}return r};HAL.push([h(i,2)-.5,h(i,3)-.5])}
class Pipe{
 constructor(R){this.R=R;const gl=R.getContext();this.ok=R.capabilities.isWebGL2&&!!(gl.getExtension('EXT_color_buffer_float')||gl.getExtension('EXT_color_buffer_half_float'));gl.getExtension('OES_texture_float_linear');this.sz=new V2();this.first=true;const u=(...n)=>Object.fromEntries(n.map(k=>[k,{value:null}]));this.mk=u;
  const L='tC tD tV tA tB tH tM uS uK uP uIP uIV uL uA uFr uB uCam uSun uFogC uSunC uF uCl uE uT uHasAO uX uBl uSh uVg uGa uSa'.split(' ');this.u=u(...L);for(const k of['uS'])this.u[k].value=new V2();for(const k of['uL','uCam','uFogC','uSunC'])this.u[k].value=new V3();this.u.uSun.value=SUN;for(const k of['uIP','uIV','uP'])this.u[k].value=new M4();const U=this.u;const p=(f,x)=>pass(f,U,x);
  this.m={ao1:p(AO(6)),ao2:p(AO(14)),light:p(LIGHT),taa:p(TAA),vm:p(VMAX),mb:p(MB),down:p(DOWN),up:p(UP,{blending:T.CustomBlending,blendEquation:T.AddEquation,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,transparent:true}),fin:p(FINAL)};
  this.m.up.fragmentShader=this.m.up.fragmentShader.replace('o=vec4(c/16.*uK,1.)','o=vec4(c/16.*uK,uK)')}
 size(){const s=this.R.getDrawingBufferSize(new V2());if(s.x===this.sz.x&&s.y===this.sz.y&&this.s)return;this.sz.copy(s);this.free();const w=s.x,h=s.y,H={type:T.HalfFloatType,format:T.RGBAFormat,minFilter:T.LinearFilter,magFilter:T.LinearFilter,depthBuffer:false,generateMipmaps:false},rt=(w,h)=>new T.WebGLRenderTarget(Math.max(1,w|0),Math.max(1,h|0),H);
  this.s=new T.WebGLMultipleRenderTargets(w,h,2,{...H,depthBuffer:true});this.s.texture[1].minFilter=this.s.texture[1].magFilter=T.NearestFilter;const d=this.s.depthTexture=new T.DepthTexture(w,h,T.UnsignedIntType);d.minFilter=d.magFilter=T.NearestFilter;
  this.a=rt(w/2,h/2);this.l=rt(w,h);this.h=[rt(w,h),rt(w,h)];this.v=rt(w/16,h/16);this.v.texture.minFilter=this.v.texture.magFilter=T.NearestFilter;this.b=rt(w,h);this.d=[];for(let i=1;i<=5;i++)this.d.push(rt(w>>i,h>>i));this.first=true}
 free(){if(this.s){this.s.depthTexture.dispose();for(const t of[this.s,this.a,this.l,...this.h,this.v,this.b,...this.d])t.dispose()}}
 cut(){this.first=true}
 // o: exposure, fog, clouds, ao, grade. over: a scene of labels and markers drawn after tone mapping.
 render(scene,cam,o,over){const R=this.R,U=this.u,m=this.m,q=o.pp;PL.frame++;cam.updateMatrixWorld();this.size();const W=this.sz.x,H=this.sz.y,P=cam.projectionMatrix,taa=q>0;const vp=new M4().multiplyMatrices(P,cam.matrixWorldInverse);
  if(this.first||this.sc!==scene){G.uPVP.value.copy(vp);this.first=true;this.sc=scene}else G.uPVP.value.copy(G.uVP.value);G.uVP.value.copy(vp);G.uFr.value=taa?PL.frame%64:0;G.uDt.value=o.dt;const P0=P.clone();if(taa){const j=HAL[PL.frame%16];P.elements[8]+=j[0]*2/W;P.elements[9]+=j[1]*2/H}cam.projectionMatrixInverse.copy(P).invert();
  R.setRenderTarget(this.s);R.autoClear=true;R.render(scene,cam);
  U.uP.value.copy(P);U.uIP.value.copy(cam.projectionMatrixInverse);U.uIV.value.copy(cam.matrixWorld);U.uCam.value.setFromMatrixPosition(cam.matrixWorld);U.uL.value.copy(SUN).transformDirection(cam.matrixWorldInverse);U.uFr.value=G.uFr.value;U.uT.value=PL.time.value;U.tD.value=this.s.depthTexture;U.tV.value=this.s.texture[1];
  R.autoClear=false;
  U.uHasAO.value=q>0?1:0;if(q>0){U.uS.value.set(this.a.width,this.a.height);U.uA.value=o.ao;blit(R,q>1?m.ao2:m.ao1,this.a);U.tA.value=this.a.texture}
  U.tC.value=this.s.texture[0];U.uFogC.value.set(o.fogC.r,o.fogC.g,o.fogC.b);U.uSunC.value.set(o.sunC.r,o.sunC.g,o.sunC.b);U.uF.value=o.fog;U.uCl.value=o.cloud;U.uE.value=o.edge;blit(R,m.light,this.l);let c=this.l;
  if(taa){U.uS.value.set(W,H);U.tC.value=c.texture;U.tH.value=this.h[0].texture;U.uB.value=this.first?1:.085;blit(R,m.taa,this.h[1]);c=this.h[1];this.h.reverse()}
  if(q>1&&o.blur&&!this.first){U.uS.value.set(W,H);blit(R,m.vm,this.v);U.tM.value=this.v.texture;U.tC.value=c.texture;U.uK.value=.4*Math.min(1,.0167/Math.max(.004,o.dt));blit(R,m.mb,this.b);c=this.b}
  if(o.bloom){let s=c;for(let i=0;i<5;i++){U.tC.value=s.texture;U.uS.value.set(s.width,s.height);U.uK.value=i?0:1;blit(R,m.down,this.d[i]);s=this.d[i]}for(let i=4;i>0;i--){U.tC.value=this.d[i].texture;U.uS.value.set(this.d[i].width,this.d[i].height);U.uK.value=.62;blit(R,m.up,this.d[i-1])}U.tB.value=this.d[0].texture}
  U.tC.value=c.texture;U.uS.value.set(W,H);U.uX.value=o.exp;U.uBl.value=o.bloom||0;U.uSh.value=taa?.2:.0;U.uVg.value=o.vig??.5;U.uGa.value=o.gain;U.uSa.value=o.sat;blit(R,m.fin,null);
  P.copy(P0);cam.projectionMatrixInverse.copy(P0).invert();if(over){R.shadowMap.enabled=false;R.render(over,cam);R.shadowMap.enabled=true}R.autoClear=true;this.first=false}
}
PL.Pipe=Pipe;
// Fits the sun's shadow map to what the camera sees, moving in whole texels so edges stay still
PL.fitSun=function(sun,x,y,z,r,depth){const s=sun.shadow,c=s.camera;if(sun.userData.r!==r||c.far!==depth){sun.userData.r=r;c.left=c.bottom=-r;c.right=c.top=r;c.near=0;c.far=depth;c.updateProjectionMatrix()}const t=2*r/s.mapSize.x;const rt=PL._r??=new V3().crossVectors(new V3(0,1,0),SUN).normalize(),up=PL._u??=new V3().crossVectors(SUN,rt).normalize();const p=new V3(x,y,z),a=p.dot(rt),b=p.dot(up);p.addScaledVector(rt,Math.round(a/t)*t-a).addScaledVector(up,Math.round(b/t)*t-b);sun.target.position.copy(p);sun.position.copy(p).addScaledVector(SUN,depth*.55);sun.target.updateMatrixWorld();s.radius=depth*.045/(2*r)};
}
