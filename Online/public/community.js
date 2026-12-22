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
 document.getElementById('hubTitle').textContent=title
 content.replaceChildren()
 if(!hub.open)hub.showModal()
 hub.scrollTop=0
}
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
function bookAction(a,v){
 if(bookBusy||!connected||queue.length)return
 bookBusy=true;send(a,v)
 content.querySelectorAll('button').forEach(b=>b.disabled=true)
}
function book(){
 showHub('도감 보상 · 전설 교환','book')
 const wallet=section('div','',content,'friend')
 section('b','◆ '+save.diamonds+' 다이아',wallet)
 section('b','전설 교환권 '+save.exchangeTickets+'장',wallet)
 section('small','전설 교환권 1장으로 모든 6성 중 한 마리를 같은 확률로 뽑아요. 중복이면 전용 조각 1개를 받아요.')
 choice(content,'◆ '+ticketPrice+'  →  전설 교환권 1장',()=>{
  if(confirm(ticketPrice+' 다이아로 전설 교환권 한 장을 구매할까요?'))bookAction('voucher',save.purchase)
 },save.diamonds<ticketPrice||bookBusy)
 if(save.exchangeTickets)choice(content,'6성 랜덤 소환 × 1',()=>{
  if(confirm('전설 교환권 1장을 사용해 6성 한 마리를 무작위로 소환할까요?'))bookAction('redeem',save.purchase)
 },bookBusy)
 section('h3','수집 기록   '+save.owned.length+' / 200')
 for(const [n,amount] of collectionGoals){
  const row=section('div','',content,'friend')
  section('b',n+'종  ·  ◆ '+amount,row)
  const claimed=save.collection.includes(n)
  choice(row,claimed?'수령 완료':n<=save.owned.length?'받기':(n-save.owned.length)+'종 남음',()=>bookAction('collect',n),claimed||n>save.owned.length||bookBusy)
 }
}
function updateBook(a,before){
 if(!bookBusy||!(a==='collect'||a==='voucher'||a==='redeem'))return
 bookBusy=false
 if(a==='redeem'&&save.purchase>before){
  hub.close();catalog=false;openShop();showResults()
 }else if(hub.open&&hub.dataset.mode==='book')book()
}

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
