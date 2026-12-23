const {lists,stores,rows}=require('./public/missions')
const {rank,finalStage}=require('./public/data')
function reset(s,clock){
 const today=s.daily?.day===clock.day
 if(!today||!s.daily.version){
  const old=today?s.daily:null
  const count=lists[0].slice(0,-1).map((m,i)=>Math.min(m.target,old?.count[i]||0))
  const claimed=old?.claimed.slice()||[]
  for(const i of claimed)count[i]=lists[0][i].target
  s.daily={version:1,day:clock.day,count,claimed}
 }
 if(s.weekly?.week!==clock.week){
  const count=lists[1].slice(0,-1).map(m=>m.key==='attendance'&&s.claimDay>=clock.week?1:0)
  s.weekly={week:clock.week,count,claimed:[]}
 }
 if(!s.achievements){
  s.achievements={claimed:[],wins:s.open||0,boss:s.claimed.length,draws:0,fusion:0}
  reconcile(s)
 }
}
function reconcile(s){
 const a=s.achievements
 a.attendance=s.checkins
 a.stars=s.owned.filter(i=>rank(i)===5).length
 a.maxed=s.owned.filter(i=>s.lv[i]>=29).length
 a.worlds=s.claimed.filter(finalStage).length
}
function record(s,key,n=1){
 for(let tab=0;tab<2;tab++){
  const i=lists[tab].findIndex(m=>m.key===key)
  if(i<0)continue
  const counts=s[stores[tab]].count
  counts[i]=Math.min(lists[tab][i].target,counts[i]+n)
 }
 if(['wins','boss','draws','fusion'].includes(key))s.achievements[key]+=n
 if(key==='draws')record(s,'summons',n)
 if(['boss','draws','fusion','upgrade','attendance'].includes(key))reconcile(s)
}
function claim(s,action,v){
 const tabs=['mission','weekly','achievement']
 if(action==='claimAll'){
  for(const tab of tabs)claim(s,tab,null)
  return
 }
 const tab=tabs.indexOf(action)
 if(tab<0)return
 for(const m of rows(s,tab)){
  if(!m.ready||v!==null&&m.id!==v)continue
  s[stores[tab]].claimed.push(m.id)
  s[{gold:'g',gem:'diamonds',ticket:'normalTickets'}[m.reward]]+=m.amount
 }
}
module.exports={reset,record,claim}
