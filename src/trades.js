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
  const p={x:x+side*.57,y:-8,z,kind:(i+(side<0?2:1))%3}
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
export function marketJobs(scene,parts){
 const wheel=spindle(scene,'Damon',11.48,-72.65,-7.19,[[0,.14],[.05,.09],[.09,.24],[.125,.24],[.125,.001]],0x744221)
 const jar=spindle(scene,'Damon',11.48,-72.65,-7.065,[[0,.071],[.03,.067],[.11,.111],[.15,.106],[.19,.078],[.205,.083],[.214,.071],[.16,.061],[.044,.01]],0xad522e)
 const fruit=spindle(scene,'Myrto',8,-73,-7,[[-.04,.006],[-.02,.033],[.008,.037],[.05,.008]],0x703451)
 parts.push(wheel,jar,fruit)
 const peg=new T.Mesh(new T.BoxGeometry(.045,.008,.017),new T.MeshStandardMaterial({color:0xd5944a}));peg.position.set(.192,.126,0);wheel.add(peg)
 const clay=new T.Mesh(new T.TorusGeometry(.09,.002,6,36),jar.material);clay.rotation.x=Math.PI/2;clay.position.y=.177;jar.add(clay)
 const dough=spindle(scene,'Philon',15,-81.63,-7.19,[[-.04,.05],[0,.14],[.075,.12],[.08,0]],0xe2b37a)
 const cloth=new T.Mesh(new T.BoxGeometry(.38,.068,.28),new T.MeshStandardMaterial({color:0x997334}))
 cloth.castShadow=true;scene.add(cloth)
 return (actor,time)=>{
  const {old,bones,root}=actor
  if(old.chat){
   const line=Math.floor(time/4.4+old.group)%3
   const active=old.side===(line===1?1:-1)
   actor.body.userData.speech.value=active?Math.abs(Math.sin(time*11.8)*Math.sin(time*5.72)):0
   const t=(time%4.4)/8.8+(line===1?.5:0)
   play(bones,old.side<0?'speaking':'listening',(t+.25)%1)
   bones[4].rotateY(.04*Math.sin(time*2.43))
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
   }else{
    dough.scale.y=1+.32*Math.sin(t*Math.PI*4)
    dough.scale.x=1.2-.33*Math.sin(t*Math.PI*4)
   }
   return true
  }
  if(id==='Myrto'||id==='Thaleia'){
   const t=(time/(id==='Myrto'?3.92:5.28))%1
   play(bones,'sorting',t)
   root.updateMatrixWorld(true)
   const item=id==='Myrto'?fruit:cloth
   item.position.set(0,.092,0).applyMatrix4(bones[25].matrixWorld)
   item.position.y-=.024
   item.rotation.z=.28*Math.cos(t*6.283)
   return true
  }
  return false
 }
}
