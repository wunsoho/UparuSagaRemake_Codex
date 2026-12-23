const {randomInt}=require('node:crypto')
const {collectionGoals,ticketPrice,names,rank,reward,food,need}=require('./public/data')
const pools=Array.from({length:6},(_,r)=>names.map((_,i)=>i).filter(i=>rank(i)===r))
const offers=new Map([['ticket',0],['free',0],['normal',500],['ten',4500],['premium',2000],['draw',0],['legend',0]])
function grade(offer,n){
 if(offer==='legend')return 5
 const thresholds=offer==='premium'?[0,0,40,70,95]:offer==='draw'?[30,55,72,83,96]:[40,65,80,90,99]
 return thresholds.filter(t=>n>=t).length
}
function calendar(now=Date.now()){
 const d=new Date(now+9*3600000)
 const day=d.toISOString().slice(0,10)
 const week=new Date(Date.parse(day+'T00:00:00Z')-((d.getUTCDay()+6)%7)*86400000).toISOString().slice(0,10)
 if(d.getUTCDay()===0)d.setUTCDate(d.getUTCDate()-1)
 return {day,week,now,weekend:d.getUTCDay()===6?d.toISOString().slice(0,10):null}
}
function init(s){
 s.accountXP??=(s.open||0)*25
 s.food??=[0,0,0]
 s.xp??={}
 s.checkins??=0
 s.normalTickets??=0
 s.fragments??={}
 s.legends??=0
 s.milestones??=[]
 s.diamonds??=0
 s.collection??=[]
 s.exchangeTickets??=0
 s.purchase??=0
 milestones(s)
}
const attendance=[{gold:200},{gold:300},{tickets:1},{gold:300},{gold:400},{gold:500},{tickets:2}]
function checkIn(s,clock){
 if(s.claimDay>=clock.day)return false
 const gift=attendance[s.checkins%attendance.length]
 s.g+=gift.gold||0
 s.normalTickets+=gift.tickets||0
 s.checkins++
 s.claimDay=clock.day
 return true
}
function milestones(s){
 for(const n of [13,39,78])if(s.open>=n&&!s.milestones.includes(n)){
  s.milestones.push(n)
  s.legends++
 }
}
function victory(s,stage,clock){
 const first=stage>=s.open
 const gold=first?reward(stage):Math.floor(reward(stage)/2)
 const before=s.legends
 s.g+=gold
 s.open=Math.max(s.open,stage+1)
 milestones(s)
 if(clock.weekend){
  if(s.weekend!==clock.weekend){s.weekend=clock.weekend;s.wins=0}
  if(++s.wins===3)s.legends++
 }
 return {first,gold,legends:s.legends-before}
}
function grant(s,i){
 const duplicate=s.owned.includes(i)
 if(duplicate)s.fragments[i]=(s.fragments[i]||0)+1
 else{
  s.owned.push(i)
  s.fresh??=[]
  s.fresh.push(i)
 }
 return {i,duplicate}
}
function collect(s,action,v,rng=randomInt){
 if(action==='collect'){
  const goal=collectionGoals.find(([n])=>n===v)
  if(!goal||s.owned.length<v||s.collection.includes(v))return
  s.collection.push(v);s.diamonds+=goal[1]
 }else if(action==='voucher'&&v===s.purchase&&s.diamonds>=ticketPrice){
  s.diamonds-=ticketPrice;s.exchangeTickets++;s.purchase++
 }else if(action==='redeem'&&s.exchangeTickets>0&&v===s.purchase){
  const id=pools[5][rng(pools[5].length)]
  s.exchangeTickets--;s.purchase++;s.lastFusion=false
  s.lastDraw=[grant(s,id)]
 }
}
function fuse(s,action,version,rng=randomInt){
 if(version!==s.purchase||!/^fuse(?:-[0-9]{1,3}){10}$/.test(action))return false
 const ids=action.split('-').slice(1).map(Number)
 const grade=rank(ids[0])
 const pool=pools[grade+1]
 if(!pool)return false
 const amounts=new Map()
 for(const i of ids){
  if(i>=names.length||rank(i)!==grade||!s.owned.includes(i))return false
  const amount=(amounts.get(i)||0)+1
  if(!(s.fragments[i]>=amount))return false
  amounts.set(i,amount)
 }
 const result=pool[rng(pool.length)]
 for(const [i,count] of amounts)s.fragments[i]-=count
 s.lastDraw=[grant(s,result)]
 s.lastFusion=true
 s.purchase++
 return true
}
function buy(s,offer,version,clock,rng=randomInt){
 const price=offers.get(offer)
 if(price===undefined||s.g<price||version!==s.purchase)return false
 if(offer==='free'){
  if(s.freeDay===clock.day)return false
  s.freeDay=clock.day
 }
 if(offer==='ticket'){if(!s.normalTickets)return false;s.normalTickets--}
 if(offer==='draw'){if(!s.tickets)return false;s.tickets--}
 if(offer==='legend'){if(!s.legends)return false;s.legends--}
 s.g-=price
 const results=[]
 for(let j=0;j<(offer==='ten'?10:1);j++){
  let r=grade(offer,rng(100))
  if(j===9&&r===0&&results.every(x=>rank(x.i)===0))r=1
  const pool=pools[r]
  results.push(grant(s,pool[rng(pool.length)]))
 }
 s.purchase++
 s.lastFusion=false
 s.lastDraw=results
 return true
}
function finish(s,stage,win,clock,rng=randomInt){
 const payout=win?victory(s,stage,clock):{gold:0}
 payout.xp=win?25:5
 s.accountXP+=payout.xp
 const scale=1+Math.floor(stage/13)
 const pool=[{food:0},{gold:30*scale},{food:1},{gold:75*scale},{food:2}]
 const prizes=Array.from({length:5},()=>pool[rng(pool.length)])
 const pick=rng(prizes.length),gift=prizes[pick]
 if(gift.gold)s.g+=gift.gold
 else s.food[gift.food]++
 return {...payout,prizes,pick}
}
function feed(s,i,item){
 if(!s.owned.includes(i)||s.lv[i]>=29||!s.food[item])return
 s.food[item]--
 let xp=(s.xp[i]||0)+food[item]
 while(s.lv[i]<29&&xp>=need(s.lv[i])){
  xp-=need(s.lv[i])
  s.lv[i]++
 }
 s.xp[i]=s.lv[i]===29?0:xp
}
module.exports={collect,fuse,finish,feed,attendance,checkIn,grade,calendar,init,victory,grant,buy,offers}
