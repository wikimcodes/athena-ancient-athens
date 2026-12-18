import {soundscape} from './sound.js'
import {state,demo} from './session.js'
import {quests,progress,select,record,completed,earned,goal,bonus} from './quests.js'
import {details} from './details.js'
import {conversations} from './trades.js'
import {adaptiveResolution} from './quality.js'
import {daylight,lightPass} from './sunlight.js'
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
const seen=new Set(JSON.parse(state.athena||'[]')),names=Object.keys(notes)
const heard=new Set(JSON.parse(state.athenaTalk||'[]'))
let rewardTimer
function totals(){
 const found=names.filter(n=>seen.has(n)).length,solved=Object.keys(tasks).filter(n=>state['solved'+n]==='1').length
 return {found,solved,points:bonus*earned()+10*found+30*solved+20*heard.size,max:bonus*quests.length+10*names.length+30*Object.keys(tasks).length+20*conversations.length}
}
function count(){
 const {found,points}=totals()
 $('count').textContent=found+' / '+names.length
 $('score').textContent='✦  '+points+' pts'
}
function reward(amount,title){
 sound.reward(amount)
 count()
 const toast=$('reward'),{points,max}=totals()
 clearTimeout(rewardTimer)
 toast.textContent='+'+amount+' pts　'+(points===max?'All of Athens discovered!':title)
 toast.classList.add('appear')
 rewardTimer=setTimeout(()=>toast.classList.remove('appear'),2500)
}
$('score').onclick=()=>{
 const {found,solved,points,max}=totals()
 show('<small>YOUR JOURNEY</small><h2>'+points+' / '+max+' pts</h2><progress max="'+max+'" value="'+points+'"></progress><p>Discoveries　'+found+' / '+names.length+'　·　10 pts each<br>Conversations　'+heard.size+' / 3　·　20 pts each<br>Challenges　'+solved+' / 5　·　30 pts each<br>Quests　'+earned()+' / 3　·　40 bonus pts each</p><p>'+(points===max?'Every discovery, story and challenge is complete.':'Click people and objects to investigate. Follow a conversation to the last line or answer a challenge. Each reward counts once.'+(demo?' This demo restarts when you reload.':'')+'')+'</p><button class=gold>Explore Athens →</button>')
 panel.lastChild.onclick=async()=>{if(!active)await enter(5);$('route').onclick()}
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
 screenPos.set(x+(cam.aspect<.9?0:j===1?.57:-.57),-6.18,z).project(cam)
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
function anOffset(){return innerWidth<1040?101:66}
function listen(i,j=0){
 const story=conversations[i],line=story.lines[j],end=j===story.lines.length-1
 show('<small>IMAGINED DIALOGUE　'+(j+1)+' / '+story.lines.length+'</small><h2>'+story.title+'</h2><strong>'+line[0]+'</strong><p>“'+line[1]+'”</p><button class=gold>'+(end?'Return to the square':'Next reply　→')+'</button>')
 dialogue={group:i,line:j}
 if(end&&!heard.has(i)){heard.add(i);state.athenaTalk=JSON.stringify([...heard]);reward(20,'Conversation complete')}
 panel.lastChild.onclick=end?close:()=>listen(i,j+1)
 if(end)questEvent('talk'+i)
}
count()
let dialogue=null
const panel=$('panel'),close=()=>{panel.hidden=true;dialogue=null;document.body.classList.remove('reading')}
function show(html){document.body.classList.add('reading');clearHot();dialogue=null;panel.hidden=false;panel.innerHTML='<button aria-label="Close">×</button>'+html;panel.firstChild.onclick=close;panel.scrollTop=0}
function inspect(n,inWorld=true){
 if(n.startsWith('Chat'))return listen(+n.slice(4))
 const fresh=!seen.has(n)
 const finished=seen.size===names.length-1&&!seen.has(n);const [title,tag,body]=notes[n];seen.add(n);state.athena=JSON.stringify([...seen]);if(fresh)reward(10,title)
 show('<small>'+tag.toUpperCase()+'</small><h2>'+title+'</h2><p>'+body+'</p>'+(finished?'<small>◆ ALL DISCOVERIES FOUND</small><br>':'')+'<button class=gold>Continue exploring　→</button>')
 panel.lastChild.onclick=close
 if(tasks[n]){
 const [q,opts,k,reason]=tasks[n]
 const div=document.createElement('div');panel.insertBefore(div,panel.lastChild)
 div.innerHTML='<strong>'+q+'</strong>'+opts.map(t=>'<button class=row>'+t+'</button>').join('')+'<p aria-live="polite"></p>'
 div.querySelectorAll('button').forEach((btn,i)=>btn.onclick=()=>{
 div.lastChild.textContent=i===k?'Correct! '+reason:'Try again. Look for the clue in the note.'
 if(i===k){const first=!state['solved'+n];state['solved'+n]='1';btn.style.color='#ffda94';updateRoute();if(first)reward(30,'Challenge solved')
  if(inWorld&&!air)questEvent('solve'+n)}
 })
 }
 if(inWorld)taskAction(n)
}
$('journal').onclick=()=>{
 show('<small>YOUR DISCOVERIES</small><h2>Field notes</h2>'+names.map(n=>'<button class=row '+(seen.has(n)?'':'disabled')+'>'+(seen.has(n)?'✓':'○')+'　'+notes[n][0]+'</button>').join('')+'<p>The route compresses the distance between the Acropolis and Agora. Houses, activities and positions are interpretive. The scenery, colours and proportions are illustrative. Sculptures and nearby buildings are simplified.</p><a target="_blank" href="https://www.theacropolismuseum.gr/en/parthenon-gallery/sculptural-decoration">Acropolis Museum ↗</a> · <a target="_blank" href="https://www.agathe.gr/">Agora excavations ↗</a>')
 panel.querySelectorAll('.row').forEach((b,i)=>b.onclick=()=>inspect(names[i],false))
}
const scene=new T.Scene(),cam=new T.PerspectiveCamera(65,1,.04,450),renderer=new T.WebGLRenderer({antialias:false,powerPreference:"high-performance"})
const sound=soundscape(cam,state)
const canvas=renderer.domElement
$('world').append(canvas)
renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap
const compact=matchMedia('(pointer: coarse)').matches||innerWidth<700
const adapt=adaptiveResolution(renderer,cam,compact)
const light=daylight(scene,compact)
const sky=dusk(scene,light.direction)
let seed=7
function rand(){seed=seed*16807%2147483647;return seed/2147483647}
function batch(geo,num,fn){
 const m=new T.InstancedMesh(geo,new T.MeshStandardMaterial({flatShading:true}),num),o=new T.Object3D()
 for(let i=0;i<num;i++){const [x,y,z,w,h,d,c]=fn(i);o.position.set(x,y,z);o.scale.set(w,h,d);o.updateMatrix();m.setMatrixAt(i,o.matrix);m.setColorAt(i,new T.Color(c))}
 m.receiveShadow=true;m.castShadow=true;scene.add(m)
}
batch(new T.DodecahedronGeometry(1,1),70,i=>[Math.cos(i)*175,-14,Math.sin(i)*175,22+rand()*28,17+rand()*19,32,0x665c77])
const town=Array.from({length:1800},()=>{let t=rand()*6.28,r=38+rand()*100;if(r*Math.sin(t)<-20&&Math.abs(r*Math.cos(t)-10)<34)t=.4+t*.2;return [r*Math.cos(t),-11.9-r*.018+rand()*2.3,r*Math.sin(t),1.3+rand()*2.4,7.9+.92*Math.sin(5*t+r),1.4+rand()*2.55]})
batch(new T.BoxGeometry(),town.length,i=>[...town[i],[0xffdda9,0xe3af88,0xebc392,0xffefce,0xebd9b9][i%5]])
batch(new T.ConeGeometry(.78,1,4,1,false,Math.PI/4),town.length,i=>{let [x,y,z,w,h,d]=town[i];return [x,y+h/2+.34,z,w*1.05,.78,d*1.05,[0xbc613b,0x994026,0xcf8a60,0xa86644][i%4]]})
batch(new T.BoxGeometry(),1,()=>[0,-10.65,0,310,1,310,0xba956f])
// Plant the slopes between the buildings, leaving the playable road open.
const hillside=Array.from({length:540},(_,i)=>{
 const a=i*2.399,r=32+((i*73)%79),x=Math.cos(a)*r,z=Math.sin(a)*r
 const clear=z<-23&&z>-105&&Math.abs(x-10)<31
 const tall=i%5===0
 return [clear?x+72:x,-8.25,z,tall?.68:2,tall?4.2:2.48,tall?.68:1.7,[0x444923,0x645e29,0x77793a,0x474c29][i%4]]
})
batch(new T.IcosahedronGeometry(1,1),hillside.length,i=>hillside[i])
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
let crowd,animateDetails
const ready=Promise.all([load(),assets]).then(([, [map,tree,market,ao,castData,decoration]])=>{leaves(scene,parts,tree,rand,groves);surfaces(parts,map,market,ao,decoration);scenery(scene,market);animateDetails=details(scene,parts,decoration);crowd=citizens(scene,parts,routes,rand,castData)})
let active=false,air=false,yaw=.37,pitch=.24,dist=35,drag=null,hot=null,stop=0
const pos=new T.Vector3(7.7,1.05,20),keys={},label=$('label')
const stops=[
 [7.7,20,.37,.24,'Parthenon'],[10,4,0,0,'Road to the city'],[-7,-21,0,.13,'Artemis sanctuary'],[10,-23,0,.1,'Propylaia'],[10,-42,0,-.2,'Festival road'],[10,-69.57,0,-.008,'Agora'],[6.85,-70,0,-.21,'Fruit seller'],[12.89,-70,0,-.14,'Pottery stall'],[5,-79,0,-.13,'Textiles'],[15,-79,0,-.13,'Bakery'],[-8,-76.38,0,-.206,'Fountain house'],[-9,-82,0,0,'Pottery kiln'],[27.5,-71,0,.04,'Courtyard house'],[27.5,-83,0,.02,'Loom'],[10,-89,0,-.216,'Voting table'],[12,-94.87,0,.097,'Painted Stoa']]
stops.push([10.23,-71.84,-.79,-.16,'Potter at work'],[9.5,-71.5,.65,-.17,'Sorting figs'])
const dialogueStart=stops.length
for(const c of conversations)stops.push([c.x,c.z+2.35,0,-.055,c.title])
let tipTimer
function fadeTip(){
 clearTimeout(tipTimer)
 $('tip').classList.remove('quiet')
 tipTimer=setTimeout(()=>$('tip').classList.add('quiet'),5200)
}
let atStop=true
function frameStop(i){
 let [x,z,y,p]=stops[i]
 if(cam.aspect<.92){
  if(i>=dialogueStart){x+=.38;z+=.92;y=.115;p=-.057}
  if(i===5){z=-66.42;p=-.044}
  if(i===10){x=-8.24;z=-75.20;y=.033;p=-.175}
  if(i===16){x=10.62;z=-71.22;y=-.467;p=-.17}
  if(i===17){x=9.34;z=-71.16;y=.52;p=-.17}
  if(i===0){x=8.7;z=21.36;y=.622;p=.221}
 }
 pos.set(x,height(z)+1.05,z);yaw=y;pitch=p
}
function travel(i){mode(false);stop=i;atStop=true;frameStop(i);updateRoute()}
window.addEventListener('resize',()=>{if(atStop)frameStop(stop)})
const guide=$('guide'),questButton=$('quests')
function updateGuide(){
 const i=progress.selected,step=goal()
 const tracking=step&&progress.guided
 guide.hidden=!tracking
 questButton.textContent='Quests　'+earned()+'/3'
 if(tracking){
  $('mission').textContent=quests[i].name+'　·　'+(progress.steps[i]+1)+'/'+quests[i].steps.length
  $('objective').textContent=step[2]
  $('item').textContent=step[0]==='fill'?'Empty hydria':step[0]==='give'?'Full hydria':''
 }
}
let previousDistance=''
function guideDirection(){
 if(guide.hidden)return
 const [x,z]=stops[goal()[1]],dx=x-pos.x,dz=z-pos.z
 const near=Math.hypot(dx,dz)<1.25||atStop&&stop===goal()[1]
 $('pointer').style.transform='rotate('+(air?0:Math.atan2(dx,-dz)+yaw)+'rad)'
 $('pointer').textContent=near?'◆':'↑'
 const msg=near?'Here':Math.round(Math.hypot(dx,dz))+' m'
 if(previousDistance!==msg){previousDistance=msg;$('metres').textContent=msg}
}
function visit(i){
 select(i);updateGuide()
 if(goal())travel(goal()[1])
}
function listQuests(){
 show('<small>THREE STORIES　 /　 '+earned()+' COMPLETE</small><h2>Quests</h2>'+quests.map((q,i)=>{
  const step=q.steps[progress.steps[i]]
  return '<button class="story" data-story="'+i+'"><b>'+q.name+'</b><span>'+(step?q.brief:q.ending)+'</span><em>'+(step?(progress.steps[i]?'Resume':'Start')+'　·　'+progress.steps[i]+'/'+q.steps.length+' steps　→':'✓　'+q.reward+'　·　40 pts')+'</em></button>'
 }).join('')+(progress.guided?'<button id="unguided">Hide directions</button>':''))
 panel.querySelectorAll('.story').forEach((b,i)=>{
  if(completed(i)){b.disabled=true;return}
  b.onclick=()=>visit(i)
 })
 if($('unguided'))$('unguided').onclick=()=>{select(progress.selected,false);updateGuide();close()}
}
questButton.onclick=listQuests
guide.onclick=()=>{
 const i=progress.selected,step=goal()
 show('<small>'+quests[i].name.toUpperCase()+'　·　STEP '+(progress.steps[i]+1)+'</small><h2>'+step[2]+'</h2><p>'+step[3]+'</p><button class=gold id=jump>'+(step[1]>=dialogueStart?'Go to the conversation':'Go to '+stops[step[1]][4])+'　→</button><button class=alternate id=walk>Keep walking</button>')
 $('jump').onclick=()=>visit(i);$('walk').onclick=close
}
function questEvent(event){
 if(!record(event))return
 if(event==='fill')sound.fill()
 updateGuide()
 const q=quests[progress.selected],step=goal()
 panel.querySelector('.task-action')?.remove()
 const node=document.createElement('div')
 node.className='outcome'
 if(step){
  node.innerHTML='<small>✓　'+(event==='solvePots'?'HYDRIA COLLECTED':event==='fill'?'HYDRIA FILLED':'STEP COMPLETE')+'</small><button class="gold advance">'+step[2]+'　→</button>'
  node.lastChild.onclick=()=>visit(progress.selected)
 }else{
  reward(bonus,'Quest complete')
  node.innerHTML='<small>✓　QUEST COMPLETE　·　+'+bonus+' PTS</small><h3>'+q.reward+'</h3><p>'+q.ending+'</p><button class="gold advance">'+(earned()===quests.length?'View score':'Choose another quest')+'　→</button>'
  node.lastChild.onclick=earned()===quests.length?()=>$('score').click():listQuests
 }
 panel.insertBefore(node,panel.lastChild)
 panel.lastChild.className='alternate'
 node.scrollIntoView({block:'nearest'})
}
function taskAction(n){
 const target={Fountain:'fill',Damon:'give',Stoa:'report'}[n]
 if(!target||goal()?.[0]!==target)return
 const spot=stops[goal()[1]]
 if(air||Math.hypot(spot[0]-pos.x,spot[1]-pos.z)>(n==='Damon'?3.8:8.5))return
 const action=document.createElement('button')
 action.textContent=goal()[4]+'　→'
 action.className='gold task-action'
 action.onclick=()=>questEvent(target)
 panel.insertBefore(action,panel.lastChild)
 panel.lastChild.className='alternate'
}
updateGuide()

let previousRoute='',previousDistrict='';function updateRoute(){
 let solved=Object.keys(tasks).filter(k=>state['solved'+k]).length
 if(solved!==previousRoute){$('route').textContent='⌖　Explore　·　'+solved+'/5';previousRoute=solved}
 let district=air?'Orbit view':pos.z<-66?'Agora':pos.z<-34?'Panathenaic Way':pos.z<=-23?'Gateway':'Acropolis'
 if(district!==previousDistrict){$('district').textContent=district;previousDistrict=district}
}
$('route').onclick=()=>{
 show('<small>WALK OR JUMP TO A STOP</small><h2>Explore Athens</h2><p>Follow the road downhill through the gateway to the market. ◆ marks a challenge. Click a talking pair at a ◌ stop to follow their conversation.</p>'+stops.map((t,i)=>'<button class=row>'+(i>=dialogueStart?(heard.has(i-dialogueStart)?'✓　':'◌　'):'')+(['Road','Fruit','Pots','Loom','Shards'].includes(({4:'Road',6:'Fruit',7:'Pots',13:'Loom',14:'Shards'})[i])?'◆　':'')+t[4]+'</button>').join(''))
 panel.querySelectorAll('.row').forEach((b,i)=>b.onclick=()=>travel(i))
}
updateRoute()
function mode(a){air=a;fadeTip();$('view').textContent=a?'↓　Walk':'◇　Aerial view';$('pad').hidden=a;$('tip').textContent=a?'Drag to orbit　·　Scroll to zoom':'Drag to look　·　WASD to walk　·　Click to inspect　·　H hides controls';clearHot();close();updateRoute()}
$('view').onclick=()=>mode(!air)
$('next').onclick=()=>travel((stop+1)%stops.length)
async function enter(index,fromInput=true){
 sound.enter(fromInput)
 const btn=index===5?$('market'):$('start'),title=btn.textContent
 $('start').disabled=$('market').disabled=true
 btn.textContent='Entering Athens…'
 try{
  await ready
  active=true;travel(index)
  $('intro').hidden=true;$('hud').hidden=false
  $('cover').style.cssText='opacity:0;pointer-events:none'
  btn.textContent=title
 }catch(err){
  sound.leave()
  console.error(err)
  btn.textContent='Reload Athens'
  btn.onclick=()=>location.reload()
 }finally{
  $('start').disabled=$('market').disabled=false
 }
}
$('market').onclick=()=>enter(5)
$('start').onclick=()=>enter(0)
$('home').onclick=()=>{sound.leave();active=false;document.body.classList.remove("clear-view");close();$('intro').hidden=false;$('hud').hidden=true;$('cover').style.cssText=''}
// A continuous pick surface spans the jars, including the small gaps.
const potsBox=new T.Box3(new T.Vector3(11.46,-7.21,-72.51),new T.Vector3(14.61,-6.25,-71.96))
const hitPoint=new T.Vector3()
const highlights=new Map()
function illuminate(obj,hex){
 if(!highlights.has(obj.material))highlights.set(obj.material,obj.material.emissive.getHex())
 obj.material.emissive.setHex(hex)
}
function highlight(obj,value){
 if(obj.name==='Pots')for(const p of parts){if(p.userData.kit==='krater'||p.userData.hydria)illuminate(p,value)}
 illuminate(obj,value)
}
function clearHot(){for(const [material,base] of highlights)material.emissive.setHex(base);highlights.clear();hot=null;label.style.display='none';canvas.style.cursor='grab'}
function pick(e){
 clearHot()
 if(!active)return
 ray.setFromCamera({x:e.clientX/innerWidth*2-1,y:1-e.clientY/innerHeight*2},cam)
 const hit=ray.intersectObjects(parts,false)[0]
 let obj=hit?.object
 const touch=ray.ray.intersectBox(potsBox,hitPoint)
 if(touch&&cam.position.distanceTo(touch)<Math.min(9,(hit?.distance??Infinity)+.08)){
  obj=parts.find(o=>o.userData.kit==='krater')
 }
 if(!obj||!notes[obj.name])return
 hot=obj;highlight(obj,['Market','Road'].includes(obj.name)?0x100702:0x482409);canvas.style.cursor='pointer'
 label.textContent=notes[obj.name][0]+'　↗';Object.assign(label.style,{display:'block',left:Math.max(6,Math.min(innerWidth-220,e.clientX+15))+'px',top:Math.max(8,e.clientY-52)+'px'})
}
canvas.onpointerdown=e=>{if(!panel.hidden){close();return}drag=[e.clientX,e.clientY,0];canvas.setPointerCapture(e.pointerId);clearHot()}
canvas.onpointermove=e=>{
 if(!drag){if(!panel.hidden)return;return pick(e)}
 let dx=e.clientX-drag[0],dy=e.clientY-drag[1];drag=[e.clientX,e.clientY,drag[2]+Math.abs(dx)+Math.abs(dy)]
 atStop=false
 if(air){orbit-=dx*.006;elev=T.MathUtils.clamp(elev+dy*.006,.1,1.56)}
 else{yaw-=dx*.005;pitch=T.MathUtils.clamp(pitch-dy*.005,-1.3,1.45)}
}
canvas.onpointerup=e=>{if(drag&&drag[2]<6){pick(e);if(hot)inspect(hot.name);else close()}drag=null}
canvas.onpointerleave=clearHot
canvas.onpointercancel=()=>drag=null
canvas.onwheel=e=>{if(air)dist=T.MathUtils.clamp(dist+e.deltaY*.025,23,58);clearHot()}
onkeydown=e=>{if(e.target.tagName==='INPUT')return;if(active&&!e.repeat&&e.key.toLowerCase()==='h')document.body.classList.toggle('clear-view');keys[e.key.toLowerCase()]=true;if(e.key==='Escape'){close();clearHot()}}
onkeyup=e=>keys[e.key.toLowerCase()]=false
onblur=()=>{for(let k in keys)keys[k]=false}
document.querySelectorAll('[data-k]').forEach(b=>{b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);keys[b.dataset.k]=true};b.onlostpointercapture=()=>keys[b.dataset.k]=false})
let orbit=.79,elev=.424,last=0
function valid(x,z){
 if(obstacles.some(([a,b,w,d])=>Math.abs(x-a)<w&&Math.abs(z-b)<d))return false
 if(z<=-66)return z>-100.8&&x>-15.5&&x<35.5
 if(z<-34)return x>-.8&&x<14.8
 if(z<-21.6)return x>-14&&x<15&&(z>=-29||x>4.5&&x<15)
 return Math.abs(x)<12.1&&Math.abs(z)<21.7&&(Math.abs(x)>6.92||Math.abs(z)>14)&&(Math.abs(Math.abs(x)-8)>.75||Math.abs(Math.abs(z)-15)>.75)}
const draw=lightPass(renderer,scene,cam,light.direction,compact)
function frame(t){
 requestAnimationFrame(frame)
 const rawDt=(t-last)/1000,dt=Math.min(.05,rawDt);last=t
 if(!active)return
 adapt(rawDt)
 const portrait=cam.aspect<.92
 let fov=65-9*T.MathUtils.smoothstep(-pos.z,64,70)
 if(portrait)fov=air?76:stop===5&&atStop?84:stop===0&&atStop?80:70
 if(Math.abs(cam.fov-fov)>.02){
  cam.fov=atStop?fov:T.MathUtils.damp(cam.fov,fov,5,dt)
  cam.updateProjectionMatrix()
 }
 if(air){cam.position.setFromSphericalCoords(dist*(portrait?1.27:.92),Math.PI/2-elev,orbit);let cx=pos.z<-22?10:0,cz=pos.z<-22?pos.z:0;cam.position.add(new T.Vector3(cx,height(cz),cz));cam.lookAt(cx,height(cz)+2.9,cz)}
 else{
 let f=Number(!!(keys.w||keys.arrowup))-Number(!!(keys.s||keys.arrowdown)),r=Number(!!keys.d)-Number(!!keys.a)
 yaw+=((+!!keys.arrowleft)-(+!!keys.arrowright))*dt*1.7
 if(keys.arrowleft||keys.arrowright)atStop=false
 if(f||r){if(!panel.hidden)close();atStop=false;clearHot();let v=new T.Vector3(r,0,-f).normalize().applyAxisAngle(new T.Vector3(0,1,0),yaw).multiplyScalar(dt*(keys.shift?8:4.8))
 if(valid(pos.x+v.x,pos.z))pos.x+=v.x
 if(valid(pos.x,pos.z+v.z))pos.z+=v.z}
 pos.y=height(pos.z)+1.05+.405*T.MathUtils.smoothstep(-pos.z,60,69);updateRoute();cam.position.copy(pos);cam.rotation.set(pitch,yaw,0,'YXZ')
 }
 sound.update(pos,air,!panel.hidden)
 light.update(pos,air)
 sky.position.copy(cam.position);const focus=air?null:conversations.find(c=>Math.hypot(c.x-pos.x,c.z-pos.z)<4.7)
 animateDetails(t*.001);crowd(t*.001,cam,dialogue,focus);draw();caption(t*.001);guideDirection()
}
requestAnimationFrame(frame)

if(demo)enter(5,false)
