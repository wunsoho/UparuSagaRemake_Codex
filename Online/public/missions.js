// 미션 목록과 표시 조건을 브라우저와 서버에서 함께 사용한다. 실제 지급은 상위 폴더 missions.js에서 한다.
// Shared definitions. Only the server advances counters and pays rewards.
const missionBoard=(()=>{
 // key는 진행 사건, target은 목표 횟수, reward와 amount는 보상 종류와 수량이다. 목록 위치가 저장된 미션 ID다.
 const task=(key,label,icon,target,reward,amount)=>({key,label,icon,target,reward,amount})
 const daily=[
  task('summons','전투·소환소에서 소환','magic',3,'ticket',1),
  task('wins','전투 승리','crown',3,'gold',200),
  task('battles','전투 완료 (승패 무관)','sword',5,'gold',200),
  task('upgrade','강화 또는 경험치 먹이기','leaf',1,'gold',150),
  task('boss','보스 처치','crown',1,'gold',250),
  task('complete','일일 미션 모두 완료','gift',5,'gem',5)
 ]
 const weekly=[
  task('battles','전투 완료 (승패 무관)','sword',50,'gold',1500),
  task('wins','전투 승리','crown',30,'ticket',3),
  task('boss','보스 처치','crown',10,'gold',1000),
  task('draws','소환소에서 소환','magic',20,'gem',10),
  task('fusion','조각 합성','combine',3,'gem',10),
  task('attendance','출석 보상 받기','gift',5,'ticket',3),
  task('complete','주간 미션 모두 완료','gift',6,'gem',30)
 ]
 const milestones=[
  ['wins','전설의 원정대 · 승리','sword',[10,100,500,1000]],
  ['draws','소환의 대가 · 소환소','magic',[10,100,500,1000]],
  ['boss','보스 사냥꾼 · 처치','crown',[10,50,100,500]],
  ['maxed','육성의 달인 · 30레벨','leaf',[1,5,10,30]],
  ['fusion','연금술사 · 조각 합성','combine',[10,50,100]],
  ['stars','행운의 주인공 · 6성 보유','ticket',[1,3,5,10]],
  ['attendance','성실한 모험가 · 출석','gift',[7,30,100,365]],
  ['worlds','세계 정복자 · 월드 보스','map',[1,2,3,4,5,6]]
 ]
 const achievements=milestones.flatMap(([key,label,icon,levels])=>levels.map((goal,i)=>
  task(key,label,icon,goal,'gem',({3:[10,30,100],4:[5,15,40,100],6:[5,10,15,25,50,100]})[levels.length][i])))
 const lists=[daily,weekly,achievements]
 const stores=['daily','weekly','achievements']
 // 탭 번호에 맞는 진행 기록과 미션 정의를 합쳐 달성·수령·수령 가능 상태를 계산한다.
 function rows(s,tab){
  const state=s[stores[tab]]
  if(!state)return []
  let complete=0
  return lists[tab].map((m,id)=>{
   const count=Math.min(m.target,m.key==='complete'?complete:tab===2?state[m.key]||0:state.count[id]||0)
   const done=state.claimed.includes(id)
   if(count===m.target)complete++
   return {...m,id,count,done,ready:!done&&count===m.target}
  })
 }
 return {lists,stores,rows}
})()
if(typeof module!=='undefined')module.exports=missionBoard
