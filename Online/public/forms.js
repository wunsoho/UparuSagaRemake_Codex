// Cache the separate wing layer for flight animation.
const forms=(()=>{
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
 function tile(n){
  const t=document.createElement('canvas');t.width=t.height=n
  const ctx=t.getContext('2d');ctx.scale(n/200,n/200);return ctx
 }
 // A separate near wing pivots at the shoulder, independently of the flight path.
 const wings=new Map()
 function wing(ctx,i,x,y,s,d,beat,attack){
  const gait=motion[i].gait
  if(!['soar','flight','flutter','glide'].includes(gait))return
  if(!wings.has(i)){
   const a=tile(128),sample=tile(40)
   animal(i,100,200,200,sample)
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
 return {wing}
})()
