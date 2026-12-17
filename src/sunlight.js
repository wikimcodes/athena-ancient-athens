import * as T from './three.module.js'

// Tune the light across the descent. Keep the solar disc, shadows and
// depth-tested shafts on the same vector even when orbiting or travelling.
export function daylight(scene,compact){
 const sun=new T.DirectionalLight(0xffdfb4,4.15)
 const fill=new T.HemisphereLight(0xfff2e4,0xe5ae83,1.48)
 const direction=new T.Vector3(),hill=new T.Vector3(-53,38,75),market=new T.Vector3(-40,36,-86)
 const bounce=new T.DirectionalLight(0xffe3c9,1.0)
 bounce.position.set(3,5,8)
 scene.add(sun,sun.target,fill,bounce)
 sun.castShadow=true
 sun.shadow.mapSize.setScalar(compact?1536:3072)
 sun.shadow.bias=-.00014
 sun.shadow.normalBias=.012
 const sc=sun.shadow.camera
 Object.assign(sc,{near:1,far:208})
 let span=0
 scene.fog=new T.FogExp2(0xf5cea3,.009)
 function update(pos,air){
  const t=T.MathUtils.smoothstep(-pos.z,24,67)
  direction.copy(hill).lerp(market,t).normalize()
  sun.intensity=4.15+t*1.12
  bounce.intensity=.28+.72*t
  fill.intensity=1.28+.34*t
  scene.fog.density=air?.0075:.009+t*.002
  const radius=air?47:pos.z<-66?18:27
  if(radius!==span){
   span=radius
   Object.assign(sc,{left:-span,right:span,top:span,bottom:-span})
   sc.updateProjectionMatrix()
  }
  const step=2*span/sun.shadow.mapSize.x
  sun.target.position.copy(pos).divideScalar(step).round().multiplyScalar(step)
  sun.position.copy(sun.target.position).addScaledVector(direction,101)
 }
 return {direction,update}
}

export function lightPass(renderer,scene,camera,direction,compact){
 const size=new T.Vector2(),spot=new T.Vector3()
 const target=new T.WebGLRenderTarget(1,1,{depthTexture:new T.DepthTexture(1,1),samples:compact?0:2,type:!compact&&renderer.extensions.has('EXT_color_buffer_float')?T.HalfFloatType:T.UnsignedByteType})
 const post=new T.Scene(),ortho=new T.OrthographicCamera(-1,1,1,-1,0,1)
 const uniforms={beauty:{value:target.texture},zbuf:{value:target.depthTexture},source:{value:spot},strength:{value:0},ratio:{value:1}}
 post.add(new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({uniforms,depthTest:false,depthWrite:false,
 vertexShader:'varying vec2 coord;void main(){coord=uv;gl_Position=vec4(position.xy,0.,1.);}',
 fragmentShader:`varying vec2 coord;uniform sampler2D beauty;uniform sampler2D zbuf;uniform vec3 source;uniform float strength,ratio;
 void main(){
 vec3 c=texture2D(beauty,coord).rgb;
 vec2 delta=source.xy-coord;float d=length(delta*vec2(ratio,1.));float rays=0.;
 if(strength>.001&&d<1.15){
  float jitter=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))));
  const int S=${compact?10:22};
  for(int i=0;i<S;i++){
   vec2 uv=coord+delta*((float(i)+jitter)/float(S));
   rays+=smoothstep(.9987,.99991,texture2D(zbuf,uv).r);
  }
  c+=vec3(1.,.60,.22)*strength*(rays/float(S)*.57*exp(-4.6*d)+.08*exp(-9.*d));
 }
 c*=1.12-.32*dot(coord-.5,coord-.5);
 c=mix(c,vec3(dot(c,vec3(.21,.72,.07))),.055);
 c=pow(max(c,vec3(0.)),vec3(1.045,1.032,1.018));
 c=c*(1.+c*.19)/(1.+c*.63);
 gl_FragColor=vec4(c,1.);
 #include <colorspace_fragment>
 }` })))
 return ()=>{
 renderer.getDrawingBufferSize(size)
 if(target.width!==size.x||target.height!==size.y)target.setSize(size.x,size.y)
 camera.updateMatrixWorld()
 uniforms.ratio.value=size.x/size.y
 spot.copy(camera.position).addScaledVector(direction,100).project(camera).multiplyScalar(.5).addScalar(.5)
 uniforms.strength.value=spot.z<1&&spot.x>-.05&&spot.x<1.05&&spot.y>-.05&&spot.y<1.05?1:0
 renderer.setRenderTarget(target);renderer.render(scene,camera)
 renderer.setRenderTarget(null);renderer.render(post,ortho)
 }
}
