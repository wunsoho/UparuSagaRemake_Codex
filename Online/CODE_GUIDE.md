# 새잎 원정대 코드 읽기

현재 Vercel에 배포하는 웹 게임은 이 폴더와 [api/play.js](../api/play.js)에 있다. 처음에는 아래 예시를 따라가 보자. 파일에서 함수 이름을 검색하면 바로 위에 한국어 설명이 있다.

## 소환 카드 한 번 누르면 어떤 일이 생길까?

1. [index.html](public/index.html)에서 `send('summon',i)`를 찾는다. 가로 화면의 `drawHud`와 세로 화면의 `mobileControls`가 같은 명령을 보낸다. 여기서 `i`는 누른 카드의 캐릭터 번호다.
2. 같은 파일의 `send`는 서버를 기다리는 동안 화면에 먼저 소환을 보여 준다. `sync`가 대기열에서 명령을 꺼내 보낸다. 토리라면 요청 경로는 `/play?a=summon&v=0`이다.
3. 운영 서버의 [play](../api/play.js)는 로그인 정보를 확인하고 PostgreSQL에서 해당 계정의 저장 기록을 읽는다. 로컬 실행 시에는 [server.js](server.js)가 SQLite로 이 역할을 한다. 두 서버 모두 [engine.js](engine.js)를 호출한다.
4. 엔진의 `advance`가 지난 시간만큼 전투를 진행한다. 여전히 전투 중이면 `summon`에서 [combat.js](public/combat.js)의 `summon`을 호출한다. 이때 편성 여부와 재사용 대기 시간, 파괴전의 마나를 검사한다. 섬멸전에서는 한 번 쓴 카드에 -1을 기록한다.
5. 서버가 결과를 저장하고 돌려준다. 브라우저의 `reconcile`은 이 결과에 맞춰 화면을 보정한다. `simulate`가 프레임 사이 위치를 계산하고 `draw`가 캐릭터를 그린다.

소환소에서 캐릭터를 뽑는 과정은 별도다. `purchase`에서 시작해 [economy.js](economy.js)의 `buy → grade → grant`를 거친다. 결과를 보여 주는 알 깨짐 연출은 `index.html`의 `hatch`다.

## 바꾸고 싶은 기능으로 찾기

| 기능 | 먼저 볼 곳 | 함께 확인할 곳 |
|---|---|---|
| 로그인·회원가입 | [index.html](public/index.html)에서 `account` | [운영 인증](../api/play.js)과 [로컬 인증](accounts.js) |
| 월드·스테이지·보스 순서 | [data.js](public/data.js)의 `finals`, `boss`, `isElimination` | [combat.js](public/combat.js)의 `deploy`와 `tick`이 등장 시점을 정한다 |
| 마나·덱 슬롯 | [data.js](public/data.js)의 `manaCap`, `unlock` | 시작 마나는 [engine.js](engine.js)의 `start`, 회복은 `combat.js`의 `tick` |
| 캐릭터 능력치와 속성 | [data.js](public/data.js)의 `stats`, `affinity` | [combat.js](public/combat.js)의 `unitStats`에서 리더와 적 난이도 보정 |
| 공격·치유 효과 | [data.js](public/data.js)의 `kind`, `signaturesById`, `remedies` | [combat.js](public/combat.js)의 `specialize`, `remedy`, `hurt` |
| 소환 확률·가격·합성 | [economy.js](economy.js)의 `grade`, `offers`, `fuse` | `index.html`의 `summonShop`, `fusionView` 안내 문구 |
| 전투 보상·별점·MVP | [economy.js](economy.js)의 `finish`와 [expedition.js](expedition.js)의 `report` | `index.html`의 `showLoot`, [journal.js](public/journal.js)의 `battleReport` |
| 출석·미션·업적 | [economy.js](economy.js)의 `calendar`, `checkIn`과 [미션 목록](public/missions.js) | [서버 미션](missions.js)에서 카운트와 수령 처리 |
| 프로필·친구·지원 영웅 | [community.js](public/community.js)와 [social.js](social.js) | [combat.js](public/combat.js)의 `assist` |
| 우편·공지 | [우편 운영 안내](MAIL.md)와 [expedition.js](expedition.js)의 `inbox` | 공지 본문은 `index.html`의 `bulletin`, 표시 방식은 [presentation.js](public/presentation.js)의 `openNews` |
| 음악과 효과음 | [sound.js](public/sound.js)의 `scores`, `play` | `index.html`의 `attackFX`가 타격음을 재생한다 |
| 화면 크기와 버튼 | [index.html](public/index.html)의 상단 스타일과 `btn` | [storybook.css](public/storybook.css)의 HTML 버튼과 `mobileControls` |

## 황룡의 공격을 예로 보는 동작과 효과

- **몸의 움직임**은 [forms.js](public/forms.js)에서 ‘금빛뇌탄’을 검색한다. 뒤의 `rear coil spit rise`가 준비부터 복귀까지 네 자세다. `poses`의 공용 자세를 바꾸면 같은 자세를 쓰는 다른 캐릭터도 변한다.
- **보이는 번개**는 [presentation.js](public/presentation.js)의 `basicStrike → thunderShot → discharge`를 따라간다. 도감의 [showcaseHero](public/journal.js)와 실제 전투가 같은 효과를 쓰지만 크기와 표적 위치는 다르다.
- **실제 피해와 특성**은 [combat.js](public/combat.js)에서 `bolt`와 `thunder`를 찾는다. 번개 줄기의 개수를 바꿔도 피해 횟수는 그대로다.

## 자주 헷갈리는 값

| 코드 | 의미 |
|---|---|
| `save`, `state` | 보유 캐릭터·재화 등 계정 기록과, 이를 포함해 현재 장면과 전투까지 담은 상태 |
| `i`, `uid` | 도감 번호와 전투 개체 번호. 같은 캐릭터를 두 번 소환하면 i는 같고 uid는 다르다 |
| `stage`, `region` | 전체 스테이지와 월드의 0부터 시작하는 번호. 2-1은 stage 13, region 1 |
| `rank(i)`, `save.lv[i]` | 화면에 보이는 별과 캐릭터 레벨보다 각각 1 작다. 계정 레벨은 1부터 시작한다 |
| `acc`, `time` | 계산하지 않은 시간은 밀리초, 전투 경과 시간은 초다. 한 번의 tick은 20ms다 |

규칙 수정 후에는 저장소 루트에서 `npm test`로 검사한다. 화면 모양과 소리는 도감 시연과 실제 전투에서도 확인한다.
