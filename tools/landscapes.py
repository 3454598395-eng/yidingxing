"""Draw the offline jacket series from seeded height fields. No external textures.
Optional: Python, NumPy and Pillow. Production builds use the three supplied prints.
"""
from pathlib import Path
import numpy as np
from PIL import Image
out=Path(__file__).resolve().parents[1]/'web'/'prints'
out.mkdir(exist_ok=True)
w,h=1600,1000
x=np.arange(w,dtype='f')[None,:]/w
y=np.arange(h,dtype='f')[:,None]/h
def field(nx,ny):
 a=rng.normal(0,1,(ny+1,nx+1)).astype('f')
 i,j=(x*nx).astype(int),(y*ny).astype(int)
 u,v=(x*nx-i).astype('f'),(y*ny-j).astype('f')
 u=u*u*(3-2*u);v=v*v*(3-2*v)
 return (a[j,i]*(1-u)+a[j,i+1]*u)*(1-v)+(a[j+1,i]*(1-u)+a[j+1,i+1]*u)*v
def noise(nx,ny,n=6,f=.55):
 return sum(field(nx<<i,ny<<i)*f**i for i in range(n))
def col(s):
 return np.array([int(s[i:i+2],16) for i in (0,2,4)],dtype='f')
def mix(a,b,f):
 return a+(b-a)*np.clip(f,0,1)[...,None]
def ramp(a,b,v):
 f=np.clip((v-a)/(b-a),0,1)
 return f*f*(3-2*f)
def ridge(profile,rough):
 p=np.interp(x,np.linspace(0,1,len(profile)),profile).astype('f')
 for k in range(10):
  n=8<<k
  p+=rough*(.58**k)*np.interp(x,np.linspace(0,1,n),rng.normal(size=n))
 return p
def mountains(name,seed,palette,sy,horizon):
 global rng
 rng=np.random.default_rng(seed)
 top,air,sun,lit,mist,deep,seam,water=[col(s) for s in palette.split()]
 sx=.76;d=np.hypot((x-sx)*1.6,y-sy)
 clouds=noise(5,19,6,.49)
 body=noise(6,5,7)
 sky=mix(top,air,y*1.7+clouds*.029+body*.031)
 sky=mix(sky,sun,.63*np.exp(-4*d)+.22*np.exp(-2.7*abs(y-sy)))
 sky=mix(sky,lit,.24*ramp(.5,1.7,clouds+body*.28)*ramp(.02,.47,y))
 sky=mix(sky,lit,.79*np.exp(-14*d)+.78*np.exp(-44*d))
 sky=mix(sky,col('fffee9'),.94*ramp(.044,.042,d))
 a=sky
 relief=noise(34,11,6,.69)
 rough=noise(141,80,4,.78)
 hills=[
   [.24,.33,.31,.36,.34,.38,.36,.33,.42,.5,.45,.32,.28],
   [.16,.31,.35,.46,.45,.41,.44,.48,.51,.53,.48,.43,.37],
   [.35,.40,.41,.51,.49,.49,.56,.59,.56,.54,.51,.46,.42],
   [.23,.36,.39,.41,.45,.51,.54,.58,.65,.7,.76,.74,.79],
   [.89,.84,.83,.78,.74,.71,.69,.67,.62,.61,.58,.5,.46],
   [.32,.35,.45,.49,.54,.59,.60,.64,.65,.72,.81,.83,.88]]
 for k,prof in enumerate(hills):
  p=ridge(np.array(prof)+(horizon-.665),.024*(1-k*.135))
  if k>=3:
   p-=rng.exponential(.0015*(k-2),size=(1,w))*ramp(.65,.47,p)
  depth=y-p
  # Aerial perspective, broken crests and ridgeline shadows.
  f=k/5
  upper=mix(mist,deep,.17+.82*f)
  lower=mix(mist,deep,.12+.61*f)
  z=np.exp(-np.maximum(0,depth)*8)
  face=mix(lower,upper,z)
  tint=np.exp(-np.abs(x-sx)*5.1)*(1-f*.69)
  face=mix(face,lit,tint*(.74-.35*f))
  slope=np.clip(-np.gradient(p,axis=1)*w,-2,2)
  texture=body*3.2+relief*1.8+rough*.85+rng.normal(0,1,(h,w))*.9
  face+=(np.clip(slope,-1,1)*2*z+texture*(.55+.25*f))[...,None]
  fog=ramp(-.04,.09,depth+body*.024+clouds*.018)
  face=mix(face,mist,fog*(.42-.25*f))
  a=mix(a,face,ramp(-.001,.0007,depth))
 # Glancing reflections with waves of different wavelengths.
 distance=np.maximum(0,(y-horizon)/(1-horizon))
 wave=noise(23,205,4,.60)
 chop=noise(103,460,3,.56)
 ripple=(wave*.017+chop*.006)*(.13+distance**.78)
 idx=np.clip(((2*horizon-y*.975+ripple)*h).astype(int),0,h-1)
 reflected=a[idx,np.arange(w)]
 lake=mix(mix(air,water,distance**.63),reflected,.55-distance*.24)
 lake+=(wave*2.6+chop*2.3)[...,None]*(distance[...,None]+.08)
 shine=np.exp(-abs(x-sx+ripple*.56)/(distance*.067+.037))
 lake=mix(lake,lit,shine*(.54+wave*.09+chop*.04))
 lake=mix(lake,col('fffce9'),shine**2*ramp(.3,1.6,wave+chop*.55)*1.7)
 a=mix(a,lake,ramp(-.001,.002,y-horizon))
 for k in range(2):
  p=ridge(([.41,.50,.52,.58,.66,.685,.71,.74,.77,.8,.92,1.1] if k==0 else [1.12,1.2,1.18,1.08,1.04,.9,.86,.81,.751,.698,.645,.57]),.008)
  p-=rng.exponential(.002,(1,w))
  base=horizon+.069+.039*k-(x if k==0 else 1-x)*.061
  coast=mix(seam,deep,.16+body*.05+relief*.04+rough*.017)
  a=mix(a,coast,ramp(.001,-.001,p-y)*ramp(.0005,-.001,y-base))
  lower=2*base-p+ripple*1.1
  a=mix(a,coast,ramp(.001,-.003,y-lower)*ramp(-.001,.003,y-base)*.64)
 # Film grain, avoiding any dependency on a GPU in the app.
 a+=rng.normal(0,2.14,(h,w,1))
 Image.fromarray(np.clip(a,0,255).astype('uint8')).save(out/(name+'.jpg'),quality=92,subsampling=0,optimize=True)
if __name__=='__main__':
 mountains('sound',382,'ae6693 ffbe8b ff8c48 fff299 e9aa8b a44c6a 462046 b85363',.323,.669)
 mountains('tide',98,'35827d c3e9bd ffb652 fff7b5 a2cbb0 177366 063534 125757',.276,.67)
 mountains('dawn',73,'6253b6 e8b0e5 ff7573 ffeab7 d098c6 8050b2 34195b 7655c0',.35,.66)

