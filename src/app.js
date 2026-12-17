import {conversations} from './trades.js'
import {lightPass} from './sunlight.js'
import {scenery} from './scenery.js'
import {citizens} from './rig.js'
import {assets,leaves,surfaces} from './photography.js'
import {architecture,dusk,routes} from './life.js'
import {city,groves,obstacles,height,discoveries,tasks} from './city.js'
import * as T from './three.module.js'
const $=id=>document.getElementById(id)
const notes={...discoveries,
 Parthenon:['The Parthenon','Temple of Athena','Athenians built this temple for Athena, their city’s protector. Inside stood a huge statue of the goddess dressed in gold and ivory. The building also safeguarded treasure. Most visitors experienced the sanctuary from outside.'],
 Columns:['Doric columns','Supporting the roof','Look for the grooves running down each shaft. Called flutes, they make light and shadow shift as you walk. These columns support the stone beams above them. Count eight across the front and seventeen along each side, including the corners.'],
 Pediment:['The pediments','Stories in stone','The triangular spaces beneath the roof held sculptures. The east end showed Athena’s birth. The west showed her contest with Poseidon for Athens. The sculpture groups are omitted here. Which story would you put above the entrance?'],
 Steps:['The marble steps','A platform for the temple','Three tiers lift the building above the surrounding rock. The top level, called the stylobate, carries the columns. On the real Parthenon it curves gently upwards toward the middle, a detail that is hard to spot even in person.'],
 Metopes:['Metopes & triglyphs','Myths above the columns','The square panels are metopes. Carved battles between figures such as Greeks and Amazons filled them. The grooved blocks between them are triglyphs. Ancient sculptors used colour and metal details. The colours here are an interpretation.'],
 Amphora:['The amphora','Trade & festival prizes','Greeks used two-handled jars to store and transport goods such as oil and wine. Winners at the Panathenaic Games received special amphorae filled with olive oil. These simplified jars mark learning stops, and their placement is imagined.']
}
const seen=new Set(JSON.parse(localStorage.athena||'[]')),names=Object.keys(notes)
const heard=new Set(JSON.parse(localStorage.athenaTalk||'[]'))
let rewardTimer
function totals(){
 const found=names.filter(n=>seen.has(n)).length,solved=Object.keys(tasks).filter(n=>localStorage['solved'+n]==='1').length
 return {found,solved,points:10*found+30*solved+20*heard.size,max:10*names.length+30*Object.keys(tasks).length+20*conversations.length}
}
function count(){
 const {found,points}=totals()
 $('count').textContent=found+' / '+names.length
 $('score').textContent='✦  '+points+' pts'
}
function reward(amount,title){
 count()
 const toast=$('reward'),{points,max}=totals()
 clearTimeout(rewardTimer)
 toast.textContent='+'+amount+' pts　'+(points===max?'All of Athens discovered!':title)
 toast.classList.add('appear')
 rewardTimer=setTimeout(()=>toast.classList.remove('appear'),2500)
}
$('score').onclick=()=>{
 const {found,solved,points,max}=totals()
 show('<small>YOUR JOURNEY</small><h2>'+points+' / '+max+' pts</h2><progress max="'+max+'" value="'+points+'"></progress><p>Discoveries　'+found+' / '+names.length+'　·　10 pts each<br>Conversations　'+heard.size+' / 3　·　20 pts each<br>Challenges　'+solved+' / 5　·　30 pts each</p><p>'+(points===max?'Every discovery, story and challenge is complete.':'Click people and objects to investigate. Follow a conversation to the last line or answer a challenge. Each reward counts once and saves here.')+'</p><button class=gold>Explore Athens →</button>')
 panel.lastChild.onclick=async()=>{if(!active)await $('market').onclick();$('route').onclick()}
}
const bubble=$('overhear'),screenPos=new T.Vector3()
let captionKey=''
function caption(t){
 bubble.hidden=true
 if(air||!panel.hidden||document.body.classList.contains('clear-view'))return
 for(let i=0;i<conversations.length;i++){
 const {x,z,lines}=conversations[i]
 if(Math.hypot(pos.x-x,pos.z-z)>4.4)continue
 const j=Math.floor(t/4.4+i)%lines.length
 screenPos.set(x+(j===1?.57:-.57),-6.18,z).project(cam)
 if(screenPos.z>=1||Math.abs(screenPos.x)>.95||Math.abs(screenPos.y)>.93)return
 const key=i+'-'+j
 if(captionKey!==key){
 captionKey=key;bubble.innerHTML='<b>'+lines[j][0]+' · '+(heard.has(i)?'Replay':'Follow dialogue +20')+'</b>'+lines[j][1]
 bubble.onclick=()=>listen(i)
 }
 bubble.hidden=false
 const w=bubble.offsetWidth/2+9
 bubble.style.left=Math.max(w,Math.min(innerWidth-w,innerWidth*(.5+.5*screenPos.x)))+'px'
 bubble.style.top=Math.max(12+anOffset(),innerHeight*(.5-.5*screenPos.y)-bubble.offsetHeight-10)+'px'
 return
 }
}
function anOffset(){return innerWidth<650?100:66}
function listen(i,j=0){
 const story=conversations[i],line=story.lines[j],end=j===story.lines.length-1
 show('<small>IMAGINED DIALOGUE　'+(j+1)+' / '+story.lines.length+'</small><h2>'+story.title+'</h2><strong>'+line[0]+'</strong><p>“'+line[1]+'”</p><button class=gold>'+(end?'Return to the square':'Next reply　→')+'</button>')
 if(end&&!heard.has(i)){heard.add(i);localStorage.athenaTalk=JSON.stringify([...heard]);reward(20,'Conversation complete')}
 panel.lastChild.onclick=end?close:()=>listen(i,j+1)
}
count()
const panel=$('panel'),close=()=>{panel.hidden=true}
function show(html){panel.hidden=false;panel.innerHTML='<button aria-label="Close">×</button>'+html;panel.firstChild.onclick=close;panel.scrollTop=0}
function inspect(n){
 if(n.startsWith('Chat'))return listen(+n.slice(4))
 const fresh=!seen.has(n)
 const finished=seen.size===names.length-1&&!seen.has(n);const [title,tag,body]=notes[n];seen.add(n);localStorage.athena=JSON.stringify([...seen]);if(fresh)reward(10,title)
 show('<small>'+tag.toUpperCase()+'</small><h2>'+title+'</h2><p>'+body+'</p>'+(finished?'<small>◆ ALL DISCOVERIES FOUND</small><br>':'')+'<button class=gold>Continue exploring　→</button>')
 panel.lastChild.onclick=close
 if(tasks[n]){
 const [q,opts,k,reason]=tasks[n]
 const div=document.createElement('div');panel.insertBefore(div,panel.lastChild)
 div.innerHTML='<strong>'+q+'</strong>'+opts.map(t=>'<button class=row>'+t+'</button>').join('')+'<p aria-live="polite"></p>'
 div.querySelectorAll('button').forEach((btn,i)=>btn.onclick=()=>{
 div.lastChild.textContent=i===k?'Correct! '+reason:'Try again. Look for the clue in the note.'
 if(i===k){const first=!localStorage['solved'+n];localStorage['solved'+n]='1';btn.style.color='#ffda94';updateRoute();if(first)reward(30,'Challenge solved')}
 })
 }
}
$('journal').onclick=()=>{
 show('<small>YOUR DISCOVERIES</small><h2>Field notes</h2>'+names.map(n=>'<button class=row '+(seen.has(n)?'':'disabled')+'>'+(seen.has(n)?'✓':'○')+'　'+notes[n][0]+'</button>').join('')+'<p>The route compresses the distance between the Acropolis and Agora. Houses, activities and positions are interpretive. The scenery, colours and proportions are illustrative. Sculptures and nearby buildings are simplified.</p><a target="_blank" href="https://www.theacropolismuseum.gr/en/parthenon-gallery/sculptural-decoration">Acropolis Museum ↗</a> · <a target="_blank" href="https://www.agathe.gr/">Agora excavations ↗</a>')
 panel.querySelectorAll('.row').forEach((b,i)=>b.onclick=()=>inspect(names[i]))
}
const scene=new T.Scene(),cam=new T.PerspectiveCamera(65,1,.04,450),renderer=new T.WebGLRenderer({antialias:true})
const canvas=renderer.domElement
$('world').append(canvas)
renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap
renderer.setPixelRatio(Math.min(devicePixelRatio,1.6))
function resize(){renderer.setSize(innerWidth,innerHeight);cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix()}
onresize=resize;resize()
scene.fog=new T.FogExp2(0xf4c493,.014)
scene.add(new T.HemisphereLight(0xffedd7,0xc9977c,1.33))
const sun=new T.DirectionalLight(0xffd9a6,6.5)
sun.position.set(-42,46,-129);sun.target.position.set(0,0,-39);scene.add(sun.target);sun.castShadow=true
Object.assign(sun.shadow.camera,{left:-33,right:33,top:33,bottom:-33,near:.1,far:250})
sun.shadow.mapSize.set(2048,2048);sun.shadow.normalBias=.009;sun.shadow.bias=-.0001;scene.add(sun)
const sky=dusk(scene)
let seed=7
function rand(){seed=seed*16807%2147483647;return seed/2147483647}
function batch(geo,num,fn){
 const m=new T.InstancedMesh(geo,new T.MeshStandardMaterial({flatShading:true}),num),o=new T.Object3D()
 for(let i=0;i<num;i++){const [x,y,z,w,h,d,c]=fn(i);o.position.set(x,y,z);o.scale.set(w,h,d);o.updateMatrix();m.setMatrixAt(i,o.matrix);m.setColorAt(i,new T.Color(c))}
 m.receiveShadow=true;m.castShadow=true;scene.add(m)
}
batch(new T.DodecahedronGeometry(1,1),70,i=>[Math.cos(i)*175,-14,Math.sin(i)*175,22+rand()*28,17+rand()*19,32,0x665c77])
const town=Array.from({length:1800},()=>{let t=rand()*6.28,r=38+rand()*100;if(r*Math.sin(t)<-20&&Math.abs(r*Math.cos(t)-10)<34)t=.4+t*.2;return [r*Math.cos(t),-10-r*.02+rand()*3,r*Math.sin(t),1+rand()*2,7,1+rand()*2.5]})
batch(new T.BoxGeometry(),town.length,i=>[...town[i],0xffdda9])
batch(new T.ConeGeometry(.78,1,4,1,false,Math.PI/4),town.length,i=>{let [x,y,z,w,h,d]=town[i];return [x,y+4,z,w,1,d,0xbc613b]})
batch(new T.BoxGeometry(),1,()=>[0,-16,0,310,1,310,0xba956f])
batch(new T.CylinderGeometry(30,36,15,28),1,()=>[0,-9.4,0,1,1,1,0x987957])
batch(new T.DodecahedronGeometry(1,0),280,i=>{let a=i*2.4,r=23+rand()*9;if(Math.sin(a)<-.6)a=.3;return [Math.cos(a)*r,-5.6,Math.sin(a)*r,2+rand()*4,3+rand()*2.55,3+rand()*4,i%2?0xb29371:0xd1a27a]})
batch(new T.IcosahedronGeometry(1,1),290,i=>[(i%2?1:-1)*(13+rand()*2),.07,rand()*44-22,.3+rand()*.55,.22+rand()*.55,.5+rand()*.55,[0x828039,0x566128,0x6b7328,0x354d21][i%4]])
batch(new T.IcosahedronGeometry(1,0),720,i=>[(i%2?1:-1)*(12.8+rand()*2),.32+rand()*.36,rand()*44-22,.065,.08,.06,i%3?0xeab74e:0xea795c])
const trees=Array.from({length:40},(_,i)=>[(i%2?1:-1)*(13+rand()*1.5),1,rand()*42-21,rand()*2+2])
batch(new T.CylinderGeometry(.06,.12,2),40,i=>[...trees[i].slice(0,3),1,1,1,0x56331c])
for(let [x,y,z] of trees)groves.push([x,-.42,z])
const parts=[],ray=new T.Raycaster()
async function load(){
 let [index,data]=await Promise.all([fetch('scene.json').then(r=>r.json()),fetch('scene.bin').then(r=>r.arrayBuffer())])
 let off=0
 for(let [name,len] of Object.entries(index)){
 const geo=new T.BufferGeometry(),buf=new T.InterleavedBuffer(new Float32Array(data,off,len),6);off+=len*4
 for(let [k,n] of [['position',0],['color',3]])geo.setAttribute(k,new T.InterleavedBufferAttribute(buf,3,n))
 geo.computeVertexNormals()
 let m=new T.Mesh(geo,new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide}));m.material.onBeforeCompile=shader=>{
shader.vertexShader='varying vec3 stone;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n stone=position;')
shader.fragmentShader='varying vec3 stone;\n'+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
float grain=fract(sin(dot(floor(stone*150.),vec3(12.9898,78.233,32.31)))*43758.5453);
float vein=sin(stone.x*8.+stone.z*3.+stone.y*6.+sin(stone.x*3.+stone.z*4.)*1.5+sin(stone.z*12.+stone.y*12.)*.42);
diffuseColor.rgb*=.96+grain*.085-.055*pow(abs(vein),14.);`)
}
m.name=name;m.castShadow=m.receiveShadow=true;scene.add(m);parts.push(m)
 }
}
city(scene,parts,rand);Object.assign(notes,discoveries);names.splice(0,names.length,...Object.keys(notes));count()
conversations.forEach((c,i)=>notes['Chat'+i]=['Hear the conversation · '+c.title])
architecture(scene,parts)
let crowd
const ready=Promise.all([load(),assets]).then(([, [map,front,back,tree,market,ao]])=>{leaves(scene,parts,tree,rand,groves);surfaces(parts,map,market,ao);scenery(scene,market);crowd=citizens(scene,parts,front,back,routes,rand)})
let active=false,air=false,yaw=.37,pitch=.24,dist=35,drag=null,hot=null,stop=0
const pos=new T.Vector3(7.7,1.05,20),keys={},label=$('label')
const stops=[
 [7.7,20,.37,.24,'Parthenon'],[10,4,0,0,'Road to the city'],[-7,-21,0,.13,'Artemis sanctuary'],[10,-23,0,.1,'Propylaia'],[10,-42,0,-.2,'Festival road'],[10,-69.57,0,-.008,'Agora'],[6.85,-70,0,-.21,'Fruit seller'],[12.89,-70,0,-.14,'Pottery stall'],[5,-79,0,-.13,'Textiles'],[15,-79,0,-.13,'Bakery'],[-8,-73,0,0,'Fountain house'],[-9,-82,0,0,'Pottery kiln'],[27.5,-71,0,.04,'Courtyard house'],[27.5,-83,0,.02,'Loom'],[10,-89,0,-.216,'Voting table'],[14,-95,0,.1,'Painted Stoa']]
stops.push([10.23,-71.84,-.79,-.16,'Potter at work'],[9.5,-71.5,.65,-.17,'Sorting figs'])
const dialogueStart=stops.length
for(const c of conversations)stops.push([c.x,c.z+2.35,0,-.055,c.title])
function travel(i){mode(false);stop=i;let [x,z,y,p]=stops[i];pos.set(x,height(z)+1.05,z);yaw=y;pitch=p;updateRoute()}
let previousRoute='',previousDistrict='';function updateRoute(){
 let solved=Object.keys(tasks).filter(k=>localStorage['solved'+k]).length
 if(solved!==previousRoute){$('route').textContent='⌖　Explore　·　'+solved+'/5';previousRoute=solved}
 let district=air?'Orbit view':pos.z<-66?'Agora':pos.z<-34?'Panathenaic Way':pos.z<=-23?'Gateway':'Acropolis'
 if(district!==previousDistrict){$('district').textContent=district;previousDistrict=district}
}
$('route').onclick=()=>{
 show('<small>WALK OR JUMP TO A STOP</small><h2>Explore Athens</h2><p>Follow the road downhill through the gateway to the market. ◆ marks a challenge. Click a talking pair at a ◌ stop to follow their conversation.</p>'+stops.map((t,i)=>'<button class=row>'+(i>=dialogueStart?(heard.has(i-dialogueStart)?'✓　':'◌　'):'')+(['Road','Fruit','Pots','Loom','Shards'].includes(({4:'Road',6:'Fruit',7:'Pots',13:'Loom',14:'Shards'})[i])?'◆　':'')+t[4]+'</button>').join(''))
 panel.querySelectorAll('.row').forEach((b,i)=>b.onclick=()=>travel(i))
}
updateRoute()
function mode(a){air=a;$('view').textContent=a?'↓　Walk':'◇　Aerial view';$('pad').hidden=a;$('tip').textContent=a?'Drag to orbit　·　Scroll to zoom':'Drag to look　·　WASD to walk　·　Click to inspect　·　H hides controls';clearHot();close();updateRoute()}
$('view').onclick=()=>mode(!air)
$('next').onclick=()=>travel((stop+1)%stops.length)
$('market').onclick=async()=>{await $('start').onclick();travel(5)}
$('start').onclick=async()=>{ $('start').textContent='Entering Athens…';await ready;active=true;mode(false);$('intro').hidden=true;$('hud').hidden=false;$('cover').style.cssText='opacity:0;pointer-events:none';$('start').textContent='Begin the walk　 ⟶'}
$('home').onclick=()=>{active=false;document.body.classList.remove("clear-view");close();$('intro').hidden=false;$('hud').hidden=true;$('cover').style.cssText=''}
function clearHot(){if(hot)hot.material.emissive.set(0);hot=null;label.style.display='none';canvas.style.cursor='grab'}
function pick(e){
 clearHot()
 ray.setFromCamera({x:e.clientX/innerWidth*2-1,y:1-e.clientY/innerHeight*2},cam)
 let obj=ray.intersectObjects(parts,false)[0]?.object
 if(!obj||!notes[obj.name])return
 hot=obj;obj.material.emissive.set(['Market','Road'].includes(obj.name)?0x170a02:0x764209);canvas.style.cursor='pointer'
 label.textContent=notes[obj.name][0]+'　↗';Object.assign(label.style,{display:'block',left:Math.max(6,Math.min(innerWidth-220,e.clientX+15))+'px',top:Math.max(8,e.clientY-52)+'px'})
}
canvas.onpointerdown=e=>{drag=[e.clientX,e.clientY,0];canvas.setPointerCapture(e.pointerId);clearHot()}
canvas.onpointermove=e=>{
 if(!drag)return pick(e)
 let dx=e.clientX-drag[0],dy=e.clientY-drag[1];drag=[e.clientX,e.clientY,drag[2]+Math.abs(dx)+Math.abs(dy)]
 if(air){orbit-=dx*.006;elev=T.MathUtils.clamp(elev+dy*.006,.1,1.56)}
 else{yaw-=dx*.005;pitch=T.MathUtils.clamp(pitch-dy*.005,-1.3,1.45)}
}
canvas.onpointerup=e=>{if(drag&&drag[2]<6){pick(e);if(hot)inspect(hot.name);else close()}drag=null}
canvas.onpointerleave=clearHot
canvas.onpointercancel=()=>drag=null
canvas.onwheel=e=>{if(air)dist=T.MathUtils.clamp(dist+e.deltaY*.025,23,58);clearHot()}
onkeydown=e=>{if(active&&!e.repeat&&e.key.toLowerCase()==='h')document.body.classList.toggle('clear-view');keys[e.key.toLowerCase()]=true;if(e.key==='Escape'){close();clearHot()}}
onkeyup=e=>keys[e.key.toLowerCase()]=false
onblur=()=>{for(let k in keys)keys[k]=false}
document.querySelectorAll('[data-k]').forEach(b=>{b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);keys[b.dataset.k]=true};b.onlostpointercapture=()=>keys[b.dataset.k]=false})
let orbit=.63,elev=.56,last=0
function valid(x,z){
 if(obstacles.some(([a,b,w,d])=>Math.abs(x-a)<w&&Math.abs(z-b)<d))return false
 if(z<=-66)return z>-100.8&&x>-15.5&&x<35.5
 if(z<-34)return x>-.8&&x<14.8
 if(z<-21.6)return x>-14&&x<15&&(z>=-29||x>4.5&&x<15)
 return Math.abs(x)<12.1&&Math.abs(z)<21.7&&(Math.abs(x)>6.92||Math.abs(z)>14)&&(Math.abs(Math.abs(x)-8)>.75||Math.abs(Math.abs(z)-15)>.75)}
const draw=lightPass(renderer,scene,cam,sun)
function frame(t){
 requestAnimationFrame(frame)
 let dt=Math.min(.05,(t-last)/1000);last=t
 if(!active)return
 if(air){cam.position.setFromSphericalCoords(dist,Math.PI/2-elev,orbit);let cx=pos.z<-22?10:0,cz=pos.z<-22?pos.z:0;cam.position.add(new T.Vector3(cx,height(cz),cz));cam.lookAt(cx,height(cz)+2,cz)}
 else{
 let f=Number(!!(keys.w||keys.arrowup))-Number(!!(keys.s||keys.arrowdown)),r=Number(!!keys.d)-Number(!!keys.a)
 yaw+=((+!!keys.arrowleft)-(+!!keys.arrowright))*dt*1.7
 if(f||r){clearHot();let v=new T.Vector3(r,0,-f).normalize().applyAxisAngle(new T.Vector3(0,1,0),yaw).multiplyScalar(dt*(keys.shift?8:4.8))
 if(valid(pos.x+v.x,pos.z))pos.x+=v.x
 if(valid(pos.x,pos.z+v.z))pos.z+=v.z}
 pos.y=height(pos.z)+1.05+.405*T.MathUtils.smoothstep(-pos.z,60,69);updateRoute();let fov=65-9*T.MathUtils.smoothstep(-pos.z,64,70);if(cam.fov!==fov){cam.fov=fov;cam.updateProjectionMatrix()}cam.position.copy(pos);cam.rotation.set(pitch,yaw,0,'YXZ')
 }
 sun.target.position.set(pos.x, pos.y,pos.z);sun.position.copy(sun.target.position).add(new T.Vector3(-42,46,-90))
 sky.position.copy(cam.position);crowd(t*.001,cam);draw();caption(t*.001)
}
requestAnimationFrame(frame)
