"""Build the revised web models from the original scans and new felt shapes."""
from pathlib import Path
import sys, bpy, numpy as np
from numpy import sin,cos,pi,exp
from wool import grow
root=Path(__file__).resolve().parents[2]/'sources'
original=root/'market-base'
original.mkdir(exist_ok=True)
def read(name):
 path=original/(name+'.bin')
 if not path.exists():path.write_bytes((root/path.name).read_bytes())
 with path.open('rb') as f:
  _,n,m,_=np.fromfile(f,'I',4)
  return np.fromfile(f,'f',3*n).reshape(-1,3)*1000,np.fromfile(f,'f',3*n).reshape(-1,3),np.fromfile(f,'I',3*m).reshape(-1,3)
def surface(fn,N=192,M=96):
 t,a=np.meshgrid(np.linspace(.0001,pi-.0001,M+1),np.arange(N)*2*pi/N,indexing='ij')
 x,y,z,c=fn(t.ravel(),a.ravel())
 i=np.arange(M*N)
 j=i+1-(i%N==N-1)*N
 faces=np.vstack([np.c_[i,i+N,j],np.c_[j,i+N,j+N]])
 return np.c_[x,y,z],c,faces
def join(a,b):
 p,c,f=a;q,d,g=b
 return np.vstack([p,q]),np.vstack([c,d]),np.vstack([f,g+len(p)])
def dye(value,color):
 return value[:,None]*np.array(color)
def citrus(t,a):
 r=sin(t)**.62
 x,y=47*r*cos(a),46*r*sin(a)
 z=np.sign(cos(t))*abs(cos(t))**.27*(13 if guava else 10)
 grain=rng.normal(0,1,len(r))
 if guava:
  x*=.87-.09*y/46
  c=dye(.9+.12*sin(14*r)+.06*grain,[.91,.125,.105])
  for k in range(33):
   angle=k*2.4
   u=x*cos(angle)+y*sin(angle)-rng.uniform(8,25)
   v=y*cos(angle)-x*sin(angle)
   seed=(u/1.65)**2+(v/.88)**2<1
   c[seed]=[.91,.59,.28];z[seed]+=.4
  c[r>.77]=[.98,.54,.28]
  c[r>.87]=[.8,.75,.31]
  c[r>.93]=[.23,.43,.025]
 else:
  seam=np.abs(sin(5*a+.07*sin(a*3)+.12*r))*r
  c=dye(.86+.13*sin(a*10)+.11*grain+.055*sin(122*a+5*r),[.94,.075,.046])
  pith=(seam<.061)|(r<.086)|(r>.846)
  c[pith]=[.99,.68,.39]
  z-=np.sign(z)*.86*exp(-(seam/.08)**2)
  c[r>.93]=[.96,.28,.018]
 z+=.13*grain
 return x,y,z,c
def pomelo(t,a):
 h=cos(t);r=46*sin(t)*(1-.105*h)*(1+.008*sin(9*a))
 y=42*h+3*exp(-((h-.94)/.14)**2)-3*exp(-((h-1)/.014)**2)
 d=rng.normal(0,1,len(t))
 r+=.18*d
 return r*cos(a),y,-r*sin(a),dye(1+.07*d+.07*sin(a*11),[.55,.54,.041])+dye(h,[.09,.06,0])
def leaf(t,a):
 u=(1-cos(t))/2;v=sin(t)**1.4*cos(a)
 x=1+37*u
 y=41+12*u+5*sin(pi*u)+v*6
 z=6+13*u-5*v-1.45*sin(t)*sin(a)+2*abs(v)
 c=dye(.81+.2*cos(16*u+3*abs(v))+.54*exp(-(v/.07)**2),[.09,.31,.009])
 return x,y,z,c
def fig_half(t,a):
 # Longitudinal cut with a rounded back and narrow neck.
 r=sin(t)
 h=r*sin(a)
 width=34*(1-.37*h-.31*exp(-((h-.78)/.23)**2))
 x=width*r*cos(a)+3*h**3
 y=47*h
 front=t<pi/2
 z=14+np.where(front,1.25*cos(t),width*cos(t))
 # Draw the radial pulp around a center below the neck.
 u=x/width
 v=(h+.14)/.89
 radius=np.hypot(u,v)
 angle=np.arctan2(v,u)
 grain=rng.normal(0,1,len(r))
 veins=sin(54*angle+6*radius)+.6*sin(93*angle-9*radius)
 c=dye(.91+.1*sin(14*a)+.06*grain,[.16,.033,.135])
 flesh=front&(r<.974)
 c[flesh]=[.96,.72,.39]
 pulp=flesh&(radius<.79+.019*veins)
 c[pulp]=dye(.86+.13*veins[pulp]+.13*grain[pulp],[.84,.065,.105])
 seeds=pulp&(sin(72*angle+5*radius)>.55)&(cos(105*radius+3*sin(19*angle))>.62)
 c[seeds]=[1,.58,.21]
 z[pulp]+=.17*veins[pulp]+.12*grain[pulp]
 z[seeds]+=.32
 return x,y,z,c

def build(name):
 if name=='fig':return surface(fig_half,384,240)
 global guava
 if name in ('grapefruit-slice','guava'):
  guava=name=='guava'
  return surface(citrus,384,220)
 if name=='pomelo':return surface(pomelo)
 p,c,f=read(name)
 x,y,z=p.T
 if name=='nectarine':return join((p,c,f),surface(leaf,80,60))
 if name=='lettuce':
  c=c*[1.3,2.25,.74]+[.029,.044,.003]

 if name=='lychee':
  c=c*[1.03,.29,.45]+[.036,.002,.004]
 if name=='fresno-chili':
  stem=(x>26)&(c[:,1]>.4*c[:,0])
  c[~stem]=c[~stem]*[2.7,1.3,1]+[.18,.006,.001]
  c[stem]=c[stem]*[1.7,3,1]+[.04,.086,.003]
  y+=12*np.maximum(0,-x/48)**2
 if name=='zucchini':
  a=np.arctan2(z,x)
  r=1.13-.14*y/48+.035*cos(8*a)
  x*=r;z*=r
  c=c*[.65,1.1,1.55]+dye(.5+.5*cos(8*a),[.012,.03,.005])
 if name=='cucumber':
  a=np.arctan2(z,y)
  c=c*[.5,1.12,.59]+dye((.5+.5*cos(8*a+.04*x))**3,[.21,.28,.025])
  y+=3*(x/48)**2
 return p,c,f
for name in sys.argv[1:] or 'fig grapefruit-slice guava pomelo nectarine lettuce lychee fresno-chili zucchini cucumber'.split():
 rng=np.random.default_rng(345)
 p,c,f=build(name)
 p=p*.001;c=c.clip(0,1)
 mesh=bpy.data.meshes.new(name)
 mesh.from_pydata((p[:,[0,2,1]]*[1,-1,1]).tolist(),[],f.tolist())
 mesh.update()
 obj=bpy.data.objects.new(name,mesh)
 obj['wool_scale']=.52 if name=='fig' else .67 if name in ('grapefruit-slice','guava') else .91
 strands=grow(obj,c,1,.86)
 path=root/(name+'.bin')
 with path.with_suffix('.tmp').open('wb') as out:
  for arr,dtype in [([0x544c4546,len(p),len(f),len(strands)],'I'),(p,'f'),(c,'f'),(f,'I'),(strands,'h')]:
   np.asarray(arr,dtype=dtype).tofile(out)
 path.with_suffix('.tmp').replace(path)
 print(name,flush=True)
