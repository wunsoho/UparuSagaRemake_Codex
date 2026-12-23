const preferences=document.querySelector('#preferences')
const bulletin=document.querySelector('#bulletin')
const gear=document.querySelector('#gear')
gear.onclick=()=>{
 preferences.querySelector('small').textContent='재생 곡  ·  '+soundtrack.track()
 preferences.showModal()
}
for(const slider of preferences.querySelectorAll('input')){
 const key=slider.name
 slider.value=soundtrack.settings[key]
 const label=slider.parentElement.querySelector('output')
 label.value=slider.value+'%'
 slider.oninput=()=>{
  soundtrack.volume(key,slider.value)
  label.value=slider.value+'%'
 }
 slider.onchange=()=>soundtrack.play('tap')
}
preferences.querySelector('[type=button]').onclick=()=>openNews()
const articles=[...bulletin.querySelectorAll('article')]
const pager=bulletin.querySelector('.newsPager')
let newsIndex=0,swipeStart
function turnPage(i){
 newsIndex=(i+articles.length)%articles.length
 articles.forEach((article,j)=>article.hidden=j!==newsIndex)
 pager.querySelectorAll('span').forEach((dot,j)=>dot.classList.toggle('selected',j===newsIndex))
 pager.querySelector('output').textContent=(newsIndex+1)+' / '+articles.length
 bulletin.style.setProperty('--scene',newsIndex*50+'%')
 bulletin.querySelector('.newsBody').scrollTop=0
}
function openNews(){
 turnPage(0)
 bulletin.showModal()
}
pager.firstElementChild.onclick=()=>turnPage(newsIndex-1)
pager.lastElementChild.onclick=()=>turnPage(newsIndex+1)
bulletin.addEventListener('keydown',e=>{
 if(e.key==='ArrowRight'||e.key==='ArrowLeft'){
  e.preventDefault()
  turnPage(newsIndex+(e.key==='ArrowRight'?1:-1))
 }
})
bulletin.addEventListener('pointerdown',e=>{
 swipeStart=e.isPrimary&&e.target.closest('.newsCover,.newsBody')?e:null
})
bulletin.addEventListener('pointercancel',()=>swipeStart=null)
bulletin.addEventListener('pointerup',e=>{
 const start=swipeStart
 swipeStart=null
 if(!start||start.pointerId!==e.pointerId)return
 const dx=e.clientX-start.clientX
 if(Math.abs(dx)>Math.max(38,Math.abs(e.clientY-start.clientY)*1.5)){
  turnPage(newsIndex+(dx<0?1:-1))
  soundtrack.play('tap')
 }
})
let announced=false
function loginNews(){
 if(announced||!username)return
 announced=true
 try{
  if(localStorage.getItem('leaf.news.sound1.'+username)===clock.day)return
 }catch{}
 openNews()
}
bulletin.onclose=()=>{
 if(bulletin.querySelector('input').checked&&username){
  try{localStorage.setItem('leaf.news.sound1.'+username,clock.day)}catch{}
 }
}
let rewardSource
document.addEventListener('pointerdown',e=>{rewardSource=[e.clientX,e.clientY]},true)
function flyFunds(gems,amount){
 const modal=document.querySelector('dialog[open]')
 const wallet=modal?.querySelector(gems?'.wallet b,#wallet':'#wallet')
 const view=canvas.getBoundingClientRect()
 const point=(x,y)=>[view.left+x*view.width/1280,view.top+y*view.height/720]
 const rect=wallet?.getBoundingClientRect()
 const [tx,ty]=rect?[rect.left+rect.width*(gems?.5:.2),rect.top+rect.height/2]:
  attendanceOpen?point(427,497):point(1020,112)
 const [x,y]=page==='result'?point(640,485):rewardSource||point(640,360)
 const host=modal||document.body
 soundtrack.play('reward')
 if(!Element.prototype.animate)return
 const drift=reduced.matches?0:Math.min(8,3+Math.floor(Math.log2(1+amount)))
 for(let i=0;i<=drift;i++){
  const tag=document.createElement('span')
  tag.className='flight '+(i?(gems?'gem':'coin'):'amount')
  tag.textContent=i?(gems?'◆':'★'):'+'+amount.toLocaleString()+(gems?' ◆':' G')
  host.append(tag)
  const at=(a,b,s)=>'translate('+a+'px,'+b+'px) translate(-50%,-50%) scale('+s+')'
  const frames=i?[
   {transform:at(x,y,.4),opacity:0},
   {transform:at(x+Math.cos(i*2.4)*46,y-35+Math.sin(i*2.4)*28,1.2),opacity:1,offset:.3},
   {transform:at(tx,ty,.7),opacity:1}
  ]:[{transform:at(tx,ty+24,1),opacity:1},{transform:at(tx,ty+24,1),opacity:0}]
  const motion=tag.animate(frames,{duration:i?570:1050,delay:i*44,fill:"backwards",easing:'ease-in-out'})
  motion.onfinish=motion.oncancel=()=>tag.remove()
 }
}
function rewardChanges(prev){
 if(!prev)return
 const gold=save.g-prev.g,gems=save.diamonds-prev.diamonds
 if(gold<=0&&gems<=0)return
 const snapshot=save
 setTimeout(()=>{
  if(save!==snapshot||document.hidden)return
  if(gold>0)flyFunds(false,gold)
  if(gems>0)flyFunds(true,gems)
 },page==='result'&&!reduced.matches?2120:0)
}

// A short, deterministic impact. No DOM nodes, timers or per-character particle lists.
function skillBurst(u,k,x,y,target,ty,p){
 if(reduced.matches||p<.34)return
 const t=(p-.34)/.66,seed=u.i,energy=Math.sin(Math.PI*t)
 const tint=elementColors[elementIds[seed]]
 c.save()
 c.globalAlpha=.9*energy
 c.lineCap='round'
 c.translate(target,ty)
 c.scale(u.d,1)
 const r=(13+27*t)*(1+rank(seed)*.06)
 if(k==='heal'||k==='chorus'||k==='drain'){
  const heal=k!=='drain'
  if(!heal)c.translate((x-target)*u.d*t,(y-ty)*t)
  for(let j=0;j<5;j++){
   const a=j*1.257+seed+t*2
   sparkle(28*Math.cos(a),16*Math.sin(a)-t*37,5+j%3,heal?'#9affac':'#ff92cd')
  }
 }else if(k==='guard'||k==='aegis'||k==='thorn'){
  c.translate((x-target)*u.d,y-ty)
  c.rotate(seed+t*.8)
  c.beginPath()
  for(let j=0;j<6;j++)c.lineTo(r*Math.cos(j*Math.PI/3),r*Math.sin(j*Math.PI/3))
  c.closePath();c.strokeStyle=k==='thorn'?'#aff575':'#b0fbff';c.lineWidth=3;c.stroke()
 }else if(k==='hunt'||k==='double'||k==='dash'||k==='pierce'){
  c.rotate(seed%4*.18-.35)
  for(let j=-1;j<=1;j++){
   const h=j*11
   trail(tint,5,-r,h+18,0,h,r,h-22)
   trail('#fffbd0',2,-r,h+18,0,h,r,h-22)
  }
 }else if(k==='wave'){
  for(let j=0;j<3;j++){
   c.beginPath();c.arc(j*12-25,0,r,-1.3,1.3)
   c.strokeStyle=j===1?'white':'#5cecff';c.lineWidth=4;c.stroke()
  }
 }else{
  c.rotate(seed%7*.3)
  for(let j=0;j<5+seed%4;j++){
   c.rotate(2*Math.PI/(5+seed%4))
   if(k==='ice'||k==='bolt'){
    const color=k==='ice'?'#81f5ff':'#ffeb66'
    trail(color,4,0,0,r*.65,-4,r*.58,2,r+6,0)
    sparkle(r,0,4,'white')
   }else if(k==='poison'){
    c.beginPath();c.arc(r,0,3+j%4,0,Math.PI*2);c.fillStyle='#d896ff';c.fill()
   }else if(k==='fire'||k==='blast'){
    c.beginPath();c.ellipse(r*.8,0,13,6,0,0,Math.PI*2);c.fillStyle=k==='fire'?'#ff6724':'#ffbd39';c.fill()
    sparkle(r*.85,0,7,'#fff7a0')
   }else sparkle(r,0,k==='stun'?10:6,tint)
  }
 }
 c.restore()
}
