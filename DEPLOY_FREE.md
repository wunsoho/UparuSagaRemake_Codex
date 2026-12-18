# 새잎 원정대 무료 배포

개인 비상업용으로 Vercel Hobby와 Neon Free를 사용한다. Render 가입은 필요 없다. 무료 사용량을 넘으면 접속이 제한될 수 있다. 유료 전환이나 결제 수단 등록이 요구되면 중단하고 선택한 요금제를 확인한다.

1. [Vercel 가입](https://vercel.com/signup)에서 Hobby를 선택하고 GitHub로 로그인한다.
2. [새 프로젝트](https://vercel.com/new)에서 GitHub 접근을 이 저장소에 허용하고 wunsoho/UparuSagaRemake_Codex를 Import한다. main 브랜치와 Root Directory **./** 를 유지한다. Framework Preset은 Other로 둔다. 빌드와 출력은 루트 vercel.json을 따른다. Deploy를 누른다.
3. 프로젝트의 Storage → Create Database에서 Neon Postgres를 선택한다. 필요한 경우 Neon 가입과 연결을 승인하고 Free를 고른다. 서버 함수와 DB는 가능하면 같은 지역을 선택한다. Connect Project에서 이 프로젝트의 Production에 연결한다.
4. Settings → Environment Variables에 DATABASE_URL 또는 POSTGRES_URL이 있는지 확인한다. 없다면 Neon의 풀링 연결 문자열을 DATABASE_URL로 Production에 저장한다. 비밀번호가 포함되므로 채팅이나 깃에 올리지 않는다.
5. Deployments에서 최신 main 배포의 메뉴 → Redeploy를 누른다. 프로젝트 Domains에 표시된 vercel.app 주소를 사용한다. DB 연결 전에는 게임 접속이 되지 않는다. 첫 접속 때 테이블이 생성되며 절전 후 첫 응답은 느릴 수 있다.
6. PC에서 게임 계정을 만들고 휴대폰에서 같은 주소로 로그인해 진행도를 확인한다. iPhone Safari에서는 공유 → 홈 화면에 추가, Android Chrome에서는 메뉴 → 홈 화면에 추가를 사용한다.

기존 로컬 SQLite 데이터는 자동 이전되지 않는다. 새 서버에서 게스트 기록은 브라우저에 저장된 키로 찾으므로 기기를 옮기기 전에 회원가입한다. Preview 테스트에는 별도 DB를 사용한다.

## 개발 검증

Node.js 24에서 npm ci 후 npm test로 게임 규칙을 검증한다. 별도의 빈 PostgreSQL 테스트 DB 주소를 TEST_DATABASE_URL 환경 변수에 설정하고 node --test Tests/vercel.test.cjs 를 실행한다. 테스트는 계정과 전투 데이터를 생성한다.
