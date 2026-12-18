const {test}=require('node:test')
const assert=require('node:assert/strict')
const http=require('node:http')
const {randomBytes}=require('node:crypto')
test('Vercel PostgreSQL guest, claim race, account, cold fight resume and logout',{skip:!process.env.TEST_DATABASE_URL},async t=>{
 process.env.DATABASE_URL=process.env.TEST_DATABASE_URL
 let play=require('../api/play')
 const server=http.createServer(async(req,res)=>{
  let data=''
  for await(const c of req)data+=c
  req.body=data&&JSON.parse(data)
  await play(req,res)
 })
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve))
 t.after(()=>server.close())
 const user={name:'t'+randomBytes(6).toString('hex'),password:randomBytes(14).toString('hex')}
 const send=async(query,guest='',session='',payload=user,status=200)=>{
  const r=await fetch('http://127.0.0.1:'+server.address().port+'/api/play?'+query,{method:'POST',headers:{'x-game':'leaf','x-player':guest,'x-session':session,'content-type':'application/json'},body:JSON.stringify(payload)})
  const body=await r.json()
  assert.equal(r.status,status,JSON.stringify(body).slice(0,120))
  return {...body,guest:r.headers.get('x-player')}
 }
 const {guest}=await send('')
 assert.equal(guest.length,64)
 await Promise.all([send('a=checkin',guest),send('a=checkin',guest)])
 assert.equal((await send('',guest)).save.g,200)
 const {key}=await send('auth=register',guest)
 assert.equal((await send('',guest)).save.g,0)
 const other=(await send('auth=login')).key
 assert.equal((await send('','',other)).save.g,200)
 await send('a=deck&v=0','',key)
 await send('a=start','',key)
 await send('a=summon&v=2','',key)
 delete require.cache[require.resolve('../api/play')]
 play=require('../api/play')
 await new Promise(resolve=>setTimeout(resolve,120))
 const b=await send('','',other)
 assert(b.time>=.1&&b.units[0].i===2)
 await send('auth=logout','',key)
 await send('','',key,{},401)
 assert.equal((await send('','',other)).username,user.name)
})
