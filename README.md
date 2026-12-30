> **게임 코드 읽기** · [한국어 기능별 안내서](Online/CODE_GUIDE.md)에서 화면, 전투, 저장, 보상을 담당하는 파일과 함수를 찾을 수 있습니다.

> **PC·모바일 무료 배포**는 [Vercel과 Neon 연결 안내](DEPLOY_FREE.md)를 따라 저장소 루트에서 진행하세요.

> **최신 플레이 버전**은 [Online](Online/) 폴더에 있습니다. [Codex 개발 및 실행 안내](CODEX_HANDOFF.md)를 먼저 확인하세요.

# 새잎 원정대 · Unity 전투 프로토타입

Unity Hub에서 이 폴더를 기존 프로젝트로 추가하고 Unity 6 LTS (6000.0.62f1)로 연다. Assets/Main.unity를 열고 Play를 누른다. 최초 실행 시 Unity가 기본 설정 및 임포트 정보를 생성한다.

모험 시작 → 지도 → 대기할 친구 1명 선택 → 전투 시작. 하단 카드를 클릭하거나 탭하면 마나를 소비해 소환한다. 바오로 전선을 세우고 포포로 공격한 뒤 토리와 삐유를 합류시켜 보자. 2지역은 적 10마리 처치, 1·3지역은 적 기지 파괴가 목표다. 승리하면 지도에서 다음 지역을 선택하고 덱 편성 화면에서 강화할 수 있다. 진행도, 덱, 강화는 PlayerPrefs에 저장된다.

## 에디터 없이 전투 검증
.NET 8 SDK로 루트에서 아래 명령을 실행한다.

- 자동 검사 — `dotnet run --project Tests`
- 콘솔 연습 — `dotnet run --project Tests -- --play`

연습 모드는 같은 Battle.cs로 진행하며 숫자 1~5로 소환을 지시하고 Enter로 1초 전진한다. 여러 숫자를 입력하면 순서대로 가능한 소환만 처리한다. q로 종료한다. 전투 검증용이므로 덱 제한, 강화, 저장은 적용되지 않는다.

references는 내부 참고 자료로 배포 대상에서 제외한다. 실제 게임 이미지는 Assets/Resources에 있다. 나눔고딕 Bold는 Google Fonts에서 가져왔으며 Assets/OFL.txt를 함께 보관한다.
