const {boss}=require('./public/data')
// Append campaigns with permanent, unique numeric IDs. Times include a UTC offset.
const campaigns=[
 {id:1,title:'별빛 원정 출발 선물',body:'첫 별을 향해 떠나는 원정대를 응원해요!',g:200}
]
const currencies=['g','diamonds','normalTickets']
function configure(raw){
 const list=JSON.parse(raw)
 if(!Array.isArray(list)||new Set(list.map(m=>m.id)).size!==list.length)throw Error('Invalid campaign list')
 for(const m of list){
  if(!Number.isSafeInteger(m.id)||m.id<2||typeof m.title!=='string'||typeof m.body!=='string'
   ||!(Date.parse(m.from)<Date.parse(m.until))
   ||!currencies.some(k=>m[k]>0)
   ||currencies.some(k=>k in m&&(!Number.isSafeInteger(m[k])||m[k]<0||m[k]>1000000)))throw Error('Invalid campaign')
 }
 return list
}
if(process.env.LEAF_MAIL){
 try{campaigns.push(...configure(process.env.LEAF_MAIL))}
 catch{console.error('Invalid LEAF_MAIL settings. Skipping custom campaigns.')}
}
function inbox(save,clock,action,id){
 clock.mail=campaigns.filter(m=>(!m.from||Date.parse(m.from)<=clock.now)&&(!m.until||clock.now<Date.parse(m.until)))
 if(action!=='mail')return
 const m=clock.mail.find(m=>m.id===id)
 if(!m||save.receipts.includes(id))return
 for(const key of currencies)save[key]+=m[key]||0
 save.receipts.push(id)
}
function report(save,b){
 const seconds=Math.ceil(b.time-1e-7),limit=boss(b.stage)>=0?120:90
 const {members,deaths}=b.log
 const rows=Object.values(members).sort((a,b)=>score(b)-score(a)||a.i-b.i)
 const stars=!b.won?0:seconds>limit?1:deaths?2:3
 const best=save.stars[b.stage]=Math.max(save.stars[b.stage]||0,stars)
 return {seconds,limit,stars,best,deaths,rows,mvp:rows.length&&score(rows[0])?rows[0].i:null}
}
function score(r){return r.damage+r.heal+r.taken*.5}
module.exports={inbox,report,configure}
