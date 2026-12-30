// 소환과 보상을 검증한다. 난수 입력을 지정해 드물게 나오는 결과도 반복 검사할 수 있다.
const assert=require('node:assert/strict')
const {grade,buy,init,victory,calendar}=require('./economy')
const {rank,stats}=require('./public/data')
const engine=require('./engine')
for(const [key,expected] of Object.entries({normal:[40,25,15,10,9,1],free:[40,25,15,10,9,1],premium:[0,0,40,30,25,5],draw:[30,25,17,11,13,4],legend:[0,0,0,0,0,100]})){
 const counts=[0,0,0,0,0,0]
 for(let i=0;i<100;i++)counts[grade(key,i)]++
 assert.deepEqual(counts,expected)
}
const sat=calendar(Date.parse('2026-01-02T15:00:00Z')),sun=calendar(Date.parse('2026-01-03T15:00:00Z'))
assert.equal(sat.weekend,sun.weekend)
assert.equal(calendar(Date.parse('2026-01-02T14:59:59Z')).weekend,null)
const s={g:7000,lv:[],open:0,owned:[0,1,2,3,4],tickets:1}
init(s)
const use=(type,clock=sat)=>buy(s,type,s.purchase,clock,()=>0)
assert(use('free'));assert(!use('free'));assert(use('free',sun))
assert(use('ten'));assert.equal(s.g,2500)
assert.equal(s.lastDraw.length,10)
assert.equal(rank(s.lastDraw[9].i),1)
assert(!buy(s,'normal',0,sat))
assert(use('normal'));assert(use('premium'));assert(!use('normal'))
assert.equal(s.g,0)
assert.equal(s.fragments[0],12)
const play=engine(s)
play('deck',0,0)
play('fragment',0,0);play('evolve',0,0);play('evolve',0,0)
assert.equal(s.fragments[0],11)
play('start',0,0)
assert.equal(play('summon',0,0).units[0].max,stats(0,1).health)
assert.equal(victory(s,0,sat).gold,80)
assert.equal(victory(s,0,sat).gold,40)
assert.equal(victory(s,0,sun).legends,1)
assert.equal(victory(s,0,sun).legends,0)
assert.equal(victory(s,12,sun).legends,1)
assert.equal(victory(s,12,sun).legends,0)
assert(use('legend'));assert.equal(rank(s.lastDraw[0].i),5)
s.g=100000
for(let i=0;i<101;i++){assert(use('normal'));assert.equal(rank(s.lastDraw[0].i),0)}
console.log('Economy checks passed')
const {checkIn}=require('./economy')
const daily={open:0,g:0,legends:3,tickets:2,owned:[]}
init(daily)
for(const day of [1,2,4,5,6,7,8]){
 const clock=calendar(Date.UTC(2026,0,day))
 assert(checkIn(daily,clock))
 assert(!checkIn(daily,clock))
}
assert.equal(daily.g,1700)
assert.equal(daily.normalTickets,3)
assert.equal(daily.legends,3)
assert.equal(daily.tickets,2)
assert(checkIn(daily,calendar(Date.UTC(2026,0,8,15))))
assert.equal(daily.g,1900)
for(let n=0;n<3;n++)assert(buy(daily,'ticket',daily.purchase,sat,()=>0))
assert(!buy(daily,'ticket',daily.purchase,sat))
assert.equal(daily.g,1900)
assert.equal(daily.legends,3)
assert(buy(daily,'free',daily.purchase,sat))
console.log('Daily rewards and normal ticket checks passed')
const bossDraw={owned:[0],tickets:1,open:0,g:0}
init(bossDraw)
assert(buy(bossDraw,'draw',0,sat,()=>0))
assert.deepEqual(bossDraw.lastDraw,[{i:0,duplicate:true}])
assert.equal(bossDraw.fragments[0],1)
assert.equal(bossDraw.tickets,0)

require('node:test')('title attendance shop grants exactly one daily summon across reloads',()=>{
 const player={open:0,lv:[],g:0}
 const play=engine(player)
 const claimed=play('checkin',0,0)
 assert.equal(claimed.page,'title')
 assert.equal(player.claimDay,claimed.clock.day)
 const version=player.purchase
 const result=play('free',version,0)
 assert.equal(result.page,'title')
 assert.equal(player.freeDay,result.clock.day)
 assert.equal(player.purchase,version+1)
 assert.equal(player.lastDraw.length,1)
 const restored=JSON.parse(JSON.stringify(result))
 const again=engine(restored.save,restored)('free',version+1,0)
 assert.deepEqual(again.save.lastDraw,player.lastDraw)
 assert.equal(again.save.purchase,version+1)
})

require('node:test')('new badges persist until inspection and duplicates never restore them',()=>{
 const {grant}=require('./economy')
 const save={owned:[0,1,2,3,4],lv:[],open:0,g:0}
 engine(save)
 grant(save,12)
 grant(save,13)
 grant(save,12)
 assert.deepEqual(save.fresh,[12,13])
 const restored=JSON.parse(JSON.stringify(save))
 const play=engine(restored)
 play('seen',12,0)
 grant(restored,12)
 assert.deepEqual(restored.fresh,[13])
})
