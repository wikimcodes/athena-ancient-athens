import * as T from './three.module.js'
import kit from './kit.json'
import {height} from './city.js'
export function architecture(scene,parts){
 for(const [key,objects] of Object.entries(kit)){
 const p=[],c=[]
 for(const [hex,v,f] of objects){let col=new T.Color('#'+hex)
 for(let tri of f)for(let i of tri){p.push(...v[i]);c.push(...col.toArray())}}
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(p,3));geo.setAttribute('color',new T.Float32BufferAttribute(c,3));geo.computeVertexNormals()
 function place(x,y,z,r,n,k=1){
 let m=new T.Mesh(geo,new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide}));m.position.set(x,y,z);m.rotation.y=r;m.scale.setScalar(k);m.name=n;m.userData.kit=key;m.castShadow=m.receiveShadow=true;scene.add(m);parts.push(m)
 }
 if(key==='awning')for(let [n,x,z] of [['Fruit',6.85,-73],['Pots',13.15,-73],['Cloth',5,-82],['Bread',15,-82]])place(x,-8,z,0,n)
 if(key==='gallery')for(let j=0;j<10;j++)place(16.8,-8,-75.2-j*2,-Math.PI/2,'Stoa')
 if(key==='figs')for(let i=0;i<5;i++)place(5.79+i*.742,-7.19,-72.15,0,'Fruit',.93)
 if(key==='krater')for(let i=0;i<6;i++)if(i!==2)place(11.61+i*.55,-7.19,-72.24,0,'Pots',[.55,1.18,.75,1.07,.91,.75][i])
 if(key==='relief')for(let s of [-1,1])place(0,5.96,s*13.43,s<0?Math.PI:0,'Pediment')
 if(key.startsWith('house')){
 let k=+key.at(-1)
 for(let i=k;i<12;i+=3){
 place(-17+i*5,-10.6,-104.5,0,'Home')
 place(-17+i*5,-11,-111,0,'Home',1.38)
 if(i<8)for(let side of [-1,1])place(10+side*28,-8,-68-i*5,-side*Math.PI/2,'Home')
 if(i<6)for(let side of [-1,1])place(10+side*15,-1.5-i*1.25,-37-i*5,-side*Math.PI/2,'Home')
 }
 }
 }
}
const noise=`
float hash(vec2 p){vec3 a=fract(vec3(p.xyx)*.1031);a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
float noise2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
float fb(vec2 p){return noise2(p)*.5+noise2(p*2.1)*.25+noise2(p*4.3)*.125+noise2(p*9.2)*.0625+noise2(p*18.5)*.03125;}`
export function dusk(scene,direction){
 const sky=new T.Mesh(new T.SphereGeometry(380,40,32),new T.ShaderMaterial({uniforms:{solar:{value:direction}},side:T.BackSide,vertexShader:'varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:noise+`
 uniform vec3 solar;varying vec3 v;
 void main(){
 vec3 d=normalize(v);float h=max(d.y,.001);
 float sun=max(0.,dot(d,normalize(solar)));
 vec3 col=mix(vec3(1.,.84,.63),vec3(.33,.47,.65),smoothstep(.0,.63,pow(h,.77)));
 vec2 uv=d.xz/(h+.06)*vec2(1.3,2.7);
 float f=fb(uv+fb(uv*1.7)*.83);
 vec3 cloud=mix(vec3(1.,.85,.7),vec3(.57,.49,.61),smoothstep(.46,.8,f));
 col=mix(col,cloud,.89*smoothstep(.456,.635,f)*smoothstep(.0,.15,h));
 col+=vec3(1.,.56,.22)*(.41*pow(sun,9.)+.74*pow(sun,125.))+vec3(1.)*smoothstep(.99965,.99988,sun);
 gl_FragColor=vec4(col,1.);
 }`}))
 scene.add(sky)
 return sky
}
export const routes=[
 [8.1,-75,8.1,-90],[9.4,-87,9.4,-75],[10.68,-75,10.68,-90],[12,-88,12,-75],
 [-3,-77,15,-77],[15,-79,1,-79],[3,-87,15,-87],[15,-90,-5,-90],
 [9,-36,9,-65],[11,-64,11,-35],[13,-37,13,-65],
 [9.3,13,9.3,-26],[-9,-18,-9,14],[-6,17,6,17],[-6,-19,8,-19],
 [2,-93,22,-93],[20,-68,20,-87],[-2,-87,-2,-69]]
