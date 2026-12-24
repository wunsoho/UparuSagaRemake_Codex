// Species, neck pivot in hundredths of sprite width/height, dominant action.
// One entry per catalogue ID. q quadruped, b biped, h hopper, w wings,
// f swimmer, s serpentine, t shell, c claws, l long neck, v fan tail.
const forms=(()=>{
 const rigs=`
 h6145kick w5949peck b5550slam w5953sing v6147snap b5850swipe q6050snap b5847jab b5549aim h5846sing
 q6348roar q6743pounce w6648dive b5748jab t6452hide b5746swipe q6649pounce w5850chant b5750slam l6542rear
 w6750dive s6646coil w6742coil v6749fan l6643rear w6847rise s6542coil w6648breath q6647pounce l6442rear
 b6249jab v6746fan t6148roll b5948slam f5650flip t6053hide q6748snap v6647fan q6650pounce v6647sing
 l6147ram b6049slam q6051ram w5946rear l6248kick l6345peck w6148dive w6148sing v6347fan w6745rise
 h6046leap s6549lash s5547coil t6248hide c5552pinch f6049flip f6846dive c5748chant f6649breath f6749snap
 b6048hide h5944kick b5948sing b5748jab l6640rear q5952slam q6653ram q6253snap q5952ram q6047roar
 l6146kick l6542rear l6043chant q6551ram l6242leap q6547pounce q6644swipe q6645pounce q6447snap b5848aim
 l6540rear w6146peck w6047dive l6441peck w6548dive s6649snap s6246lash s5950coil c6050pinch c6650ram
 f6048flip f6747dive f6647ram t6152slam c6252pinch w6249rise q6446roar q6547pounce l6446rear w6545sing
 w6348rise q6647howl t6354hide f6547flip v6245swipe w6646peck b6348slam h5944leap f6549flip w6650dive
 v6647fan h6148leap q6448snap s6651lash b5949aim l6642rear v6446swipe w6647rise b6048roar h6145kick
 f6549breath w6348roll v6344fan h5948slam q6447snap s6549lash b5749chant l6543rear v6246pounce w6647dive
 b5948ram h6246leap f6248roll w6646rise v6747fan h6046kick q6246pounce s6649coil w6546dive l6444rear
 v6148swipe w6447peck b5948slam h5845kick f6246coil w6547rise v6448fan h6248leap q6646howl s6550breath
 b5847jab l6642rear v6246sing w6646dive b6050ram h6144kick f6649flip w6646chant v6747fan h5947slam
 q6547snap s6647coil t5948roll l6342ram v6346swipe w6445dive b6249roar h6045leap f6250snap c6247pinch
 v6547fan h5949hide q6647howl w6645breath b5947aim l6343rear v6246pounce w6547rise b5949slam h6146kick
 f6049chant w6547rise v6648fan h6047sing q6546ram q6348roar b5946jab l6542rear v6147swipe w6746rise
 b5949slam h6044leap f6648flip w6746chant v6548fan t6249hide q6748howl s6647coil b6346dive l6444rear`.trim().split(/\s+/).map(token=>{
  const [,type,x,y,move]=token.match(/^(.)(\d\d)(\d\d)(\w+)$/)
  return {type,x:+x/100,y:+y/100,move}
 })
 const counts=[8,12,20,12,7,10] // idle, attack, cast, travel, hurt, fall
 const closeups=[24,26,46]
 const samples=(n,mode)=>n===288&&closeups[mode]||counts[mode]
 const tau=Math.PI*2
 const ability=typeof module==='undefined'?kind:require('./data').kind
 const clamp=x=>Math.max(0,Math.min(1,x))
 const smooth=x=>{x=clamp(x);return x*x*(3-2*x)}
 // Basic attacks follow anatomy and equipment, independently of active skills.
 // Each row corresponds to ten catalogue IDs.
 const attacks=`
 spring spit pound sing flick rake bite lob bow puff
 maul bite stoop hook bash bow flick cast pound horn
 gust jet cast sweep horn gust spit maul rake horn
 nibble lob curl bash lob dig rake puff bite puff
 butt bash butt stoop sling peck spit sing fan gust
 tongue sling spit curl clamp bash sing jet jet bite
 lob hook pound staff lance stomp butt spit rush bash
 kick puff puff lance spring rush cast maul bite jab
 jet lance sing gust stoop bite spit spit lance butt
 jet leap lance bash clamp stoop puff spit horn gust
 gust cast lob sing rake flick pound lob jet lance
 leap spit rush sweep lob horn bite gust hook lob
 jet curl cast puff bite sling nibble butt flick lance
 maul kick curl gust spit lance jab leap lob butt
 cast gust bash lob jet cast flick sweep maul spit
 puff horn rake lance stomp puff jet fan sweep tongue
 bash bite lance flick rake gust lob cast bite clamp
 leap spit spit stoop cast butt rush gust lob lob
 jet flick cast sing spit puff nibble horn cast gust
 lob spring jet gust puff spit maul jet lance horn`.trim().split(/\s+/)
 const heavyBlows=new Set(['pound','bash','butt','stomp','curl','dig'])
 const shots=new Set(['spit','sing','flick','lob','bow','puff','cast','horn','gust','jet','sling','lance'])
 function attack(i){
  const style=attacks[i]
  return {style,shot:shots.has(style),heavy:heavyBlows.has(style)}
 }
 function basicPose(i,p){
  const {style,heavy}=attack(i)
  const rhythm=rigs[i].x-.6
  const wind=(heavy?.32:.23)+rhythm*.48
  const load=smooth(p/wind)*(1-smooth((p-wind)/(.47-wind)))
  const hit=smooth((p-wind)/(.5-wind))*(1-smooth((p-.54)/(heavy?.38:.28)))
  const follow=smooth((p-.51)/.17)*(1-smooth((p-.68)/.32))
  const sweep=hit-load*.72,cycle=Math.sin(tau*p)*Math.sin(Math.PI*p)
  const leap=(a,b)=>Math.sin(Math.PI*clamp((p-a)/(b-a)))
  const reach=.88+rigs[i].y*.32
  let nod=0,neck=0,paw=0,stride=0,flap=0,tail=0,spread=0,bend=0
  let lift=0,turn=0,dx=0,compression=0
  switch(style){
   case 'spring': lift=.29*leap(.19,.71);turn=-.32*hit;stride=.16*hit;paw=.12*sweep;compression=.17*(load+follow);break
   case 'kick': turn=-.37*sweep;stride=.18*hit;paw=.14*load;lift=.13*leap(.29,.65);break
   case 'pound':lift=.17*load;turn=.38*sweep;paw=.19*load;compression=.2*hit;break
   case 'stomp':lift=.12*leap(.14,.51);paw=.16*load;compression=.24*hit;nod=.22*hit;break
   case 'bash':turn=-.16*load;compression=.12*(load+hit);nod=.21*hit;stride=.08*sweep;break
   case 'butt':nod=.34*load-.24*follow;neck=.08*sweep;turn=.22*load-.19*hit;break
   case 'curl':turn=tau*smooth(p);compression=.16*load;lift=.16*leap(.17,.72);break
   case 'dig':compression=.32*load;lift=.18*leap(.34,.74);turn=.4*(load-hit);paw=.12*hit;break
   case 'rake':paw=.19*load;stride=.16*sweep;turn=.28*sweep;tail=.32*cycle;break
   case 'maul':compression=.2*load;lift=.16*leap(.3,.61);paw=.12*hit;turn=.25*hit;nod=.2*follow;break
   case 'hook':turn=-.32*sweep;paw=.18*hit;stride=.15*sweep;lift=.09*hit;break
   case 'staff':turn=.35*cycle;paw=.17*load;stride=.18*hit;break
   case 'jab':stride=.15*(sweep-follow*.6);paw=.09*hit;turn=.17*sweep;break
   case 'bite':nod=.35*sweep;neck=.12*sweep;compression=.09*load;turn=-.17*follow;break
   case 'nibble':nod=.19*Math.sin(5*Math.PI*p)*leap(.26,.78);neck=.08*hit;lift=.055*hit;break
   case 'tongue':compression=.16*load;neck=.12*sweep;nod=-.21*load;break
   case 'clamp':stride=.19*(load-hit);paw=.11*hit;turn=.17*cycle;break
   case 'fan':spread=.4*load;flap=.51*sweep;turn=.22*cycle;lift=.09*hit;break
   case 'sweep':tail=.49*sweep;spread=.19*load;turn=.29*cycle;bend=.043*hit;break
   case 'stoop':lift=.34*leap(0,.53)+.11*follow;flap=.52*(load-hit+follow);turn=.48*sweep;break
   case 'peck':neck=.1*sweep;nod=.41*sweep;turn=.27*hit;flap=.24*load;break
   case 'rush':stride=.12*Math.sin(3*tau*p)*hit;compression=.13*load;turn=.13*sweep;tail=.27*cycle;break
   case 'leap':lift=.23*leap(.15,.73);turn=.4*sweep;tail=.34*cycle;bend=.05*hit;break
   case 'lob':paw=.18*load;turn=.36*sweep;stride=.13*hit;lift=.09*leap(.14,.6);break
   case 'bow':stride=.17*load;paw=.1*load;turn=.18*(load-hit);dx=-.095*hit;break
   case 'gust':lift=.19*leap(.07,.73);flap=.63*(load-hit+.4*follow);turn=.21*sweep;break
   case 'flick':spread=.28*load;tail=.4*(load-hit);turn=.26*cycle;flap=.38*hit;break
   case 'jet':bend=.06*sweep;tail=-.33*sweep;turn=-.25*load;dx=-.13*hit;break
   case 'cast':lift=.13*leap(.05,.88);paw=.12*load;nod=.27*sweep;spread=.2*load;break
   case 'horn':turn=-.24*load+.13*hit;neck=.09*sweep;paw=.12*load;break
   case 'puff':compression=.17*load;spread=.24*hit;lift=.08*hit;dx=-.08*hit;break
   case 'sing':nod=-.33*load;neck=-.09*load;lift=.095*leap(.13,.86);flap=.21*cycle;break
   case 'spit':neck=.12*sweep;nod=.22*sweep;dx=-.088*hit;compression=.11*load;break
   case 'sling':turn=.28*cycle;tail=.48*sweep;bend=.055*hit;break
   case 'lance':turn=.16*sweep;neck=.085*hit;stride=.12*hit;dx=.14*sweep;break
  }
  if(!shots.has(style))dx+=.125*sweep-.036*follow
  tail+=.08*follow;nod+=.055*follow
  return {nod,neck,paw,stride,flap,tail,spread,bend,lift,turn,dx:dx*reach,compression}
 }
 function approach(i,p){
  const {style,heavy,shot}=attack(i)
  if(shot)return 0
  const start=heavy?.32:style==='stoop'?.11:style==='rush'?.35:.235
  const forward=smooth((p-start)/(.50-start))
  const retreat=smooth((p-(heavy?.62:.55))/(heavy?.38:.45))
  return (style==='tongue'?.24:1)*(forward*(1-retreat)-.08*smooth(p/start)*(1-forward))
 }
 function pose(i,mode,p){
  if(mode===1)return basicPose(i,p)
  const {type,move}=rigs[i],a=p*tau
  // Heavier species commit earlier. Contact stays aligned with the effect.
  const heavy=type==='t'||move==='slam'||move==='ram'
  const peak=(heavy?.30:.25)+(i*7%11)*.004
  const prep=smooth(p/peak)*(1-smooth((p-peak)/(.445-peak)))
  const release=smooth((p-peak)/(.5-peak))*(1-smooth((p-.545)/(heavy?.36:.295)))
  const echo=smooth((p-.55)/.13)*(1-smooth((p-.68)/.32))
  const amp=.87+(i*19%17)*.015
  const push=release-.63*prep-.14*echo
  let nod=0,neck=0,paw=0,stride=0,flap=0,tail=0,spread=0,bend=0
  let lift=0,turn=0,dx=0,compression=0
  if(mode===0||mode===3){
   const moving=mode===3
   const beat=Math.sin(a),after=moving?Math.sin(a-.9):Math.sin(a-.55)*Math.sin(p*Math.PI)
   nod=.052*after;neck=.016*beat;tail=.13*after;flap=.13*beat;spread=.04*beat
   if(moving){
    if(type==='w'){flap=.51*beat;lift=.074*after;turn=.065*beat}
    else if(type==='f'||type==='s'){tail=.38*beat;nod=-.14*beat;lift=.05*after;bend=.055*after}
    else if(type==='h'){lift=.165*Math.max(0,after);paw=.12*after;stride=.07*beat;compression=.1*Math.max(0,-after)}
    else{
     const heavy=type==='t'||move==='slam'
     stride=(heavy?.051:.093)*beat;paw=(heavy?.05:.087)*Math.max(0,after)
     lift=(heavy?.017:.035)*beat*beat;nod=.09*after
    }
   }
  }else if(mode===4||mode===5){
   const f=mode===4?Math.sin(Math.PI*Math.sqrt(p)):smooth(p)
   dx=-.12*f;turn=-.29*f;nod=-.24*f;tail=.23*f;paw=.09*f;flap=-.29*f
   if(mode===5){turn-=.73*f;lift=.17*Math.sin(Math.PI*p)-.14*f;compression=.44*f}
  }else{
   const action=move
   dx=.084*push;nod=.19*push;neck=.045*push;tail=-.19*push;compression=.085*prep
   switch(action){
    case 'fan':spread=.31*(prep+release);tail=.29*Math.sin(a*1.5)*Math.sin(p*Math.PI);nod=-.28*prep;neck=.09*release;lift=.055*release;break
    case 'rise':flap=.64*(prep-release+.52*echo);lift=.27*(prep*.45+release);turn=-.27*prep+.19*release;tail=.35*push;break
    case 'rear':paw=.19*(prep+release);turn=-.39*prep-.18*release;lift=.16*prep;neck=-.1*prep;stride=.09*release;break
    case 'howl':case 'roar':nod=-.47*prep-.15*release;neck=-.12*prep;turn=-.15*prep;lift=.085*prep;compression+=.12*release;paw=.15*prep;spread=.12*release;break
    case 'coil':bend=.09*push;tail=.44*push;turn=-.28*prep;neck=-.1*prep;dx=.19*push;lift=.12*prep;break
    case 'hide':compression=.22*(prep+release);neck=.09*prep;nod=.31*release;paw=.088*release;dx=-.07*prep;break
    case 'pounce':case 'leap':compression=.19*prep;lift=(action==='leap'?.29:.16)*release;stride=.15*release;paw=.13*release;turn=.22*push;dx=.19*push;break
    case 'flip':lift=.24*release;turn=-tau*smooth(p);bend=.046*push;tail=.41*push;break
    case 'roll':turn=tau*smooth(p);lift=.12*release;break
    case 'dive':lift=.22*prep;flap=.49*push;turn=.43*push;dx=.22*push;break
    case 'slam':lift=.16*prep;turn=.28*push;paw=.18*prep;compression=.17*release;break
    case 'chant':case 'sing':lift=.13*release;nod=-.32*push;paw=.12*release;flap=.38*Math.sin(a*2)*release;spread=.14*release;break
    case 'breath':case 'aim':neck=-.11*prep;turn=-.21*prep;dx=-.12*release;flap=.4*prep;break
    case 'lash':tail=.52*push;bend=.06*push;turn=-.2*push;break
    case 'kick':case 'jab':case 'swipe':case 'pinch':paw=.15*prep+.066*echo;stride=.145*push;turn=.19*push;lift=action==='kick'?.13*release:0;break
    case 'ram':dx=.21*push;nod=.33*prep;stride=.08*push;break
    case 'snap':case 'peck':neck=.098*push;nod=.35*push;dx=.15*push;break
   }
   // The torso brakes first. Neck, ears and tail carry through the hit.
   const lag=Math.sin(Math.PI*p)*Math.sin(tau*(p-.36))
   tail+=.12*lag;nod+=.07*echo;neck+=.022*echo
   if(action==='pounce'||action==='leap'||action==='kick'||action==='dive'){
    const airborne=clamp((p-peak)/(.7-peak))
    lift=(action==='leap'?.29:action==='pounce'?.16:.125)*4*airborne*(1-airborne)
    if(action==='dive')lift+=.21*prep
    compression+=.095*echo
   }
   if(action==='jab'||action==='swipe'||action==='pinch'){
    paw+=.068*release;turn-=.13*prep;dx+=.07*release
   }
   if(action==='breath'||action==='aim'||action==='roar'||action==='howl'){
    turn-=.11*echo;neck+=.046*release;dx-=.044*echo
   }
   if(action==='fan')spread+=.09*echo
   if(mode===2){
    const pulse=Math.sin(Math.PI*p)
    // Follow-through reflects the weight and reach of the species.
    const wave=Math.sin(tau*p+Math.PI*(i%7)/7)*pulse
    switch(type){
     case 'q':stride+=.038*wave;turn+=.13*wave;break
     case 'h':lift+=.06*pulse;compression+=.08*prep;break
     case 't':compression+=.07*prep;nod+=.095*echo;break
     case 'l':neck-=.04*prep;turn-=.13*prep;break
     case 'b':paw+=.07*release;turn-=.15*prep;break
     case 'w':lift+=.06*wave;break
     case 'c':stride+=.07*wave;break
     case 's':case 'f':bend+=.025*wave;break
    }
    if(ability(i)==='double'){stride+=.085*Math.sin(2*a)*pulse;paw+=.11*echo}
    if(ability(i)==='bolt')flap+=.18*pulse
    if(type==='w')flap+=.19*Math.sin(a*2)*pulse
    if(type==='v')spread+=.065*pulse
   }
  }
  return {nod:nod*amp,neck,paw,stride,flap,tail,spread,bend,lift:lift*amp,turn,dx,compression}
 }
 // Inverse bone transforms sampled on a regular mesh. Interpolate the source
 // coordinates across each cell, then bilinearly sample the original artwork.
 const sources=new Map(),tiles=new Map()
 let pixels=0
 const budget=6*1024*1024
 function source(i,n){
  const key=i*1000+n
  if(!sources.has(key)){
   const sheet=document.createElement('canvas')
   sheet.width=sheet.height=n
   const g=sheet.getContext('2d',{willReadFrequently:true})
   animal(i,n/2,n,n,g)
   if(sources.size>=28)sources.delete(sources.keys().next().value)
   sources.set(key,g.getImageData(0,0,n,n).data)
  }
  return sources.get(key)
 }
 function frame(i,mode,index,n){
  const key=((i*6+mode)*64+index)*1000+n
  if(tiles.has(key)){
   const tile=tiles.get(key);tiles.delete(key);tiles.set(key,tile)
   return tile
  }
  const r=rigs[i],m=pose(i,mode,index/(samples(n,mode)-Number(mode!==0&&mode!==3)))
  const src=source(i,n),cell=n/16,side=22*cell
  const tile=document.createElement('canvas')
  tile.width=tile.height=side
  const g=tile.getContext('2d'),data=g.createImageData(side,side),dst=data.data
  const grid=new Float32Array(23*23*2)
  const wing=r.type==='w',fins=r.type==='s'||r.type==='f'
  const cos=Math.cos(m.nod*.64),sin=Math.sin(m.nod*.64)
  const wingAngle=wing?m.flap*.78:m.tail*.84
  const ca=Math.cos(wingAngle)-1,sa=Math.sin(wingAngle)
  for(let j=0,jj=0;j<=22;j++)for(let l=0;l<=22;l++){
   const x=(l-3)/16,y=(j-3)/16
   const head=smooth((x-r.x+.28)/.3)*smooth((r.y+.23-y)/.26)
   const rear=smooth((.53-x)/.44)
   const front=smooth((x-.32)/.32)
   const foot=fins||wing?0:smooth((y-.53)/.32)
   const plume=rear*(wing?smooth((.8-y)/.42):fins?1:smooth((.94-y)/.28))
   const rx=x-.51,ry=y-.5
   const hx=x-r.x,hy=y-r.y
   const u=x+head*((cos-1)*hx+sin*hy-m.neck*.4)
      -foot*(2*front-1)*m.stride*.58+plume*(ca*rx+sa*ry+m.spread*.19)
   const v=y+head*((cos-1)*hy-sin*hx-m.neck*.72)
      +foot*.68*(front*m.paw+(1-front)*Math.max(0,-m.stride))
      +plume*(ca*ry-sa*rx-m.spread*ry)
      +m.bend*Math.sin(tau*x)
   grid[jj++]=u*n;grid[jj++]=v*n
  }
  for(let y=0;y<side;y++){
   const row=Math.floor(y/cell),f=y/cell-row
   for(let x=0,k=row*46;x<side;x+=cell,k+=2){
    let u=grid[k]*(1-f)+grid[k+46]*f,v=grid[k+1]*(1-f)+grid[k+47]*f
    const du=(grid[k+2]*(1-f)+grid[k+48]*f-u)/cell,dv=(grid[k+3]*(1-f)+grid[k+49]*f-v)/cell
    for(let l=0;l<cell;l++,u+=du,v+=dv){
     if(u<0||v<0||u>=n-1||v>=n-1)continue
     const ix=u|0,iy=v|0,a=u-ix,b=v-iy,at=4*(iy*n+ix),out=4*(y*side+x+l)
     if(!(src[at+3]|src[at+7]|src[at+n*4+3]|src[at+n*4+7]))continue
     for(let ch=0;ch<4;ch++){
      const z=at+ch,q=z+n*4
      dst[out+ch]=(src[z]*(1-a)+src[z+4]*a)*(1-b)+(src[q]*(1-a)+src[q+4]*a)*b
     }
    }
   }
  }
  g.putImageData(data,0,0)
  pixels+=side*side
  while(pixels>budget){
   const oldest=tiles.keys().next().value
   pixels-=tiles.get(oldest).width**2
   tiles.delete(oldest)
  }
  tiles.set(key,tile)
  return tile
 }
 function draw(i,mode,t,x,y,size,d=1,angle=0){
  if(reduced.matches){mode=0;t=0}
  const n=resolution(size)
  const repeat=mode===0||mode===3
  const f=repeat?t-Math.floor(t):clamp(t)
  const m=pose(i,mode,f)
  const frames=samples(n,mode)
  const index=repeat?Math.round(f*frames)%frames:Math.round(f*(frames-1))
  const tile=frame(i,mode,index,n),s=size*22/16
  c.save()
  const anchor=mode===5||mode===1&&attacks[i]==='curl'||rigs[i].move==='flip'||rigs[i].move==='roll'?0:.31*(1-clamp(m.lift*6))
  c.translate(x+d*m.dx*size,y-(.5+m.lift-m.compression*.5)*size)
  // Rotate around the planted foot when grounded, around the torso in flight.
  c.translate(0,anchor*size)
  c.rotate(angle+d*m.turn)
  c.translate(0,-anchor*size)
  c.scale(d*(1+m.compression*.22),1-m.compression)
  if(mode===5)c.globalAlpha*=1-smooth((f-.48)/.52)
  c.drawImage(tile,-s/2,-s/2,s,s)
  c.restore()
 }
 function resolution(size){return size>190?288:size>135?144:96}
 // Prepare one pose per animation frame during travel. Skipping is immediate.
 function warm(deck){
  if(reduced.matches)return ()=>{}
  const ids=[...new Set(deck)]
  const jobs=[]
  for(const mode of [3,2])for(let j=0;j<counts[mode];j++)for(const i of ids)jobs.push([i,mode,j,resolution(bodySizes[i])])
  let ticket
  function next(){
   if(!jobs.length)return
   frame(...jobs.shift())
   ticket=requestAnimationFrame(next)
  }
  ticket=requestAnimationFrame(next)
  return ()=>cancelAnimationFrame(ticket)
 }
 function clear(){sources.clear();tiles.clear();pixels=0}
 return {attack,approach,rigs,counts,pose,draw,warm,clear}
})()
if(typeof module!=='undefined')module.exports=forms
