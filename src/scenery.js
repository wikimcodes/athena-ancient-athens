import * as T from './three.module.js'
export function scenery(scene,market){
 const back=new T.Mesh(new T.PlaneGeometry(152,85),new T.ShaderMaterial({
 uniforms:{art:{value:market}},transparent:true,depthWrite:false,
 vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:`uniform sampler2D art;varying vec2 v;void main(){
 vec2 uv=vec2(.535+(v.x-.5)*.66,.724+(v.y-.5)*.66);
 float mask=smoothstep(.38,.455,uv.x)*(1.-smoothstep(.608,.68,uv.x))*smoothstep(.59,.655,uv.y)*(1.-smoothstep(.793,.826,uv.y));
 gl_FragColor=vec4(texture2D(art,uv).rgb,mask*smoothstep(48.,65.,-cameraPosition.z));
 #include <colorspace_fragment>
 }`}))
 back.position.set(10,10,-147);scene.add(back)
 // The backdrop stays distant. Sun shafts are depth-tested in the light pass.
}
