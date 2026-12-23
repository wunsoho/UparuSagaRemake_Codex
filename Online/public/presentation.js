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

// Local effect coordinates: origin at the attacker, positive X toward impact.
// Cache soft lights instead of applying a blur filter to every particle.
const spellLights=new Map()
function radiance(x,y,r,hue,opacity=1){
 if(r<=0||opacity<=0)return
 let light=spellLights.get(hue)
 if(!light){
  light=document.createElement('canvas')
  light.width=light.height=128
  const g=light.getContext('2d'),fill=g.createRadialGradient(64,64,0,64,64,64)
  fill.addColorStop(0,'#fffde8');fill.addColorStop(.16,hue);fill.addColorStop(.48,hue+'77');fill.addColorStop(1,hue+'00')
  g.fillStyle=fill;g.fillRect(0,0,128,128)
  spellLights.set(hue,light)
 }
 const a=c.globalAlpha
 c.globalAlpha*=opacity;c.drawImage(light,x-r,y-r,r*2,r*2);c.globalAlpha=a
}
const spectra={fire:'#ff5615',ice:'#4aafff',bolt:'#8670ff',heal:'#35eb95',chorus:'#47e7c3',drain:'#db36c3',poison:'#9fe82d',wave:'#28bcff',aegis:'#35c891',hunt:'#ef4258'}
const signatures={23:'#ff5092',24:'#ff91ef',26:'#ffad17',27:'#9157ff',28:'#68cdff',29:'#7fea95',100:'#589bff',103:'#9291ff',193:'#fe79e9',194:'#80daff',195:'#ffbb21',197:'#fc5043',198:'#ae7cff'}
function spellColor(i){return signatures[i]||spectra[kind(i)]||elementColors[elementIds[i]]}
function plume(x,y,a,length,width,hue,bend=0){
 c.save();c.translate(x,y);c.rotate(a)
 const ink=c.createLinearGradient(0,0,length,0)
 ink.addColorStop(0,'#ffffee');ink.addColorStop(.38,hue);ink.addColorStop(1,hue+'00')
 c.fillStyle=ink;c.beginPath();c.moveTo(0,0)
 c.quadraticCurveTo(length*.26,bend-width,length,0)
 c.quadraticCurveTo(length*.42,bend+width*.4,0,0);c.fill()
 c.restore()
}
const unitInterval=t=>Math.min(1,Math.max(0,t))
function strikeTiming(p){
 const ease=v=>{v=unitInterval(v);return v*v*(3-2*v)}
 const wind=ease(p/.245),launch=ease((p-.245)/.255)
 return -.09*wind*(1-launch)+launch*(1-ease((p-.57)/.43))
}
function spellFX(u,x,y,p,size,ty,basic=false,showcase=false){
 if(p<0||p>=1)return
 const i=u.i,k=basic?(ranged(i)||support(i)?'pierce':'slash'):u.heal?'heal':kind(i)
 const legendary=!basic&&rank(i)===5
 const hue=basic?elementColors[elementIds[i]]:spellColor(i)
 const scale=showcase?2.12:Math.max(.72,Math.min(1.28,size/92))
 const dx=(u.aim-x)*u.d/scale,dy=(ty-y)/scale
 const origin=showcase?size*.45/scale:34
 const charge=unitInterval(p/.29),flight=unitInterval((p-.28)/.25),tail=unitInterval((p-.51)/.49)
 const burst=Math.sin(Math.sqrt(tail)*Math.PI)
 const energy=Math.sin(Math.PI*p),tau=2*Math.PI
 const seed=i*2.399
 c.save();c.translate(x,y);c.scale(u.d*scale,scale)
 c.lineJoin=c.lineCap='round'
 c.globalAlpha*=showcase?1:.84
 if(!basic){
  const glow=charge*(1-flight)
  radiance(origin,-6,35,hue,glow*.8)
  if(legendary){
   c.save();c.translate(0,41);c.scale(1,.29);c.rotate(seed+p*2)
   c.globalAlpha*=energy
   for(const r of [59,63,76]){
    c.strokeStyle=r===63?'#fffac5':hue;c.lineWidth=r===63?1:3
    c.beginPath();c.arc(0,0,r,0,tau);c.stroke()
   }
   for(let j=0;j<12;j++){c.rotate(tau/12);sparkle(69,0,5,'#fff9ce')}
   c.restore()
  }
  for(let j=0;j<(legendary?12:5)&&glow>0;j++){
   const a=seed+j*2.4+p*3,r=(1-charge)*55+6
   plume(origin+r*Math.cos(a),-6+r*Math.sin(a),a,22*glow,4,hue)
  }
 }
 if(p>.28){
  const head=origin+(dx-origin)*flight,alt=dy*flight-14*Math.sin(flight*Math.PI)
  const beam=Math.atan2(dy,dx-origin)
  const span=Math.hypot(dx-origin,dy)
  c.save();c.globalAlpha*=Math.min(1,(p-.28)*11,1-tail)
  if(k==='bolt'){
   for(let j=0;j<(legendary?3:1);j++){
    const path=new Path2D()
    const sky=j>0
    for(let h=0;h<=14;h++){
     const f=h/14*flight,w=Math.sin(f*Math.PI)
     const jitter=(Math.sin(h*h*1.79+i+j*31+Math.floor(p*12))*15+Math.cos(h*2.07+j)*7)*w
     const bx=sky?dx+(j===1?-46:58)*(1-f)+jitter:origin+(dx-origin)*f
     const by=sky?dy-168*(1-f):dy*f+jitter
     path.lineTo(bx,by)
     if(legendary&&h%5===3){
      const side=h===8?1:-1
      trail(hue,3,bx,by,bx+14*side,by+9,bx+10*side,by+15,bx+32*side,by+22)
      trail('#fffaff',1,bx,by,bx+14*side,by+9,bx+10*side,by+15,bx+32*side,by+22)
     }
    }
    for(const width of [14,6,2]){
     c.lineWidth=width;c.strokeStyle=width===2?'white':hue+(width===14?'44':'cd');c.stroke(path)
    }
   }
  }else if(['guard','thorn','aegis','heal','chorus'].includes(k)){
   const shield=['guard','thorn','aegis'].includes(k)
   c.save();c.translate(shield?0:dx,shield?0:dy)
   const radius=(legendary?77:56)*(.62+.38*flight)
   radiance(0,0,radius*1.5,hue,shield?.13:.38)
   for(let j=0;j<(legendary?16:9);j++){
    const a=j*2.4+seed+p*3,r=radius*(.6+j%4*.14)
    const xx=Math.cos(a)*r,yy=shield?Math.sin(a)*r:53-((j*17+p*148)%138)
    sparkle(xx,yy,4+j%5,j%2?hue:'#fffbd2')
    if(!shield)plume(xx,yy,1.57,32,5,hue)
   }
   if(shield){
    c.beginPath();c.arc(0,0,radius,0,tau)
    const glass=c.createRadialGradient(0,0,0,0,0,radius)
    glass.addColorStop(0,hue+'00');glass.addColorStop(.76,hue+'24');glass.addColorStop(1,hue+'cc')
    c.fillStyle=glass;c.fill();c.strokeStyle='#edfffa';c.lineWidth=2;c.stroke()
    c.clip();c.strokeStyle='#ffffff48';c.lineWidth=1
    for(let n=-3;n<=3;n++)for(let m=-3;m<=3;m++){
     c.beginPath()
     for(let h=0;h<6;h++)c.lineTo(24*n+16*Math.cos(h*tau/6),27.71*(m+(n%2)/2)+16*Math.sin(h*tau/6))
     c.closePath();c.stroke()
    }
   }else for(let j=0;j<3;j++){
    c.beginPath();c.ellipse(0,42-(p*120+j*33)%102,radius,14,0,p*6+j,p*6+j+4.9)
    c.lineWidth=2;c.strokeStyle=j?hue:'#fffce3';c.stroke()
   }
   c.restore()
  }else if(['double','slash','dash','stun','hunt'].includes(k)){
   const cuts=k==='double'?2:k==='hunt'?3:1
   for(let j=0;j<cuts;j++){
    c.save();c.translate(dx,dy)
    c.rotate((j===1?-1:1)*(.4+seed%1)+j*.33)
    c.scale(1,j===1?-1:1)
    // Draw only the travelled length of the blade, tapering both ends.
    const sweep=unitInterval((p-.36-.064*j)/.32)
    const start=Math.max(0,2*sweep-1),end=Math.min(1,2*sweep)
    c.globalAlpha*=Math.sin(sweep*Math.PI)**.5
    for(const width of [27,12,4]){
     c.fillStyle=width===4?'#fffcec':hue+(width===27?'66':'ef')
     c.beginPath()
     for(let n=0;n<=24;n++){
      const f=n<=12?n/12:2-n/12,t=start+(end-start)*f
      const w=(n<=12?1:-1)*width*Math.sin(f*Math.PI)*.55
      c.lineTo(-86+280*t-138*t*t-w*t,-52+20*t+100*t*t+w*(1-t))
     }
     c.fill()
    }
    radiance(-86+280*end-138*end*end,-52+20*end+100*end*end,16,hue)
    c.restore()
   }
  }else if(k==='drain'){
   for(let j=0;j<(legendary?9:4);j++){
    const f=unitInterval((p-.27-j*.022)/.48)
    const arc=Math.sin(f*Math.PI)*(j-4)*21
    const px=dx*(1-f),py=dy*(1-f)+arc
    plume(px,py,Math.atan2(dy-(j-4)*66*Math.cos(f*Math.PI),dx),65,9,hue,arc*.44)
    radiance(px,py,14,hue)
   }
  }else{
   const count=legendary?13:basic?2:6
   for(let j=0;j<count;j++){
    const off=(j-(count-1)/2)
    const a=beam+Math.PI+off*.056
    plume(head,alt,a,Math.min(span+35,65+j%4*23),j?12:23,j%3?hue:'#fff6b0',off*9*Math.sin(p*7+j*.12))
   }
   radiance(head,alt,basic?18:42,hue)
   if(k==='fire'||k==='poison'){
    for(let j=0;j<(legendary?22:8);j++){
     const f=(j*.618+p*2)%1
     const xx=head-(head-origin)*f,yy=alt*(1-f)+Math.sin(seed+j*8+p*11)*(8+12*f)-16*f
     radiance(xx,yy,(1-f)*21+3,hue,.75)
     plume(xx,yy,3.5+Math.sin(j)*.42,36*(1-f),10,hue,13)
    }
   }
   if(i===25||i===197){
    for(const sign of [-1,1])for(let j=0;j<8;j++)
     plume(head,alt,Math.PI+sign*(.48+j*.12+Math.sin(p*12)*.3),(104-j*6)*Math.sqrt(flight),14,j%2?'#ffb01b':hue,sign*30)
   }
  }
  c.restore()
 }
 if(burst>0){
  c.save();c.translate(dx,dy)
  c.globalAlpha*=burst
  const radius=basic?32:legendary?91:58
  radiance(0,0,radius,hue,['guard','thorn','aegis'].includes(k)?.12:.72)
  if(k==='ice'){
   for(let j=-2;j<=2;j++){
    c.save();c.translate(j*19,45);c.rotate(j*.26)
    const h=(120-Math.abs(j)*24)*unitInterval(tail*6)
    const crystal=c.createLinearGradient(0,-h,0,0)
    crystal.addColorStop(0,'#ffffff');crystal.addColorStop(.5,'#54c7ff');crystal.addColorStop(1,'#4555d688')
    for(const sign of [-1,1]){
     c.fillStyle=sign===1?'#c7fbffdd':crystal;c.strokeStyle='#c3ffff'
     c.beginPath();c.moveTo(0,-h);c.lineTo(sign*16,-h*.47);c.lineTo(sign*8,0);c.lineTo(0,0);c.fill();c.stroke()
    }
    c.fillStyle='#456dca88';c.beginPath();c.moveTo(-16,-h*.47);c.lineTo(16,-h*.47);c.lineTo(0,-h*.26);c.fill()
    c.restore()
   }
  }
  for(let j=0;j<(basic?6:legendary?22:11);j++){
   const a=seed+j*2.4,r=radius*(.36+(j*13%19)/19)*Math.sqrt(tail)
   const xx=r*Math.cos(a),yy=r*Math.sin(a)
   plume(xx,yy,a+Math.PI,r*.65,3+j%4,j%2?hue:'#fff5b0')
   if(j%4===0)sparkle(xx,yy,3+j%6,'white')
  }
  c.restore()
 }
 c.restore()
}
