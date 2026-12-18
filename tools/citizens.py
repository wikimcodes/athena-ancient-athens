import bpy as b, json,os,sys,struct
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from portraits import head,smooth,blend
os.chdir(os.path.dirname(os.path.abspath(__file__))+'/..')
from mathutils import Vector,Matrix,Quaternion
from math import *
b.ops.wm.read_factory_settings(use_empty=True)
s=b.context.scene;s.render.fps=30;s.frame_start=1;s.frame_end=32
spec=[]
def joint(n,a,end,parent=None):spec.append((n,a,end,parent))
joint('hips',(0,0,.955),(0,0,1.06))
joint('spine',(0,0,1.06),(0,0,1.23),'hips')
joint('chest',(0,0,1.23),(0,0,1.43),'spine')
joint('neck',(0,0,1.43),(0,0,1.51),'chest')
joint('head',(0,0,1.51),(0,0,1.755),'neck')
for j in (-1,1):
 side='.L' if j>0 else '.R'
 def limb(n,a,end,parent):
  def v(t):return (t[0]*j,t[1],t[2])
  joint(n+side,v(a),v(end),parent if parent in ['hips','chest'] else parent+side)
 limb('thigh',(.094,0,.955),(.094,0,.52),'hips')
 limb('shin',(.094,0,.52),(.094,0,.085),'thigh')
 limb('foot',(.094,0,.085),(.094,-.135,.032),'shin')
 limb('toe',(.094,-.135,.032),(.094,-.205,.026),'foot')
 limb('clavicle',(.04,0,1.395),(.213,0,1.386),'chest')
 limb('upper',(.213,0,1.386),(.25,.01,1.095),'clavicle')
 limb('fore',(.25,.01,1.095),(.267,-.042,.846),'upper')
 limb('hand',(.267,-.042,.846),(.269,-.057,.75),'fore')
 for i in range(5):limb('digit'+str(i),(.269,-.10+i*.02,.774),(.258,-.116+i*.024,.699+abs(i-2)*.012),'hand')
ad=b.data.armatures.new('Citizen skeleton');arm=b.data.objects.new('Athenian • walk cycle',ad);s.collection.objects.link(arm);b.context.view_layer.objects.active=arm
b.ops.object.mode_set(mode='EDIT')
for n,a,e,pa in spec:
 q=ad.edit_bones.new(n);q.head=a;q.tail=e
 if pa:q.parent=ad.edit_bones[pa]
b.ops.object.mode_set(mode='OBJECT')
names=[q[0] for q in spec];rot=Matrix.Rotation
def R(x=0,y=0,z=0):return rot(z,4,'Z')@rot(y,4,'Y')@rot(x,4,'X')
def animate(f):
 t=f/32;ang=t*tau;sw=sin(ang);stride=cos(ang)
 root=Vector((-.023*sw,0,.89-.026*cos(ang*2)))
 O={'hips':R(0,.038*sw,-.043*stride),'spine':R(.038,-.022*sw,.023*stride),'chest':R(.05,-.035*sw,.115*stride),'neck':R(0,0,.058*stride),'head':R(.016,0,.018*stride)}
 for j in [-1,1]:
  side='.L' if j>0 else '.R'
  phase=(t+(.5 if j<0 else 0))%1
  # Linear planted phase then a smooth recovery and forward heel strike.
  if phase<.56:dy=-.302+phase*1.08;lift=0
  else:
   q=(phase-.56)/.44;dy=.3028-.6048*(q*q*(3-2*q))+.4752*q*(1-q)*(1-2*q);lift=.119*sin(q*pi)**1.6
  foot=Vector((j*.095,dy,.085+lift))
  hip=root+O['hips']@Vector((j*.094,0,0))
  axis=foot-hip
  bend=acos(min(.99999,axis.length/.87))
  along=atan2(axis.y,-axis.z)
  tilt=asin(-axis.x/axis.length)
  O['thigh'+side]=R(along)@R(0,tilt)@R(-bend)
  O['shin'+side]=R(along)@R(0,tilt)@R(bend)
  O['foot'+side]=R(.43*max(0,sin((phase-.54)*tau*1.6)) if phase>.54 else -.07*max(0,1-phase*12),0,j*.06)
  O['toe'+side]=R(0,0,j*.06)
  O['upper'+side]=R(.37*j*stride+.068,.035*j,0)
  O['fore'+side]=R(.36*j*stride-.217-.059*j*sw,.025*j)
  O['hand'+side]=R(.38*j*stride-.17,0,.1*j)
 for n,a,e,pa in spec:
  p=arm.pose.bones[n];rest=ad.bones[n].matrix_local.to_3x3()
  target=O.get(n,O.get(pa,Matrix.Identity(4))).to_3x3()
  if pa:target=O.get(pa,O.get('chest') if pa.startswith('clavicle') else Matrix.Identity(4)).to_3x3().transposed()@target
  p.rotation_quaternion=(rest.transposed()@target@rest).to_quaternion()
  p.rotation_quaternion.normalize()
  p.keyframe_insert(data_path='rotation_quaternion',frame=f+1)
  if not pa:
   p.location=rest.transposed()@(root-Vector(a));p.keyframe_insert(data_path='location',frame=f+1)
for f in range(33):animate(f)
# Build separate continuous limb and garment surfaces with smooth skin weights.
palette=[
 ('Linen',(.31,.39,.46)),('Sleeve',(.31,.39,.46)),('Skin',(.57,.267,.13)),('Sandal',(.088,.037,.018)),
 ('Face',(.57,.267,.13)),('Hair',(.046,.018,.009)),('Bronze',(.78,.4,.11)),('Eye',(.67,.61,.50)),
 ('Brow',(.046,.018,.012)),('Lash',(.025,.012,.007)),('Lip',(.49,.155,.096)),('Mouth',(.084,.015,.014)),
 ('Nostril',(.12,.044,.023)),('Fold',(.16,.083,.03)),('Lid',(.51,.205,.125)),('Beard',(.044,.018,.01))]
mats=[]
for name,col in palette:
 m=b.data.materials.new(name);m.diffuse_color=(*col,1);mats.append(m)
def mix(a,b,t):
 t=max(0,min(1,t));return {a:1-t,b:t}
def build(ident):
 k=[0,2,0,2,1,1,1,1][ident]
 pts=[];faces=[];coords=[];weights=[];slots=[]
 def tube(levels,n,w,slot,fold=0):
  for rear in [0,1]:
   base=len(pts)
   for l,row in enumerate(levels):
    z,x,y,r,d,*info=row
    for i in range(n+1):
     a=(i/n-.5)*pi;u=sin(a);v=cos(a)*(1-2*rear)
     fl=fold*(.65*sin(13*a+z*2)+.35*sin(21*a-z*4))
     X=x+u*(r+fl);Y=y-v*(d+fl)
     pts.append([X,Y,z]);weights.append(w(X,z) if callable(w) else {w:1})
     if info:
      texY,wide=info;u0=([.173,.5,.827] if not rear else [.168,.5,.832])[k]
      coords.append((u0+(1-2*rear)*u*wide,1-texY))
     else:coords.append((0,0))
     if i<n and l<len(levels)-1:
      j=base+l*(n+1)+i;quad=[j,j+1,j+n+2,j+n+1]
      faces.append(quad[::-1] if rear else quad);slots.append(slot)
   if slot==2:
    for level in [0,len(levels)-1]:
     start=base+level*(n+1);faces.append(list(range(start,start+n+1))[::(1 if rear==bool(level) else -1)]);slots.append(2)
 def torso(x,z):
  if z<.91:
   side='.L' if x>0 else '.R';factor=min(1,abs(x)*11)
   h=min(1,(.91-z)/.36)*factor;low=max(0,min(1,(.59-z)/.23))
   return {'hips':1-h,'thigh'+side:h*(1-low),'shin'+side:h*low}
  return mix('hips','spine',(z-1)/.17) if z<1.18 else mix('spine','chest',(z-1.18)/.16)
 # Chitons have connected pleat rings. Sash, belt and hem stay on the same
 # surface so there is no gap or z-fighting when the wearer takes a step.
 hem=[.46,.146,.462][k]
 N=76
 base=len(pts)
 levels=[(hem,.231,.163),(hem+.016,.233,.166)]
 for i in range(1,15):
  t=i/15;levels.append((hem+.018+(.936-hem)*t,.239-.047*t,.186-.047*t))
 levels.extend([(.97,.198,.148),(.994,.194,.145),(1.015,.182,.132),(1.046,.173,.127),(1.056,.193,.148),(1.084,.193,.151),(1.12,.182,.144),(1.166,.18,.139),(1.207,.191,.142),(1.255,.204,.153),(1.304,.214,.154),(1.34,.220,.138),(1.367,.218,.125),(1.394,.208,.113),(1.409,.187,.103),(1.414,.139,.092),(1.414,.111,.078),(1.409,.099,.066)])
 for l,(z,rx,ry) in enumerate(levels):
  for i in range(N):
   a=tau*i/N-pi
   low=1-smooth(.90,1.084,z)
   compression=1-.81*exp(-((z-1.028)/.032)**2)
   shift=sin(z*4.9+2*a)*.098+.036*sin(5*a+3*z)
   phi=14*(a+shift)
   baseFold=.62*sin(phi)+.27*sin(phi*2+.7)+.19*sin(9*a-z*6)
   drapeZ=(.965+.33*sin(a)+.051*sin(a)**2) if k!=2 else 1.16+.20*sin(a)
   u=(z-drapeZ)/(.32 if k==1 else .265)
   cover=smooth(-.02,.025,u)*(1-smooth(.92,1.,u))
   fold=(.015+.006*low)*compression*baseFold
   fl=blend(fold,.016+.013*sin(5*pi*u+.75*sin(a*3))*compression,cover)
   x=(rx+fl)*sin(a);y=-(ry+fl)*cos(a)
   Z=z+.022*max(0,1-(z-hem)/.27)*sin(a*4+.3)+smooth(1.35,1.408,z)*(.016*abs(sin(a))-.032*max(0,cos(a)))
   pts.append((x,y,Z));coords.append((u,z-hem));weights.append(torso(x,Z))
   if l:
    j=base+(l-1)*N+i;n=base+(l-1)*N+(i+1)%N
    faces.append([j,n,n+N,j+N]);slots.append(0)
 head(ident,pts,faces,coords,weights,slots)
 for j in [-1,1]:
  side='.L' if j==1 else '.R'
  # Gather the sleeve at a domed, burnished bronze fastening.
  if j==1 or k==1:
   tube([(1.404+.022*sin(a),j*.148,-.095,.023*cos(a),.013*cos(a)) for a in [-1.54,-.88,-.36,.19,.82,1.54]],12,'chest',6)
  def armweight(x,z):
   return mix('fore'+side,'upper'+side,(z-1.04)/.11) if z>.94 else mix('hand'+side,'fore'+side,(z-.817)/.079)
  # Palm, tapered wrist, forearm, elbow and biceps.
  tube([(z,j*x,y,r,d) for z,x,y,r,d in [(.758,.267,-.062,.014,.038),(.776,.269,-.058,.022,.044),(.804,.267,-.052,.023,.045),(.837,.266,-.045,.019,.031),(.854,.267,-.04,.022,.032),(.895,.265,-.032,.030,.033),(.97,.26,-.013,.041,.046),(1.019,.254,.002,.043,.05),(1.055,.251,.01,.037,.043),(1.086,.25,.012,.033,.039),(1.111,.247,.01,.038,.043),(1.153,.246,.006,.046,.053),(1.219,.237,-.004,.056,.061),(1.27,.225,-.005,.05,.058),(1.31,.216,0,.06,.065),(1.36,.201,0,.056,.067),(1.39,.192,0,.037,.038)]],16,armweight,2)
  for i in range(5):
   digit='digit'+str(i)+side
   if i==0:
    finger=[(.747,.239,-.115,.004),(.752,.24,-.113,.009),(.769,.244,-.105,.011),(.79,.252,-.091,.013),(.803,.262,-.086,.014),(.817,.267,-.075,.01)]
   else:
    z0=[0,.696,.69,.695,.707][i]
    y=-.091+(i-1)*.0205
    finger=[(z0,.244,y-.008,.003),(z0+.004,.246,y-.008,.007),(z0+.019,.255,y-.005,.008),(.733,.262,y-.002,.0085),(.756,.268,y,.0093),(.776,.269,y,.010)]
   tube([(z,j*x,y,r,r) for z,x,y,r in finger],7,digit,2)
  tube([(z,j*x,y,r,d) for z,x,y,r,d in [(1.246,.238,0,.09,.099),(1.259,.236,0,.09,.098),(1.309,.225,0,.085,.096),(1.356,.209,0,.087,.104),(1.394,.193,0,.083,.095),(1.418,.168,0,.067,.074),(1.429,.148,0,.045,.053),(1.433,.138,0,.009,.011)]],26,lambda x,z:mix('upper'+side,'chest',(z-1.31)/.12),1,.008)
  def lower(x,z):return mix('shin'+side,'thigh'+side,(z-.45)/.13)
  tube([(z,j*.094,y,r,d) for z,y,r,d in [(.055,0,.033,.044),(.12,0,.035,.045),(.22,.009,.04,.05),(.345,.014,.057,.068),(.407,.012,.061,.065),(.489,0,.047,.053),(.53,-.003,.052,.054),(.57,0,.057,.065),(.78,0,.086,.099),(.923,0,.096,.112)] if z<(hem+.105)],12,lower,2)
  for z in [.119,.149,.175]:tube([(z+a,j*.094,.003,.042,.052) for a in [0,.012]],10,'shin'+side,3)
  tube([(z,j*.094,y,w,l) for z,y,w,l in [(.017,-.073,.055,.135),(.042,-.073,.056,.13),(.069,-.063,.051,.112),(.103,-.015,.035,.056)]],12,'foot'+side,2)
  tube([(z,j*.094,-.071,.06,.145) for z in [.001,.021,.029]],12,'foot'+side,3)
  for y in [-.14,-.088]:tube([(z,j*.094,y,.056,.018) for z in [.025,.066,.074]],10,'toe'+side if y<-.12 else 'foot'+side,3)
 d=b.data.meshes.new('Draped chiton');d.from_pydata(pts,[],faces);d.update()
 ob=b.data.objects.new(['Damon','Lysias','Kleon','Eudoros','Chloe','Myrto','Ione','Daphne'][ident],d);s.collection.objects.link(ob)
 for m in mats:d.materials.append(m)
 uv=d.uv_layers.new()
 for f,slot in zip(d.polygons,slots):
  f.material_index=slot;f.use_smooth=True
  for i in f.loop_indices:uv.data[i].uv=coords[d.loops[i].vertex_index]
 vg=[ob.vertex_groups.new(name=n) for n in names]
 for i,w in enumerate(weights):
  for n,v in w.items():
   if v:vg[names.index(n)].add([i],v,'REPLACE')
 mod=ob.modifiers.new('Walk','ARMATURE');mod.object=arm
 record={'p':pts,'uv':coords,'f':[],'tag':[0]*len(pts),'j':[],'w':[]}
 for f in d.loop_triangles:
  record['f'].extend(f.vertices)
  for i in f.vertices:record['tag'][i]=f.material_index
 for w in weights:
  record['j'].extend(([names.index(n) for n in w]+[0]*4)[:4]);record['w'].extend((list(w.values())+[0]*4)[:4])
 return ob,record
models=[];characters=[]
for i in range(8):
 ob,model=build(i);characters.append(ob);models.append(model)
def trs(m):
 p,q,_=m.decompose();return [*p,q.x,q.y,q.z,q.w]
def pose(bind=False):
 out=[]
 for n,a,e,pa in spec:
  def mat(n):return ad.bones[n].matrix_local if bind else arm.pose.bones[n].matrix
  out.append(trs(mat(pa).inverted()@mat(n) if pa else mat(n)))
 return out
frames=[]
for f in range(1,33):s.frame_set(f);frames.append(pose())
def compact(item):
 if isinstance(item, float): return round(item,6)
 if isinstance(item,(list,tuple)): return [compact(e) for e in item]
 if isinstance(item,dict): return {k:compact(v) for k,v in item.items()}
 return item
# Fixed-point positions, local feature coordinates, material id and skin weights.
# A signed position unit is 1/16384 m. Each vertex occupies exactly 18 bytes.
with open('src/cast.bin','wb') as stream:
 stream.write(b'ATC1')
 for m in models:
  stream.write(struct.pack('<II',len(m['p']),len(m['f'])))
  for i,pt in enumerate(m['p']):
   ww=m['w'][4*i:4*i+4]
   quant=[round(x*255) for x in ww]
   quant[ww.index(max(ww))]+=255-sum(quant)
   stream.write(struct.pack('<5h8B',*(round(x*16384) for x in pt),*(round(x*4096) for x in m['uv'][i]),m['tag'][i],*m['j'][4*i:4*i+4],*quant[:3]))
  stream.write(struct.pack('<%dH'%len(m['f']),*m['f']))
json.dump(compact(dict(names=names,parents=[names.index(pa) if pa else -1 for n,a,e,pa in spec],bind=pose(True),frames=frames)),open('src/rig.json','w'),separators=(',',':'),default=float)
for i,ob in enumerate(characters):
 a=arm
 if i:
  a=arm.copy();a.data=ad.copy();s.collection.objects.link(a);ob.modifiers[0].object=a
 ob.parent=a;a.location.x=(i-3.5)*.91
s.frame_set(1)
b.ops.wm.save_as_mainfile(filepath=os.path.abspath('../Athena-Stylised-Cast.blend'),compress=True)
