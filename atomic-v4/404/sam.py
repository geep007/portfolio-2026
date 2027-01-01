# A samosa as two height sheets (front and back) over a triangle, split by a ragged line, filled with potato and peas.
import numpy as np, json
from PIL import Image
from scipy.spatial import cKDTree, Delaunay
from scipy.ndimage import gaussian_filter, map_coordinates
from matplotlib.path import Path
rng=np.random.default_rng(11)
E=.75; S=2048                      # texture covers [-E,E]^2
ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
A,BL,BR=np.array([.02,.64]),np.array([-.68,-.42]),np.array([.66,-.45])
def side(p,q,n,bulge,seed,conc=0):
    t=np.linspace(0,1,n);d=q-p;nn=np.array([d[1],-d[0]])/np.hypot(*d)
    R=np.random.default_rng(seed);w=sum(a*np.sin(t*f+R.uniform(0,6))for f,a in((9,.006),(19,.0045),(37,.0025)))*np.sin(np.pi*t)**.5
    return p+d*t[:,None]+nn*(w-bulge(t))[:,None]
n=1500
up=lambda t:.046*np.sin(np.pi*t**1.25)-.014*np.exp(-((t-.13)/.10)**2)-.035*np.exp(-((t-.93)/.06)**2)
L=side(A,BL,n,lambda t:-up(t),1); Bt=side(BL,BR,n,lambda t:-(.085*np.sin(np.pi*t)),2); Rr=side(BR,A,n,lambda t:-up(1-t),3)
def rnd(P,sig=34):
    k=np.arange(len(P));return np.c_[gaussian_filter(P[:,0],sig,mode='wrap'),gaussian_filter(P[:,1],sig,mode='wrap')]
loop=rnd(np.vstack([L[:-1],Bt[:-1],Rr[:-1]]));m=n-1
if loop[:,1][np.argmin(loop[:,0])]==0:pass
area=np.sum(loop[:,0]*np.roll(loop[:,1],-1)-np.roll(loop[:,0],-1)*loop[:,1]);print('ccw',area>0)
g=((np.arange(S)+.5)/S*2-1)*E;X,Y=np.meshgrid(g,g)
sub=4;gs=((np.arange(S//sub)+.5)/(S//sub)*2-1)*E;Xs,Ys=np.meshgrid(gs,gs);Qs=np.c_[Xs.ravel(),Ys.ravel()]
from scipy.ndimage import zoom
def dist(C):return zoom(cKDTree(C).query(Qs)[0].reshape(Xs.shape),sub,order=1)
from PIL import ImageDraw
im_=Image.new('L',(S,S));ImageDraw.Draw(im_).polygon([tuple(p) for p in ((loop/E+1)/2*S-.5)],fill=1);inside=np.array(im_)>0
dl,db,dr=dist(loop[30:m-30]),dist(loop[m:2*m]),dist(loop[2*m+30:-30]);d=dist(loop)
k=np.fft.fftfreq(S)*S;KK=np.hypot(*np.meshgrid(k,k))
def band(lo,hi,seed):
    f=np.fft.fft2(np.random.default_rng(seed).normal(size=(S,S)))*np.exp(-(KK/hi)**2)*(1-np.exp(-(KK/lo)**2));x=np.fft.ifft2(f).real;return x/x.std()
n1,n2,n3,n4=band(1,5,1),band(5,18,2),band(25,90,3),band(120,380,4)
LIP=.105+.012*n1
def pillow(H,lip):
    q=3.;D=1/((1/np.maximum(dl,1e-4))**q+(1/np.maximum(dr,1e-4))**q+(1/np.maximum(db-lip,1e-4))**q)**(1/q)
    u=np.clip(D/.30,0,1);return H*(1-(1-u)**2.2)**.92
rimp=.034*np.sqrt(1-(1-np.clip(d/.036,0,1))**2)
xs=lambda y:.045+.15*ss(.66,-.5,y)+.022*np.sin(y*5+.6)            # seam from tip to base
sd=X-xs(Y)+.004*n2
H=pillow(.43,LIP)+rimp
body=ss(.0,.10,H)
H+= -.055*ss(.02,.16,sd)*ss(.34,.02,sd)*body*0 + body*(.030*np.exp(-(np.minimum(sd,0)/.055)**2)*(sd<=.0) + .030*ss(.011,0,sd)*(sd>0) - .026*np.exp(-(np.maximum(sd,0)/.045)**2)*(sd>0))
# crimped bottom edge: slanted finger pleats
cr=np.cos((X+.35*(Y+.5))*2*np.pi/.083+.8*n1);lipm=ss(.13,.07,db)*ss(0,.02,d)
H+=lipm*(.0085*cr)*ss(.0,.05,db)
H-=.008*np.exp(-((db-LIP-.005)/.024)**2)*ss(.05,.15,d)
H+=body*(.010*n1*.8+.0030*n2)+.00028*n3*ss(0,.03,d)
# fried blisters
bl=np.zeros((S,S));tint=np.zeros((S,S));ring=np.zeros((S,S));px=S/(2*E)
def blister(x,y,r,hh,t):
    R=r*px*1.7;i=(y/E+1)/2*S;j=(x/E+1)/2*S;a0,a1,b0,b1=int(max(i-R,0)),int(min(i+R+1,S)),int(max(j-R,0)),int(min(j+R+1,S))
    yy,xx=np.mgrid[a0:a1,b0:b1];th=rng.uniform(0,3.14);e=rng.uniform(.78,1);dx,dy=(xx-j),(yy-i);u=dx*np.cos(th)+dy*np.sin(th);v=(-dx*np.sin(th)+dy*np.cos(th))/e;q=np.hypot(u,v)/(r*px)
    dome=np.where(q<1,np.sqrt(np.clip(1-q*q,0,1))**1.15,0);w=np.exp(-((q-1.08)/.14)**2)
    bl[a0:a1,b0:b1]=np.maximum(bl[a0:a1,b0:b1],dome*hh)-.16*hh*w;tint[a0:a1,b0:b1]+=dome*t;ring[a0:a1,b0:b1]=np.maximum(ring[a0:a1,b0:b1],w)
for lo,hi,N,hk in((.003,.006,1900,.5),(.006,.013,620,.5),(.013,.024,210,.42),(.024,.042,46,.34)):
    for _ in range(N):
        x,y=rng.uniform(-E,E,2);r=rng.uniform(lo,hi)
        i,j=int((y/E+1)/2*S),int((x/E+1)/2*S)
        if not inside[i,j] or d[i,j]<r*1.5+.008 or abs(sd[i,j])<r*.9 or (db[i,j]<.13 and r>.016): continue
        blister(x,y,r,r*hk*rng.uniform(.7,1.25),rng.choice([1,.5,-.5,-1.3],p=[.35,.3,.2,.15]))
H+=bl; H=np.where(inside,H,0)
Hb=pillow(.24,LIP)+rimp;Hb=np.where(inside,Hb,0)
# --- pictures: colour and true surface direction
gy,gx=np.gradient(H,2*E/S);N=np.stack([-gx,-gy,np.ones_like(H)],-1);N/=np.linalg.norm(N,axis=-1,keepdims=True)
c=lambda *a:np.array(a,float)
pale,gold,tan,brown,dark=c(250,218,146),c(238,182,92),c(218,146,64),c(172,98,38),c(104,52,18)
mix=lambda a,b,t:a+(b-a)*np.clip(t,0,1)[...,None]
col=mix(pale,gold,.62+.42*n1+.16*n2);col=mix(col,tan,.18+.40*np.clip(-n1*.7+n2*.45,0,2)+.10*n3)
lap=gaussian_filter(H,26)-gaussian_filter(H,3);ridge=np.clip(-lap*55,0,1)
col=mix(col,brown,.42*ridge+.55*ss(.06,0,d)+.55*ss(.35,.66,Y)*.6+.5*lipm*(.5+.35*cr)*.7+.6*np.exp(-(sd/.016)**2)*body)
col=mix(col,dark,.38*np.exp(-((sd-.010)/.009)**2)*body+.5*ss(.016,0,d)+.35*np.exp(-((db-LIP)/.012)**2)*ss(.05,.15,d))
corner=np.exp(-(np.hypot(X-BL[0],Y-BL[1])/.13)**2)+np.exp(-(np.hypot(X-BR[0],Y-BR[1])/.13)**2)+np.exp(-(np.hypot(X-A[0],Y-A[1])/.12)**2);col=mix(col,brown,.5*corner)
col=mix(col,pale,.42*np.clip(tint,0,1));col=mix(col,brown,.50*np.clip(-tint,0,1));col=mix(col,brown,.34*ring)
for _ in range(46): # ajwain seeds in the dough
    x,y=rng.uniform(-.5,.5),rng.uniform(-.4,.45);i,j=int((y/E+1)/2*S),int((x/E+1)/2*S)
    if inside[i,j] and d[i,j]>.05:
        yy,xx=np.mgrid[i-14:i+15,j-14:j+15];t=rng.uniform(0,3.14);u=(xx-j)*np.cos(t)+(yy-i)*np.sin(t);v=-(xx-j)*np.sin(t)+(yy-i)*np.cos(t);w=np.exp(-((u/8)**2+(v/3)**2)**2)*.55;col[i-14:i+15,j-14:j+15]=mix(col[i-14:i+15,j-14:j+15],dark,w)
col*=(1+.022*n3+.018*n4)[...,None]
# bleed colour past the outline so edges never pick up background
Image.fromarray(col.clip(0,255).astype('u1')).save('s/a.webp',quality=86);Image.fromarray(((N*.5+.5)*255).round().astype('u1')).save('s/n.webp',quality=88)
sm=gaussian_filter(H,4.5);smb=gaussian_filter(Hb,4.5)
smp=lambda F,p:map_coordinates(F,[(p[:,1]/E+1)/2*S-.5,(p[:,0]/E+1)/2*S-.5],order=1,mode='nearest')
# --- break line
def jag(y):
    t=np.clip((y+.55)/1.2,0,1);fade=ss(.97,.66,t);o=-.06*np.sin(t*3.1)+.03*t;R=np.random.default_rng(21)
    for f,a in((6,.040),(13,.022),(29,.009),(67,.0035)):o=o+fade*a*(2*np.abs(2*((y*f/2+R.uniform(0,1))%1)-1)-1)
    return o
yy=np.linspace(-.6,.72,2600);J=np.c_[jag(yy),yy];ins=Path(loop).contains_points(J);i0,i1=np.flatnonzero(ins)[[0,-1]];J=J[i0:i1+1];J=J[np.linspace(0,len(J)-1,300).round().astype(int)]
T=cKDTree(loop);ib,it=T.query(J[0])[1],T.query(J[-1])[1];print('break from',J[0],'to',J[-1])
NL=len(loop);st=8
def outline(s):
    if s>0: idx=np.arange(ib,it+(NL if it<ib else 0),st)[1:]
    else: idx=np.arange(it,ib+(NL if ib<it else 0),st)[1:]
    arc=loop[idx%NL];lp=np.vstack([arc,J[::-1]]) if s>0 else np.vstack([arc,J]);return lp,len(arc)
def tri(lp,h):
    lo,hi=lp.min(0),lp.max(0);gx,gy=np.meshgrid(np.arange(lo[0],hi[0],h),np.arange(lo[1],hi[1],h*.866));gx=gx+(np.arange(len(gx))%2*h/2)[:,None];q=np.c_[gx.ravel(),gy.ravel()];q=q[Path(lp).contains_points(q)];q=q[cKDTree(lp).query(q)[0]>h*.6]
    P=np.vstack([lp,q]);D=Delaunay(P).simplices;D=D[Path(lp).contains_points(P[D].mean(1))];a=P[D];s=(a[:,1,0]-a[:,0,0])*(a[:,2,1]-a[:,0,1])-(a[:,1,1]-a[:,0,1])*(a[:,2,0]-a[:,0,0]);D[s<0]=D[s<0][:,::-1];return P,D[np.abs(s)>1e-10]
def norms(V,F):
    f=np.cross(V[F[:,1]]-V[F[:,0]],V[F[:,2]]-V[F[:,0]]);N=np.zeros_like(V)
    for c in range(3):np.add.at(N,F[:,c],f)
    return N/(np.linalg.norm(N,axis=1)[:,None]+1e-12)
def noise3(seed,fr,k=10):
    R=np.random.default_rng(seed);K=R.normal(size=(k,3))*fr;ph=R.uniform(0,6.28,k);return lambda p:np.sin(p@K.T+ph).sum(1)/np.sqrt(k/2)
import bpy,mathutils,bmesh
def ico(sub):
    b=bmesh.new();bmesh.ops.create_icosphere(b,subdivisions=sub,radius=1);b.verts.ensure_lookup_table();V=np.array([v.co[:]for v in b.verts]);F=np.array([[v.index for v in f.verts]for f in b.faces]);b.free();return V,F
I3,I4=ico(3),ico(4)
def pea(c,r,seed):
    V,F=I3;n=noise3(seed,2.2);V=V*(1+.05*n(V))[:,None];V=V*[1,.94,1];q=V*r+c;return q,F
def spud(c,r,seed):
    V,F=I4;R=np.random.default_rng(seed);p=4.2;s=(np.abs(V)**p).sum(1)**(-1/p);V=V*s[:,None]*R.uniform(.75,1.15,3);M=np.array(mathutils.Euler(R.uniform(0,6,3)).to_matrix());V=V@M.T;n=noise3(seed,2.5);n2=noise3(seed+1,9);V=V*(1+.03*n(V*.5)+.014*n2(V))[:,None];return V*r+c,F
from mathutils.bvhtree import BVHTree
def ao(V,N,F,nr=44,dist=.6):
    B=BVHTree.FromPolygons(V.tolist(),F.tolist());i=np.arange(nr)+.5;z=np.sqrt(1-i/nr);ph=i*2.39996;rs=np.sqrt(1-z*z);H=np.c_[rs*np.cos(ph),rs*np.sin(ph),z];o=np.zeros(len(V))
    for k in range(len(V)):
        n=N[k];a=np.array([1,0,0]) if abs(n[0])<.8 else np.array([0,1,0]);t=np.cross(n,a);t/=np.linalg.norm(t)+1e-9;b=np.cross(n,t);p=(V[k]+n*.004).tolist();h=0
        for r in H@np.array([t,b,n]):
            q=B.ray_cast(p,r.tolist(),dist)
            if q[0] is not None:h+=1-q[3]/dist*.7
        o[k]=1-h/nr
    return o
def half(s):
    lp,na=outline(s);P,D=tri(lp,.0078);m=len(P);zf=smp(sm,P);zb=-smp(smb,P);rim=np.arange(m)<na
    zf[rim]=np.minimum(zf[rim],.004);zb[rim]=-zf[rim]
    V=[np.c_[P,zf],np.c_[P,zb]];F=[D,D[:,::-1]+m];UV=[P,P];pt=[np.zeros(m),np.ones(m)];n=len(lp);i=np.arange(n);j=(i+1)%n;k=i<na-1;base=2*m
    F.append(np.c_[i[k],i[k]+m,j[k]]);F.append(np.c_[j[k],i[k]+m,j[k]+m])
    # torn face: crust ring round a lumpy filling
    jj=np.arange(na,n);K=44;q=np.linspace(0,1,K+1);a,b=zf[jj][:,None],zb[jj][:,None];Z=a+(b-a)*q;Yj=np.repeat(P[jj][:,1:2],K+1,1);Xj=np.repeat(P[jj][:,:1],K+1,1);W=a-b
    jsm=gaussian_filter(P[jj][:,0],9,mode='nearest')[:,None]
    edge=np.minimum(Z-b,a-Z);ends=np.minimum(smp(d,P[jj])[:,None]*.9,9);edge=np.minimum(edge,ends);fill=ss(.030,.055,edge)*ss(.045,.13,ends)
    pp=np.c_[Xj.ravel()*0+s,Yj.ravel(),Z.ravel()];lump=(noise3(3,9)(pp)*.5+noise3(4,22)(pp)*.3+noise3(5,55)(pp)*.16).reshape(Z.shape)
    ragged=(noise3(6,60)(pp)*.4+noise3(7,130)(pp)*.4).reshape(Z.shape)
    out=-s*(fill*(-.045+.020*lump)+(1-fill)*ss(0,.008,edge)*(.002+.006*ragged)*ss(.60,.42,Yj));Xj=Xj*(1-fill)+jsm*fill+out
    V.append(np.c_[Xj.ravel(),Yj.ravel(),Z.ravel()]);UV.append(np.c_[Xj.ravel()*0+P[jj][:,0].repeat(K+1),Yj.ravel()]);pt.append(np.where(fill.ravel()>.5,3,2))
    nj=len(jj);a0=(np.arange(nj-1)[:,None]*(K+1)+np.arange(K)).ravel()+base;F.append(np.c_[a0,a0+1,a0+K+1]);F.append(np.c_[a0+K+1,a0+1,a0+K+2]);base+=nj*(K+1)
    # potato and peas sitting in the torn face
    R=np.random.default_rng(31+s);put=[];tries=0;want=30
    while len(put)<want and tries<6000:
        tries+=1;c=R.integers(0,nj);kz=R.integers(4,K-3)
        isp=len(put)%3==0;r=R.uniform(.036,.043) if isp else R.uniform(.036,.064)
        if edge[c,kz]<r*1.02+.022 or ends[c,0]<r+.05:continue
        yy_=P[jj][c,1]+np.array([-r,-r*.5,0,r*.5,r]);hh_=r*np.array([.35,.87,1,.87,.35])+.02;pq=np.c_[np.full(5,Xj[c,kz]),yy_]
        if (smp(sm,pq)<Z[c,kz]+hh_).any() or (-smp(smb,pq)>Z[c,kz]-hh_).any():continue
        bad=False
        for ox in(-1.,-.5,.5,1.3):
            pq=np.c_[np.full(5,Xj[c,kz]+s*ox*r),yy_];bad|=(smp(sm,pq)<Z[c,kz]+hh_).any() or (-smp(smb,pq)>Z[c,kz]-hh_).any()
        if bad:continue
        ce=np.array([Xj[c,kz]-s*(-.35*r if not isp else -.02*r),Yj[c,kz],Z[c,kz]]);ce[0]+=s*r*.25
        if any(np.linalg.norm(ce-o)<(r+ro)*.80 for o,ro in put):continue
        put.append((ce,r));v,f=(pea if isp else spud)(ce,r,len(put)+40*(s+2));V.append(v);F.append(f+base);UV.append(v[:,:2]*0);pt.append(np.full(len(v),5 if isp else 4));base+=len(v)
    print('filling bits',len(put))
    V=np.vstack(V);F=np.vstack(F).astype(int);UV=np.vstack(UV);pt=np.concatenate(pt);return V,norms(V,F),UV,pt,F
blob=b'';meta=[]
def put(name,V,N,UV,part,F,Ao,sc):
    global blob
    assert len(V)<65536,len(V);me={'n':name,'s':sc,'v':len(V),'f':len(F),'o':len(blob)}
    for a in((V/sc*32767).round().clip(-32767,32767).astype('<i2'),(np.clip(UV/E,-1,1)*32767).round().astype('<i2'),F.astype('<u2'),(N*127).round().astype('i1'),np.c_[Ao*255,part*40].round().astype('u1')):
        blob+=a.tobytes();blob+=b'\0'*(-len(blob)%4)
    meta.append(me);print(name,len(V),len(F))
for s,nm in((-1,'L'),(1,'R')):
    V,N,UV,pt,F=half(s);put(nm,V,N,UV,pt,F,ao(V,N,F),1.)
def flake(R,seed,cx,cy):
    r=np.random.default_rng(seed);a=np.linspace(0,2*np.pi,54,endpoint=False);rad=R*(1+.34*np.sin(2*a+seed)+.2*np.sin(3*a+2*seed)+.12*np.sin(7*a+seed)+.05*np.sin(13*a));lp=np.c_[np.cos(a),np.sin(a)]*rad[:,None]+[cx,cy];P,D=tri(lp,.0095);m=len(P);z=smp(sm,P);q=P-[cx,cy];z=(z-z.mean())*.9-.9*(q[:,0]**2)+r.uniform(-1,1)*q[:,0]*q[:,1]*3;th=.020*(1+.2*np.sin(P[:,0]*60));n=54;i=np.arange(n);j=(i+1)%n
    V=np.vstack([np.c_[q,z+th/2],np.c_[q,z-th/2]]);mid=np.c_[q[:n]*1.0+r.normal(0,.0035,(n,2)),z[:n]+r.normal(0,.002,n)];V=np.vstack([V,V[:n],mid,V[m:m+n]]);F=[D,D[:,::-1]+m];b=2*m
    for k in(0,1):F+= [np.c_[b+k*n+i,b+k*n+n+i,b+k*n+j],np.c_[b+k*n+j,b+k*n+n+i,b+k*n+n+j]]
    F=np.vstack(F);pt=np.r_[np.ones(2*m)*1,np.full(3*n,2)];return V,norms(V,F),np.vstack([P,P,lp,lp,lp]),pt,F
for k in range(5):
    V,N,UV,pt,F=flake(.045+.020*k,k+2,[-.25,.3,-.1,.33,-.3][k],[-.1,-.15,.2,-.2,-.25][k]);put('s%d'%k,V,N,UV,pt,F,np.ones(len(V)),.4)
v,f=pea(np.zeros(3),.042,5);put('pea',v,norms(v,f),v[:,:2]*0,np.full(len(v),5),f,np.ones(len(v)),.4)
v,f=spud(np.zeros(3),.055,9);put('spud',v,norms(v,f),v[:,:2]*0,np.full(len(v),4),f,np.ones(len(v)),.4)
open('s/cookie.bin','wb').write(blob);json.dump(meta,open('s/cookie.json','w'));print(len(blob)/1e3,'KB')
Image.fromarray(col.clip(0,255).astype('u1')[::-1]).resize((900,900)).save('s/col.png')
