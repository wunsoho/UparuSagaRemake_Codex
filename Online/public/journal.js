const journal=document.createElement('dialog')
journal.id='journal'
document.body.append(journal)
function entry(tag,text,parent=journal){
 const el=document.createElement(tag)
 el.textContent=text
 parent.append(el)
 return el
}
function journalPage(mode,title){
 journal.dataset.view=mode
 journal.replaceChildren()
 const header=entry('header','')
 entry('strong',title,header)
 entry('button','닫기',header).onclick=()=>journal.close()
 if(!journal.open)journal.showModal()
}
function inboxPage(){
 journalPage('mail','원정대 우편함')
 if(!clock.mail?.length)entry('p','도착한 편지가 없어요.')
 for(const m of clock.mail||[]){
  const card=entry('article','')
  const pic=entry('canvas','',card)
  pic.width=pic.height=88
  decorateBadge(pic,'gift')
  entry('strong',m.title,card)
  entry('p',m.body,card)
  if(m.until)entry('p',new Date(m.until).toLocaleString('ko-KR')+'까지',card)
  const prizes=[m.g&&m.g+' 골드',m.diamonds&&m.diamonds+' 다이아',m.normalTickets&&'일반권 '+m.normalTickets+'장']
  entry('b',prizes.filter(Boolean).join(' · '),card)
  const done=save.receipts.includes(m.id)
  const button=entry('button',done?'수령 완료':'받기',card)
  button.disabled=done
  button.onclick=()=>{button.disabled=true;send('mail',m.id)}
 }
}
const starLine=n=>'★'.repeat(n)+'☆'.repeat(3-n)
function battleReport(){
 const r=payout.report
 journalPage('stats',code(stage)+'  전투 기록')
 entry('h3',starLine(r.stars)+'  ·  '+r.seconds+'초  ·  아군 전사 '+r.deaths+'회')
 entry('p','★ 승리   →   ★★ '+r.limit+'초 이내   →   ★★★ 시간 내 전원 생존')
 const table=entry('table','')
 const head=entry('tr','',table)
 for(const label of ['원정대','준 피해','받은 피해','치유'])entry('th',label,head)
 for(const row of r.rows){
  const tr=entry('tr','',table),who=entry('td','',tr)
  const pic=entry('canvas','',who)
  pic.width=pic.height=96
  animal(row.i,48,94,92,pic.getContext('2d'))
  entry('span',names[row.i],who)
  if(row.i===r.mvp)entry('b',' MVP',who)
  for(const key of ['damage','taken','heal']){
   const td=entry('td',row[key].toLocaleString(),tr)
   td.style.setProperty('--share',100*row[key]/Math.max(1,...r.rows.map(v=>v[key]))+'%')
  }
 }
 if(!r.rows.length)entry('p','출전한 아군이 없어요.')
 entry('small','같은 캐릭터는 합산해요. MVP 점수는 준 피해 + 실제 치유량 + 받은 피해의 절반이에요.')
}
const travelTips=['치유형보다 먼저 탱커를 보내 전선을 지켜요.','섬멸전에서는 마나 없이 한 마리씩 소환할 수 있어요.','유리한 속성으로 공격하면 피해량이 20% 늘어요.','파괴전에서는 적 기지를 무너뜨려야 승리해요.','보스전에 친구의 대표 영웅을 데려가 보세요.','보스는 마지막에 등장해요. 남은 적까지 모두 쓰러뜨리세요.']
function departure(){
 const world=Math.floor(stage/13)
 journalPage('travel',maps[world]+'   ·   '+code(stage))
 const art=entry('canvas','')
 art.width=900;art.height=470
 const g=art.getContext('2d')
 g.drawImage(images[1],world%2*512+2,Math.floor(world/2)*512+2,508,508,0,0,900,470)
 animal(boss(stage)>=0?boss(stage):save.leader,450,417,245,g)
 entry('p',travelTips[world])
 entry('small','별 2개 · '+(boss(stage)>=0?120:90)+'초 이내 승리     /     별 3개 · 시간 내 전원 생존')
 const finish=()=>{clearTimeout(timer);journal.onclose=null;send('start')}
 const timer=setTimeout(()=>journal.close(),reduced.matches?0:2000)
 journal.onclose=finish
 journal.querySelector('button').textContent='바로 시작'
}
function constellation(items){
 const six=items.filter(v=>rank(v.i)===5)
 if(!six.length)return
 journalPage('legend','✦   전설의 친구   ✦')
 if(six.length>1)entry('small','전설 '+six.length+'마리 · 옆으로 넘겨 보세요')
 const gallery=entry('section','')
 for(const {i,duplicate} of six){
  const fig=entry('figure','',gallery)
  const pic=entry('canvas','',fig)
  pic.width=pic.height=512
  animal(i,256,505,490,pic.getContext('2d'))
  entry('figcaption','★★★★★★  '+names[i]+(duplicate?' · 조각 +1':' · NEW'),fig)
 }
 entry('button','확인').onclick=()=>journal.close()
}
let previewMode=0,previewAt=0
function previewHero(i){
 const t=reduced.matches?.52:(performance.now()-previewAt)/1000
 const phase=previewMode?Math.min(1,t%1.65/(previewMode===1?.54:1)):1
 const u={i,d:1,uid:1,x:380,aim:478,heal:previewMode===2&&support(i)}
 const p=pose(u,t,phase,0)
 c.save()
 c.translate(380+p.offset,336-p.lift+(reduced.matches?0:4*Math.sin(t*motion[i].rate)))
 c.rotate(p.angle)
 animal(i,0,104,207)
 c.restore()
 if(previewMode===2&&phase<1){
  c.save();c.translate(0,-80)
  attackFX(u,380,420,phase,150)
  c.restore()
 }
 ;['대기','공격','스킬'].forEach((name,j)=>{
  const x=190+j*120
  frameBox(x,181,110,46,'#ffdf95',previewMode===j?'#ffdb78':'#548361',previewMode===j?'#eda847':'#164f45')
  txt(name,x+55,204,21,previewMode===j?'#51311d':'white')
  click(x,181,110,46,()=>{previewMode=j;previewAt=performance.now()})
 })
}
function forestAir(){
 if(reduced.matches)return
 const t=performance.now()/1000
 c.save()
 for(let j=0;j<4;j++){
  const x=(j*431+t*(10+j*3))%1750-250
  const haze=c.createRadialGradient(x,90+j*35,1,x,90+j*35,185)
  haze.addColorStop(0,'#fffdeaaa');haze.addColorStop(1,'#ffffff00')
  c.save();c.translate(x,90+j*35);c.scale(1,.28);c.translate(-x,-90-j*35)
  c.fillStyle=haze;c.fillRect(x-190,j*35-100,380,380);c.restore()
 }
 for(let j=0;j<34;j++){
  const x=(113*j+35*Math.sin(t+j)+1400)%1350-35
  if(j<12){
   c.save();c.translate(x,(j*191+t*(28+j))%790-35);c.rotate(t+j)
   c.fillStyle=j%2?'#c8eb5bce':'#91cf54bc';c.beginPath();c.ellipse(0,0,11,4,0,0,Math.PI*2);c.fill();c.restore()
  }else{
   const y=310+j*71%370+22*Math.sin(t+j)
   c.globalAlpha=.6+.39*Math.sin(j+t*2)
   sparkle(x,y,3+j%5,'#fffca7')
  }
 }
 c.restore()
}
