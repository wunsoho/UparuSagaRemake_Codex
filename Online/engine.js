const expedition=require('./expedition')
const board=require('./missions')
const combat=require('./public/combat')
const {isElimination,canOpenShop,kind,support,stats,strength:multiplier,names,cost,hp,power,speed,range,rank,boss,capacity,total,reward}=require('./public/data')
const economy=require('./economy')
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
function start(){log={members:{},deaths:0};bossSent=false;units=[];bonus=notice="";mana=isElimination(stage)?null:20;cd=cost.map(()=>0);time=count=acc=0;next=1;home=away=isElimination(stage)?null:600;page='fight'}
let serial=state.serial||0
for(const u of units)serial=Math.max(serial,u.uid??(u.uid=serial+1))
function snapshot(){
 return {log,save,stage,units,time,mana,cd,next,count,home,away,serial,bossSent}
}
function summon(i){
 const b=snapshot()
 if(page==='fight'&&combat.summon(b,i)){board.record(save,'summons');mana=b.mana;serial=b.serial}
}
function advance(){
 const b=snapshot()
 while(acc>=20&&page==='fight'){
  const defeated=combat.tick(b)
  acc-=20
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
   payout=economy.finish(save,stage,win,economy.calendar())
   payout.report=expedition.report(save,b)
  }
 }
 ;({time,mana,next,count,home,away,serial,bossSent}=b)
}
let last=null
return function(action='',v,now=performance.now(),ally){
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

// A guest can still use the title screen, attendance and its summon shop.
const titleActions=new Set(['','title','checkin','collect','voucher','redeem',...economy.offers.keys()])
module.exports.guestAllowed=action=>titleActions.has(action)||action.startsWith('fuse-')
