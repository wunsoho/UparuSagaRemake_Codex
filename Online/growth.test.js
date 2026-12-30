// 성장·미션과 계정 진행 기록을 검증한다. 실제 계정 대신 테스트용 저장 상태를 사용한다.
const test=require('node:test')
const assert=require('node:assert/strict')
const engine=require('./engine')
const {init,finish,collect}=require('./economy')
const {rank,names,boss,capacity,stats,accountLevel}=require('./public/data')
test('old progress, locked slots, leader swaps and all eight slots',()=>{
 const s={open:3,g:0,lv:[9],owned:[0,1,2,3,4,5,6,7]}
 const play=engine(s)
 play('deck',0)
 play('slot4',4)
 assert.equal(s.deck.length,4)
 assert.equal(s.lv[0],9)
 for(const [level,slots] of [[2,5],[4,6],[6,7],[8,8]]){
  while(accountLevel(s)<level)finish(s,0,true,{})
  assert.equal(capacity(s),slots)
  play('slot'+(slots-1),slots-1)
 }
 play('leader',7)
 play('slot0',7)
 assert.equal(s.leader,7)
 assert.equal(new Set(s.deck).size,8)
 assert.equal(s.deck[0],7)
})
test('five possible prizes, XP overflow, level cap, failed battle and reload',()=>{
 const s={open:0,g:0,lv:[]}
 init(s)
 for(let j=0;j<5;j++)finish(s,0,false,{},()=>j)
 assert.deepEqual(s.food,[1,1,1])
 assert.equal(s.g,105)
 const play=engine(s)
 play('deck',0,0)
 play('feed2',0,0)
 assert.equal(s.lv[0],5)
 assert.equal(s.xp[0],100)
 assert(stats(0,5).health>stats(0,4).health)
 assert(stats(0,5).attack>stats(0,4).attack)
 s.food[2]=30
 for(let j=0;j<25;j++)play('feed2',0,0)
 assert.equal(s.lv[0],29)
 const left=s.food[2]
 play('feed2',0,0)
 assert.equal(s.food[2],left)
 play('start',0,0)
 let result
 for(let t=1000;t<=120000;t+=1000){
  result=play('',0,t)
  if(result.page==='result')break
 }
 assert.equal(result.page,'result')
 assert.equal(result.win,false)
 assert.equal(s.accountXP,30)
 const copy=structuredClone(result)
 const restored=engine(copy.save,copy)
 assert.deepEqual(restored('',0,0).payout,result.payout)
 assert.deepEqual(copy.save,s)
})
test('six distinct world bosses and no double spawn at 5-13',()=>{
 const ids=Array.from({length:6},(_,i)=>boss(i*13+12))
 assert.equal(new Set(ids).size,6)
 assert(ids.every(id=>id>=0))
 assert.equal(boss(64),27)
})
test('roulette draws with replacement and pays only the selected slot',()=>{
 const s={open:0,g:0}
 init(s)
 const rolls=[4,4,1,4,0,2]
 const result=finish(s,13,false,{},()=>rolls.shift())
 assert.deepEqual(result.prizes,[{food:2},{food:2},{gold:60},{food:2},{food:0}])
 assert.equal(result.pick,2)
 assert.equal(s.g,60)
 assert.deepEqual(s.food,[0,0,0])
 const same=finish(s,0,true,{},()=>4)
 assert.deepEqual(same.prizes,Array(5).fill({food:2}))
 assert.deepEqual(s.food,[0,0,1])
 assert.equal(s.g,60+same.gold)
})
test('104-unit save expands without changing owned IDs, levels or deck',()=>{
 const s={open:30,g:50,lv:Array(104).fill(7),owned:[0,2,3,103],deck:[103,2,0,3],leader:103}
 const play=engine(s)
 assert.equal(s.lv.length,200)
 assert.deepEqual(s.lv.slice(0,104),Array(104).fill(7))
 assert(s.lv.slice(104).every(n=>n===0))
 assert.deepEqual(s.deck,[103,2,0,3])
 assert.equal(s.leader,103)
 play('deck',1,0)
 play('start',0,0)
 assert.equal(play('summon',103,0).units.find(u=>u.d>0).i,103)
})
test('all 96 additional IDs can be obtained using normal draws',()=>{
 const {rank,names}=require('./public/data')
 const {buy}=require('./economy')
 const s={open:0,g:48000,owned:[]}
 init(s)
 for(let i=104;i<200;i++){
  const r=rank(i)
  const index=names.slice(0,i).filter((_,j)=>rank(j)===r).length
  const rolls=[[0,40,65,80,90,99][r],index]
  assert(buy(s,'normal',s.purchase,{},()=>rolls.shift()))
  assert.equal(s.lastDraw[0].i,i)
 }
})
test('fusion validates selected fragments and awards exactly one next star',()=>{
 const {fuse}=require('./economy'),{names,rank}=require('./public/data')
 for(let r=0;r<=5;r++){
  const [a,b]=names.map((_,i)=>i).filter(i=>rank(i)===r)
  const s={open:0,g:0,owned:[a,b],fragments:{[a]:6,[b]:4}}
  init(s)
  const recipe='fuse'+('-'+a).repeat(6)+('-'+b).repeat(4)
  const before=structuredClone(s)
  for(const action of ['fuse'+('-'+a).repeat(10),recipe+'-0',recipe.slice(0,recipe.lastIndexOf('-'))+'-'+(r?0:10)]){
   assert.equal(fuse(s,action,0),false)
   assert.deepEqual(s,before)
  }
  assert.equal(fuse(s,recipe,0),r<5)
  if(r===5){assert.deepEqual(s,before);continue}
  assert.equal(rank(s.lastDraw[0].i),r+1)
  assert.equal(s.owned.length,3)
  assert.equal(s.fragments[a]+s.fragments[b],0)
  s.fragments[a]=6;s.fragments[b]=4
  assert.equal(fuse(s,recipe,0),false)
 }
})
test('element cycles and standard attack interval',()=>{
 const {affinity,elementIds}=require('./public/data')
 assert.equal(elementIds.length,200)
 for(const [i,j] of [[25,0],[0,1],[1,25]]){
  assert.equal(affinity(i,j),1.2)
  assert.equal(affinity(j,i),.9)
 }
 assert.equal(affinity(3,4),1.2)
 assert.equal(affinity(4,3),1.2)
 assert.equal(affinity(0,0),1)
 const s={open:0,g:0,lv:[],fragments:{0:2}}
 const run=engine(s)
 run('deck',0,0);run('evolve',0,0);run('evolve',0,0)
 assert.equal(s.fragments[0],2)
 assert.equal(s.evolved,undefined)
 run('start',0,0)
 const b=run('summon',0,0)
 b.units[0].x=1199
 assert.equal(run('',0,20).units[0].wait,1)
})
test('daily missions count valid actions, persist claims and reset on a new Korean day',()=>{
 const s={open:0,g:0,lv:[]}
 const run=engine(s)
 run('map',0,0);run('mission',0,0)
 assert.equal(s.g,0)
 for(let j=0;j<3;j++){
  run('deck',0,0);run('start',0,0)
  run('summon',0,0);run('summon',0,0)
  assert.equal(s.daily.count[0],j+1)
 }
 const result=run('map',0,0)
 run('mission',0,0)
 const reload=engine(s,result)
 reload('mission',0,0)
 assert.equal(s.normalTickets,1)
 s.daily.day='2000-01-01'
 reload('mission',0,0)
 assert.deepEqual(s.daily.count,[0,0,0,0,0])
 assert.equal(s.normalTickets,1)
})
test('old saves get a single refund and keep levels, deck and current HP ratio',()=>{
 const s={open:0,g:90,lv:[4],owned:[0,1,2],deck:[0,1,2],leader:1,fragments:{0:5},evolved:{0:true,1:true,2:false}}
 const state={page:'pause',stage:0,units:[{i:0,d:1,h:100,max:200,p:999}],cd:[]}
 const b=engine(s,state)('',0,0)
 assert.deepEqual(s.fragments,{0:7,1:2})
 assert.deepEqual(s.deck,[0,1,2])
 assert.equal(s.lv[0],4)
 assert.equal(s.g,90)
 assert.equal(b.units[0].p,stats(0,4).attack)
 assert.equal(b.units[0].max,Math.floor(stats(0,4).health*1.2))
 assert.equal(b.units[0].h,Math.ceil(b.units[0].max/2))
 const restored=structuredClone(b)
 engine(restored.save,restored)('evolve',0,0)
 assert.deepEqual(restored.save.fragments,{0:7,1:2})
 assert.equal(restored.save.evolved,undefined)
})
test('collection claims and random legend tickets cannot be replayed',()=>{
 const s={open:0,g:0,lv:[],owned:Array.from({length:50},(_,i)=>i)}
 const play=engine(s)
 play('map')
 for(const n of [10,30,50,50,100,1])play('collect',n)
 assert.equal(s.diamonds,100)
 play('voucher',0);play('voucher',0)
 assert.equal(s.diamonds,0)
 assert.equal(s.exchangeTickets,1)
 play('redeem-199',1)
 assert.equal(s.exchangeTickets,1)
 play('redeem',1)
 assert.equal(s.exchangeTickets,0)
 assert.equal(rank(s.lastDraw[0].i),5)
 s.exchangeTickets=1
 play('redeem',1)
 assert.equal(s.exchangeTickets,1)
 assert.equal(s.legends,0)
})
test('friend joins bosses only, preserves deck and never uses an elimination card',()=>{
 const s={open:9,lv:[],g:0,out:4}
 const ally={hero:0,level:18}
 const play=engine(s)
 play('deck',0,0)
 assert.equal(play('start',0,0,ally).units.length,0)
 play('deck',9,0)
 const b=play('start',0,0,ally)
 assert.equal(b.units.filter(u=>u.d>0).length,1)
 assert.equal(b.units.find(u=>u.assist).max,stats(0,18).health)
 assert.equal(s.lv[0],0)
 const reload=engine(s,b)
 assert.equal(reload('summon',0,0).units.filter(u=>u.d>0).length,2)
 assert.equal(reload('summon',0,0).units.filter(u=>u.d>0).length,2)
 assert.equal(reload('start',0,0,ally).units.filter(u=>u.d>0).length,2)
})
test('every six-star has one draw slot even when already owned',()=>{
 const ids=names.map((_,i)=>i)
 const pool=ids.filter(i=>rank(i)===5)
 const s={owned:ids,fragments:{},purchase:0,exchangeTickets:pool.length}
 pool.forEach((id,index)=>{
  collect(s,'redeem',index,n=>{assert.equal(n,pool.length);return index})
  assert.deepEqual(s.lastDraw,[{i:id,duplicate:true}])
  assert.equal(s.fragments[id],1)
 })
 assert.equal(s.exchangeTickets,0)
 collect(s,'redeem',s.purchase,()=>assert.fail('empty ticket balance'))
})

test('Korean midnight and Monday reset independent periods, preserving lifetime rewards',()=>{
 const board=require('./missions'),{calendar}=require('./economy')
 const s={lv:[],open:0,g:0}
 engine(s)
 const sun=calendar(Date.parse('2026-01-04T14:59:59Z'))
 const mon=calendar(Date.parse('2026-01-04T15:00:00Z'))
 assert.equal(sun.week,'2025-12-29')
 assert.equal(mon.week,'2026-01-05')
 board.reset(s,sun)
 board.record(s,'wins',10)
 board.claim(s,'achievement',0)
 assert.equal(s.diamonds,5)
 board.reset(s,mon)
 assert.equal(s.daily.count[1],0)
 assert.equal(s.weekly.count[1],0)
 assert.equal(s.achievements.wins,10)
 board.record(s,'wins')
 board.reset(s,calendar(Date.parse('2026-01-05T15:00:00Z')))
 assert.equal(s.daily.count[1],0)
 assert.equal(s.weekly.count[1],1)
 board.claim(s,'achievement',0)
 assert.equal(s.diamonds,5)
})
test('claim all pays both completion bonuses and every unlocked tier once',()=>{
 const s={open:0,g:0,lv:[]}
 const play=engine(s)
 play('map')
 const board=require('./missions')
 for(const [key,n] of Object.entries({wins:30,battles:50,draws:20,upgrade:1,boss:10,attendance:5,fusion:3}))board.record(s,key,n)
 const result=play('claimAll')
 assert.equal(s.g,3300)
 assert.equal(s.normalTickets,7)
 assert.equal(s.diamonds,70)
 assert.deepEqual(s.daily.claimed,[0,1,2,3,4,5])
 assert.equal(s.weekly.claimed.length,7)
 const reload=engine(s,result)
 reload('claimAll');reload('weekly',0);reload('mission',1)
 assert.deepEqual([s.g,s.normalTickets,s.diamonds],[3300,7,70])
})
test('only successful attendance, draw, fusion and training count',()=>{
 const s={open:0,g:4500,lv:[],fragments:{0:10}}
 const play=engine(s)
 play('title')
 play('checkin');play('checkin')
 play('ten',0);play('ten',0)
 play('fuse'+'-0'.repeat(10),1);play('fuse'+'-0'.repeat(10),1)
 assert.deepEqual(s.weekly.count,[0,0,0,10,1,1])
 assert.equal(s.achievements.draws,10)
 assert.equal(s.achievements.fusion,1)
 play('deck',0);play('feed0',0)
 assert.equal(s.daily.count[3],0)
 play('upgrade',0)
 assert.equal(s.daily.count[3],1)
})
test('old daily claims survive migration and achievement history uses verifiable progress',()=>{
 const s={open:13,lv:[29],g:0,claimed:[4,9,12],checkins:30,owned:[0,100],
  daily:{day:require('./economy').calendar().day,count:[5,1,3],claimed:[0]}}
 const play=engine(s)
 play('map');play('mission',0)
 assert.equal(s.normalTickets,0)
 assert.deepEqual(s.daily.count,[3,1,3,0,0])
 const a=s.achievements
 assert.deepEqual([a.wins,a.boss,a.maxed,a.stars,a.attendance,a.worlds],[13,3,1,1,30,1])
})
