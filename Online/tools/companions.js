// 추가 캐릭터 원화 4장을 게임용 이미지 한 장으로 합치는 도구다. 입력 순서가 public/data.js의 ID 순서와 맞아야 한다.
// Usage: node tools/companions.js <four 6x4 RGBA sheets in ID order>
// Source cells are packed into the 12x8 grid read by animal().
const sharp=require('sharp')
const tile=192,width=tile*12
async function pack(files){
 if(files.length!==4)throw Error('Expected four sheets')
 const atlas=Buffer.alloc(width*tile*8*4)
 for(const [index,file] of files.entries()){
  const {data,info}=await sharp(file).ensureAlpha().raw().toBuffer({resolveWithObject:true})
  if(info.width!==1536||info.height!==1024)throw Error('Expected 1536x1024')
  const floor=[39,35,214,38][index]
  for(let i=3;i<data.length;i+=4)data[i]=Math.max(0,Math.min(255,(data[i]-floor)*255/(241-floor)))
  const alpha=(x,y)=>data[4*(y*1536+x)+3]
  // Locate actual gaps between neighbors instead of cutting off tips of tails.
  function gap(n,max,score){
   if(!n||n===max)return n*256
   let min=Infinity,best
   for(let i=n*256-24;i<=n*256+24;i++){
    const cost=score(i)+Math.abs(n*256-i)*24
    if(cost<min){min=cost;best=i}
   }
   return best
  }
  const sum=(a,b,f)=>{let v=0;for(let i=a;i<b;i++)v+=f(i);return v}
  for(let row=0;row<4;row++){
   const horizontal=n=>gap(n,4,y=>sum(0,1536,x=>alpha(x,y)))
   const y=horizontal(row),h=horizontal(row+1)-y
   const vertical=n=>gap(n,6,x=>sum(y,y+h,t=>alpha(x,t)))
   for(let col=0;col<6;col++){
    const x=vertical(col),w=vertical(col+1)-x
    const id=index*24+row*6+col
    const buf=Buffer.alloc(w*h*4)
    for(let j=0;j<h;j++)data.copy(buf,j*w*4,((y+j)*1536+x)*4,((y+j)*1536+x+w)*4)
    const seen=new Uint8Array(w*h)
    let xmin=w,ymin=h,xmax=0,ymax=0
    for(let start=0;start<w*h;start++){
     if(seen[start]||!buf[start*4+3])continue
     const pixels=[start];seen[start]=1
     let border=false
     for(const p of pixels){
      const u=p%w,v=Math.floor(p/w)
      if(!u||!v||u===w-1||v===h-1)border=true
      for(const q of [u?p-1:-1,u<w-1?p+1:-1,p-w,p+w]){
       if(q<0||q>=seen.length||seen[q]||!buf[q*4+3])continue
       seen[q]=1;pixels.push(q)
      }
     }
     const remove=pixels.length<(border?1100:55)
     for(const p of pixels){
      if(remove){buf[p*4+3]=0;continue}
      const u=p%w,v=Math.floor(p/w)
      xmin=Math.min(xmin,u);xmax=Math.max(xmax,u);ymin=Math.min(ymin,v);ymax=Math.max(ymax,v)
     }
    }
    if(xmax-xmin<90||ymax-ymin<90)throw Error('Incomplete sprite '+id)
    const result=await sharp(buf,{raw:{width:w,height:h,channels:4}})
     .extract({left:xmin,top:ymin,width:xmax-xmin+1,height:ymax-ymin+1})
     .resize(184,184,{fit:'contain',background:'#00000000',position:'bottom'}).raw().toBuffer()
    for(let l=0;l<184;l++)result.copy(atlas,((Math.floor(id/12)*tile+l+4)*width+id%12*tile+4)*4,l*736,(l+1)*736)
   }
  }
 }
 await sharp(atlas,{raw:{width,height:tile*8,channels:4}}).png().toFile('public/6.png')
}
pack(process.argv.slice(2))
