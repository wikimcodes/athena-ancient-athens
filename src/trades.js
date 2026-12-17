import * as T from './three.module.js'
import clips from './work.json'
import {obstacles} from './city.js'

export const conversations=[
 {title:'At the market',x:9.22,z:-76,lines:[
 ['Chloe','I need a jar for the fountain. Is that tall one an amphora?'],
 ['Lysias','Yes. Look for the hydria beside it. See the third handle?'],
 ['Chloe','Two to lift it, and one to tip the water out. Now I see.']]},
 {title:'Under the colonnade',x:14.6,z:-88.4,lines:[
 ['Kleon','Why did you bring that broken pot to the square?'],
 ['Ione','My brother wants a shard for the vote. He’ll scratch a name on it.'],
 ['Kleon','For ostracism? One name could mean ten years away from Athens.']]},
 {title:'Cloth for Athena',x:-.8,z:-79.4,lines:[
 ['Daphne','How do you keep all those threads straight?'],
 ['Eudoros','The weights pull them down. We call those threads the warp.'],
 ['Daphne','And the thread that weaves across them is the weft.']]}
]
export function chatResidents(){
 return conversations.flatMap(({x,z},i)=>[-1,1].map(side=>{
  const p={x:x+side*.57,y:-8,z,kind:[[1,2],[0,1],[1,2]][i][side<0?0:1]}
  obstacles.push([p.x,z,.36,.36])
  return {name:'Chat'+i,userData:{person:p},chat:true,side,group:i}
 }))
}
function spindle(scene,name,x,z,y,profile,color){
 const mesh=new T.Mesh(new T.LatheGeometry(profile.map(([h,r])=>new T.Vector2(r,h)),44),new T.MeshStandardMaterial({color,side:T.DoubleSide,roughness:.56}))
 mesh.position.set(x,y,z);mesh.name=name;mesh.castShadow=mesh.receiveShadow=true;scene.add(mesh);return mesh
}
const temp=new T.Quaternion()
function play(bones,action,t){
 const take=clips[action],u=(t%1)*take.length,i=Math.floor(u)
 for(let j=0;j<bones.length;j++){
 let a=take[i][j],b=take[(i+1)%take.length][j]
 bones[j].quaternion.fromArray(a,3).slerp(temp.fromArray(b,3),u-i)
 }
}
// Two-segment arm solve in scene space. Blender's bones point along local +Y.
// Keeping the wrist separate lets fingers follow the changing height of the clay.
const origin=new T.Vector3(),elbow=new T.Vector3(),dir=new T.Vector3(),pole=new T.Vector3()
const palm=new T.Vector3(),wrist=new T.Vector3(),target=new T.Vector3()
const worldQ=new T.Quaternion(),localQ=new T.Quaternion(),deltaQ=new T.Quaternion()
function aim(bone,point){
 bone.getWorldPosition(origin)
 bone.getWorldQuaternion(worldQ)
 palm.set(0,1,0).applyQuaternion(worldQ)
 deltaQ.setFromUnitVectors(palm,dir.subVectors(point,origin).normalize())
 bone.parent.getWorldQuaternion(localQ)
 bone.quaternion.copy(localQ.invert()).multiply(deltaQ).multiply(worldQ)
}
function reach(bones,side,x,y,z,dx,dy,dz){
 const j=side<0?10:23,upper=bones[j],fore=bones[j+1],hand=bones[j+2]
 target.set(x,y,z)
 wrist.copy(target).addScaledVector(dir.set(dx,dy,dz).normalize(),-.115)
 upper.getWorldPosition(origin)
 const len=dir.subVectors(wrist,origin).length()
 dir.normalize()
 const a=fore.position.length(),b=hand.position.length()
 const d=T.MathUtils.clamp(len,.10,a+b-.001),along=(d*d+a*a-b*b)/(2*d)
 pole.set(side*.64,-1,-.63)
 pole.addScaledVector(dir,-pole.dot(dir)).normalize()
 elbow.copy(origin).addScaledVector(dir,along).addScaledVector(pole,Math.sqrt(Math.max(0,a*a-along*along)))
 aim(upper,elbow);aim(fore,wrist);aim(hand,target)
}
export function marketJobs(scene,parts){
 const wheel=spindle(scene,'Damon',11.48,-72.65,-7.19,[[0,.14],[.05,.09],[.09,.24],[.125,.24],[.125,.001]],0x744221)
 const jar=spindle(scene,'Damon',11.48,-72.65,-7.065,[[0,.071],[.03,.067],[.11,.111],[.15,.106],[.19,.078],[.205,.083],[.214,.071],[.16,.061],[.044,.01]],0xad522e)
 const fruit=spindle(scene,'Myrto',8,-73,-7,[[-.04,.006],[-.02,.033],[.008,.037],[.05,.008]],0x703451)
 jar.material.roughness=.35;parts.push(wheel,jar,fruit)
 const peg=new T.Mesh(new T.BoxGeometry(.045,.008,.017),new T.MeshStandardMaterial({color:0xd5944a}));peg.position.set(.192,.126,0);wheel.add(peg)
 const clay=new T.Mesh(new T.TorusGeometry(.09,.002,6,36),jar.material);clay.rotation.x=Math.PI/2;clay.position.y=.177;jar.add(clay)
 const dough=spindle(scene,'Philon',15,-81.63,-7.19,[[-.04,.05],[0,.14],[.075,.12],[.08,0]],0xe2b37a)
 const cloth=new T.Mesh(new T.BoxGeometry(.38,.068,.28),new T.MeshStandardMaterial({color:0x997334}))
 cloth.castShadow=true;scene.add(cloth)
 return (actor,time,dialogue)=>{
  const {old,bones,root}=actor
  if(old.chat){
   const line=dialogue?.group===old.group?dialogue.line:Math.floor(time/4.4+old.group)%3
   const active=old.side===(line===1?1:-1)
   actor.body.userData.speech.value=active?Math.abs(Math.sin(time*11.8)*Math.sin(time*5.72)):0
   const t=(time/8.8+old.group*.35)%1
   const sway=actor.sway=T.MathUtils.damp(actor.sway??0,active?1:0,6,Math.min(.1,time-(actor.t??time)))
   actor.t=time
   play(bones,old.side<0?'speaking':'listening',(t+.25)%1)
   const beat=time*(2.38+.21*old.group)
   bones[4].rotateY(.06*Math.sin(beat*.7)-old.side*.105)
   bones[4].rotateX(.017*Math.sin(beat)+.10*(1-sway)*Math.pow(Math.max(0,Math.sin(beat*1.4)),5))
   bones[1].rotateX(.021+.043*sway*Math.sin(beat*.7))
   const arm=old.side===1?10:23
   bones[arm+1].rotateX(-.23*sway*(1+.6*Math.sin(beat)))
   bones[arm+2].rotateY(old.side*.48*sway*Math.sin(beat*1.3))
   return true
  }
  const id=old.name
  if(id==='Damon'||id==='Philon'){
   const t=(time/(id==='Damon'?4.7:3.3))%1
   play(bones,'wheel',t)
   if(id==='Damon'){
    wheel.rotation.y=jar.rotation.y=time*5+.48*Math.sin(time*2.4)
    jar.scale.y=.91+.18*Math.sin(t*Math.PI*4)
    jar.scale.x=jar.scale.z=1.01+.095*Math.cos(t*Math.PI*4)
    for(const side of [-1,1]){
     const h=.142+.04*Math.sin(t*Math.PI*4+side*.41)
     const r=(.117-.51*Math.max(0,h-.136))*jar.scale.x
     reach(bones,side,11.48+side*r,-7.065+h*jar.scale.y,-72.667,-side*.40,-.55,1)
    }
   }else{
    dough.scale.y=1+.32*Math.sin(t*Math.PI*4)
    dough.scale.x=1.2-.33*Math.sin(t*Math.PI*4)
    for(const side of [-1,1])reach(bones,side,15+side*.065*dough.scale.x,-7.19+.083*dough.scale.y,-81.63,-side*.18,-.78,.7)
   }
   return true
  }
  if(id==='Myrto'||id==='Thaleia'){
   const t=(time/(id==='Myrto'?3.92:5.28))%1
   play(bones,'sorting',t)
   const cycle=t*6.2831853,lift=Math.pow(Math.sin(cycle),2)
   // Move between the two piles, release during the return.
   const reachX=root.position.x-.188*Math.cos(cycle)
   reach(bones,1,reachX,-7.018+.215*lift,id==='Myrto'?-72.57:-81.53,-.22,-.68,.83)
   root.updateMatrixWorld(true)
   const item=id==='Myrto'?fruit:cloth
   item.visible=t<.51
   item.position.set(0,.123,0).applyMatrix4(bones[25].matrixWorld)
   item.position.y-=.033
   item.rotation.z=.28*Math.cos(t*6.283)
   return true
  }
  return false
 }
}
