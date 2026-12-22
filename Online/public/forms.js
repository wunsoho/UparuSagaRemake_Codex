// Paint the body and hinged appendages once. Coordinates are in a 200-unit square.
const forms=(()=>{
 const cache=new Map()
 // Sample the original coat, excluding outlines, white highlights and transparent pixels.
 function coat(pixels){
  const sum=[0,0,0]
  let total=0
  for(let j=0;j<pixels.length;j+=28){
   if(pixels[j+3]<200)continue
   const r=pixels[j],g=pixels[j+1],b=pixels[j+2]
   const chroma=Math.max(r,g,b)-Math.min(r,g,b)
   if(chroma<28)continue
   for(let k=0;k<3;k++)sum[k]+=pixels[j+k]*chroma
   total+=chroma
  }
  const base=total?sum.map(v=>v/total):[138,106,86]
  const tone=(factor,light)=>'#'+base.map(v=>Math.round(Math.min(255,v*factor+light)).toString(16).padStart(2,'0')).join('')
  return [tone(.34,11),tone(.86,4),tone(.72,70),tone(.22,198)]
 }
 const shapes={
  plume:'M0 0 Q-54 -8 -79 -79 Q-42 -57 -19 -57 Q5 -44 0 0',
  fox:'M0 0 Q-84 16 -75 -70 Q-64 -46 -35 -51 Q-1 -56 0 0',
  leaf:'M0 0 Q-60 7 -73 -66 Q-65 -57 -44 -63 Q6 -62 0 0',
  fin:'M0 0 Q-42 -34 -90 -14 Q-62 -39 -72 -78 Q-12 -76 0 0',
  spike:'M0 0 L-46 -20 L-75 -79 L-22 -56 Z',
  flame:'M0 0 Q-62 4 -66 -37 L-54 -27 Q-76 -61 -54 -85 Q-53 -59 -26 -57 L-32 -69 Q11 -41 0 0'
 }
 function tile(n){
  const t=document.createElement('canvas');t.width=t.height=n
  const ctx=t.getContext('2d');ctx.scale(n/200,n/200);return ctx
 }
 function build(i){
  const g=motion[i].gait
  const shape=/여우|구미호/.test(names[i])||i===4?'fox':
   /swim|breach|slide/.test(g)?'fin':/flight|flutter|glide|soar/.test(g)?'plume':
   /사자|늑대|룡|불/.test(names[i])?'flame':/stomp|heavy|charge|trudge/.test(g)?'spike':
   /stalk|sprint|bound/.test(g)?'fox':'leaf'
  const body=tile(280),fan=tile(220)
  const bounds=i<5?[.51,.55,.54,.55,.52]:null
  const anchor=bounds?.[i]??.57
  // Keep the original portrait intact. Only new accessories use sampled colours.
  drawAnimal(i,111,198,175,body)
  const data=body.getImageData(0,0,280,280),a=data.data
  const p=coat(a)
  function paint(ctx,path,fill,edge=p[0],width=2.4){
   const q=new Path2D(path)
   ctx.fillStyle=fill;ctx.fill(q);ctx.strokeStyle=edge;ctx.lineWidth=width;ctx.lineJoin='round';ctx.stroke(q)
  }
  function gleam(ctx,y1,y2,colors){
   const grad=ctx.createLinearGradient(0,y1,0,y2)
   colors.forEach((v,k)=>grad.addColorStop(k/(colors.length-1),v));return grad
  }
  const ribbon=i===0||/토끼|냥|참새|코기|제비|비글|달마시안|치타|노루|다람쥐/.test(names[i])
  if(ribbon){
   fan.translate(142,113)
   for(const k of [-1,1]){
    fan.save();fan.rotate(k*.29)
    paint(fan,'M0 0 Q-34 21 -64 0 Q-78 -10 -97 -7 L-83 -20 L-91 -35 Q-64 -37 -49 -23 Q-27 -4 0 -20Z',gleam(fan,-34,11,[p[3],p[1],p[0]]))
    paint(fan,'M-78 -34 L-67 -34 L-63 0 L-73 -5Z','#ffda80','#925329',1)
    fan.restore()
   }
  }
  fan.translate(112,114)
  const num=shape==='fox'?3+rank(i)%3:shape==='spike'?3:4
  for(let k=0;!ribbon&&k<num;k++){
   fan.save()
   fan.rotate(-1.14+k*1.41/(num-1))
   const length=.64+.27*k/(num-1)+.07*Math.sin(i*7+k)
   fan.scale(length,length)
   paint(fan,shapes[shape],gleam(fan,-75,0,[p[3],p[2],p[1],p[0]]))
   paint(fan,'M-4 -5 Q-44 -21 -61 -55 Q-45 -39 -35 -40 Q-33 -28 -4 -5',p[3]+'ac',p[3],1)
   fan.restore()
  }
  const gold=gleam(body,6,49,['#fffacf','#ffca52','#a24a1c','#fff19e'])
  // Seat the crest on the opaque head rather than on the atlas boundary.
  const center=Math.round(anchor*280)
  let top=30
  for(;top<109;top++){
   let opaque=0
   for(let x=center-16;x<=center+16;x++)if(a[4*(top*280+x)+3]>190)opaque++
   if(opaque>=22)break
  }
  body.translate(anchor*200,Math.max(0,top/1.4-30))
  if(/치타|달마시안|코기|비글|제비/.test(names[i])){
   // Swept feather clasp sits behind the ear, clear of existing eyewear.
   body.translate(-37,53)
   for(let k=0;k<3;k++){
    body.save();body.rotate(.35*k)
    paint(body,'M0 0 Q-25 10 -48 -9 Q-29 -6 -20 -12 Q-8 -13 0 0',gleam(body,-12,4,['#fff5cd','#ffc76d','#894728']),'#713520',1.5)
    body.restore()
   }
   paint(body,'M-8 0 L0 -11 L8 0 L0 10Z',p[1],'#ffe096',3)
   return {body:body.canvas,fan:fan.canvas}
  }
  if(ribbon||i===3||/꽃|나비|솜이/.test(names[i])){
   body.translate(-27,36)
   for(let j=0;j<6;j++){
    body.rotate(Math.PI/3)
    paint(body,'M0 1 C-27 -19 0 -36 6 -22 Q12 -10 0 1',gleam(body,-26,0,['#fffcee',p[2],p[1]]),p[0],1.3)
   }
   body.fillStyle=gleam(body,-9,9,['#fff9d3','#ffce4b','#c47121'])
   body.beginPath();body.arc(0,0,9,0,Math.PI*2);body.fill()
   return {body:body.canvas,fan:fan.canvas}
  }
  if(i===1||/페럿|라쿤|수달|햄스터|탐정/.test(names[i])){
   body.translate(0,38);body.rotate(-.14)
   paint(body,'M-48 0 Q0 -23 48 0 L46 11 Q0 -4 -46 11Z','#633324','#341e21')
   for(const d of [-1,1]){
    body.save();body.translate(d*19,0)
    for(const [r,col] of [[19,'#582d20'],[17,gleam(body,-18,18,['#ffefb6','#ba6926','#ffe789'])],[13,gleam(body,-13,13,['#162133','#38485a','#d9ecf4'])]]){
     body.fillStyle=col;body.beginPath();body.arc(0,0,r,0,Math.PI*2);body.fill()
    }
    paint(body,'M-10 0 Q-9 -10 1 -10 L-7 2Z','#fff9','#fff9',1)
    body.restore()
   }
   return {body:body.canvas,fan:fan.canvas}
  }
  const head=/사슴|순록|기린|염소|송아지/.test(names[i])?0:/룡|용|늑대|사자|곰/.test(names[i])||i===2?1:2+i%3
  for(const side of [-1,1]){
   body.save();body.scale(side,1)
   const path=[
    'M8 40 Q30 28 31 6 L36 23 L49 9 Q46 28 33 32 L48 30 Q39 43 8 45Z',
    'M9 43 Q36 30 44 4 Q49 32 28 46Z',
    'M4 41 Q9 16 41 13 Q30 42 4 41Z',
    'M4 42 L13 14 L20 28 L35 12 L27 42Z',
    'M4 43 L34 13 L31 27 L45 24 L26 42Z'
   ][head]
   paint(body,path,gold,'#713a29',2)
   paint(body,'M9 40 L27 31 L22 39Z',p[2],p[0],1)
   body.restore()
  }
  paint(body,'M0 5 L16 31 L0 48 L-16 31Z',gold,'#723521')
  paint(body,'M0 14 L10 30 L0 40 L-10 30Z',gleam(body,14,40,[p[3],p[1],p[0],p[2]]),p[0],1)
  paint(body,'M0 16 L0 29 L-8 30Z','#fff9',p[3],.7)
  return {body:body.canvas,fan:fan.canvas,shape}
 }
 function draw(ctx,i,x,y,s,part='both',phase=0){
  if(!cache.has(i)){
   if(cache.size>=32)cache.delete(cache.keys().next().value)
   cache.set(i,build(i))
  }
  const art=cache.get(i)
  if(part!=='body'){
   ctx.save();ctx.translate(x-s*.13,y-s*.37)
   ctx.rotate(phase);ctx.drawImage(art.fan,-s*.56,-s*.57,s,s);ctx.restore()
  }
  if(part!=='fan')ctx.drawImage(art.body,x-s/2,y-s,s,s)
 }
 // A separate near wing pivots at the shoulder, independently of the flight path.
 const wings=new Map()
 function wing(ctx,i,x,y,s,d,beat,attack){
  const gait=motion[i].gait
  if(!['soar','flight','flutter','glide'].includes(gait))return
  if(!wings.has(i)){
   const a=tile(128),sample=tile(40)
   drawAnimal(i,100,200,200,sample)
   const p=coat(sample.getImageData(0,0,40,40).data)
   a.translate(183,161)
   for(let k=0;k<4;k++){
    a.save();a.rotate(-.36+k*.25)
    const length=1.24+k*.19
    a.scale(length,1.32)
    const grad=a.createLinearGradient(0,0,-70,-46)
    grad.addColorStop(0,p[0]);grad.addColorStop(.4,p[1]);grad.addColorStop(.8,p[2]);grad.addColorStop(1,p[3])
    a.fillStyle=grad;a.strokeStyle=p[0];a.lineWidth=1.5
    const feather=new Path2D('M0 0 Q-14 3 -43 -13 Q-68 -26 -78 -60 Q-53 -40 -31 -37 Q0 -34 0 0Z')
    a.fill(feather);a.stroke(feather)
    a.strokeStyle=p[3];a.beginPath();a.moveTo(-14,-12);a.quadraticCurveTo(-48,-23,-67,-46);a.stroke()
    a.restore()
   }
   wings.set(i,a.canvas)
  }
  const flap=gait==='flutter'?1.7:gait==='glide'?.42:.85
  ctx.save();ctx.translate(x-d*s*.08,y-s*.43);ctx.scale(d,1)
  ctx.rotate((gait==='glide'?.16:.51)*Math.sin(beat*flap)-.47*attack)
  ctx.drawImage(wings.get(i),-s*.55,-s*.483,s*.6,s*.6);ctx.restore()
 }
 return {draw,wing}
})()
