import bpy as b, json,os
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
def material(name,col=None):
 m=b.data.materials.new(name);m.use_nodes=True;t=m.node_tree;bs=t.nodes.get('Principled BSDF')
 if col:bs.inputs['Base Color'].default_value=(*col,1);m.diffuse_color=(*col,1)
 else:
  tex=t.nodes.new('ShaderNodeTexImage');tex.image=b.data.images.load(os.path.abspath('src/'+name+'.png'));tex.image.pack();t.links.new(tex.outputs[0],bs.inputs['Base Color'])
 return m
mats=[material('people'),material('back'),material('skin',(.41,.194,.095)),material('sandal',(.085,.034,.018)),material('face',(.53,.237,.118)),material('hair',(.036,.011,.006)),material('edging',(.68,.29,.075))]
def mix(a,b,t):
 t=max(0,min(1,t));return {a:1-t,b:t}
def build(k):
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
     if slot=='face' and not rear:Y-=.029*exp(-((z-1.59)/.03)**2-(u*5)**2)
     pts.append([X,Y,z]);weights.append(w(X,z) if callable(w) else {w:1})
     if info:
      texY,wide=info;u0=([.173,.5,.827] if not rear else [.168,.5,.832])[k]
      coords.append((u0+(1-2*rear)*u*wide,1-texY))
     else:coords.append((0,0))
     if i<n and l<len(levels)-1:
      j=base+l*(n+1)+i;quad=[j,j+1,j+n+2,j+n+1]
      faces.append(quad[::-1] if rear else quad);slots.append(2 if slot=='face' and rear and z<1.56 else rear if type(slot)==str else slot)
   if slot==2:
    for level in [0,len(levels)-1]:
     start=base+level*(n+1);faces.append(list(range(start,start+n+1))[::(1 if rear==bool(level) else -1)]);slots.append(2)
 def torso(x,z):
  if z<.91:
   side='.L' if x>0 else '.R';factor=min(1,abs(x)*11)
   h=min(1,(.91-z)/.36)*factor;low=max(0,min(1,(.59-z)/.23))
   return {'hips':1-h,'thigh'+side:h*(1-low),'shin'+side:h*low}
  return mix('hips','spine',(z-1)/.17) if z<1.18 else mix('spine','chest',(z-1.18)/.16)
 hem=[.53,.173,.48][k]
 levels=[(hem+.005,.238,.174,.93), (hem+.026,.24,.175,.916)]
 for i in range(1,13):
  a=i/13;levels.append((hem+.03+(.94-hem)*a,.256-.055*a,.202-.044*a,.915-.44*a))
 levels.extend([(.98,.192,.15,.47),(1.053,.176,.133,.407),(1.12,.168,.129,.356),(1.19,.182,.14,.31),(1.28,.194,.146,.258),(1.36,.219,.129,.207),(1.402,.215,.102,.19),(1.446,.107,.071,.173),(1.46,.068,.05,.165)])
 tube([(z,0,0,rx,ry,t,.109 if z<1.35 else .103 if z<1.41 else .048) for z,rx,ry,t in levels],46,torso,'cloth',.013)
 tube([(hem+h,0,0,.243,.178) for h in [.011,.021]],46,torso,6,.013)
 tube([(1.04+h,0,0,.183-h*.106,.141-h*.09) for h in [0,.011,.027]],40,'spine',3)
 tube([(z,0,0,.062,.061) for z in (1.389,1.48,1.547)],12,'neck',2)
 # The eight faces share anatomical landmarks. Units are metres, +Z is up.
 def head():
  facewidth=(1,.927,.965)[k]
  rings=[(1.468,.012,-.072,.017),(1.48,.039,-.055,.049),(1.494,.056,-.038,.071),(1.511,.070,-.025,.087),(1.527,.075,-.017,.099),(1.538,.078,-.012,.102),(1.548,.081,-.009,.103),(1.557,.083,-.005,.106),(1.568,.086,-.003,.109),(1.578,.087,-.001,.111),(1.59,.089,0,.111),(1.602,.09,.001,.11),(1.611,.091,.002,.11),(1.618,.091,.002,.11),(1.628,.092,.002,.112),(1.635,.093,.003,.113),(1.65,.094,.004,.113),(1.68,.094,.005,.11),(1.706,.087,.006,.099),(1.727,.065,.008,.077),(1.741,.042,.008,.05),(1.75,.002,.008,.002)]
  base=len(pts);N=44
  for l,(z,r,cy,d) in enumerate(rings):
   for i in range(N):
    ang=i*tau/N
    x=sin(ang)*r;v=cos(ang);y=cy-d*v
    def bump(x0,z0,rx,rz):
     return exp(-((abs(x)-x0)/rx)**2-((z-z0)/rz)**2)
    if v>0:
     nose=.021*bump(0,1.59,.013,.042)+.018*bump(0,1.574,.014,.011)+.009*bump(.014,1.569,.008,.009)
     eyes=.009*bump(.033,1.611,.026,.015)-.006*bump(.032,1.631,.033,.011)
     jaws=.006*bump(.045,1.586,.031,.023)+.005*bump(0,1.538,.032,.019)+.006*bump(0,1.493,.033,.016)
     y+=eyes-nose-jaws
    pts.append([x*facewidth,y,z]);weights.append({'head':1})
    coords.append((.5+x*3.94,1-(.41+(1.611-z)*3.93)))
    if l:
     j=base+(l-1)*N+i;n=base+(l-1)*N+(i+1)%N
     faces.append([j,n,n+N,j+N]);slots.append(4)
  # Furrowed cap, loose swept hair over the temples, and a gathered knot.
  N=68;M=13;base=len(pts)
  for l in range(M+1):
   for i in range(N):
    a=tau*i/N;v=cos(a);u=sin(a)
    hairline=1.56+.127*max(0,v)**.5-.043*max(0,-v)+.009*sin(5*a+k)+.005*sin(13*a)
    t=l/M;theta=acos((hairline-1.628)/.145)*(1-t)
    lock=a*18+t*(7+2*sin(a*4))+1.5*sin(3*a+t*9+k)
    rr=sin(theta)*(1+.051*sin(lock)+.028*cos(lock*2)+.015*sin(29*a-22*t))
    if l==0:rr*=.96
    pts.append([.114*facewidth*u*rr,.009-.139*v*rr,1.628+(.145+.005*sin(lock)*sin(theta))*cos(theta)])
    coords.append((i/N,t));weights.append({'head':1})
    if l:
     j=base+(l-1)*N+i;n=base+(l-1)*N+(i+1)%N
     faces.append([j,n,n+N,j+N]);slots.append(5)
  # Curved ribbons follow the scalp, with tapered tips and separate profiles.
  # They share the head group, keeping every lock in the same skinned draw.
  for lockIndex in range([26,19,14][k]):
   angle=tau*lockIndex/[26,19,14][k]
   base=len(pts);N=5
   for l in range(8):
    t=l/7
    a=angle+.3*t+.085*sin(6.2*t+angle*3)
    v=cos(a);u=sin(a)
    hairline=1.56+.127*max(0,v)**.5-.043*max(0,-v)+.013*sin(5*angle+k)
    theta=acos((hairline-1.628)/.145)*(.42+.61*t)
    radial=Vector((u*sin(theta),-v*sin(theta),cos(theta)))
    across=Vector((v,u,0))
    center=Vector((.113*facewidth*radial.x,.012+.135*radial.y,1.628+.144*radial.z))
    for i in range(N):
     b0=tau*i/N
     scale=(.014+.004*sin(lockIndex*11.37))*(.18+.82*sin(pi*t)**.56)
     xyz=center+scale*(radial*(cos(b0)+.25*sin(9*t+angle))+1.3*across*sin(b0))
     pts.append(list(xyz));coords.append((i/N,t));weights.append({'head':1})
     if l:
      j=base+(l-1)*N+i;n=base+(l-1)*N+(i+1)%N
      faces.append([j,j+N,n+N,n]);slots.append(5)
  if k==1:
   tube([(1.637+.071*sin(a),0,.125,.071*cos(a),.069*cos(a)) for a in [-1.54,-1.15,-.7,-.3,.15,.6,1.05,1.54]],24,'head',5,.005)
 head()
 # Bronze shoulder fastening. The clasp shares the upper cloth weights.
 if k!=0:
  for j in ([1,-1] if k==1 else [1]):
   tube([(1.393+.024*sin(a),j*.146,-.082,.024*cos(a),.014*cos(a)) for a in [-1.55,-.85,0,.85,1.55]],10,'chest',6)
 for j in [-1,1]:
  side='.L' if j==1 else '.R'
  tube([(z,j*.092,.001,r,d) for z,r,d in [(1.55,.004,.008),(1.566,.012,.016),(1.59,.013,.019),(1.608,.011,.014),(1.614,.004,.007)]],8,'head',2)
  def armweight(x,z):
   return mix('fore'+side,'upper'+side,(z-1.04)/.11) if z>.94 else mix('hand'+side,'fore'+side,(z-.817)/.079)
  # Palm, tapered wrist, forearm, elbow and biceps.
  tube([(z,j*x,y,r,d) for z,x,y,r,d in [(.758,.267,-.062,.014,.038),(.776,.269,-.058,.022,.044),(.804,.267,-.052,.023,.045),(.837,.266,-.045,.019,.031),(.854,.267,-.04,.022,.032),(.895,.265,-.032,.030,.033),(.97,.26,-.013,.041,.046),(1.019,.254,.002,.043,.05),(1.055,.251,.01,.037,.043),(1.086,.25,.012,.033,.039),(1.111,.247,.01,.038,.043),(1.153,.246,.006,.046,.053),(1.219,.237,-.004,.056,.061),(1.27,.225,-.005,.05,.058),(1.31,.216,0,.06,.065),(1.39,.201,0,.068,.075),(1.422,.201,0,.038,.047)]],16,armweight,2)
  for i in range(5):
   digit='digit'+str(i)+side
   if i==0:
    finger=[(.747,.239,-.115,.004),(.752,.24,-.113,.009),(.769,.244,-.105,.011),(.79,.252,-.091,.013),(.803,.262,-.086,.014),(.817,.267,-.075,.01)]
   else:
    z0=[0,.696,.69,.695,.707][i]
    y=-.091+(i-1)*.0205
    finger=[(z0,.244,y-.008,.003),(z0+.004,.246,y-.008,.007),(z0+.019,.255,y-.005,.008),(.733,.262,y-.002,.0085),(.756,.268,y,.0093),(.776,.269,y,.010)]
   tube([(z,j*x,y,r,r) for z,x,y,r in finger],7,digit,2)
  tube([(z,j*x,0,r,d,t,.034) for z,x,r,d,t in [(1.26,.229,.072,.081,.267),(1.31,.224,.079,.086,.23),(1.37,.209,.084,.09,.213),(1.41,.19,.069,.068,.198),(1.431,.173,.029,.042,.193)]],14,'upper'+side,'sleeve',.006)
  def lower(x,z):return mix('shin'+side,'thigh'+side,(z-.45)/.13)
  tube([(z,j*.094,y,r,d) for z,y,r,d in [(.055,0,.033,.044),(.12,0,.035,.045),(.22,.009,.04,.05),(.345,.014,.057,.068),(.407,.012,.061,.065),(.489,0,.047,.053),(.53,-.003,.052,.054),(.57,0,.057,.065),(.78,0,.086,.099),(.923,0,.096,.112)] if z<(hem+.105)],12,lower,2)
  for z in [.119,.149,.175]:tube([(z+a,j*.094,.003,.042,.052) for a in [0,.012]],10,'shin'+side,3)
  tube([(z,j*.094,y,w,l) for z,y,w,l in [(.017,-.073,.055,.135),(.042,-.073,.056,.13),(.069,-.063,.051,.112),(.103,-.015,.035,.056)]],12,'foot'+side,2)
  tube([(z,j*.094,-.071,.06,.145) for z in [.001,.021,.029]],12,'foot'+side,3)
  for y in [-.14,-.088]:tube([(z,j*.094,y,.056,.018) for z in [.025,.066,.074]],10,'toe'+side if y<-.12 else 'foot'+side,3)
 d=b.data.meshes.new('Draped chiton');d.from_pydata(pts,[],faces);d.update()
 ob=b.data.objects.new(['Merchant','Weaver','Citizen'][k],d);s.collection.objects.link(ob)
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
for i in range(3):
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
json.dump(compact(dict(models=models,names=names,parents=[names.index(pa) if pa else -1 for n,a,e,pa in spec],bind=pose(True),frames=frames)),open('src/rig.json','w'),separators=(',',':'),default=float)
for i,ob in enumerate(characters):
 a=arm
 if i:
  a=arm.copy();a.data=ad.copy();s.collection.objects.link(a);ob.modifiers[0].object=a
 ob.parent=a;a.location.x=(i-1)*1.1
s.frame_set(1)
b.ops.wm.save_as_mainfile(filepath=os.path.abspath('../Athena-Citizens.blend'),compress=True)
