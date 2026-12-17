import * as T from './three.module.js'
export function lightPass(renderer,scene,camera,sun){
 const size=new T.Vector2(),spot=new T.Vector3(),direction=new T.Vector3().subVectors(sun.position,sun.target.position).normalize()
 const target=new T.WebGLRenderTarget(1,1,{depthTexture:new T.DepthTexture(1,1),samples:2,type:renderer.extensions.has('EXT_color_buffer_float')?T.HalfFloatType:T.UnsignedByteType})
 const post=new T.Scene(),ortho=new T.OrthographicCamera(-1,1,1,-1,0,1)
 const uniforms={beauty:{value:target.texture},zbuf:{value:target.depthTexture},source:{value:spot},strength:{value:0}}
 post.add(new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({uniforms,depthTest:false,depthWrite:false,
 vertexShader:'varying vec2 coord;void main(){coord=uv;gl_Position=vec4(position.xy,0.,1.);}',
 fragmentShader:`varying vec2 coord;uniform sampler2D beauty;uniform sampler2D zbuf;uniform vec3 source;uniform float strength;
 void main(){
 vec3 c=texture2D(beauty,coord).rgb;
 vec2 delta=source.xy-coord;float d=length(delta*vec2(1.6,1.));float rays=0.;
 if(strength>.001&&d<1.15){
 float jitter=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))));
 for(int i=0;i<28;i++){
 vec2 uv=coord+delta*((float(i)+jitter)*.0357);
 float z=texture2D(zbuf,uv).r;
 rays+=smoothstep(.9985,.9999,z);
 }
 c+=vec3(1.,.6,.22)*strength*(rays/28.*.63*exp(-3.9*d)+.3*exp(-8.*d));
 }
 c*=1.1-.20*dot(coord-.5,coord-.5);
 c=mix(c,vec3(dot(c,vec3(.21,.72,.07))),.088);
 c=pow(max(c,vec3(0.)),vec3(1.035));
 c=c*(1.+c*.26)/(1.+c*.62);
 gl_FragColor=vec4(c,1.);
 #include <colorspace_fragment>
 }` })))
 return ()=>{
 renderer.getDrawingBufferSize(size)
 if(target.width!==size.x||target.height!==size.y)target.setSize(size.x,size.y)
 camera.updateMatrixWorld()
 spot.copy(camera.position).addScaledVector(direction,100).project(camera).multiplyScalar(.5).addScalar(.5)
 uniforms.strength.value=spot.z<1&&spot.x>-.05&&spot.x<1.05&&spot.y>-.05&&spot.y<1.05?1:0
 renderer.setRenderTarget(target);renderer.render(scene,camera)
 renderer.setRenderTarget(null);renderer.render(post,ortho)
 }
}
