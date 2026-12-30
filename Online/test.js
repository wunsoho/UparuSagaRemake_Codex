// 78개 스테이지를 순서대로 진행해 다음 스테이지 해금과 저장 복원 등을 확인한다.
const engine=require('./engine'),assert=require('node:assert')
const {isElimination}=require('./public/data')
let save={open:0,lv:[0,0,0,0,0],out:4,g:0},run=engine(save),t=0
const act=(a,v)=>run(a,v,t)
assert.equal(act('deck',77).page,'title')
// Use a repeatable rotation of roulette prizes for the campaign balance test.
const economy=require('./economy'),finish=economy.finish
economy.finish=(s,stage,win,clock)=>finish(s,stage,win,clock,()=>stage%5)
for(let n=0;n<78;n++){
 assert.equal(act('deck',n).page,'deck')
 if(n===4)act("slot4",4)
 if(n===13)act("slot4",10)
 if(n===26)act("slot5",14)
 if(n===39)act("slot6",20)
 if(n===52)act("slot7",23)
 for(let r=0;r<15;r++)for(let i of save.deck)if(save.lv[i]==r)act('upgrade',i)
 for(let item=0;item<3;item++)if(save.food[item])act('feed'+item,n%4)
 act('leader',isElimination(n)?0:2)
 let b=act('start'),k=0
 while(b.page=='fight'&&b.time<180){
 t+=100
 const order=isElimination(n)?[2,1,0,3,...save.deck.slice(4)]:[2,1,0,3]
 let i=order[k%order.length]
 b=act('summon',i)
 if(b.cd[i]===1.6||b.cd[i]===-1)k++
 }
 assert(b.win,'failed '+n+' '+JSON.stringify(save))
 assert.equal(save.open,n+1)
}
economy.finish=finish
console.log('78 wins')
assert.deepEqual(save.daily.count,[3,3,5,1,1])
act('map')
const beforeDaily=save.normalTickets
act('mission',0);act('mission',0)
assert.equal(save.normalTickets,beforeDaily+1)
assert.equal(save.tickets,21)
assert.equal(save.claimed.length,20)
for(let i=15;i<30;i++)assert(save.owned.includes(i))
act('deck',2)
act('draw',save.purchase)
assert.equal(save.tickets,20)
act('slot0',29)
assert.equal(save.deck[0],29)
act('leader',1)
act('start')
let b=act('summon',29)
assert.equal(b.units.length,0)
for(let j=0;j<23;j++){t+=500;b=act()}
assert.equal(b.mana,43)
b=act('summon',29)
assert.equal(b.mana,15)
const state=JSON.parse(JSON.stringify(b))
const restored=engine(state.save,state)
assert.deepEqual(restored('',0,0).units,state.units)
assert.equal(restored('',0,0).page,'fight')
for(let j=0;j<200;j++){t+=500;b=act('summon',1)}
assert.equal(save.tickets,20)
console.log('Boss recruitment, tickets, deck, mana, restore and replay OK')
const {names,rank,stats,cost}=require('./public/data')
assert.equal(new Set(names).size,200)
assert.deepEqual([0,1,2,3,4,5].map(r=>names.filter((_,i)=>rank(i)===r).length),[49,40,36,31,25,19])
for(let i=0;i<names.length;i++){
 const profile={lv:Array(names.length).fill(3),deck:[i],owned:[i],open:0}
 const play=engine(profile)
 play('deck',0,0);play('start',0,0)
 for(let t=500;t<=5000;t+=500)play('',0,t)
 const result=play('summon',i,5000)
 const unit=result.units.find(u=>u.d===1)
 assert.equal(unit.max,Math.floor(stats(i,3).health*(i%3===1?1.2:1)))
 assert.equal(unit.p,Math.floor(stats(i,3).attack*(i%3===0?1.15:1)))
 assert.equal(Math.round(result.mana*100),3000-cost[i]*100, 'mana '+i)
}
const {sortedIds,boss,kind,effects}=require('./public/data')
assert(sortedIds.every((id,j)=>!j||rank(id)>=rank(sortedIds[j-1])))
assert(sortedIds.every(i=>effects[kind(i)]))
assert(Array.from({length:78},(_,n)=>boss(n)).every(i=>i<101))
assert.equal(kind(25),'fire')
const dummy=(i,d,x)=>({i,d,x,h:500,max:500,p:50,wait:d>0?0:5,hit:0})
const sim=engine({lv:[],owned:[25],deck:[25],open:0},{page:'fight',stage:0,units:[dummy(25,1,500),dummy(0,-1,650)],home:600,away:600,time:0,next:10,count:0,mana:0,cd:Array(names.length).fill(0)})
const target=sim('',0,20).units[1]
assert.equal(target.dotType,'fire')
assert.equal(target.h,440)
assert(sim('',0,520).units[1].h<440)
console.log('200 units, grade order, fire damage and boss exclusions OK')
const deckTest=engine({lv:[],owned:[0,1,2,3,4],deck:[0,1,2,3],open:0})
deckTest('deck',0)
assert.deepEqual(deckTest('slot1',4).save.deck,[0,4,2,3])
assert.deepEqual(deckTest('slot2',4).save.deck,[0,2,4,3])
assert.deepEqual(deckTest('slot3',99).save.deck,[0,2,4,3])
