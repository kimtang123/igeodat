# 이거닷!!! — 작업 메모

유튜브에서 "이거다" 싶었던 영상을 **내 카테고리로** 담아 두고, 필요할 때 느린 배속·
구간 반복·프레임 단위로 꺼내 보는 개인용 PWA. 처음에는 골프 레슨 전용이었지만
일반용으로 바꿨다 — 운동 레슨일 수도, 집수리일 수도, 등기부등본 떼는 법일 수도 있다.
유튜브 '나중에 볼 동영상'과 다른 점은 담을 때 **핵심 한 줄**을 강제로 적게 하는 것.

- 주소: https://kimtang123.github.io/igeodat/
- 저장소: `kimtang123/igeodat` (GitHub Pages, `main` 브랜치 루트)

## 파일

`index.html` 하나에 UI·로직·상태가 다 들어 있다(약 2,400줄, 바닐라 JS, `<script>` 한 덩어리).
쪼개지 않는 것이 이 프로젝트의 선택이다. 나머지는 PWA 껍데기다.

```
index.html              앱 전부
sw.js                   서비스 워커. VERSION 상수를 올려야 새 버전이 깔린다
version.txt             bump-version.sh 가 쓰는 배포 시각
manifest.webmanifest    설치 정보, 바로가기
vendor/firebase.js      Firebase SDK 묶음(esbuild, 압축 72KB) — 동기화 켤 때만 받는다
firestore.rules         보안 규칙 원본(콘솔에 붙여넣는 용도, 배포는 수동)
.nojekyll               없으면 Jekyll 이 vendor/ 를 통째로 빼먹는다. 지우지 말 것
```

## 작업 흐름

작업본은 `/home/user/igeodat`, 깃 클론은 `/home/user/repo`. **클론에서 직접 고치지 말고**
작업본에서 고친 뒤 복사해서 커밋한다. `/home/user/igeodat` 을 지우려 하면 안전장치에 막힌다.

배포할 때 **버전을 두 군데 올려야 한다.** 하나만 올리면 설치된 앱이 안 바뀐다.

```bash
cd /home/user/igeodat && sed -i 's/igeodat-vNN/igeodat-vNN+1/' sw.js && ./bump-version.sh
cd /home/user/repo && git pull -q --ff-only
cp /home/user/igeodat/{index.html,sw.js,version.txt,README.md,manifest.webmanifest} .
git add -A && git -c user.name=kimtang123 -c user.email=kimtang123@users.noreply.github.com commit -F - <<'MSG'
...
MSG
git push -q origin HEAD
# 확인: gh api repos/kimtang123/igeodat/deployments --jq '.[0].id' → .sha → statuses .[0].state
```

## 상태

localStorage `igeodat.v1` 에 글이, IndexedDB `igeodat`/`blobs` 에 폰 영상 파일이 들어간다
(`vid:<id>`, `thumb:<id>`). 동기화 상태는 localStorage `igeodat.sync` 에 따로 둔다.

```js
S = { cats, sort, srcf, tab, queue, sessions, tomb, vids:[{
       id, src:"yt"|"local", vid, kind:"long"|"short", start, title, point, cat,
       addedAt, lastAt, updatedAt, fps, bookmarks, notes, lines,
       loopA, loopB, effect, review, doneToday, cc, size, secs }] }
```

`load()` 안에서 마이그레이션을 한다. **`load()` 는 자기보다 뒤에 선언된 const 를 건드리면 안 된다**
— TDZ 로 앱이 통째로 죽은 적이 있다.

## 동기화 (Firebase)

Firebase 프로젝트는 **`igeodot`** (저장소 이름 `igeodat` 과 철자가 다르다). Spark 무료 요금제.
웹 설정값은 공개용이라 `index.html` 에 그대로 들어 있고, 보안은 규칙이 책임진다.

기본값 꺼짐. 켜면 익명 로그인부터 하고, 그때 비로소 `vendor/firebase.js` 를 받는다.
**영상 하나가 문서 하나**(`users/{uid}/videos/{id}`). 한 덩어리로 올리면 나중에 저장한 기기가
다른 기기의 수정을 통째로 덮어쓴다. 지운 영상은 `{deleted:true}` 묘비로 남긴다 —
안 그러면 아직 그 영상을 가진 기기가 도로 올려서 되살아난다.

**글만 올라간다.** `src:"local"` 인 폰 영상은 푸시도 풀도 건너뛴다.

바뀐 것만 올리려고 영상마다 FNV-1a 지문을 떠서 `SY.shadow` 와 비교한다.
**지문에서 `updatedAt` 은 뺀다** — 넣으면 도장 찍는 행위가 또 변경으로 보여 끝이 없다.
받을 때는 `updatedAt` 이 큰 쪽이 이기고, 카테고리는 합집합으로 합친다.

익명만으로는 기기마다 계정이 따로 생겨 백업일 뿐이다. 폰과 PC가 같은 목록을 보려면
양쪽에서 **구글 계정 연결**(`linkWithPopup`)을 해야 한다. 이미 다른 기기에서 연결한
계정이면 `signInWithPopup` 으로 갈아타고 처음부터 맞춘다.

콘솔에서 해 둔 것: 익명 로그인 사용, 구글 로그인 사용, 승인된 도메인에 `kimtang123.github.io`,
`firestore.rules` 게시. 규칙은 본인 uid 자리만 읽고 쓰게 한다(남의 자리·비로그인 403 확인함).

**전체 초기화는 이 기기만 비우고 동기화를 끈다.** 클라우드는 건드리지 않는다.

## 테스트

Playwright + 헤드리스 크로미움. 스크래치패드(`/tmp/.../scratchpad`)에 스위트가 있는데
**세션이 끝나면 사라진다.** 살릴 생각이면 저장소에 넣어야 한다.

```bash
python3 ghserver.py 8099 /home/user/igeodat   # 자주 죽으니 그때그때 다시 띄운다
node <스위트>.js | grep -q 'ERRS \[\]'          # 통과 판정
```

스위트: `catch3`(담기 모달) `catch1`(붙여넣기) `src1`(보기 줄) `del1`(삭제) `full1`(전체화면)
`loc3`(폰 영상) `back1` `backkey4`(백키) `sort1` `wide1` `order1` `cam1` `hold1`(프레임 길게)
`thumb2` `sync1`(가짜 Firestore 로 기기 3대 흉내) `live1`(진짜 서버 왕복).

`sync1`/`live1` 의 요령: 앱의 `fbLoad` 는 전역 함수라 **페이지 로드 뒤** `page.evaluate` 로
덮어써야 한다(`addInitScript` 는 앱 스크립트가 나중에 덮어버려 안 먹는다). 기기 교체는
`igeodat.v1`·`igeodat.sync` 만 지우고 새로고침하면 된다 — Firebase 인증은 IndexedDB 에
남으므로 같은 uid 로 이어진다. 목록 선택자는 `.vcard[data-open]` 을 써야 온보딩 예시 카드가
안 섞인다.

## 이 환경의 제약

프록시가 막는 것: `youtube.com`, `i.ytimg.com`, oembed, `www.gstatic.com`, `supabase.co`,
그리고 **`kimtang123.github.io` 자체**(배포본을 여기서 열어볼 수 없다). 테스트에서는
`page.route` 로 유튜브를 가짜로 세운다. Firebase 를 고른 이유가 이것이다 —
`*.googleapis.com` 은 열려 있어서 여기서 실제로 돌려볼 수 있다.

안 되는 것으로 결론 난 것: **안드로이드 최근 앱 화면 가림막.** 썸네일을 찍는 시점이
`visibilitychange` 보다 빨라서 웹에서는 늦는다. `FLAG_SECURE` 는 네이티브 전용.
한 번 넣었다가 되돌렸다(5a19019).

커밋은 `kimtang123` / `kimtang123@users.noreply.github.com` 으로 한다.
**모델 이름을 커밋 메시지·코드 주석 등 저장소에 들어가는 것에 넣지 않는다.**

## 남은 일

- 프로 ↔ 수강생 모델(코치가 영상·코멘트를 학생에게 보내는 것). 사용자가 "나중에" 로 미뤄 둠
- 테스트로 생긴 익명 계정·문서가 Firestore 에 남아 있다. 규칙상 토큰 없이는 못 지우니
  콘솔에서 수동으로 치워야 한다: `m9MHGdruvOZZrgF5sBelBABom7x2`,
  `XSqvrHICBGPLMOVYVxHby9L1HUU2`, `dout84qSPRTedrzss6fwXconpAC2`(데이터 없음)
