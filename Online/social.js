// 프로필과 친구 관계를 관리한다. 공개 친구 코드와 로그인용 세션 키는 별개다.
const {randomBytes}=require('node:crypto')
const {accountLevel}=require('./public/data')
const schema=`
 CREATE TABLE IF NOT EXISTS leaf_profiles(player text primary key,code text unique not null,nick text not null,hero integer not null);
 CREATE TABLE IF NOT EXISTS leaf_links(lo text,hi text,sender text,accepted integer not null,primary key(lo,hi));
 CREATE INDEX IF NOT EXISTS leaf_links_hi ON leaf_links(hi);`

// The public identifier is random and unrelated to login or session credentials.
async function social(query,id,save,action,input='',hero,target){
 const code=randomBytes(5).toString('hex').toUpperCase()
 await query('INSERT INTO leaf_profiles VALUES(?,?,?,?) ON CONFLICT(player) DO NOTHING',id,code,'원정대원'+code.slice(-4),save.leader??save.owned[0])
 const me=(await query('SELECT code,nick,hero FROM leaf_profiles WHERE player=?',id))[0]
 let message=''
 if(action==='profile'){
  const nick=input.trim().normalize('NFC')
  if(!/^[가-힣a-zA-Z0-9_]{2,12}$/.test(nick)||!save.owned.includes(hero))message='닉네임은 한글, 영문, 숫자, 밑줄 2~12자로 입력하세요.'
  else{
   await query('UPDATE leaf_profiles SET nick=?,hero=? WHERE player=?',nick,hero,id)
   Object.assign(me,{nick,hero});message='프로필을 저장했어요.'
  }
 }
 if(['invite','accept','remove'].includes(action)){
  const other=input.trim().toUpperCase()
  // 어느 쪽에서 친구를 신청하든 같은 두 코드를 같은 순서로 저장해 한 관계를 한 행으로 관리한다.
  const [lo,hi]=[other,me.code].sort()
  if(!/^[0-9A-F]{10}$/.test(other)||other===me.code)message='다른 원정대원의 친구 코드를 확인하세요.'
  else if(action==='invite'){
   if(!(await query('SELECT code FROM leaf_profiles WHERE code=?',other)).length)message='친구 코드를 찾지 못했어요.'
   else if((await query('SELECT lo FROM leaf_links WHERE lo=? OR hi=?',me.code,me.code)).length>=50)message='친구와 대기 요청은 최대 50개예요.'
   else await query('INSERT INTO leaf_links VALUES(?,?,?,0) ON CONFLICT(lo,hi) DO NOTHING',lo,hi,me.code)
  }else if(action==='accept')await query('UPDATE leaf_links SET accepted=1 WHERE lo=? AND hi=? AND sender=?',lo,hi,other)
  else await query('DELETE FROM leaf_links WHERE lo=? AND hi=?',lo,hi)
 }
 const rows=await query(`SELECT p.code,p.nick,p.hero,l.accepted,l.sender,PLAYER_SAVE AS snapshot
 FROM leaf_links l JOIN leaf_profiles p ON p.code=CASE WHEN l.lo=? THEN l.hi ELSE l.lo END
 JOIN PLAYER_TABLE b ON b.id=p.player WHERE (l.lo=? OR l.hi=?) ${target?"AND l.accepted=1 AND p.code=?":""} ORDER BY l.accepted DESC,p.code`,me.code,me.code,me.code,...(target?[target]:[]))
 const friends=rows.map(({snapshot,accepted,sender,...p})=>{
  const state=typeof snapshot==='string'?JSON.parse(snapshot):snapshot
  const s=state.save||state
  if(!s.owned.includes(p.hero))return null
  return {...p,level:s.lv[p.hero]||0,account:accountLevel(s),status:accepted?'friend':sender===me.code?'sent':'received'}
 }).filter(Boolean)
 return {me,message,friends}
}
// 아래 두 함수가 SQLite와 PostgreSQL의 쿼리 문법과 저장 형식 차이를 흡수한다.
function sqlite(db){
 return (sql,...args)=>{
  const stmt=db.prepare(sql.replace('PLAYER_SAVE','b.data').replace('PLAYER_TABLE','players'))
  return sql.startsWith('SELECT')?stmt.all(...args):stmt.run(...args)
 }
}
function postgres(client){
 return async(sql,...args)=>{
  let n=0
  return (await client.query(sql.replace('PLAYER_SAVE','b.state').replace('PLAYER_TABLE','leaf_players').replace(/\?/g,()=>'$'+(++n)),args)).rows
 }
}
module.exports={schema,social,sqlite,postgres}
