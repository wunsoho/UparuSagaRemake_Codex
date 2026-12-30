// 운영 서버 진입점. 루트 vercel.json이 브라우저의 /play 요청을 이 함수로 보낸다.
// 게임 규칙은 Online/engine.js에 두고 여기서는 사용자 확인과 PostgreSQL 저장을 맡는다.
// Stateless Vercel endpoint. Only the database holds durable player state.
const {Pool}=require('pg')
const crypto=require('node:crypto')
const scrypt=require('node:util').promisify(crypto.scrypt)
const engine=require('../Online/engine')
const network=require('../Online/social')
const random=()=>crypto.randomBytes(32).toString('hex')
const digest=s=>crypto.createHash('sha256').update(s).digest('hex')
let pool,initialized
// 같은 Vercel 인스턴스에서 연결 풀과 테이블 준비 작업을 재사용한다. 초기화 실패 시 다음 요청에서 재시도한다.
async function database(){
 const connectionString=process.env.DATABASE_URL||process.env.POSTGRES_URL
 if(!connectionString)throw Error('Database not connected')
 pool??=new Pool({connectionString,max:3,allowExitOnIdle:true,idleTimeoutMillis:5000,connectionTimeoutMillis:6000})
 if(!initialized)initialized=pool.query(`
  ${network.schema}
  CREATE TABLE IF NOT EXISTS leaf_players(id text primary key,state jsonb not null,stamp bigint not null);
  CREATE TABLE IF NOT EXISTS leaf_accounts(name text primary key,salt text not null,hash bytea not null,player text unique references leaf_players);
  CREATE TABLE IF NOT EXISTS leaf_sessions(digest text primary key,name text references leaf_accounts,expires bigint not null);
  CREATE TABLE IF NOT EXISTS leaf_limits(key text primary key,hits int not null,expires bigint not null)
 `).catch(e=>{initialized=null;throw e})
 await initialized
 return pool
}
// 한 요청에 필요한 읽기와 쓰기를 같은 DB 연결에서 처리한다. 예외가 나면 변경을 되돌린다.
async function transaction(db,fn){
 const client=await db.connect()
 try{
  await client.query('BEGIN')
  const result=await fn(client)
  await client.query('COMMIT')
  return result
 }catch(e){
  await client.query('ROLLBACK').catch(()=>{})
  throw e
 }finally{client.release()}
}
async function limited(db,key,limit){
 const {rows}=await db.query(`INSERT INTO leaf_limits VALUES($1,1,$2+60000::bigint)
 ON CONFLICT(key) DO UPDATE SET hits=CASE WHEN leaf_limits.expires<$2 THEN 1 ELSE leaf_limits.hits+1 END,
 expires=CASE WHEN leaf_limits.expires<$2 THEN EXCLUDED.expires ELSE leaf_limits.expires END RETURNING hits`,[digest(key),Date.now()])
 return rows[0].hits>limit
}
// 계정 요청은 게임 명령과 별개다. 가입 시 게스트 기록을 계정으로 옮기고 세션 키의 해시만 DB에 남긴다.
async function auth(db,req,action,guest,session){
 if(action==='logout'){
  await db.query('DELETE FROM leaf_sessions WHERE digest=$1',[digest(session)])
  return [200,{}]
 }
 if(session||!['register','login'].includes(action))return [400,{error:'계정 상태를 확인해 주세요.'}]
 const body=typeof req.body==='string'?JSON.parse(req.body):req.body
 const name=typeof body?.name==='string'?body.name.trim().normalize('NFC').toLowerCase():''
 const pw=body?.password
 if(!/^[가-힣a-z0-9_]{3,16}$/.test(name)||typeof pw!=='string'||pw.length<10||pw.length>128)
  return [400,{error:'아이디는 3~16자, 비밀번호는 10~128자로 입력하세요.'}]
 const ip=req.headers['x-vercel-forwarded-for']||req.headers['x-forwarded-for']||req.socket.remoteAddress
 if(await limited(db,'ip:'+ip,40)||await limited(db,'name:'+name,8))return [429,{error:'1분 뒤 다시 시도하세요.'}]
 const account=(await db.query('SELECT salt,hash FROM leaf_accounts WHERE name=$1',[name])).rows[0]
 const salt=account?.salt||random()
 const hash=await scrypt(pw,salt,64,{N:131072,r:8,p:1,maxmem:192*1024*1024})
 if(action==='login'&&(!account||!crypto.timingSafeEqual(hash,account.hash)))
  return [401,{error:'아이디 또는 비밀번호를 확인하세요.'}]
 const key=random()
 return transaction(db,async client=>{
  if(action==='register'){
   if(account)return [409,{error:'이미 사용 중인 아이디입니다.'}]
   const player='account:'+random()
   const moved=await client.query('UPDATE leaf_players SET id=$1 WHERE id=$2',[player,guest])
   if(!moved.rowCount)return [409,{error:'게스트 기록을 다시 불러오세요.'}]
   await client.query('INSERT INTO leaf_accounts VALUES($1,$2,$3,$4)',[name,salt,hash,player])
  }
  await client.query('DELETE FROM leaf_sessions WHERE expires<$1',[Date.now()])
  await client.query('DELETE FROM leaf_limits WHERE expires<$1',[Date.now()])
  await client.query('INSERT INTO leaf_sessions VALUES($1,$2,$3)',[digest(key),name,Date.now()+2592000000])
  return [200,{key,name}]
 })
}
module.exports=async function play(req,res){
 res.setHeader('Cache-Control','private, no-store')
 res.setHeader('Content-Type','application/json')
 const reply=(status,data)=>{res.statusCode=status;res.end(JSON.stringify(data))}
 if(req.method!=='POST'||req.headers['x-game']!=='leaf')return reply(404,{})
 try{
  const db=await database()
  const params=new URL(req.url,'https://game.local').searchParams
  const token=req.headers['x-player']||''
  const guest=/^[a-f0-9]{64}$/.test(token)?token:''
  const session=req.headers['x-session']||''
  if(params.has('auth'))return reply(...await auth(db,req,params.get('auth'),guest,session))
  // a는 명령 이름, v는 명령에 따라 달라지는 숫자다. 예를 들어 summon은 캐릭터 ID, deck은 스테이지 번호를 받는다.
  const action=params.get('a')||''
  const value=Number(params.get('v')??NaN)
  const response=await transaction(db,async client=>{
   let id=guest,username=''
   if(session){
    const account=(await client.query('SELECT player,name FROM leaf_sessions JOIN leaf_accounts USING(name) WHERE digest=$1 AND expires>$2',[digest(session),Date.now()])).rows[0]
    if(!account)return [401,{}]
    id=account.player;username=account.name
   }
   if(!username&&!engine.guestAllowed(action))return [403,{error:'로그인이 필요합니다.'}]
   // 같은 플레이어의 요청이 겹쳐도 두 요청이 같은 잔액을 읽고 각각 쓰지 않도록 저장 행을 잠근다.
   const row=id&&(await client.query('SELECT state,stamp FROM leaf_players WHERE id=$1 FOR UPDATE',[id])).rows[0]
   if(!row&&session)throw Error('Missing player')
   if(!row)id=random()
   const now=Date.now(),state=row?.state||{}
   const socialAction=params.get('social'),target=params.get('friend')||''
   let ally
   // 지원 영웅은 클라이언트가 보낸 능력치를 쓰지 않고, 친구 코드로 실제 친구 관계와 저장 정보를 조회한다.
   if(socialAction||action==='start'&&target){
    if(!username)return [403,{error:'로그인이 필요합니다.'}]
    const data=await network.social(network.postgres(client),id,state.save,socialAction,decodeURIComponent(req.headers['x-input']||''),value,socialAction?null:target)
    if(socialAction)return [200,data]
    ally=data.friends.find(f=>f.code===target&&f.status==='friend')
    if(!ally)return [200,{...state,username,notice:'친구 지원을 다시 선택해 주세요.'}]
   }
   // 서버 함수는 요청마다 엔진을 새로 만든다. 이전 저장 시각부터 지난 밀리초를 넘겨 전투를 이어 간다.
   const elapsed=row?Math.max(0,now-Number(row.stamp)):0
   const migrating=!!state.save?.evolved
   const result=engine(state.save||{open:0,g:0,lv:[],out:4},state,!username)(action,value,elapsed,ally)
   if(!row)await client.query('INSERT INTO leaf_players VALUES($1,$2,$3)',[id,result,now])
   else if(migrating||action||state.page==='fight')await client.query('UPDATE leaf_players SET state=$1,stamp=$2 WHERE id=$3',[result,now,id])
   if(!session)res.setHeader('X-Player',id)
   // 전투 중 조회만 하는 요청은 큰 저장 데이터와 통계를 생략한다. index.html의 sync가 partial 응답을 합친다.
   if(!action&&result.page==='fight'&&req.headers['x-frame']==='1'){
    const {save,clock,payout,region,notice,log,...frame}=result
    frame.cd=Object.fromEntries(save.deck.map(i=>[i,result.cd[i]]))
    return [200,{...frame,partial:true}]
   }
   return [200,{...result,username}]
  })
  reply(...response)
 }catch(e){
  if(e.code==='23505')return reply(409,{error:'이미 사용 중인 아이디입니다.'})
  console.error('Game request failed',e.code||e.name)
  reply(503,{error:'게임 서버와 데이터베이스 연결을 확인하세요.'})
 }
}
