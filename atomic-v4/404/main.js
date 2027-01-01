import * as THREE from 'three';
import {RAW,META,TEXA,TEXN} from './assets.js';
const $=s=>document.querySelector(s), Q=new URLSearchParams(location.search), FILM=Q.has('film');
const calm=matchMedia('(prefers-reduced-motion: reduce)').matches;
const SITE='';
const ROUTES={'/':'Go home','/projects':'See the projects','/careers':'See careers'}, CAL='https://cal.com/geet-parmar';

/* ---------- what the slips say ---------- */
const KNOWN=['/projects','/careers','/projects/creo','/projects/svp-india','/projects/surreal','/projects/keda-konekta','/projects/grow'];
const ALSO={'/work':'/projects','/portfolio':'/projects','/case-studies':'/projects','/jobs':'/careers','/contact':CAL,'/book':CAL,'/home':'/'};
function dist(a,b){const d=[...Array(b.length+1).keys()];for(let i=1;i<=a.length;i++){let p=d[0];d[0]=i;for(let j=1;j<=b.length;j++){const t=d[j];d[j]=Math.min(d[j]+1,d[j-1]+1,p+(a[i-1]!==b[j-1]));p=t}}return d[b.length]}
let asked=(Q.get('from')||location.pathname).replace(/\/+$/,'').toLowerCase();
try{asked=decodeURIComponent(asked)}catch{}
function first(){
  const all=[...KNOWN,...Object.keys(ALSO)];let best=null,bd=9;
  for(const k of all){const d=dist(asked,k);if(d<bd){bd=d;best=k}}
  if(best&&bd<=Math.min(3,Math.ceil(best.length/3))){const to=ALSO[best]||best;
    return bd===0?[`You will find what you want one door down.`,to]:[`You meant ${best}. We all type too fast.`,to]}
  const s=asked.length>26?asked.slice(0,25)+'…':asked||'that page';
  return[`You will stop looking for ${s} and find something better.`,'/projects'];
}
const SLIPS=[first(),
  ['The link was wrong. You were right.','/'],
  [null,'/'],
  ['You will soon admire the work of strangers.','/projects'],
  ['A new website is in your future.',CAL],
  ['You will go home and feel better about it.','/']];
let turn=0;
const label=to=>to===CAL?'Book a call':ROUTES[to]||'Take me there';

/* ---------- renderer ---------- */
const cv=$('#c');let R;
try{R=new THREE.WebGLRenderer({canvas:cv,alpha:true,antialias:true,powerPreference:'high-performance'})}catch(e){document.documentElement.classList.add('flat');throw e}
document.documentElement.classList.add('gl');
R.toneMapping=THREE.NeutralToneMapping;R.toneMappingExposure=1.0;
R.shadowMap.enabled=true;R.shadowMap.type=THREE.PCFShadowMap;R.setClearColor(0,0);
const scene=new THREE.Scene(),cam=new THREE.PerspectiveCamera(22,1,.5,40);
const GZ=-.62;
{ // soft boxes above, brand blue bouncing up from the table
  const e=new THREE.Scene(),b=(x,y,z,w,h,c,i)=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({color:new THREE.Color(c).multiplyScalar(i),side:2}));m.position.set(x,y,z);m.lookAt(0,0,0);e.add(m)};
  e.background=new THREE.Color(.34,.35,.40);
  b(-5,5,6,5,5,'#fff6ea',7);b(6,1,4,2,7,'#ffffff',2.6);b(0,0,-5,16,16,'#1A2EF2',.45);b(0,-7,3,9,2,'#ffe9cf',1.2);
  const p=new THREE.PMREMGenerator(R);scene.environment=p.fromScene(e,.035).texture;scene.environmentIntensity=.62;
}
const key=new THREE.DirectionalLight('#fff1dc',2.9);key.position.set(-2.6,3.6,4.6);key.castShadow=true;
key.shadow.mapSize.set(2048,2048);Object.assign(key.shadow.camera,{left:-2.4,right:2.4,top:2.4,bottom:-2.4,near:1,far:13});key.shadow.normalBias=.012;key.shadow.radius=5;scene.add(key);

/* ---------- cookie ---------- */
const raw=RAW,GEO={};
for(const m of META){let o=m.o;const pad=n=>n+(-n&3),take=(T,n)=>{const a=new T(raw,o,n);o+=n*T.BYTES_PER_ELEMENT;return a};
  const p=take(Int16Array,m.v*3),u=take(Int16Array,m.v*2),f=take(Uint16Array,m.f*3),n=take(Int8Array,m.v*3),a=take(Uint8Array,m.v*2);
  const P=new Float32Array(p.length);for(let i=0;i<P.length;i++)P[i]=p[i]/32767*m.s;
  const U=new Float32Array(u.length);for(let i=0;i<U.length;i++)U[i]=u[i]/65534+.5;
  const N=new Float32Array(n.length);for(let i=0;i<N.length;i++)N[i]=n[i]/127;
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(P,3));g.setAttribute('normal',new THREE.BufferAttribute(N,3));g.setAttribute('uv',new THREE.BufferAttribute(U,2));g.setAttribute('bake',new THREE.BufferAttribute(a,2,true));g.setIndex(new THREE.BufferAttribute(f,1));GEO[m.n]=g}
const PIV=-.06,RY=.03;GEO.L.translate(0,-PIV,0);GEO.R.translate(0,-PIV,0);
const TL=new THREE.TextureLoader(),tex=(s,srgb)=>{const t=TL.load(s,()=>dirty=true);t.flipY=false;t.anisotropy=8;if(srgb)t.colorSpace=THREE.SRGBColorSpace;return t};let dirty=true;
const dough=new THREE.MeshPhysicalMaterial({map:tex(TEXA,1),normalMap:tex(TEXN),roughness:.5,clearcoat:.30,clearcoatRoughness:.36});
// parts: 0 front crust, 1 back and flakes, 2 torn crust, 3 mash, 4 potato, 5 pea
dough.onBeforeCompile=s=>{
  s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute vec2 bake;varying vec2 vB;varying vec3 vO;').replace('#include <begin_vertex>','#include <begin_vertex>\nvB=bake;vO=position;');
  s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
varying vec2 vB;varying vec3 vO;uniform mat3 normalMatrix;float pt;float ao;
float h3(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float n3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
float is(float k){return step(k-.5,pt)*step(pt,k+.5);}`)
  .replace('#include <map_fragment>',`#include <map_fragment>
pt=vB.y*6.375;ao=vB.x;
float fa=n3(vO*30.),fb=n3(vO*85.),fc=n3(vO*190.);
vec3 torn=mix(vec3(.66,.38,.13),vec3(.93,.74,.42),smoothstep(.25,.75,fb*.6+fc*.4));
vec3 mash=mix(vec3(.42,.20,.025),vec3(.80,.50,.07),smoothstep(.2,.8,fa*.5+fb*.5));mash=mix(mash,vec3(.10,.15,.02),smoothstep(.74,.80,fb)*.8);mash=mix(mash,vec3(.16,.06,.01),smoothstep(.80,.84,fc)*.6);
vec3 spud=mix(vec3(.83,.55,.085),vec3(.93,.74,.24),fa*.6+fc*.4);spud=mix(spud,vec3(.35,.14,.02),smoothstep(.79,.83,fb)*.55);
vec3 pea=mix(vec3(.10,.30,.018),vec3(.24,.50,.045),fa);
diffuseColor.rgb=diffuseColor.rgb*(is(0.)+is(1.))+torn*is(2.)+mash*is(3.)+spud*is(4.)+pea*is(5.);
diffuseColor.rgb*=mix(vec3(.42,.20,.08),vec3(1.),smoothstep(.0,.9,ao));`)
  .replace('#include <roughnessmap_fragment>',`float roughnessFactor=roughness+.10*n3(vO*14.)*is(0.)-.16*is(5.)+.05*is(4.)+.3*is(2.);`)
  .replace('#include <normal_fragment_maps>',`if(pt<.5)normal=normalize(normalMatrix*(texture2D(normalMap,vNormalMapUv).xyz*2.-1.));
else{float e=.004,q=pt<1.5?.0:(pt<2.5?90.:(pt<3.5?62.:(pt<4.5?70.:0.)));if(q>0.){vec3 g=vec3(n3((vO+vec3(e,0,0))*q)-n3((vO-vec3(e,0,0))*q),n3((vO+vec3(0,e,0))*q)-n3((vO-vec3(0,e,0))*q),n3((vO+vec3(0,0,e))*q)-n3((vO-vec3(0,0,e))*q));normal=normalize(normal-normalMatrix*g*(pt>3.5?.28:.7));}}`)
  .replace('#include <clearcoat_normal_fragment_maps>','clearcoatNormal=normal;')
  .replace('#include <aomap_fragment>',`#include <aomap_fragment>
reflectedLight.indirectDiffuse*=mix(.5,1.,ao);reflectedLight.indirectSpecular*=ao*ao;reflectedLight.directSpecular*=mix(.3,1.,ao);
reflectedLight.indirectDiffuse+=diffuseColor.rgb*vec3(.09,.05,.015);`);
};
const mk=(g,m)=>{const o=new THREE.Mesh(g,m);o.castShadow=o.receiveShadow=true;scene.add(o);return o};
class Half{constructor(g,s){this.m=mk(g,dough);this.s=s;this.p=new THREE.Vector3();this.v=new THREE.Vector3();this.r=new THREE.Vector3();this.w=new THREE.Vector3();this.tp=new THREE.Vector3();this.tr=new THREE.Vector3()}
  step(dt,k,z){for(const[a,b,t]of[[this.p,this.v,this.tp],[this.r,this.w,this.tr]])for(const c of'xyz'){b[c]+=((t[c]-a[c])*k*k-2*z*k*b[c])*dt;a[c]+=b[c]*dt}
    this.m.position.copy(this.p);this.m.rotation.set(this.r.x,this.r.y,this.r.z,'ZYX')}}
const A=new Half(GEO.L,-1),B=new Half(GEO.R,1),H=[A,B];

/* ---------- crumbs ---------- */
let seed=5,FL=-.62;const rnd=(a=0,b=1)=>{seed=(seed*16807)%2147483647;return a+(b-a)*seed/2147483647};
const crumbs=[];
for(let i=0;i<78;i++){const big=i<7,pea=i>=7&&i<13,sp=i>=13&&i<18,m=mk(GEO[pea?'pea':sp?'spud':'s'+(i%5)],dough);m.visible=false;m.receiveShadow=pea||sp;crumbs.push({m,big,sc:big?rnd(.75,1.25):pea?rnd(.9,1.1):sp?rnd(.6,1):rnd(.1,.34)*(i%4?1:1.5),r:pea?.042:sp?.036:0,p:m.position,v:new THREE.Vector3(),w:new THREE.Vector3(),on:0})}
function shed(c,x,y,z,pow){c.on=1;c.m.visible=true;c.m.scale.setScalar(c.sc);c.p.set(x,y,z);const a=rnd(0,6.283),q=pow*(.25+.9*rnd()**1.6)*(c.big?.75:1);c.v.set(Math.cos(a)*q*(c.big?1.9:1.3),Math.sin(a)*q*(Math.sin(a)<0?.62:.85)*(c.big?1.15:1),rnd(.2,1.5)*pow*.6);c.w.set(rnd(-9,9),rnd(-9,9),rnd(-9,9));c.m.rotation.set(rnd(0,6),rnd(0,6),rnd(0,6))}
function stepCrumbs(dt){for(const c of crumbs)if(c.on===1){c.v.z-=5.5*dt;c.p.addScaledVector(c.v,dt);if(c.p.y<FL)c.v.y+=(FL-c.p.y)*60*dt;const top=Hh*.40/ppuT+cyT/ppuT;if(c.p.y>top)c.v.y-=(c.p.y-top)*60*dt;const d=Math.exp(-dt*1.1);c.v.x*=d;c.v.y*=d;c.m.rotation.x+=c.w.x*dt;c.m.rotation.y+=c.w.y*dt;c.m.rotation.z+=c.w.z*dt;
    const fl=GZ+(c.r||(c.big?.05:.03)*c.sc+.01);if(c.p.z<fl){c.p.z=fl;if(c.v.z<-.5){c.v.z*=-.22;c.v.x*=.5;c.v.y*=.5;c.w.multiplyScalar(.35)}else{c.v.multiplyScalar(Math.exp(-dt*14));c.w.multiplyScalar(Math.exp(-dt*18));c.v.z=0;
      c.m.rotation.x+=(Math.round(c.m.rotation.x/Math.PI)*Math.PI-c.m.rotation.x)*Math.min(1,dt*9);c.m.rotation.y+=(Math.round(c.m.rotation.y/Math.PI)*Math.PI-c.m.rotation.y)*Math.min(1,dt*9);if(c.v.lengthSq()<1e-5)c.on=2}}}}

/* ---------- the slip ---------- */
const NS=72,slipG=new THREE.PlaneGeometry(1,1,NS,1),tc=document.createElement('canvas'),tx=new THREE.CanvasTexture(tc);tx.colorSpace=THREE.SRGBColorSpace;tx.anisotropy=8;
const paper=new THREE.MeshStandardMaterial({map:tx,roughness:.92,side:2,envMapIntensity:1.25});const slip=mk(slipG,paper);slip.visible=false;slip.frustumCulled=false;
let SW=1.9,SH=.36;
function write(){const[txt]=SLIPS[turn%SLIPS.length],S=small?820:1000;tc.width=Math.round(SW*S);tc.height=Math.round(SH*S);const g=tc.getContext('2d'),w=tc.width,h=tc.height;
  g.fillStyle='#fdfcf8';g.fillRect(0,0,w,h);
  g.globalAlpha=.035;for(let i=0;i<2600;i++){g.fillStyle=i%2?'#7a6a50':'#fff';g.fillRect(Math.random()*w,Math.random()*h,1+Math.random()*9,1)}g.globalAlpha=1;
  g.fillStyle='#1A2EF2';g.textAlign='center';g.textBaseline='alphabetic';
  const big=txt||'404: chutney not found',fam='"Neue Haas Display","Helvetica Neue",Arial,sans-serif',mx=w-(small?.50:.52)*S;let fs=(small?.118:.094)*S,lines;const lim=small?4:2;
  for(;;fs*=.95){g.font=`500 ${fs}px ${fam}`;g.letterSpacing=-fs*.025+'px';lines=[];let l='';for(const q of big.split(' ')){const t=l?l+' '+q:q;if(g.measureText(t).width>mx&&l){lines.push(l);l=q}else l=t}lines.push(l);if(lines.length<=lim&&lines.length*fs*1.08+S*.1<h*.84&&lines.every(t=>g.measureText(t).width<=mx))break;if(fs<20)break}
  if(lines.length===2){const ws=big.split(' ');let b=1e9;for(let i=1;i<ws.length;i++){const a=ws.slice(0,i).join(' '),c=ws.slice(i).join(' '),m=Math.max(g.measureText(a).width,g.measureText(c).width);if(m<b&&m<=mx){b=m;lines=[a,c]}}}
  const lh=fs*1.08,sm=(small?.054:.043)*S,tot=lines.length*lh+(txt?sm*2.1:0);let y=(h-tot)/2+fs*.80;for(const l of lines){g.fillText(l,w/2,y);y+=lh}
  if(txt){g.font=`400 ${sm}px "Tronica Mono",ui-monospace,monospace`;g.letterSpacing=sm*.1+'px';g.fillText('TOKEN NO. 404',w/2,y+sm*.55)}
  tx.dispose();tx.needsUpdate=true}
function bend(){ // the strip keeps its length: when the halves are close it arches, when they part it pulls flat
  const la=A.m.localToWorld(tmp.set(-.25,0,.0)).clone(),lb=B.m.localToWorld(tmp2.set(.25,0,.0)).clone(),d=Math.min(la.distanceTo(lb),SW*.992),p=slipG.attributes.position,q=d/SW;
  let amp=0;{let lo=0,hi=SW;for(let i=0;i<16;i++){amp=(lo+hi)/2;let L=0,px=0,pz=0;for(let k=1;k<=24;k++){const x=k/24*d,z=amp*Math.sin(Math.PI*k/24);L+=Math.hypot(x-px,z-pz);px=x;pz=z}L>SW?hi=amp:lo=amp}}
  const ang=Math.atan2(lb.y-la.y,lb.x-la.x),tw=(1-q)*1.1+.03;
  for(let i=0;i<=NS;i++){const s=i/NS,x=la.x+(lb.x-la.x)*s,y=la.y+(lb.y-la.y)*s,z=la.z+(lb.z-la.z)*s+amp*Math.sin(Math.PI*s)+.018*Math.sin(s*9.4+1)*Math.sin(Math.PI*s),t=ang+tw*Math.sin(s*6.283)*.5,lean=.10*Math.cos(s*7)*Math.sin(Math.PI*s);
    for(const e of[0,1]){const k=e*(NS+1)+i,o=(e?-.5:.5)*SH;p.setXYZ(k,x-Math.sin(t)*o,y+Math.cos(t)*o,z+o*lean)}}
  p.needsUpdate=true;slipG.computeVertexNormals()}
const tmp=new THREE.Vector3(),tmp2=new THREE.Vector3();

/* ---------- soft shadow on the table ---------- */
const SR=512,rt=()=>new THREE.WebGLRenderTarget(SR,SR,{depthBuffer:false,type:THREE.HalfFloatType}),r0=rt(),r1=rt(),r2=rt(),SX=4.2;
const sil=new THREE.ShaderMaterial({uniforms:{e:{value:SX},gz:{value:GZ}},side:2,depthTest:false,depthWrite:false,blending:THREE.CustomBlending,blendEquation:THREE.MaxEquation,blendSrc:THREE.OneFactor,blendDst:THREE.OneFactor,
  vertexShader:`uniform float e,gz;varying float h;void main(){vec4 w=modelMatrix*vec4(position,1.);h=w.z-gz;w.xy+=h*vec2(.30,-.42);gl_Position=vec4(w.xy/e,0.,1.);}`,
  fragmentShader:`varying float h;void main(){float k=smoothstep(.02,.34,h);gl_FragColor=vec4(1.-k,k,0.,1.);}`});
const quad=new THREE.Mesh(new THREE.PlaneGeometry(2,2)),qs=new THREE.Scene();qs.add(quad);const qc=new THREE.Camera();quad.frustumCulled=false;
const blur=new THREE.ShaderMaterial({uniforms:{t:{value:null},d:{value:new THREE.Vector2()}},depthTest:false,vertexShader:`varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}`,
  fragmentShader:`varying vec2 u;uniform sampler2D t;uniform vec2 d;void main(){vec2 c=vec2(0.),W=vec2(0.);for(int i=-16;i<=16;i++){float x=float(i)/16.;vec2 w=exp(-x*x*vec2(3.2));c.x+=w.x*texture2D(t,u+d*x*.010).r;c.y+=w.y*texture2D(t,u+d*x*.062).g;W+=w;}gl_FragColor=vec4(c/W,0.,1.);}`});
const ground=new THREE.Mesh(new THREE.PlaneGeometry(SX*2,SX*2),new THREE.ShaderMaterial({uniforms:{t:{value:r1.texture}},transparent:true,depthWrite:false,vertexShader:`varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`varying vec2 u;uniform sampler2D t;void main(){vec2 s=texture2D(t,u).rg;gl_FragColor=vec4(.010,.018,.20,min(.72,s.r*.62+s.g*.60));}`}));
ground.position.z=GZ;ground.renderOrder=-1;scene.add(ground);
function shadow(){ground.visible=false;scene.overrideMaterial=sil;const am=R.shadowMap.autoUpdate;R.shadowMap.autoUpdate=false;const tm=R.toneMapping;R.toneMapping=0;const env=scene.environment;
  R.setRenderTarget(r0);R.clear();R.render(scene,cam);scene.overrideMaterial=null;quad.material=blur;
  blur.uniforms.t.value=r0.texture;blur.uniforms.d.value.set(1,0);R.setRenderTarget(r2);R.render(qs,qc);blur.uniforms.t.value=r2.texture;blur.uniforms.d.value.set(0,1);R.setRenderTarget(r1);R.render(qs,qc);
  R.setRenderTarget(null);R.toneMapping=tm;R.shadowMap.autoUpdate=am;ground.visible=true}

/* ---------- layout ---------- */
let W,Hh,small,ppu=300,ppuT=300,cy=0,cyT=0;const f4=[$('#f1'),$('#f2')];let fx=[0,0],fv=[0,0];
function size(){W=innerWidth;Hh=innerHeight;small=W/Hh<.85;R.setPixelRatio(Math.min(devicePixelRatio||1,2));R.setSize(W,Hh,false);cam.aspect=W/Hh;
  SW=small?1.72:2.34;SH=small?.60:.37;if(opened)write();aim();ppu=ppuT;cy=cyT;dirty=true}
function aim(){const cap=small?W*.31:Math.min(W*.255,Hh*.44);ppuT=opened?(small?W/2.02:Math.min(W/3.75,Hh/2.35)):cap/1.07;cyT=small?Hh*-.045:Hh*-.035;
  const fs=cap/.714;for(const e of f4)e.style.fontSize=fs+'px'}
const four=()=>{const cap=small?W*.31:Math.min(W*.255,Hh*.44),gap=cap*(small?1.0:1.03);return gap};
const place=()=>{const D=Hh/(2*Math.tan(cam.fov*Math.PI/360)*ppu);cam.position.set(0,cy/ppu,D);cam.lookAt(0,cy/ppu,0);cam.near=D*.4;cam.far=D*2;cam.updateProjectionMatrix()};

/* ---------- state ---------- */
const YO=.44;let opened=false,t=0,tOpen=-9,tIn=0,drag=null,pull=0,ticked=0,mx=0,my=0,sx=0,sy=0;
const say=$('#say'),go=$('#go'),again=$('#again'),pre=$('#pre'),post=$('#post');
function enter(){opened=false;tIn=t;slip.visible=false;ticked=0;pull=0;drag=null;for(const c of crumbs){c.on=0;c.m.visible=false}
  for(const h of H){h.p.set(0,RY,calm?0:2.6);h.v.set(0,0,0);h.r.set(calm?0:-.9,calm?0:.5,calm?0:.55);h.w.set(0,0,0)}aim();
  document.body.classList.remove('open')}
function crack(k){ // small warnings while it is still holding
  while(ticked<k){ticked++;click(.25);for(let i=0;i<3;i++){const c=crumbs.find(c=>!c.on&&!c.big);if(c)shed(c,A.p.x+rnd(-.05,.05),rnd(-.15,.3),.2,.35)}}}
function snap(dir=0){if(opened)return;opened=true;tOpen=t;aim();write();slip.visible=true;sndSnap();
  A.v.x-=3.2;B.v.x+=3.2;A.v.z+=1;B.v.z+=.8;A.w.y-=1.5;B.w.y+=1.5;A.w.z+=.8;B.w.z-=.8;
  for(const c of crumbs)if(!c.on)shed(c,rnd(-.07,.07),rnd(-.12,.3),rnd(-.1,.35),c.big?1.5:2.0);
  const[txt,to]=SLIPS[turn%SLIPS.length];say.textContent=(txt||'404: chutney not found.')+(txt?' Token number 404.':'');go.textContent=label(to);go.href=to===CAL?CAL:SITE+to;
  document.body.classList.add('open');if(document.activeElement===cv)setTimeout(()=>go.focus({preventScroll:true}),calm?0:900)}
again.onclick=()=>{turn++;say.textContent='';enter();cv.focus({preventScroll:true})};
const wx=e=>(e.clientX-W/2)/ppu;
cv.addEventListener('pointerdown',e=>{const x=wx(e),y=-(e.clientY-Hh/2)/ppu+cy/ppu;
  if(opened){const h=x<0?A:B;if(Math.hypot(x-h.p.x-h.s*.25,y-h.p.y+.2)<.75)drag={h,x,y,x0:x,t}}
  else if(Math.hypot(x,y)<.85)drag={h:x<0?A:B,x,y,x0:x,t,pre:1};else return;
  if(drag)try{cv.setPointerCapture(e.pointerId)}catch{}});
addEventListener('pointermove',e=>{mx=e.clientX/W*2-1;my=e.clientY/Hh*2-1;if(drag){drag.x=wx(e);drag.y=-(e.clientY-Hh/2)/ppu+cy/ppu}
  else if(!opened)cv.style.cursor=Math.hypot(wx(e),(e.clientY-Hh/2+cy*-1)/ppu)<.85?'grab':''});
const up=()=>{if(!drag)return;const d=drag;drag=null;if(d.pre&&!opened&&Math.abs(d.x-d.x0)<.04&&t-d.t<.35){tap=t}};
let tap=-9;addEventListener('pointerup',up);addEventListener('pointercancel',()=>drag=null);
cv.addEventListener('keydown',e=>{if((e.key==='Enter'||e.key===' ')&&!opened){e.preventDefault();tap=t}});

/* ---------- sound ---------- */
let ac=null,mute=false;const sb=$('#snd');sb.onclick=()=>{mute=!mute;sb.textContent=mute?'Sound off':'Sound on';sb.setAttribute('aria-pressed',String(!mute))};
function click(g,f=3200,q=1.6,at=0,len=.03){if(mute||FILM)return;try{ac??=new AudioContext();if(ac.state==='suspended')ac.resume();const n=Math.floor(ac.sampleRate*len),b=ac.createBuffer(1,n,ac.sampleRate),d=b.getChannelData(0);for(let i=0;i<n;i++)d[i]=(Math.random()*2-1)*Math.exp(-i/n*7);const s=ac.createBufferSource();s.buffer=b;const fl=ac.createBiquadFilter();fl.type='bandpass';fl.frequency.value=f;fl.Q.value=q;const v=ac.createGain();v.gain.value=g;s.connect(fl).connect(v).connect(ac.destination);s.start(ac.currentTime+at)}catch{}}
function sndSnap(){click(1.1,1500,.7,0,.07);click(.9,3600,.9,.004,.04);click(.5,700,1,.0,.09);for(let i=0;i<9;i++)click(.1+Math.random()*.16,2600+Math.random()*4200,3,.03+Math.random()**1.5*.38,.018)}

/* ---------- step ---------- */
function step(dt){t+=dt;const on=t-tIn;
  sx+=(mx-sx)*Math.min(1,dt*5);sy+=(my-sy)*Math.min(1,dt*5);
  ppu+=(ppuT-ppu)*Math.min(1,dt*4.2);cy+=(cyT-cy)*Math.min(1,dt*4);
  if(!opened){
    let want=0,bias=0;
    if(drag){const dx=drag.x-drag.x0;want=Math.min(1,Math.abs(dx)/.42);bias=Math.sign(dx)*Math.min(.16,Math.abs(dx)*.3)}
    if(t-tap<.6&&t-tap>=0)want=Math.min(1,(t-tap)/(calm?.05:.34));
    else if(!calm&&!drag&&on>3.2){const c=(on-3.2)%4.6;if(c<.7)want=.30*Math.sin(c/.7*Math.PI)}
    pull+=(want-pull)*Math.min(1,dt*(want>pull?22:10));
    if(drag||t-tap<.6){if(pull>.45)crack(1);if(pull>.75)crack(2)}
    const o=pull*pull*.03+pull*.012,a=pull*.085,sw=calm?0:1;
    for(const h of H){h.tp.set(h.s*o+bias*.5,RY,Math.sin(t*1.1)*.018*sw);h.tr.set(.10+sy*.20*sw,sx*.34*sw,h.s*a+Math.sin(t*.7)*.018*sw)}
    const k=on<1.2?7.5:16;for(const h of H)h.step(dt,k,on<1.2?.82:1);
    if(pull>.965&&(drag||t-tap<.6))snap();
  }else{
    const u=t-tOpen,sp=SW/2-.20;
    for(const h of H){let px=h.s*sp,py=(small?.10:.12)-h.s*(small?.02:.035),rz=-h.s*(small?.10:.14);
      if(drag&&drag.h===h){px+=(drag.x-drag.x0)*.5;py+=(drag.y-0)*.18;rz+=(drag.x-drag.x0)*.5}
      h.tp.set(px,py,.04+Math.sin(t*.9+h.s)*.012*(calm?0:1));h.tr.set(.06+sy*.10,sx*.14+h.s*YO,rz+Math.sin(t*.6+h.s*2)*.012*(calm?0:1));h.step(dt,calm?30:u<.9?7.2:9,calm?1:.86)}
  }
  stepCrumbs(dt);
  for(const o of[A.m,B.m])o.updateMatrixWorld();if(slip.visible)bend();
  // the two 4s are shoved aside by the halves
  const g=four();for(const i of[0,1]){const s=i?1:-1,tx=opened?(small?W*.30:Math.min(W*.5-g*.42,g*1.62)):g+Math.abs(pull)*6,k=opened?7:11;fv[i]+=((tx-fx[i])*k*k-2*.9*k*fv[i])*dt;fx[i]+=fv[i]*dt;const r=opened?s*Math.min(1,(t-tOpen)*2.2)*(small?9:7):0;ang[i]+=(r-ang[i])*Math.min(1,dt*6);
    f4[i].style.transform=`translate(-50%,-50%) translate(${s*fx[i]}px,${cy*1+(opened&&small?s*lift:0)}px) rotate(${ang[i]}deg)`}
  lift+=((opened&&small?Math.max(0,Math.min(Hh*.27,Hh/2+cyT-84-W*.19,Hh/2-cyT-176-W*.19)):0)-lift)*Math.min(1,dt*4);
}
const ang=[0,0];let lift=0;
function draw(){place();shadow();R.render(scene,cam)}
size();addEventListener('resize',size);enter();fx=[four(),four()];
window.__c={step,draw,snap,enter,get t(){return t},next(){again.onclick()},set m(v){[mx,my]=v},drag(v){drag=v?{h:v.s<0?A:B,x:v.x,y:v.y||0,x0:v.x0,t,pre:!opened}:null},get ppu(){return ppu},R};
const ready=Promise.all([document.fonts.load('500 40px "Neue Haas Display"'),document.fonts.load('400 20px "Tronica Mono"')]);
ready.then(()=>{document.body.classList.add('ready');if(opened)write()});
if(!FILM){let last=performance.now(),slow=0,pr=Math.min(devicePixelRatio||1,2);const loop=n=>{const ms=n-last;slow=ms<250?slow*.95+ms*.05:slow;if(slow>26&&pr>.75&&t>1){pr=Math.max(.75,pr*.75);R.setPixelRatio(pr);R.setSize(W,Hh,false);slow=12}let dt=Math.min(.05,ms/1000);last=n;const k=Math.max(1,Math.ceil(dt/.009));for(let i=0;i<k;i++)step(dt/k);draw();requestAnimationFrame(loop)};requestAnimationFrame(loop)}
