// 로컬 SQLite용 가입·로그인·세션 관리. Vercel용 인증 로직은 api/play.js의 auth에 있다.
const crypto=require('node:crypto')
const scrypt=require('node:util').promisify(crypto.scrypt)
const random=()=>crypto.randomBytes(32).toString('hex')
const digest=value=>crypto.createHash('sha256').update(value).digest('hex')
const derive=(password,salt)=>scrypt(password,salt,64,{N:131072,r:8,p:1,maxmem:192*1024*1024})
module.exports=function accounts(db,sessions){
 db.exec(`CREATE TABLE IF NOT EXISTS accounts(
  name TEXT PRIMARY KEY,salt TEXT,hash BLOB,player TEXT UNIQUE);
 CREATE TABLE IF NOT EXISTS logins(
  digest TEXT PRIMARY KEY,name TEXT,expires INTEGER);`)
 const limits=new Map()
 let busy=0
 // 요청의 세션 키를 해시로 조회해 로그인 계정과 게임 저장 기록을 연결한다.
 function lookup(req){
  const key=req.headers['x-session']
  if(!key||!/^[0-9a-f]{64}$/.test(key))return
  return db.prepare('SELECT accounts.name,player FROM logins JOIN accounts USING(name) WHERE digest=? AND expires>?').get(digest(key),Date.now())
 }
 // 반복 시도 제한은 비밀번호 검증처럼 비용이 큰 작업보다 먼저 확인한다.
 function limited(key,max){
  const now=Date.now()
  let entry=limits.get(key)
  if(!entry||entry.until<now)limits.set(key,entry={until:now+60000,hits:0})
  return ++entry.hits>max
 }
 const cleanup=setInterval(()=>{
  for(const [k,e] of limits)if(e.until<Date.now())limits.delete(k)
  db.prepare('DELETE FROM logins WHERE expires<=?').run(Date.now())
 },60000).unref()
 async function handle(req,res,action,guest){
  function reply(status,error,data={}){
   res.writeHead(status,{'Content-Type':'application/json'})
   res.end(JSON.stringify({error,...data}))
  }
  if(action==='logout'){
   db.prepare('DELETE FROM logins WHERE digest=?').run(digest(req.headers['x-session']||''))
   return reply(200)
  }
  if(!['register','login'].includes(action)||lookup(req))return reply(400,'계정 상태를 확인해 주세요.')
  if(busy>=2||limited(req.socket.remoteAddress,40))return reply(429,'잠시 후 다시 시도해 주세요.')
  let input
  try{
   let body=''
   req.setEncoding('utf8')
   for await(const chunk of req){
    body+=chunk
    if(body.length>2048)return reply(413,'입력 길이를 확인해 주세요.')
   }
   input=JSON.parse(body)
  }catch{return reply(400,'잘못된 요청입니다.')}
  const name=typeof input?.name==='string'?input.name.trim().normalize('NFC').toLowerCase():''
  const pw=input?.password
  if(!/^[가-힣a-z0-9_]{3,16}$/.test(name))return reply(400,'아이디는 한글, 영문, 숫자, 밑줄 3~16자입니다.')
  if(typeof pw!=='string'||pw.length<10||pw.length>128)return reply(400,'비밀번호는 10~128자로 입력하세요.')
  if(busy>=2||limited('id:'+name,8))return reply(429,'1분 후 다시 시도해 주세요.')
  const account=db.prepare('SELECT * FROM accounts WHERE name=?').get(name)
  const salt=account?.salt||random()
  let hash
  busy++
  try{hash=await derive(pw,salt)}finally{busy--}
  if(action==='login'&&(!account||!crypto.timingSafeEqual(hash,account.hash)))
   return reply(401,'아이디 또는 비밀번호가 일치하지 않습니다.')
  const key=random()
  db.exec('BEGIN IMMEDIATE')
  try{
   if(action==='register'){
    if(db.prepare('SELECT 1 FROM accounts WHERE name=?').get(name)){
     db.exec('ROLLBACK');return reply(409,'이미 사용 중인 아이디입니다.')
    }
    const player='account:'+random()
    const moved=db.prepare('UPDATE players SET id=? WHERE id=?').run(player,guest||'')
    if(!moved.changes){db.exec('ROLLBACK');return reply(409,'게스트 기록을 불러온 뒤 다시 시도하세요.')}
    db.prepare('INSERT INTO accounts VALUES (?,?,?,?)').run(name,salt,hash,player)
   }
   db.prepare('INSERT INTO logins VALUES (?,?,?)').run(digest(key),name,Date.now()+30*86400000)
   db.exec('COMMIT')
  }catch(e){db.exec('ROLLBACK');throw e}
  if(action==='register'){
   sessions.delete(guest)
   res.setHeader('Set-Cookie','leaf=; Max-Age=0; Path=/; HttpOnly; SameSite=Lax')
  }
  reply(200,null,{key,name})
 }
 return {lookup,handle,close:()=>clearInterval(cleanup)}
}
