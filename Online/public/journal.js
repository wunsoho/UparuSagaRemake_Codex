// 우편·전투 보고서와 도감 시연을 담당한다. 전투 결과 원본은 서버 expedition.js에서 만든다.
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
// 유효한 우편 목록을 보여 주고 수령할 우편 ID만 서버로 보낸다.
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
// 서버가 정렬한 통계와 MVP를 표시한다. 받은 피해량의 가중치는 expedition.js의 score에서 바꾼다.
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
 const cancelWarm=forms.warm(save.deck)
 const finish=()=>{cancelWarm();clearTimeout(timer);journal.onclose=null;send('start')}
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
const motionLabels=['대기','공격','스킬']
let previewMode=0,previewAt=0,theater=false
let lastContact=-1
// 시연 탭을 선택할 때 시작 시간을 초기화해 새 동작의 첫 장면부터 재생한다.
function previewSelect(j){
 lastContact=-1
 theater=true;previewMode=j;previewAt=performance.now()
}
function previewHero(i){
 forms.draw(i,0,performance.now()/1550,380,444,207)
 motionLabels.forEach((name,j)=>{
  const x=190+j*120
  frameBox(x,181,110,46,'#ffdf95','#548361','#164f45')
  txt(name,x+55,204,21)
  click(x,181,110,46,()=>previewSelect(j))
 })
}
// 실전과 같은 자세와 효과를 가상 표적에 시연한다. 실제 전투에 유닛을 추가하거나 보상을 지급하지 않는다.
function showcaseHero(i){
 buttons=[]
 const basic=previewMode===1,legend=rank(i)===5
 const t=reduced.matches?.58:(performance.now()-previewAt)/1000
 const performing=basic||previewMode===2
 const attack=forms.attack(i)
 const duration=basic?(attack.heavy?1.09:attack.shot?.89:.76):1.46,rest=basic?.69:.86
 const loop=Math.floor(t/(duration+rest)),elapsed=t-loop*(duration+rest)
 const p=performing?(reduced.matches?.59:Math.min(1,elapsed/duration)):1
 const k=kind(i),shield=!basic&&['guard','thorn','aegis'].includes(k)
 const heal=!basic&&['heal','chorus'].includes(k)
 const close=basic?!attack.shot:k!=='drain'&&!shield&&!heal&&!ranged(i)&&!support(i)
 const target=performing&&!shield
 const world=[3,4,0,2,5][elementIds[i]]
 scene(world,0,0,1280,720)
 box(0,0,1280,720,fade(0,720,'#09182bf9','#0a183a8c','#13254255','#0c1737ef'),0)
 const base=target?326:640
 const reaction=unitInterval((p-.51)/.43)
 const impact=Math.sin(Math.PI*Math.sqrt(reaction))**2
 const tone=spellColor(i),s=legend?307:268
 const u={i,d:1,uid:1,x:base,aim:target?929:base,heal}
 const mode=p<1?previewMode:0
 const progress=mode?p:performing?(elapsed-duration)/rest:t*motion[i].rate/13
 const root=forms.pose(i,mode,progress)
 const travel=f=>base+(basic?forms.approach(i,f)*385:strikeTiming(f)*(close?383:23))
 const x=travel(p),y=501-(forms.rigs[i].type==='w'?20:0)
 const floor=(xx,r,h)=>{
  c.save();c.translate(xx,504);c.scale(1,.16)
  const shade=c.createRadialGradient(0,0,0,0,0,r)
  shade.addColorStop(0,'#090f23cf');shade.addColorStop(1,'#090f2300')
  c.globalAlpha=1-unitInterval(h*2.1)
  c.fillStyle=shade;c.fillRect(-r,-r,2*r,2*r);c.restore()
 }
 floor(x+s*root.dx,153,root.lift)
 if(target){
  const pull=['devour','pull'].includes(signaturesById[i].trait)&&!basic
  const tx=929+(heal?0:pull?-135*impact:impact*(basic&&attack.heavy?60:32))
  if(pull)u.aim=tx
  floor(tx,109,0)
  const hurt=!heal&&reaction>0&&reaction<1
  forms.draw(heal?0:2,hurt?4:0,hurt?reaction:t*.65,tx,500-impact*(basic&&attack.style==='hook'?62:13),210,-1)
  if(!heal&&!reduced.matches&&p>=.51&&p<.65&&lastContact!==loop){
   lastContact=loop;soundtrack.play('hit',i)
  }
 }
 if(legend)radiance(x+s*root.dx,y-s*(.5+root.lift),234,tone,.46)
 if(close&&p>.31&&p<.56){
  c.save()
  for(let j=2;j>0;j--){
   const earlier=p-j*.048
   c.globalAlpha=(3-j)*.088*Math.sin(Math.PI*(p-.31)/.25)
   forms.draw(i,mode,earlier,travel(earlier),y,s)
  }
  c.restore()
 }
 forms.draw(i,mode,progress,x,y,s)
 if(mode)spellFX(u,x+s*root.dx,y-s*(.45+root.lift),p,s,393,basic,true)
 txt('★'.repeat(rank(i)+1)+'   '+names[i],640,63,34,gold)
 txt(['대기 동작','기본 공격 · '+attack.title,skill(i)][previewMode],640,117,43)
 if(previewMode===2){
  box(190,534,900,54,'#0b253add',27)
  txt(skillInfo(i),640,561,25,'#fff1bd',862)
 }
 btn('상세 보기',1020,38,206,()=>theater=false)
 motionLabels.forEach((label,j)=>btn(label,277+j*248,610,230,()=>previewSelect(j),previewMode===j?'#8147a2':teal))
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
