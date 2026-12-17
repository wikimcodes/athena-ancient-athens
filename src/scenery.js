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
 // Soft atmospheric glare, kept in world space above the market.
 const glow=new T.Sprite(new T.SpriteMaterial({map:halo(),blending:T.AdditiveBlending,depthWrite:false,opacity:.84}))
 glow.position.set(7.92,-5.15,-75.95);glow.scale.setScalar(6.2);scene.add(glow)
}
function halo(){
 const c=document.createElement('canvas');c.width=c.height=256;let x=c.getContext('2d'),g=x.createRadialGradient(128,128,0,128,128,128)
 g.addColorStop(0,'#fff3b4');g.addColorStop(.16,'#ffb4599a');g.addColorStop(.54,'#ff93352d');g.addColorStop(1,'#ff891000');x.fillStyle=g;x.fillRect(0,0,256,256);return new T.CanvasTexture(c)
}
