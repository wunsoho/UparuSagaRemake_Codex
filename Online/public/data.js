const names=['토리','포포','바오','삐유','루비'],roles=['근접','원거리','방어','치유','돌격'],maps=['새잎 숲','벚꽃 계곡','산호 해변','단풍 언덕','눈꽃 산맥','달빛 동굴'],cost=[2,4,5,3,4],hp=[105,78,340,85,145],power=[23,26,16,19,39],range=[64,230,70,165,68],speed=[
 114,82,54,93,131,116,79,106,103,84,
 91,124,128,109,42,102,119,88,61,113,
 105,81,89,99,98,97,77,69,104,92,
 135,126,63,72,111,68,75,87,132,115,
 101,65,70,122,78,85,86,96,80,94,
 108,112,83,38,67,58,121,71,64,107,
 59,118,36,117,90,49,62,51,74,56,
 120,76,95,100,130,146,123,125,110,73,
 91,104,114,103,134,60,57,86,66,55,
 88,105,92,48,53,97,116,83,107,109,
 96,112,40,73
].map(v=>84+Math.round((v-36)*20/110)),ink='#243253',teal='#087969',red='#bf4267',gold='#ffdf86'

const leftBase=100,rightBase=1180,laneLength=rightBase-leftBase
const code=n=>Math.floor(n/13)+1+'-'+(n%13+1), mode=n=>n%2?'섬멸전':'파괴전', total=n=>8+Math.floor(n/13)+n%3, reward=n=>80+5*n

names.push(...'미루 뭉치 콩이 라쿤 솜이 사자 은랑 독수리 범이 현무 레서 설표 부엉 북극곰 사슴 그리핀 해룡 청룡 구미호 유니콘 불사조 황룡 흑룡 백호 기린'.split(' '))
names.push(...'생쥐 다람쥐 고슴도치 비버 수달 두더지 오소리 스컹크 페럿 친칠라 염소 돼지 송아지 페가포니 당나귀 거위 오리 수탉 공작 백조 개구리 도마뱀 비단뱀 달팽이 꽃게 물범 돌고래 문어 고래상어 상어 코알라 캥거루 나무늘보 원숭이 키린'.split(' '))
names.push(...'코끼리 코뿔소 하마 들소 야크 얼룩말 낙타 알파카 멧돼지 영양 치타 스라소니 흑표범 하이에나 미어캣 홍학 큰부리새 앵무새 두루미 매 악어 카멜레온 코브라 전갈 장수풍뎅이 가오리 범고래 일각고래 바다코끼리 랍스터 월광박쥐 설랑 화염사자 꽃사슴 무지개새'.split(' '))
const grades=['1성','2성','3성','4성','5성','6성'],colors=['#deefff','#80efa4','#69d7ff','#db9aff','#ff9b80','#ffce60']
names.push('뇌조','서리늑대','세계거북','달고래')
// Append-only IDs. Each row follows the 12 columns of the companion atlas.
const newFriends=`
치즈냥:냥발연타:double 참새:낟알탄:pierce 꿀곰:벌꿀보호:guard 풀토끼:풀잎약:heal 금붕어:금빛물결:wave 꿀벌:꿀침:poison 사막여우:모래도약:dash 청개구리:빗방울송:heal 코기:짧은돌진:dash 도롱뇽:점액방패:guard 햄스터:씨앗폭탄:blast 노루:이슬치유:heal
턱시도냥:검은발톱:hunt 까치:행운의노래:chorus 반달곰:달무늬방패:guard 눈토끼:눈송이탄:ice 흰동가리:말미잘독:poison 무당벌레:점박이갑옷:thorn 북극여우:빙정파편:ice 두꺼비:독주머니:poison 비글:추적본능:hunt 이구아나:꼬리채찍:wave 졸음쥐:꿈가루:stun 고라니:갈대질주:dash
삼색냥:세빛폭죽:blast 물총새:수면관통:pierce 말레이곰:나무껍질:guard 산토끼:바위차기:stun 복어:가시팽창:thorn 호랑나비:꽃가루춤:chorus 붉은여우:불씨튀기기:fire 독화살개구리:독화살:poison 달마시안:점박이연격:double 게코:벽타기습:dash 날다람쥐:솔방울비:blast 순록:설원수호:guard
별고양이:별무리:bolt 제비:바람가르기:pierce 안경곰:숲의파수:guard 달토끼:달떡나눔:chorus 해마:거품포:blast 반딧불이:초롱빛:heal 불여우:화염꼬리:fire 유리개구리:투명반사:thorn 허스키:극지추격:hunt 불도마뱀:용암침:fire 저빌:모래회오리:wave 흰사슴:백의축복:chorus
벚꽃냥:꽃잎난무:double 벌새:꽃꿀수혈:heal 대지곰:지진발구름:stun 솜토끼:솜털장막:aegis 비단잉어:폭포오름:wave 비단나방:비단결계:guard 숲여우:가시덩굴:thorn 황소개구리:우렁찬울음:stun 셰퍼드:전열방어:guard 바실리스크:석화시선:stun 가시쥐:가시발사:pierce 단풍사슴:단풍회복:heal
그림자냥:어둠할퀴기:drain 까마귀:검은깃비:pierce 용암곰:분화구:fire 번개토끼:섬광도약:bolt 심해아귀:심연유인:drain 사슴벌레:집게분쇄:double 안개여우:안개사냥:hunt 얼음두꺼비:동결숨결:ice 지옥견:지옥불송곳니:fire 와이번:비룡강습:dash 번개쥐:회로폭발:bolt 흑사슴:흑각반격:thorn
스라냥:유성할퀴기:dash 공작비둘기:빛의깃털:chorus 빙하곰:빙하철벽:aegis 비취토끼:옥빛소생:heal 산호정령:산호폭발:blast 수정나비:수정비늘:ice 천호:천상의불꽃:fire 연꽃정령:연화개화:chorus 천둥개:폭풍짖음:bolt 해치:재앙차단:aegis 달쥐:달빛수확:drain 은하사슴:은하수물결:wave
태양냥:태양폭발:blast 주작:홍련불길:fire 별자리곰:북두칠성:bolt 시간토끼:시간정지:stun 곤어:해일격류:wave 불멸나비:윤회축복:chorus 구름여우:구름벼락:bolt 금섬:황금결계:aegis 펜리르:종말의엄니:hunt 천룡:천공화염:fire 혜성쥐:혜성관통:pierce 청록신:태고의숲:chorus
`.trim().split(/\s+/).map(entry=>entry.split(':'))
const firstNew=names.length
const newGaits=['stalk','flutter','stomp','pounce','swim','flight','bound','hop','sprint','crawl','scurry','prance']
newFriends.forEach(([name,,effect],j)=>{
 names.push(name)
 const pace=[98,100,87,99,93,98,101,95,102,90,103,96][j%12]
 speed.push(Math.max(84,pace-Math.floor(j/24)-(effect==='guard'?2:0)))
})
const rank=i=>i>=firstNew?[24,44,62,76,88].filter(n=>i-firstNew>=n).length:i>=100?5:i>=94?4:i>=80?3:i>=65?2:i>=50?1:i>=30?0:i<5?0:i<10?1:i<13?2:i<16?3:i<23?4:5
const finals=[10,14,94,97,27,100]
const finalStage=n=>n%13===12
const boss=n=>n<0||n>=78?-1:finalStage(n)?finals[Math.floor(n/13)]:(n+1)%5===0?14+(n+1)/5:-1
const food=[100,300,800],fruit=['새싹','열매','별사탕']
const need=lv=>100+lv*20
const unlock=[1,1,1,1,2,4,6,8]
const accountLevel=s=>1+Math.floor(s.accountXP/100)
const capacity=s=>unlock.filter(n=>accountLevel(s)>=n).length
const abilities=`도약킥:dash 빙판질주:ice 대나무방벽:guard 봄날의노래:heal 여우불:fire
냥냥펀치:double 충직한호위:guard 도토리포격:blast 숲의화살:pierce 양털담요:heal
왕의포효:stun 무리사냥:hunt 급강하:dash 맹호연격:double 등껍질반격:thorn
불꽃쇠뇌:fire 눈발기습:ice 별빛주문:bolt 빙하분쇄:stun 생명의뿔:heal
폭풍날개:blast 해일:wave 서리숨결:ice 혼불흡수:drain 성광정화:chorus
불사화염:fire 황금벼락:bolt 심연포식:drain 섬광발톱:double 천록의축복:chorus
재빠른앞니:double 도토리난사:pierce 가시갑옷:thorn 통나무방벽:guard 조약돌물결:wave
땅굴기습:dash 발톱반격:thorn 독가스:poison 송곳니사냥:hunt 솜털치유:heal
바위뿔:dash 진흙갑옷:guard 힘찬박치기:stun 날개돌진:dash 뒷발차기:wave
경계울음:stun 물방울화살:pierce 새벽울음:chorus 현란한깃털:stun 호수의기도:heal
혀채찍:double 꼬리후려치기:wave 맹독송곳니:poison 단단한집:guard 집게반격:thorn
유빙방패:guard 초음파:wave 먹물구름:poison 거대한파도:blast 피의추적:hunt
유칼립투스:heal 권투연타:double 느린회복:drain 봉술난무:double 긴목일격:pierce
대지울림:stun 강철뿔:dash 강물폭발:blast 무리돌격:dash 설산가죽:guard
줄무늬질주:dash 모래폭풍:blast 포근한양털:heal 엄니돌파:pierce 초원도약:dash
전광질주:double 눈밭잠복:ice 밤의사냥:hunt 뼈분쇄:drain 파수꾼:guard
분홍물결:wave 무지개부리:pierce 메아리노래:chorus 장수의춤:heal 매의강습:dash
죽음의회전:double 독설:poison 독니:poison 전갈침:poison 장갑반사:thorn
전기방전:bolt 협동포위:hunt 얼음나선:ice 상아방벽:guard 집게압박:stun
달빛흡수:drain 눈보라:ice 화염갈기:fire 꽃의가호:chorus 오색섬광:bolt
천둥사슬:bolt 영구동토:ice 세계수결계:aegis 달빛고래송:chorus`.split(/\s+/).map(x=>x.split(':'))
abilities.push(...newFriends.map(([,name,effect])=>[name,effect]))
const skill=i=>abilities[i][0],kind=i=>abilities[i][1]
const elements=['불','물','자연','빛','어둠'],favored=[2,0,1,4,3]
const elementIds=names.map((n,i)=>{
 if(i<5)return [2,1,0,3,4][i]
 if(/불사조|화염|용암|불여우|불도마뱀|주작|태양|지옥견|붉은|사막/.test(n)||kind(i)==='fire')return 0
 if(/흑|그림자|박쥐|까마귀|심해|코브라|전갈|펜리르/.test(n)||kind(i)==='poison')return 4
 if(/물|바다|고래|해룡|청룡|얼음|빙하|설표|서리|북극|상어|해마|금붕어|잉어|개구리|두꺼비|문어|돌고래|수달|산호|가오리|랍스터|꽃게|흰동가리|복어/.test(n)||['ice','wave'].includes(kind(i)))return 1
 if(/별|달빛|금섬|황룡|유니콘|은하|천호|천룡|혜성|백호|반딧불|무지개/.test(n)||['bolt','heal','chorus'].includes(kind(i)))return 3
 if(/숲|대지|꽃|나무|풀|사슴|거북|청록|잎|연꽃|비취/.test(n)||['thorn','aegis'].includes(kind(i)))return 2
 return [2,0,3,4,2,1][i%6]
})
// Keep species names immutable for the movement profiles and saved IDs.
const evolvedNames=(()=>{
 const special={토리:'새싹',포포:'파도',바오:'홍염',삐유:'햇살',루비:'월영',불사조:'태양',흑룡:'심연',청룡:'해일',유니콘:'성광',구미호:'환영',치타:'질풍'}
 const titles=[
  ['홍련','적염','불꽃','열풍','화산','불빛'],
  ['물결','산호','서리','해일','푸른','빙하'],
  ['초록','숲빛','이슬','덩굴','새잎','새봄'],
  ['별빛','광휘','햇살','새벽','황금','여명'],
  ['그믐','밤빛','월영','흑야','황혼','자색']
 ]
 return names.map((name,i)=>{
  const choices=titles[elementIds[i]].filter(t=>!name.startsWith(t))
  return (special[name]||choices[i%choices.length])+' '+name
 })
})()
function affinity(i,j){
 const a=elementIds[i],b=elementIds[j]
 return favored[a]===b?1.2:favored[b]===a?.9:1
}
const missions=[
 {label:'전투에서 친구 소환',target:5,gold:100},
 {label:'모험 승리',target:1,gold:150},
 {label:'전투 완료 (승패 무관)',target:3,tickets:1}
]
const sortedIds=names.map((_,i)=>i).sort((a,b)=>rank(a)-rank(b)||a-b)
const support=i=>['chorus','heal','aegis'].includes(kind(i))
const tank=i=>['thorn','guard','aegis'].includes(kind(i))
const ranged=i=>['pierce','fire','poison','bolt','ice','wave','blast'].includes(kind(i))
const typeName=i=>tank(i)?'탱커':support(i)?'치유':
 ['fire','bolt','ice'].includes(kind(i))?'마법사':ranged(i)?'원거리 딜러':'근거리 딜러'
const effects={
 dash:'첫 타격 피해 2배',ice:'대상 이동과 공격을 1초간 감속',
 guard:'받는 피해 30% 감소',heal:'부상당한 아군 한 명 회복',
 fire:'화염탄 명중 후 2초간 화상',double:'추가 타격으로 45% 피해',
 blast:'주변 적에게 65% 폭발 피해',pierce:'뒤쪽 적에게 75% 관통 피해',
 stun:'세 번째 공격마다 0.8초 기절',hunt:'체력 절반 이하 적에게 2배 피해',
 thorn:'직접 받은 피해의 35% 반사',bolt:'주변 적 둘에게 85% 번개 피해',
 wave:'공격할 때 적을 32만큼 밀어냄',drain:'공격력의 40%만큼 체력 회복',
 chorus:'사거리 안 아군 전체 회복',poison:'중독으로 3초간 지속 피해',
 aegis:'아군 전체에 30% 피해 감소 부여'}
for(let i=0;i<names.length;i++){
 const r=rank(i)
 cost[i]=[6,9,12,16,20,32][r]+i%4
 if(i<5){if(i===4)range[i]=190;continue}
 hp[i]=[135,190,265,345,445,730][r]+(tank(i)?70:0)
 power[i]=[24,33,43,55,68,110][r]

 range[i]=support(i)?210:ranged(i)?225:78
}
const stats=(i,lv)=>({attack:Math.floor(power[i]*(10+lv)/10),health:Math.floor(hp[i]*(10+lv)/10)})

const strength=r=>[1,1.12,1.25,1.4,1.6,2][r]
if(typeof module!=='undefined')module.exports={evolvedNames,affinity,missions,elements,elementIds,typeName,leftBase,rightBase,laneLength,food,need,capacity,accountLevel,finalStage,sortedIds,kind,support,effects,stats,strength,names,cost,hp,power,speed,range,rank,boss,total,reward}
