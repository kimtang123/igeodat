# 테스트

Playwright + 헤드리스 크로미움. 이 환경에는 둘 다 미리 깔려 있어서
`npm install` 없이 `require('playwright')` 가 그냥 된다.

```bash
./run.sh          # 15종 (기본)
./run.sh live     # + live1 — 진짜 Firebase 까지 왕복
node del1.js      # 하나만 — 단, serve.py 를 먼저 띄워야 한다
python3 serve.py 8099 ..
```

`run.sh` 가 서버를 띄우고 끝나면 내린다. 통과 판정은 출력에 `ERRS []` 가 있는지로 한다.

## 유튜브는 가짜로 세운다

이 환경에서는 `youtube.com`, `i.ytimg.com`, oembed 가 프록시에 막힌다. 그래서 각 스위트가
`page.route` 로 IFrame API 를 가짜 플레이어로 바꿔치기하고 썸네일·oembed 요청은 끊는다.
그 가짜 플레이어가 `YTSTUB` 이고, `seekTo`/`getCurrentTime` 만 진짜처럼 굴어서
프레임 이동·구간 반복 검사가 통과한다.

## 목록

| | 무엇을 보나 |
|---|---|
| `catch1` | 링크 붙여넣기, oembed 가 죽어도 담기는지 |
| `catch3` | 담기 모달 — 열고 닫을 때 뒤 목록이 밀리지 않는지 |
| `src1` | 보기 줄(전체·유튜브·내 영상), 카테고리·검색과 함께 걸리는지 |
| `del1` | 리스트 삭제(두 번 눌러야 지워지는 것), IndexedDB 까지 지우는지 |
| `full1` | 전체화면, 나올 때 캔버스가 다시 맞는지 |
| `loc3` | 폰 영상 담기·재생 |
| `thumb2` | 폰 영상 썸네일 |
| `cam1` | 지금 찍기 |
| `hold1` | 프레임 버튼 길게 누르기 |
| `sort1` | 정렬 3종 |
| `order1` | 최근 담은 것이 맨 위인지 |
| `wide1` | 가로로 안 넘치는지 (320~1280) |
| `back1` | 플레이어에서 ← 눌렀을 때 왔던 탭으로 가는지 |
| `backkey4` | 안드로이드 백키 |
| `sync1` | 동기화 — 가짜 Firestore 로 기기 3대 흉내 |
| `live1` | 동기화 — 진짜 Firebase 왕복 |

## 동기화 테스트의 요령

**`fbLoad` 는 페이지가 뜬 뒤에 덮어써야 한다.** `addInitScript` 로 미리 심으면 앱 스크립트의
함수 선언이 나중에 덮어버려서 안 먹는다. `page.evaluate` 로 로드 후에 바꿔치기한다.

**기기를 바꾸는 흉내**는 `igeodat.v1` 과 `igeodat.sync` 만 지우고 새로고침하면 된다.
Firebase 인증은 IndexedDB 에 남으므로 같은 계정으로 이어진다 — "같은 사람의 다른 기기" 가
정확히 이 상태다. `sync1` 은 가짜 서버를 localStorage 에 둬서 새로고침해도 남게 했다.

**목록 선택자는 `.vcard[data-open]`** 을 쓴다. 그냥 `.vcard` 로 잡으면 아무것도 없을 때
나오는 온보딩 예시 카드가 섞여 들어온다.

`live1` 은 실제 프로젝트(`igeodot`)에 익명 계정과 문서를 만든다. 규칙상 그 계정의 토큰
없이는 지울 수 없으니, 콘솔에서 치우거나 그냥 두거나 둘 중 하나다. 평소에는 `sync1` 로 충분하다.
