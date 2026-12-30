// 로컬 서버의 계정 처리와 저장 기록을 확인한다.
const test=require('node:test')
const assert=require('node:assert/strict')
const {DatabaseSync}=require('node:sqlite')
const {Readable}=require('node:stream')
const {randomBytes}=require('node:crypto')

test('guest migration, sign-in, session isolation and revocation',async()=>{
 const db=new DatabaseSync(':memory:')
 db.exec("CREATE TABLE players(id TEXT PRIMARY KEY,data TEXT); INSERT INTO players VALUES('guest','saved')")
 const sessions=new Map([['guest',{}]])
 const auth=require('./accounts')(db,sessions)
 const secret=randomBytes(20).toString('hex')
 async function submit(action,password=secret,token=''){
  const req=Readable.from([JSON.stringify({name:'테스트',password})])
  req.headers={'x-session':token}
  req.socket={remoteAddress:'local'}
  let status,body
  await auth.handle(req,{setHeader(){},writeHead(s){status=s},end(s){body=JSON.parse(s)}},action,'guest')
  return {status,...body}
 }
 const a=await submit('register')
 assert.equal(a.status,200)
 assert(!sessions.has('guest'))
 const lookup=key=>auth.lookup({headers:{'x-session':key}})
 const user=lookup(a.key)
 assert.equal(db.prepare('SELECT data FROM players WHERE id=?').get(user.player).data,'saved')
 assert.equal((await submit('register')).status,409)
 assert.equal((await submit('login',secret+'!')).status,401)
 const b=await submit('login')
 assert.notEqual(a.key,b.key)
 assert.deepEqual(lookup(b.key),user)
 await submit('logout',secret,b.key)
 assert(!lookup(b.key))
 assert.deepEqual(lookup(a.key),user)
 auth.close()
 db.close()
})

test('guest can collect attendance and summon on title but cannot enter adventure',()=>{
 const engine=require('./engine')
 for(const a of ['map','area','deck','start','summon','pause','resume','upgrade','leader']){
  assert.equal(engine.guestAllowed(a),false,a)
 }
 for(const a of ['','title','checkin','free','normal','collect','redeem']){
  assert.equal(engine.guestAllowed(a),true,a)
 }
 const save={open:8,lv:[],g:250}
 const play=engine(save,{page:'fight',stage:0,time:10,home:600,away:0},true)
 const result=play('',0,5000)
 assert.equal(result.page,'title')
 assert.equal(result.save.g,250)
 assert.equal(result.save.open,8)
 assert.equal(result.payout,undefined)
})
