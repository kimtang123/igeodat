# vendor/firebase.js 다시 만들기

```bash
npm install
npm run build        # → ../../vendor/firebase.js
```

`entry.js` 에 적힌 것만 묶는다. 앱에서 쓰지 않는 것을 넣으면 그만큼 커지니 늘리지 말 것.

**Firestore 는 `firestore/lite` 를 쓴다.** 전체판과 비교하면:

| | 원본 | gzip |
|---|---|---|
| `firestore` 전체 | 731KB | 202KB |
| `firestore/lite` | 277KB | **72KB** |

전체판이 큰 이유는 오프라인 캐시를 들고 다니기 때문인데, 이 앱은 이미 localStorage 가
원본이라 그 캐시가 같은 자료의 두 번째 복사본이 된다. 오프라인에 못 올린 것은
지문 비교(`SY.shadow`)로 다음 기회에 저절로 다시 올라가므로 lite 로 충분하다.

`index.html` 에서 **동기화를 켤 때만** `import()` 로 받아 간다. 켜지 않으면 받지도 않는다.
