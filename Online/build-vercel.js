const fs=require('node:fs')
const backend=new URL(process.env.GAME_SERVER_URL)
if(backend.protocol!=='https:'||backend.pathname!=='/'||backend.username||backend.password||backend.search||backend.hash)
 throw Error('GAME_SERVER_URL must be an HTTPS origin')
const out='.vercel/output'
fs.mkdirSync(out,{recursive:true})
fs.cpSync('public',out+'/static',{recursive:true})
fs.writeFileSync(out+'/config.json',JSON.stringify({
 version:3,
 routes:[
  {src:'^/play$',dest:backend.origin+'/play'},
  {src:'^/$',dest:'/index.html'},
  {handle:'filesystem'}
 ]
}))
