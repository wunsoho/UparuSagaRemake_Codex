// 서버에서 진행도와 보상을 관리한다. 목표 수치와 보상 목록은 public/missions.js에 있다.
const {lists,stores,rows}=require('./public/missions')
const {rank,finalStage}=require('./public/data')
// 일간과 주간 기록은 해당 날짜가 바뀔 때 초기화한다. 업적은 계정에 누적한다.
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
// 보유한 6성 수처럼 저장 기록에서 직접 계산할 수 있는 업적을 최신 값으로 맞춘다.
function reconcile(s){
 const a=s.achievements
 a.attendance=s.checkins
 a.stars=s.owned.filter(i=>rank(i)===5).length
 a.maxed=s.owned.filter(i=>s.lv[i]>=29).length
 a.worlds=s.claimed.filter(finalStage).length
}
// engine.js에서 행동이 성공한 뒤 호출한다. 소환소 뽑기는 소환 횟수에도 포함한다.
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
// 일괄 수령도 개별 수령과 같은 조건을 확인한다. 수령한 항목은 해당 기간의 claimed에 기록한다.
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
