import {marketJobs,chatResidents,conversations} from './trades.js'
import * as T from './three.module.js'
import rig from './rig.json'
import {height} from './city.js'
import {decodeCast} from './cast.js'
import {costume} from './costume.js'
const {names,parents,bind,frames}=rig
const tmp=new T.Quaternion(),v=new T.Vector3()
function set(b,arr){b.position.fromArray(arr);b.quaternion.fromArray(arr,3)}
const roles={Myrto:5,Thaleia:7,Damon:0,Kleio:4,Nikon:2,Theron:0,Philon:3,Simos:1,Doris:6,Melitta:5}
function cast(body,root,face,tone,wrap){
 const bones=names.map(n=>{let b=new T.Bone();b.name=n;return b})
 bones.forEach((b,i)=>{set(b,bind[i]);(i===0?body:bones[parents[i]]).add(b)})
 body.updateMatrixWorld(true)
 body.bind(new T.Skeleton(bones))
 body.boundingSphere=new T.Sphere(new T.Vector3(0,0,.9),1.21)
 costume(body,face,tone,wrap)
 root.add(body);body.rotation.x=-Math.PI/2;body.receiveShadow=body.castShadow=true
 return bones
}
const colors=[
 [0xe8cfac,0x8a4734],[0x9a4935,0xc17a46],[0xd3a069,0x8a5839],
 [0x496675,0x779597],[0x863935,0x5c2f27],[0xf0dfbf,0xc6ae89],
 [0x617973,0x3b575c],[0x717352,0x50543b],[0x9a6055,0xd5a878]]
const speakers=[[0x9b9eaa,0x5084a6],[0x71383b,0x50282c],[0xb8844d,0x765432],
 [0x48727a,0x8da6a0],[0xa3564e,0x783c40],[0xe6d2ac,0x985a36]]
export function citizens(scene,parts,routes,rand,castData){
 const geo=decodeCast(castData)
 let residents=[...parts.filter(m=>m.userData.person),...chatResidents()],all=[];const perform=marketJobs(scene,parts)
 const shade=new T.MeshBasicMaterial({transparent:true,depthWrite:false,color:0x241022,opacity:.85})
 shade.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>','diffuseColor.a*=pow(max(0.,1.-length(vUv-.5)*2.),1.7);\n#include <opaque_fragment>')}
 shade.defines={USE_UV:''}
 const circle=new T.PlaneGeometry(1.22,1.36)
 let total=46
 for(let i=0;i<total+residents.length;i++){
 let old=residents[i-total],k=old?old.userData.person.kind:[0,1,2,0,1,2,2,1,0,2,0,1,1,0,2,1,2,0,2][i%19]
 const face=roles[old?.name]??(old?.chat ? [[4,1],[2,6],[7,3]][old.group][old.side<0?0:1] : (k===1?4:0)+(i*3+Math.floor(i/3))%4)
 const root=new T.Group(),body=new T.SkinnedMesh(geo[face],new T.MeshStandardMaterial({side:T.DoubleSide,roughness:.82}))
 const [tone,wrap]=old?.chat?speakers[old.group*2+(old.side>0?1:0)]:colors[(i*7+Math.floor(i/4))%colors.length]
 const bones=cast(body,root,face,tone,wrap)
 scene.add(root)
 let shadow=new T.Mesh(circle,shade);shadow.rotation.x=-Math.PI/2;shadow.position.y=.026;root.add(shadow)
 if(old){
 let {x,y,z}=old.userData.person
 if(old.name==='Damon'){x=11.48;z=-73.13;root.rotation.y=0}
 if(old.name==='Myrto'){x=8.16;z=-73.11;root.rotation.y=0}
 root.position.set(x,y,z);body.name=old.name;body.castShadow=true;if(old.chat){root.rotation.y=old.side<0?.99:-1.14;parts.push(body)}
 else {scene.remove(old);parts[parts.indexOf(old)]=body}
 }else root.scale.set(.82+rand()*.28,.88+rand()*.19,.95+rand()*.1)
 all.push({id:i,root,body,bones,old,shadow,route:routes[i%routes.length],offset:i%18*1.48+Math.floor(i/18)*10.7,speed:.79+.51*((i*7)%19)/19})
 }
 let occupied=[]
 return (t,cam,dialogue,focus)=>{
 occupied.length=0
 for(let {root,old} of all)if(old)occupied.push(root.position)
 for(let actor of all){
 const {root,body,bones,old,shadow,route,offset,speed}=actor
 let phase=0,amount=0
 if(!old){
 let [x,z,a,b]=route,L=Math.hypot(a-x,b-z),u=(t*speed+offset)%(2*L+3),p=T.MathUtils.clamp(Math.min(u,2*L+1.5-u)/L,0,1),Z=z+(b-z)*p
 root.position.set(x+(a-x)*p,height(Z),Z)
 // Keep to the right on two-way lanes. Ease around stationary merchants and slower walkers.
 let dx=(a-x)/L,dz=(b-z)/L,lane=(u<L?1:-1)*.28*Math.min(1,p*L,(1-p)*L)
 root.position.x-=lane*dz;root.position.z+=lane*dx
 for(const near of occupied){
 let X=root.position.x-near.x,Z0=root.position.z-near.z
 if(Math.abs(X)>1.3||Math.abs(Z0)>1.3)continue
 let along=X*dx+Z0*dz,across=Z0*dx-X*dz
 let gap=.68*(1-T.MathUtils.smoothstep(Math.abs(along),.15,1.3))
 if(Math.abs(across)<gap){
 let push=(across<0?-1:1)*(gap-Math.abs(across))
 root.position.x-=push*dz;root.position.z+=push*dx
 }
 }
 for(const pair of conversations){
 const X=root.position.x-pair.x,Z0=root.position.z-pair.z
 const margin=1-T.MathUtils.smoothstep(Math.abs(Z0),.32,1.88)
 const side=(x+a)*.5<pair.x?-1:1
 if(Math.abs(dx)<.5&&margin&&Math.abs(X)<1.28)root.position.x+=(side*1.28-X)*margin
 else if(Math.abs(dx)>.5&&Math.abs(Z0)<.86)root.position.z+=(Z0<0?-1:1)*(.86-Math.abs(Z0))*(1-T.MathUtils.smoothstep(Math.abs(X),.6,2.15))
 }
 // Keep a clear sight line between the player and the pair during dialogue.
 if(focus){
  if(Math.abs(dx)<.5){
   const width=1.78*(1-T.MathUtils.smoothstep(Math.abs(root.position.z-focus.z-.36),1.98,3.36))
   const side=x<focus.x?-1:1
   if(Math.abs(x-focus.x)<1.78&&width>0&&side*(root.position.x-focus.x)<width)root.position.x=focus.x+side*width
  }else if(z>=focus.z-1.5&&z<focus.z+3.75){
   // A walker crossing the line of sight follows an arc behind the pair.
   const arc=1-T.MathUtils.smoothstep(Math.abs(root.position.x-focus.x),1.48,4.8)
   root.position.z=T.MathUtils.lerp(root.position.z,focus.z-1.59,arc)
  }
 }
 const step=actor.lastT===undefined?1:1-Math.exp(-Math.min(.1,t-actor.lastT)*8.5)
 if(actor.prev)root.position.lerp(actor.prev,1-step)
 else actor.prev=new T.Vector3()
 actor.prev.copy(root.position);actor.lastT=t
 occupied.push(root.position)
 let turn=T.MathUtils.smoothstep(u,L,L+1.5)+T.MathUtils.smoothstep(u,2*L+1.5,2*L+3)
 root.rotation.y=Math.atan2(a-x,b-z)+Math.PI*turn
 phase=(((u>L+1.5?2*L-L*p:L*p)/(1.08*root.scale.z))%1)*32
 amount=Math.min(1,Math.min(p,1-p)*L*2.25)
 shadow.rotation.x=-Math.PI/2+(Z<-34&&Z>-66?-.245*Math.cos(root.rotation.y):0)
 }
 let distance=root.position.distanceTo(cam.position)
 root.visible=!!old||distance<49&&distance>.68
 body.castShadow=distance<27
 if(distance>21&&actor.updated&&t-actor.updated<.06)continue
 actor.updated=t
 if(!root.visible)continue
 let frame=Math.floor(phase),fraction=phase-frame
 for(let j=0;j<bones.length;j++){
 let bone=bones[j],a=frames[frame][j],b=frames[(frame+1)%32][j]
 set(bone,bind[j])
 if(amount>0){
 bone.position.lerp(v.fromArray(a).lerp(v2.fromArray(b),fraction),amount)
 tmp.fromArray(a,3).slerp(q.fromArray(b,3),fraction);bone.quaternion.slerp(tmp,amount)
 }
 }
 let time=t+offset
 const rhythm=time*(.88+.035*(actor.id%7))
 const blinkCycle=(rhythm+actor.id*.542)%4.75
 body.userData.blink.value=Math.max(0,1-Math.abs(blinkCycle-.11)/.097)
 body.userData.wind.value.set(time,phase*Math.PI/16,amount)
 const atWork=old&&perform(actor,t,dialogue)
 if(!atWork){
  const stride=Math.cos(phase*Math.PI/16)*amount
  const rest=1-amount
  const glance=.13*Math.sin(rhythm*.79)+.095*Math.sin(rhythm*.36+1)
  bones[0].position.x+=rest*.023*Math.sin(rhythm*1.07)
  bones[1].rotateX(.015*Math.sin(rhythm*2.1)+.025*rest)
  bones[2].rotateY(glance*.35+.032*stride)
  bones[2].rotateX(.019*Math.sin(rhythm*1.52))
  bones[4].rotateY(glance+.28*rest*Math.sin(rhythm*.88))
  bones[4].rotateX(.036*Math.sin(rhythm*1.6)+.08*rest)
  for(let side of [-1,1]){
   const j=side===1?23:10
   bones[j].rotateX(.075*side*stride-.11*rest+.025*Math.sin(rhythm*1.7+side))
   bones[j+1].rotateX(.05*Math.sin(rhythm*1.77+side)-rest*(old?.56:.19))
   bones[j+2].rotateY(.14*side*Math.sin(rhythm*1.3))
  }
 }
 // Curl from the first knuckle. The thumb opposes the other four fingers.
 if(distance<11){
  for(const j of [13,26]){
   const side=j===13?1:-1
   const grip=old?.23+.11*Math.sin(rhythm*3.1):.19+.08*Math.sin(rhythm*1.9)
   bones[j].rotateZ(-side*.16)
   for(let d=1;d<5;d++)bones[j+d].rotateZ(side*grip*(.65+.105*d))
  }
 }

 }
 }
}
const q=new T.Quaternion(),v2=new T.Vector3()
