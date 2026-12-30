// 공지·설정과 시각 효과를 담당한다. 여기서 그리는 재화와 공격 효과는 서버 잔액이나 피해량을 변경하지 않는다.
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
// 이전 저장 기록과 새 잔액을 비교해 늘어난 재화만 보유량 표시창으로 날린다.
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
// 색상별 빛 번짐을 작은 캔버스에 한 번 그린 뒤 위치·크기·밝기만 바꿔 재사용한다.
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
// 도감과 전투가 공유하는 연출 진입점. p는 진행률(0~1), ty는 목표 높이, showcase는 도감 확대 여부다.
function spellFX(u,x,y,p,size,ty,basic=false,showcase=false){
 if(p<0||p>=1)return
 if(basic)return basicStrike(u,x,y,p,size,ty,showcase)
 const i=u.i,k=u.heal?'heal':kind(i)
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
 const own=!basic&&['aegis','thorn','guard'].includes(k)
 const custom=!basic&&(u.heal||i===27||i===196||i===168)
 if(p>.28&&!custom){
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
 if(burst>0&&!custom){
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
 if(!basic&&p>.15){
  const anchor=signaturesById[i].path==='wall'||own
  wildFX(i,p,anchor?0:dx,anchor?0:dy,u.heal,showcase)
 }
 c.restore()
}

// Local silhouettes for the animals' projectiles and healing particles.
const wildMarks={}
function mark(keys,d,tint){
 const outline=new Path2D(d)
 for(const key of keys.split(' '))wildMarks[key]={outline,tint}
}
mark('paw','M-7 6Q-9 3 0 -3Q10 3 7 6Q3 9 0 7Q-4 9 -7 6M-8 -1a2 3 0 1 0 0 -6a2 3 0 1 0 0 6M0 -4a2 3 0 1 0 0 -6a2 3 0 1 0 0 6M8 -1a2 3 0 1 0 0 -6a2 3 0 1 0 0 6','#ffc892')
mark('snow','M0 -11L2 -4L9 -6L5 0L9 6L2 4L0 11L-2 4L-9 6L-5 0L-9 -6L-2 -4Z','#84dfff')
mark('bamboo','M-3 10V-10H3V10ZM-5 0H5M2 -1Q6 -10 11 -8Q9 -2 2 -1','#7ed751')
mark('note','M-4 5V-7L7 -10V1a4 3 0 1 1 -2 -2V-6L-2 -4V5a4 3 0 1 1 -2 -2Z','#ff98cc')
mark('ember flame','M1 10Q-13 7 -5 -5L-3 0Q2 -4 0 -12Q14 1 4 9Q6 2 1 0Q-3 4 1 10','#ff742e')
mark('shield','M0 -10L9 -6Q9 6 0 11Q-9 6 -9 -6Z M0 -7V7','#52cfa8')
mark('nut','M-7 -4Q-8 5 0 10Q8 5 7 -4ZM-9 -4Q-9 -10 0 -9Q9 -10 9 -4ZM0 -9L2 -12','#d78735')
mark('leaf seed','M-8 8Q-12 -5 9 -10Q9 10 -8 8L4 -5Z','#6ad26a')
mark('wool mist','M-8 5Q-15 -1 -7 -4Q0 -14 6 -5Q14 -4 9 4Q5 8 -8 5','#dfcaff')
mark('fang horn spike','M-5 -10Q0 1 8 10Q-10 6 -9 -9Z','#ffd895')
mark('feather','M-9 10Q-6 -10 9 -11L7 -3L2 0L7 -1Q6 5 -6 7L4 -5Z','#9adfff')
mark('claw','M-10 8Q-7 -5 -1 -10L-6 6ZM-3 9Q0 -6 6 -10L1 7ZM4 9Q6 -4 12 -8L8 7Z','#ffe399')
mark('shell scale','M0 -10L9 -5V5L0 10L-9 5V-5ZM0 -5L4 0L0 5L-4 0Z','#68dabe')
mark('star','M0 -11L3 -3L11 0L3 3L0 11L-3 3L-11 0L-3 -3Z','#ffe38a')
mark('ice jade','M0 -12L6 -1L2 10L-5 4L-6 -3ZM0 -12L-1 1L2 10M-6 -3L-1 1L6 -1','#6df4ed')
mark('antler coral','M-1 10L-2 0L-8 -3L-10 -9L-5 -4L-2 -3L-1 -12L2 -10L1 0L5 -2L8 -8L8 0L2 4L2 10Z','#efb869')
mark('drop','M0 -11Q-14 6 0 9Q14 6 0 -11','#56dfff')
mark('soul','M-8 6Q-12 -7 0 -5Q6 -4 8 -11Q11 4 -3 9Q3 4 0 0Q-7 -3 -8 6','#e38fff')

mark('wood','M-8 -8L5 -9Q13 -5 7 9L-7 8Q-12 0 -8 -8M-7 1H6','#ba7341')
mark('stone mud sand','M-9 2L-5 -7L3 -9L9 -1L6 6L-5 8ZM-5 -7L1 -2L9 -1L1 -2L-5 8','#d79557')
mark('hoof','M-9 -9L-4 -9V3Q0 8 4 3V-9H9V4Q0 16 -9 4Z','#ffa566')
mark('sun','M-10 0L-6 -3L-7 -8L-2 -6L0 -11L3 -6L8 -8L6 -3L11 0L6 3L8 8L3 6L0 11L-3 6L-8 8L-6 3Z','#ffad24')
mark('tongue','M-10 5Q-3 -6 3 -4Q12 -4 8 2Q6 5 2 1Q0 -1 -10 5','#ff6889')
mark('ink','M-9 -5Q-1 -6 1 -11Q3 -4 10 -5Q7 1 11 7Q1 3 -4 10Q-3 4 -11 3Z','#433075')
mark('moon','M5 -10A11 11 0 1 0 10 5A10 10 0 0 1 5 -10','#ffdf81')
mark('eye','M-11 0Q0 -13 11 0Q0 13 -11 0ZM0 -5L2 0L0 5L-2 0Z','#ca67ff')
mark('petal lotus','M0 9Q-11 -5 -2 -10L0 -6L3 -10Q12 -4 0 9','#ff9fc9')
mark('spark','M1 -11L-7 2H-1L-3 11L8 -3H2L6 -11Z','#9eeaff')
mark('honey coin bubble clock','M10 0A10 10 0 1 0 -10 0A10 10 0 1 0 10 0M-6 -2Q-5 -6 -1 -6','#ffd557')
mark('silk vine','M-9 7Q-12 -3 0 -2Q8 -1 7 -10Q13 1 0 2Q-8 1 -9 7','#8ade77')
mark('maple','M0 11L-1 5L-10 3L-7 0L-10 -6L-3 -3L0 -11L3 -3L10 -6L7 0L10 3L1 5Z','#ff794a')
mark('butterfly','M0 2Q-13 -17 -10 -2L-6 2Q-11 12 0 4Q11 12 6 2L10 -2Q13 -17 0 2','#fb91ff')
// 동물별 스킬에 문양과 궤적을 더한다. 황룡은 적중 후 지면 방전만 그리고 문양 단계는 건너뛴다.
function wildFX(i,p,dx,dy,heal,large){
 const {motif,path}=signaturesById[i]
 if(i===26){
  const hit=unitInterval((p-.51)/.34)
  if(hit>0&&hit<1){
   c.save();c.globalAlpha*=1-hit
   for(const sign of [-1,1])discharge(dx,dy,dx+sign*84*Math.sqrt(hit),dy+31,1,p*27,'#ffb518')
   c.restore()
  }
  return
 }
 const {outline,tint}=wildMarks[motif]
 const hue=motif==='bubble'?'#7eeaff':motif==='clock'?'#aa99ff':tint
 const q=unitInterval((p-.21)/.44),impact=unitInterval((p-.48)/.52)
 const pulse=Math.sin(Math.PI*p),tau=2*Math.PI
 function stamp(x,y,s,a=0){
  c.save();c.translate(x,y);c.rotate(a);c.scale(s,s)
  c.fillStyle=hue;c.strokeStyle='#fff5cb';c.lineWidth=1.05
  c.fill(outline);c.stroke(outline);c.restore()
 }
 c.save()
 c.globalAlpha*=Math.min(1,p*6,(1-p)*5)
 const n=large?7:4
 if(heal){
  radiance(dx,dy,75,hue,.48*pulse)
  if(path==='tide'||path==='pool'){
   for(let j=0;j<3;j++){
    c.strokeStyle=hue;c.lineWidth=2;c.beginPath()
    c.ellipse(dx,dy+39-j*9,14+72*q-j*5,6+q*9,0,p*5+j,p*5+j+5);c.stroke()
   }
   if(motif==='moon')stamp(dx,dy-87,2*pulse)
  }
  if(motif==='butterfly'){
   for(const d of [-1,1])for(let j=0;j<6;j++)
    plume(dx,dy,d*(.35+j*.21)+Math.PI*(d===-1?1:0),97*pulse,28,hue,d*30)
  }
 }
 if(path==='abyss'){
  const r=60*pulse
  c.save();c.translate(dx,dy);c.rotate(-p*5)
  radiance(0,0,r*1.7,'#9a42ff')
  c.fillStyle='#160728';c.beginPath();c.arc(0,0,r*.63,0,tau);c.fill()
  for(let j=0;j<9;j++){
   c.rotate(tau/9);plume(r*.49,0,1.1,r*1.7,21,'#be69ff',-r*.43)
   stamp(r*.79,0,pulse*.84,1.6)
  }
  c.restore()
  for(let j=0;j<5;j++){
   const f=(p*1.6+j*.2)%1
   radiance(dx*(1-f),dy*(1-f)+Math.sin(f*Math.PI)*(j-2)*15,13,'#a760ff')
  }
 }else if(path==='eclipse'){
  radiance(dx,dy,93,'#ff6643')
  c.beginPath();c.arc(dx,dy,46*pulse,0,tau);c.fillStyle='#200d38';c.fill()
  for(const sign of [-1,1])for(let j=-2;j<=2;j++)stamp(dx+j*17,dy+sign*(66-48*q),1.2,sign>0?Math.PI:0)
 }else if(path==='grove'||path==='grow'){
  for(let j=-2;j<=2;j++){
   const x=dx+j*26,h=(90-14*Math.abs(j))*q
   c.strokeStyle='#91eb83';c.lineWidth=3;c.beginPath();c.moveTo(x,dy+43);c.quadraticCurveTo(x-18,dy+32-h*.5,x,dy+43-h);c.stroke()
   stamp(x,dy+43-h,1.25*q,j*.37)
  }
 }else if(path==='shaft'){
  c.fillStyle=fade(dy-150,200,hue+'00',hue+'99','#fff9cacc')
  c.fillRect(dx-24*q,dy-150,48*q,188)
  for(let j=0;j<n;j++)stamp(dx+Math.sin(j*11)*46,dy+40-(j*29+p*152)%145,.94,j*.28)
 }else if(path==='pool'||path==='blanket'||path==='wall'){
  const wall=path==='wall'
  for(let j=-3;j<=3;j++){
   const angle=j*.46
   const h=path==='pool'?32:wall?0:-4
   stamp(dx+Math.sin(angle)*64,dy+h+Math.cos(angle)*(wall?-62:path==='pool'?9:-42)*q,1.42*q,angle)
  }
 }else if(path==='lash'){
  for(const w of [9,4]){c.strokeStyle=w===9?hue:'#fffacd';c.lineWidth=w;c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(dx*.55,dy*.5+50*Math.sin(p*tau),dx*q,dy*q);c.stroke()}
  stamp(dx*q,dy*q,1.3)
 }else{
  for(let j=0;j<n;j++){
   const b=j/(n-1)-.5,a=b*tau+p*4
   const f=unitInterval((p-.16-j*.032)/.42),arc=Math.sin(f*Math.PI)
   let x=dx*f,y=dy*f,s=1,rot=0
   switch(path){
    case 'rain':x=dx+b*150;y=dy-152+190*f;rot=Math.PI;break
    case 'orbit':x=dx+69*Math.cos(a);y=dy+55*Math.sin(a);rot=.35*Math.sin(a);break
    case 'spiral':x=dx+71*Math.cos(a+p*4);y=dy+50-115*p+24*Math.sin(a+p*4);break
    case 'ripple':case 'echo':case 'shout':x=dx*f+Math.cos(a)*16;y+=b*108*f;rot=b;break
    case 'tide':case 'surge':x=dx*f+b*104;y+=21*Math.sin(j+p*8);rot=b*2;break
    case 'arc':case 'jump':case 'dive':case 'kick':y-=(path==='dive'?115:path==='arc'?90:53)*arc;rot=f*4;s=1.25;break
    case 'burrow':case 'shatter':x=dx+b*126;y=dy+43-70*arc;rot=b*2;break
    case 'cloud':x=dx+Math.sin(a)*69;y=dy+27*Math.cos(j*17)-p*50;s=1.7;break
    case 'cross':case 'hunt':case 'pincer':x=dx+Math.sign(b)*(1-q)*75;y=dy+b*93;rot=b*2;break
    case 'fan':case 'volley':case 'phoenix':y+=b*(path==='fan'?170:88)*arc;rot=b*2;break
    case 'coil':case 'stream':case 'chain':y+=25*Math.sin(j+f*tau)*arc;rot=f*2;break
    case 'pack':case 'slide':y+=32+(j%2?10:-10);rot=1.3;break
    case 'storm':x=dx+b*112;y=dy-114+Math.sin(j*16)*16;break
   }
   stamp(x,y,s*(.55+.55*pulse),rot)
  }
 }
 c.restore()
}

// Grow a continuous channel to the impact point. Branches follow the same
// channel as it advances, so the leading edge never jumps between frames.
// 시작점부터 진행률만큼 번개 줄기를 그린다. 줄기에서 갈라진 가지와 중심선을 겹쳐 명암을 만든다.
function discharge(x,y,tx,ty,progress,phase,hue){
 const length=Math.hypot(tx-x,ty-y)
 if(progress<=0||length<1)return
 const n=Math.max(6,Math.min(24,Math.ceil(length/11)))
 const core=new Path2D(),forks=new Path2D()
 const spread=Math.min(11,length*.065)
 c.save();c.translate(x,y);c.rotate(Math.atan2(ty-y,tx-x))
 c.lineJoin=c.lineCap='round'
 core.moveTo(0,0)
 let prev=0
 for(let j=1;j<=n;j++){
  const f=j/n,a=unitInterval(progress*n-j+1)
  if(!a)break
  const offset=spread*Math.sin(Math.PI*f)*(.95*Math.sin(j*2.38+phase)+.58*Math.cos(j*j*1.31-phase*.7))
  const xx=length*(j-1+a)/n
  core.lineTo(xx,prev+(offset-prev)*a)
  if(j%4===2&&j<n-1&&a===1){
   const b=spread*(j%8===2?1:-1)*unitInterval((progress-f)*9)
   forks.moveTo(xx,offset)
   forks.lineTo(xx+7,offset+1.2*b)
   forks.lineTo(xx+13,offset+b)
   forks.lineTo(xx+19,offset+2.4*b)
  }
  prev=offset
 }
 c.strokeStyle=hue+'44';c.lineWidth=11;c.stroke(core)
 c.strokeStyle=hue;c.lineWidth=4.5;c.stroke(core);c.lineWidth=2.4;c.stroke(forks)
 c.strokeStyle='#fffde8';c.lineWidth=1.7;c.stroke(core);c.lineWidth=.8;c.stroke(forks)
 radiance(length*progress,prev,23,hue)
 c.restore()
}
// 일반 전격 공격의 충전 → 발사 → 적중 순서다. 적중 시점 0.51은 index.html의 타격음과 맞춘다.
function thunderShot(start,end,dy,p,hue){
 if(p<.12||p>.76)return
 const charge=unitInterval((p-.12)/.21),flight=unitInterval((p-.33)/.18)
 const impact=unitInterval((p-.51)/.25)
 c.save()
 c.globalAlpha*=1-impact
 radiance(start,0,32*charge,hue,1-flight*.8)
 if(flight<1){
  for(let j=0;j<5;j++){
   const a=j*2.4+p*9,r=(1-charge)*30+5
   plume(start+r*Math.cos(a),r*Math.sin(a),a,23*charge,3,hue,8)
  }
 }
 discharge(start,0,end,dy,flight,p*23,hue)
 if(impact>0){
  const r=Math.sqrt(impact)
  radiance(end,dy,63-31*r,hue)
  for(let j=0;j<9;j++){
   const a=j*2.4+.32,radius=r*(28+j*4)
   const x=end+Math.cos(a)*radius,y=dy+Math.sin(a)*radius
   if(j%3===0)discharge(end,dy,x,y,1,j+p*16,hue)
   else plume(x,y,a+Math.PI,21,3,hue)
  }
 }
 c.restore()
}
// Taper the actual flight curve instead of rotating a flat emblem at its tip.
// 투사체가 지나온 곡선을 따라 잔상을 그린 뒤 머리 부분에 불꽃·얼음·물살 등 소재별 모양을 그린다.
function missile(material,hue,travel,start,end,dy,offset){
 const x=start+(end-start)*travel,y=dy*travel-offset(travel)
 const tail=Math.min(travel,76/Math.max(1,Math.abs(end-start)))
 const trail=new Path2D()
 trail.moveTo(x,y)
 let angle=0
 for(let j=1;j<=9;j++){
  const t=travel-tail*j/9
  const px=start+(end-start)*t,py=dy*t-offset(t)
  if(j===1)angle=Math.atan2(y-py,x-px)
  trail.lineTo(px,py)
 }
 c.save();c.lineJoin='round'
 const grad=c.createLinearGradient(x,y,x-(end-start)*tail,dy*(travel-tail)-offset(travel-tail))
 grad.addColorStop(0,hue);grad.addColorStop(1,hue+'00')
 c.strokeStyle=grad;c.lineWidth=5;c.stroke(trail)
 c.translate(x,y);c.rotate(angle)
 radiance(0,0,19,hue,.8)
 if(material==='fire'){
  for(let j=0;j<6;j++){
   const flicker=Math.sin(travel*14+j*4)
   plume(-j*2,j-3,Math.PI+.13*flicker,27+j*4,12-j,hue,12*flicker)
  }
  radiance(0,0,12,'#ffea87')
 }else if(material==='shard'){
  c.fillStyle=hue;c.beginPath();c.moveTo(13,0);c.lineTo(-11,6);c.lineTo(-5,0);c.lineTo(-13,-5);c.fill()
  c.fillStyle='#f0ffff';c.beginPath();c.moveTo(13,0);c.lineTo(-5,0);c.lineTo(-13,-5);c.fill()
  for(let j=0;j<3;j++)plume(-13-j*5,Math.sin(4*j+travel*7)*8,Math.PI,13,4,hue)
 }else if(material==='sound'){
  for(let j=0;j<3;j++){
   c.beginPath();c.arc(-j*12,0,12+j*3,-1,1)
   c.strokeStyle=j?hue:'#fffce7';c.lineWidth=2.4-j*.5;c.stroke()
  }
 }else if(material==='water'){
  plume(6,0,Math.PI,45,16,hue,3)
  for(let j=1;j<6;j++)radiance(-j*6,Math.cos(j*7+travel*9)*j*2,7-j*.65,hue)
 }else if(material==='nut'||material==='stone'){
  c.rotate(travel*7)
  const nut=material==='nut'
  c.fillStyle=nut?'#bd6324':'#797581'
  c.beginPath();c.ellipse(0,0,7,9,.2,0,Math.PI*2);c.fill()
  c.fillStyle=nut?'#623616':'#bcb6bb'
  c.beginPath();c.ellipse(0,-5,8,4,.2,0,Math.PI*2);c.fill()
  c.fillStyle='#ffdda1';c.fillRect(-4,0,1.6,4)
 }else{
  plume(6,0,Math.PI,36,10,hue)
  for(const d of [-1,1])plume(0,0,Math.PI,29,4,hue,d*13*Math.sin(travel*5))
 }
 c.restore()
}

const shotMaterials={
 flame:'fire',ember:'fire',ice:'shard',snow:'shard',spike:'shard',fang:'shard',scale:'shard',
 note:'sound',drop:'water',bubble:'water',ink:'water',nut:'nut',stone:'stone'
}
const electricShots=new Set([26,90,100,167,174,184])
// Basic strikes use the animal's contact point, with small, short-lived trails.
// 일반 공격은 forms.attack의 유형과 경로를 읽는다. 원거리는 투사체, 근접은 물기·할퀴기 등의 접촉 효과를 그린다.
function basicStrike(u,x,y,p,size,ty,showcase){
 const {style,shot,heavy,path}=forms.attack(u.i)
 const motif=signaturesById[u.i].motif
 const tint=u.i===26?'#ffb51c':wildMarks[motif].tint
 const s=showcase?2.2:Math.min(1.35,size/90)
 const end=(u.aim-x)*u.d/s,dy=(ty-y)/s
 const start=Math.min(end*.55,size*.35/s)
 const angle=Math.atan2(dy,end-start)
 const glow=Math.sin(Math.PI*unitInterval((p-.46)/.29))
 c.save();c.translate(x,y);c.scale(u.d*s,s);c.lineCap='round'
 if(shot&&electricShots.has(u.i)){
  thunderShot(start,end,dy,p,tint)
  c.restore()
  return
 }
 if(shot&&p>.30&&p<.62){
  const travel=unitInterval((p-.30)/.21)
  const count=path==='fan'?3:1
  c.globalAlpha*=Math.min(1,(.62-p)*10,travel*6)
  for(let j=0;j<count;j++){
   const h=(j-(count-1)/2)*43
   const offset=t=>{
    switch(path){
     case 'lob':return 304*t*(1-t)
     case 'bow':return 144*t*(1-t)
     case 'drop':return 58*Math.sin(Math.PI*t*t)
     case 'skip':return 36*Math.abs(Math.sin(2*Math.PI*t))*(1-.48*t)
     case 'zig':return 21*Math.sin(4*Math.PI*t)
     case 'wave':return 33*Math.sin(2*Math.PI*t)
     default:return 4*h*t*(1-t)
    }
   }
   const material=shotMaterials[motif]||(style==='jet'?'water':style==='sing'?'sound':'wind')
   missile(material,material==='water'&&motif!=='ink'?'#53cafb':tint,travel,start,end,dy,offset)
  }
 }else if(!shot&&p>.31&&p<.74){
  const f=unitInterval((p-.31)/.2)
  c.globalAlpha*=Math.sin(Math.PI*(p-.31)/.43)
  if(style==='tongue'){
   const tip=start+(end-start)*f*(1-unitInterval((p-.54)/.2))
   for(const width of [7,3]){
    c.beginPath();c.strokeStyle=width===7?'#b53960':'#ffb6bd';c.lineWidth=width
    c.moveTo(start,0);c.quadraticCurveTo(tip/2,dy*.5+15,tip,dy*f);c.stroke()
   }
  }else if(['bite','maul','nibble','clamp'].includes(style)){
   for(const sign of [-1,1])for(let j=-1;j<=1;j++)
    plume(end+j*12,dy+sign*(3+32*(1-f)+5*Math.abs(j)),sign*1.57,22,11,'#fff2bd',4)
  }else if(heavy){
   for(let j=-3;j<=3;j++)plume(end+j*11*f,dy+28-Math.abs(j)*8*f,1.57+j*.22,28,10,'#ffbd63')
  }else{
   c.save();c.translate(end,dy)
   c.rotate(({kick:-.9,hook:-1.1,sweep:.2,stoop:.95,rake:.67,spring:-.58})[style]??angle)
   const count=style==='rake'?3:1
   for(let j=0;j<count;j++){
    const yy=(j-(count-1)/2)*11
    plume(-58+76*f,yy-14*Math.sin(f*Math.PI),Math.PI,68*f,10,'#fffac4',-22)
   }
   c.restore()
  }
 }
 if(glow>0){
  radiance(end,dy,heavy?42:26,tint,glow)
  for(let j=0;j<6;j++){
   const a=j*1.047+u.i
   plume(end,dy,a,(heavy?52:31)*glow,4,'#fff3b2')
  }
 }
 c.restore()
}
