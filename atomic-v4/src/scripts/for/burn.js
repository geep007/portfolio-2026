// A sheet of laser burn paper with the real Sun behind it. Every mark is computed from a few shots and their age.
const WM = ['M50,46H100V146H50A50,50 0 0 1 50,46ZM44,96a6,6 0 1 0 12,0a6,6 0 1 0 -12,0Z','M108,46H158A50,50 0 0 1 208,96V146H164V96A6,6 0 0 0 152,96V146H108Z','M216,46H260V96A6,6 0 0 0 272,96V46H316V146H266A50,50 0 0 1 216,96Z','M324,0H362V46H374A50,50 0 0 1 374,146H324ZM362,96a12,12 0 1 0 24,0a12,12 0 1 0 -24,0Z','M482,46H532V146H482A50,50 0 0 1 482,46ZM460,96a22,22 0 1 0 44,0a22,22 0 1 0 -44,0Z','M540,0H578V146H540Z'];
const VS = `#version 300 es
in vec2 a;void main(){gl_Position=vec4(a,0.,1.);}`;
const LIB = `#version 300 es
precision highp float;out vec4 o;uniform vec2 R;
float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p,int k){float s=0.,a=.5;mat2 m=mat2(1.6,1.2,-1.2,1.6);for(int i=0;i<8;i++){if(i>=k)break;s+=a*n(p);p=m*p+7.3;a*=.5;}return s;}
vec2 uv(){return (gl_FragCoord.xy-.5*R)/min(R.x,R.y);}`;
// R: shape of the burn. G: fine tooth. B: paper. A: where the sheet gives way last.
const FIELD = LIB + `void main(){vec2 p=uv();
 vec2 w=vec2(fbm(p*3.,4),fbm(p*3.+9.,4));
 float shape=fbm(p*7.+w*1.6,7),tooth=fbm(p*46.,5);
 vec2 q=p*rot();float fib=0.;
 for(int i=0;i<4;i++){float a=float(i)*.83+.3;vec2 e=mat2(cos(a),-sin(a),sin(a),cos(a))*p;e+=.03*vec2(n(p*6.+a),n(p*6.-a));fib+=smoothstep(.72,1.,n(vec2(e.x*22.,e.y*420.)+a*50.))*.5;}
 float cloud=fbm(p*5.+3.,6);
 o=vec4(shape,tooth,cloud*.5+fib*.13+tooth*.3,fbm(p*2.3+40.+w*.9,7));}`.replace('p*rot()','p');
const MAIN = LIB + `
uniform sampler2D F,S,W;uniform vec4 K[3];uniform float T,ALL,CH,FL,SH,SUNA,HEAT,SR,WORD;uniform vec2 SC;uniform vec2 AIM,PAR,FP;uniform vec4 WB;
vec4 fld(vec2 p){return texture(F,(p*min(R.x,R.y)+.5*R)/R);}
float dist(vec2 p,out float age){vec4 f=fld(p);float d=9.;age=99.;
 float a=atan(p.y,p.x);
 for(int i=0;i<3;i++){if(K[i].w<=0.)continue;vec2 c=K[i].xy;float g=K[i].z,r=K[i].w;
  float k=r*(1.-exp(-g*3.4))*(.9+.16*(1.-exp(-g*.35)));
  float e=length((p-c)*vec2(1.04,.97))-k+(f.r-.48)*(.03+r*.95)*smoothstep(0.,.35,g)+(f.g-.48)*.012;
  if(e<d){d=e;age=g;}}
 if(ALL>0.){float e=d*.55+(f.a-.5)*.9-ALL*1.9+.02+(f.g-.48)*.012;d=min(d,e);age=min(age,.9);}
 if(WORD>0.){vec2 b=(p-WB.xy)/WB.zw;vec2 q=clamp(b,-.495,.495);float s=(texture(W,q+.5).r-.5)*.24*WB.z-length((b-q)*WB.zw);
  float e=-s+.0045+(1.-WORD)*.06+(f.r-.5)*.007+(f.g-.48)*.0055;e+=max(e-.03,0.)*3.5;if(e<d){d=e;age=.9;}}
 return d;}
vec3 sun(vec2 p){vec2 q=p-PAR*.05-SC;vec2 t=q/SR*.392;
 float l=length(q)/SR;
 vec2 wob=vec2(n(q*26.+T*.35),n(q*26.-T*.3+5.))-.5;
 vec3 c=texture(S,clamp(t+.5+wob*.0016,0.,1.)).rgb;
 float y=max(c.r*.62+c.g*.55+c.b*.3,0.);
 // one warm ramp: coal, orange, gold, white
 c=mix(vec3(.055,.008,.002),vec3(.86,.15,.015),smoothstep(.06,.52,y));c=mix(c,vec3(1.,.55,.10),smoothstep(.45,.86,y));c=mix(c,vec3(1.,.95,.78),smoothstep(.82,1.25,y));
 float ed=smoothstep(.5,.40,max(abs(t.x),abs(t.y)));c=mix(vec3(.043,.024,.018),c,ed*mix(1.,smoothstep(.02,.16,y),step(1.02,l)));
 c+=vec3(1.,.30,.05)*.20*exp(-max(l-1.,0.)*6.)*smoothstep(.98,1.02,l);
 return c*SUNA;}
void main(){vec2 p=uv();p.y-=SH*(R.y/min(R.x,R.y));
 vec3 sn=sun(uv());
 if(p.y<-.5*R.y/min(R.x,R.y)&&SH>0.){o=vec4(sn,1.);return;}
 vec4 f=fld(p);float age,a2;float d=dist(p,age);
 float e=.0016;vec2 g=vec2(dist(p+vec2(e,0),a2)-d,dist(p+vec2(0,e),a2)-d)/e;g/=max(length(g),.35);
 float d2=dist(p+PAR*.010+vec2(.0015,-.003),a2);
 // the sheet
 float px=fld(p+vec2(.0012,.0012)).b-fld(p-vec2(.0012,.0012)).b;
 vec3 pap=vec3(.925,.925,.895)*(1.-.10*(.62-f.b))-px*.16;
 pap*=.985+.03*fld(p*.5).a;
 
 // heat: brown first, then char
 float br=exp(-max(d,0.)/(.018+.05*f.r));float far=exp(-max(d,0.)/.15);
 vec3 c=mix(pap,pap*vec3(.80,.60,.36),far*.55*HEAT);
 c=mix(c,vec3(.33,.17,.07)*(.6+.8*f.b),smoothstep(.12,.85,br));
 float d0=clamp(length(vec2(K[2].w,ALL))*4.,0.,1.);float ch=1.-smoothstep(.001,(.012+.034*f.r)*mix(min(1.,.45+d0),.30,step(.001,WORD)),d+(f.g-.5)*.008);
 vec3 cr=vec3(.035,.028,.025)*(.5+1.6*f.g);
 // the lip curls up and catches light
 float lip=exp(-max(d,0.)/.010);float li=dot(-g,normalize(vec2(-.5,.85)));
 cr+=vec3(.20,.17,.15)*pow(max(li,0.),3.)*lip*(.4+f.g);
 c=mix(c,cr,ch);c*=1.-.22*lip*max(-li,0.);
 // sunlight coming through the thin sheet
 float open=SUNA*HEAT;c+=vec3(1.,.42,.10)*pap*far*far*.22*open*(1.-ch)*(.5+f.b);
 // ember: a thin live line that eats the edge
 float live=exp(-max(age-.25,0.)*.55);float fl=n(p*38.+vec2(T*.9,-T*.7))*.6+n(p*120.-T*1.7)*.4;
 float em=(1.-smoothstep(0.,.0045+.004*fl,abs(d-.0016)))*smoothstep(.62-.42*live,.95-.25*live,fl+.15*live);
 float em2=exp(-abs(d)/.011)*smoothstep(.35,.9,fl)*live;
 vec3 emb=vec3(1.,.30,.05)*em2*.55+mix(vec3(1.,.22,.03),vec3(1.,.78,.36),em*fl)*em*1.5;
 // the hole
 float aa=1.5/min(R.x,R.y);float hole=1.-smoothstep(-aa,aa,d);
 float wall=hole*smoothstep(-aa,aa,d2);
 float big=max(max(K[0].w,K[1].w),K[2].w)+ALL+WORD;float gain=1.+2.6*(1.-smoothstep(.02,.24,big))+1.3*WORD+1.6*exp(-age*1.1)*(1.-ALL)*(1.-WORD);vec3 in_=mix(gain>1.001?mix(sn,1.-exp(-sn*gain*1.3),min(1.,(gain-1.)*2.)):sn,vec3(.05,.03,.02)+vec3(1.,.35,.08)*.16,wall);
 c=mix(c,in_,hole);c+=emb*HEAT;
 // glare of the sun spilling over the edge
 c+=vec3(1.,.50,.18)*.16*open*exp(-abs(d)/.03)*(1.-hole*.6);
 // charging: light gathers on one point. firing: one flash
 c=mix(c,vec3(1.)-exp(-c*1.25),smoothstep(.75,1.5,max(c.r,c.g))*hole);
 float r=length(p-AIM);vec3 li2=vec3(1.,.93,.74)*CH*CH*(1.6*exp(-r*r/(.00003+.0005*CH))+.30*exp(-r/.05)+.06*exp(-r/.22));
 float rr=length(p-FP);li2+=vec3(1.,.92,.74)*FL*(2.6*exp(-rr*rr/.02)+1.1*exp(-rr/.25)+.2);
 c=1.-(1.-min(c,1.))*exp(-li2*1.6);
 c+=(h(gl_FragCoord.xy+fract(T)*61.)-.5)*.022;
 o=vec4(c,1.);}`;
const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),ss=(a,b,x)=>{x=clamp((x-a)/(b-a));return x*x*(3-2*x)};
export function createBurn(cv,{sun,name,dpr=Math.min(devicePixelRatio||1,1.6)}={}){
 const gl=cv.getContext('webgl2',{antialias:false,alpha:false});if(!gl)return null;
 gl.getExtension('EXT_color_buffer_float');gl.getExtension('EXT_color_buffer_half_float');const hf=!!gl.getExtension('EXT_color_buffer_float')||!!gl.getExtension('EXT_color_buffer_half_float');
 const mk=f=>{const P=gl.createProgram();for(const[t,s]of[[gl.VERTEX_SHADER,VS],[gl.FRAGMENT_SHADER,f]]){const x=gl.createShader(t);gl.shaderSource(x,s);gl.compileShader(x);if(!gl.getShaderParameter(x,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(x));gl.attachShader(P,x)}gl.bindAttribLocation(P,0,'a');gl.linkProgram(P);const u={};for(let i=0;i<gl.getProgramParameter(P,gl.ACTIVE_UNIFORMS);i++){const n=gl.getActiveUniform(P,i).name.replace('[0]','');u[n]=gl.getUniformLocation(P,n)}return{P,u}};
 const pf=mk(FIELD),pm=mk(MAIN);
 gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);
 const tex=(fl=gl.LINEAR)=>{const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);for(const k of[gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,k,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,fl);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,fl);return t};
 const F=tex();for(const k of[gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,k,gl.MIRRORED_REPEAT);const S=tex(),W=tex(),fb=gl.createFramebuffer();
 gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);
 // distance to the edge of the name, 0.5 on the edge, 0.12 box widths each way
 gl.bindTexture(gl.TEXTURE_2D,W);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array([0,0,0,255]));let named=0;
 gl.bindTexture(gl.TEXTURE_2D,S);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array([150,45,8,255]));
 const up=()=>{if(name&&!named&&name.complete&&name.naturalWidth){named=1;gl.bindTexture(gl.TEXTURE_2D,W);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,name)}const src=sun.el,ok=src&&(src.readyState===undefined?src.complete&&src.naturalWidth:src.readyState>=2);if(ok){gl.bindTexture(gl.TEXTURE_2D,S);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,src)}};
 let Wd=0,Hd=0;
 const size=()=>{const w=Math.round(cv.clientWidth*dpr),h=Math.round(cv.clientHeight*dpr);if(w===Wd&&h===Hd||!w)return;Wd=cv.width=w;Hd=cv.height=h;
  gl.bindTexture(gl.TEXTURE_2D,F);hf?gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA16F,w,h,0,gl.RGBA,gl.HALF_FLOAT,null):gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
  gl.bindFramebuffer(gl.FRAMEBUFFER,fb);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,F,0);gl.viewport(0,0,w,h);gl.useProgram(pf.P);gl.uniform2f(pf.u.R,w,h);gl.drawArrays(gl.TRIANGLES,0,3);gl.bindFramebuffer(gl.FRAMEBUFFER,null)};
 // s: {t, shots:[{x,y,r,age}], all, charge, aim:[x,y], flash, flashAt:[x,y], slide, sun, par:[x,y], word}
 return{draw(s){size();up();const u=pm.u,m=Math.min(Wd,Hd);gl.viewport(0,0,Wd,Hd);gl.useProgram(pm.P);
  [F,S,W].forEach((t,i)=>{gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,t)});gl.activeTexture(gl.TEXTURE0);gl.uniform1i(u.F,0);gl.uniform1i(u.S,1);gl.uniform1i(u.W,2);
  gl.uniform2f(u.R,Wd,Hd);const k=new Float32Array(12);(s.shots||[]).slice(0,3).forEach((q,i)=>k.set([q.x,q.y,q.age,q.age>=0?q.r:0],i*4));gl.uniform4fv(u.K,k);
  const f=(n,v)=>u[n]&&gl.uniform1f(u[n],v),v2=(n,v)=>u[n]&&gl.uniform2f(u[n],v[0],v[1]);
  f('T',s.t%600);f('ALL',s.all||0);f('CH',s.charge||0);f('FL',s.flash||0);f('SH',s.slide||0);f('SUNA',s.sun??1);f('HEAT',s.heat??1);f('SR',s.sunR??.62);f('WORD',s.word||0);
  v2('AIM',s.aim||[0,0]);v2('FP',s.flashAt||[0,0]);v2("PAR",s.par||[0,0]);v2("SC",s.sunC||[0,0]);const ww=s.wordW||.9;gl.uniform4f(u.WB,0,s.wordY||0,ww,ww/2);
  gl.drawArrays(gl.TRIANGLES,0,3)},size:()=>[Wd,Hd]}}
export {WM,clamp,ss};
