// Shared 20 ms simulation. Only the server owns rewards and persisted state.
function createCombat({isElimination,manaCap,affinity,leftBase,rightBase,kind,support,stats,strength:multiplier,cost,speed,range,rank,boss,total,finalStage}){
const bossPace=.35
const advanceGuard=[0,1,2,4,1,0]
function guardCount(stage){return total(stage)-1}
function regular(stage,index){return [0,1,0,2,4,1,0,4,2,1][(index+Math.floor(stage/13))%10]}
function deploy(b){
 const {stage}=b
 if(!(isElimination(stage)))return
 const hasBoss=boss(stage)>=0
 const guards=hasBoss?4+Math.floor(stage/26):0
 const amount=total(stage)-Number(hasBoss)
 for(let j=0;j<amount;j++){
  const i=j<guards?advanceGuard[j]:regular(stage,j+Number(hasBoss))
  spawn(b,i,-1)
  const unit=b.units.at(-1)
  unit.row=j%3
  unit.x=rightBase-84*Math.floor(j/3)-unit.row*26
 }
 b.count=amount
 b.next=3
}
function unitStats({save,stage},i,d,chief=false){
 const level=d>0?save.lv[i]:Math.floor(stage/11)
 const {health,attack}=stats(i,level)
 const aura=d>0?save.leader%3:-1
 const final=chief&&finalStage(stage)
 const wave=d<0&&isElimination(stage)&&!chief
 const max=Math.floor(health*(wave?.65:1)*(final?1.8:chief?1.2:aura===1?1.2:1))
 const p=Math.floor(attack*(wave?Math.min(.6,.30+(stage-1)*.005):1)*(final?.42:chief?.32:aura===0?1.15:1))
 return {max,p}
}
function spawn(b,i,d,chief=false){
 const {units}=b
 const {max,p}=unitStats(b,i,d,chief)
 units.push({uid:++b.serial,chief,i,d,x:d>0?leftBase:rightBase-(chief?40:0),h:max,max,p,wait:0,hit:0,row:units.length%3})
 if(chief)units[units.length-1].arrived=b.time
}
function assist(b,ally){
 if(!ally||boss(b.stage)<0||b.units.some(u=>u.assist))return
 const {hero,level}=ally
 spawn(b,hero,1)
 const u=b.units.at(-1)
 const save={leader:b.save.leader,lv:{[hero]:level}}
 Object.assign(u,unitStats({stage:b.stage,save},hero,1),{assist:true})
 u.h=u.max
}
function summon(b,i){
 const {save,cd}=b
 if(!Number.isInteger(i)||!save.deck.includes(i)||cd[i]!==0)return false
 if(isElimination(b.stage))cd[i]=-1
 else{
  if(b.mana<cost[i])return false
  b.mana-=cost[i]
  cd[i]=1.6
 }
 spawn(b,i,1)
 return true
}
function member(log,i){
 return log.members[i]??={i,damage:0,taken:0,heal:0}
}
function hurt(log,i,v,n){
 if(log&&v.h>0){
  const actual=Math.min(n,v.h)
  if(v.d>0)member(log,v.i).taken+=actual
  else if(i!=null)member(log,i).damage+=actual
 }
 v.h-=n
}
function mend(log,u,v,n){
 if(log&&u.d>0)member(log,u.i).heal+=Math.min(v.max-v.h,n)
 v.h=Math.min(v.max,v.h+n)
}
function tick(b){
 const log=b.log
 const {stage,units,save,cd}=b
 let {time,mana,next,count,home,away}=b
 const elimination=isElimination(stage)
 const seconds=.02
 time+=seconds
 if(!elimination)mana=Math.min(manaCap(save),Math.round((mana+seconds*2*(save.leader%3===2?1.15:1))*1000)/1000)
 for(const i of save.deck)if(cd[i]>0)cd[i]=Math.max(0,cd[i]-.02)
 const bossId=boss(stage)
 if(time>=next){
  if(!elimination){
   spawn(b,regular(stage,count++),-1)
   next=time+4.3-stage*.012
  }else if(bossId>=0&&!b.bossSent){
   spawn(b,bossId,-1,true)
   b.bossSent=true
   count++
  }
 }
 for(let u of units){
 if(u.h<=0)continue
 let {i,d,x}=u,end=d>0?rightBase:leftBase,dist=elimination?Infinity:Math.abs(end-x),enemy,friend
 const k=kind(i)
 if(u.dot>0){u.dot--;if(u.dot%25===0)hurt(log,u.dotSource,u,u.tick);if(u.h<=0)continue}
 if(u.stun>0){u.stun--;continue}
 const dt=u.slow>0?.01:.02
 if(u.slow>0)u.slow--
 u.wait-=dt;u.hit-=.02
 const healer=support(i)&&k!=="aegis"
 for(let v of units){if(v.h<=0||(!healer&&v.d===d))continue
 let gap=Math.abs(x-v.x)
 if(v.d!=d&&gap<=dist){enemy=v;dist=gap}
 if(healer&&v.d==d&&v!=u&&gap<=range[i]&&v.h<v.max&&(!friend||friend.h>v.h))friend=v}
 const step=speed[i]*dt*(u.chief?bossPace:1)
 if(elimination&&!enemy&&!friend){
  u.x+=d*Math.min(Math.abs(end-x),step)
  continue
 }
 if(!friend&&dist>range[i])u.x+=d*Math.min(dist-range[i],step)
 else if(u.wait<=0){u.wait=elimination&&d>0&&save.leader%3===2?1/1.15:1;u.aim=(friend||enemy)?.x??end;u.heal=!!friend
 const r=rank(i),strength=multiplier(r)
 if(friend){
  const targets=k==='chorus'?units.filter(v=>v.d===d&&v.h>0&&Math.abs(v.x-x)<=range[i]):[friend]
  for(const v of targets)mend(log,u,v,Math.floor(u.p*strength*(k==='chorus'?.6:1)))
 }else if(enemy){
  u.strikes=(u.strikes||0)+1
  const nearby=()=>units.filter(v=>v!==enemy&&v.d!==d&&v.h>0&&Math.abs(v.x-enemy.x)<175)
  const guarded=kind(enemy.i)==='guard'||units.some(v=>v.h>0&&v.d!==d&&kind(v.i)==='aegis')
  const hit=(v,f)=>{const dmg=Math.ceil(u.p*f*affinity(i,v.i)*(guarded?.7:1));hurt(log,i,v,dmg);v.hit=.14;return dmg}
  const critical=k==='dash'&&u.strikes===1||k==='hunt'&&enemy.h<=enemy.max/2
  const dealt=hit(enemy,critical?2:1)
  if(kind(enemy.i)==='thorn')hurt(log,enemy.i,u,Math.ceil(dealt*.35))
  switch(k){
   case 'double':hit(enemy,.45);break
   case 'fire':case 'poison':
    enemy.dotSource=i;enemy.dotType=k;enemy.dot=k==='fire'?100:150;enemy.tick=Math.ceil(u.p*affinity(i,enemy.i)*(k==='fire'?.26:.17));break
   case 'ice':enemy.slow=50;break
   case 'stun':if(u.strikes%3===0)enemy.stun=40;break
   case 'drain':if(u.h>0)mend(log,u,u,Math.floor(u.p*.4));break
   case 'wave':enemy.x=Math.max(leftBase,Math.min(rightBase,enemy.x+32*d));break
   case 'bolt':nearby().slice(0,2).forEach(v=>hit(v,.85));break
   case 'blast':nearby().forEach(v=>hit(v,.65));break
   case 'pierce':nearby().filter(v=>(v.x-enemy.x)*d>=0).forEach(v=>hit(v,.75));break
  }
 }
 else if(d<0)home=Math.max(0,home-u.p)
 else if(!elimination){if(log)member(log,i).damage+=Math.min(away,u.p);away=Math.max(0,away-u.p)}}
 }

 b.time=time;b.mana=mana;b.next=next;b.count=count;b.home=home;b.away=away
 let alive=0,defeated=false,enemies=0
 for(const u of units){
  if(log&&u.d>0){member(log,u.i);if(u.h<=0)log.deaths++}
  if(u.h<=0){b.onFall?.(u);if(u.chief)defeated=true;continue}
  units[alive++]=u
  if(u.d<0)enemies++
 }
 units.length=alive
 if(elimination){
  const exhausted=alive===enemies&&save.deck.every(i=>cd[i]===-1)
  b.won=enemies===0&&(bossId>=0?b.bossSent:count===total(stage))
  b.ended=b.won||exhausted
 }else{
  b.won=home>0&&!away
  b.ended=!home||b.won
 }
 return defeated
}
return {deploy,manaCap,assist,tick,summon,guardCount,unitStats}
}
if(typeof module!=='undefined')module.exports=createCombat(require('./data'))
