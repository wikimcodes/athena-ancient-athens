import * as T from './three.module.js'
import {height} from './city.js'
const loader=new T.TextureLoader()
const load=async path=>{const t=await loader.loadAsync(path);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t}
export const assets=Promise.all([load('maps.webp'),load('olive.webp'),load('market.webp'),fetch('visibility.bin').then(r=>r.arrayBuffer()).then(buf=>{
 const t=new T.DataTexture(new Uint8Array(buf),640,448,T.RedFormat);t.minFilter=t.magFilter=T.LinearFilter;t.needsUpdate=true;return t
}),fetch('cast.bin').then(r=>{if(!r.ok)throw new Error('Character download failed');return r.arrayBuffer()}),load('pottery.webp')])
export function surfaces(parts,map,market,ao,decoration){
 for(const m of parts){
 const ground=['Floor','Road','Market'].includes(m.name),stall=['Pots','Fruit','Cloth','Bread'].includes(m.name)
 const key=m.userData.kit||''
 if(key==='krater'){m.material.roughness=.23;m.material.metalness=.055}
 if(key==='awning')m.material.roughness=.96
 m.material.customProgramCacheKey=()=> 'atlas'+ground+stall+key
 m.material.onBeforeCompile=s=>{
 s.uniforms.decoration={value:decoration};s.uniforms.occlusion={value:ao};s.uniforms.atlas={value:map};s.uniforms.art={value:market}
 s.vertexShader='varying float modelShift;varying vec3 localP;varying vec3 wp;varying vec3 wn;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nmodelShift=(modelMatrix[3].x-11.61)/.55+.5;localP=position;wp=(modelMatrix*vec4(position,1.)).xyz;wn=mat3(modelMatrix)*normal;')
 s.fragmentShader='uniform sampler2D decoration;uniform sampler2D occlusion;varying float modelShift;varying vec3 localP;uniform sampler2D art;uniform sampler2D atlas;varying vec3 wp;varying vec3 wn;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
 vec3 N=abs(normalize(wn));
 vec2 plane=N.y>.7?wp.xz:vec2(N.x>N.z?wp.z:wp.x,wp.y);
 bool road=${ground?'true':'false'} && N.y>.88 && wp.y<=.018;
 bool wood=diffuseColor.g<.145&&diffuseColor.r>.076&&diffuseColor.r<.35;
 bool cloth=${stall?'true':'false'}&&wp.y>-6.1;
 vec2 corner=road?vec2(0.,.5):cloth?vec2(.5,0.):wood?vec2(0.):vec2(.5);
 vec2 u=plane/(road?2.32:cloth?1.4:wood?1.6:2.3);
 vec2 f=abs(mod(u,2.)-1.);
 vec3 tex=textureGrad(atlas,corner+.009+.482*f,dFdx(u)*.482,dFdy(u)*.482).rgb;
 float gray=dot(tex,vec3(.29,.57,.14));
 float patina=texture2D(atlas,vec2(.508)+.48*abs(mod(plane*.17,2.)-1.)).g;
 float grain=sin(plane.x*510.)*sin(plane.y*474.)*(1.-smoothstep(.001,.007,length(fwidth(plane))));
 gray*=.86+.26*patina;
 if(cloth)gray*=1.+grain*.15;
 if(road)gray*=.88+.21*smoothstep(.08,.62,gray);
 diffuseColor.rgb*=road?mix(vec3(gray),tex,.32)*1.86:wood?tex*3.2:cloth?vec3(gray)*1.9:vec3(.22+gray*1.43);
 ${key==='krater'?`
 float angle=atan(localP.x,localP.z);
 float axis=mod(floor(modelShift),3.);
 vec2 region=axis<.5?vec2(.556,.436):axis<1.5?vec2(.276,.267):vec2(.005,.26);
 if(localP.y>.254 && localP.y<.655 && length(localP.xz)<.259){
  float s=angle*.159155+.48+axis*.16;
  vec2 pottery=vec2(fract(s),region.x+region.y*(localP.y-.254)/.401);
  vec3 glaze=textureGrad(decoration,pottery,vec2(dFdx(s),dFdx(pottery.y)),vec2(dFdy(s),dFdy(pottery.y))).rgb;
  diffuseColor.rgb=vec3(.018,.009,.006)+glaze*vec3(1.12,1.02,.92);
 }else if(localP.y>.7&&localP.y<.755&&length(localP.xz)<.18){
  diffuseColor.rgb=texture2D(decoration,vec2(fract(angle*.48+.5),.93+.037*(localP.y-.7)/.055)).rgb;
 }`:''}
 ${key==='gallery'?`
 if(localP.y>3.864&&localP.y<4.285&&localP.z>.305){
 float u=(localP.x+1.)*.5;
 diffuseColor.rgb=texture2D(art,vec2(.75+.074*u,.694+.063*u+.049*(localP.y-3.864)/.421)).rgb;
 }`:''}
 ${key==='awning'?`
 if(localP.y>1.85)diffuseColor.rgb+=vec3(.28,.116,.017)*gray;`:''}
 if(wp.y< -7.25&&wp.z< -66.&&wp.z> -101.){
 float visibility=texture2D(occlusion,vec2((wp.x+16.)/52.,(-wp.z-66.)/35.)).r;
 diffuseColor.rgb*=mix(visibility*visibility,1.,smoothstep(-7.995,-7.25,wp.y));
 }
 float base=clamp((wp.y<-6.?wp.y+8.:wp.y)*2.,0.,1.);
 if(!road&&N.y<.8)diffuseColor.rgb*=mix(.55,1.,base);
 `).replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
 ${key==='awning'?'if(localP.y>1.85){totalEmissiveRadiance+=gray*(wp.x<10.?vec3(.83,.37,.045):vec3(.32,.24,.145));}':''}
 `).replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
 if(road)roughnessFactor=clamp(.77-.28*gray+.17*(1.-patina),.47,.92);
 if(wood)roughnessFactor=.66;
 `).replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
 vec3 dx=dFdx(vViewPosition),dy=dFdy(vViewPosition);
 vec3 R1=cross(dy,normal),R2=cross(normal,dx);
 float det=dot(dx,R1);
 normal=normalize(normal+sign(det)*min(road?.018:cloth?.006:.009,.74*length(dx))*(dFdx(gray)*R1+dFdy(gray)*R2)/max(abs(det),.00000001));`)
 }
 }
}
export function leaves(scene,parts,texture,rand,trees){
 const mat=new T.MeshStandardMaterial({map:texture,side:T.DoubleSide,alphaTest:.45,roughness:.87,emissive:0x110d03})
 const geo=new T.PlaneGeometry(1,1).translate(0,.5,0),o=new T.Object3D()
 const clusters=trees
 const m=new T.InstancedMesh(geo,mat,clusters.length*28)
 let idx=0
 for(let [x,y,z] of clusters)for(let i=0;i<28;i++){
 let a=i*2.4,q=rand()*.62
 o.position.set(x+Math.cos(a)*q,y+1.82+rand()*.58,z+Math.sin(a)*q)
 o.rotation.set(.37+rand()*.84,a,rand()-.5,'YXZ')
 o.scale.set(1.5+rand(),2+rand()*.87,1);if(z>-23)o.scale.multiplyScalar(.68+.12*Math.sin(z));o.updateMatrix()
 if(x===7.12&&i%3===1){
 o.position.set(7.08,-5.79,-74.35);o.rotation.set(.48,a,.91,'YXZ');o.scale.set(2.1,3.24,1);o.updateMatrix()
 }
 m.setMatrixAt(idx++,o.matrix)
 }
 m.castShadow=m.receiveShadow=true;m.name='Olive';scene.add(m)
 const shrub=new T.InstancedMesh(geo,mat,240)
 for(let i=0;i<240;i++){
 o.position.set((i%2?1:-1)*(12.4+rand()*2),0,rand()*42-21)
 o.rotation.set(rand()*.56,rand()*6.28,rand()-.5,'YXZ')
 o.scale.setScalar(.56+rand()*.85);o.updateMatrix();shrub.setMatrixAt(i,o.matrix)
 }
 shrub.receiveShadow=shrub.castShadow=true;scene.add(shrub)
}
