// 프로필·친구·도감 보상·속성 안내 창을 만든다. 친구 관계는 서버 social.js에서 확인한다.
// Login and session credentials are never included in the public profile.
const hub=document.getElementById('hub'),content=document.getElementById('hubContent')
let partner=null,communityBusy=false,bookBusy=false
function section(tag,text='',parent=content,style=''){
 const el=document.createElement(tag)
 el.textContent=text;el.className=style;parent.append(el)
 return el
}
function choice(parent,label,fn,disabled=false){
 const el=section('button',label,parent)
 el.disabled=disabled;el.onclick=fn
 return el
}
function avatar(parent,i){
 const pic=section('canvas','',parent)
 pic.width=pic.height=128;animal(i,64,123,120,pic.getContext('2d'))
}
function showHub(title,mode){
 hub.dataset.mode=mode
 const badge=hub.querySelector(".headingBadge")
 badge.getContext("2d").clearRect(0,0,badge.width,badge.height)
 decorateBadge(badge,mode==="social"?"user":mode==="elements"?"leaf":"book")
 document.getElementById('hubTitle').textContent=title
 content.replaceChildren()
 if(!hub.open)hub.showModal()
 hub.scrollTop=0
}
// 프로필 변경과 친구 요청을 서버로 보내고 응답으로 받은 공개 정보만 화면에 표시한다.
async function community(action='list',input='',hero=-1){
 if(communityBusy)return
 showHub(page==='deck'?'보스전 지원':'프로필 · 친구','social')
 if(!username){
  section('p','계정을 만들면 친구와 대표 영웅을 공유할 수 있어요.')
  choice(content,'로그인 · 회원가입',()=>{hub.close();account()})
  return
 }
 communityBusy=true
 section('p','친구 목록을 불러오는 중…')
 try{
  const res=await fetch('/play?social='+action+'&v='+hero,{method:'POST',headers:{'x-game':'leaf','x-session':session,'x-input':encodeURIComponent(input)},signal:AbortSignal.timeout(12000)})
  if(!res.ok)throw Error()
  const {me,friends,message}=await res.json()
  if(hub.dataset.mode!=='social'||!hub.open)return
  content.replaceChildren()
  const card=section('div','',content,'friend')
  avatar(card,me.hero)
  const desc=section('div','',card)
  section('b',me.nick+'  ·  Lv.'+accountLevel(save),desc)
  section('small','도감 '+save.owned.length+' / 200   ·   '+names[me.hero]+' Lv.'+(save.lv[me.hero]+1),desc)
  section('code',me.code,desc)
  choice(card,'코드 복사',async e=>{
   try{await navigator.clipboard.writeText(me.code);e.target.textContent='복사 완료'}
   catch{e.target.textContent='직접 복사'}
  })
  if(message)section('p',message)
  if(page==='map'){
   const form=section('form','',content,'line')
   const nick=section('input','',form);nick.value=me.nick;nick.maxLength=12;nick.setAttribute('aria-label','닉네임')
   const pick=section('select','',form);pick.setAttribute('aria-label','대표 영웅')
   for(const i of save.owned)pick.add(new Option(names[i]+' Lv.'+(save.lv[i]+1),i,false,i===me.hero))
   section('button','저장',form)
   form.onsubmit=e=>{e.preventDefault();community('profile',nick.value,Number(pick.value))}
   section('small','닉네임과 대표 영웅은 친구에게 공개됩니다. 친구 코드를 상대에게 알려 주세요.')
   const invite=section('form','',content,'line')
   const field=section('input','',invite);field.placeholder='친구 코드 10자리';field.maxLength=10;field.required=true
   section('button','친구 요청',invite)
   invite.onsubmit=e=>{e.preventDefault();community('invite',field.value)}
  }else{
   section('small','선택한 친구의 대표 영웅이 전투 시작 시 마나 소모 없이 한 번 합류합니다. 내 덱과 보유 목록은 그대로 유지돼요.')
   if(partner)choice(content,'지원 해제',()=>{partner=null;hub.close()})
  }
  section('h3','친구 '+friends.filter(f=>f.status==='friend').length+'명')
  const shown=friends.filter(f=>page!=='deck'||f.status==='friend')
  if(!shown.length)section('small','월드 선택의 프로필 · 친구에서 서로 친구를 맺어 보세요.')
  for(const f of shown){
   const row=section('div','',content,'friend')
   avatar(row,f.hero)
   const info=section('div','',row)
   section('b',f.nick+' · Lv.'+f.account,info)
   section('small',names[f.hero]+' Lv.'+(f.level+1)+' · '+f.code,info)
   if(page==='deck'){
    choice(row,'동행',()=>{partner=f;hub.close()})
   }else{
    if(f.status==='received')choice(row,'수락',()=>community('accept',f.code))
    const label={sent:'요청 취소',received:'거절',friend:'친구 삭제'}[f.status]
    choice(row,label,()=>{if(f.status!=='friend'||confirm(f.nick+' 님을 친구에서 삭제할까요?'))community('remove',f.code)})
   }
  }
 }catch{
  if(hub.dataset.mode==='social'){
   content.replaceChildren()
   section('p','연결을 확인하고 다시 시도해 주세요.')
   choice(content,'다시 불러오기',()=>community())
  }
 }finally{communityBusy=false}
}
function hasPrize(){return collectionGoals.some(([n])=>save.owned.length>=n&&!save.collection.includes(n))}
// 도감 보상과 교환권 관련 명령은 index.html의 send를 통해 서버 economy.collect로 전달한다.
function bookAction(a,v){
 if(bookBusy||!connected||queue.length)return
 bookBusy=true;send(a,v)
 content.querySelectorAll('button').forEach(b=>b.disabled=true)
}
// Only static artwork is inserted as SVG. All game and player data use textContent.
function jewel(parent){
 const gem=section('span','',parent,'jewel')
 gem.setAttribute('aria-hidden','true')
 gem.innerHTML='<svg viewBox="0 0 32 28"><path fill="#087396" stroke="#105484" stroke-width="2" stroke-linejoin="round" d="M2 10 9 2H23L30 10 16 26Z"/><path fill="#4edfff" d="M2 10 9 2H23L30 10Z"/><path fill="#118dde" d="M2 10H30L16 26Z"/><path fill="#76f7ff" d="M10 10H22L16 26Z"/><path fill="#e2ffff" d="M10 10 16 2 22 10ZM2 10 9 2 10 10Z"/><path fill="#278bda" d="M16 2H23L22 10Z"/></svg>'
}
function ticket(parent){
 const pic=section('div','',parent,'ticketArt')
 pic.setAttribute('aria-hidden','true')
 pic.innerHTML=`<svg viewBox="0 0 146 110">
 <defs>
  <linearGradient id="ticketGold" x2="0" y2="1"><stop stop-color="#fff9a4"/><stop offset=".45" stop-color="#ffce4e"/><stop offset="1" stop-color="#f58723"/></linearGradient>
  <linearGradient id="ticketSky" x2=".3" y2="1"><stop stop-color="#be90ff"/><stop offset="1" stop-color="#6032ac"/></linearGradient>
 </defs>
 <g transform="rotate(-15 73 55)" stroke-linejoin="round">
  <path fill="url(#ticketGold)" stroke="#993c21" stroke-width="4" d="M21 21H125Q132 21 132 28V45a11 11 0 0 0 0 22V83Q132 90 125 90H21Q14 90 14 83V67a11 11 0 0 0 0-22V28Q14 21 21 21Z"/>
  <path fill="url(#ticketSky)" stroke="#fff6b4" stroke-width="3" d="M24 29H122V41Q106 55 122 70V81H24V70Q40 55 24 41Z"/>
  <path stroke="#ffed93" stroke-dasharray="5 4" stroke-width="3" d="M102 30V82"/>
  <path fill="#fff4ca" d="M33 43Q53 56 66 50Q79 56 97 43Q95 56 86 57L92 58Q87 66 74 67H54Q43 66 38 58L44 57Q35 55 33 43"/>
  <path stroke="#ae511a" stroke-width="6" fill="#ae511a" d="M66 27 74 45 95 48 79 61 83 81 66 71 48 81 52 61 37 48 58 45Z"/>
  <path stroke="#fff6af" stroke-width="3" fill="url(#ticketGold)" d="M66 25 74 43 95 46 79 59 83 79 66 69 48 79 52 59 37 46 58 43Z"/>
  <path fill="#fff6aa" d="M66 25V54L37 46 58 43ZM66 54 95 46 79 59 83 79Z"/>
 </g>
 <path fill="#fff9b3" d="M22 5q1 13 13 14Q23 20 22 33Q20 20 9 19Q20 18 22 5M119 79q1 12 12 13Q120 93 119 106Q117 93 106 92Q117 91 119 79"/>
 </svg>`
}
function confirmTicket(redeem){
 const prompt=document.getElementById('ticketPrompt')
 const version=save.purchase
 prompt.querySelector('h2').textContent=redeem?'6성 친구를 소환할까요?':'전설 교환권을 살까요?'
 prompt.querySelector('p').textContent=redeem?'교환권 1장을 사용해요. 이미 보유한 친구가 나오면 전용 조각 1개를 받아요.':ticketPrice+' 다이아로 교환권 1장을 구매해요.'
 const ok=prompt.querySelector('button:last-child')
 ok.textContent=redeem?'소환하기':'구매하기'
 ok.onclick=()=>{prompt.close();bookAction(redeem?'redeem':'voucher',version)}
 prompt.showModal()
}
function book(){
 const scroll=hub.open&&hub.dataset.mode==='book'?hub.scrollTop:0
 showHub('도감 보상','book')
 const count=save.owned.length
 const exchange=section('section','',content,'exchange')
 const wallet=section('div','',exchange,'wallet')
 section('span','보유 다이아',wallet)
 jewel(wallet)
 section('b',save.diamonds.toLocaleString(),wallet)
 const offer=section('div','',exchange,'offer')
 ticket(offer)
 const description=section('div','',offer)
 section('div','★★★★★★',description,'stars')
 section('strong','전설 교환권',description)
 section('div','보유 '+save.exchangeTickets+'장',description)
 const buy=choice(exchange,'',()=>confirmTicket(false),save.diamonds<ticketPrice||bookBusy)
 jewel(buy)
 section('span',ticketPrice+'  ·  교환권 구매',buy)
 if(save.exchangeTickets)choice(exchange,'6성 랜덤 소환',()=>confirmTicket(true),bookBusy).className='summon'
 section('small','모든 6성의 소환 확률은 같아요. 중복 시 전용 조각 1개를 받아요.',exchange)
 const ledger=section('section','',content,'ledger')
 const heading=section('div','',ledger,'record')
 section('b','수집 기록',heading)
 section('span',count+' / '+names.length+'종',heading)
 const meter=section('progress','',ledger)
 meter.max=names.length;meter.value=count;meter.setAttribute('aria-label','도감 수집률')
 for(const [n,amount] of collectionGoals){
  const claimed=save.collection.includes(n),ready=count>=n&&!claimed
  const row=section('div','',ledger,'milestone '+(claimed?'done':ready?'ready':'locked'))
  section('b',n+'종',row)
  const reward=section('span','',row)
  jewel(reward);section('b','+'+amount,reward)
  if(ready){
   const claim=choice(row,'받기',()=>bookAction('collect',n),bookBusy)
   claim.setAttribute('aria-label',n+'종 보상 받기')
  }else section('span',claimed?'✓ 수령 완료':(n-count)+'종 남음',row,'status')
 }
 hub.scrollTop=scroll
}
function updateBook(a,before){
 if(!bookBusy||!(a==='collect'||a==='voucher'||a==='redeem'))return
 bookBusy=false
 if(a==='redeem'&&save.purchase>before){
  hub.close();catalog=false;openShop();showResults()
 }else if(hub.open&&hub.dataset.mode==='book')book()
}

// 속성 안내에 쓰는 이름과 상성 관계는 전투와 같은 data.js에서 읽는다.
function elementGuide(){
 showHub('속성 설명','elements')
 section('p','내 캐릭터가 공격할 때의 피해 변화예요.')
 const table=section('table')
 const head=table.createTHead().insertRow()
 for(const label of ['내 속성','피해 +20%','피해 −10%'])section('th',label,head)
 const rows=table.createTBody()
 elements.forEach((_,id)=>{
  const row=rows.insertRow()
  const attacker=elementIds.indexOf(id)
  const target=multiplier=>elements.findIndex((_,other)=>affinity(attacker,elementIds.indexOf(other))===multiplier)
  for(const idx of [id,target(1.2),target(.9)]){
   const cell=row.insertCell()
   if(idx<0){cell.textContent='없음';continue}
   const icon=section('canvas','',cell)
   icon.width=icon.height=64
   emblem(icon.getContext('2d'),idx,32,32,32)
   section('span',elements[idx],cell)
  }
 })
 section('small','빛과 어둠은 서로에게 20% 더 큰 피해를 줘요. 같은 속성이나 표에 없는 조합은 기본 피해를 줘요.')
}
