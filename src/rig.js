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
// UVs in the head mesh are relative to one portrait, eyes at 59% and lips at 30%.
const complexion=[0xbb7956,0xc78861,0xc08c68,0xa86845,0xd49973,0xb87753,0xc28e6e,0xb37353]
const hairColour=[0x34221b,0x291c16,0x807369,0x55301c,0x3a261b,0x593222,0x736458,0x241813]
const roles={Myrto:5,Thaleia:7,Damon:0,Kleio:4,Nikon:2,Theron:0,Philon:3,Simos:1,Doris:6,Melitta:5}
function cast(body,root,k,front,back,tone,id,face,portraits){
 const bones=names.map(n=>{let b=new T.Bone();b.name=n;return b})
 bones.forEach((b,i)=>{set(b,bind[i]);(i===0?body:bones[parents[i]]).add(b)})
 body.updateMatrixWorld(true)
 body.bind(new T.Skeleton(bones));body.frustumCulled=false
 const mat=body.material
 const wind=body.userData.wind={value:new T.Vector3()},speech=body.userData.speech={value:0}
 const brow=body.userData.blink={value:0}
 mat.onBeforeCompile=s=>{
  Object.assign(s.uniforms,{speech,wind,blink:brow,rearMap:{value:back},faces:{value:portraits},
    tint:{value:new T.Color(tone)},hair:{value:new T.Color(hairColour[face])},skin:{value:new T.Color(complexion[face])},
    portrait:{value:new T.Vector3(face%4,face<4?1:0,[1.04,.96,1.07,1,.93,1,.96,.97][face])}})
  s.vertexShader='uniform float speech;uniform vec3 wind,portrait;attribute float region;varying float part;varying vec3 restP;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
   part=region;restP=position;
   if(region>3.5&&region<5.5){
    if(region>4.5){
     transformed.xy*=1.01+.03*step(.99,portrait.z);
     transformed.z+=.007*sin(position.x*130.+position.y*173.)+.004*(portrait.z-1.)*12.;
    }
    transformed.x*=portrait.z;
    if(region<4.5&&position.y<-.05){
     transformed.z-=speech*.006*(1.-smoothstep(1.514,1.542,position.z));
    }
   }`)
  s.vertexShader=s.vertexShader.replace('#include <skinning_vertex>',`#include <skinning_vertex>
   if((region<1.5||region>5.5)&&position.z<1.04){
    float hem=pow(clamp((1.04-position.z)*1.62,0.,1.),1.55);
    float side=sin(atan(position.x,position.y)*5.+position.z*4.);
    float delayed=wind.y-(1.-position.z)*1.72;
    float billow=.009*sin(wind.x*2.2+position.z*5.+side)+.01*sin(delayed-position.z*4.);
    transformed.y+=hem*(billow+wind.z*(.047*cos(delayed)*tanh(position.x*11.)+.012));
    transformed.x+=hem*(.009*sin(wind.x*1.53-position.z*6.)+.014*side*wind.z);
    transformed.z+=hem*(.006*sin(wind.x*2.5+side+position.x*14.)+.019*wind.z*sin(delayed+side));
   }`)
  s.fragmentShader='uniform sampler2D rearMap,faces;varying float part;varying vec3 restP;uniform vec3 tint,skin,hair,portrait;uniform float blink,speech;\n'+s.fragmentShader.replace('#include <map_fragment>',`
   vec3 base;
   if(part<1.5){
    vec2 clothUV=vMapUv;
    float mid=floor(vMapUv.x*3.)/3.+.166667;
    float width=.072+.019*smoothstep(.91,1.19,restP.z);
    float du=clothUV.x-mid;
    // Fold side seams back into linen so the photographed arms stay off the skirt.
    clothUV.x=mid+sign(du)*(width-abs(abs(du)-width));
    clothUV.y=min(.766,clothUV.y);
    vec4 pigment=part>.5?texture2D(rearMap,clothUV):texture2D(map,clothUV);
    base=mix(tint*.38,pigment.rgb,smoothstep(.13,.9,pigment.a));
    float lum=dot(base,vec3(.28,.6,.12));
    float dye=smoothstep(.65,.73,abs(du)*9.);
    base=mix(base,tint*lum*1.81,.77+.1*dye);
    float fold=sin(97.*restP.x+restP.z*5.+1.4*sin(17.*restP.z));
    base*=1.07+.07*fold;
   }else if(part<2.5){
    float tinting=texture2D(faces,(vec2(.34,.435)+.05*sin(restP.xz*28.)+portrait.xy)*vec2(.25,.5)).r;
    base=skin*(.76+.39*tinting+.05*sin(61.*restP.z+restP.x*18.));
   }else if(part<3.5)base=vec3(.084,.03,.011);
   else if(part<4.5){
    vec2 uv=vMapUv;
    float lip=length((uv-vec2(.5,.298))*vec2(8.,39.));
    float eye=length((vec2(abs(uv.x-.5),uv.y)-vec2(.135,.59))*vec2(11.,24.));
    uv.y+=.058*blink*(1.-smoothstep(.45,1.12,eye));
    uv=clamp(uv,vec2(.172,.03),vec2(.828,.98));
    vec3 scan=texture2D(faces,(uv+portrait.xy)*vec2(.25,.5)).rgb;
    float mask=(1.-smoothstep(-.087,-.037,restP.y))*(1.-smoothstep(.25,.35,abs(uv.x-.5)));
    base=mix(skin,scan,mask);
    base*=1.-.79*(1.-smoothstep(.01,.09+speech*.48,lip))*mask;
    base=mix(base,hair,smoothstep(.049,.09,restP.y)*smoothstep(1.54,1.62,restP.z));
   }else if(part<5.5){
    float angle=atan(restP.x,.012-restP.y);
    float lock=angle*36.+restP.z*117.+sin(angle*9.+restP.z*54.)*3.;
    base=hair*(.995+.3*sin(lock)+.19*sin(lock*3.7)+.12*sin(lock*8.6));
   }else base=mix(tint,vec3(.92,.46,.09),.76);
   diffuseColor.rgb*=base*1.19;
  `).replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
    roughnessFactor=part>3.5&&part<4.5?.63:part>4.5?.51:.85;
  `).replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
    float edge=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.);
    totalEmissiveRadiance+=base*(part>1.5?.084:.052)+vec3(.15,.082,.026)*edge*max(0.,normal.y-normal.x*.55);
  `)
 }
 root.add(body);body.rotation.x=-Math.PI/2;body.receiveShadow=body.castShadow=true
 return bones
}
const colors=[0xffe1ba,0xb75b2e,0xe9a75d,0x266f88,0x932821,0xfaeacb,0x506f6e,0x566039,0x964b53]
export function citizens(scene,parts,front,back,routes,rand,portraits){
 let residents=[...parts.filter(m=>m.userData.person),...chatResidents()],all=[];const perform=marketJobs(scene,parts)
 const shade=new T.MeshBasicMaterial({transparent:true,depthWrite:false,color:0x241022,opacity:.85})
 shade.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>','diffuseColor.a*=pow(max(0.,1.-length(vUv-.5)*2.),1.7);\n#include <opaque_fragment>')}
 shade.defines={USE_UV:''}
 const circle=new T.PlaneGeometry(1.22,1.36)
 let total=46
 for(let i=0;i<total+residents.length;i++){
 let old=residents[i-total],k=old?old.userData.person.kind:[0,1,2,0,1,2,2,1,0,2,0,1,1,0,2,1,2,0,2][i%19]
 const root=new T.Group(),body=new T.SkinnedMesh(geo[k],new T.MeshStandardMaterial({map:front,side:T.DoubleSide,roughness:.82}))
 const face=roles[old?.name]??(old?.chat ? [[4,1],[2,6],[7,3]][old.group][old.side<0?0:1] : (k===1?4:0)+(i*3+Math.floor(i/3))%4)
 const bones=cast(body,root,k,front,back,old?.chat?[0x4585a4,0x973022,0x936427,0x356876,0x935754,0xeddfbf][old.group*2+(old.side>0?1:0)]:colors[(i*7+Math.floor(i/4))%colors.length],i,face,portraits)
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
