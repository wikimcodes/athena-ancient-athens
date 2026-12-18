import {AudioListener,MathUtils} from './three.module.js'

// Each interval in the mono sound bank includes quiet handles at both ends.
// Many emitters can play different sections of the same decoded buffer.
const ambience={
 trees:[.5,16], crowd:[17,20], water:[37.5,11], wheel:[49,9]
}
const chimes={10:[65,1.8],20:[67,1.8],30:[69,1.8],40:[71,3]}
const clamp=MathUtils.clamp
export function district(x,z,air){
 const market=MathUtils.smoothstep(-z,55,75)*(1-MathUtils.smoothstep(Math.abs(x-8),10,31))
 const temple=1-MathUtils.smoothstep(-z,21,46)
 return {wind:air?.24:.26-.19*market,crowd:air?.038*market:.205*market,
  echo:.025+.16*temple,grit:z<-24&&z>-66||z<=-66&&(x>21||x< -12)}
}

// Integrate actual ground displacement, excluding jumps, wall collisions and orbiting.
export function strides(){
 let prev,travel=0
 return (x,z,air)=>{
  const distance=prev?Math.hypot(x-prev.x,z-prev.z):0
  prev=air?null:{x,z}
  if(!distance||distance>.6){travel=0;return false}
  const first=travel===0
  travel+=distance
  if(travel>=1.84){travel-=1.84;return true}
  return first
 }
}
function ramp(ctx,node,n,delay=.06){
 if(node.targetLevel!==undefined&&Math.abs(node.targetLevel-n)<.0005&&n!==0)return
 if(node.targetLevel===n)return
 node.targetLevel=n
 node.gain.setTargetAtTime(n,ctx.currentTime,delay)
}
async function decode(ctx,path){
 const response=await fetch(path)
 if(!response.ok)throw Error('Sound download failed')
 return ctx.decodeAudioData(await response.arrayBuffer())
}
function createMixer(camera,notify){
 const listener=new AudioListener()
 camera.add(listener)
 const ctx=listener.context
 const gain=(dest,value=0)=>{
  const node=ctx.createGain()
  node.gain.value=value;node.connect(dest)
  return node
 }
 const master=gain(listener.getInput()),world=gain(master),music=gain(master)
 const stepBus=gain(world,1),echo=gain(world)
 const reflection=ctx.createDelay(.3)
 reflection.delayTime.value=.106
 stepBus.connect(reflection);reflection.connect(echo)
 const hill=gain(world,.15),market=gain(world),local=gain(world,1)
 const stride=strides()
 let bank,stepIndex=1,lastStep=-1,enabled=false
 function source(buffer,start,length,to,volume,loop=false,rate=1,phase=0){
  const player=ctx.createBufferSource()
  const volumeNode=gain(to,volume)
  player.buffer=buffer;player.playbackRate.value=rate
  player.connect(volumeNode)
  if(loop){
   player.loop=true;player.loopStart=start;player.loopEnd=start+length
   player.start(0,start+phase)
  }else{
   player.onended=()=>{player.disconnect();volumeNode.disconnect()}
   player.start(0,start,length)
  }
 }
 // Three's listener tracks the camera. The panners stay fixed in world space.
 function anchor(clip,x,y,z,near,far,volume,phase=0,rate=1){
  const pan=ctx.createPanner()
  pan.panningModel='equalpower';pan.distanceModel='linear'
  pan.refDistance=near;pan.maxDistance=far;pan.rolloffFactor=1
  pan.setPosition(x,y,z)
  pan.connect(local)
  source(bank,...ambience[clip],pan,volume,true,rate,phase)
 }
 decode(ctx,'athens-sounds.mp3').then(buf=>{
  bank=buf
  source(bank,...ambience.trees,hill,1,true)
  source(bank,...ambience.crowd,market,1,true)
  anchor('crowd',8.1,-6.5,-76,1,11,.17,7.2,.964)
  anchor('crowd',14.6,-6.5,-88.4,1,13,.16,12.4,1.045)
  anchor('crowd',-.8,-6.5,-79.4,1,10,.16,4.1,.98)
  anchor('trees',-9,2,7,2,26,.13,5.2,.93)
  anchor('water',-8,-7,-79,2.5,16,.47)
  anchor('wheel',11.48,-7.05,-72.65,1.7,7,.32)
  notify('world',true)
 }).catch(()=>notify('world',false))
 decode(ctx,'lyre.mp3').then(buf=>{
  source(buf,.25,72,music,1,true)
  notify('music',true)
 }).catch(()=>notify('music',false))
 return {
  ctx,
  set(active,muted,effects,score){
   enabled=active&&!muted&&!document.hidden
   ramp(ctx,master,enabled?1:0,.026)
   ramp(ctx,world,.92*effects/100,.018)
   ramp(ctx,music,.66*score/100,.018)
  },
  update({x,z},air,reading){
   const foot=stride(x,z,air)
   if(!enabled)return
   const mix=district(x,z,air)
   ramp(ctx,hill,mix.wind,.35);ramp(ctx,market,mix.crowd*(reading?.62:1),.28)
   ramp(ctx,echo,mix.echo);ramp(ctx,local,air?0:reading?.72:1,.135)
   if(foot&&bank&&ctx.currentTime-lastStep>.16){
    lastStep=ctx.currentTime
    stepIndex=(stepIndex+1+Math.floor(Math.random()*4))%6
    source(bank,(mix.grit?61.5:58.5)+stepIndex*.5,.42,stepBus,.34+Math.random()*.04,false,.89+Math.random()*.17)
   }
  },
  reward(points){
   if(enabled&&bank&&chimes[points])source(bank,...chimes[points],world,.31)
  },
  fill(){if(enabled&&bank)source(bank,74.6,1.4,world,.55)}
 }
}

export function soundscape(camera,state){
 const el=id=>document.getElementById(id)
 const button=el('sound'),mix=el('mix'),mute=el('mute'),status=el('audio-status')
 const effects=el('effects'),music=el('music')
 const readLevel=(key,fallback)=>state[key]===undefined?fallback:clamp(Number(state[key])||0,0,100)
 effects.value=readLevel('athena.effects',82)
 music.value=readLevel('athena.music',42)
 let muted=state['athena.muted']==='1',mixer,active=false,pauseTimer,unavailable=false
 const failed=new Set()
 function ui(){
  const running=mixer?.ctx.state==='running'
  const audible=running&&!muted&&(+music.value||+effects.value)
  button.dataset.quiet=audible?'no':'yes'
  button.title=unavailable?'Audio unavailable':muted?'Sound off (M)':!running?'Enable sound':'Sound settings (M to mute)'
  button.setAttribute('aria-label',button.title)
  mute.textContent=muted?'Turn on':'Mute'
  mute.setAttribute('aria-pressed',String(muted))
  for(const control of [music,effects])el(control.id+'-level').textContent=control.value+'%'
  status.textContent=unavailable?'Audio unavailable in this browser.':failed.size?'Some sounds could not load. Reload to try again.':
   muted?'Sound is off.':!active?'Sound begins when you enter Athens.':!running?'Tap to enable sound.':''
  status.hidden=!status.textContent
 }
 function sync(){
  clearTimeout(pauseTimer)
  if(mixer){
   mixer.set(active,muted,+effects.value,+music.value)
   if(!active||muted||document.hidden){
    pauseTimer=setTimeout(()=>mixer.ctx.suspend().catch(()=>{}),165)
   }
  }
  ui()
 }
 // Start inside a gesture even when the guided demo opens before the first tap.
 function unlock(){
  if(muted||unavailable||document.hidden)return
  try{
   if(!mixer){
    mixer=createMixer(camera,(name,ok)=>{if(!ok)failed.add(name);ui()})
    mixer.ctx.onstatechange=ui
   }
   if(mixer.ctx.state!=='running')mixer.ctx.resume().then(ui,ui)
   sync()
  }catch{unavailable=true;ui()}
 }
 function toggle(){
  muted=!muted
  try{state['athena.muted']=muted?'1':'0'}catch{}
  if(muted)sync();else unlock()
 }
 function panel(open){
  mix.hidden=!open;button.setAttribute('aria-expanded',String(open))
 }
 button.onclick=()=>{
  if(muted&&mix.hidden)toggle()
  else unlock()
  panel(mix.hidden)
 }
 mute.onclick=toggle
 for(const control of [music,effects])control.oninput=()=>{
  try{state['athena.'+control.id]=control.value}catch{}
  if(muted&&+control.value)toggle();else unlock()
  sync()
 }
 function gesture(e){
  if(e.type==='pointerdown'&&!mix.contains(e.target)&&!button.contains(e.target))panel(false)
  if(e.type==='keydown'&&e.key==='Escape'&&!mix.hidden){
   panel(false);button.focus();e.stopPropagation();return
  }
  if(e.type==='keydown'&&e.key.toLowerCase()==='m'&&!e.repeat&&!e.metaKey&&!e.ctrlKey&&!e.altKey){
   toggle();return
  }
  if(active&&mixer?.ctx.state!=='running')unlock()
 }
 for(const type of ['pointerdown','pointerup','keydown','click'])document.addEventListener(type,gesture,true)
 document.addEventListener('visibilitychange',()=>{if(document.hidden)sync();else if(active&&mixer)unlock()})
 window.addEventListener('pageshow',()=>{if(active&&mixer)unlock()})
 ui()
 return {
  enter(fromInput){active=true;if(fromInput)unlock();else sync()},
  leave(){active=false;panel(false);sync()},
  update(pos,air,reading){mixer?.update(pos,air,reading)},
  reward(points){mixer?.reward(points)},
  fill(){mixer?.fill()}
 }
}
