# 하루안부 — 내 폰에만 저장하는 몸 상태 기록 (PWA)

성인 수면·컨디션 기록부터 아이 체온·해열제·증상까지 **사실만 간단히** 남기고, 최근 48시간을 **1장 요약표**로 정리해 보여 주는 모바일 웹앱(PWA)입니다.

- **비진단·사실 기록 전용** — 증상 검색, 병명 추측, 의학적 해석·판단, 약 복용 권고 기능은 넣지 않았습니다. 해열제는 성분별 마지막 복용 시각과 경과 시간만 사실대로 표시합니다.
- **100% 내 폰 저장** — 회원가입·서버 저장·외부 API 호출이 없습니다. 모든 기록은 브라우저 `localStorage`에만 남습니다. 예외는 사용자가 직접 `[의견 보내기]`를 눌렀을 때 설문 3문항만 Google Forms로 보내는 **선택적 의견 보내기**(v1.1.12)뿐이며, 이때도 체온·증상·약·메모·아이 정보 같은 기록은 함께 보내지 않습니다.
- **성인·아동 완전 분리** — 성인 기록과 아동 기록이 서로 다른 열쇠에 따로 저장됩니다. 상단 탭(`성인 · 본인` / `아동 · 우리 아이`)을 누르거나, 본문을 손가락으로 좌우로 쓱 밀어(왼쪽으로 밀면 아동, 오른쪽으로 밀면 성인) 옮길 수 있습니다. **v1.1.9부터는 손가락이 움직이는 동안 화면이 손끝을 부드럽게 따라오고**(축 고정 드래그 · 따라오기 0.85배 · 최대 180px · 반대 방향 고무줄 28px), 손을 떼면 기준(가로 56px 이상, 또는 32px 이상 빠른 튕김 260ms 미만)을 넘었을 때 새 화면이 0.30s `cubic-bezier(0.22, 1, 0.36, 1)`로 밀려 들어오며, 못 넘기면 0.24s 스프링으로 제자리에 돌아옵니다. 세로 손짓(축 고정 시 `|dy| ≥ |dx| × 0.9`)은 스크롤에 그대로 맡기고, 입력칸·글상자 안의 커서 이동, 모달·첫 안내·1장 요약표가 열려 있을 때는 동작하지 않습니다. 성인 ↔ 아동을 옮길 때 효과음은 **없습니다(v1.1.22 — 화면 전환음을 완전히 제거(무음))**. v1.1.21의 아주 짧은 나무 톡 'Wood Tap'(`assets/tap.mp3`)을 비롯해 그동안의 전환음(`assets/swipe.mp3`·`assets/drop.mp3`·`assets/shutter.mp3`·Web Audio 합성음)과 오디오 관련 코드(`TAP_SRC`·`TAP_VOLUME`·`getTapAudio`·`preloadTapSound`·`playTapSound`), 오프라인 캐시 항목을 모두 삭제했습니다. 손가락을 따라오는 스와이프 드래그와 0.30s 슬라이드·0.24s 스프링백 애니메이션은 그대로 동작합니다. (v1.1.9~v1.1.13은 Web Audio API 합성음, v1.1.14~v1.1.15는 카메라 셔터음 파일, v1.1.16~v1.1.18은 합성 물방울 사인파, v1.1.19는 CC0 1.0 자연 입체 물방울 '퐁' 음원, v1.1.20은 CC0 1.0 종이/스와이프 '스윽~' 후시 파일, v1.1.21은 CC0 1.0 나무 톡 'Wood Tap' 파일이었습니다.)
- **개인정보 하드코딩 없음** — 공개 배포용 범용 앱으로, 특정인의 실명·이메일이 코드에 들어 있지 않습니다. 아이 기본 이름은 `우리 아이`이며 사용자가 직접 바꿀 수 있습니다.

## 파일 구성

| 파일 | 설명 |
| --- | --- |
| `index.html` | 앱 셸(헤더·본문·하단 버튼·모달 루트·토스트) |
| `styles.css` | 모바일 퍼스트(최대폭 480px), 성인 스카이·틸 / 아동 피치·테라코타 / 요약표 민트 테마. 모든 화면이 폰 한 화면(100dvh) 3단 구조(헤더 + 내부 스크롤 본문 + 분리된 하단 바). 나눔스퀘어라운드 400/700/800 굵기 위계, 메모 노트 카드, `color-scheme: light only`, 손끝 따라오는 스와이프(`touch-action: pan-y pinch-zoom`)와 0.30s 슬라이드 전환 |
| `app.js` | 안내 슬라이드, 설치 안내, 인앱 브라우저 자동 안내 배너, 끊기지 않는 연속 녹음(v1.1.23) 음성 입력 & 한국어 파서, 성인·아동 기록, 메모 노트 카드(불릿 줄바꿈·글자 수·비우기), 실시간 스와이프 드래그·스프링백, 화면 전환음 없음(v1.1.22 무음 — 오디오 코드·파일 전부 제거), 요약표(최근 3건 접기·더보기), 텍스트 복사, 저장 로직, 안드로이드 뒤로가기 대응(v1.1.24 — `BackNav`·`syncBackNav`) |
| `manifest.json` | PWA 설치 설정(아이콘·테마 색·standalone) |
| `sw.js` | 오프라인 캐시 서비스 워커(동일 출처 화면 자산만 캐시) |
| `privacy.html` | 개인정보 처리방침(서버 저장 없음·로컬 전용 안내) |
| `icons/icon-192.png`, `icons/icon-512.png` | Pillow로 만든 틸+피치 하트/온도계 앱 아이콘 |
| `fonts/nanum-square-round.css` | 나눔스퀘어라운드 `@font-face` 3굵기(400 Regular / 700 Bold / 800 ExtraBold) 정의 |
| `fonts/nanum-square-round/NanumSquareRoundR.woff2`, `NanumSquareRoundB.woff2`, `NanumSquareRoundEB.woff2` | 앱 내부에서만 불러오는 한글 글꼴 3종(합계 705,884B, 외부 요청 없음). SIL Open Font License 1.1 · NAVER Corp. · Sandoll Communications — 라이선스 원문 `OFL.txt`, 받은 곳 `SOURCE.txt` |

## 실행 · 배포

정적 파일만으로 동작합니다. 서비스 워커와 음성 입력(마이크 권한)은 HTTPS(또는 localhost)에서만 동작합니다.

```bash
# 로컬 확인
cd web-apps/haru-anbu
python3 -m http.server 8000
# 브라우저에서 http://localhost:8000/index.html
```

배포는 GitHub Pages 등 정적 호스팅에 이 폴더를 그대로 올리면 됩니다. (저장소 생성·푸시는 상위 작업에서 진행)

## 주요 기능

- **첫 실행 3장 안내 슬라이드** — ① 내 폰 100% 저장·보안, ② 음성+터치 입력법, ③ 의학적 진단·해석 없음 주의. `다음부터 다시 보지 않기`(localStorage), 상단 `[안내]` 버튼으로 언제든 재오픈.
- **안드로이드 뒤로가기 대응 (v1.1.24)** — 폰의 뒤로가기 버튼·제스처를 눌러도 앱이 곧바로 닫히지 않고, 가장 위에 열린 것부터 닫거나 기본 화면으로 돌아갑니다. 열린 모달(첫 안내·`[i]` 안내·설치 안내·고정 메모·아이 정보·직접 입력·해열제 기록·의견 보내기·확인) → 1장 요약표 → 아동 탭 → 성인 `진료 후 약 경과` 탭 순서로 뒤에서부터 닫히며(요약표 위 의견 모달이면 모달만 닫고 요약표 유지), 아동 화면에서는 성인 화면으로, `진료 후` 탭에서는 `진료 전` 탭으로 돌아갑니다. 열린 것마다 `history.pushState`로 항목 하나를 쌓고 `popstate`에서 처리하며, 앱 안 버튼(X·건너뛰기·탭)으로 닫을 때는 `history.back()`으로 항목을 정리해 두 번 눌러야 닫히는 잔여 항목을 남기지 않습니다. 모달을 연 채 새로고침해도 앱 밖으로 튕겨 나가지 않습니다.
- **`[설치]` 안내** — `beforeinstallprompt`(`deferredPrompt`)가 준비된 브라우저에서는 `[설치]`를 누르면 안내 모달 없이 **브라우저 기본 설치 팝업이 바로** 뜹니다. 그 외에는 안드로이드 크롬 / 삼성 인터넷 / iOS 사파리 / 기타 안드로이드·아이폰 브라우저 / 카톡 등 인앱 브라우저 / 데스크톱 크롬·엣지를 구분해 `.info-list` 1·2·3 번호 카드로 아이콘 위치까지 상세 안내하고, 필요한 곳에 `[주소 복사]`·`[크롬으로 열기]`·`[삼성 인터넷으로 열기]` 버튼을 함께 보여 줍니다. 안드로이드 크롬 안내의 첫 문단은 `오른쪽 위 ⋮ 메뉴를 아래로 내려 ‘홈 화면에 추가’ 또는 ‘앱 설치’를 눌러 주세요`로 보완했고, 안드로이드(삼성 인터넷 제외) 모달 하단에는 탭 한 번으로 `com.sec.android.app.sbrowser`로 넘어가는 **`[삼성 인터넷으로 열기]`**(`#installOpenSamsung`, `data-action="inappOpenSamsung"`) 버튼을 함께 둡니다(크롬 모달은 `[삼성 인터넷으로 열기] · [확인]`, 기타 안드로이드 브라우저는 한 줄 전체 `[삼성 인터넷으로 열기]` + `[주소 복사] · [확인]`, 인앱 안드로이드는 2×2 4버튼 `[크롬으로 열기] [삼성 인터넷으로 열기] / [주소 복사] [확인]`). 삼성 인터넷 안내에는 `[설치]`가 실패했을 때의 우회 안내(오른쪽 아래 줄 3개(≡) → ‘현재 페이지 추가’ → ‘홈 화면’)를 덧붙이고, 안드로이드 인앱 안내 1단계에는 오른쪽 위 `⋮` 메뉴의 ‘다른 브라우저로 열기’ / ‘삼성 브라우저에서 열기’를 함께 안내합니다.
- **인앱 브라우저 자동 안내 배너** — 카톡(`KAKAOTALK`)·인스타그램(`Instagram`/`FBAN`/`FBAV`)·라인(`Line/`)·네이버(`NAVER(inapp`)·밴드(`BAND`)·다음(`DaumApps`) 인앱 브라우저 UA와 Android WebView 표준 토큰(`; wv)`·`WebView`)을 인앱으로 감지해 헤더 바로 아래 얇은 배너(`#inappBanner`)가 떠서 음성 입력·홈 화면 설치가 제한된다는 점과 크롬·삼성 브라우저·사파리로 열면 바로 쓸 수 있다는 점을 안내합니다. 홈 화면에 설치한 PWA(`standalone`)에서는 토큰이 있어도 인앱으로 보지 않으며, 일반 크롬·삼성 인터넷·사파리·데스크톱 브라우저 UA에서는 `hidden`입니다. 안드로이드는 `크롬이나 삼성 브라우저로 열면` 문구 + 보조 안내 `오른쪽 위(⋮) → 다른 브라우저 / 삼성 브라우저에서 열기` + **`[크롬으로 열기]`**(`#inappOpenChrome`, `intent://…;package=com.android.chrome;S.browser_fallback_url=…;end`) + **`[삼성 인터넷으로 열기]`**(`#inappOpenSamsung`, `data-action="inappOpenSamsung"`, `intent://…;package=com.sec.android.app.sbrowser;S.browser_fallback_url=…;end`) + `[주소 복사]`(버튼이 안 열리면 1.5초 뒤 `삼성 인터넷이 열리지 않으면 [주소 복사]…` 안내 토스트), iOS는 `오른쪽 위(또는 아래) ··· 메뉴 → Safari로 열기` 안내 + `[주소 복사]`. `✕`를 누르면 이번 세션 동안만 숨기고(`sessionStorage`), 1장 요약표(`.phone.is-summary`)에서는 배너를 숨겨 화면이 밀리지 않습니다.
- **의견 남기기 (v1.1.12 · v1.1.13 가시성 개선)** — 앱 화면 어디에도 만든 사람의 실명·소속·외부 링크는 표시하지 않습니다. ① 성인·아동 입력 본문 스크롤 맨 아래 `.fb-credit-row`의 **14px·800 굵기·높이 46px 알약 버튼** `💬 사용해보니 어떠신가요? 의견 남기기`(`.fb-credit-link`, `data-action="feedback"`, 테마 강조색 테두리 — 성인 틸 #4e8ea5 테두리+스카이 배경 / 아동 테라코타 #e37a5b 테두리+살구 배경)과 ② 상단 `[i]` 정보 모달 `.maker-box`의 전폭 주 버튼 `[💬 바로 의견 남기기]`(`.fb-maker-btn`, `data-action="feedback"`), ③ **1장 요약표 하단 보조 알약 버튼** `💬 사용 의견 남기기`(`.sum-fb-link`, 13px·700·높이 36px·민트 `#2c766c`, `data-action="feedback"`, `[돌아가기]`·`[텍스트 복사]` 바로 위)을 누르면 같은 피드백 팝업이 열립니다. 팝업은 시안(`work/haru-anbu-design/haru_feedback_popup_spec.md`) 그대로 — 헤더 `💬 하루안부 의견 남기기` + `✕`, 안내 `로그인 없이 10초면 충분해요. 보내주신 의견은 더 편한 하루안부를 만드는 데 쓰여요.`, ① 만족도 2×2 칩(`😊 아주 좋아요` / `🙂 괜찮아요` / `🤔 보통이에요` / `😅 아쉬워요`), ② 사용 화면 1×3 칩(`성인` / `아동` / `둘 다`), ③ `불편했던 점이나 있었으면 하는 기능`(`선택`, `maxlength=200`, `이름·연락처는 적지 않아도 돼요`, `N / 200` 카운터), 하단 `[닫기]`·`[의견 보내기]`. 칩은 한 문항에 하나만 선택(다시 누르면 해제, `aria-pressed`), 세 문항이 모두 비어 있으면 토스트 `느낀 점이나 바라는 점을 한 가지 이상 알려 주세요`만 띄우고 보내지 않습니다. 보내는 동안 버튼은 `보내는 중…`으로 잠기고, 성공하면 같은 시트가 `✓ 의견을 보냈어요. 고마워요!` 확인 화면(`보낸 내용  😊 아주 좋아요 · 성인` + `[닫기]`, 닫으면 토스트 `의견을 보내 주셔서 고마워요`)으로 바뀌며, 실패하면 입력을 그대로 둔 채 안내줄만 `지금은 보낼 수 없어요. 잠시 후 다시 시도해 주세요.`로 바뀝니다.
- **의견 보내기(Google Forms)** — 보내는 값은 설문 3문항뿐입니다. `new FormData()`에 아래 3개 `entry.…` 필드만 담아 `fetch(formResponseUrl, { method: 'POST', mode: 'no-cors', body })`로 전송합니다(선택하지 않은 문항은 아예 넣지 않음). **체온·증상·약·메모·아이 정보 등 기기에 저장된 건강 기록은 절대 함께 보내지 않습니다.** 폼: `하루안부 사용자 의견`(응답자 링크 `https://docs.google.com/forms/d/e/1FAIpQLScO31cXi1b0q_7xMuDtUj8km3PRMmPs8kKil0hWgFqty3dPJg/viewform`, 편집 `https://docs.google.com/forms/d/1mTXbVZYspE3jLXgvzRfSi6J4h9p0oWuXMFnMfEByey8/edit`)
  - `entry.1069449520` ← 써 보니 어떠셨나요? (`😊 아주 좋아요` / `🙂 괜찮아요` / `🤔 보통이에요` / `😅 아쉬워요`)
  - `entry.124488725` ← 어떤 화면을 쓰셨나요? (`성인` / `아동` / `둘 다`)
  - `entry.387299665` ← 불편했던 점이나 있었으면 하는 기능 (자유 의견, 최대 200자)
- **음성 입력 (`ko-KR`, Web Speech API) — 끊기지 않는 연속 녹음 (v1.1.23)** — 마이크 카드를 **한 번 누르면** `voiceUserStopped = false`로 녹음이 시작되고, **사용자가 다시 눌러 `[멈추고 적용]`하기 전까지 무음이 생겨도 끊기지 않고 계속 듣습니다**. 말하는 동안 들린 말은 카드 안에 바로 쌓입니다(`“…”`). 카드에는 빨간 점과 함께 **녹음 중 경과 시각(`00:00` → `00:01` …)** 과 `[멈추고 적용]` 버튼이 보입니다. 데스크톱 브라우저는 `continuous = true`로 계속 들으며, 안드로이드 크롬·삼성 인터넷 등 모바일은 누적 `results` 중복 버그를 피하려고 `continuous = false`로 두고 브라우저가 침묵·일시정지로 스스로 멈출 때(`onend`)마다 **150ms(`VOICE_RESTART_DELAY`) 뒤 새 `SpeechRecognition`으로 자동 재시작**합니다(재시작 횟수 제한 없음 — 사용자가 멈추기 전에는 계속). `onend` 때 진행 중이던 `interim`은 `pendingInterim`에 보관했다가 다음 세션의 `final`과 겹치면 한 번만 남기고(`commitVoiceFinal`), `mergeSpoken(a, b)`가 앞부분 누적 덮어쓰기(`“확실히”` → `“확실히 잠을”`), 표기 변화(`37.5도` ↔ `37.5°`), 끝·앞 겹침(`“확실히 잠을”` + `“잠을 자지 못한다”`)을 하나로 합쳐 **같은 말이 두 번 붙지 않게** 합니다(`「말로 보육일지」` voice-care-log 검증본과 같은 패턴). `no-speech`·`network` 같은 일시 오류는 녹음을 끄지 않고 자동 재시작을 유지합니다(`network`는 `음성 인식에 인터넷 연결이 필요해요. 연결되면 다시 들을게요.` 안내와 함께 1.2초 뒤 다시 듣기). **권한 거부(`not-allowed`·`service-not-allowed`)·마이크 없음(`audio-capture`)·언어 미지원(`language-not-supported`)일 때만** 깔끔하게 종료하고 안내 문구를 띄우며(이미 들린 말은 텍스트로 적용), 그 밖에는 `rec.start()`가 곧바로 실패해도 점점 길게 쉬었다 다시 시도합니다. 다 말한 뒤 카드 안 `[멈추고 적용]` 버튼(또는 마이크 카드를 한 번 더 탭)을 누르면 그때까지 누적된 말이 중복 없이 메모에 그대로 들어가고, 한국어 파서가 체온(`38.4도`), 해열제 성분(`타이레놀`/`부루펜`/`맥시부펜` 등), 수면 시간(`4시간`, `6~7시간`, `네 시간`, `8시간 이상`), 컨디션, 주요 증상을 찾아 해당 폼·칩에 채웁니다. 결과 칸에는 `들린 말: “…”`로 변환된 문장과 찾은 태그를 함께 보여 주며, 들린 말이 없으면 `들린 말이 없어요. 다시 눌러 말씀해 주세요.`라고 안내합니다. 미지원 브라우저에서는 안내 문구와 함께 **"음성 대신 글로 남기기"** 입력칸(같은 파서 사용)을 자동으로 엽니다.
- **메모 노트 카드 (v1.1.8)** — 성인 진료 전(`#adultNote`)·약 경과(`#adultPostNote`)·아동(`#childNote`) 메모를 따뜻한 노트 페이퍼 카드(`.note-card`/`.note-paper`/`.note-input`)로 바꿨습니다. 라벨 줄에 연필 아이콘 + `메모 (선택)` + 글자 수(`N / 300`) + `비우기` 버튼(`data-action="clearNote"`), 왼쪽 4px 포인트 바·옅은 줄결·포커스 링, 두 줄 예시 플레이스홀더, 입력칸 15px·줄간격 1.72. 음성·글 입력이 들어올 때마다 `appendNote()`가 `' / '` 대신 한 줄에 하나씩 `• ` 불릿으로 쌓고(`• 첫 줄\n• 둘째 줄`), 최근 기록 목록은 메모를 별도 `.lr-note` 블록(`white-space: pre-line`)으로 보여 줍니다. 1장 요약표 `.tl-text`도 `white-space: pre-line`이라 불릿 줄바꿈이 그대로 보이고, `[텍스트 복사]`는 메모를 아랫줄에 들여쓰기해 옮깁니다. 모바일 브라우저 다크 모드 자동 반전은 `<meta name="color-scheme" content="light only">` + `:root { color-scheme: light only; }`로 막았습니다.
- **성인 탭**
  - 고정 메모(복용약·알레르기) 편집 → 헤더에 항상 표시
  - 어젯밤 수면 `3시간 이하 · 4~5시간 · 6~7시간 · 8시간 이상`, 컨디션 5단계 `매우나쁨~좋음`
  - 증상 칩: 자주 쓰는 4종 + `+ 더보기` 시 **30종 전체** 펼침(호흡기·소화·통증·기분·피부) + `+ 직접입력`. v1.1.13부터 `(여러 개 선택)` 문구를 없애고 `+ 더보기 (30종)` 버튼을 `어디가 불편하신가요?`·`나타난 증상·변화` 제목 바로 옆에 나란히 둡니다(360px 폭에서도 한 줄 유지)
  - `진료 전 기록` / `진료 후 약 경과` 하위 탭 — 저장 및 시간순 목록·개별 삭제
- **아동 탭**
  - 기본 정보(아이 이름·나이·체중·알레르기) 편집
  - SVG 체온 꺾은선 그래프(오늘 기록, 최고 체온·시각 표시, 38.0° 기준선) + 체온 입력(− / + 0.1℃, 직접 입력, 시각 지정)
  - **오늘 체온 [초기화] 버튼 (v1.1.10)** — `우리 아이 오늘 체온` 카드 제목 옆의 작은 `초기화` 버튼(`.temp-reset`, `data-action="askResetTemp"`). 체온 기록이 1건 이상일 때만 보이고 0건이면 숨김. 누르면 앱 안 확인 모달(`체온 기록을 초기화할까요?` — `저장된 체온 기록 N개를 모두 지우고 그래프를 처음 상태로 되돌려요. 지우면 되돌릴 수 없어요.`)에서 `[취소]` 또는 `[지우기]`를 고르며, `[지우기]`를 누르면 `state.child.temps`를 비워 그래프·최고 체온·현재 체온(`—`)·목록을 즉시 초기 상태로 되돌리고 `localStorage`에 저장한 뒤 토스트 `체온 기록을 초기화했어요`를 띄웁니다. 아이 정보·해열제·증상·성인 기록은 건드리지 않습니다. `window.confirm()`은 쓰지 않습니다.
  - **큰 버튼형 시각 선택기 (v1.1.10)** — 휴대폰 기본 시계판/휠(`<input type="time">`)을 없애고, ① 1탭 빠른 칩 `[지금]`·`[30분 전]`·`[1시간 전]`·`[2시간 전]`, ② `[오전/오후]` 토글 + 큰 시각 표시(`오후 1:54`), ③ `시` `−/+`(1시간씩)와 `분` `−/+`(5분씩, 42px 큰 버튼)로 누르는 방식. 체온 기록 시각(`#tempTimePicker`), 해열제 먹인 시각 모달(`#medLogTimePicker`, 아동 피치 톤 `.tp-child`), 성인 `진료 후 약 경과` 복용 시각(`#adultMedTimePicker`)이 같은 선택기를 씁니다. 저장 값은 예전과 같은 24시간 `'HH:MM'` 문자열이라 `resolveTimeInput()`·`resolveMedTime()`·음성 파서·요약표가 그대로 동작합니다.
  - 해열제 마지막 먹인 시각: **아세트아미노펜(타이레놀)** / **이부프로펜·덱시부프로펜(부루펜·맥시)** 분리, 경과 시간 표시, `+ 지금 먹였어요`·`시각·메모 넣기`(최근 기록 삭제 포함)
  - 아이 증상·돌봄 체크: 주요 7종 + `+ 더보기` 시 **18종 전체** 펼침 + `+ 직접입력`(`+ 더보기 (18종)` 버튼은 제목 옆, v1.1.13)
- **1장 요약표** (최근 48시간) — 진료실에서 폰 화면을 그대로 보여 주는 화면
  - 폰 한 화면(390×844에서 세로 스크롤 없음)에 헤더·기본 정보·타일 4개·최근 3건·면책 문구·하단 버튼이 모두 들어오는 콤팩트 레이아웃. 내용이 넘칠 때만 본문 안에서 스크롤
  - 기본 정보·진료 구분, 최고 체온 / 해열제 투여 / 수분·식사 / 동반 증상 타일(성인은 수면·컨디션·증상·복용약)
  - 시간순 상세 메모(최신순): 기본은 **최근 3건만** 최대 2줄로 표시. 4건 이상이면 `[이전 기록 N건 더보기]` 토글(기본 접힘, 펼치면 전체 문장·전체 건수 표시), 행마다 개별 삭제
  - 하단 바 버튼은 `돌아가기`·`텍스트 복사` 2열(인쇄/PDF 기능은 없음). 그 바로 위에 보조 알약 버튼 `💬 사용 의견 남기기`(v1.1.13, 높이 36px). 텍스트 복사는 접힘 상태에서도 전체 기록을 복사
  - 하단 비진단 면책 문구

## 저장 열쇠(localStorage)

| 열쇠 | 내용 |
| --- | --- |
| `haru_anbu_adult_v1` | `{ memo:{meds,allergy}, records:[…], custom:[…] }` |
| `haru_anbu_child_v1` | `{ profile:{name,age,weight,allergy}, temps:[…], meds:[…], checks:[…], custom:[…] }` |
| `haru_anbu_ui_v1` | `{ onboardingDone, view, adultTab, adultMore, childMore }` |
| `haru_anbu_inapp_dismissed_v1` (sessionStorage) | 인앱 안내 배너를 이번 세션에서 닫음(`'1'`) — 탭을 닫으면 사라짐 |

## 안내가 필요한 부분

- **음성 인식의 처리 위치**: 앱은 음성 파일을 저장·전송하지 않지만, Web Speech API는 브라우저가 제공하는 기능이라 브라우저·OS에 따라 음성 처리가 제조사 서버를 거칠 수 있습니다. 이 내용은 앱 안 `[i] 내 폰만 저장` 안내와 `privacy.html`에 적어 두었습니다.
- **데이터 삭제**: 브라우저 데이터를 지우면 기록도 사라집니다. 중요한 기록은 요약표의 `[텍스트 복사]`를 안내 문구로 남겨 두도록 했습니다. 앱 안 `[i] → [기록 전체 지우기]`로도 전체 삭제가 가능합니다.
- **PWA 버전**: 자산을 고칠 때는 `index.html`의 `?v=1.1.25` 쿼리와 `sw.js`의 `VERSION`·`ASSETS`를 함께 올리세요.

## 검증 기록 (2026-12-30)

- **v1.1.25 음성 인식 안정성 보강 — 공개 웹앱 6곳 공통 기준**
  - `app.js`: `r.continuous = false`로 모든 기기 통일(안드로이드 크롬 중복 문장 버그 회피, `onend` 뒤 150ms 자동 재시작 유지), `[멈추고 적용]` 뒤 마지막 `final`·`onend`를 최대 1.8초(`VOICE_STOP_FALLBACK = 1800`) 기다렸다가 반영, `network`를 치명 오류에 추가해 즉시 중단·안내, `ev.resultIndex`부터 읽기, 세션 신원 가드(`recog === r`) 유지
  - `index.html`·`sw.js`·`styles.css`: `?v=1.1.25`·`VERSION = 'ha-v1.1.25'`·`window.HaruAnbu.version = '1.1.25'`(스타일 변경 없음)
  - 헤드리스 Chromium(Playwright, 390×844) 모의 `SpeechRecognition` 검수 항목은 작업 보고서에 기록

## 검증 기록 (2026-12-28)

- **v1.1.24 안드로이드 뒤로가기 대응 — 공개 웹앱 3종(가족도·하루안부·보육일지) 공통**
  - `app.js`: `BackNav` 헬퍼 추가 — 화면 상태에서 열린 레이어 목록(`child`·`post`·`summary`·`modal`, 우선순위 순)을 계산해 `history.pushState`로 항목을 쌓고, `popstate`(뒤로가기)면 가장 위 레이어부터 닫거나 기본 화면으로 복귀. 앱 안 버튼으로 닫으면 `history.back()`으로 항목을 정리(잔여 항목 0). 새로고침·앱 재실행으로 새 문서가 열렸을 때 이전 history 항목이 남아 있으면 `history.replaceState`로 기준(0)을 다시 맞춰 앱 밖으로 튕겨 나가지 않게 함
  - 뒤로가기 동작: 모달(첫 안내 → `finishOnboarding`, 그 밖의 모달 → `closeModal`) → 1장 요약표(`closeSummary`, 아동에서 열었으면 아동 화면으로) → 아동 탭(`setView('adult')`) → 성인 `진료 후` 탭(`adultTab='pre'`). 아동 위 요약표, 요약표 위 의견 모달, `[i]` 안내 → 확인 모달 교체에서도 단계별로 닫힘
  - `index.html`·`sw.js`: `?v=1.1.24`·`VERSION = 'ha-v1.1.24'`(캐시 버스트), `app.js` 머리말·`window.HaruAnbu.version = '1.1.24'`, `styles.css` 머리말 v1.1.24(스타일 변경 없음)
  - 헤드리스 Chromium(Playwright, 390×844 모바일) 뒤로가기 검수 **111개 항목 전부 통과(FAIL 0 · 콘솔 오류 0 · 페이지 오류 0)**: `work/back-button-tests/result.log` — 모달·요약표·아동 탭·진료 후 탭 열기 → `history.back()` → 닫힘·페이지 유지(URL·문서 마커 유지), 앱 안 버튼으로 닫은 뒤 `/__prev`에서 `history.back()` 한 번에 이전 페이지로 이동(잔여 항목 없음), 반복 열기 중복 없음, 레이어 겹침 순서, 새로고침 안전, 기존 기능(샘플 그리기·수면 칩 선택·저장 요청 글) 유지
  - 기존 전체 검증 `work/haru-anbu-tests/test_full.py`(v1.1.24 기대값 갱신, `test_full_v1123_backup.py` 백업): **858개 점검 전부 통과(FAIL 0)** — `work/back-button-tests/haru_full_v1124.log`
  - `app.js` 문법 검사: `esprima.parseScript` OK(이 환경에 `node` 명령이 없어 대안 파서 사용)

## 검증 기록 (2026-12-27)

- **v1.1.23 끊기지 않는 연속 녹음 — 「말로 보육일지」(voice-care-log) 검증 패턴 적용**
  - 피드백: 12/27 "하루 한 번도, 하루 한 번도 같은 녹음 방식을 채택해서 재수정해 줘."(`하루 한 번` = 「하루안부」) → 「말로 보육일지」에서 검증한 `userStopped`·`pendingInterim`·`onend` 자동 재시작 패턴을 그대로 옮김
  - `app.js`: `voiceManualStop` → `voiceUserStopped`. `VOICE_MAX_RESTARTS = 24`·`voiceRestartCount` 한도 제거(사용자가 멈추기 전까지 재시작 제한 없음), `VOICE_RESTART_DELAY` 180/80ms → **150ms** 하나로 통일. `voiceDraft`(확정 `finalText` + `pendingInterim` + 진행 중 `interim`)·`commitVoiceFinal`(직전 세션 `pendingInterim`과 새 final이 겹치면 한 번만 남김)·`failVoiceWithError`(치명 오류 전용) 추가. `no-speech`는 그대로 무시, `network`는 종료하지 않고 `음성 인식에 인터넷 연결이 필요해요. 연결되면 다시 들을게요.` 안내(`.voice-msg.hint`)와 1.2초 뒤 재시작. `rec.start()`가 곧바로 실패하면 150ms·300ms…(최대 1.2초) 간격으로 다시 시도. 녹음 중 경과 시각(`00:00` → `00:01`…)을 `.rec-elapsed`로 표시(`voiceElapsedText`·`updateVoiceClock`, 250ms 간격). 듣는 중 안내는 `● 녹음 중 00:00 · 다 말씀하신 뒤 [멈추고 적용] 버튼을 눌러 주세요.`로 바뀜(이전 `듣고 있어요…` 안내 대체)
  - `styles.css`: `.rec-live`·`.rec-dot`(깜빡임 `recBlink`, `prefers-reduced-motion`에서 정지)·`.rec-elapsed`·`.voice-msg.hint` 추가
  - `index.html`·`sw.js`: `?v=1.1.23`·`VERSION = 'ha-v1.1.23'`(캐시 버스트), `app.js` 머리말·`window.HaruAnbu.version = '1.1.23'`
  - **`work/haru-anbu-tests/test_voice_v1123.py`(신규 E2E, 390×844 모의 `SpeechRecognition`) 105개 점검 전부 통과**(`work/haru-anbu-tests/voice_v1123.log`): 안드로이드 크롬 UA 1회 탭 시작(`continuous=false`) → `00:00`→`00:01` 경과 시각 → interim → 무음 `onend` 자동 재연결(150ms) → 새 세션 final이 `pendingInterim`을 덮어써 중복 없음 → 무음 `onend` 6회 연속 + `no-speech` 5회 + **26회 연속 무음(기존 24회 한도 초과)에도 계속 녹음** → `[멈추고 적용]`·카드 재탭 중지로 중복 없이 저장·칩 파싱(성인 진료 전·후, 아동 `38.9도`→`38.9°` 표기 정규화), 데스크톱(`continuous=true`)·삼성 인터넷 누적 시퀀스, `not-allowed`/`service-not-allowed`/`audio-capture`/`language-not-supported`는 즉시 종료+안내+재시작 없음, `network`는 안내 후 1.2초 뒤 재시작, `rec.start()` 2회 실패 후 재시도 성공, 콘솔 오류 0·외부 요청 0
  - **`work/haru-anbu-tests/test_full.py`**(v1.1.22 테스트를 `test_full_v1122_backup.py`로 백업 후 갱신, N-3 절 신규 33개): 헤드리스 Chromium **858개 점검 전부 통과**(FAIL 0 · 콘솔 오류 0 · 외부 요청 0 · 404 0): `work/haru-anbu-tests/last_run_v1123.log`
  - **`python3 scripts/check_delivery.py --web-app web-apps/haru-anbu --privacy` → `RESULT: PASS (8 check(s) passed)`**: index.html이 불러오는 외부 스크립트(`app.js`) 안의 `beforeinstallprompt`·`serviceWorker` 등록도 검사하도록 `scripts/check_delivery.py` 보완(voice-care-log·ingye-kok도 PASS 유지)
  - `app.js` 문법 검사: `esprima.parseScript` OK — 이 환경에 `node` 명령이 없어 계획서의 대안 파서 사용
  - 스크린샷(`work/haru-anbu-tests/screenshots_v1123/`): `v1123_adult_recording.png`(성인 녹음 중 — 빨간 점·녹음 중 00:02·`멈추고 적용`), `v1123_adult_after_stop.png`(성인 중지 후 결과), `v1123_child_recording.png`(아동 녹음 중), `v1123_child_after_stop.png`(아동 중지 후 결과), `v1123_not_allowed.png`(권한 거부 안내), `v1123_live_recording.png`(라이브 녹음 중)
  - GitHub Pages 라이브 검증(커밋 `b8fcb9d`): `https://phylmh2007-gif.github.io/haru-anbu/` HTTP 200, `index.html`·`app.js`·`styles.css`·`sw.js`·`privacy.html`·`manifest.json` 로컬↔라이브 SHA-256 전부 일치(`index` `395ef677…` · `app.js` `a221a091…` · `styles.css` `000e1dcd…` · `sw.js` `163dfd92…` · `privacy.html` `ad1e4236…` · `manifest.json` `9807ef7b…`; `work/haru-anbu-tests/live_check_v1123.log`), 라이브 Chromium에서 버전 `1.1.23`·탭 1회 녹음(`녹음 중 00:00`)·무음 `onend` 2회 자동 재연결(인스턴스 1→2→3)·중복 없는 누적 `“어젯밤 다섯 시간 자고 두통이 있어”`·중지 후 `#adultNote` 저장·재시작 없음·SW 캐시 `ha-v1.1.23`(14개)·외부 요청 0·오류 0 확인(`work/haru-anbu-tests/live_check_v1123_browser.log`)

## 검증 기록 (2026-12-20)

- **v1.1.22 화면 전환음 완전 제거(무음)**
  - 피드백: v1.1.21 나무 톡 'Wood Tap'까지 시도한 뒤 최종적으로 "소리 없애자 괜히 니가 고생했다"로 확정 → 전환음 관련 파일·코드 전부 삭제
  - `assets/tap.mp3` 삭제 및 빈 `assets/` 폴더 제거 — 앱 폴더 전체에 오디오 파일(mp3/wav/ogg/m4a/aac/flac) 0개
  - `app.js`: 머리말 `(v1.1.22)`·`window.HaruAnbu.version = '1.1.22'`, `TAP_SRC`·`TAP_VOLUME`·`getTapAudio`·`preloadTapSound`·`playTapSound` 및 `setView()`의 재생 호출, `init()`의 프리로드, `window.HaruAnbu.playTapSound` 노출 모두 제거. `new Audio`·`AudioContext`·Web Audio 합성 코드 없음. 스와이프 드래그·0.30s 슬라이드(`animateViewSlide`)·0.24s 스프링백 애니메이션 그대로 유지
  - `sw.js`: `VERSION = 'ha-v1.1.22'`·`?v=1.1.22` 쿼리·`ASSETS`에서 `./assets/tap.mp3` 제거(오디오·`assets/` 항목 없음), `index.html` `?v=1.1.22`(styles.css·app.js), `styles.css` 머리말 `(v1.1.22)`(CSS 변경 없음)
  - `work/haru-anbu-tests/test_full.py`: 기존 v1.1.21 테스트를 `test_full_v1121_backup.py`로 백업하고 v1.1.22 기준으로 갱신 — 오디오 파일 없음, 전환 시 `Audio` 객체 생성 0·재생 이벤트 0, SW 캐시에 mp3 없음, 로드·전환·스와이프 전체에서 오디오 파일 요청 0, `assets/tap.mp3` 로컬 HTTP 404
  - 헤드리스 Chromium(Playwright) **825개 점검 전부 통과**(FAIL 0 · 콘솔 오류 0 · 외부 요청 0 · 404 0): `work/haru-anbu-tests/last_run_v1122.log` — 탭 전환·스와이프 드래그·0.30s 슬라이드·0.24s 스프링백·빠른 튕김·고무줄·세로 손짓·reduced-motion 모두 유지 확인, 오프라인 재로드·전환에서도 무음·오류 0
  - GitHub Pages 라이브 검증: `index.html`·`app.js`·`styles.css`·`sw.js`·`privacy.html` 로컬↔라이브 SHA-256 전부 일치(`work/haru-anbu-tests/live_check_v1122.log` — index `098b04d4…` · app.js `c59267ad…` · styles.css `6751fd5b…` · sw.js `8d113f08…` · privacy `ad1e4236…`, `assets/tap.mp3`·`assets/swipe.mp3`·`assets/drop.mp3`는 라이브 404), 라이브 Chromium에서 버전 `1.1.22`·`Audio` 객체 0·전환 재생 이벤트 0·`playTapSound` 미노출·`slide-from-right` 전환 동작·SW 캐시 `ha-v1.1.22`(14개, 오디오 0)·오디오 요청 0·외부 요청 0·오류 0 확인(`live_check_v1122_browser.log`)

- **v1.1.21 화면 전환음을 아주 짧은 나무 톡 'Wood Tap'(0.065초 모노)으로 교체 — Soundi UX 사운드 실무 표준 적용**
  - 피드백: v1.1.20 '스윽~' 소리에 이어 "그냥 우리 소리 없애자. 지친다" → UX 디자인 정석(아주 짧은 55~75ms 소리, 클릭·이동에는 짧고 둥근 목재 타격음) 설명 후 "나무톡으로 가자 그래도 안되면 접자 소리는"으로 결정 → **CC0 1.0(퍼블릭 도메인)** 공개 음원 [SFXMint Wooden User Interface Click 56](https://sfxmint.com/sounds/ui-click-56)(`ui-click-56`, Soft UI 팩)으로 교체
  - 원본: `work/haru-anbu-tests/tap_v1121/cand_A_ui-click-56.wav` (WAV 44.1kHz·2ch·1.0초 파일, 소리 약 0.155초, 176,478B · SHA-256 `e66ea6094535504268e10b87fb7b384a55273c1ced1b41d2c9466b92b2b2050b`), 소리 시작 약 45ms · 피크 49.6ms · 공개 페이지의 무가입 `Download WAV` 버튼으로 받음
  - **`assets/tap.mp3`**(2,088B · **0.065초(65ms)** · 44.1kHz 모노 1ch · 128kbps · SHA-256 `20d3c5b872cc7810cf8dbe15ecec91159cedd7553de6a56ffe458ebf8efe8049`): `work/haru-anbu-tests/make_tap_v1121.py`로 가공(Soundi UX 사운드 실무 표준) — 앞무음 제거 후 45.0~110.0ms만 남겨 **총 0.065초**(55~75ms 범위) · 2ms 페이드 인 · **끝 12ms(53~65ms) 코사인 페이드아웃**(길게 끌지 않음 · 리버브·에코 없음) · **모노(1ch)** 다운믹스 · `highpass=f=160`으로 150Hz 이하 웅웅거림 컷 · `lowpass=f=3800`으로 3.8kHz 이상 날카로운 고음 완화 · mean −19.0dB 목표 게인 → 디코딩 `ffmpeg volumedetect` **mean −19.4dB · peak −2.1dB** · 스펙트럼 중심 880Hz · 3.8kHz 이상 0.07% · 160Hz 이하 2.06% · 5ms 엔벨로프 −12.8 → −29.0 → −44.4 → −75.3dB로 단조 감쇠 · 끝 1ms −48.2dBFS
  - `app.js`: 머리말 `(v1.1.21)`·`window.HaruAnbu.version = '1.1.21'`, `SWIPE_SRC`/`SWIPE_VOLUME`/`getSwipeAudio`/`preloadSwipeSound`/`playSwipeSound` → **`TAP_SRC = 'assets/tap.mp3'` · `TAP_VOLUME = 0.45` · `getTapAudio` · `preloadTapSound` · `playTapSound`**, 프리로드(`preload='auto'`)·`pause()`→`currentTime=0`→`play()` 유지, 스와이프 드래그·0.30s 슬라이드·0.24s 스프링백 애니메이션 그대로
  - `sw.js`: `VERSION = 'ha-v1.1.21'`·`?v=1.1.21` 쿼리·`ASSETS` `./assets/tap.mp3`만 포함(기존 `./assets/swipe.mp3`·`./assets/drop.mp3` 없음), `index.html` `?v=1.1.21`(styles.css·app.js), `styles.css` 머리말 `(v1.1.21)`(CSS 변경 없음). 기존 `assets/swipe.mp3` 삭제
  - 헤드리스 Chromium(Playwright) **830개 점검 전부 통과**(FAIL 0 · 콘솔 오류 0 · 외부 요청 0 · 404 0): `work/haru-anbu-tests/last_run_v1121.log` — 버전·볼륨 `0.45`·`tap.mp3` 무결성(2,088B · SHA-256 `20d3c5b8…efe8049` · 0.065초 모노)·SW 캐시 `ha-v1.1.21` 기대값 갱신, 오프라인 캐시 재생(duration ≈ 0.065s)·`assets/swipe.mp3`/`assets/drop.mp3` 로컬 HTTP 404 확인
  - GitHub Pages 라이브 검증: `index.html`·`app.js`·`styles.css`·`sw.js`·`privacy.html`·`assets/tap.mp3` 로컬↔라이브 SHA-256 전부 일치(`work/haru-anbu-tests/live_check_v1121.log` — tap.mp3 `20d3c5b8…efe8049` · 2,088B · audio/mp3, 기존 `assets/swipe.mp3`·`assets/drop.mp3`는 라이브 404), 라이브 Chromium에서 버전 `1.1.21`·`tap.mp3` 프리로드(볼륨 0.45 · 0.065초 · readyState 4)·전환 재생(`pause`→`currentTime 0`→`play`)·SW 캐시 `ha-v1.1.21`·외부 요청 0·오류 0 확인(`live_check_v1121_browser.log`)

- **v1.1.20 화면 전환음을 CC0 1.0 종이/스와이프 '스윽~' 후시(No Reverb)로 교체 — '지하실 물방울' 피드백 해결**
  - 피드백: v1.1.19 물방울 '퐁' 소리가 "지하실에서 물 떨어지는 소리 같다" → 물방울 소리를 버리고 **CC0 1.0(퍼블릭 도메인)** 공개 스와이프 후시 [SFXMint Papery Interface Swipe Whoosh 32 (No Reverb)](https://sfxmint.com/sounds/ui-swipe-32)(`ui-swipe-32`)로 교체
  - 후보 비교(실측): **A `ui-swipe-32`(선택)** — 종이를 스치듯 깔끔한 스와이프 후시(No Reverb) · 2.0초 파일(소리 23.5~382.9ms, 0.36초) · 44.1kHz 스테레오 · `ffmpeg volumedetect` mean −27.3dB·peak −2.2dB · 스펙트럼 중심 3,457Hz·4.5kHz 이상 23.1%·L/R 상관 0.9953 · WAV 352,878B SHA-256 `675a8de83894d78eb99a56022ecfd56fbb2b682526cfde09872a3724e50dea1d` vs **B `ui-swipe-36`(제외)** — 소리 37.1~403.4ms(1.0초 파일) · mean −28.8dB·peak −7.5dB · 250Hz 이하 저음 54%·스펙트럼 중심 469Hz(19~61Hz 서브 베이스)·L/R 상관 0.44로 '웅~' 공기 소리에 가깝고 소형 스피커에서 묻힘. A 원본 WAV는 `work/haru-anbu-tests/swipe_v1120/cand_A_ui-swipe-32.wav`(SFXMint 공개 음원 페이지의 무가입 WAV 다운로드 버튼으로 받음)
  - `assets/swipe.mp3`(6,686B · 0.36초 · 44.1kHz 스테레오 · 128kbps · SHA-256 `806ce11ef33ddc4ad2d111c22a6120d2456a11df6534603ca3e767d9878a18e5`): `work/haru-anbu-tests/make_swipe_v1120.py`로 가공 — **리버브·에코·방 잔향 일절 추가 없음** · 앞무음 20ms 절단(소리 시작 23.5ms, 3ms 페이드 인, 총 0.36초) · 240ms부터 120ms 코사인 페이드아웃 · `lowpass=f=4500` + 하이셸 −3dB@4500Hz Q0.7(4.5kHz 이상 23.1% → 9.3%, 6kHz 이상 0.65%, 스펙트럼 중심 3,457Hz → 3,091Hz) · 피크 −0.9dBFS(WAV) 정규화 후 libmp3lame 인코딩 → 디코딩 `ffmpeg volumedetect` **mean −19.5dB · peak −1.8dB** · L/R 상관 0.9953. 기존 `assets/drop.mp3` 삭제
  - `app.js`: 머리말·`window.HaruAnbu.version = '1.1.20'`, `DROP_SRC`/`DROP_VOLUME`/`getDropAudio`/`preloadDropSound` → **`SWIPE_SRC = 'assets/swipe.mp3'` · `SWIPE_VOLUME = 0.65` · `getSwipeAudio` · `preloadSwipeSound`**, `index.html` `?v=1.1.21`(styles.css·app.js), `styles.css` 머리말 `(v1.1.20)`(CSS 변경 없음), `sw.js` `VERSION = 'ha-v1.1.20'`·`?v=1.1.21` 쿼리·`ASSETS` `./assets/drop.mp3` → `./assets/swipe.mp3`
  - 헤드리스 Chromium(Playwright) **828개 점검 전부 통과**(FAIL 0 · 콘솔 오류 0 · 외부 요청 0 · 404 0): `work/haru-anbu-tests/last_run_v1120.log` — 버전·볼륨 `0.65`·`swipe.mp3` 무결성(6,686B · SHA-256 `806ce11ef33ddc4ad2d111c22a6120d2456a11df6534603ca3e767d9878a18e5` · 0.36초)·SW 캐시 `ha-v1.1.20` 기대값 갱신, 오프라인 캐시 재생(duration ≈ 0.36s) 확인
  - GitHub Pages 라이브 검증: `index.html`·`app.js`·`styles.css`·`sw.js`·`privacy.html`·`assets/swipe.mp3` 로컬↔라이브 SHA-256 전부 일치(`work/haru-anbu-tests/live_check_v1120.log` — swipe.mp3 `806ce11ef33ddc4ad2d111c22a6120d2456a11df6534603ca3e767d9878a18e5` · 6,686B · audio/mp3, 기존 `assets/drop.mp3`는 라이브 404), 라이브 Chromium에서 버전 `1.1.20`·`swipe.mp3` 프리로드(볼륨 0.65 · 0.36초 · readyState 4)·전환 재생·SW 캐시 `ha-v1.1.20`·외부 요청 0·오류 0 확인(`live_check_v1120_browser.log`)

- **v1.1.19 화면 전환음을 CC0 1.0 자연 입체 물방울 '퐁' 음원으로 교체 — 합성음의 '2D·전자음' 느낌 제거**
  - 피드백: v1.1.18 합성 물방울 소리가 "2D 같고 전자음 티가 난다" → 합성음(v1.1.16~v1.1.18)을 버리고 **CC0 1.0(퍼블릭 도메인)** 공개 자연 물방울 음원 [SFXMint Glass Drop Water Plop 01](https://sfxmint.com/sounds/water-plop-01)(`water-plop-01`)으로 교체
  - 후보 비교(실측): **A `water-plop-01`**(유리잔에 떨어지는 한 방울 '퐁' · 0.67초 · 0~250Hz 85%·250~500Hz 13% · 3.5kHz 이상 0.03% · `ffmpeg volumedetect` mean −21.8dB·peak −5.0dB · L/R 상관 1.000 이중 모노, WAV SHA-256 `e023daece53602a8af4a43a383bfb52bac9cab4e793637203dabe687de0c5c51`) vs **B `water-drip-36`**(2초 안에 0.06s·0.9s 두 방울 · 3.5~6kHz 60%·스펙트럼 중심 3.47kHz로 날카롭고 · mean −28.7dB, WAV SHA-256 `55953c9f8f3a78bef0b9e9b570f8ec07abbe7850f747281d713e1fb42717c4b2`) → **A 선택**(가장 맑고 둥근 '퐁', 고음이 부드러움). A 원본 WAV는 `work/haru-anbu-tests/drop_v1119/cand_A_water-plop-01.wav`(SFXMint API `dl` 경로는 익명 다운로드 한도 429 → 공개 음원 페이지의 무가입 WAV 다운로드 버튼으로 받음)
  - `assets/drop.mp3`(9,194B · 0.50초 · 44.1kHz 스테레오 · 128kbps · SHA-256 `c483eca0fbb1f786a94738a6188b8e0a4329ac91adbd9eee085a92e8ac91c578`): `work/haru-anbu-tests/make_drop_v1119.py`로 가공 — 앞무음 57ms 절단(어택 1ms·끝 120ms 코사인 페이드아웃, 총 0.50초) · 35Hz 하이패스 · +6dB@750Hz Q0.6(둥근 공명·명료도) · −3dB@150Hz(웅웅거림 완화) · −2dB@4kHz(고음 부드럽게) · L/R 독립 짧은 방(초기 반사 + 180~3600Hz 확산 잔향, 원음 대비 −9dB)으로 스테레오 입체감 부여(**L/R 상관 0.87 · side/mid −11.48dB**) · 피크 −0.8dBFS 정규화 후 `ffmpeg` libmp3lame 인코딩 → 디코딩 `ffmpeg volumedetect` **mean −17.4dB · peak −1.2dB**, 3.5kHz 이상 0.028%·스펙트럼 무게중심 257Hz. `DROP_VOLUME` **0.85 → 0.80**(실효 피크 −3.1dBFS ≒ v1.1.18의 −2.9dBFS)
  - `app.js`: 머리말·`window.HaruAnbu.version = '1.1.19'`, `DROP_SRC = 'assets/drop.mp3'`·`DROP_VOLUME = 0.80`, `index.html` `?v=1.1.19`(styles.css·app.js), `styles.css` 머리말 `(v1.1.19)`(CSS 변경 없음), `sw.js` `VERSION = 'ha-v1.1.19'`·`?v=1.1.19` 쿼리
  - 헤드리스 Chromium(Playwright) **828개 점검 전부 통과**(FAIL 0 · 콘솔 오류 0 · 외부 요청 0 · 404 0): `work/haru-anbu-tests/last_run_v1119.log` — 버전·볼륨 `0.80`·`drop.mp3` 무결성(9,194B · SHA-256 `c483eca0fbb1f786a94738a6188b8e0a4329ac91adbd9eee085a92e8ac91c578` · 0.50초)·SW 캐시 `ha-v1.1.19` 기대값 갱신, 오프라인 캐시 재생(duration ≈ 0.50s) 확인
  - GitHub Pages 라이브 검증: `index.html`·`app.js`·`styles.css`·`sw.js`·`privacy.html`·`assets/drop.mp3` 로컬↔라이브 SHA-256 전부 일치(`work/haru-anbu-tests/live_check_v1119.log` — drop.mp3 `c483eca0fbb1f786a94738a6188b8e0a4329ac91adbd9eee085a92e8ac91c578` · 9,194B · audio/mp3), 라이브 Chromium에서 버전 `1.1.19`·`drop.mp3` 프리로드(볼륨 0.8 · 0.50초 · readyState 4)·전환 재생·SW 캐시 `ha-v1.1.19`·외부 요청 0·오류 0 확인(`live_check_v1119_browser.log`)

- **v1.1.18 물방울 '퐁당' 소리 고음 완화 — 음량은 그대로, 주파수 대역만 포근한 중저음으로**
  - 피드백: 부드럽긴 하지만 너무 날카롭다, 고음이 너무 높다 → v1.1.17 음원(540~1380Hz · `peak −1.6dB` · `mean −14.3dB` · 재생 볼륨 `0.85`)의 음량은 유지하고 주파수 대역만 훨씬 낮은 중저음으로 내림
  - `assets/drop.mp3`(5,432B · 0.28초 · 44.1kHz 모노 · 128kbps · SHA-256 `2e5fdaecb93d7fcebed93208e4ba2fad36375862bb0cda25cad4dc2e0b3c4284`): `work/haru-anbu-tests/make_drop.py`로 재합성 — 순수 사인파 상승 스윕(노이즈·사각파·고차 배음 0) 그대로, 주 물방울 '퐁' **260→520Hz 지수 상승 스윕 100ms**(6ms 부드러운 어택 + 지수 감쇠 τ 0.050s) → 85ms 뒤 잔향 물방울 '당' **360→660Hz 상승 스윕 80ms**(주 물방울의 40% 볼륨, τ 0.035s). `ffmpeg` libmp3lame 인코딩(피크 −1.1dB 정규화 → 인코딩 후 `ffmpeg volumedetect` **mean −14.2dB · peak −1.5dB**). 디코딩 FFT 확인: 800Hz 이상 에너지 0.0004%·2kHz 이상 0%(찌르는 고음 없음), 0~800Hz 99.9996%·스펙트럼 무게중심 약 426Hz(v1.1.17은 약 908Hz). `DROP_VOLUME = 0.85` 유지
  - `app.js`: 머리말·`window.HaruAnbu.version = '1.1.18'`, `DROP_SRC`/`DROP_VOLUME = 0.85` 유지
  - `index.html` `?v=1.1.18`(styles.css·app.js), `styles.css` 머리말 `(v1.1.18)`(CSS 변경 없음), `sw.js` `VERSION = 'ha-v1.1.18'`·`?v=1.1.18` 쿼리
  - 헤드리스 Chromium(Playwright) **828개 점검 전부 통과**(FAIL 0 · 콘솔 오류 0 · 외부 요청 0 · 404 0): `work/haru-anbu-tests/last_run_v1118.log` — 버전·볼륨 `0.85`·`drop.mp3` 무결성(5,432B · SHA-256 `2e5fdaecb93d7fcebed93208e4ba2fad36375862bb0cda25cad4dc2e0b3c4284` · 0.28초)·SW 캐시 `ha-v1.1.18` 기대값 갱신, 오프라인 캐시 재생(duration ≈ 0.28s) 확인
  - GitHub Pages 라이브 검증: `index.html`·`app.js`·`styles.css`·`sw.js`·`privacy.html`·`assets/drop.mp3` 로컬↔라이브 SHA-256 전부 일치(`work/haru-anbu-tests/live_check_v1118.log`), 라이브 Chromium에서 버전 `1.1.18`·`drop.mp3` 프리로드(볼륨 0.85 · 0.28초)·전환 재생·SW 캐시 `ha-v1.1.18`·외부 요청 0·오류 0 확인(`live_check_v1118_browser.log`)

- **v1.1.17 물방울 '퐁당' 소리 스마트폰 스피커 음량·명료도 보강 — 맑고 또렷하게 잘 들리는 소리**
  - 피드백: 스마트폰 스피커에서 물방울 '퐁당' 소리가 너무 작아 거의 들리지 않는다 → v1.1.16 음원(360~1020Hz · `peak −6.4dB` · `mean −22.1dB` · 재생 볼륨 `0.45`)은 소형 스피커가 잘 내지 못하는 낮은 음역대에 음량도 작았다
  - `assets/drop.mp3`(5,432B · 0.27초 · 44.1kHz 모노 · 128kbps · SHA-256 `57c796b003b22126ee1d7ad11177dff10afa0fa6793ab825ea16d9deb9134c3a`): `work/haru-anbu-tests/make_drop.py`로 재합성 — 순수 사인파 상승 스윕(노이즈·사각파·고차 배음 0)은 그대로 두고 주 물방울 '퐁' **540→1120Hz 지수 상승 스윕 95ms**(4ms 부드러운 어택 + 지수 감쇠 τ 0.050s) → 80ms 뒤 잔향 물방울 '당' **760→1380Hz 상승 스윕 75ms**(주 물방울의 45% 볼륨, τ 0.035s). `ffmpeg` libmp3lame 인코딩(피크 −1.2dB 정규화 → 인코딩 후 `ffmpeg volumedetect` **mean −14.3dB · peak −1.6dB**). 디코딩 FFT 확인: 1,600Hz 이상 에너지 0.00003%·2kHz 이상 0.000001%(찌르는 고음 없음), 500~1,450Hz 98.9%. 재생 볼륨 `0.45` → `0.85`와 합치면 v1.1.16 대비 체감 음량이 약 +11~13dB 커짐
  - `app.js`: `DROP_VOLUME` **`0.45` → `0.85`**, 머리말·`window.HaruAnbu.version = '1.1.17'`
  - `index.html` `?v=1.1.17`(styles.css·app.js), `styles.css` 머리말 `(v1.1.17)`(CSS 변경 없음), `sw.js` `VERSION = 'ha-v1.1.17'`·`?v=1.1.17` 쿼리
  - 헤드리스 Chromium(Playwright) **828개 점검 전부 통과**(FAIL 0 · 콘솔 오류 0 · 외부 요청 0 · 404 0): `work/haru-anbu-tests/last_run_v1117.log` — 버전·볼륨 `0.85`·`drop.mp3` 무결성(5,432B · SHA-256)·SW 캐시 `ha-v1.1.17` 기대값 갱신, 오프라인 캐시 재생(duration ≈ 0.27s) 확인
  - GitHub Pages 라이브 검증: `index.html`·`app.js`·`styles.css`·`sw.js`·`privacy.html`·`assets/drop.mp3` 로컬↔라이브 SHA-256 전부 일치(`work/haru-anbu-tests/live_check_v1117.log`), 라이브 Chromium에서 버전 `1.1.17`·`drop.mp3` 프리로드(볼륨 0.85 · 0.27초)·전환 재생·SW 캐시 `ha-v1.1.17`·외부 요청 0·오류 0 확인(`live_check_v1117_browser.log`)

- **v1.1.16 물방울 '퐁당' 전환음 — 맑고 부드러운 순수 사인파 물방울 소리**
  - 피드백: 카메라 셔터음이 여전히 날카롭다는 지적 → 기포 공명 물리 모델의 **순수 사인파 상승 스윕(Pure Sine Up-chirp)** 물방울 소리로 교체(노이즈·사각파·고주파 배음 0)
  - `assets/drop.mp3`(5,432B · 0.27초 · 44.1kHz 모노 · 128kbps · SHA-256 `39e8c7b3c4c21e6469e83fc3c950995abd25c60d98ebb6d66b4ee2bc58f2860c`): `work/haru-anbu-tests/make_drop.py`(numpy 없이 표준 `wave`+`math`)로 합성 — 주 물방울 '퐁' 360→780Hz 지수 상승 스윕 85ms(4ms 부드러운 어택 + 지수 감쇠) → 75ms 뒤 잔향 물방울 '당' 580→1020Hz 상승 스윕 65ms(볼륨 35%, 약 0.02 τ 감쇠). `ffmpeg` libmp3lame 인코딩, `ffmpeg volumedetect` **mean −22.1dB · peak −6.4dB**. 디코딩 FFT 확인: 1,100Hz 이상 에너지 0.0001%·2kHz 이상 0% (찌르는 고음 없음)
  - `assets/shutter.mp3` 삭제(저장소 정리)
  - `app.js`: `SHUTTER_SRC`/`SHUTTER_VOLUME`/`getShutterAudio`/`preloadShutterSound` → **`DROP_SRC = 'assets/drop.mp3'` · `DROP_VOLUME = 0.45`** · `getDropAudio` · `preloadDropSound`. `new Audio(DROP_SRC)` 프리로드(`preload='auto'`)·전환 시 `pause()` → `currentTime = 0` → `play()` 재생 로직 유지, 머리말·`window.HaruAnbu.version = '1.1.16'`
  - `index.html` `?v=1.1.16`(styles.css·app.js), `styles.css` 머리말 `(v1.1.16)`(CSS 변경 없음), `sw.js` `VERSION = 'ha-v1.1.16'`·`?v=1.1.16` 쿼리·`ASSETS` `./assets/shutter.mp3` → **`./assets/drop.mp3`**
  - 헤드리스 Chromium(Playwright) **828개 점검 전부 통과**(FAIL 0 · 콘솔 오류 0 · 외부 요청 0 · 404 0): `work/haru-anbu-tests/last_run_v1116.log` — 버전·볼륨 `0.45`·`drop.mp3` 무결성(5,432B · SHA-256)·SW 캐시 `ha-v1.1.16` 기대값 갱신, 오프라인 캐시 재생(duration ≈ 0.27s) 확인
  - GitHub Pages 라이브 검증: `index.html`·`app.js`·`styles.css`·`sw.js`·`privacy.html`·`assets/drop.mp3` 로컬↔라이브 SHA-256 전부 일치(`work/haru-anbu-tests/live_check_v1116.log`), 라이브 Chromium에서 버전 `1.1.16`·`drop.mp3` 프리로드(볼륨 0.45 · 0.27초)·전환 재생·SW 캐시 `ha-v1.1.16`·외부 요청 0·오류 0 확인(`live_check_v1116_browser.log`), 기존 `assets/shutter.mp3`는 라이브 404

- **v1.1.15 셔터음 고음 완화·볼륨 최적화 — 날카로운 고음 제거, 은은한 소리**
  - 피드백: 휴대폰 스피커에서 셔터음이 너무 날카롭다는 지적에 이어 “그리고 너무 커” → 소리를 부드럽고 따뜻하게 다듬고 크기를 더 낮춤
  - `assets/shutter.mp3`: 원본 `attachments/2026-12-20/Camera_shutter_sound02-0.5s-17a4990e2f2442f6b5a02e73cfbb9050.mp3`에서 `ffmpeg`로 `lowpass=f=2600,volume=-4dB` + 5ms 페이드 인/아웃 적용 후 44.1kHz 모노 192kbps MP3로 재인코딩(9,447B · 0.34초 · SHA-256 `52018e6e8bcd2d6ffbb45ca7874eec98905e427dbb6ed634605f53e73c2b2ff6`). `ffmpeg volumedetect` 변환 전 mean −23.5dB · peak 0.0dB → 변환 후 mean −36.9dB · peak −17.0dB (2.6kHz 이상 고주파 에너지 비중 93% → 약 50%로 줄어 둥근 '톡/찰칵' 소리)
  - `app.js`: `SHUTTER_VOLUME` `0.8` → **`0.15`** (약 −14.5dB 추가 감쇠), 머리말·`window.HaruAnbu.version = '1.1.15'`
  - `index.html` `?v=1.1.15`(styles.css·app.js), `styles.css` 머리말 `(v1.1.15)`(CSS 변경 없음), `sw.js` `VERSION = 'ha-v1.1.15'`·`?v=1.1.15` 쿼리(오프라인 캐시 `ASSETS`에 `./assets/shutter.mp3` 유지)
  - 헤드리스 Chromium(Playwright) **828개 점검 전부 통과**: `work/haru-anbu-tests/last_run_v1115.log` — 버전·볼륨 `0.15`·`shutter.mp3` 무결성(9,447B · SHA-256)·SW 캐시 `ha-v1.1.15` 기대값 갱신, 아동 체온 테스트 시각을 실행 시각 기준 상대 시각으로 바꿔 시간대에 따른 오탐 제거, 콘솔 오류 0·외부 요청 0·404 0·FAIL 0

- **v1.1.14 실제 카메라 셔터음 파일 적용 — assets/shutter.mp3 · 오프라인 캐시 포함**
  - 사용자가 직접 첨부한 실제 카메라 셔터음 MP3(`Camera_shutter_sound02-0.5s-17a4990e2f2442f6b5a02e73cfbb9050.mp3`)을 `assets/shutter.mp3`로 그대로 복사(12,868B · 0.345초 · 44.1kHz 모노 · 256kbps · ID3v2.4 · SHA-256 `6a2270e6b2347fc6d5cfae66a087ccf75bac23a00f003e94962207c60983cb5f`). `ffmpeg volumedetect` mean −23.5dB · peak 0.0dB → 재생 볼륨 **`0.8`**
  - `playSwipeSound(dir)`: Web Audio API 합성 코드(오실레이터·노이즈 버퍼·밴드패스 필터·`AudioContext`)를 모두 제거하고, `SHUTTER_SRC = 'assets/shutter.mp3'` · `SHUTTER_VOLUME = 0.8` · `getShutterAudio()` · `preloadShutterSound()` · `playSwipeSound()`로 교체. 앱 `init()`에서 `preloadShutterSound()`로 `new Audio(SHUTTER_SRC)`(`preload = 'auto'`, `volume = 0.8`)를 미리 만들어 두고(`a.load()`), 전환할 때마다 같은 Audio 객체에 `pause()` → `currentTime = 0` → `play()`(`Promise.catch`로 자동 재생 차단 등 무시)를 호출해 연속 스와이프·탭에서도 겹치거나 예외가 나지 않는다. `Audio` 생성자·재생이 막힌 환경에서는 조용히 넘어가고 화면 전환은 그대로 동작
  - `sw.js`: `VERSION = 'ha-v1.1.14'`, `ASSETS`에 `./assets/shutter.mp3` 추가(오프라인·비행기 모드에서도 셔터음 재생), `./styles.css?v=1.1.14`·`./app.js?v=1.1.14` 쿼리 갱신
  - `index.html` `?v=1.1.14`(styles.css·app.js), `app.js` 머리말·`window.HaruAnbu.version = '1.1.14'`, `styles.css` 머리말 버전(기능 CSS 변경 없음), `README.md` 버전·파일 구성·설명 갱신
  - 헤드리스 Chromium(Playwright) **828개 점검 전부 통과**(기존 823개 중 버전·SW 캐시 기대값 갱신, 기존 Web Audio 셔터음 스파이 테스트를 `shutter.mp3` Audio 스파이로 교체 + 신규 v1.1.14 검증): 앱 로드 시 `assets/shutter.mp3` 1개 Audio 객체 프리로드(`preload='auto'`·`volume=0.8`·로드 시 재생 0)·로컬 요청 확인, 전환 시 `pause → currentTime=0 → play` 순서와 재생 직전 `currentTime=0`, 소리 중간에 다시 전환하면 `pause` 시점 `currentTime > 0` 뒤 `0`으로 되감아 같은 객체 재생(겹침 없음), 드래그 중·기준 미만·고무줄·세로 손짓·이미 활성인 탭 재클릭에서는 무음, 직접 연속 호출 3회 및 연속 호출 시 되감기, `play()` 거부(`NotAllowedError`) 조용히 처리, `Audio` 미지원 환경 화면 전환 정상, 서비스 워커 캐시 `ha-v1.1.14`에 `assets/shutter.mp3`(12,868B) 포함 확인, **오프라인 전환에서 SW 캐시로 앱 재로드 → 캐시된 `shutter.mp3` 재생(`readyState ≥ 1`, `duration ≈ 0.35s`)·콘솔 오류 0**·외부 요청 0·404 0·FAIL 0 (`work/haru-anbu-tests/last_run_v1114.log`)

- **v1.1.13 시안 반영 — 증상 섹션 정리 · 의견 남기기 버튼 가시성 · 요약표 하단 의견 버튼 · 카메라 셔터음**
  - 증상 섹션(`app.js` `renderAdultPre()`·`renderAdultPost()`·`renderChild()`): `(여러 개 선택)` `<small>`을 제거하고 `.card-head`를 `justify-content: flex-start; align-items: center; flex-wrap: wrap`, `.card-head h2 { flex: 0 1 auto; }`로 바꿔 `+ 더보기 (30종)`·`+ 더보기 (18종)`(`접기 ▲`) 버튼이 섹션 제목 바로 옆에 나란히 붙는다. 390px·360px 모두 한 줄 유지(성인 진료 전 h2 146px + 8px 간격 + 버튼 93px, 카드 안 여유 55px). 성인 진료 전 힌트 문구도 `제목 옆 [접기 ▲]`로 맞춤
  - 본문 맨 아래 `.fb-credit-link`: `💬 사용해보니 어떠신가요? 의견 남기기` — 14px·800 굵기·높이 46px·`border-radius: 999px` 알약(272px, 가운데 정렬). 성인 `1.5px solid #4e8ea5` 테두리 + 흰색→`#f2f9fc` 그라데이션, 아동 `#e37a5b` 테두리 + 흰색→`#fff5ef` 그라데이션, 글자색은 테마 `--accent-ink`(성인 `#1f566b` / 아동 `#b8543a`)
  - 1장 요약표 하단 `.sum-actions`: `[💬 사용 의견 남기기]` 보조 알약 버튼(`.sum-fb-link`, `data-action="feedback"`, 13px·700·높이 36px·민트 `#2c766c`, `grid-column: 1 / -1`, 145px 가운데)을 `[돌아가기]`·`[텍스트 복사]` 바로 위에 추가(`row-gap: 7px`). 열면 바로 피드백 팝업, 닫으면 요약표 그대로. `[i]` 정보 모달의 `[💬 바로 의견 남기기]` 주 버튼은 유지, 실명·소속·외부 링크는 넣지 않음
  - 전환 효과음 `playSwipeSound(dir)`: 70ms `triangle` 글라이드(440→554 / 523→415Hz)를 없애고 Web Audio API 합성 2단 기계식 카메라 셔터음 **'찰칵!'**로 교체 — ① '찰'(0ms): 밴드패스(2.6kHz·Q 0.9) 노이즈 버스트 26ms + 2.1→1.45kHz `triangle` 클릭, ② '칵'(+66ms): 밴드패스(1.15kHz·Q 1.1) 노이즈 버스트 42ms + 1.0→0.6kHz `triangle` 클릭 + 190→120Hz `sine` 몸통 울림. 아동 이동 ×1(밝게), 성인 이동 ×0.86(한 톤 낮게 — 1806→1247 / 860→516 / 163.4→103.2Hz). 전체 0.128초, 게인 피크 최대 0.18(0.0001→피크→0.0001 지수 엔벨로프), 노이즈 버퍼는 `AudioContext`당 1개 재사용, 오디오 파일·네트워크 요청 0, `AudioContext` 미지원 환경에서는 조용히 무시
  - 서비스 워커 캐시 `ha-v1.1.13`, `index.html` 자산 쿼리 `?v=1.1.13`, `app.js`·`styles.css` 머리말 버전, `window.HaruAnbu.version = '1.1.13'`
  - 헤드리스 Chromium(Playwright) **823개 점검 전부 통과**(기존 781개 중 버전 기대값·요약표 버튼 수·의견 버튼 문구·셔터음 기대값 갱신 + 신규 v1.1.13 검증): 증상 제목 `(여러 개 선택)` `<small>` 0건·제목 옆 `+ 더보기` 배치(390·360px, 펼침 `접기 ▲` 포함), 하단 의견 버튼 46px·14px·800·테두리/배경 색, 요약표 하단 의견 버튼 36px·13px·700·민트·가운데, 390×844·360×740에서 요약표 한 화면 유지(본문 스크롤 없음), 요약표에서 피드백 팝업 열기·닫기 후 요약표 유지, 셔터음 합성(3톤·2노이즈 버스트·2 밴드패스 필터·+66ms·0.128s·×0.86·피크 0.2 이하), 콘솔 오류·경고 0·외부 요청 0·404 0
  - 스크린샷: `work/haru-anbu-tests/screenshots/v_v1113_symptom_credit.png`(실제 화면 캡처 5조각 검수 보드 — 성인 진료 전/후·아동 증상 제목 줄 + 성인·아동 의견 버튼), `v_v1113_summary_fb.png`(390×844 아동 1장 요약표 + 하단 [💬 사용 의견 남기기]), `v_v1113_summary_adult_fb.png`

- **앱 내 피드백 팝업 · Google Forms 연동 · 제작자 이름·소속 제거 (v1.1.12)**
  - `openFeedback()`·`feedbackModalHtml()`·`feedbackDoneHtml()`·`sendFeedback()`, `handleAction`의 `feedback`·`fbPick`·`fbSend`, `onDocInput`의 `fbText` 카운터. 상태는 `state.modal = { type:'feedback', rating, screen, text, sending, done, error }`
  - 진입: 성인·아동 본문 맨 아래 `.fb-credit-link`(`data-action="feedback"`, 테마 강조색 `var(--accent-ink)`) — `[i]` 정보 모달 `.maker-box`의 `.fb-maker-btn`(`data-action="feedback"`). `.maker-box`에서 실명·소속 헤더와 블로그·GitHub 이슈 링크를 제거하고 소개·피드백 안내 문구 + `[💬 바로 의견 남기기]` 버튼만 남김(`박희웅`·`희망샘`·`blog.naver`·`github.com/phylmh` 문자열이 `app.js`·`index.html`·`privacy.html`에 0건)
  - 전송: `FEEDBACK_FORM`(`action` = `…/1FAIpQLScO31cXi1b0q_7xMuDtUj8km3PRMmPs8kKil0hWgFqty3dPJg/formResponse`, `entry.1069449520`·`entry.124488725`·`entry.387299665`) — `FormData` + `fetch(…, { method:'POST', mode:'no-cors', body })`, 15초 타임아웃(`AbortController`). 실패 시 안내줄만 `지금은 보낼 수 없어요. 잠시 후 다시 시도해 주세요.`(입력 유지), 성공 시 확인 시트(✓ 배지·`의견을 보냈어요. 고마워요!`·`보낸 내용`·`[닫기]`)로 전환, 닫으면 `의견을 보내 주셔서 고마워요` 토스트
  - `privacy.html` 시행일 2026-12-20, 8번 `의견 보내기(선택)` 항목과 1·2·9번 문구에 선택적 Google Forms 전송(설문 3문항만, 기록 미전송)을 명시
  - 서비스 워커 캐시 `ha-v1.1.12`, `index.html` 자산 쿼리 `?v=1.1.12`, `window.HaruAnbu.version = '1.1.12'`·`feedbackForm` 노출
  - 헤드리스 Chromium(Playwright) **781개 점검 전부 통과**(기존 712개 중 버전·제작자 표시 기대값 갱신 + 신규 v1.1.12 점검 추가, 콘솔 오류 0·경고 0·외부 요청 0·404 0): 팝업 문구·칩 4/3종·200자 제한·카운터·선택/해제·aria-pressed·닫기 경로(✕·[닫기]·백드롭·Esc)·초안 미유지·빈 제출 토스트, 전송 요청(FormData에 entry 3개만·체온 38.4·증상·비밀 메모·아이 이름 미포함), '보내는 중…' 잠금·중복 전송 차단, 완료 확인 시트·감사 토스트, 실패 안내줄·입력 유지·재시도 성공, 360px 가로 넘침 없음, 시트 높이 579px·390×844 무스크롤
  - 실제 제출 검증(2026-12-20 15:31 KST): 로컬 앱을 Playwright로 조작해 Google Forms에 1회 실제 전송(`🙂 괜찮아요 · 아동 · 테스트 제출(v1.1.12 앱 경로) — 무시해 주세요`) → `gog forms responses list 1mTXbVZYspE3jLXgvzRfSi6J4h9p0oWuXMFnMfEByey8`에서 응답 2건(모두 테스트: curl 매핑 확인용 1건 + 앱 경로 1건) 집계 확인
  - 스크린샷: `work/haru-anbu-tests/screenshots/v_feedback_v1112.png`, `v_feedback_done_v1112.png`, `v_feedback_credit_adult_v1112.png`, `v_feedback_credit_child_v1112.png`, `v_feedback_info_v1112.png`, `v_feedback_error_v1112.png`

- **삼성 인터넷으로 열기 버튼 · 크롬 설치 안내 보완 (v1.1.11)**
  - `buildAppIntentUrl(pkg)` 공용 함수 위에 `buildChromeIntentUrl()`(`com.android.chrome`)·`buildSamsungIntentUrl()`(`com.sec.android.app.sbrowser`) — `intent://호스트/경로?쿼리#Intent;scheme=http;package=…;S.browser_fallback_url=…;end`
  - 인앱 배너(안드로이드): `[크롬으로 열기]`(`#inappOpenChrome`) 옆에 **`[삼성 인터넷으로 열기]`**(`#inappOpenSamsung`, `data-action="inappOpenSamsung"`)를 같은 줄에 나란히 추가. 390·360px 모두 배너 높이 97.7px 유지·가로 넘침 없음, `.inapp-btn`에 `flex: 0 0 auto`·`.inapp-actions` `gap: 5px 6px`로 줄바꿈·간격 정리. 버튼이 안 열리면 1.5초 뒤 `크롬이 열리지 않으면 [주소 복사]를 눌러 크롬 주소창에 붙여 넣어 주세요` / `삼성 인터넷이 열리지 않으면 [주소 복사]를 눌러 삼성 인터넷 주소창에 붙여 넣어 주세요` 토스트
  - 설치 안내 모달: 안드로이드 크롬 첫 문단에 **`오른쪽 위 ⋮ 메뉴를 아래로 내려 ‘홈 화면에 추가’ 또는 ‘앱 설치’를 눌러 주세요`**를 추가하고, 안드로이드(삼성 인터넷 제외) 모달 하단에 **`[삼성 인터넷으로 열기]`**(`#installOpenSamsung`, `data-action="inappOpenSamsung"`)를 함께 둠 — 크롬은 2버튼(`[삼성 인터넷으로 열기] · [확인]`), 기타 안드로이드 브라우저는 3버튼(링크가 한 줄 전체 `.modal-foot-3 a.btn-primary { flex: 1 1 100% }` + `[주소 복사] · [확인]`), 인앱 안드로이드는 2×2 4버튼(`.modal-foot-4`, `grid-template-columns: 1fr 1fr`). 삼성 인터넷·iOS·데스크톱 UA에서는 삼성 열기 버튼·intent 링크가 나오지 않음(중복 없음). `deferredPrompt`가 있으면 기존처럼 `[설치]` 버튼이 모달 없이 네이티브 설치 팝업(`prompt()`)을 바로 연다
  - 서비스 워커 캐시 `ha-v1.1.11`, `index.html` 자산 쿼리 `?v=1.1.11`, `app.js` 머리말·`window.HaruAnbu.version = '1.1.11'`
  - 헤드리스 Chromium(Playwright) **712개 점검 전부 통과**(기존 646개 중 버전·하단 버튼 기대값 갱신 + 신규 v1.1.11 점검 추가): 안드로이드 크롬·기타·인앱·WebView·삼성 인터넷·iOS(사파리·카톡)·데스크톱 UA별 모달 버튼·intent URL·보완 문구, 두 버튼 같은 줄 배치(390/360px)·글자 잘림 없음·배너 높이 97.7px·가로 넘침 없음·터치 크기, 삼성 열기 실패 시 안내 토스트, 인앱 4버튼 2×2 그리드·390×844 무스크롤, `deferredPrompt` 즉시 `prompt()` 유지, `window.HaruAnbu.version = '1.1.11'`, 콘솔 오류 0·경고 0·외부 요청 0·404 0
  - 스크린샷: `work/haru-anbu-tests/screenshots/v_install_samsung_v1111.png`(안드로이드 크롬 설치 모달 — 보완 문구 + `[삼성 인터넷으로 열기]`), `v_inapp_samsung_v1111.png`(안드로이드 인앱 배너 — 크롬·삼성 버튼 나란히), `v_install_inapp_samsung_v1111.png`(인앱 4버튼 2×2 모달), `v_install_other_samsung_v1111.png`(기타 안드로이드 3버튼)

- **아동 체온 초기화 버튼 · 큰 버튼형 시각 선택기 (v1.1.10)**
  - `renderChild()`: 체온이 1건 이상이면 `.graph-head` 제목 줄(`.graph-title-row`)에 `[초기화]`(`.temp-reset`, `data-action="askResetTemp"`, 높이 32px·가로 44px 이상, `aria-label="체온 기록 초기화"`)를 표시하고 0건이면 렌더하지 않음
  - `askResetTemp()`: 앱 안 `confirm` 모달(`체온 기록을 초기화할까요?` / `저장된 체온 기록 N개를 모두 지우고 그래프를 처음 상태로 되돌려요. 지우면 되돌릴 수 없어요.` / `[취소]` `[지우기]` danger). 첫 탭에서는 지우지 않고 `[취소]`면 그대로, `[지우기]`면 `state.child.temps = []`·`tempTime = ''`·`saveChild()`·재렌더 후 `체온 기록을 초기화했어요` 토스트. `window.confirm()` 호출 없음
  - `timePickerHtml(target)`: 빠른 칩 `[지금]`(0분)·`[30분 전]`(-30)·`[1시간 전]`(-60)·`[2시간 전]`(-120), `[오전/오후]` 세그먼트(`tpAmpm`), 큰 읽기 표시(`tp-read`, `aria-label="오후 1시 54분"`), `시` `−/+`(`tpHour`, 12시간 안에서 1↔12 순환·오전/오후 유지), `분` `−/+`(`tpMin`, 5분 단위로 스냅·55↔00 순환, 42×42px 버튼). 내부 값은 `state.form.child.tempTime` / `state.form.adultPost.medTime` / `state.modal.time`에 `'HH:MM'`(24시간)으로 저장
  - `.time-pick`은 자체 `--tp-*` 팔레트(기본 스카이·틸)를 쓰고 `.phone[data-theme="child"] .time-pick`과 `.time-pick.tp-child`(해열제 모달 — `#modalRoot`는 `.phone` 밖)에서 피치 톤으로 바뀜. `app.js`에 `<input type="time">`·`<select>` 없음
  - 서비스 워커 캐시 `ha-v1.1.10`, `index.html` 자산 쿼리 `?v=1.1.10`, `app.js` 머리말·`window.HaruAnbu.version = '1.1.10'`
  - 헤드리스 Chromium(Playwright) **646개 점검 전부 통과**(기존 기대값 갱신 + 신규 v1.1.10 72개): 빈 상태에서 초기화 버튼 숨김·`<input type=time>` 0개, 빠른 칩 4종(현재 시각 대비 ±1분), 오전/오후 토글·시/분 스텝·12시/0시/5분 스냅·55분 순환, 선택기로 저장한 `09:30`·상대 시각 5건의 그래프·최고·현재 체온, 초기화 버튼 크기·위치·글꼴, 모달 문구·개수, `[취소]` 유지, `[지우기]` 후 0건·빈 그래프·`—`·`아직 기록 없음`·버튼 숨김·토스트·새로고침 유지, 360px 가로 넘침 없음·칩 한 줄·스텝 버튼 크기, 성인 약 경과·해열제 모달에서 `HH:MM` 저장 유지, 콘솔 오류 0·경고 0·외부 요청 0·404 0
  - 스크린샷: `work/haru-anbu-tests/screenshots/v_temp_reset_v1110.png`, `v_temp_reset_confirm_v1110.png`, `v_temp_reset_done_v1110.png`, `v_time_picker_adult_v1110.png`, `v_time_picker_medlog_v1110.png`

- **손끝 따라오는 스와이프 드래그 · 부드러운 전환/스프링백 · 전환 효과음 (v1.1.9)**
  - `#appMain`에 `touchstart`·`touchmove`·`touchend`·`touchcancel`(passive) 핸들러. `state.view`가 `adult`/`child`이고 모달·첫 안내가 닫혀 있을 때, 입력칸·글상자 밖에서 시작한 한 손가락만 추적
  - **축 고정 드래그**: 10px 넘게 움직이면 축을 고정 — `|dy| ≥ |dx| × 0.9`이면 `axis = 'y'`로 두고 세로 스크롤에 그대로 맡김(transform 미적용). 가로면 `axis = 'x'`·`dragging = true`. 갈 수 있는 방향(성인은 왼쪽, 아동은 오른쪽)은 `offset = dx × 0.85`(최대 ±180px)로 손끝을 따라오며 `translate3d(offset, 0, 0)` + opacity `1 − |offset| / 600`, 드래그 중 `transition: none`. 갈 곳 없는 방향은 고무줄 저항 `dx × 0.18`(최대 ±28px)
  - **손을 떼면**: 갈 수 있는 방향에서 `|dx| ≥ 56px` 또는 빠른 튕김(`|dx| ≥ 32px` && `dt < 260ms`)이면 `setView(next)`로 전환(이전 화면 인라인 스타일은 즉시 정리). 못 넘기거나 `touchcancel`이면 `transform 0.24s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.24s ease`로 제자리 스프링백 후 280ms에 인라인 스타일 정리
  - **화면 전환**: 스와이프든 상단 탭 클릭이든 `#appMain`에 `slide-from-right`(아동으로)/`slide-from-left`(성인으로) 클래스를 붙여 새 화면이 `viewInFromRight`/`viewInFromLeft` 0.30s `cubic-bezier(0.22, 1, 0.36, 1)`로 `translate3d(±72px, 0, 0)`·opacity 0.55에서 들어옴(360ms 뒤 클래스 제거). 기본 `viewIn`은 `.view.sum-view`(1장 요약표)에만 두어, 슬라이드 클래스가 제거될 때 드래그 중 인라인 transform을 덮어쓰지 않음
  - **전환 효과음(Web Audio API 합성, 외부 오디오 파일·네트워크 요청 0)**: `playSwipeSound(dir)` — 단일 `AudioContext` 재사용, `suspended`이면 `resume()`, triangle 오실레이터 70ms. 아동으로 `440→554Hz`, 성인으로 `523→415Hz`로 부드럽게 미끄러지고 gain은 `0.0001 → 0.07(12ms) → 0.0001(70ms)` 지수 엔벨로프라 클릭·팝 없음. `setView()`에서 성인↔아동이 실제로 바뀔 때만(탭 클릭·스와이프) 울리고 첫 로드·이미 활성인 탭 재클릭에는 울리지 않음. `AudioContext`가 없거나 실패해도 `try/catch`로 조용히 넘어감
  - `styles.css` `.app-main`에 `touch-action: pan-y pinch-zoom`, `prefers-reduced-motion: reduce`에서는 슬라이드 애니메이션 `none`·스프링백 즉시 정리
  - 서비스 워커 캐시 `ha-v1.1.9`, `index.html` 자산 쿼리 `?v=1.1.9`, `app.js` 머리말·`window.HaruAnbu.version = '1.1.9'`(`playSwipeSound`, `getSwipeState` 노출)
  - 헤드리스 Chromium(Playwright, `has_touch` + CDP `Input.dispatchTouchEvent`) **574개 점검 전부 통과**(기존 523개 중 버전 기대값 갱신 + 신규 v1.1.9 51개): 가로 드래그 중 손떼기 전 `translate3d(-34px)`·전환 효과 꺼짐·opacity 추적, `dx=-80`에서 `-68px` 후 놓으면 아동 전환·0.30s `viewInFromRight`(±72px·0.55), 기준 미만(`dx=-30`, 천천히)은 전환 없이 0.24s 스프링백 후 인라인 스타일 제거, 빠른 튕김(`+36px`·260ms 미만)으로 성인 복귀, `touchcancel` 스프링백, 반대 방향 고무줄(`+100→+18px`, `+200→+28px`), 세로 손짓(`dx=-15, dy=-120`)은 `axis='y'`로 transform 불변, 상단 탭 전환도 0.30s `cubic-bezier(0.22, 1, 0.36, 1)`, 효과음 스파이로 440→554Hz·523→415Hz·triangle·70ms·gain 0.0001→0.07→0.0001·첫 로드/드래그 중/같은 탭 재클릭 무음·직접 호출 3회·`AudioContext` 없는 환경·`prefers-reduced-motion` 즉시 정리, 콘솔 오류 0·경고 0·외부 요청 0·오디오 파일 요청 0·404 0
  - 스크린샷: `work/haru-anbu-tests/screenshots/v_swipe_v119.png`(드래그 중 `dx=-80` → 왼쪽으로 68px 따라온 성인 화면)

- **나눔스퀘어라운드 · 메모 노트 카드 · 다크 모드 보호 (v1.1.8)**
  - 글씨체: `fonts/nanum-square-round/` woff2 3종(400 Regular 247,228B / 700 Bold 232,072B / 800 ExtraBold 226,584B, 합계 705,884B) + `fonts/nanum-square-round.css` 를 로컬에서 불러옴(SIL OFL 1.1 · NAVER Corp. · Sandoll Communications, `OFL.txt`·`SOURCE.txt` 동봉). `styles.css`의 Pretendard `@font-face`와 `fonts/PretendardVariable.woff2` 제거, `privacy.html`도 같은 로컬 글꼴 링크로 교체. `--font: "NanumSquareRound", …` 전 화면 적용, 실제 굵기 400/700/800 위계(본문 400 · 칩·라벨 700 진한 잉크 `#18313a` · 제목·버튼 800, 합성 굵기 없음)
  - 메모 노트 카드: `noteCardHtml()` — 연필 아이콘 + `메모 (선택)` + 글자 수(`N / 300`) + `비우기` 버튼(`data-action="clearNote"`, `data-scope` adultPre/adultPost/child). `.note-paper` 왼쪽 4px 포인트 바(성인 `#d9a465` / 아동 `#ec9878`), 옅은 줄결, 입력칸 15px·줄간격 1.72, 두 줄 예시 플레이스홀더(`&#10;`), 입력할 때마다 `#adultNoteCount`·`#adultPostNoteCount`·`#childNoteCount` 갱신
  - `appendNote(prev, add)`: `' / '` 대신 줄마다 `'• '` 불릿으로 쌓음(`• 첫 줄\n• 둘째 줄`). 이미 `•`·`·`로 시작하는 줄은 그대로, 여러 줄 입력은 줄별 불릿, 기존 저장 데이터의 `' / '`는 그대로 보존. 최근 기록 목록은 메모를 별도 `.lr-note`(`white-space: pre-line`)로 분리
  - 1장 요약표: `childEntries`/`adultEntries`가 메모를 `note`로 분리해 `.tl-text`에 `\n` + `.tl-note`(굵기 400)로 표시(`white-space: pre-line`), 기본 접힘 2줄 클램프 유지·펼침에서 전체 불릿 표시. `buildSummaryText()`는 `- 시각 [태그] 사실` 아랫줄에 `  • 메모…`로 들여쓰기해 복사(`· • `처럼 뭉개지 않음)
  - 다크 모드 보호: `<meta name="color-scheme" content="light only" />` + `:root { color-scheme: light only; }`(index.html·privacy.html). `prefers-color-scheme: dark`에서도 `#phone` 배경 `rgb(244, 249, 252)` 유지
  - 서비스 워커 캐시 `ha-v1.1.8`, `ASSETS`에 `fonts/nanum-square-round.css` + woff2 3종 + `OFL.txt`·`SOURCE.txt` 포함(누락 0), `index.html` 자산 쿼리 `?v=1.1.8`, `app.js` 머리말·`window.HaruAnbu.version = '1.1.8'`·`window.HaruAnbu.appendNote` 노출
  - 헤드리스 Chromium(Playwright) **523개 점검 전부 통과**(기존 v1.1.7 466개 중 바뀐 동작·버전·글꼴 기대값 갱신 + 신규 v1.1.8 57개): `document.fonts.check` 400/700/800 로드, 주요 셀렉터 전부 NanumSquareRound 400/700/800, woff2 3종 실요청, 글자 수 `38 / 300`·`40 / 300`·`0 / 300`, `비우기` 동작, `appendNote` 불릿 누적(단위 + 음성/글 입력 2회), 요약표 여러 줄 표시·복사·390×844 한 화면 유지, 다크 모드 선호에서도 밝은 테마, 콘솔 오류 0·외부 요청 0·404 0
  - 스크린샷: `work/haru-anbu-tests/screenshots/v_v118_adult.png`(성인 메모 노트 카드 38 / 300), `v_v118_child.png`(아동 메모 노트 카드 40 / 300)

- **성인·아동 좌우 스와이프 전환 (v1.1.7)**
  - `<main id="appMain">`에 `touchstart`·`touchend`·`touchcancel`(passive) 핸들러 추가. `state.view`가 `adult` 또는 `child`이고 모달·첫 안내가 닫혀 있을 때만 시작하며, `<input>`·`<textarea>`·`<select>`·`contenteditable` 안에서 시작한 손짓은 무시
  - 전환 조건: 가로 이동 `|dx| >= 64px`, 가로 이동이 세로 이동의 `1.5배` 초과(`|dx| > |dy| × 1.5`), 그리고 `|dy| < 90px` 또는 `dt < 800ms`. 세로 스크롤·미세한 흔들림으로는 탭이 바뀌지 않음
  - 왼쪽으로 밀면(`dx < 0`) 성인 → 아동, 오른쪽으로 밀면(`dx > 0`) 아동 → 성인. `setView()`를 그대로 쓰므로 듣고 있던 음성은 탭을 누를 때와 똑같이 `stopVoiceIfListening()`으로 멈추고 적용됨
  - 전환 효과: `#appMain`에 `slide-from-right`(아동으로 — 오른쪽에서 밀려 들어옴)/`slide-from-left`(성인으로 — 왼쪽에서 밀려 들어옴) 클래스를 0.22s 붙였다가 320ms 뒤 제거. `.view`의 기존 `viewIn`과 겹치지 않게 선택자 우선순위로 덮으며, `.app-main`에 `overflow-x: hidden`을 더해 가로 넘침이 생기지 않게 함. `prefers-reduced-motion: reduce`에서는 애니메이션을 끔
  - 서비스 워커 캐시 `ha-v1.1.7`, `index.html` 자산 쿼리 `?v=1.1.7`, `app.js` 머리말·`window.HaruAnbu.version = '1.1.7'`
  - 헤드리스 Chromium(Playwright, `has_touch` 컨텍스트 + CDP `Input.dispatchTouchEvent`) 점검: 성인에서 왼쪽 스와이프 → 아동 전환, 아동에서 오른쪽 스와이프 → 성인 전환, 세로 스크롤(위·아래)·대각선 손짓·짧은 가로 이동(64px 미만)·긴 시간(0.8초 이상) 끄는 손짓·입력칸/글상자 안 스와이프·모달이 열린 상태의 스와이프·1장 요약표에서의 스와이프에서는 전환되지 않음, 전환 직후 `slide-from-*` 클래스가 붙음, 듣던 음성이 스와이프로 멈춰 적용됨, 콘솔 오류 0건, 외부 요청 0건
  - 스크린샷: `work/haru-anbu-tests/screenshots/v_swipe_v117.png`

- **안드로이드·삼성 인터넷 음성 인식 중복 단어 제거 (v1.1.6)**
  - 원인: 안드로이드 크롬·삼성 인터넷은 `SpeechRecognition`이 `continuous = true`일 때 `ev.results`에 앞부분부터 누적된 문장을 다시 보내고(`“확실히”` → `“확실히 잠을”` → `“확실히 잠을 자지 못한다”`), 앞 조각의 표기도 `37.5도` → `37.5°`처럼 바꿔 보낸다. 이전 코드는 `sessFinal += txt`·`joinSpoken` 단순 이어 붙이기라 `“확실히 확실히 잠을 확실히 잠을 자지 못한다”`, `“열이열이… 37.5도열이…”`처럼 같은 말이 반복됐다
  - `mergeSpoken(a, b)` 신설: 공백을 무시하고 숫자 뒤 `도`/`℃`/`º`를 `°`로 맞춰 비교(`speechNormChars`)한 뒤 ① `b`가 `a`로 시작하면(누적 덮어쓰기) `b` ② `a`가 이미 `b`로 시작·끝나면 `a` ③ `a`의 끝과 `b`의 앞이 겹치면(단어 경계이거나 2글자 이상) 겹친 부분을 한 번만 남기고 이어 붙임. 한 조각 안의 의도된 반복(`많이 많이`)은 건드리지 않음
  - 음성이 합쳐지는 모든 곳에 적용: `onresult`의 `sessFinal`·`interim` 누적, `baseFinal + sessFinal`, `.voice-sub` 실시간 표시(`updateVoiceLive`·`voiceCardHtml`), `stopVoice`·`onend` 승격·치명 오류·재시작 한도 처리
  - `spawnVoiceRecog`: `detectEnv()`로 안드로이드·삼성 인터넷·iOS(`Mobile`) UA를 감지해 `r.continuous = false`(데스크톱은 `true` 유지), 모바일 재시작 지연 `80ms`(데스크톱 `180ms`). `onend` 자동 재시작은 `voiceManualStop`이 설 때까지 그대로 동작
  - 서비스 워커 캐시 `ha-v1.1.6`, `index.html` 자산 쿼리 `?v=1.1.6`, `app.js` 머리말·`window.HaruAnbu.version = '1.1.6'`
  - 헤드리스 Chromium(Playwright) **통과 수·신규 점검**: 누적 `isFinal` `“확실히”` → `“확실히 잠을”` → `“확실히 잠을 자지 못한다”` → `“확실히 잠을 자지 못한다”`, 겹치는 `final`+`interim` `“확실히 잠을”` + `“잠을 자지 못한다”` → `“확실히 잠을 자지 못한다”`, 삼성 인터넷 실제 시퀀스 `“열이”` → `“열이 37.5도”` → `“열이 37.5° 물”` → `“열이 37.5° 물 한”` → `“열이 37.5° 물 한 컵”` → `“열이 37.5° 물 한 컵 마셨음”` → `“열이 37.5° 물 한 컵 마셨음”`, 안드로이드·삼성 인터넷 UA에서 `continuous=false`·`onend` 자동 재시작·`[멈추고 적용]` 후 재시작 없음, 데스크톱 UA `continuous=true` 유지, 콘솔 오류 0건, 외부 요청 0건
  - 스크린샷: `work/haru-anbu-tests/screenshots/v_voice_v116.png`(중복 없이 변환된 결과)

- **음성 녹음 연속 인식·멈추고 적용·변환 수정 (v1.1.5)**
  - `startVoice`/`spawnVoiceRecog`: `continuous = true`·`interimResults = true`·`ko-KR`. `onresult`는 매 결과 이벤트마다 그 세션의 `ev.results` 전체에서 확정(final)과 임시(interim) 문장을 다시 계산해 이전 세션 누적분(`baseFinal`)과 합침(`finalText` = 누적 확정, `interim` = 현재 임시). 첫 `isFinal`에서 자동으로 멈추거나 바로 적용하지 않음
  - 말하는 동안 `.voice-sub`에 `“누적 확정 + 임시”`를 실시간 표시(`updateVoiceLive`, 전체 재렌더 없이 텍스트만 갱신), 안내 문구를 `듣고 있어요… 다 말씀하신 뒤 [멈추고 적용] 버튼을 눌러 주세요.`로 바꾸고 `data-action="voiceStop"` 인라인 버튼 추가
  - `manualStop` 플래그와 `clearVoiceRecog`: 사용자가 `[멈추고 적용]`·마이크 카드 재탭·화면 전환 시에만 `stop()` 호출. 그 외 브라우저가 `onend`를 스스로 부르면(또는 `no-speech` 오류) `interim`을 `finalText`로 승격해 보존한 뒤 180ms 뒤 새 `SpeechRecognition`으로 자동 재시작(연속 24회 빈 재시작·`start()` 실패 시 안전 종료). `not-allowed`·`service-not-allowed`·`audio-capture`·`network`는 치명 오류로 처리하되 이미 들린 말은 적용
  - `stopVoice`는 `finalText + interim`을 합쳐 비어 있지 않으면 기존 `applyVoiceText`로 메모(`#adultNote`/`#adultPostNote`/`#childNote`)·칩·체온 칸에 반영하고, 비어 있으면 `들린 말이 없어요. 다시 눌러 말씀해 주세요.` 안내
  - `renderVoiceResult`: 결과 칸에 `들린 말: “인식된 문장”`(`.vr-said`)을 태그 위에 표시
  - 온보딩 2번째 장 문구를 `마이크 눌러 말로 기록` / `…말한 뒤 [멈추고 적용]을 누르면…`으로 수정. 성인 탭 전환·아동/성인 화면 전환·요약표 열기 시 듣던 음성은 자동으로 멈춰 적용
  - 서비스 워커 캐시 `ha-v1.1.5`, `index.html` 자산 쿼리 `?v=1.1.5`
  - 헤드리스 Chromium(Playwright) **371개 점검 전부 통과**(v1.1.4 329개 + 신규 42개): `SpeechRecognition`/`webkitSpeechRecognition` 모의로 ① 부분 문장 여러 조각 + `isFinal`에도 자동 종료 안 함·실시간 `.voice-sub` 누적 ② `no-speech` 무시·브라우저 `onend` 자동 재시작(2번째 인스턴스, 누적 문장 유지, 새 세션 문장 이어 붙임) ③ `[멈추고 적용]`으로 성인 누적 문장 → `#adultNote`·수면 `4~5시간`·`두통` 칩·결과 칸 `들린 말:` 태그, 아동 `우리 아이 38.9도 …` → `#tempInput 38.9`·`콧물·기침` 칩·`#childNote` ④ 빈 상태 멈춤 안내 ⑤ 치명 `not-allowed`에서도 기존 발화 적용·권한 안내·재시작 없음, 콘솔 오류 0건, 외부 요청 0건
  - 스크린샷: `work/haru-anbu-tests/screenshots/v_voice_v115.png`(성인 변환 결과), `v_voice_listening_v115.png`(듣는 중·멈추고 적용 버튼), `v_voice_child_v115.png`(아동 변환 결과)

- **Android WebView 감지 · 삼성 브라우저 안내 · 의견 안내 카드 (v1.1.4)**
  - `detectEnv()`: 인앱 UA 정규식에 Android WebView 표준 토큰 `; wv\)|WebView` 추가(Android UA에 한해 적용), `standalone`(홈 화면 설치 PWA)이면 인앱으로 보지 않음. 일반 크롬·삼성 인터넷·사파리·데스크톱(Chrome·Safari·Edge) UA에서는 `inApp=false` 유지, WebView UA는 `isChrome`에서 제외
  - 안드로이드 인앱 배너: `인앱에서는 음성 입력·홈 화면 설치가 제한돼요. 크롬이나 삼성 브라우저로 열면 바로 쓸 수 있어요` + 보조 안내 `오른쪽 위(⋮) → 다른 브라우저 / 삼성 브라우저에서 열기` + 기존 `[크롬으로 열기]`·`[주소 복사]`. 배너 높이 97.7px(3줄, 390×844에서 헤더·본문·하단 바 3단 구조 유지)
  - 설치 안내 모달: 안드로이드 인앱 1단계를 `아래 [크롬으로 열기] 버튼을 누르거나, 오른쪽 위 ⋮ 메뉴 → ‘다른 브라우저로 열기’ / ‘삼성 브라우저에서 열기’를 누르세요.`로 보완(2·3단계도 크롬·삼성 브라우저 병기). 삼성 인터넷 안내에 `삼성 브라우저에서 [설치]가 실패하면 오른쪽 아래 줄 3개(≡) → ‘현재 페이지 추가’ → ‘홈 화면’을 누르면 바로 아이콘이 생겨요` 안내 추가
  - 의견 안내 카드(v1.1.4 당시 '만든 사람' 카드 → v1.1.12에서 실명·소속·외부 링크 제거): `[i]` 정보 모달 `.maker-box`(소개·피드백 문구) + 성인·아동 입력 본문 맨 아래 `.maker-credit` 1줄(누르면 `i` 모달, 요약표에는 없음)
  - 서비스 워커 캐시 `ha-v1.1.4`, `index.html` 자산 쿼리 `?v=1.1.4`
  - 헤드리스 Chromium(Playwright) **329개 점검 전부 통과**(v1.1.3 281개 + 신규 48개): `; wv)`·`WebView` UA 배너·intent·보조 안내, standalone(모의 `display-mode: standalone`) WebView UA에서 배너 숨김·이미 설치됨 안내, 데스크톱 Chrome·Safari·Edge 숨김, 삼성 인터넷·안드로이드 인앱 모달 문구, 의견 안내 카드·크레딧 위치·요약표 제외, 콘솔 오류 0건, 외부 요청 0건
  - 스크린샷: `work/haru-anbu-tests/screenshots/v_inapp_banner_v114.png`(WebView UA), `v_info_maker.png`, `v_maker_credit_bottom.png`, `v_install_samsung.png`, `v_install_inapp_android.png`

- **설치 안내 1·2·3단계 상세화 + 원클릭 바로 설치 (v1.1.3)**
  - 상단 `[설치]` 버튼(`onInstallTap`): `beforeinstallprompt`(`deferredPrompt`)가 준비된 브라우저에서는 안내 모달 없이 **바로 브라우저 기본 설치 팝업**(`prompt()`)을 띄운다. 수락(`accepted`)하면 토스트 `홈 화면에 추가했어요`, 취소(`dismissed`)하면 조용히 닫고, 어느 쪽이든 `deferredPrompt`를 비운다. `deferredPrompt`가 없을 때만 설치 안내 모달이 뜬다
  - 설치 안내 모달(`installModalHtml`): 기존 한 줄 문구를 `.info-list`/`.info-item` 1·2·3 번호 카드로 바꿔 **무슨 아이콘이 화면 어느 위치에 있는지**까지 안내 — 안드로이드 크롬 / 안드로이드 삼성 인터넷(`detectEnv().isSamsung = /SamsungBrowser/i`) / iOS Safari / 기타 안드로이드 브라우저 / 기타 아이폰 브라우저(크롬 등) / PC 크롬·엣지(1·2단계) / 인앱 브라우저(안드로이드: `[크롬으로 열기]` intent 링크 + `[주소 복사]` + `[확인]`, 아이폰: `[주소 복사]` + `[확인]`) / 이미 앱으로 열린 경우(standalone) / 원클릭 설치 보조 안내("버튼이 안 먹히면 아래 순서로 직접 추가하세요")
  - `.info-tx > b`·`> span` 자식 선택자로 정리해 제목·설명 안의 강조 `<b>`가 줄을 바꾸지 않도록 하고, 3버튼 하단 바(`.modal-foot-3`)·링크형 버튼(`a.btn-primary`) 스타일 추가
  - 서비스 워커 캐시 `ha-v1.1.3`, `index.html` 자산 쿼리 `?v=1.1.3`
  - 헤드리스 Chromium(Playwright) **281개 점검 전부 통과**(v1.1.2 197개 + 신규 84개): `[설치]` 즉시 `prompt()`(수락/취소) 흐름, UA 7종 모달의 1·2·3단계 `.info-item`·하단 버튼·intent 링크·390×844 무스크롤 표시, 콘솔 오류 0건, 외부 요청 0건, 서비스 워커 캐시 `ha-v1.1.3`
  - 스크린샷: `work/haru-anbu-tests/screenshots/v_install_modal.png`(안드로이드 크롬), `v_install_samsung.png`, `v_install_ios_safari.png`, `v_install_inapp_android.png`, `v_install_inapp_ios.png`, `v_install_android_other.png`

- **인앱 브라우저 자동 안내 배너 추가 (v1.1.2)**
  - 카톡·인스타·네이버·라인·밴드·다음 등 인앱 UA(`KAKAOTALK|Instagram|FBAN|FBAV|Line\/|NAVER\(inapp|DaumApps|BAND`)에서만 헤더 바로 아래 배너가 뜨도록 추가. `#inappBanner`는 헤더와 본문 사이의 `flex-shrink:0` flex item이라 100dvh 3단 구조(헤더·내부 스크롤 본문·하단 바)를 그대로 유지
  - 안드로이드 인앱: `[크롬으로 열기]`(`intent://…;package=com.android.chrome;S.browser_fallback_url=…;end` 링크, 열리지 않으면 1.5초 뒤 주소 복사 안내 토스트) + `[주소 복사]`. iOS 인앱: `오른쪽 위(또는 아래) ··· 메뉴 → Safari로 열기` + `[주소 복사]`
  - `✕` 닫기 → `sessionStorage` `haru_anbu_inapp_dismissed_v1`로 이번 세션(새로고침 포함) 동안 숨김, 새 세션에서는 다시 표시
  - 1장 요약표(`.phone.is-summary`)에서는 JS·CSS 양쪽에서 배너를 숨겨 390×844 한 화면이 그대로 유지됨을 확인
  - 헤드리스 Chromium(Playwright) **197개 점검 전부 통과**(v1.1.1 158개 + 신규 39개): 안드로이드/iOS 카톡 UA 배너 노출·intent 링크·Safari 안내·주소 복사·실패 토스트·닫기/세션 유지·요약표 숨김, 일반 안드로이드 크롬·iOS 사파리·삼성인터넷에서 숨김, BAND·NAVER(inapp·Instagram·DaumApps·Line UA 감지, 콘솔 오류 0건, 외부 요청 0건, 서비스 워커 캐시 `ha-v1.1.2`
  - 스크린샷: `work/haru-anbu-tests/screenshots/v_inapp_banner.png`(안드로이드 카톡 UA), `v_inapp_banner_ios.png`, `v_inapp_banner_summary.png`

- **하단 바 분리·버튼 겹침 제거 패치 (v1.1.1)**
  - 성인·아동 기록 화면도 요약표와 같은 **100dvh flex 3단 구조**로 통일: 상단 헤더(`flex-shrink:0`) + 내부 스크롤 본문(`.app-main`, `overflow-y:auto`, `min-height:0`) + 분리된 아래쪽 flex item 하단 바(`.bottom-bar`, 기존 `position: sticky` + 투명 그라데이션 제거). 이제 문서는 스크롤되지 않고 본문만 스크롤되며, 하단 바가 본문 내용 위로 떠서 겹치는 일이 없다
  - 하단 바는 불투명 흰 배경(`#ffffff`) + `1px solid var(--line)` 상단 구분선 + 옅은 위쪽 그림자. 본문 마지막 카드와 하단 바 사이에 겹침 없음
  - 버튼 위계 정리: `오늘 상태 기록 저장`·`약 경과 기록 저장`·`오늘 증상·돌봄 기록 저장`은 입력 폼 안의 저장 버튼으로 **흰 배경 + 테마색 테두리·글자**, 하단 바의 `의사 선생님께 보여줄 1장 열기`·`소아과 선생님께 1장 보여주기`는 **채운(filled) 그라데이션** 버튼으로 구분
  - 화면 전환(`setView`·`openSummary`·`closeSummary`) 시 본문 스크롤 위치를 맨 위로 초기화
  - 헤드리스 Chromium(Playwright) **158개 점검 전부 통과**(v1.1.0 151개 + 신규 7개): 콘솔 오류 0건, 외부 요청 0건, 서비스 워커 캐시 `ha-v1.1.1`
  - 390×844 측정: 성인 문서 `844/844`·본문 `1483/626`·하단 바 `769.0~844.0`(본문 하단 769.0과 정확히 맞닿음), 아동 문서 `844/844`·본문 `2051/625`·하단 바 `769.0~844.0`. `오늘 상태 기록 저장` 버튼이 보이는 위치와 맨 아래로 스크롤한 위치 모두에서 저장 버튼이 하단 바 위에 있으며 겹치지 않음 확인
  - 스크린샷: `work/haru-anbu-tests/screenshots/v_adult_bottom_check.png`(390×844, `오늘 상태 기록 저장` 버튼이 보이는 위치), `v_adult_viewport.png`, `v_child_viewport.png`, `v_child_bottom_check.png`

- **1장 요약표 한 화면 압축·인쇄 제거 패치 (v1.1.0)**
  - 인쇄/PDF 출력 제거: 요약표 하단 `인쇄 / PDF 저장` 버튼과 `window.print()` 핸들러, `@media print`·`@page` CSS, 관련 안내 문구(`[i]` 안내·`privacy.html`·README) 정리. 하단 바는 `돌아가기`·`텍스트 복사` 2열 균등 버튼
  - 390×844·360×740에서 기본 접힘 상태 측정: 문서 `scrollHeight == clientHeight`, 요약 본문 `scrollHeight == clientHeight`, 면책 문구 하단이 하단 바 위에 위치(가림 없음). 아동 10건 기준 `면책 하단 541px < 하단 바 상단 779px`, 성인 3건 기준 `510px < 779px`
  - 시간순 상세 메모 최근 3건 접힘·`이전 기록 7건 더보기` 토글·펼침(10건)·재접힘·삭제 후 재계산(6건), 3건 이하일 때 토글 없음, 접힘 상태 텍스트 복사에 전체 기록 포함 확인. 펼침 시에도 문서 스크롤 없이 요약 본문 안에서만 스크롤되고 마지막 행·면책 문구까지 하단 바 위에 닿는 것 확인
  - 헤드리스 Chromium(Playwright) **151개 점검 전부 통과**: 콘솔 오류 0건, 외부 요청 0건, 서비스 워커 캐시 `ha-v1.1.0`
  - 스크린샷: `work/haru-anbu-tests/screenshots/v_summary_child_viewport.png`, `v_summary_adult_viewport.png`(390×844, full_page=False)

## 이전 검증 기록 (2026-12-19, v1.0.0)

- JS 문법: `esprima`로 `app.js`·`sw.js` 파싱 통과 (`node`가 이 작업 환경에 없어 esprima + 실제 Chromium 실행으로 대체 검증)
- `manifest.json` JSON 파싱·아이콘 3항목, `index.html`·`privacy.html`의 모든 상대 경로 존재 확인
- 헤드리스 Chromium(Playwright, Python)으로 121개 점검 통과: 안내 슬라이드·저장 플래그, 한국어 파서 23문장, 성인/아동 기록·30종/18종 칩·직접입력·음성(키보드 대체) 반영, SVG 그래프, 해열제 성분 분리, 요약표 타일·타임라인·삭제·클립보드, 설치 안내(UA 3종+프롬프트), 개인정보 처리방침, 서비스 워커 캐시(`ha-v1.0.0`) 및 외부 요청 0건, 360px 가로 넘침 없음, 전체 지우기, 콘솔 오류 0건
