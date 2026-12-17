// Sustained slow frames reduce the cost of the world pass. UI always stays native.
export function adaptiveResolution(renderer,cam,compact){
 let limit,ratio,elapsed=0,frames=0,good=0,slow=0,cooldown=1.6
 function apply(r){
  ratio=r
  renderer.setPixelRatio(ratio)
  renderer.setSize(innerWidth,innerHeight)
  cam.aspect=innerWidth/innerHeight
  cam.updateProjectionMatrix()
  cooldown=1.6
  elapsed=frames=good=slow=0
 }
 function resize(){
  const ceiling=Math.sqrt((compact?2400000:5300000)/(innerWidth*innerHeight))
  limit=Math.min(devicePixelRatio,compact?2.25:2,ceiling)
  apply(Math.min(limit,compact?1.8:2))
 }
 resize()
 window.addEventListener('resize',resize)
 return dt=>{
  if(document.hidden||dt>.35||dt<=0)return
  if(cooldown>0){cooldown-=dt;return}
  elapsed+=dt;frames++
  if(elapsed<1.1)return
  const ms=1000*elapsed/frames
  elapsed=frames=0
  good=ms<18.9?good+1:0
  slow=ms>26?slow+1:0
  const floor=Math.min(limit,compact?1:.85)
  if(slow>=2&&ratio>floor)apply(Math.max(floor,ratio-.25))
  else if(good>=4&&ratio<limit)apply(Math.min(limit,ratio+.125))
 }
}
