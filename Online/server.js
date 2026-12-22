const http=require('node:http'),fs=require('node:fs'),crypto=require('node:crypto'),engine=require('./engine')
const {DatabaseSync}=require('node:sqlite')
const db=new DatabaseSync(process.env.DB_PATH||'players.sqlite')
db.exec('PRAGMA journal_mode=WAL; PRAGMA busy_timeout=2000; CREATE TABLE IF NOT EXISTS players (id TEXT PRIMARY KEY, data TEXT)')
const sessions=new Map()
const auth=require('./accounts')(db,sessions)
setInterval(()=>{for(const [k,s] of sessions)if(Date.now()-s.last>1800000)sessions.delete(k)},60000).unref()
http.createServer((req,res)=>{
 res.setHeader('Cache-Control','no-store')
 let url
 try{url=new URL(req.url,'http://game')}catch{res.writeHead(400);return res.end()}
 const p=url.pathname
 if(req.method==='GET'&&/^\/(index\.html|manifest\.webmanifest|sw\.js|combat\.js|data\.js|(?:icon-)?\d+\.png)?$/.test(p)){
  const file='public'+(p==='/'?'/index.html':p)
  if(fs.existsSync(file)){
   res.setHeader('Content-Type',(p.endsWith('.webmanifest')?'application/manifest+json':p.endsWith('.png')?'image/png':p.endsWith('js')?'text/javascript':'text/html')+'; charset=utf-8')
   if(p.endsWith('.png'))res.setHeader('Cache-Control','private, max-age=86400')
   return fs.createReadStream(file).on('error',()=>res.destroy()).pipe(res)
  }
 }
 if(req.method!=='POST'||p!='/play'||req.headers['x-game']!=='leaf'){res.writeHead(404);return res.end()}
 let id=/^[a-f0-9]{64}$/.test(req.headers['x-player'])?req.headers['x-player']:req.headers.cookie?.match(/(?:^|; )leaf=([a-f0-9]{64})(?:;|$)/)?.[1]
 const action=url.searchParams.get('auth')
 if(action)return auth.handle(req,res,action,id).catch(()=>{
  if(!res.headersSent)res.writeHead(500)
  res.end()
 })
 const account=auth.lookup(req)
 if(req.headers['x-session']&&!account){res.writeHead(401);return res.end()}
 if(account)id=account.player
 let s=sessions.get(id)
 if(!s){
  let raw=id&&db.prepare('SELECT data FROM players WHERE id=?').get(id)?.data
  if(!raw&&account){res.writeHead(503);return res.end()}
  if(!raw){
   id=crypto.randomBytes(32).toString('hex')
   res.setHeader('Set-Cookie','leaf='+id+'; Path=/; Max-Age=31536000; HttpOnly; SameSite=Lax')
  }
  const data=raw?JSON.parse(raw):{lv:[],open:0,g:0,out:4}
  s={run:engine(data.save||data,data.save?data:{}),raw}
  sessions.set(id,s)
 }
 s.last=Date.now()
 const result=s.run(url.searchParams.get('a'),Number(url.searchParams.get('v')??NaN))
 // Persist commands and rewards immediately. Checkpoint passive combat twice a second.
 const checkpoint=result.page!=='fight'||url.searchParams.get('a')||!s.saved||s.last-s.saved>=500||s.bonus!==result.bonus
 if(checkpoint){
 const raw=JSON.stringify(result)
 if(s.raw!==raw){db.prepare('INSERT OR REPLACE INTO players VALUES (?,?)').run(id,raw);s.raw=raw}
 s.saved=s.last;s.bonus=result.bonus
 }
 if(!account)res.setHeader('X-Player',id)
 result.username=account?.name||''
 res.setHeader('Content-Type','application/json');if(result.page==='fight'&&req.headers['x-frame']==='1'&&!url.searchParams.get('a')){
  const {blessed,serial,bossSent,next,acc,units,time,mana,home,away,count,bonus,page,stage,cd}=result
  const cooldowns={}
  for(const i of result.save.deck)cooldowns[i]=cd[i]
  return res.end(JSON.stringify({blessed,serial,bossSent,next,acc,units,time,mana,home,away,count,bonus,page,stage,cd:cooldowns,partial:true}))
 }
 res.end(JSON.stringify(result))
}).listen(Number(process.env.PORT||3000),'0.0.0.0')
