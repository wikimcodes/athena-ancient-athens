import * as T from './three.module.js'
const complexion=[0xb97752,0xc28461,0xba845f,0xab6747,0xd59469,0xbc7a56,0xc38d6b,0xb77352]
const hairColour=[0x39221a,0x372016,0x898178,0x54301a,0x472717,0x5a3021,0x63554a,0x311c16]
const irises=[0x663f23,0x643f25,0x656043,0x53331b,0x704121,0x5c4225,0x715330,0x4a2914]

// All facial deformation happens in bind space before skinning. The lid rims
// and the lash line converge on one arc, and the lips border the same aperture.
const pose=`
 part=region;
 restP=position;
 param=uv;
 if(region==7.||region==9.||region==14.){
   float lift=region==7.?mix(-.0046,.0068,uv.y):uv.y*(uv.y>0.?.0068:.0046);
   float f=pow(max(0.,1.-uv.x*uv.x),.75);
   transformed.z-=blink*lift*f;
   restP.z=transformed.z;
 }
 if(region==4.||region==10.||region==11.||region==15.){
   float lip=1.-smoothstep(.014,.044,abs(position.x));
   if(region==10.||region==11.)lip=max(0.,1.-uv.x*uv.x);
   float front=1.-smoothstep(-.096,-.062,position.y);
   float jaw=(1.-smoothstep(1.512,1.536,position.z))*smoothstep(1.46,1.489,position.z);
   float amount=jaw;
   if(region==10.)amount=max(0.,-uv.y)+jaw*(1.-abs(uv.y));
   if(region==11.)amount=1.-uv.y;
   transformed.z-=.006*speech*amount*lip*front;
   transformed.y+=.002*speech*jaw*lip*front;
   if(region==11.)transformed.y-=.0002*speech*lip;
 }`
const clothMotion=`
 if(region==0.&&position.z<1.04){
  float hem=pow(clamp((1.04-position.z)*1.62,0.,1.),1.55);
  float side=sin(atan(position.x,position.y)*5.+position.z*4.);
  float delayed=wind.y-(1.-position.z)*1.72;
  float billow=.009*sin(wind.x*2.2+position.z*5.+side)+.01*sin(delayed-position.z*4.);
  transformed.y+=hem*(billow+wind.z*(.034*cos(delayed)*tanh(position.x*11.)+.012));
  transformed.x+=hem*(.009*sin(wind.x*1.53-position.z*6.)+.014*side*wind.z);
  transformed.z+=hem*(.006*sin(wind.x*2.5+side+position.x*14.)+.016*wind.z*sin(delayed+side));
 }`
const helpers=`
 varying vec3 restP;
 varying vec2 param;
 flat in float part;
 uniform vec3 skin,hair,dye,sash,iris;
 uniform float blink;
 float patchAt(vec2 c,vec2 size){
  vec2 d=(vec2(abs(restP.x),restP.z)-c)/size;
  return exp(-dot(d,d));
 }
 float greekKey(vec2 p){
  vec2 g=vec2(fract(p.x),p.y);
  // Four connected strokes and two fine rails, on a woven band.
  float a=step(.10,g.x)*step(g.x,.88)*step(.69,g.y)*step(g.y,.79);
  float b=step(.78,g.x)*step(g.x,.88)*step(.21,g.y)*step(g.y,.79);
  float c=step(.32,g.x)*step(g.x,.88)*step(.21,g.y)*step(g.y,.31);
  float d=step(.32,g.x)*step(g.x,.42)*step(.21,g.y)*step(g.y,.53);
  float e=step(.32,g.x)*step(g.x,.60)*step(.43,g.y)*step(g.y,.53);
  return max(max(max(a,b),max(c,d)),max(e,step(.426,abs(g.y-.5))));
 }`
const colour=`
 vec3 base;
 vec3 brass=vec3(.74,.387,.109);
 float z=restP.z;
 if(part<1.5){
   base=dye;
   float a=atan(restP.x,-restP.y);
   float weave=sin(z*820.)*sin(a*217.)*(1.-smoothstep(.001,.008,fwidth(z)));
   base*=1.+.057*weave;
   float foldAngle=a+.098*sin(z*4.9+2.*a)+.036*sin(5.*a+3.*z);
   float recess=.5-.5*sin(14.*foldAngle);
   if(part<.5){
    float u=param.x;
    float wrap=smoothstep(-.02,.012,u)*(1.-smoothstep(.935,.978,u));
    float shadow=1.-.24*exp(-abs(u+.03)*22.);
    base=mix(base*shadow*(1.-.24*recess),sash*(.93+.083*sin(5.*3.14159*u+.8*sin(3.*a))),wrap);
    float border=(u-.018)*10.8;
    if(border>0.&&border<1.){
     float enamel=mix(greekKey(vec2(a*6.5,border)),.48,smoothstep(.12,.55,fwidth(border)));
     base=mix(base,brass,enamel*.89);
    }
    if(param.y<.033)base=mix(base,brass,.75*(1.-step(.018,abs(param.y-.018)))*(.55+.45*step(.006,abs(param.y-.018))));
    float belt=smoothstep(1.004,1.008,z)*(1.-smoothstep(1.039,1.044,z));
    base=mix(base,vec3(.135,.056,.022),belt);
    base*=1.-.125*exp(-abs(z-1.045)*48.);
   }else{
    base*=.84+.12*sin(30.*a+z*3.);
    if(z<1.255)base=mix(base,brass,.26);
   }
 }else if(part==2.||part==4.||part==14.){
  base=skin;
  if(part==4.||part==14.){
   float frontal=1.-smoothstep(-.079,-.027,restP.y);
   float cheeks=patchAt(vec2(.049,1.575),vec2(.029,.022));
   float eyes=patchAt(vec2(.034,1.609),vec2(.027,.014));
   float nose=patchAt(vec2(.0,1.563),vec2(.018,.012));
   float blush=(cheeks+.48*nose)*frontal;
   base=mix(base,skin*vec3(1.06,.7,.66),.53*blush);
   base*=1.-.39*eyes*frontal;
   base*=1.-.14*patchAt(vec2(.034,1.616),vec2(.03,.007))*frontal;
   base*=1.-.11*patchAt(vec2(.074,1.635),vec2(.023,.027))*frontal;
   base*=1.-.12*patchAt(vec2(.067,1.543),vec2(.027,.022))*frontal;
   base*=1.-.19*patchAt(vec2(.0,1.551),vec2(.015,.005))*frontal;
   base*=1.-.25*patchAt(vec2(.0,1.514),vec2(.018,.005))*frontal;
   base*=1.-.21*smoothstep(1.636,1.694,z);
   float ear=smoothstep(.067,.09,abs(restP.x))*(1.-smoothstep(.008,.025,abs(restP.y)));
   base*=mix(vec3(1.),vec3(1.,.74,.63),ear);
   if(part==14.)base*=vec3(.96,.85,.8);
  }else{
   base*=1.-.18*smoothstep(1.205,1.263,z);
  }
  base*=1.-.34*patchAt(vec2(0.,1.474),vec2(.057,.031));
 }else if(part==3.)base=vec3(.091,.035,.014);
 else if(part==5.||part==15.){
   float wave=param.x*6.2832+sin(param.y*6.)*.24;
   float groove=.16*sin(3.*wave)+.08*cos(8.*wave)+.04*sin(17.*wave);
   base=hair*(.99+groove+.16*sin(param.y*3.14159));
 }else if(part==6.)base=brass;
 else if(part==7.){
   float lid=clamp(1.-blink,0.,1.);
   vec2 eye=vec2(param.x*.015,(param.y-.4)*.0114*lid);
   eye.y-=.00105;
   float r=length(eye);
   float softness=max(.00033,min(.00125,fwidth(r)));
   vec3 pigment=iris*(.88+.37*clamp(-eye.y/.005,0.,1.));
   pigment=mix(pigment,vec3(.012,.006,.004),smoothstep(.00465,.006,r));
   pigment=mix(vec3(.006,.003,.002),pigment,smoothstep(.0024-softness,.0025+softness,r));
   base=mix(pigment,vec3(.61,.51,.41),smoothstep(.0060-softness,.0060+softness,r));
   base*=1.-.54*smoothstep(.53,1.,param.y);
   base*=1.-.4*smoothstep(.44,.95,abs(param.x));
   base+=.72*exp(-dot(eye-vec2(-.00165,.0018),eye-vec2(-.00165,.0018))/.00000115);
 }else if(part==8.)base=hair*.65;
 else if(part==9.)base=vec3(.023,.010,.006);
 else if(part==10.)base=skin*(param.y>0.?vec3(.59,.285,.34):vec3(.91,.50,.55));
 else if(part==11.)base=vec3(.052,.009,.008);
 else base=skin*vec3(.18,.08,.07);
 diffuseColor.rgb*=base*1.12;`

export function costume(body,identity,tone,wrap){
 const u=body.userData
 u.wind={value:new T.Vector3()}
 u.speech={value:0}
 u.blink={value:0}
 body.material.onBeforeCompile=s=>{
  Object.assign(s.uniforms,{wind:u.wind,speech:u.speech,blink:u.blink,
   dye:{value:new T.Color(tone)},sash:{value:new T.Color(wrap)},
   skin:{value:new T.Color(complexion[identity])},hair:{value:new T.Color(hairColour[identity])},
   iris:{value:new T.Color(irises[identity])}})
  s.vertexShader=`uniform float speech,blink; uniform vec3 wind;attribute float region;
   varying vec3 restP; flat out float part; varying vec2 param;
   `+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n'+pose)
    .replace('#include <skinning_vertex>','#include <skinning_vertex>\n'+clothMotion)
  s.fragmentShader=helpers+'\n'+s.fragmentShader
   .replace('#include <map_fragment>',colour)
   .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
      roughnessFactor=part==6.?.33:part==7.?.42:part==5.?.63:.85;`)
   .replace('#include <metalnessmap_fragment>',`#include <metalnessmap_fragment>
      if(part==6.)metalnessFactor=.36;`)
   .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
      float edge=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.);
      totalEmissiveRadiance+=base*(part==7.?.20:.083)+vec3(.17,.084,.026)*edge*max(0.,normal.y-normal.x*.55);`)
 }
}
