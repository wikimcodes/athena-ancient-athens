import * as T from './three.module.js'

// Match the three handles in Chloe's clue. The two low handles take the
// weight of the water. The upright handle is used when tipping the vessel.
export function details(scene,parts,art){
 const make=(geometry,material,name,x,y,z)=>{
  const mesh=new T.Mesh(geometry,material)
  mesh.position.set(x,y,z);mesh.name=name
  mesh.castShadow=mesh.receiveShadow=true
  scene.add(mesh);parts.push(mesh)
  return mesh
 }
 const black=new T.MeshStandardMaterial({color:0x261914,roughness:.28,side:T.DoubleSide})
 const clay=new T.MeshStandardMaterial({color:0xbb582c,roughness:.5})
 function hydria(x,y,z,rot,name,scale){
  const shape=[[.13,0],[.13,.03],[.091,.049],[.114,.088],[.189,.201],[.213,.319],[.202,.396],[.172,.438],[.097,.486],[.082,.545],[.09,.592],[.113,.608],[.113,.634],[.083,.635],[.065,.59],[.075,.519],[.149,.436],[.12,.24],[.002,.145]]
  const geo=new T.LatheGeometry(shape.map(v=>new T.Vector2(...v)),64)
  const uv=geo.attributes.uv
  const map=art.clone();map.wrapS=T.RepeatWrapping;map.needsUpdate=true
  for(let i=0;i<uv.count;i++){
   const h=geo.attributes.position.getY(i)
   uv.setXY(i,uv.getX(i)+.89,.004+.25*T.MathUtils.clamp((h-.105)/.308,0,1))
  }
  const slip=black.clone();slip.color.set(0xf5d6b2);slip.map=map
  const body=make(geo,slip,name,x,y,z)
  body.scale.setScalar(scale);body.rotation.y=rot;body.userData.hydria=name==='Pots'
  function child(g,m){
   const piece=make(g,m,name,x,y,z)
   piece.rotation.y=rot;piece.scale.setScalar(scale)
  }
  for(const s of [-1,1]){
   const curve=new T.CatmullRomCurve3([[.183,.265],[.26,.292],[.271,.365],[.24,.378],[.198,.347]].map(([a,b])=>new T.Vector3(s*a,b,0)))
   child(new T.TubeGeometry(curve,18,.021,9),black)
  }
  const loop=new T.CatmullRomCurve3([[.42,-.164],[.492,-.234],[.578,-.225],[.61,-.155],[.595,-.083]].map(([a,b])=>new T.Vector3(0,a,b)))
  child(new T.TubeGeometry(loop,20,.022,9),black)
  for(const [h,r] of [[.054,.102],[.404,.201],[.502,.095],[.608,.111]])child(new T.TorusGeometry(r,.005,6,48).rotateX(Math.PI/2).translate(0,h,0),clay)
 }
 hydria(12.71,-7.19,-72.24,.62,'Pots',1.03)
 hydria(-8.86,-7.44,-78.43,-.52,'Fountain',.9)

 // Continuous narrative paintings under the shaded portico.
 for(let i=0;i<8;i++){
  const g=new T.PlaneGeometry(3.57,2.34)
  const uv=g.attributes.uv
  for(let j=0;j<uv.count;j++){
   const band=i===0||i===7?1:0
   const spans=[[.018,.482],[.053,.226],[.238,.484],[.501,.731],[.734,.99],[.053,.226],[.238,.484],[.514,.986]]
   const [offset,end]=spans[i]
   uv.setXY(j,offset+uv.getX(j)*(end-offset),band?.276+.265*uv.getY(j):.557+.437*uv.getY(j))
  }
  const mat=new T.MeshStandardMaterial({map:art,roughness:.97,color:0xffe9c6,emissive:0x341b10})
  make(g,mat,'Stoa',-4+i*4,-6.02,-99.672)
 }

 // The fountain has a lit water surface and three independent streams.
 const water=new T.MeshStandardMaterial({color:0x419e9e,roughness:.18,metalness:.18,emissive:0x123338})
 const clock={value:0}
 water.onBeforeCompile=s=>{
  s.uniforms.clock=clock
  s.fragmentShader='uniform float clock;\n'+s.fragmentShader.replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
   vec3 wp=(vec4(-vViewPosition,1.)*viewMatrix).xyz+cameraPosition;
   vec2 offset=vec2(mod(wp.x+1.,2.)-1.,wp.z+79.47);
   float dist=length(offset);
   float ripples=sin(dist*75.-clock*9.)*exp(-dist*3.);
   float shimmer=sin(24.*wp.x+clock*1.8)*sin(17.*wp.z-clock*2.);
   normal=normalize(normal+vec3(.13*shimmer,.17*ripples,.05*shimmer));
   diffuseColor.rgb+=vec3(.38,.6,.55)*(.42*ripples+.08*shimmer+.45*exp(-14.*dist));`)
 }
 const surface=make(new T.PlaneGeometry(5.77,1.32).rotateX(-Math.PI/2),water,'Fountain',-8,-7.389,-79)
 surface.castShadow=false
 const stream=new T.MeshStandardMaterial({color:0xb5f0ec,emissive:0x317489,roughness:.15,transparent:true,opacity:.72,depthWrite:false})
 const pours=[]
 for(const x of [-10,-8,-6]){
  pours.push(make(new T.CylinderGeometry(.033,.046,.89,12),stream,'Fountain',x,-6.943,-79.46))
  make(new T.TorusGeometry(.064,.012,8,28),new T.MeshStandardMaterial({color:0x83562b,metalness:.6,roughness:.38}),'Fountain',x,-6.494,-79.446)
 }
 return t=>{
  clock.value=t
  pours.forEach((m,i)=>{m.scale.x=m.scale.z=.97+.083*Math.sin(t*11+i*1.7)})
 }
}
