// Shared 20 ms simulation. Only the server owns rewards and persisted state.
function createCombat({remedies,signaturesById,isElimination,manaCap,affinity,leftBase,rightBase,kind,support,stats,strength:multiplier,cost,speed,range,rank,boss,total,finalStage}){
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
 if(v.ward>0){const absorbed=Math.min(v.ward,n);v.ward-=absorbed;n-=absorbed}
 if(log&&v.h>0){
  const actual=Math.min(n,v.h)
  if(v.d>0)member(log,v.i).taken+=actual
  else if(i!=null)member(log,i).damage+=actual
 }
 v.h-=n
 if(v.h<=0&&signaturesById[v.i].trait==='rebirth'&&!v.reborn){v.reborn=true;v.dot=0;v.h=Math.ceil(v.max*.2)}
}
function mend(log,u,v,n){
 if(log&&u.d>0)member(log,u.i).heal+=Math.min(v.max-v.h,n)
 v.h=Math.min(v.max,v.h+n)
}
function priority(v,u,rule){
 switch(rule){
  case 'near':return Math.abs(v.x-u.x)
  case 'far':return -Math.abs(v.x-u.x)
  case 'front':return -v.x*u.d
  default:return v.h/v.max
 }
}
function ward(v,n){v.ward=Math.max(v.ward||0,Math.ceil(n));v.wardTime=100}
function regrow(v,u){v.regen=100;v.regenPower=Math.ceil(u.p*.09);v.regenSource=u.i}
function remedy(log,u,friend,units,k,rule,power){
 const group=k==='chorus'
 let second
 for(const v of units){
  if(v.d!==u.d||v.h<=0||Math.abs(v.x-u.x)>range[u.i])continue
  if(v!==friend){
   if(group)mend(log,u,v,Math.floor(power*.6))
   if(!second||v.h/v.max<second.h/second.max)second=v
  }
 }
 const urgent=rule.includes('urgent')&&friend.h<friend.max*.35
 mend(log,u,friend,Math.floor(power*(group?.6:1)*(urgent?1.45:1)))
 if(rule.includes('ward'))ward(friend,u.p*.38)
 if(rule.includes('regen'))regrow(friend,u)
 if(rule.includes('cleanse'))friend.dot=friend.slow=friend.stun=friend.weak=0
 if(rule.includes('haste'))friend.haste=100
 if(rule.includes('echo')&&second)mend(log,u,second,Math.floor(power*.35))
}
function specialize(trait,u,v,units,hit,nearby,log){
 const third=u.strikes%3===0
 const shift=(w,n)=>w.x=Math.max(leftBase,Math.min(rightBase,w.x+u.d*n))
 switch(trait){
  case 'rush':u.wait*=.92;break
  case 'brace':if(u.strikes===1)ward(u,u.p*.8);break
  case 'root':case 'escort':{
   let ally=u
   for(const w of units)if(w.d===u.d&&w.h>0&&w.h/w.max<ally.h/ally.max)ally=w
   if(trait==='root')regrow(ally,u)
   else ward(ally,u.p*.22)
   break
  }
  case 'gust':shift(v,14);break
  case 'devour':if(u.h>0)mend(log,u,u,Math.ceil((u.max-u.h)*.06))
  // fall through to the same pull used by tongues and vines
  case 'pull':shift(v,-Math.min(trait==='devour'?48:25,Math.max(0,(v.x-u.x)*u.d-28)));break
  case 'blind':v.wait=Math.min(1.2,v.wait+.12)
  case 'chill':v.slow=50;break
  case 'fear':case 'charm':v.wait=Math.min(1.2,v.wait+.16);break
  case 'bleed':if(third)hit(v,.33);break
  case 'thunder':case 'freeze':if(third)v.stun=trait==='freeze'?24:16;break
  case 'weaken':v.weak=100;break
  case 'rest':if(third&&u.h>0)mend(log,u,u,Math.ceil(u.p*.5));break
  case 'split':case 'skip':{
   const w=nearby().filter(w=>trait==='skip'||(w.x-v.x)*u.d>=0).sort((a,b)=>Math.abs(a.x-v.x)-Math.abs(b.x-v.x))[0]
   if(w)hit(w,.29)
   break
  }
  case 'time':if(third)for(const w of nearby())w.stun=20;break
  case 'deluge':for(const w of nearby())shift(w,22);break
 }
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
 const k=kind(i),trait=signaturesById[i].trait,rule=remedies[trait]
 if(u.wardTime>0&&--u.wardTime===0)u.ward=0
 if(u.regen>0&&--u.regen%25===0)mend(log,{i:u.regenSource,d},u,u.regenPower)
 if(u.weak>0)u.weak--
 if(u.haste>0){u.haste--;u.wait-=.003}
 if(u.dot>0){u.dot--;if(u.dot%25===0)hurt(log,u.dotSource,u,u.tick);if(u.h<=0)continue}
 if(u.stun>0){u.stun--;continue}
 const dt=u.slow>0?.01:.02
 if(u.slow>0)u.slow--
 u.wait-=dt;u.hit-=.02
 const healer=support(i)&&k!=="aegis"
 for(let v of units){if(v.h<=0||(!healer&&v.d===d))continue
 let gap=Math.abs(x-v.x)
 if(v.d!=d&&gap<=dist){enemy=v;dist=gap}
 if(healer&&v.d==d&&v!=u&&gap<=range[i]&&v.h<v.max&&(!friend||priority(v,u,rule[0])<priority(friend,u,rule[0])))friend=v}
 const step=speed[i]*dt*(u.chief?bossPace:1)
 if(elimination&&!enemy&&!friend){
  u.x+=d*Math.min(Math.abs(end-x),step)
  continue
 }
 if(!friend&&dist>range[i])u.x+=d*Math.min(dist-range[i],step)
 else if(u.wait<=0){u.wait=elimination&&d>0&&save.leader%3===2?1/1.15:1;u.aim=(friend||enemy)?.x??end;u.heal=!!friend
 const r=rank(i),strength=multiplier(r)
 if(friend){
  remedy(log,u,friend,units,k,rule,u.p*strength)
 }else if(enemy){
  u.strikes=(u.strikes||0)+1
  const nearby=()=>units.filter(v=>v!==enemy&&v.d!==d&&v.h>0&&Math.abs(v.x-enemy.x)<175)
  const guarded=kind(enemy.i)==='guard'||units.some(v=>v.h>0&&v.d!==d&&kind(v.i)==='aegis')
  const hit=(v,f)=>{const dmg=Math.ceil(u.p*(u.weak>0?.85:1)*f*affinity(i,v.i)*(guarded?.7:1));hurt(log,i,v,dmg);v.hit=.14;return dmg}
  const critical=k==='dash'&&u.strikes===1||k==='hunt'&&enemy.h<=enemy.max/2
  const boost=trait==='crush'&&u.strikes===1?1.2:
   (trait==='pack'&&units.some(w=>w!==u&&w.h>0&&w.d===d&&Math.abs(x-w.x)<120)||
    trait==='mark'&&enemy.h>=enemy.max*.7||trait==='hunt'&&enemy.h<enemy.max*.3||
    trait==='burn'&&enemy.dot>0&&enemy.dotType==='fire')?1.15:1
  const dealt=hit(enemy,(critical?2:1)*boost)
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
  specialize(trait,u,enemy,units,hit,nearby,log)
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
