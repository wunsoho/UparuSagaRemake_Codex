// 전투 규칙과 캐릭터 동작을 검사한다. tick은 화면을 띄우지 않고 전투를 20ms씩 진행한다.
const test=require('node:test')
const assert=require('node:assert/strict')
const engine=require('./engine')
const {tick,summon}=require('./public/combat')
function start(){
 const play=engine({lv:[],open:0,g:0,out:4})
 play('deck',0,0)
 return [play,structuredClone(play('start',0,0))]
}
test('irregular snapshots match client simulation even after a 2.1s gap',()=>{
 const [play,local]=start()
 let elapsed=0
 for(const [delay,id] of [[0,2],[1100,1],[2100,0],[300,3],[1400,2],[800,1],[1200,0],[2000,3]]){
  elapsed+=delay
  for(let i=0;i<delay;i+=20)tick(local)
  summon(local,id)
  const authoritative=play('summon',id,elapsed)
  for(const key of ['time','units','cd','count','mana','next','home','away','serial']){
   assert.deepEqual(authoritative[key],local[key],key)
  }
 }
})
test('prediction never awards currency and long gaps are bounded',()=>{
 const [play,local]=start()
 const snapshot=play('',0,30000)
 assert(Math.abs(snapshot.time-4)<1e-6)
 local.away=0
 tick(local)
 assert(local.ended)
 assert.equal(local.save.g,0)
 assert.equal(local.save.open,0)
})

test('all 20 boss stages send the guard first, warn, then spawn one boss',()=>{
 const {boss}=require('./public/data')
 for(let stage=0;stage<78;stage++){
  if(boss(stage)<0)continue
  const play=engine({open:stage,lv:[],g:0,out:4})
  play('deck',stage,0)
  let b=structuredClone(play('start',0,0))
  const guards=require('./public/data').total(stage)-1
  let warning,arrived
  for(let j=0;j<1000;j++){
   assert.equal(b.home,null)
   tick(b)
   if(b.count===guards&&!warning)warning=b.time
   if(!b.bossSent){
    assert(!b.units.some(u=>u.chief))
   }else if(!arrived){
    arrived=b.time
    assert.equal(b.count,guards+1)
    assert.equal(b.units.find(u=>u.chief).i,boss(stage))
   }
  }
  assert(Math.abs(arrived-warning-3)<.03)
  assert.equal(b.units.filter(u=>u.chief).length,1)
 }
})
test('boss defeat awards once but the last surviving guard blocks victory',()=>{
 const save={open:4,lv:[],g:0}
 const play=engine(save)
 play('deck',4,0)
 const b=play('start',0,0)
 assert.equal(b.mana,null)
 assert.equal(b.away,null)
 assert(summon(b,0))
 assert(!summon(b,0))
 for(let i=0;i<151;i++)tick(b)
 assert(!b.ended)
 const tickets=save.tickets
 b.units.find(u=>u.chief).h=0
 const resume=engine(save,b)
 resume('',0,0)
 const ongoing=resume('',0,20)
 assert.equal(ongoing.page,'fight')
 assert.equal(save.open,4)
 assert.equal(save.tickets,tickets+1)
 const guards=ongoing.units.filter(u=>u.d<0)
 assert(guards.length>1)
 for(const u of guards.slice(1))u.h=0
 assert.equal(resume('',0,40).page,'fight')
 guards[0].h=0
 const result=resume('',0,60)
 assert.equal(save.open,5)
 assert.equal(result.page,'result')
 assert.equal(result.win,true)
 assert.equal(save.tickets,tickets+1)
 resume('',0,80)
 assert.equal(save.tickets,tickets+1)
})
test('one summon per type survives death and restore only in elimination',()=>{
 for(const stage of [0,1]){
  const play=engine({open:1,lv:[],g:0})
  play('deck',stage,0)
  play('start',0,0)
  const b=play('summon',0,0)
  b.units.find(u=>u.d>0).h=0
  const state=structuredClone(play('',0,2500))
  const restored=engine(state.save,state)
  const next=restored('summon',0,0)
  assert.equal(next.units.filter(u=>u.d>0).length,stage===1?0:1)
  assert.equal(restored('summon',1,0).units.some(u=>u.d>0&&u.i===1),true)
  restored('deck',stage,0)
  restored('start',0,0)
  assert.equal(restored('summon',0,0).units.filter(u=>u.d>0).length,1)
 }
})
test('movement spread and ranged attack boundary',()=>{
 const {speed,leftBase,rightBase,laneLength,range}=require('./public/data')
 assert.equal(speed.length,200)
 assert.equal(Math.max(...speed),83)
 assert.equal(Math.min(...speed),67)
 assert.equal(laneLength,1140)
 const [,b]=start()
 b.next=100
 summon(b,1)
 assert.equal(b.units[0].x,leftBase)
 for(let j=0;j<750 && b.away===600;j++)tick(b)
 assert(b.away<600)
 assert.equal(rightBase-b.units[0].x,range[1])
})
test('elimination has no bases or mana and reserves keep the battle alive',()=>{
 const deck=[23,24,25,26,27,28,29,100]
 const play=engine({lv:[],g:0,open:30,owned:deck,deck})
 play('deck',1,0)
 let b=play('start',0,0)
 for(let t=4000;t<=24000;t+=4000)b=play('',0,t)
 assert.equal(b.page,'fight')
 assert.deepEqual([b.home,b.away,b.mana],[null,null,null])
 for(const i of deck)b=play('summon',i,24000)
 assert.equal(b.units.filter(u=>u.d>0).length,8)
 assert.equal(b.mana,null)
 for(const u of b.units)if(u.d>0)u.h=0
 b=play('',0,24020)
 assert.equal(b.page,'result')
 assert.equal(b.win,false)
})
test('mana follows account XP, caps at 50 and supports every starter draw',()=>{
 const {manaCap,cost}=require('./public/data')
 assert.equal(Math.max(...cost),30)
 for(const [accountXP,expected] of [[0,30],[99,30],[100,31],[900,39],[1900,49],[2000,50],[3000,50]]){
  const [,b]=start()
  b.save.accountXP=accountXP
  b.save.lv[0]=29
  assert.equal(manaCap(b.save),expected)
  b.mana=expected-.01
  tick(b)
  assert.equal(b.mana,expected)
  b.mana=50
  const restored=engine(b.save,b)('',0,0)
  assert.equal(restored.mana,expected)
 }
})
test('all elimination stages deploy the whole formation at time zero without repeat spawns',()=>{
 const {total,boss}=require('./public/data')
 for(let stage=0;stage<78;stage++){
  if(stage%2===0&&boss(stage)<0)continue
  const play=engine({open:stage,lv:[],g:0})
  play('deck',stage,0)
  const b=structuredClone(play('start',0,0))
  const expected=total(stage)-Number(boss(stage)>=0)
  assert.equal(b.time,0)
  assert.equal(b.count,expected)
  assert.equal(b.units.length,expected)
  assert(b.units.every(u=>u.d<0&&!u.chief))
  assert.equal(new Set(b.units.map(u=>u.x)).size,expected)
  const restored=engine(b.save,b)
  restored('',0,0)
  const later=restored('',0,5000)
  assert.equal(later.count,total(stage))
  assert.equal(later.units.length,total(stage))
  assert.equal(later.units.filter(u=>u.chief).length,Number(boss(stage)>=0))
  for(const u of later.units)u.h=0
  assert.equal(restored('',0,5020).win,true)
 }
})

test('launch clears the previous screen before combat advances and keeps permanent progress',()=>{
 for(const page of ['map','area','deck','fight','pause','result']){
  const [,b]=start()
  summon(b,0)
  b.page=page
  b.away=0
  b.save.g=1250
  b.save.diamonds=20
  b.payout={gold:50}
  b.notice='old'
  const saved=structuredClone(b.save)
  const opened=engine(b.save,b)('title',0,60000)
  assert.equal(opened.page,'title')
  assert.equal(opened.time,0)
  assert.deepEqual(opened.units,[])
  assert.equal(opened.payout,undefined)
  assert.equal(opened.notice,'')
  assert.deepEqual(opened.save,saved)
 }
})

test('destruction mana starts at 20, regenerates per battle second and respects the level cap',()=>{
 for(const [leader,rate] of [[0,2],[2,2.3]]){
  const [,b]=start()
  assert.equal(b.mana,20)
  b.save.leader=leader
  b.next=100
  for(let i=0;i<50;i++)tick(b)
  assert(Math.abs(b.mana-20-rate)<1e-8)
  for(let i=0;i<200;i++)tick(b)
  assert.equal(b.mana,30)
 }
})

test('clearing the opening formation cannot win before the final boss enters',()=>{
 const play=engine({open:12,lv:[],g:0})
 play('deck',12,0)
 const b=play('start',0,0)
 for(const u of b.units)u.h=0
 for(let i=0;i<149;i++)tick(b)
 assert.equal(b.ended,false)
 assert.equal(b.units.length,0)
 tick(b)
 assert.equal(b.units.length,1)
 assert(b.units[0].chief)
 b.units[0].h=0
 tick(b)
 assert(b.ended&&b.won)
})

test('boss walks slowly from entry with or without a target and counters ranged attacks',()=>{
 const {speed,rightBase}=require('./public/data')
 const play=engine({open:12,lv:[],g:0})
 play('deck',12,0)
 const b=play('start',0,0)
 b.units.length=0
 for(let j=0;j<150;j++)tick(b)
 const chief=b.units[0],origin=chief.x
 assert(origin<rightBase-40)
 const pace=speed[chief.i]*.35
 for(let j=0;j<50;j++)tick(b)
 assert(Math.abs(origin-chief.x-pace)<1e-8)
 assert(summon(b,1))
 const ally=b.units[1],startX=ally.x
 ally.h=ally.max=chief.h=chief.max=100000
 for(let j=0;j<50;j++)tick(b)
 assert(Math.abs(origin-chief.x-2*pace)<1e-8)
 assert(Math.abs(ally.x-startX-speed[1])<1e-8)
 for(let j=0;j<1500&&!chief.strikes;j++)tick(b)
 assert(ally.h<ally.max)
 assert(chief.x>640)
})

test('stars preserve prior clears and best records across retries',()=>{
 const {report}=require('./expedition')
 const s=engine({lv:[],open:3,g:0})('title').save
 assert.deepEqual(s.stars.slice(0,4),[1,1,1,0])
 const run=(time,deaths,won=true,stage=0)=>report(s,{stage,time,won,log:{members:{},deaths}})
 assert.equal(run(90,0).stars,3)
 assert.equal(run(90,1).stars,2)
 assert.equal(run(90.02,0).stars,1)
 assert.equal(run(10,0,false).stars,0)
 assert.equal(run(95,1).best,3)
 assert.equal(run(120,0,true,12).stars,3)
})
test('mail receipts survive a reload and unknown rewards are rejected',()=>{
 const play=engine({lv:[],open:0,g:0})
 play('map')
 assert.equal(play('mail',99).save.g,0)
 const b=structuredClone(play('mail',1))
 assert.equal(b.save.g,200)
 assert.equal(engine(b.save,b)('mail',1).save.g,200)
 assert.equal(engine.guestAllowed('mail'),false)
})
test('combat log caps healing, poison and base damage and keeps dead members',()=>{
 const [,b]=start()
 b.next=100
 summon(b,2);summon(b,3)
 const [tank,healer]=b.units
 tank.h-=1
 tick(b)
 assert.equal(b.log.members[healer.i].heal,1)
 tank.dot=1;tank.tick=tank.max+99
 tick(b)
 assert.equal(b.log.deaths,1)
 assert.equal(b.log.members[tank.i].taken,tank.max)
 b.away=1;healer.wait=0;healer.x=require('./public/data').rightBase
 tick(b)
 assert.equal(b.log.members[healer.i].damage,1)
})
test('operator campaigns require unique ids, a time window and positive integer rewards',()=>{
 const {configure}=require('./expedition')
 const m={id:2,title:'점검 보상',body:'감사합니다.',from:'2026-01-01T00:00:00Z',until:'2026-01-02T00:00:00Z',normalTickets:1}
 assert.deepEqual(configure(JSON.stringify([m])),[m])
 for(const change of [{id:1},{normalTickets:-1},{diamonds:1.5},{until:m.from}]){
  assert.throws(()=>configure(JSON.stringify([{...m,...change}])))
 }
 assert.throws(()=>configure(JSON.stringify([m,m])))
})

test('every creature has six finite animation tracks and a distinct cast sequence',()=>{
 const forms=require('./public/forms')
 const {names}=require('./public/data')
 assert.equal(forms.rigs.length,names.length)
 const casts=new Set()
 forms.rigs.forEach((rig,i)=>{
  const tracks=forms.counts.map((n,mode)=>Array.from({length:n},(_,j)=>{
   const values=Object.values(forms.pose(i,mode,j/(n-1)))
   assert.ok(values.every(Number.isFinite))
   return values
  }))
  for(const track of tracks)assert.ok(new Set(track.map(v=>v.join())).size>2)
  assert.notDeepEqual(forms.pose(i,1,.31),forms.pose(i,2,.31))
  casts.add(JSON.stringify(tracks[2]))
 })
 assert.equal(casts.size,names.length)
})

test('all attacks and casts settle back into the resting pose',()=>{
 const forms=require('./public/forms')
 for(const i of forms.rigs.keys())for(const mode of [1,2]){
  for(const p of [0,1]){
   const m=forms.pose(i,mode,p)
   m.turn=Math.sin(m.turn)
   assert.ok(Object.values(m).every(v=>Math.abs(v)<1e-6),[i,mode,p])
  }
 }
})

function encounter(i,d=1){
 const [,b]=start()
 b.next=99
 const actor={uid:1,i,d,x:650,h:400,max:1000,p:50,wait:0,hit:0,row:0}
 const victim={...actor,uid:2,i:0,d:-d,x:650+50*d,wait:10}
 b.units=[actor,victim]
 return {b,actor,victim}
}
test('all 200 animal skill profiles resolve in both directions, including all 29 healing rules',()=>{
 const {signaturesById,skillInfo,names,kind,remedies}=require('./public/data')
 assert.equal(signaturesById.length,names.length)
 assert.equal(new Set(signaturesById.map(JSON.stringify)).size,200)
 const heals=new Set()
 for(let i=0;i<names.length;i++)for(const d of [-1,1]){
  const {b,actor,victim}=encounter(i,d)
  assert.doesNotMatch(skillInfo(i),/undefined/)
  if(['heal','chorus'].includes(kind(i))){
   heals.add(JSON.stringify(remedies[signaturesById[i].trait]))
   victim.d=d
  }
  tick(b)
  assert.equal(actor.aim,650+50*d,names[i])
  assert.ok(actor.heal?victim.h>400:victim.h<400,names[i])
 }
 assert.equal(heals.size,29)
})
test('gold dragon chains and stuns on strike three, black dragon pulls and drains',()=>{
 for(const d of [1,-1]){
  const gold=encounter(26,d),dark=encounter(27,d)
  const other={...gold.victim,uid:3,x:650+90*d}
  gold.b.units.push(other)
  gold.actor.strikes=2
  tick(gold.b);tick(dark.b)
  assert.ok(gold.victim.stun>0&&other.h<400)
  assert.equal(gold.actor.h,400)
  assert.ok(dark.actor.h>420)
  assert.ok(Math.abs(dark.victim.x-650)<50)
 }
})
test('unicorn cleanses the weakest ratio, moon whale protects the front',()=>{
 for(const i of [24,103]){
  const {b,actor,victim}=encounter(i)
  Object.assign(victim,{d:1,h:100,stun:40,weak:20,dot:45,tick:1})
  const front={...victim,h:300,uid:3,x:730}
  b.units.push(front)
  tick(b)
  assert.equal(actor.aim,i===24?700:730)
  if(i===24)assert.ok(victim.ward&&victim.dot===0&&victim.stun===0&&!front.ward)
  else assert.ok(front.ward&&front.regen&&victim.stun>0&&!victim.ward)
 }
})
test('phoenix can return from lethal damage only once per deployment',()=>{
 const {b,actor,victim}=encounter(0)
 victim.i=25;victim.h=1
 tick(b)
 assert.equal(victim.h,200)
 actor.wait=0;victim.h=1
 tick(b)
 assert.ok(!b.units.includes(victim))
})

test('moon whale ward and regeneration expire after two seconds across a saved snapshot',()=>{
 const {b,actor,victim}=encounter(103)
 victim.d=1
 tick(b)
 actor.wait=10
 const restored=JSON.parse(JSON.stringify(b))
 const target=restored.units[1],hp=target.h
 assert.ok(target.ward>0)
 for(let n=0;n<98;n++)tick(restored)
 assert.ok(target.ward>0&&target.regen===1)
 assert.equal(target.h,hp+3*Math.ceil(actor.p*.09))
 tick(restored)
 assert.equal(target.ward,0)
 assert.equal(target.regen,0)
 assert.equal(target.h,hp+4*Math.ceil(actor.p*.09))
})

test('basic strikes match all 200 attack ranges and return to stance',()=>{
 const {names,range}=require('./public/data')
 const {attack,approach}=require('./public/forms')
 const families=new Set()
 names.forEach((name,i)=>{
  const {shot,style}=attack(i)
  assert.ok(style,name)
  families.add(style)
  assert.equal(shot,range[i]>110,name)
  assert.ok(Math.abs(approach(i,0))<1e-6,name)
  assert.ok(Math.abs(approach(i,1))<1e-6,name)
  assert.equal(approach(i,.5)>0,!shot,name)
 })
 assert.equal(families.size,35)
})

test('all 200 basic attacks have distinct movement even without titles or effects',()=>{
 const {attack,pose,approach}=require('./public/forms')
 const {names}=require('./public/data')
 const titles=new Set(),paths=new Set()
 names.forEach((name,i)=>{
  const {title,shot,path}=attack(i)
  assert.equal(shot,['line','bow','drop','lob','zig','skip','fan','wave'].includes(path),name)
  assert.ok(title&&!titles.has(title),name)
  titles.add(title)
  // Compare body translation, height, compression and rotation at battle resolution.
  const track=Array.from({length:12},(_,j)=>{
   const p=j/11
   const {dx,lift,turn,compression}=pose(i,1,p)
   return [approach(i,p),dx,lift,turn,compression].map(x=>Math.round(x*50))
  }).join()
  assert.ok(!paths.has(track),name)
  paths.add(track)
 })
 assert.equal(paths.size,200)
})
