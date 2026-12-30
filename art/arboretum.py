"""Offline botanical assets for 医定行. Blender 5.3 + Cycles.
Run from the project root. Set YDX_CPU=1 if Metal is unavailable.
blender -b --factory-startup -P art/arboretum.py -- 0 1 2 3 4 5 young bud twig0 twig1 twig2 twig3 twig4 twig5 shore park
"""
import bpy, os, math, sys, random
from mathutils import Vector as V
from math import sin, cos, tau, exp, sqrt, pi
from random import random as rand, uniform as u, choice as pick
from pathlib import Path
root=Path(__file__).resolve().parents[1]/'web/arboretum'
preview=bool(os.getenv('YDX_PROOF'))
scene=bpy.context.scene
bpy.ops.object.select_all(action='SELECT')
bpy.ops.object.delete(use_global=False)
sc=scene.cycles
scene.render.engine='CYCLES'
try:
 if not os.getenv('YDX_CPU'):
  prefs=bpy.context.preferences.addons["cycles"].preferences
  prefs.compute_device_type="METAL"
  prefs.get_devices()
  for d in prefs.devices:d.use=d.type=='METAL'
  sc.device='GPU'
except Exception as e:print(e)
sc.samples=int(os.getenv("YDX_SAMPLES","5" if preview else "18"))
sc.use_denoising=True
sc.use_adaptive_sampling=True
sc.adaptive_threshold=.045
sc.max_bounces=2
sc.diffuse_bounces=1
sc.glossy_bounces=0
sc.transparent_max_bounces=0
scene.view_settings.view_transform='AgX'
scene.view_settings.look='AgX - Medium High Contrast'
scene.view_settings.exposure=.25
scene.render.film_transparent=True
scene.render.image_settings.file_format='PNG' if preview else 'WEBP'
scene.render.image_settings.color_mode='RGBA'
scene.render.image_settings.quality=93
scene.render.resolution_percentage=100
scene.render.filter_size=1.2
world=scene.world
world.use_nodes=True
world.node_tree.nodes.get("Background").inputs[0].default_value=(.64,.78,1.0,1)
world.node_tree.nodes.get("Background").inputs[1].default_value=.96
def sun(pos,color,energy,angle):
 bpy.ops.object.light_add(type='SUN', location=pos)
 obj=bpy.context.object
 obj.data.energy=energy;obj.data.color=color;obj.data.angle=angle
 obj.rotation_euler=(-V(pos)).to_track_quat('-Z','Y').to_euler()
sun((4.3,1.65,4.3),(1,.803,.57),7.65,.194)
sun((-2,-5,3),(.8,.85,1),1.04,.37)
bpy.ops.object.camera_add()
cam=scene.camera=bpy.context.object
cam.data.type='ORTHO'
def camera(w,h,s,z,tilt):
 scene.render.resolution_x=w;scene.render.resolution_y=h
 cam.location=(0,-25,z+25*tilt)
 cam.rotation_euler=V((0,1,-tilt)).to_track_quat('-Z','Y').to_euler()
 cam.data.ortho_scale=s
def color(rgb):
 return tuple(((int(rgb[i:i+2],16)/255+.055)/1.055)**2.4 for i in [0,2,4])
materials=[];mats={}
def mat(hex,light=.14):
 key=(hex,light)
 if key in mats:return mats[key]
 m=bpy.data.materials.new(name=hex);m.use_nodes=True
 nodes=m.node_tree.nodes
 x=nodes.get("Principled BSDF")
 x.inputs['Base Color'].default_value=(*color(hex),1)
 x.inputs['Roughness'].default_value=.88
 x.inputs['Specular IOR Level'].default_value=.16
 x.inputs['Emission Color'].default_value=(*color(hex),1)
 x.inputs['Emission Strength'].default_value=light
 i=len(materials);mats[key]=i;materials.append(m);return i
def colors(s,light=.14):
 return [mat(h,light) for h in s.split()]
wood=colors('403033 593b35 714436 846041 37282f 674137 916442',.07)
green=colors('244738 376647 69883c 9daa47 4d7740 233b37')
blossoms=[
 colors('b52c52 da456d ef6383 fa7b93 ff9ba7 ffafaf ffbabb ffe2cf fff2dd ff8995',.265),
 colors('103333 174039 1b584a 316f55 498358 76a857 99bf63 cecc75',.21),
 colors('915020 b3750e e89206 f6a00b fcc10b ffdb2a ffd747 ffe978',.36),
 colors('831c1c aa1a10 c32a10 eb2b09 fa480e fd6014 ff8730 ffa53f',.27),
 colors('7a595f b78486 e2bba6 f5d6be fce6d7 fffcef fffbec fffaf3',.34),
 colors('332057 4c328c 6258a7 7464cf 8d70dc b79eeb cdaff9 e0d1fb',.38)]
verts=[];faces=[];ids=[]
Z=V((0,0,1))
def face(points,m):
 a=len(verts)
 verts.extend(points);faces.append(tuple(range(a,len(verts))));ids.append(m)
def stroke(points,radii,swatches=wood,ns=8,flute=.04):
 a=len(verts)
 for i,p in enumerate(points):
  d=(points[min(i+1,len(points)-1)]-points[max(0,i-1)]).normalized()
  if i==0:
   vx=d.orthogonal().normalized()
   cols=[pick(swatches) for j in range(ns)]
  else:vx=(vx-vx.dot(d)*d).normalized()
  vy=d.cross(vx)
  for j in range(ns):
   ang=tau*j/ns
   verts.append(p+(vx*cos(ang)+vy*sin(ang))*radii[i]*(1+u(-flute,flute)))
 for i in range(len(points)-1):
  for j in range(ns):
   b=a+ns*i+j;c=a+ns*i+(j+1)%ns
   faces.append((b,c,c+ns,b+ns));ids.append(cols[j])
 faces.append(tuple(range(len(verts)-ns,len(verts))));ids.append(cols[0])
def vec(a,h):
 return V((cos(a)*cos(h),sin(a)*cos(h),sin(h)))
def leaf(p,d,w,l,idx,curve=.15,style=0):
 v=d.orthogonal().normalized()
 side=v.cross(d)
 t=rand()*tau
 right=(cos(t)*v+sin(t)*side)*w
 normal=right.cross(d).normalized()*l*curve
 end=p+l*d
 a=p+l*.53*d+normal
 if style==0:
  face([p,a-right,end,a+right],idx)
 elif style==1:
  face([p,end-right-.23*d*l,end-.73*right+.05*d*l,end+.075*l*d,end+.73*right+.05*d*l,end+right-.23*d*l],idx)
 elif style==2:
  face([p,a-right*.5,end-right,end-d*.137*l,end+right,a+right*.5],idx)
 elif style==3:
  face([p,a-right*.57,end-right*.96,end-d*.33*l,end+right*.96,a+right*.57],idx)
def petalCluster(o,r,pal,k):
 tilt=u(-.4,1.1)
 dr=vec(rand()*tau,tilt)
 h=dr.orthogonal().normalized()
 g=dr.cross(h)
 st=u(-.2,.2)
 col=pick(pal)
 for i in range(5):
  a=i*tau/5+st
  along=h*cos(a)+g*sin(a);rt=(h*sin(a)-g*cos(a))*r*.39
  end=o+along*r*.73+dr*r*(.63 if k==4 else .27)
  if k==4:end+=Z*r*.5
  face([o,end-rt-along*r*.22,end+along*r*.14-rt*.52,end+along*r*.13+rt*.55,end+rt-along*r*.19],col if i%2 else pick(pal))
def crown(o,r,k,amount=1):
 palette=green if juvenile else blossoms[k]
 squash=[.74,1,1.15,.67,.9,.89][k]
 isMag=k==4
 spread=[.135,0,.18,.177,.14,.111][k]
 for j in range(int([224,0,194,197,49,265][k]*amount*(r/.44)**1.5)):
  a=u(0,tau);t=u(-1,1);d=sqrt(1-t*t)
  factor=rand()**.32
  dir=V((cos(a)*d,sin(a)*d,t))
  pt=o+V((dir.x,dir.y*.92,dir.z*squash))*factor*r
  s=(dir.x*.4+t*.65)*factor
  band=round(max(0,min(1,.46+s*.5+u(-.3,.3)))*(len(palette)-1))
  m=palette[band]
  size=u(.62,1.22)*spread
  if not juvenile and k in (0,4) and (rand()<.16 or isMag):
   petalCluster(pt,size*(.54 if k==0 else .87),palette[max(0,band-2):min(len(palette),band+2)],k)
  else:
   if k in (0,5) and rand()<.075:m=pick(green[:4])
   leaf(pt,vec(a+u(-1.1,1.1),t*.73+u(-.78,.47)),size*([.48,.4,.52,.45,.35,.38][k]),size,m,.18,1 if k==0 else 2 if k==2 else 3 if k==3 else 0)
def branch(p,q,rad,rend,offset,sections=6):
 pts=[p]
 for j in range(1,sections):
  t=j/sections;z=sin(pi*t)
  pts.append(p.lerp(q,t)+offset*z+vec(u(0,tau),u(-1,1))*u(.001,.022)*z)
 pts.append(q)
 stroke(pts,[rad+(rend-rad)*(i/sections)**.88 for i in range(sections+1)],wood,9 if rad>.066 else 5)
 return pts
def broad(k):
 # Locations are staggered in depth to separate the major cloud shapes.
 tips=[
 [(-2.36,.08,2.64),(-1.56,.38,3.05),(-1.17,-.56,2.67),(-1.89,.44,3.86),(-.90,-.46,3.82),(-.32,.4,4.7),(.65,.18,4.44),(.01,-.84,3.63),(1.29,-.47,3.46),(1.69,.35,3.9),(2.34,.06,3.21),(1.86,.12,2.43),(.69,.82,2.55),(-.32,1.32,2.88)],
 [],
 [(-1.28,.07,2.13),(-1.12,-.41,3.03),(-.64,.2,3.93),(-.17,.38,4.67),(.54,-.41,4.24),(1.25,.22,3.23),(1.56,.03,2.34),(.68,-.67,2.47),(.08,-1.01,3.27),(-.53,.75,3.23)],
 [(-2.21,.22,2.54),(-1.39,-.61,2.39),(.92,.81,2.61),(-1.79,.45,3.34),(-.88,.34,3.79),(-.44,-.45,4.36),(.37,.41,4.04),(.83,-.14,3.72),(1.61,.35,3.4),(2.29,-.39,2.92),(1.7,.5,2.36),(.57,-.68,2.98),(-.56,-.63,3.24),(-.36,.89,2.76)],
 [(-1.75,.1,2.45),(-1.49,-.14,3.26),(-1.1,.17,4.14),(-.37,-.22,4.61),(.19,.15,4.95),(.78,-.03,4.24),(1.18,.41,3.72),(1.94,.04,3.15),(1.68,-.66,2.38),(.25,-.63,3.32),(-.81,.67,3.16)],
 [(-2.32,.06,3.31),(-1.81,-.47,2.75),(-1.41,.55,3.78),(-.91,-.31,3.67),(-.15,.17,4.49),(.46,-.2,4.07),(1.12,.3,4.27),(1.59,-.58,3.58),(2.32,.06,3.42),(2.02,.31,2.55),(.74,.8,2.71),(-.36,.87,2.55),(.41,-.94,3.29)]][k]
 swing=[1,0,.25,-.7,.93,-.83][k]
 pts=[V((x*swing,y,z)) for x,y,z in [(0,0,-.066),(-.07,-.02,.32),(-.18,.022,.89),(-.2,.052,1.27),(.03,.08,1.76),(.23,.04,2.23),(.18,0,2.5),(.04,0,2.96),(.19,.04,3.45),(.26,.1,4.18)]]
 stroke(pts,[.245,.167,.148,.15,.124,.092,.088,.053,.04,.01],wood,16,.13)
 for j in range(9):
  d=vec(j*tau/9,0)
  stroke([pts[1]+.12*d,d*.28,d*.62-Z*.06],[.061,.082,.008],wood,6)
 for index,tip in enumerate(tips):
  dest=V(tip)
  if juvenile:dest.x*=.65;dest.y*=.61
  height=dest.z
  i=max(2,min(7,int((height-1.19)*2.21)))
  trunk=pts[i]
  arm=dest-trunk
  az=math.atan2(arm.y,arm.x)
  mid=vec(az+1.44,.09)*u(-.44,.44)+V((0,0,u(-.42,-.13)))
  path=branch(trunk,dest,.092*(1-.044*i),.014,mid,9)
  n=3 if juvenile else 6 if k!=4 else 7
  for j in range(n):
   origin=path[3+int(j/n*6)]
   a=j*2.4+az+index*.61
   off=vec(a,u(-.23,.9))
   tip=dest+off*u(.255,.625)+Z*u(-.27,.31)
   if k==4:tip=tip.lerp(origin,.10)+Z*.08
   points=branch(origin,tip,.036,.007,vec(az+1.4,0)*u(-.145,.15)-Z*u(.085,.23))
   r=(.31 if k==4 else .432)*u(.66,1.24)
   if juvenile:r*=.56
   crown(tip,r,k)
   for step in [2,4,5]:
    pt=points[step]
    end=pt+vec(a+step*.92,u(.12,1.30))*u(.25,.5)
    branch(pt,end,.014,.003,Z*-.045,3)
    crown(end,r*u(.32,.59),k,1.12)
    if k==5 and not juvenile:
     for q in range(4):
      leaf(end,vec(a+step*.4,-1.22+u(-.3,.2)),.04,u(.15,.33),pick(blossoms[k]))
def spruce():
 stroke([V((0,0,z)) for z in [0,.38,1.42,3.,5.59]],[.19,.13,.088,.051,.012],wood,12)
 for i in range(0,18,2):
  z=1.18+i*.249
  for j in range(9):
   a=j*tau/9+i*1.34+u(-.13,.13)
   d=vec(a,0);rt=vec(a+pi*.5,0)
   length=u(.84,1.12)*(1.76*(1-i/17)**.83+.08)
   if juvenile:length*=.7
   base=Z*z;end=base+d*length+Z*(.26-.335*length)
   pts=branch(base,end,.026,.004,-Z*length*.14,7)
   for q,pt in enumerate(pts[1:]):
    r=.117+.37*length*(1-q/8)
    for side in [-1,1]:
     v=(rt*side*.54+d*.63+Z*u(-.36,.19)).normalized()
     for n in range(12):
      pos=pt+v*(r*n/12)
      for w in ([-1] if juvenile else [-1,1]):
       light=(n/12)*.36+z*.049+d.x*.092+u(-.2,.215)
       m=blossoms[1][max(0,min(7,int(light*7.1)))]
       leaf(pos,(v*.38+vec(a+w*.89,u(.02,1.33))).normalized(),.054,u(.127,.264),m)
def sprout(young=False):
 pts=[V((.135*t-.138*sin(t*pi),0,(2.01 if young else .91)*t)) for t in [i/8 for i in range(9)]]
 stroke(pts,[.053-.024*i/8 for i in range(9)],colors('507f2e 81a127 617424'),8)
 for i in range(7 if young else 3):
  t=8-i;a=i*2.4-.04 if young else [.16,3.04,4.36][i]
  p=pts[t]
  l=u(.68,.99) if young else [1.15,.92,.65][i]
  run=vec(a,(.51 if i else 1.08) if young else [.69,.51,.41][i])
  side=V((-sin(a),cos(a),.22)) if young else V((-.42 if i==0 else .35 if i==1 else 1,.48,.83 if i!=2 else .06))
  if young:
   q=p+run*.45
   branch(p,q,.017,.009,-Z*.09,4);p=q
  center=[p+run*(l*j/9)+Z*.149*sin(pi*j/9) for j in range(10)]
  for s in [-1,1]:
   edge=[c+side*(.32*l*s*(sin(pi*j/9)**.76))-Z*.038 for j,c in enumerate(center)]
   for j in range(9):
    face([center[j],center[j+1],edge[j+1],edge[j]],mat(pick(['6fa92a','7bb32b','a4cc33'] if s==1 else ['4e961d','75a224']),.2))
  stroke(center,[.014-j*.0013 for j in range(10)],[mat('bad445')],5)
def flush():
 mesh=bpy.data.meshes.new('Arboretum')
 mesh.from_pydata(verts,[],faces)
 mesh.polygons.foreach_set('material_index',ids)
 for m in materials:mesh.materials.append(m)
 obj=bpy.data.objects.new('Study',mesh);scene.collection.objects.link(obj)
 verts.clear();faces.clear();ids.clear()
 return obj
def bamboo():
 jade=colors("325038 487c52 6ca468 416d53 79ac69 96c474 d3da7d")
 for j in range(4 if juvenile else 9):
  dx=(j-(1.5 if juvenile else 4))*.232
  origin=V((dx,u(-.28,.28),0))
  h=5.52-abs(dx)*1.37+u(-.5,.25)
  for k in range(12):
   pt=origin+V((dx*.064+u(-.008,.008),u(-.017,.017),h/12))
   r=(.056-k*.002)*(.77 if juvenile else 1)
   stroke([origin,pt-Z*.028,pt-Z*.012,pt],[r,r*.86,r*1.03,r*.86],jade[1:4],8)
   if k>3 and rand()<.86:
    for w in range(2 if k>6 and not juvenile else 1):
     a=u(-.74,.74)+pi*((k+j+w)%2)
     end=pt+vec(a,u(.28,.94))*u(.49,1.03)
     path=branch(pt,end,.022,.006,Z*.124)
     for l in range(2,7):
      off=a+u(-.95,.95)
      tip=path[l]+vec(off,u(.03,.5))*u(.28,.52)
      stroke([path[l],tip],[.012,.004],jade[1:4],5)
      for f in range(6):
       leaf(tip,vec(off+u(-1.3,1.3),u(-1.22,.19)),u(.027,.065),u(.24,.62),pick(jade),.23)
   origin=pt
def citrus(k):
 # Osmanthus, flowering crabapple, weeping cherry and parasol tree
 pal=[colors("143e2b 215f3b 387948 549753 88b853 b6cf55"),colors("772036 db2b45 f54755 ff8e8f ffc09d ffffde",.29),colors("b14f86 e092ab f8a7b7 ffc9d6 ffe0dc fff5f1",.31),colors("435437 708a45 8ea440 bbc64d d6d765 e2bc52",.17)][k-7]
 gold=colors('ff7316 ffb61c ffc02e ffe66d fff38b',.5)
 high=[4.51,4.45,4.72,5.05][k-7]
 bend=[-.12,.5,-.55,.13][k-7]
 trunk=[V((bend*(sin(5*j/9)+.6*j/9),.12*sin(j*.56),high*j/9)) for j in range(10)]
 stroke(trunk,[.22*(1-j/10)**1.25 for j in range(10)],wood,11)
 for j in range(6):
  d=vec(j*tau/6,.06)
  stroke([trunk[1],d*.25,d*.55],[.102,.081,.006],wood)
 for j in range(14 if juvenile else 22):
  t=j/(14 if juvenile else 22)
  a=2.4*j
  arm=trunk[int(2+5*t)]
  ratio=[1.77,2,2.37,2.24][k-7]*(.55 if juvenile else 1)
  dest=V((0,0,[2.1,2,2.75,2.42][k-7]+t*[2.86,2.69,1.95,2.67][k-7]))+vec(a,0)*ratio*(1-t**2)**.62
  route=branch(arm,dest,.089,.012,V((u(-.25,.25),0,u(-.6,-.18))))
  for l in range(5):
   end=dest+vec(a+l*1.5,u(-.35,1.1))*u(.28,.62)
   branch(route[3+l%3],end,.042,.006,Z*-.163)
   r=u(.32,.53)*(.59 if juvenile else 1)
   if k==9:
    for h in range(3):
     p=end+vec(h*2.1,0)*.17
     line=branch(end,p-Z*u(.23,1.61),.012,.002,vec(a,0)*.12,8)
     for f in line:petalCluster(f,.074,pal,k)
   for l2 in range(int((88 if k!=10 else 50)*(r/.34)**1.4)):
    angle=rand()*tau;slope=u(-1.4,1.4)
    d=vec(angle,slope);center=end+d*r*rand()**.4
    tint=pick(pal if not juvenile else green)
    if k in (8,9) and rand()<.26 and not juvenile:petalCluster(center,u(.056,.115),pal,k)
    else:leaf(center,d,.105 if k==10 else .052,.206 if k==10 else .14,tint,.18,3 if k==10 else 0)
    if k==7 and not juvenile and rand()<.105:petalCluster(center,.06,gold,k)
def herbs():
 green2=colors('1c4d44 2b7259 3b895f 5ba457 90ba68 bccf6a')
 for i in range(9 if juvenile else 28):
  base=vec(2.4*i,0)*(.078*i)
  top=base+Z*u(1.4,3.12)+vec(i*.5,0)*.31
  pts=branch(base,top,.036,.014,vec(i,0)*.18,12)
  for j,point in enumerate(pts[1:9]):
   a=2.4*j+i
   for h in range(5):leaf(point,vec(a+.44*(h-2),u(-.18,.7)),.112,u(.27,.62),pick(green2),.12,1)
  for j,point in enumerate(pts[8:]):
   for h in range(5):petalCluster(point+vec(h*1.25,.27)*.093,.14,blossoms[5 if i%3 else 4],4)


def render(name):
 global juvenile
 juvenile=name.startswith("twig")
 key=name.replace("twig","")
 random.seed(7741+sum(map(ord,key)))
 if name in ['shore','park']:ground(name=='park')
 else:
  width=664 if juvenile else 720 if preview else 1100
  camera(width,width,7.48,2.61,.274)
  if name=='young' or name=='bud':sprout(name=='young')
  elif key=='1':spruce()
  elif key=='6':bamboo()
  elif key=='11':herbs()
  elif int(key)>6:citrus(int(key))
  else:broad(int(key))
 obj=flush()
 scene.render.filepath=str((root if not preview else root.parents[2]/'qa')/(name+('.png' if preview else '.webp')))
 bpy.ops.render.render(write_still=True)
 bpy.data.objects.remove(obj,do_unlink=True)
def stone(center,size,colors,steps=8):
 sx,sy,sz=size;pts=[]
 for i in range(4):
  phi=[-1.32,-.36,.48,1.18][i]
  for j in range(steps):
   a=tau*j/steps+i*.23
   r=u(.86,1.14)
   pts.append(center+V((cos(a)*sx*r*cos(phi),sin(a)*sy*r*cos(phi),sz*sin(phi)*u(.89,1.14))))
 for i in range(3):
  for j in range(steps):
   v=i*steps+j;w=i*steps+(j+1)%steps
   face([pts[v],pts[w],pts[w+steps],pts[v+steps]],pick(colors))
 face(pts[-steps:],colors[-1])
def block(c,r,idx,a=0):
 x,y,z=r
 pts=[c+V((i*x*cos(a)-j*y*sin(a),j*y*cos(a)+i*x*sin(a),k*z)) for k in [-1,1] for i,j in [(-1,-1),(1,-1),(1,1),(-1,1)]]
 for group in [(3,2,1,0),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)]:face([pts[i] for i in group],idx)
def ground(park):
 ry=4.35 if park else 3.44
 rx=5.87 if park else 5.49
 camera(1160 if preview else 1760,580 if preview else 880,13,.48,.494 if park else .298)
 def rad(a):return 1+.038*cos(4*a-.27)+.026*sin(11*a+.25)+.02*sin(21*a)
 def pos(a,r):
  rr=rad(a)*r;x=cos(a)*rr*rx;y=sin(a)*rr*ry
  return V((x,y,zat(x,y,r)))
 def zat(x,y,r):
  return .024*sin(x*1.3+y*2.6)+.041*cos(x*2.25+y*1.8)-.041-.31*r**4+.1*(.5+.5*cos(x*2.71))*sin(y*2)+.29*r**2*max(0,sin(x*1.43+y*1.88+.3))
 stones=[colors('4e5955 5d6560 737264 73796b 8a8470'),colors('766959 756455 97856e 988474 968f7c'),colors('73725d 777266 82816c 918869 998a69')]
 turf=colors('456e43 5a7c3f 6c8c43 91a849 9cb648 aec252 adc94a bccf4f',.085)
 dirt=colors('4d4235 423d2e 584e38 594732 735d46')
 def tint(p):
  x,y,z=p
  return max(0,min(7,int(4+sin(3*x+y*2)*.7+cos(1.73*y)*1.2+cos(x*6-y*1.5)*.4+x*.27+u(-1.6,1.6))))
 last=[]
 for i in range(42):
  ring=[pos(j*tau/144,min(1,.001+i/39)) for j in range(144)]
  if i>=40:
   for p in ring:p.z=-.57 if i==40 else -.67;p.x*=.975 if i==40 else .941;p.y*=.975 if i==40 else .941
  if last:
   for j in range(144):
    face([last[j-1],ring[j-1],ring[j],last[j]],pick(dirt) if i>=40 else turf[tint(ring[j])])
  last=ring
 for i in range(113):
  a=tau*i/113+u(-.052,.052)
  center=pos(a,u(.954,1.034))
  s=u(.095,.35)
  if i%13==1:s*=1.44
  center.z=-.52+.03*sin(a)
  stone(center,(s*1.18,s*.93,s*.88),pick(stones))
  if rand()<.54 and s>.21:
   stone(center+Z*s*.65,(s*1.09,s*.92,s*.39),turf[1:4])
 if not park:
  for x,y,h in [(-3.68,-1.05,.53),(-3.91,-.83,.43),(-3.54,-1.54,.33),(4.53,-.56,.34),(-2.14,-2.47,.24),(-1.45,-2.83,.18)]:
   stone(V((x,y,-.11)),(h*1.08,h*.93,h),pick(stones))
 for j in range(68):
  k=rand()*tau;r=u(.72,.97);p=pos(k,r);s=u(.04,.13)
  stone(p,(s*1.06,s,s*.65),pick(stones),6)
 # Flagstone trail and shaded moss
 def path(y):return 1.15+.35*y+.17*sin(y*3) if not park else 1.38+.38*y+.28*sin(y*2)
 for i in range(17 if not park else 30):
  y=-3.29+.259*i if not park else -4.18+.259*i;x=path(y)
  r=sqrt((x/rx)**2+(y/ry)**2)
  if r>.94:continue
  p=V((x,y,zat(x,y,r)+.017));s=u(.208,.33)
  stone(p,(s,.16,.049),pick(stones[1:]))
  p.x+=s*1.05
  stone(p,(s*.45,.157,.042),pick(stones[1:]))
 blades=colors('326241 427148 578349 73933e 81ac37 9dba31 aec431 bfd337 d2db4c e4e97f',.135)
 for i in range(7600 if not park else 4600):
  a=tau*rand();r=sqrt(rand())*.992;p=pos(a,r)
  if abs(p.x-path(p.y)-.04)<.34:continue
  n=tint(p)
  size=u(.052,.25)*(.37+.69*r)
  for j in range(4):
   pos2=p+vec(rand()*tau,.0)*u(.007,.06)-Z*.032
   b=u(-.28,.42)+.18*sin(p.x*1.12)
   d=V((b,.2*cos(a*j),u(.63,1.22)))
   face([pos2-V((.021,0,0)),pos2+V((.025,0,0)),pos2+d*size],blades[max(0,min(9,n+pick([-1,0,1,3])))])
 whites=colors('fffbde fff8ef fff7cc',.62);yellows=colors('ffb510 ffc72c ffe68a',.64);purple=colors('7862ba 897add 9e9bea bfb1ff',.27)
 for group in range(45 if not park else 24):
  a=rand()*tau;r=u(.475,.9);p=pos(a,r)
  c=pick([whites,whites,yellows,purple])
  for j in range(16):
   q=p+vec(rand()*tau,0)*rand()*.64
   x,y,z=q
   k=sqrt((x/rx)**2+(y/ry)**2)
   if k>.96 or abs(x-path(y))<.39:continue
   q.z=zat(x,y,k)
   top=q+V((u(-.09,.09),u(-.043,.038),u(.115,.354)*(.6+.47*k)))
   stroke([q-Z*.063,top],[.009,.005],[pick(green)],3)
   if c==purple:
    for i in range(6):
     leaf(top+Z*(.03*i),vec(i*2,1),.033,.073,pick(c))
   else:petalCluster(top,u(.04,.076),c,0)
 # A curved wooden reading bench, textbook and a bronze lamp.
 if not park:
  origin=V((2.7,-1.17,-.06));angle=-.42
  def pt(x,y,z):return origin+V((x*cos(angle)-y*sin(angle),x*sin(angle)+y*cos(angle),z))
  def box(x,y,z,w,h,l,idx):block(pt(x,y,z),(.5*w,.5*h,.5*l),idx,angle)
  bronze=mat('493730')
  for side in [-1,1]:
   for v in [-1,1]:box(side*.61,v*.184,.125,.063,.07,.58,bronze)
   box(side*.61,.21,.558,.065,.066,.755,bronze)
   box(side*.61,.0,.352,.088,.55,.106,bronze)
  planks=colors('ac562b c37337 da8f54 e5a462')
  for i in range(4):box(0,(i-1.5)*.132,.42,1.54,.116,.06,planks[i%2+1])
  for i in range(3):box(0,.208,.628+.143*i,1.59,.063,.127,planks[i])
  for zz in [.46,.55]:box(-.33,-.04,zz,.425,.29,.023,mat('1969ab'))
  box(-.33,-.04,.50,.398,.262,.068,mat('f7e4bb'))
  box(-.33,-.186,.5,.43,.022,.092,mat('28619e'))
  block(V((-3.02,-.88,.67)),(.044,.044,.81),bronze)
  block(V((-3.02,-.88,1.37)),(.148,.147,.197),mat('ffad42',3.55))
  for i in [-1,1]:
   for j in [-1,1]:block(V((-3.02+i*.142,-.88+j*.142,1.37)),(.018,.018,.208),bronze)
   block(V((-3.02,-.88,1.37+i*.205)),(.199,.204,.036),bronze)
  stroke([V((-3.02,-.88,1.61)),V((-3.02,-.88,1.791))],[.293,.042],[bronze],4)
  stone(V((-3.02,-.88,1.797)),(.045,.045,.067),[bronze],6)


for key in sys.argv[sys.argv.index('--')+1:]:render(key)

