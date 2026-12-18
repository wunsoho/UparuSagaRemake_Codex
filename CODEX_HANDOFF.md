# Codex 앱에서 새잎 원정대 이어서 개발하기

저장소를 복제한 뒤 이 문서와 AGENTS.md가 있는 폴더를 프로젝트로 연다. 최신 플레이 버전은 Online/ 아래의 Node.js 24 + SQLite 서버와 HTML Canvas 클라이언트다. 루트 Unity 프로젝트와 SeedExpedition.html은 초기 버전이다. 진행 내역은 PROGRESS.md의 아래쪽이 최신이다.

## 실행과 검증

Node.js 24를 설치한 상태에서 프로젝트 루트 기준으로 실행한다. 게임 실행에 npm install은 필요 없다.

```sh
cd Online
node --test accounts.test.js combat.test.js economy.test.js growth.test.js test.js
node server.js
```

서버가 실행 중일 때 http://localhost:3000/ 으로 접속한다. 새 로컬 DB가 만들어지므로 처음에는 새 계정 상태다. PORT와 DB_PATH로 포트와 저장 파일 경로를 바꿀 수 있다. 계정 DB와 세션, 클라우드 실행 환경과 채팅은 저장소에 포함되지 않는다. 실제 DB는 Git에 올리지 않는다.

## 구현 위치

- Online/public/index.html에 UI, 캐릭터 모션, 가로 탐험 지도, 터치와 마우스 처리, 전투 예측이 있다.
- Online/public/data.js에 200종 스탯과 스킬, 6개 월드와 78개 전투의 규칙이 있다. 보유 기록 호환을 위해 기존 ID 순서를 유지한다.
- Online/public/combat.js는 클라이언트와 서버가 함께 사용한다. 섬멸전은 기지와 마나 없이 종류별 1회, 파괴전은 마나로 반복 소환한다.
- Online/engine.js, economy.js, accounts.js, server.js에서 진행, 성장, 합성, 소환, 로그인과 저장을 처리한다.
- Online/public/0.png부터 7.png까지가 게임용 이미지다. 캐릭터는 기존 2.png의 화풍과 조명, 자세를 유지한다. ArtSources의 신규 96종 원화 4장은 e493, 2399, b2c2, b77a 순서로 Online/tools/companions.js에 전달해 6.png를 만든다. 이 선택 작업에는 sharp가 필요하다. 55729는 지도 원화다.
- 무료 공개 배포는 [배포 안내](DEPLOY_FREE.md)대로 저장소 루트를 Vercel에 연결한다. Online 하위의 별도 설정은 이전 Render 연동용이다.

## 다음 작업

먼저 위 테스트와 로컬 실행을 확인하고 사용자의 다음 요청에 따라 수정한다. 플레이 가능한 상태를 유지하고 변경 사항과 검증 결과를 PROGRESS.md에 추가한다. 모바일 실기기 성능과 고등급 덱의 후반 난이도는 추가 검증 대상이다.
