import {marketJobs,chatResidents,conversations} from './trades.js'
import * as T from './three.module.js'
import rig from './rig.json'
import {height} from './city.js'
const {models,names,parents,bind,frames}=rig
const geo=models.map(({p,f,j,w,uv,tag})=>{
 let g=new T.BufferGeometry()
 g.setIndex(f)
 for(let [n,v,l] of [['position',p.flat(),3],['uv',uv.flat(),2],['skinWeight',w,4],['region',tag,1]])g.setAttribute(n,new T.Float32BufferAttribute(v,l))
 g.setAttribute('skinIndex',new T.Uint16BufferAttribute(j,4));g.computeVertexNormals()
 return g
})
const tmp=new T.Quaternion(),v=new T.Vector3()
function set(b,arr){b.position.fromArray(arr);b.quaternion.fromArray(arr,3)}
const locks=new T.SphereGeometry(1,12,8)
const shades=[0x392217,0x251917,0x573720,0x5b4b3e,0x31201a].map(color=>new T.MeshStandardMaterial({color,roughness:1}))
function hairstyle(head,k,id){
 const mat=shades[id%shades.length]
 function volume(x,y,z,w,d,h){
 const lock=new T.Mesh(locks,mat);lock.position.set(x,y,z);lock.scale.set(w,d,h);head.attach(lock)
 }
 volume(0,.058,1.621,.105,.078,.119)
 volume(0,.018,1.683,.108,.117,.077)
 if(k===1||id%7===4)volume(0,.127,1.658,.075,.073,.077)
 if(k===0||id%5===3)for(let i=0;i<7;i++){
 const a=i*.51;volume(.088*Math.cos(a),-.066*Math.sin(a),1.70+.009*Math.sin(i*4),.033,.041,.045)
 }
}
function cast(body,root,k,front,back,tone,id){
 const bones=names.map(n=>{let b=new T.Bone();b.name=n;return b})
 bones.forEach((b,i)=>{set(b,bind[i]);(i===0?body:bones[parents[i]]).add(b)})
 body.updateMatrixWorld(true)
 body.bind(new T.Skeleton(bones));hairstyle(bones[4],k,id);body.frustumCulled=false
 const mat=body.material
 const wind=body.userData.wind={value:new T.Vector3()},speech=body.userData.speech={value:0}
 mat.onBeforeCompile=s=>{
 s.uniforms.speech=speech;s.uniforms.wind=wind;s.uniforms.rearMap={value:back};s.uniforms.tone={value:new T.Color(tone)}
 s.vertexShader='uniform float speech;uniform vec3 wind;attribute float region;varying float part;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\npart=region;')
 s.vertexShader=s.vertexShader.replace('#include <skinning_vertex>',`#include <skinning_vertex>
 if(region<1.5&&position.z>1.46&&position.z<1.59&&position.y<-.045){
 transformed.z-=speech*.013*(1.-smoothstep(1.5,1.59,position.z));
 }
 // A delayed response to the leg cycle, fading out above the belt.
 if(region<1.5 && position.z<1.04){
 float hem=pow(clamp((1.04-position.z)*1.5,0.,1.),1.65);
 float side=sin(atan(position.x,position.y)*5.+position.z*4.);
 float billow=.021*sin(wind.x*2.2+position.z*5.+side)+.012*sin(wind.y-position.z*4.);
 transformed.y+=hem*(billow+wind.z*.042*sin(wind.y-1.+position.z*2.));
 transformed.x+=hem*(.023*sin(wind.x*1.53-position.z*6.)+.014*side*wind.z);
 transformed.z+=hem*.014*sin(wind.x*2.5+side+position.x*14.);
 }`)
 s.fragmentShader='uniform sampler2D rearMap;varying float part;uniform vec3 tone;\n'+s.fragmentShader.replace('#include <map_fragment>',`
 vec4 pigment=part>.5?texture2D(rearMap,vMapUv):texture2D(map,vMapUv);
 vec3 base=mix(vec3(.14,.066,.034),pigment.rgb,smoothstep(.1,.9,pigment.a));
 if(part>1.5)base=part>2.5?vec3(.067,.023,.009):vec3(.39,.157,.071);
 else if(vMapUv.y<.84){
 float lum=dot(base,vec3(.28,.6,.12));
 base=mix(base,tone*lum*1.48,.65);
 }
 diffuseColor.rgb*=base*1.23;`)
 }
 root.add(body);body.rotation.x=-Math.PI/2;body.receiveShadow=body.castShadow=true
 return bones
}
const colors=[0xffe1ba,0xa66447,0xf4b359,0x326275,0x883b2b,0xf5e2c8,0x3d5964,0xdca45f,0x902d18]
export function citizens(scene,parts,front,back,routes,rand){
 let residents=[...parts.filter(m=>m.userData.person),...chatResidents()],all=[];const perform=marketJobs(scene,parts)
 const shade=new T.MeshBasicMaterial({transparent:true,depthWrite:false,color:0x241022,opacity:.85})
 shade.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>','diffuseColor.a*=pow(max(0.,1.-length(vUv-.5)*2.),1.7);\n#include <opaque_fragment>')}
 shade.defines={USE_UV:''}
 const circle=new T.PlaneGeometry(1.22,1.36)
 let total=46
 for(let i=0;i<total+residents.length;i++){
 let old=residents[i-total],k=old?old.userData.person.kind:[0,1,2,0,1,2,2,1,0,2,0,1,1,0,2,1,2,0,2][i%19]
 const root=new T.Group(),body=new T.SkinnedMesh(geo[k],new T.MeshStandardMaterial({map:front,side:T.DoubleSide,roughness:.82}))
 const bones=cast(body,root,k,front,back,colors[(i*7+Math.floor(i/4))%colors.length],i)
 scene.add(root)
 let shadow=new T.Mesh(circle,shade);shadow.rotation.x=-Math.PI/2;shadow.position.y=.026;root.add(shadow)
 if(old){
 let {x,y,z}=old.userData.person
 if(old.name==='Damon'){x=11.48;z=-73.13;root.rotation.y=0}
 if(old.name==='Myrto'){x=8.16;z=-73.11;root.rotation.y=0}
 root.position.set(x,y,z);body.name=old.name;body.castShadow=true;if(old.chat){root.rotation.y=old.side<0?.99:-1.14;parts.push(body)}
 else {scene.remove(old);parts[parts.indexOf(old)]=body}
 }else root.scale.set(.82+rand()*.28,.88+rand()*.19,.95+rand()*.1)
 all.push({root,body,bones,old,shadow,route:routes[i%routes.length],offset:i%18*1.48+Math.floor(i/18)*10.7,speed:.79+.51*((i*7)%19)/19})
 }
 let occupied=[]
 return (t,cam)=>{
 occupied.length=0
 for(let {root,old} of all)if(old)occupied.push(root.position)
 for(let actor of all){
 const {root,body,bones,old,shadow,route,offset,speed}=actor
 let phase=0,amount=0
 if(!old){
 let [x,z,a,b]=route,L=Math.hypot(a-x,b-z),u=(t*speed+offset)%(2*L+3),p=T.MathUtils.clamp(Math.min(u,2*L+1.5-u)/L,0,1),Z=z+(b-z)*p
 root.position.set(x+(a-x)*p,height(Z),Z)
 // Keep to the right on two-way lanes. Ease around stationary merchants and slower walkers.
 let dx=(a-x)/L,dz=(b-z)/L,lane=(u<L?1:-1)*.19*Math.min(1,p*L,(1-p)*L)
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
 occupied.push(root.position)
 let turn=T.MathUtils.smoothstep(u,L,L+1.5)+T.MathUtils.smoothstep(u,2*L+1.5,2*L+3)
 root.rotation.y=Math.atan2(a-x,b-z)+Math.PI*turn
 phase=(((u>L+1.5?2*L-L*p:L*p)/(1.08*root.scale.z))%1)*32
 amount=Math.min(1,Math.min(p,1-p)*L*2.25)
 shadow.rotation.x=-Math.PI/2+(Z<-34&&Z>-66?-.245*Math.cos(root.rotation.y):0)
 }
 let distance=root.position.distanceTo(cam.position)
 root.visible=old||distance<55&&distance>.85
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
 body.userData.wind.value.set(time,phase*Math.PI/16,amount)
 if(old&&perform(actor,t))continue
 bones[2].rotateY(.045*Math.sin(time*1.4))
 bones[10].rotateX(.069*Math.sin(time*1.73))
 bones[23].rotateX(-.049*Math.sin(time*1.66))
 bones[4].rotateY(.13*Math.sin(time*1.13))
 bones[2].rotateX(.012*Math.sin(time*2))
 if(old){
 bones[4].rotateX(.17+.13*Math.sin(time*.86));bones[2].rotateX(.08);
 for(let j of [10,23])bones[j].rotateX(-.24+.1*Math.sin(time*1.4+j))
 for(let j of [11,24])bones[j].rotateX(-.63-.18*Math.sin(time*1.6+j))
 }
 }
 }
}
const q=new T.Quaternion(),v2=new T.Vector3()
