// 월드별 음악과 효과음을 브라우저에서 합성한다. 음악과 효과음은 별도로 음량을 조절한다.
// Six original eight-bar loops. Scale degrees, bass roots and tempo are world-specific.
const soundtrack=(()=>{
 const scores=[
  ['새잎 산책',96,60,'sine',[0,2,4,7,9],[0,-3,5,7,0,5,2,7],'0243 2 1|2032 10 |1245 43 |1 32 1  |0243 254|3245 43 |1234 21 |3 1 0   '],
  ['꽃잎 편지',108,62,'triangle',[0,2,4,7,9],[0,7,9,5,4,9,5,7],'42 35 4 |31 23 1 |524 32 1|0 12 34 |65 42 3 |54 35 4 |21 03 2 |1 3 0   '],
  ['유리빛 파도',82,57,'sine',[0,3,5,7,10],[0,-2,-4,-5,0,3,-4,-2],'0 3 45  | 4 3 21 |2 43 1  | 21 0   |3 5 67  | 6 5 43 |4 32 1  | 31 0   '],
  ['도토리 행진곡',118,55,'triangle',[0,2,4,7,9],[0,5,0,7,9,5,7,0],'02 32 1 |23 54 3 |02 32 10|1 3 31  |42 54 32|34 65 4 |31 21 3 |2 1 0   '],
  ['첫눈의 종',72,65,'sine',[0,2,3,7,8],[0,-4,-2,-5,0,3,-2,-5],'5   432 |3  12   |4 32 1  |0   3   |6   543 |5  34   |2 31 2  |0       '],
  ['달빛의 메아리',90,57,'triangle',[0,2,3,7,10],[0,0,-4,-2,0,3,-4,7],'03 10 3 |24 32 1 |03 45 3 |21 32   |05 43 5 |64 53 4 |32 10 2 |1 3  0  ']
 ].map(([name,bpm,key,voice,scale,bass,notes])=>({name,bpm,key,voice,scale,bass,notes:notes.split('|')}))
 let ctx,music,fx,world=0,step=0,next=0,lastHit=-1
 const settings={music:35,fx:55}
 try{
  const prefs=JSON.parse(localStorage.leafSound)
  for(const k in settings)if(Number.isFinite(prefs[k]))settings[k]=Math.min(100,Math.max(0,prefs[k]))
 }catch{}
 function volume(key,value){
  settings[key]=Number(value)
  try{localStorage.leafSound=JSON.stringify(settings)}catch{}
  if(ctx)(key==='music'?music:fx).gain.setTargetAtTime(settings[key]/100,ctx.currentTime,.015)
 }
 function tone(bus,hz,at,duration,level,type='sine',end=hz){
  const osc=ctx.createOscillator(),gain=ctx.createGain()
  osc.type=type;osc.frequency.setValueAtTime(hz,at)
  if(end!==hz)osc.frequency.exponentialRampToValueAtTime(end,at+duration)
  gain.gain.setValueAtTime(.0001,at)
  gain.gain.exponentialRampToValueAtTime(level,at+.012)
  gain.gain.exponentialRampToValueAtTime(.0001,at+duration)
  osc.connect(gain).connect(bus);osc.start(at);osc.stop(at+duration)
 }
 // 다음 음을 재생 시각보다 먼저 예약해 화면을 그리는 속도가 달라져도 박자를 유지한다.
 function schedule(){
  if(!ctx||ctx.state!=='running'||document.hidden||!settings.music)return
  const s=scores[world],beat=30/s.bpm
  const hz=n=>440*2**((s.key+n-69)/12)
  next=Math.max(next,ctx.currentTime+.012)
  while(next<ctx.currentTime+.18){
   const bar=step>>3,j=step%8,n=s.notes[bar][j],root=s.bass[bar]-12
   if(j===0||j===4)tone(music,hz(root+(j?7:0)),next,beat*6,.17)
   if(j%2===1)tone(music,hz(root+[12,19,24,19][j>>1]),next,beat*2,.05,'triangle')
   if(n&&n!==' '){
    const f=hz(s.scale[n%5]+12*Math.floor(n/5))
    tone(music,f,next,beat*3,.14,s.voice)
    tone(music,f*2,next,beat*1.3,.04)
    if(world===2||world===5)tone(music,f,next+beat*1.5,beat*2,.035)
   }
   step=(step+1)%64;next+=beat
  }
 }
 // 브라우저의 자동 재생 제한에 맞춰 사용자 입력 후 오디오를 처음 생성하거나 재개한다.
 function unlock(){
  if(document.hidden)return
  try{
   if(!ctx){
    const Audio=window.AudioContext||window.webkitAudioContext
    if(!Audio)return
    ctx=new Audio()
    music=ctx.createGain();fx=ctx.createGain()
    music.gain.value=settings.music/100;fx.gain.value=settings.fx/100
    music.connect(ctx.destination);fx.connect(ctx.destination)
    setInterval(schedule,100)
   }
   if(ctx.state!=='running')ctx.resume().then(schedule).catch(()=>{})
   else schedule()
  }catch{} // Audio may be unavailable in embedded browsers.
 }
 // 여러 캐릭터가 동시에 타격할 때 소리가 겹치지 않도록 타격음 사이에 최소 간격을 둔다.
 function play(name,id=0){
  if(!ctx||!settings.fx||document.hidden)return
  const t=ctx.currentTime
  if(name==='hit'){
   if(t-lastHit<.09)return
   lastHit=t
   const skillType=kind(id),pitch=1+(id%7)*.035
   if(['ice','bolt','pierce'].includes(skillType)){
    tone(fx,1450*pitch,t,.14,.08,'sine',510)
    tone(fx,950*pitch,t+.025,.12,.06,'triangle',1850)
   }else if(['fire','blast','stun'].includes(skillType)){
    tone(fx,255*pitch,t,.26,.22,'triangle',37)
    tone(fx,120*pitch,t+.02,.18,.12,'sine',50)
   }else{
    tone(fx,185*pitch,t,.13,.17,'triangle',46)
    tone(fx,720*pitch,t,.07,.06,'sine',180)
   }
  }else if(name==='tap')tone(fx,880,t,.09,.12,'sine',540)
  else if(name==='join')tone(fx,300,t,.21,.14,'triangle',940)
  else if(name==='reward')tone(fx,1175,t,.32,.12,'sine',1568)
  else if(name==='summon'){
   for(const [i,f] of [392,494,587,784,988,1175,1568].slice(0,4+Math.floor(id/2)).entries())
    tone(fx,f,t+i*.085,.52,.14)
  }
 }
 document.addEventListener('pointerdown',e=>{unlock();if(e.target.closest('button:enabled'))play('tap')},true)
 document.addEventListener('keydown',unlock,true)
 document.addEventListener('touchend',unlock,{passive:true})
 document.addEventListener('visibilitychange',()=>{
  if(!ctx)return
  if(document.hidden)ctx.suspend().catch(()=>{})
  else unlock()
 })
 return {settings,volume,play,select(i){
  if(i!==world&&scores[i]){world=i;step=next=0;schedule()}
 },track:()=>scores[world].name}
})()
