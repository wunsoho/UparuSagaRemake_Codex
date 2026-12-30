// 캐릭터 그림을 움직이는 코드다. 실제 이동·공격 판정은 combat.js에서, 빛과 투사체는 presentation.js에서 처리한다.
// Species, neck pivot in hundredths of sprite width/height, dominant action.
// One entry per catalogue ID. q quadruped, b biped, h hopper, w wings,
// f swimmer, s serpentine, t shell, c claws, l long neck, v fan tail.
const forms=(()=>{
 // 체형 한 글자, 목 회전축의 가로·세로 위치 각 두 자리, 대표 동작 순서다. 위치는 그림 크기의 백분율이다.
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
 // One line per creature: title, anticipation, launch, contact, follow-through, path.
 // 한 줄이 한 캐릭터다. 일반 공격 이름 다음에 준비·발진·타격·복귀 자세 네 개와 이동 또는 투사체 경로를 적는다.
 const scores=`
두발차기 crouch bound kick tuck hop
배밀이물방울 belly slide spit skid skip
대나무내리치기 raise rear crush squat late
삐약세음표 puff hop sing flutter fan
꼬리불씨 twist fan sweep prance wave
앞발엇베기 paw coil slash guard quick
장난감물기 sniff crouch snap shake feint
도토리포물선 gather rear throw dip lob
복면조준 guard draw aim recoil line
솜털바람 tuck puff blow float fan
갈기덮치기 rear crouch pounce stomp late
은빛목덜미 low stalk bite pull quick
수직발톱 climb soar dive flare dive
범발올려치기 crouch twist upper guard late
등딱지밀기 hide brace shoulder plant push
새싹시위 prance draw jab hop bow
설산눈발 stalk bound slash skid fan
밤눈낙성 peek spread bow float drop
빙판두발찍기 brace raise stomp skid push
뿔끝이슬 dip rear horn prance bow
날개칼바람 soar fold gust flare wave
용오름물살 coil rise jet sink wave
푸른여의주 rise coil cast float drop
아홉꼬리채찍 fan twist sweep curl quick
나선뿔섬광 prance rear pierce recoil line
불깃비상 fold flare soar flutter fan
금빛뇌탄 rear coil spit rise zig
그림자물어뜯기 coil soar bite drag dive
백광교차발톱 stalk twist slash bound feint
높은가지치기 stretch dip horn sway drop
앞니두번 peek hop nibble scurry quick
솔방울튕기기 fan tuck throw bound skip
가시굴렁쇠 hide tuck roll squat roll
납작꼬리밀기 twist belly bash sweep push
조약돌수제비 float twist toss sink skip
땅굴솟기 sniff hide upper squat late
땅긁어할퀴기 low dig rake brace push
꼬리방귀 peek twist fan scurry fan
틈새파고들기 stretch slide snap curl quick
먼지목욕 tuck rollup puff hop wave
산등성이받기 rear hop ram prance hop
코밀어올리기 sniff dig scoop skid push
뒷발차고받기 prance dip butt hop feint
날개발굽차기 flutter soar kick float dive
뒷발돌팔매 dip twist kick prance bow
목뻗어쪼기 stretch coil peck shake push
부리물총 float dip spit flutter skip
볏울림 brace flare sing bow wave
깃부채치기 fold spread fan bow late
호수날갯짓 float stretch gust glide bow
혀낚아채기 squat puff spit pull tongue
꼬리돌튕기기 belly coil whip sway skip
똬리독액 curl rise spit coil bow
껍질구르기 stretch hide roll peek wheel
집게엇물기 guard open clamp scurry feint
얼음배치기 rise belly slide float quick
초음파도약 sink bound sing dive wave
먹물분사 tuck puff jet curl fan
큰입물결 glide open blow sink bow
수면기습 sink rise bite twist dive
잎사귀던지기 hug sway toss hug wave
주머니어퍼컷 guard squat upper bound hop
느림보망치 stretch raise pound sway late
장대후려치기 twist bound sweep guard hop
하늘뿔창 rise dip pierce rear zig
앞발진동 raise stomp crush plant late
외뿔돌파 brace low ram skid push
하품물폭탄 squat open spit belly lob
먼지쇄도 dig low rush skid late
어깨눈사태 sway brace bash dip push
줄무늬뒤차기 prance twist kick skid quick
모래숨결 stretch sway blow dip bow
복실침방울 puff stretch spit shake skip
엄니튕기기 dig dip scoop recoil line
영양높이차기 dip soar kick prance hop
잔상질주 stalk low rush scurry quick
귓끝파동 peek paw cast stalk wave
그림자매복 hide stalk pounce pull late
웃음덧니 shake open bite shake feint
보초찌르기 stretch guard jab peek quick
외발물줄기 prance sway jet stretch line
왕부리투창 bow rear peck recoil bow
메아리화음 flutter twist sing flare zig
학날개춤 stretch soar gust bow fan
저공발톱 glide climb dive skid quick
늪지턱닫기 belly open clamp drag late
눈속임침 peek curl spit hide zig
독니분출 rise fan snap sway line
꼬리침곡사 open coil whip guard lob
뿔로뒤집기 hide dip scoop rear late
지느러미파도 sink spread jet glide wave
파도넘기 sink soar dive rise hop
얼음송곳 glide coil pierce sink line
엄니밀어내기 belly rear shoulder belly push
쌍집게압착 open twist clamp guard late
초승달활강 fold climb dive curl feint
눈보라숨결 stalk puff blow prance fan
갈기화염 rear open spit brace fan
꽃망울발사 hop dip horn float lob
깃빛무지개 flare glide gust soar bow
천둥깃살 climb spread gust recoil zig
늑대서리송곳 low paw cast pull line
등섬바위 hide rear toss brace drop
달무리노래 float rise sing sink bow
고양이세수 hug paw rake hop feint
좁쌀깃털 hop flutter flick peek skip
벌집손바닥 sniff raise pound pull push
풀잎부메랑 crouch twist toss prance wave
금빛방울 fan sink jet rise skip
꿀침직사 flutter tuck pierce float line
모래언덕뛰기 peek crouch bound skid hop
빗방울튕기기 crouch bound spit squat bow
짧은발돌진 squat scurry rush belly push
물꼬리치기 low curl sweep slide feint
볼주머니탄 puff hug throw scurry lob
나뭇가지살 sniff prance horn skid line
신사덧니 bow stalk snap guard late
까치돌풍 hop climb gust fold skip
반달후려치기 brace paw upper dip push
눈뭉치퐁당 tuck hop throw squat drop
말미잘물살 curl glide jet fan zig
점박이회전 fold hop roll flare flip
눈꽃잔상 twist fan cast bound fan
독안개볼 puff squat blow hide wave
사냥물기 sniff bound bite pull hop
등가시채찍 brace fan whip belly zig
잠결한입 curl peek nibble tuck late
풀숲머리받기 peek low butt scurry quick
삼색실타래 paw twist flick hop skip
청빛물창 climb dive pierce rise drop
긴발톱압박 stretch paw pounce hug push
언덕옆차기 crouch prance kick tuck feint
가시풍선 sink puff roll float balloon
나비꽃바람 glide flutter gust fan wave
붉은여우불 fan crouch spit twist bow
맹독한점 squat hop jab slide line
점박이잽 scurry guard jab bound feint
벽타고기습 belly climb pounce slide dive
활공열매 hop spread throw glide drop
설원뿔받기 dig prance ram sway late
별실뭉치 paw hug cast hop lob
제비꼬리바람 soar dive gust glide skip
어깨막기 guard hug shoulder pull feint
절굿공이탄 squat raise throw tuck lob
소용돌이거품 coil sway jet curl bow
깜빡빛알 tuck flutter cast float zig
불꼬리부채 crouch twist flick fan fan
투명물갈퀴 hide hop sweep squat hop
썰매덮치기 prance slide pounce shake quick
불티콧김 belly puff spit curl skip
모래발차기 dig hop kick scurry fan
흰빛뿔결 bow stretch horn prance wave
꽃잎발톱 prance bound rake float hop
정지비행침 climb flutter jab recoil zig
땅울림 brace rear stomp squat push
구름뭉게 hug bound puff float lob
비늘물화살 rise twist jet dive line
비단날개접기 spread flutter fan fold feint
덤불꼬리베기 stalk fan whip crouch late
묵직한혀 squat rear snap belly tongue
경비견저지 guard low shoulder guard quick
석화이빨 rise twist snap coil feint
가시직격 hide rear jab tuck fan
단풍잎선회 bow twist flick prance wave
밤그림자베기 hide slide slash tuck quick
검은깃폭풍 fold climb gust dive fan
용암투석 squat gather throw stomp lob
번개뜀탄 crouch bound cast skid zig
등불미끼 float open snap sink late
큰턱들기 brace open clamp rear push
안개도약 fan glide bound curl feint
얼음구슬 hide puff spit squat drop
삼중화탄 low shake spit rear fan
비늘날개낙하 coil flare dive sweep dive
전기볼방출 scurry puff cast hop line
암흑뿔밀기 stalk brace butt pull push
발톱질주 paw scurry rush twist feint
부채깃순풍 spread bow gust flutter bow
빙산던지기 low raise toss squat drop
비취절구 hop gather throw guard skip
산호물꽃 sway rise jet spread fan
수정날개살 fold soar flick glide zig
하늘구슬 fan rise cast bow lob
연잎울림 tuck spread sing float wave
뇌성짖기 brace bound spit guard zig
수호숨결 guard rear blow plant line
달빛갉기 hop twist nibble float hop
은하뿔비 dip soar horn bow drop
햇살손짓 stretch paw cast fan fan
붉은깃회오리 climb fold gust rise wave
별자리투척 rear twist throw guard zig
시곗바늘차기 tuck bound kick recoil feint
구름물줄기 glide dive jet soar drop
윤회날갯짓 sink flare gust curl lob
구름방울 float fan puff sway skip
금빛엽전 squat stretch spit hop zig
달삼키기 low rear bite stomp late
천공폭포 coil soar jet bow fan
혜성꼬리침 scurry bound pierce tuck bow
녹빛뿔파동 bow rise horn spread fan`.trim().split('\n').map(row=>row.split(' '))
 // Distance channels are fractions of body size. Joint rotations are radians.
 // 아래 자세 이름은 여러 캐릭터가 공유한다. dx는 전후 이동, lift는 높이, turn은 회전각, compression은 몸이 눌리는 정도다.
 const poses={
  rest:{},
  aim:{dx:-.09,stride:.18,paw:.1,turn:-.14},
  bash:{turn:.25,compression:.14,dx:.12,stride:.1},
  belly:{compression:.24,bend:.04,turn:.09},
  bite:{neck:.14,nod:.37,dx:.15,turn:.14},
  blow:{neck:.1,turn:-.18,spread:.22,dx:-.1},
  bound:{lift:.27,turn:-.21,paw:.14,stride:.09,tail:.32},
  bow:{turn:.27,nod:.26,tail:-.2,flap:-.35},
  brace:{dx:-.07,compression:.11,stride:.13,turn:.08},
  butt:{nod:.38,dx:.17,neck:.09,compression:.07},
  cast:{lift:.11,turn:.22,stride:.18,paw:.13,spread:.21},
  clamp:{stride:-.17,paw:.12,dx:.13,turn:.13,nod:.19},
  climb:{lift:.19,turn:-.38,flap:.47,tail:.27,dx:-.09},
  coil:{turn:-.24,bend:.052,tail:-.42,neck:-.06,dx:-.09},
  crouch:{compression:.17,paw:.07,turn:.11,dx:-.08,tail:.24},
  crush:{compression:.21,turn:.32,dx:.09,nod:.16},
  curl:{compression:.12,bend:.045,tail:.49,turn:.24,flap:-.35},
  dig:{turn:.24,stride:-.16,paw:.12,dx:-.09,compression:.09},
  dip:{nod:.32,turn:.16,neck:-.06,compression:.08},
  dive:{turn:.48,flap:-.5,tail:-.26,dx:.11,lift:.04,stride:.13},
  drag:{dx:-.14,turn:-.26,compression:.14,neck:.1},
  draw:{paw:.15,stride:-.15,dx:-.1,turn:-.2},
  fan:{spread:.43,tail:.41,flap:.51,turn:-.17,lift:.06},
  flare:{flap:.63,spread:.32,lift:.14,turn:-.25},
  flick:{turn:.26,tail:-.45,flap:-.49,paw:.14,dx:.08},
  float:{lift:.13,turn:-.09,flap:.26,tail:.22,bend:.03},
  flutter:{lift:.085,turn:.16,flap:-.53,spread:.1},
  fold:{flap:-.39,spread:-.16,compression:.1,dx:-.06},
  gather:{dx:-.09,turn:.21,paw:.14,stride:-.09},
  glide:{lift:.12,turn:.17,spread:.31,flap:.13,tail:-.26,dx:.1},
  guard:{paw:.16,stride:.08,turn:-.15,dx:-.05},
  gust:{turn:.34,flap:-.61,spread:.22,lift:.11,dx:.06},
  hide:{compression:.3,neck:-.11,dx:-.09,spread:-.18},
  hop:{lift:.14,stride:-.11,turn:-.17,flap:.25},
  horn:{turn:.21,nod:.22,neck:.12,paw:.07,dx:.06},
  hug:{paw:.16,stride:-.17,compression:.09,nod:.17},
  jab:{dx:.16,paw:.12,stride:.19,turn:.18},
  jet:{dx:-.14,bend:-.057,tail:.36,turn:-.14,neck:.09},
  kick:{lift:.19,turn:-.41,stride:.2,paw:.13,dx:.17},
  low:{compression:.13,turn:.16,tail:-.28,dx:-.1,nod:-.18},
  nibble:{neck:.1,nod:.19,dx:.14,lift:.06,paw:.12},
  open:{stride:.19,paw:.15,nod:-.36,turn:-.12,flap:.32},
  paw:{paw:.19,turn:-.22,stride:-.12,tail:.28},
  peck:{turn:.31,nod:.39,neck:.1,flap:-.26,dx:.08},
  peek:{turn:-.14,neck:.1,nod:.22,dx:.05},
  pierce:{neck:.12,turn:.12,dx:.16,flap:-.48,stride:.13,tail:-.27},
  plant:{compression:.07,stride:.14,nod:.2},
  pounce:{lift:.12,turn:.31,dx:.14,stride:.16,paw:.11,tail:-.32},
  pound:{turn:.35,compression:.14,stride:.17,dx:.1},
  prance:{lift:.09,paw:.16,stride:.13,turn:-.18,tail:.25},
  puff:{compression:.12,spread:.35,turn:-.19,nod:-.2},
  pull:{dx:-.11,turn:-.33,neck:.08,paw:.11},
  raise:{turn:-.32,paw:.2,stride:.12,neck:.09,lift:.05},
  rake:{turn:.34,stride:.19,dx:.12,tail:-.32},
  ram:{turn:.22,nod:.29,dx:.18,stride:.14,tail:.18},
  rear:{turn:-.35,lift:.12,paw:.15,nod:-.1},
  recoil:{turn:-.22,dx:-.15,lift:.06,stride:-.1},
  rise:{lift:.21,turn:-.21,tail:-.31,bend:-.04,flap:.42},
  roll:{lift:.13,compression:.1,dx:.12},
  rollup:{turn:.39,compression:.14,lift:.09},
  rush:{dx:.19,turn:.15,tail:.33,stride:.14},
  scoop:{turn:-.21,nod:-.29,neck:.11,dx:.16,paw:.12},
  scurry:{dx:.06,stride:-.14,lift:.034,tail:-.25},
  shake:{nod:-.31,turn:.12,tail:.34,flap:.28},
  shoulder:{turn:.18,compression:.09,dx:.18,paw:.1},
  sing:{nod:-.34,neck:.12,lift:.13,flap:.32,turn:-.15},
  sink:{compression:.12,bend:.05,tail:-.3,turn:.23,dx:-.06},
  skid:{turn:-.24,stride:.17,compression:.12,dx:.07},
  slash:{turn:.21,stride:.19,paw:.17,tail:.4,dx:.16},
  slide:{dx:.17,compression:.2,turn:-.12,tail:.26},
  snap:{neck:.14,nod:.23,turn:.16,dx:.12,lift:.05},
  sniff:{neck:.09,nod:.31,dx:.06},
  soar:{lift:.32,turn:-.13,flap:.58,tail:.26,spread:.19},
  spit:{neck:.13,nod:.28,dx:-.07,turn:.08},
  spread:{flap:.44,spread:.4,tail:-.27,turn:-.09},
  squat:{compression:.21,stride:.09,dx:-.04},
  stalk:{dx:.08,compression:.14,paw:.09,tail:.37},
  stomp:{compression:.18,nod:.24,dx:.13,stride:.13},
  stretch:{neck:.13,turn:-.19,nod:-.12,lift:.055},
  sway:{turn:-.18,tail:.27,bend:-.04,dx:-.06},
  sweep:{turn:.28,tail:-.53,flap:-.37,dx:.1,bend:.04,stride:.13},
  throw:{turn:.36,stride:.17,dx:.07,paw:.06},
  toss:{turn:-.24,paw:.17,stride:.15,lift:.1},
  tuck:{compression:.13,stride:-.11,nod:.23,flap:-.26,dx:-.06},
  twist:{turn:-.3,tail:.45,flap:.35,stride:-.08,dx:-.09},
  upper:{turn:-.32,paw:.21,stride:.13,lift:.15,dx:.18},
  whip:{tail:-.54,bend:-.06,turn:.23,dx:.07}
 }
 const channels=['nod','neck','paw','stride','flap','tail','spread','bend','lift','turn','dx','compression']
 // 동작 앞뒤에 기본 자세를 붙인다. times는 전체 모션을 0~1로 보았을 때 각 자세에 도달하는 시점이다.
 const profiles=scores.map(([title,a,b,c,d,path],i)=>{
  const style=attacks[i],shot=shots.has(style),heavy=heavyBlows.has(style)
  const keys=[poses.rest,poses[a],poses[b],poses[c],poses[d],poses.rest]
  const times=shot?[0,.12,.225,.36,.63,1]:[0,heavy?.21:.15,path==='quick'?.29:.34,.5,heavy?.72:.65,1]
  return {title,style,shot,heavy,path,keys,times,contact:c}
 })
 function attack(i){return profiles[i]}
 // 현재 시점 p를 둘러싼 두 자세를 부드럽게 섞는다. 회전·연타처럼 자세만으로 부족한 움직임은 아래에서 더한다.
 function basicPose(i,p){
  const {keys,times,path,contact}=attack(i)
  let k=0
  while(k<4&&p>times[k+1])k++
  const t=smooth((p-times[k])/(times[k+1]-times[k]))
  const m={}
  for(const key of channels)m[key]=(keys[k][key]||0)*(1-t)+(keys[k+1][key]||0)*t
  const beat=Math.sin(Math.PI*clamp((p-.34)/.36))
  if(path==='roll')m.turn+=tau*smooth((p-.14)/.58)
  if(path==='wheel'){
   m.turn+=tau*smooth((p-.27)/.68)
   m.lift*=.24
  }
  if(path==='flip'){
   m.turn-=tau*smooth((p-.21)/.51)
   m.lift+=.16*beat
   m.flap+=.44*beat
  }
  if(path==='balloon'){
   m.turn+=.37*Math.sin(tau*p)*beat
   m.compression-=.22*beat
   m.lift+=.08*beat
  }
  if(contact==='nibble')m.nod+=.21*beat*Math.sin(10*Math.PI*p)
  if(contact==='rush')m.stride+=.1*beat*Math.sin(8*Math.PI*p)
  if(contact==='sing')m.neck+=.04*beat*Math.sin(12*Math.PI*p)
  return m
 }
 const steps={
  // Start, retreat, return duration, reach, wind-up distance.
  quick:[.13,.54,.32,1,.04],late:[.33,.64,.36,.97,.09],
  push:[.21,.72,.28,1,.05],hop:[.15,.56,.44,1,.07],
  dive:[.28,.53,.47,1,.12],feint:[.31,.55,.37,1,.1],
  wheel:[.29,.68,.32,.98,.02],flip:[.18,.54,.46,1,.06],balloon:[.24,.58,.42,.94,.09],
  roll:[.14,.62,.38,1,.04],tongue:[.32,.54,.23,.24,.04]
 }
 // 근접 공격의 접근과 복귀 비율이다. 원거리 공격은 제자리에 있고 투사체만 움직인다.
 function approach(i,p){
  const {path,shot}=attack(i)
  if(shot)return 0
  const [start,back,duration,reach,wind]=steps[path]
  const f=clamp((p-start)/(.5-start))
  const forward=path==='dive'?f*f:path==='roll'?f:smooth(f)
  const fake=path==='feint'?.25*Math.sin(Math.PI*clamp(p/start))**2:0
  return fake+reach*forward*(1-smooth((p-back)/duration))-wind*smooth(p/start)*(1-forward)
 }
 // mode는 0 대기, 1 일반 공격, 2 스킬, 3 이동, 4 피격, 5 쓰러짐이다. 도감은 앞의 세 종류만 보여 준다.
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
 // 같은 캐릭터·동작·프레임·해상도는 한 번 변형한 그림을 재사용한다. 도감과 전투는 필요한 해상도가 다르다.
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
 // 관절 변형을 마친 그림에 전체 이동과 회전을 적용한다. d로 방향을 바꿔 양 진영이 같은 그림을 쓰게 한다.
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
 // 전투에 들어가기 전에 덱의 이동과 스킬 그림을 한 프레임에 한 장씩 준비해 첫 사용 시 부하를 줄인다.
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
