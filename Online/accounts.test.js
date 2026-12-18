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
