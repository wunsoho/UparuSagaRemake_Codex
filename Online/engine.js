// 게임 명령 처리의 중심. save에는 계정 성장과 재화를, state에는 현재 화면과 진행 중인 전투까지 담는다.
const expedition=require('./expedition')
const board=require('./missions')
const combat=require('./public/combat')
const {isElimination,canOpenShop,kind,support,stats,strength:multiplier,names,cost,hp,power,speed,range,rank,boss,capacity,total,reward}=require('./public/data')
const economy=require('./economy')
// 이 함수를 호출하면 아래의 명령 처리 함수가 반환된다. 기존 계정에 새 필드가 없어도 기본값으로 시작한다.
module.exports=function(save,state={},guest=false){
save.owned??=[0,1,2,3,4]
save.deck??=save.owned.filter(i=>i!==save.out).slice(0,4)
save.tickets??=1
save.claimed??=[]
while(save.lv.length<names.length)save.lv.push(0)
let {page='title',stage=0,units=[],mana,cd,time,next,count,home,away,win,acc=0,region=0,bonus='',notice=''}=state
economy.init(save)
save.stars??=Array.from({length:78},(_,i)=>Number(i<save.open))
save.receipts??=[]
let log=state.log||{members:{},deaths:0}
if(mana!=null)mana=Math.min(mana,combat.manaCap(save))
if(!save.deck.includes(save.leader))save.leader=save.deck[0]
// Refund old saves once, including players returning to a paused battle.
// 삭제된 진화 기능을 사용했던 계정은 조각을 환급하고 전투 중인 캐릭터도 새 능력치에 맞춘다.
if(save.evolved){
 for(const i of save.owned)if(save.evolved[i]===true){
  save.fragments[i]=(save.fragments[i]||0)+2
  for(const u of units)if(u.d>0&&u.i===i){
   const {max,p}=combat.unitStats({save,stage},i,1)
   u.h=Math.min(max,Math.ceil(u.h*max/u.max))
   u.max=max
   u.p=p
  }
 }
 delete save.evolved
}
let payout=state.payout
if(cd)while(cd.length<names.length)cd.push(0)
// Negative cooldown marks a spent card for this encounter, including after death.
if(isElimination(stage)&&cd&&['fight','pause'].includes(page)){
 home=away=mana=null
 for(const u of units)if(u.d>0&&!u.assist)cd[u.i]=-1
}
// Older saves spawned the boss as the very first enemy.
let bossSent=state.bossSent??(boss(stage)>=0&&count>0)
// 전투 시작과 재도전이 함께 쓰는 초기화 단계. 이전 전투의 통계와 소환 기록이 남지 않게 한다.
function start(){log={members:{},deaths:0};bossSent=false;units=[];bonus=notice="";mana=isElimination(stage)?null:20;cd=cost.map(()=>0);time=count=acc=0;next=1;home=away=isElimination(stage)?null:600;page='fight'}
let serial=state.serial||0
for(const u of units)serial=Math.max(serial,u.uid??(u.uid=serial+1))
// 전투 계산에 넘길 상태다. 배열은 공유하지만 마나 같은 숫자는 계산 후 다시 받아야 한다.
function snapshot(){
 return {log,save,stage,units,time,mana,cd,next,count,home,away,serial,bossSent}
}
function summon(i){
 const b=snapshot()
 if(page==='fight'&&combat.summon(b,i)){board.record(save,'summons');mana=b.mana;serial=b.serial}
}
// acc는 아직 계산하지 않은 시간(ms)이다. 20ms씩 소비하고 남은 시간은 다음 요청까지 보존한다.
function advance(){
 const b=snapshot()
 while(acc>=20&&page==='fight'){
  const defeated=combat.tick(b)
  acc-=20
  // 보스 첫 처치 보상은 스테이지당 한 번만 지급한다. 남은 적이 있으면 전투는 계속된다.
  if(defeated&&!save.claimed.includes(stage)){
   const id=boss(stage)
   save.claimed.push(stage)
   economy.grant(save,id)
   save.tickets++
   bonus=names[id]+' 격파 · 소환권 +1'
  }
  if(defeated)board.record(save,'boss')
  if(b.ended){
   win=b.won
   board.record(save,'battles');if(win)board.record(save,'wins')
   page='result'
   // 승패 확정 시점에만 보상과 전투 보고서를 만든다. 결과 창을 다시 그려도 추가 지급되지 않는다.
   payout=economy.finish(save,stage,win,economy.calendar())
   payout.report=expedition.report(save,b)
  }
 }
 ;({time,mana,next,count,home,away,serial,bossSent}=b)
}
let last=null
return function(action='',v,now=performance.now(),ally){
 // 화면 이동과 재화 사용은 현재 화면(page)과 명령(action)을 함께 검사한다.
 const clock=economy.calendar()
 board.reset(save,clock)
 // A new document starts at the title. Never simulate an abandoned battle
 // or award a result while opening the game.
 if(action==='title'||guest&&page!=='title'){
  page='title';region=stage=0;units=[];cd=undefined
  serial=count=time=acc=0;next=1;bossSent=false
  mana=home=away=win=payout=undefined
  bonus=notice=''
 }
 if(page==='fight'){
   acc+=Math.max(0,Math.min(4000,now-(last??0)))
   advance()
 }
 last=now
 const valid=Number.isInteger(v)&&v>=0
 if(action==="deck")notice=""
 if(action==='seen'&&valid&&save.fresh?.includes(v))save.fresh=save.fresh.filter(i=>i!==v)
 if(action==='map')page='map'
 if(action==='area'&&valid&&v<6){region=v;page='area'}
 // 스테이지는 0부터 시작한다. save.open보다 뒤에 있는 스테이지는 덱 화면을 열 수 없다.
 if(action==='deck'&&valid&&v<78&&v<=save.open){stage=v;region=Math.floor(v/13);page='deck'}

 if(page==='map'||page==='title'){
  clock.gifts=economy.attendance
  if(!guest)expedition.inbox(save,clock,action,v)
  board.claim(save,action,v)
  if(action==='checkin'&&economy.checkIn(save,clock))board.record(save,'attendance')
 }
 if(canOpenShop(page)&&action?.startsWith('fuse-')&&economy.fuse(save,action,v))board.record(save,'fusion')
 if(canOpenShop(page)&&economy.offers.has(action)&&economy.buy(save,action,v,clock)){
  board.record(save,'draws',save.lastDraw.length)
 }
 if(page==='deck'&&valid&&v<names.length&&save.owned.includes(v)){
  const previousLevel=save.lv[v],foodCount=save.food.join()
  if(action==='leader'&&save.deck.includes(v))save.leader=v
  if(/^feed[012]$/.test(action))economy.feed(save,v,Number(action[4]))
  // 덱 슬롯 번호와 캐릭터 ID는 다르다. 이미 편성된 캐릭터를 옮기면 두 자리의 내용을 맞바꾼다.
  if(/^slot[0-7]$/.test(action)&&Number(action[4])<capacity(save)){
   const to=Number(action[4]),from=save.deck.indexOf(v)
   if(to>=save.deck.length){
    if(from<0)save.deck.push(v)
   }else{
    if(from>=0)save.deck[from]=save.deck[to]
    save.deck[to]=v
    if(!save.deck.includes(save.leader))save.leader=v
   }
  }
  if(action==='fragment'&&save.fragments[v]>0&&save.lv[v]<29){
   save.fragments[v]--;if(++save.lv[v]===29)save.xp[v]=0
  }
  let price=60+40*save.lv[v]
  if(action==='upgrade'&&save.lv[v]<29&&save.g>=price){save.g-=price;if(++save.lv[v]===29)save.xp[v]=0}
  if(previousLevel!==save.lv[v]||foodCount!==save.food.join())board.record(save,'upgrade')
 }
 if(canOpenShop(page)){
  const version=save.purchase
  economy.collect(save,action,v)
  if(action==='redeem'&&save.purchase>version)board.record(save,'draws')
 }
 if(action==='start'&&['deck','result'].includes(page)){
  start()
  const b=snapshot()
  combat.deploy(b)
  if(ally)combat.assist(b,ally)
  ;({count,next,serial}=b)
 }
 if(action==='summon'&&valid&&v<names.length)summon(v)
 if(action==='pause'&&page==='fight')page='pause'
 if(action==='resume'&&page==='pause')page='fight'
 return {log:page==="fight"||page==="pause"?log:undefined,serial,bossSent,save,clock,payout,next,acc,bonus,notice,page,stage,region,units,mana,cd,time,count,home,away,win}
}
}

// 게스트가 사용할 수 있는 명령만 나열한다. 브라우저에서 버튼을 숨겨도 서버에서 별도로 검사한다.
// A guest can still use the title screen, attendance and its summon shop.
const titleActions=new Set(['','title','checkin','collect','voucher','redeem',...economy.offers.keys()])
module.exports.guestAllowed=action=>titleActions.has(action)||action.startsWith('fuse-')
