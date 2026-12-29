/* 하루안부 — app.js (v1.1.25)
 * 비진단·사실 기록 전용 / 100% 내 폰 저장(localStorage) / 성인·아동 분리 저장
 * 기록은 외부 서버로 보내지 않는다(사용자가 [의견 보내기]를 누를 때만 설문 3문항을 Google Forms로 전송). 회원가입·외부 API 호출 없음.
 * v1.1.25 — 음성 인식 안정성 보강: 모든 기기에서 continuous=false + onend 뒤 150ms 자동 재시작 유지,
 *             [멈추고 적용] 뒤 마지막 final·onend를 최대 1.8초(VOICE_STOP_FALLBACK) 기다렸다가 반영해 끝말을 놓치지 않음,
 *             세션 신원 가드(recog === r)·ev.resultIndex 읽기 유지, network는 치명 오류로 즉시 중단·안내.
 * v1.1.24 — 안드로이드 뒤로가기(버튼·제스처) 대응: 열린 모달·요약표·아동 탭·'진료 후' 탭마다 history 항목 하나를 쌓아(pushState),
 *             뒤로가기(popstate)면 가장 위에 열린 것부터 닫거나(모달→요약표) 기본 화면으로 돌아간다(아동→성인, 진료 후→진료 전).
 *             UI로 닫을 때는 history.back()으로 항목을 정리해 두 번 눌러야 닫히는 잔여 항목을 남기지 않는다.
 * v1.1.23 — 음성 입력을 「말로 보육일지」(voice-care-log) 검증본과 같은 '끊기지 않는 연속 녹음' 방식으로 재정비:
 *             마이크를 한 번 누르면(userStopped=false) 사용자가 다시 눌러 중지하기 전까지 무음·no-speech·onend에도
 *             150ms(VOICE_RESTART_DELAY) 뒤 새 SpeechRecognition으로 자동 재시작(재시작 횟수 제한 없음).
 *             onend 때 진행 중이던 interim을 pendingInterim에 보관하고 다음 세션 final과 겹치면 한 번만 남김(commitVoiceFinal),
 *             mergeSpoken과 함께 같은 문장이 두 번 붙지 않게 함. 녹음 중 경과 시각(00:00)·[멈추고 적용] 안내 표시.
 *             권한 거부(not-allowed/service-not-allowed)·마이크 없음(audio-capture)·언어 미지원(language-not-supported)
 *             치명 오류일 때만 깔끔하게 종료하고 안내. no-speech 등 일시 오류는 녹음을 끄지 않으며, network는 1.2초 뒤 다시 듣고 안내 문구를 띄운다.
 * v1.1.22 — 화면 전환음을 완전히 제거(무음). TAP_SRC·TAP_VOLUME·getTapAudio·preloadTapSound·playTapSound와 전환 시 재생 호출을 모두 삭제하고
 *             assets/tap.mp3 파일·오프라인 캐시 항목도 제거. 스와이프 드래그·0.30s 슬라이드·0.24s 스프링백 애니메이션은 그대로 유지.
 * v1.1.21 — 화면 전환 효과음을 CC0 1.0(퍼블릭 도메인) 아주 짧은 나무 톡 'Wood Tap'(assets/tap.mp3, 65ms · 44.1kHz 모노 · 128kbps · 2,088B,
 *             SFXMint 'Wooden User Interface Click 56' 원본을 가공)으로 교체. 앞무음 제거 후 45~110ms만 남겨 총 0.065초 · 끝 12ms 코사인 페이드아웃,
 *             highpass=f=160로 150Hz 이하 웅웅거림 컷 · lowpass=f=3800으로 3.8kHz 이상 고음 완화, 모노(1ch),
 *             ffmpeg volumedetect mean −19.4dB · peak −2.1dB, TAP_VOLUME = 0.45 (알림음보다 훨씬 은은하고 작은 수준).
 *             v1.1.20의 '스윽~' 스와이프음(assets/swipe.mp3)은 삭제, sw.js 오프라인 캐시 ASSETS는 ./assets/tap.mp3만 포함.
 * v1.1.20 — 화면 전환 효과음을 물방울 '퐁' 소리에서 CC0 1.0(퍼블릭 도메인) 종이/스와이프 '스윽~' 후시(assets/swipe.mp3,
 *             0.36초 · 44.1kHz 스테레오 · 128kbps · 6,686B, SFXMint 'Papery Interface Swipe Whoosh 32 (No Reverb)')로 교체.
 *             리버브·에코·방 잔향은 일절 넣지 않고(원음이 No Reverb) 앞무음 20ms만 잘라 즉시 반응하게 다듬음.
 *             4.5kHz 이상의 날카로운 고음을 lowpass=f=4500 + 하이셸 -3dB@4500Hz로 부드럽게 정돈,
 *             ffmpeg volumedetect mean −19.5dB · peak −1.8dB, SWIPE_VOLUME = 0.65 (자연스럽고 과하지 않은 크기)
 * v1.1.19 — 화면 전환 효과음을 합성음에서 CC0 1.0(퍼블릭 도메인) 자연 물방울 '퐁' 녹음·AI 생성 음원(assets/drop.mp3,
 *             0.50초 · 44.1kHz 스테레오 · 128kbps · 9,194B, SFXMint 'Glass Drop Water Plop 01')으로 교체.
 *             유리잔에 물방울이 떨어지는 자연스러운 저중음 공명('퐁')에 짧은 스테레오 잔향을 -9dB로 살짝 더해 입체감을 살리고,
 *             앞무음 57ms를 잘라 즉시 반응(어택 1ms)하게 다듬음. ffmpeg volumedetect mean −17.4dB · peak −1.2dB, DROP_VOLUME 0.85 → 0.80
 * v1.1.18 — 물방울 '퐁당' 소리(assets/drop.mp3) 고음 완화 — 음량(peak -1.5dB·mean -14.2dB, DROP_VOLUME 0.85)은 유지하고
 *             주파수 대역만 포근한 중저음으로 내려 재합성('퐁' 260→520Hz 100ms + 85ms 뒤 '당' 360→660Hz 80ms, 40% 볼륨),
 *             800Hz 이상 고주파 에너지 0.0004%(순수 사인파), 총 0.28초
 * v1.1.17 — 물방울 '퐁당' 소리(assets/drop.mp3) 스마트폰 스피커 음량·명료도 보강:
 *             순수 사인파 상승 스윕을 스마트폰 소형 스피커가 잘 내는 음역대로 올려 재합성
 *             ('퐁' 540→1120Hz 95ms + 80ms 뒤 '당' 760→1380Hz 75ms, 45% 볼륨),
 *             피크 -1.6dB·mean -14.3dB(v1.1.16은 -6.4dB·-22.1dB), DROP_VOLUME 0.45 → 0.85
 * v1.1.16 — 화면 전환 효과음을 카메라 셔터음에서 맑고 부드러운 물방울 '퐁당' 소리(assets/drop.mp3, 0.27초)로 교체:
 *             기포 공명 모델 순수 사인파 상승 스윕 2개('퐁' 360→780Hz 85ms + 75ms 뒤 '당' 580→1020Hz 65ms, 35% 볼륨),
 *             DROP_VOLUME 0.45·Audio 프리로드·pause()→currentTime=0→play() 유지, 노이즈·고주파 배음 0
 * v1.1.15 — 셔터음 고음 완화·볼륨 최적화: assets/shutter.mp3를 lowpass=f=2600·volume=-4dB·5ms 페이드 인/아웃으로 다시 인코딩,
 *             SHUTTER_VOLUME 0.8 → 0.15로 낮춰 밤중·아이 옆에서도 은은하게 들리게 조정
 * v1.1.14 — 화면 전환 효과음을 Web Audio 합성에서 실제 카메라 셔터음 파일(assets/shutter.mp3, 0.35초)로 교체,
 *             Audio 객체 프리로드·볼륨 0.8·연속 전환 시 pause()→currentTime=0→play()로 겹침 없이 재생, 오프라인 캐시(sw.js ASSETS)에 포함
 * v1.1.13 — 증상 섹션의 복수 선택 안내 문구 제거·[+ 더보기 (30종/18종)]을 섹션 제목 바로 옆에 배치,
 *             본문 맨 아래 [💬 사용해보니 어떠신가요? 의견 남기기] 14px·46px 알약 버튼,
 *             1장 요약표 하단 [💬 사용 의견 남기기] 보조 알약 버튼, 화면 전환 효과음 → 2단 기계식 카메라 셔터음 '찰칵!'(Web Audio API 합성)
 * v1.1.12 — 앱 내 피드백 팝업([💬 의견 남기기]·[i] 안내의 [💬 바로 의견 남기기]): 만족도·사용 화면 칩 + 자유 의견(200자)
 *             → Google Forms no-cors POST(설문 3값만, 체온·증상·메모 등 건강 기록은 전송 안 함), 완료 확인 시트·실패 안내,
 *             만든 사람 실명·소속 표시와 외부 링크 제거
 * v1.1.11 — 인앱 배너·설치 안내 모달에 [삼성 인터넷으로 열기](com.sec.android.app.sbrowser) 인텐트 버튼 추가,
 *             크롬 설치 안내 문구 보완('오른쪽 위 ⋮ 메뉴를 아래로 내려 홈 화면에 추가 또는 앱 설치')
 * v1.1.10 — 아동 '오늘 체온' 카드 [초기화] 버튼(확인 모달 → 체온 기록 비움), 큰 버튼으로 시각 맞추기(지금·30분 전·1시간 전·2시간 전 + 오전/오후·시·분 스텝),
 *             휴대폰 기본 시계판(네이티브 시각 입력) 제거 — 체온·해열제·성인 약 경과 시각 모두 같은 선택기, 저장 값은 기존 'HH:MM' 그대로
 * v1.1.9 — 손끝을 따라오는 축 고정 실시간 스와이프 드래그·스프링백·0.30s 부드러운 전환, 화면 전환 효과음(Web Audio API 합성)
 */
(function () {
  'use strict';

  var APP_TITLE = '하루안부 — 내 폰에만 저장하는 몸 상태 기록';
  var STORAGE_KEYS = {
    adult: 'haru_anbu_adult_v1',
    child: 'haru_anbu_child_v1',
    ui: 'haru_anbu_ui_v1'
  };

  // 인앱 브라우저 안내 배너를 이번 세션에서 닫았는지 기록하는 열쇠(sessionStorage).
  var INAPP_DISMISS_KEY = 'haru_anbu_inapp_dismissed_v1';

  // 요약표가 폰 한 화면에 들어오도록 시간순 상세 메모는 기본적으로 최근 3건만 보여 준다.
  var SUMMARY_ENTRY_LIMIT = 3;

  // 앱 내 피드백 설문 — Google Forms '하루안부 사용자 의견'(2026-12-20 생성).
  // 보내는 값은 아래 설문 3문항뿐이며, 체온·증상·메모 같은 건강 기록은 절대 담지 않는다.
  var FEEDBACK_FORM = {
    action: 'https://docs.google.com/forms/d/e/1FAIpQLScO31cXi1b0q_7xMuDtUj8km3PRMmPs8kKil0hWgFqty3dPJg/formResponse',
    entryRating: 'entry.1069449520',  // 써 보니 어떠셨나요?
    entryScreen: 'entry.124488725',   // 어떤 화면을 쓰셨나요?
    entryText: 'entry.387299665'      // 불편했던 점이나 있었으면 하는 기능
  };
  var FEEDBACK_RATINGS = [
    { value: '😊 아주 좋아요', emoji: '😊', label: '아주 좋아요' },
    { value: '🙂 괜찮아요', emoji: '🙂', label: '괜찮아요' },
    { value: '🤔 보통이에요', emoji: '🤔', label: '보통이에요' },
    { value: '😅 아쉬워요', emoji: '😅', label: '아쉬워요' }
  ];
  var FEEDBACK_SCREENS = ['성인', '아동', '둘 다'];
  var FEEDBACK_TEXT_MAX = 200;

  /* ───────────── 상수 ───────────── */

  var ADULT_SLEEP = [
    { key: '3h-', label: '3시간 이하' },
    { key: '4-5h', label: '4~5시간' },
    { key: '6-7h', label: '6~7시간' },
    { key: '8h+', label: '8시간 이상' }
  ];
  var ADULT_COND = [
    { key: 'very-bad', label: '매우나쁨' },
    { key: 'tired', label: '피곤함' },
    { key: 'normal', label: '보통' },
    { key: 'good', label: '양호' },
    { key: 'great', label: '좋음' }
  ];

  var ADULT_GROUPS = [
    { key: 'freq', label: '자주', items: ['두통', '어지럼', '속쓰림', '피로감'] },
    { key: 'resp', label: '호흡기', items: ['기침·가래', '목 따가움', '코막힘', '숨참'] },
    { key: 'digest', label: '소화', items: ['메스꺼움', '구토', '설사·복통', '변비', '소화 안 됨'] },
    { key: 'pain', label: '통증·근육', items: ['어깨·허리', '손발 저림', '관절 시림', '근육통', '눈 피로'] },
    { key: 'mind', label: '기분·잠', items: ['불면', '가슴 두근거림', '불안·초조', '집중 안 됨', '의욕 저하'] },
    { key: 'skin', label: '피부·기타', items: ['두드러기', '가려움', '붓기', '식은땀', '오한', '미열', '입안 헐음'] }
  ];
  var ADULT_PRIMARY = ADULT_GROUPS[0].items;
  var ADULT_ALL = ADULT_GROUPS.reduce(function (acc, g) { return acc.concat(g.items); }, []);

  var CHILD_PRIMARY = ['콧물·기침', '목·귀 아픔', '구토·설사', '발진·두드러기', '물 잘 마심', '식사 소량', '기운 처짐'];
  var CHILD_MORE_SYMPTOMS = ['열감·땀', '배앓이', '눈곱', '소변 적음', '숨 찬 느낌', '잠투정'];
  var CHILD_MORE_CARE = ['약 잘 먹음', '잘 잤음', '안아달라 보챔', '미온수 닦음', '기운 회복'];
  var CHILD_CARE = ['물 잘 마심', '식사 소량', '약 잘 먹음', '잘 잤음', '안아달라 보챔', '미온수 닦음', '기운 회복'];
  var CHILD_ALL = CHILD_PRIMARY.concat(CHILD_MORE_SYMPTOMS, CHILD_MORE_CARE);

  var MED = {
    acetaminophen: {
      key: 'acetaminophen',
      name: '아세트아미노펜',
      brand: '타이레놀',
      full: '아세트아미노펜(타이레놀)',
      short: '타이레놀'
    },
    nsaid: {
      key: 'nsaid',
      name: '이부프로펜·덱시부프로펜',
      brand: '부루펜/맥시',
      full: '이부프로펜·덱시부프로펜(부루펜·맥시)',
      short: '부루펜·맥시'
    }
  };

  var MIC_SVG = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3" fill="currentColor"/><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><path d="M12 18v3M8.5 21h7" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';

  var BEAR_SVG = '<svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="9" cy="11" r="6.5" fill="#FFE9D6"/><circle cx="31" cy="11" r="6.5" fill="#FFE9D6"/><circle cx="9" cy="11" r="3.2" fill="#F2B79E"/><circle cx="31" cy="11" r="3.2" fill="#F2B79E"/><ellipse cx="20" cy="22" rx="14.5" ry="13" fill="#FFF3E6"/><ellipse cx="20" cy="25.5" rx="6" ry="4.6" fill="#FFE2CC"/><circle cx="14.5" cy="20.5" r="1.9" fill="#4A332C"/><circle cx="25.5" cy="20.5" r="1.9" fill="#4A332C"/><ellipse cx="20" cy="24" rx="2.2" ry="1.5" fill="#6B4A3C"/><path d="M20 25.5v2.2M20 27.7c-1.4 1.4-3 1.4-4 .2M20 27.7c1.4 1.4 3 1.4 4 .2" stroke="#6B4A3C" stroke-width="1.3" stroke-linecap="round" fill="none"/><circle cx="11.5" cy="24.5" r="1.8" fill="#F5A88E" opacity=".7"/><circle cx="28.5" cy="24.5" r="1.8" fill="#F5A88E" opacity=".7"/></svg>';

  var ONB_SLIDES = [
    {
      badge: '개인정보 보호',
      title: '기록은 오직<br>내 휴대폰에만 남아요',
      cards: [
        { t: '회원가입 · 서버 저장 없음', d: '외부 서버로 전송되지 않아 민감한 건강 기록도 안심할 수 있어요.' },
        { t: '성인 · 아동 완전 분리', d: '본인 기록과 아이 기록이 섞이지 않게 따로 저장됩니다.' },
        { t: '브라우저 데이터 삭제 주의', d: '브라우저 캐시를 지우면 기록이 사라지니 중요 기록은 요약표로 저장하세요.' }
      ],
      btn: '다음 (1/3) →'
    },
    {
      badge: '쉬운 입력 방법',
      title: '손이 바쁠 땐 말로,<br>조용한 곳에선 터치로',
      cards: [
        { t: '마이크 눌러 말로 기록', d: '“우리 아이 38.4도, 타이레놀 먹임”처럼 말한 뒤 [멈추고 적용]을 누르면 체온과 약을 칸에 채워요.' },
        { t: '카톡 창 말고 기본 브라우저로', d: '크롬·사파리에서 열어야 음성 입력이 되고, 홈 화면 아이콘 설치도 가능해요.' },
        { t: '진료 전후 버튼 하나로 요약', d: '병원에 도착하면 ‘의사 보여주기용 1장’을 눌러 바로 내미세요.' }
      ],
      btn: '다음 (2/3) →'
    },
    {
      badge: '꼭 알아둘 점',
      title: '진단이나 해석 없이<br>사실만 정리해 드려요',
      cards: [
        { t: '의학적 판단·처방 아님', d: '증상 검색이나 병명 추측 기능은 제공하지 않으며, 사실 메모 전용입니다.' },
        { t: '해열제 시간도 사실만 표시', d: '성분별 마지막 복용 시각만 보여 드려요. 추가 복용 여부는 의사·약사와 상의하세요.' },
        { t: '응급 상황은 즉시 119·병원', d: '고열이 이어지거나 아이가 심하게 처질 땐 기록보다 진료를 먼저 받으세요.' }
      ],
      btn: '확인하고 시작하기'
    }
  ];

  /* ───────────── 음성 텍스트 파서 (순수 함수) ───────────── */

  var KOR_HOURS = { 한: 1, 두: 2, 세: 3, 네: 4, 다섯: 5, 여섯: 6, 일곱: 7, 여덟: 8, 아홉: 9, 열: 10, 열한: 11, 열두: 12 };

  var COND_RULES = [
    ['very-bad', /매우\s*나쁘|아주\s*나쁘|완전\s*나쁘|엄청\s*나쁘|최악|견딜\s*수\s*없|너무\s*힘들/],
    ['tired', /피곤|지침|지쳤|녹초|기운이?\s*없|기운\s*없|힘들|몸이\s*무거|안\s*좋|좋지\s*않|별로/],
    ['normal', /보통|그럭저럭|무난|쏘쏘/],
    ['good', /양호|괜찮|나아졌|좋아졌|한결|호전/],
    ['great', /좋음|컨디션\s*좋|좋아|개운|최고|만족/]
  ];

  // 성인 증상 30종 — 공백을 지운 문자열(flat)에 적용
  var ADULT_SYM_RULES = [
    ['두통', /두통|머리가?아[프파]|머리가?지끈|머리가?깨질|편두통/],
    ['어지럼', /어지럽|어지럼|핑돌|빙빙/],
    ['속쓰림', /속쓰|속이?쓰|쓰리|위산|명치가?쓰/],
    ['피로감', /피로|무기력|축처/],
    ['기침·가래', /기침|가래|재채기/],
    ['목 따가움', /목이?아[프파]|목아[프파]|목이?따[갑가]|목이?칼칼|인후/],
    ['코막힘', /코가?막|코막|코가?답답/],
    ['숨참', /숨이?차|숨차|숨이?참|숨참|숨이?가[뻡빠]/],
    ['메스꺼움', /메스꺼|메슥|울렁/],
    ['구토', /구토|토했|토함|토해|게워/],
    ['설사·복통', /설사|복통|배가?아[프파]|배아[프파]|아랫배가?아/],
    ['변비', /변비|대변이?안|배변이?안/],
    ['소화 안 됨', /소화가?안|소화안|체했|더부룩/],
    ['어깨·허리', /어깨|허리|등이?아[프파]|등아[프파]/],
    ['손발 저림', /저리|저림|손이?저|발이?저/],
    ['관절 시림', /관절|무릎이?시|시리|시림/],
    ['근육통', /근육|몸살|쑤시/],
    ['눈 피로', /눈이?피로|눈피로|눈이?뻑뻑|눈이?침침/],
    ['불면', /불면|잠이?안|잠이?오지|뒤척|자다가?깨|자다깨/],
    ['가슴 두근거림', /두근|심장이?빨리|가슴이?떨/],
    ['불안·초조', /불안|초조|긴장|조마조마/],
    ['집중 안 됨', /집중이?안|집중안|머리가?안돌아|산만/],
    ['의욕 저하', /의욕|하기?싫|귀찮/],
    ['두드러기', /두드러기/],
    ['가려움', /가렵|가려움|긁고/],
    ['붓기', /붓기|부어|부종/],
    ['식은땀', /식은땀|땀이?많|땀을?흘/],
    ['오한', /오한|춥고?떨|한기가/],
    ['미열', /미열|열이?조금|살짝?열/],
    ['입안 헐음', /입안이?헐|입병|구내염/]
  ];

  // 아동 증상 11종
  var CHILD_SYM_RULES = [
    ['콧물·기침', /콧물|기침|재채기/],
    ['목·귀 아픔', /목이?아[프파]|목아[프파]|귀가?아[프파]|귀아[프파]|귀를?잡|귀를?만져/],
    ['구토·설사', /구토|토했|토함|토해|설사|게워/],
    ['발진·두드러기', /발진|두드러기|붉게|뭐가?났|땀띠/],
    ['기운 처짐', /기운이?없|기운없|축처|처져|늘어져/],
    ['열감·땀', /열감|땀이|땀을|후끈|뜨거워|이마가?뜨/],
    ['배앓이', /배앓|배를?아[프파]|배가?아[프파]|배아[프파]/],
    ['눈곱', /눈곱/],
    ['소변 적음', /소변이?적|소변적|소변이?안|쉬를?안|쉬가?적/],
    ['숨 찬 느낌', /숨이?차|숨차|숨참|숨이?가[뻡빠]/],
    ['잠투정', /잠투정|낮잠을?안|낮잠을?거부/]
  ];

  // 아동 돌봄 기록 7종
  var CHILD_CARE_RULES = [
    ['물 잘 마심', /물(을)?[가-힣]{0,5}(마|먹)|물(반|한)/],
    ['식사 소량', /식사(를)?조금|밥을?조금|밥조금|조금먹|죽을?조금|죽조금|식사량이?적|입맛이?없/],
    ['약 잘 먹음', /약을?먹|약먹|약을?잘/],
    ['잘 잤음', /푹잤|잘잤|푹자|잘자/],
    ['안아달라 보챔', /안아달라|안아줘|보채|보챔|업어달라/],
    ['미온수 닦음', /미온수|목욕|닦아|물수건/],
    ['기운 회복', /기운이?나|활기|좋아졌|되살아/]
  ];

  var CARE_NEG = {
    '물 잘 마심': /물[을를]?\s*(안|못|거의\s*안|별로\s*안)\s*(마|먹)/,
    '식사 소량': /(밥|식사|죽)[을를]?\s*(안|못|거의\s*안)\s*(먹|해|했)/,
    '약 잘 먹음': /약[을를]?\s*(안|못|거의\s*안)\s*먹/,
    '잘 잤음': /(잘|푹)\s*(못|안)\s*(잤|자)/
  };

  var MED_KEYWORDS = [
    { kw: '아세트아미노펜', ing: 'acetaminophen' },
    { kw: '덱시부프로펜', ing: 'nsaid' },
    { kw: '이부프로펜', ing: 'nsaid' },
    { kw: '맥시부펜', ing: 'nsaid' },
    { kw: '덱시부펜', ing: 'nsaid' },
    { kw: '타이레놀', ing: 'acetaminophen' },
    { kw: '부루펜', ing: 'nsaid' },
    { kw: '아세트', ing: 'acetaminophen' },
    { kw: '챔프', ing: 'acetaminophen' }
  ];
  var MED_RE = new RegExp(MED_KEYWORDS.map(function (k) { return k.kw; }).join('|'), 'g');

  function bucketSleep(n) {
    if (n <= 3) return '3h-';
    if (n <= 5) return '4-5h';
    if (n <= 7) return '6-7h';
    return '8h+';
  }

  function parseSleepFromText(text) {
    var t = text.replace(/(열한|열두|다섯|여섯|일곱|여덟|아홉|한|두|세|네|열)\s*시간/g, function (m, w) {
      return (KOR_HOURS[w] || w) + '시간';
    });
    // "한 시간 뒤에", "두 시간 후" 같은 경과 시간 표현은 수면 시간이 아님
    var offsetAfter = /^\s*(뒤|후|전|만에|만|동안|지나|쯤|간격|마다|째)/;
    var m = t.match(/(\d{1,2})\s*(?:~|-|–|에서|부터)\s*(\d{1,2})\s*시간/);
    if (m) {
      var after = t.slice(m.index + m[0].length);
      var hi = parseInt(m[2], 10);
      if (!offsetAfter.test(after) && hi >= 0 && hi <= 16) return bucketSleep(hi);
    }
    var re = /(\d{1,2})\s*시간/g, mm;
    while ((mm = re.exec(t)) !== null) {
      var after1 = t.slice(mm.index + mm[0].length);
      if (offsetAfter.test(after1)) continue;
      var n = parseInt(mm[1], 10);
      if (n >= 0 && n <= 16) return bucketSleep(n);
    }
    if (/밤새|뜬눈|한숨도|거의\s*못\s*잤|잠을?\s*못\s*잤|거의\s*안\s*잤/.test(t)) return '3h-';
    return null;
  }

  function isMedNegated(text, start, end) {
    var before = text.slice(Math.max(0, start - 3), start);
    var after = text.slice(end, Math.min(text.length, end + 8));
    if (/(안|못)\s*$/.test(before)) return true;
    if (/^\s*(은|는|이|가|을|를|도)?\s*(안|못|아직|않|없)/.test(after)) return true;
    return false;
  }

  function parseTimePhrase(text) {
    var m = text.match(/(\d{1,2})\s*[:：]\s*(\d{2})/);
    if (m) {
      var hh = parseInt(m[1], 10), mm = parseInt(m[2], 10);
      if (hh <= 23 && mm <= 59) return { h: hh, m: mm, hm: pad2(hh) + ':' + pad2(mm) };
    }
    var marker = null, h = null, mi = 0;
    m = text.match(/(오전|오후|아침|점심|저녁|밤|새벽)\s*(\d{1,2})\s*시\s*(?:(\d{1,2})\s*분|(반))?/);
    if (m) {
      marker = m[1];
      h = parseInt(m[2], 10);
      mi = m[3] ? parseInt(m[3], 10) : (m[4] ? 30 : 0);
    } else {
      m = text.match(/(\d{1,2})\s*시\s*(?:(\d{1,2})\s*분|(반))?/);
      if (!m) return null;
      h = parseInt(m[1], 10);
      mi = m[2] ? parseInt(m[2], 10) : (m[3] ? 30 : 0);
    }
    if (h > 23 || mi > 59) return null;
    if (marker) {
      if ((marker === '오후' || marker === '점심' || marker === '저녁' || marker === '밤') && h < 12) h += 12;
      if ((marker === '새벽' || marker === '아침') && h === 12) h = 0;
    }
    return { h: h, m: mi, hm: pad2(h) + ':' + pad2(mi) };
  }

  /**
   * 한국어 음성/텍스트 메모를 사실 항목으로만 나눠 읽는 파서.
   * 병명 추측·의학적 해석은 하지 않고, 말한 낱말을 해당 칸에 옮기기만 한다.
   * @param {string} raw 말한 내용
   * @param {'adult'|'child'} scope
   */
  function parseKoreanNote(raw, scope) {
    var orig = String(raw == null ? '' : raw);
    var text = orig
      .replace(/[０-９]/g, function (c) { return String.fromCharCode(c.charCodeAt(0) - 0xfee0); })
      .replace(/．/g, '.')
      .replace(/\s+/g, ' ')
      .trim();
    var flat = text.replace(/\s+/g, '');
    var out = {
      raw: text, temp: null, sleep: null, cond: null,
      symptoms: [], care: [], meds: [], medLabels: [], medTime: null
    };
    if (!text) return out;

    // 체온: "38.4도", "38.4℃", "38.4°C", "체온 38.4"
    var tm = text.match(/(\d{2})(?:\.(\d))?\s*(?:도|℃|°c|°|씨)/i);
    if (!tm) tm = text.match(/(?:체온|열)\s*(?:이|가|은|는)?\s*(\d{2})(?:\.(\d))?/);
    if (tm) {
      var tv = parseFloat(tm[1] + (tm[2] ? '.' + tm[2] : ''));
      if (tv >= 34 && tv <= 43) out.temp = Math.round(tv * 10) / 10;
    }

    // 수면 시간
    out.sleep = parseSleepFromText(text);

    // 컨디션
    for (var ci = 0; ci < COND_RULES.length; ci++) {
      if (COND_RULES[ci][1].test(text)) { out.cond = COND_RULES[ci][0]; break; }
    }

    // 증상
    var symRules = scope === 'child' ? CHILD_SYM_RULES : ADULT_SYM_RULES;
    for (var si = 0; si < symRules.length; si++) {
      if (symRules[si][1].test(flat) && out.symptoms.indexOf(symRules[si][0]) === -1) out.symptoms.push(symRules[si][0]);
    }

    // 아동 돌봄
    if (scope === 'child') {
      for (var ki = 0; ki < CHILD_CARE_RULES.length; ki++) {
        var cname = CHILD_CARE_RULES[ki][0];
        if (!CHILD_CARE_RULES[ki][1].test(flat)) continue;
        if (CARE_NEG[cname] && CARE_NEG[cname].test(text)) continue;
        if (out.care.indexOf(cname) === -1) out.care.push(cname);
      }
    }

    // 해열제 성분
    MED_RE.lastIndex = 0;
    var mm, seen = {};
    while ((mm = MED_RE.exec(text)) !== null) {
      var kw = mm[0];
      var ing = null;
      for (var mi2 = 0; mi2 < MED_KEYWORDS.length; mi2++) {
        if (MED_KEYWORDS[mi2].kw === kw) { ing = MED_KEYWORDS[mi2].ing; break; }
      }
      if (!ing) continue;
      if (isMedNegated(text, mm.index, mm.index + kw.length)) continue;
      if (!seen[ing]) {
        seen[ing] = true;
        out.meds.push(ing);
        out.medLabels.push(kw);
      }
    }

    // 해열제 복용 시각
    out.medTime = parseTimePhrase(text);
    return out;
  }

  /* ───────────── 유틸 ───────────── */

  function $(sel, root) { return (root || document).querySelector(sel); }
  function uid() { return 'r' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }
  function tsOf(x) { return new Date(x.ts).getTime(); }
  function byTsAsc(a, b) { return tsOf(a) - tsOf(b); }
  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function fmtHM(d) { return pad2(d.getHours()) + ':' + pad2(d.getMinutes()); }
  function fmtMD(d) { return (d.getMonth() + 1) + '/' + d.getDate(); }
  function fmtMDHM(ts) { var d = new Date(ts); return fmtMD(d) + ' ' + fmtHM(d); }
  function hmOf(d) { return fmtHM(d instanceof Date ? d : new Date(d)); }
  function nowHM() { return fmtHM(new Date()); }
  function isToday(d) {
    var n = new Date();
    return d.getFullYear() === n.getFullYear() && d.getMonth() === n.getMonth() && d.getDate() === n.getDate();
  }
  function isYesterday(d) {
    var n = new Date();
    var y = new Date(n.getFullYear(), n.getMonth(), n.getDate() - 1);
    return d.getFullYear() === y.getFullYear() && d.getMonth() === y.getMonth() && d.getDate() === y.getDate();
  }
  function elapsedText(ts) {
    var m = Math.floor((Date.now() - ts) / 60000);
    if (m <= 0) return '방금 전';
    if (m < 60) return m + '분 전';
    var h = Math.floor(m / 60);
    if (h < 24) {
      var mm = m % 60;
      return mm ? h + '시간 ' + mm + '분 전' : h + '시간 전';
    }
    return Math.floor(h / 24) + '일 전';
  }
  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  function labelOf(list, key) {
    for (var i = 0; i < list.length; i++) if (list[i].key === key) return list[i].label;
    return '';
  }
  function htmlToText(html) {
    var d = document.createElement('div');
    d.innerHTML = html;
    return (d.textContent || '').replace(/\s+/g, ' ').trim();
  }
  function toggleSet(set, v) { if (set.has(v)) set.delete(v); else set.add(v); }
  function appendNote(prev, add) {
    var p = String(prev || '').trim();
    var a = String(add || '').trim();
    if (!a) return p;
    // 음성·글 입력은 보기 좋게 한 줄에 하나씩 '• ' 불릿으로 쌓는다.
    var lines = a.split(/\s*\n\s*/).filter(Boolean).map(function (ln) {
      return /^[•·]/.test(ln) ? ln : '• ' + ln;
    });
    var block = lines.join('\n');
    if (!p) return block;
    return p + '\n' + block;
  }
  function resolveTimeInput(hm, baseNow) {
    var now = baseNow || new Date();
    var m = /^(\d{1,2}):(\d{2})$/.exec(String(hm || ''));
    if (!m) return new Date(now.getTime());
    var h = parseInt(m[1], 10), mi = parseInt(m[2], 10);
    if (h > 23 || mi > 59) return new Date(now.getTime());
    var d = new Date(now.getFullYear(), now.getMonth(), now.getDate(), h, mi, 0, 0);
    if (d.getTime() > now.getTime() + 5 * 60000) d.setDate(d.getDate() - 1);
    return d;
  }
  function resolveMedTime(tp) {
    var now = new Date();
    var d = new Date(now.getFullYear(), now.getMonth(), now.getDate(), tp.h, tp.m, 0, 0);
    if (d.getTime() > now.getTime() + 10 * 60000) d.setDate(d.getDate() - 1);
    return d;
  }

  /* ───────────── 시각 선택 (v1.1.10) ─────────────
   * 휴대폰 기본 시계판(다이얼)은 손가락으로 돌려 맞추기 어렵고,
   * 길게 늘어선 휠도 헷갈린다는 의견에 따라 큰 버튼으로 시각을 맞춘다.
   *   · 빠른 칩: 지금 · 30분 전 · 1시간 전 · 2시간 전
   *   · 오전/오후 토글 · 시(1시간씩) · 분(5분씩) −/+ 큰 버튼
   * 저장하는 값은 기존과 똑같은 24시간 'HH:MM' 문자열이라 resolveTimeInput()이 그대로 읽는다. */
  var TP_IDS = { childTemp: 'tempTimePicker', adultPost: 'adultMedTimePicker', medLog: 'medLogTimePicker' };
  var TP_QUICK = [
    { mins: 0, label: '지금' },
    { mins: -30, label: '30분 전' },
    { mins: -60, label: '1시간 전' },
    { mins: -120, label: '2시간 전' }
  ];

  function tpGetRaw(target) {
    if (target === 'childTemp') return state.form.child.tempTime;
    if (target === 'adultPost') return state.form.adultPost.medTime;
    if (target === 'medLog') return state.modal ? state.modal.time : '';
    return '';
  }
  function tpSetValue(target, hm) {
    if (target === 'childTemp') state.form.child.tempTime = hm;
    else if (target === 'adultPost') state.form.adultPost.medTime = hm;
    else if (target === 'medLog' && state.modal) state.modal.time = hm;
  }
  function parseHM(hm) {
    var m = /^(\d{1,2}):(\d{2})$/.exec(String(hm || ''));
    if (!m) return null;
    var h = parseInt(m[1], 10), mi = parseInt(m[2], 10);
    if (h > 23 || mi > 59) return null;
    return { h: h, m: mi };
  }
  // 화면에 보여 줄 값: 사용자가 아직 바꾸지 않았으면 지금 시각(저장할 때도 '지금'을 쓴다).
  function tpValue(target) {
    return tpGetRaw(target) || nowHM();
  }
  function tpSplit(hm) {
    return parseHM(hm) || parseHM(nowHM()) || { h: 0, m: 0 };
  }
  function tpParts(hm) {
    var p = tpSplit(hm);
    var h12 = p.h % 12;
    if (h12 === 0) h12 = 12;
    return { h24: p.h, m: p.m, ampm: p.h >= 12 ? 'pm' : 'am', h12: h12 };
  }
  function tpCommit(target, h24, m) {
    tpSetValue(target, pad2(h24) + ':' + pad2(m));
    render();
  }
  function tpQuick(target, mins) {
    var d = new Date(Date.now() + mins * 60000);
    tpCommit(target, d.getHours(), d.getMinutes());
  }
  function tpSetAmpm(target, ampm) {
    var p = tpParts(tpValue(target));
    var h24 = (ampm === 'pm' ? 12 : 0) + (p.h12 % 12);
    tpCommit(target, h24, p.m);
  }
  function tpStepHour(target, dir) {
    var p = tpParts(tpValue(target));
    var h12 = dir > 0 ? (p.h12 === 12 ? 1 : p.h12 + 1) : (p.h12 === 1 ? 12 : p.h12 - 1);
    var h24 = (p.ampm === 'pm' ? 12 : 0) + (h12 % 12);
    tpCommit(target, h24, p.m);
  }
  function tpStepMin(target, dir) {
    var p = tpParts(tpValue(target));
    var m;
    if (dir > 0) m = p.m % 5 === 0 ? p.m + 5 : Math.ceil(p.m / 5) * 5;
    else m = p.m % 5 === 0 ? p.m - 5 : Math.floor(p.m / 5) * 5;
    if (m >= 60) m = 0;
    if (m < 0) m = 55;
    tpCommit(target, p.h24, m);
  }
  function timePickerHtml(target, opts) {
    opts = opts || {};
    var p = tpParts(tpValue(target));
    var quick = TP_QUICK.map(function (q) {
      return '<button type="button" class="tp-chip" data-action="tpQuick" data-tp="' + target + '" data-mins="' + q.mins + '">' + q.label + '</button>';
    }).join('');
    var seg =
      '<div class="tp-ampm" role="group" aria-label="오전 오후 선택">' +
      '<button type="button" class="tp-seg' + (p.ampm === 'am' ? ' on' : '') + '" data-action="tpAmpm" data-tp="' + target + '" data-ampm="am" aria-pressed="' + (p.ampm === 'am') + '">오전</button>' +
      '<button type="button" class="tp-seg' + (p.ampm === 'pm' ? ' on' : '') + '" data-action="tpAmpm" data-tp="' + target + '" data-ampm="pm" aria-pressed="' + (p.ampm === 'pm') + '">오후</button>' +
      '</div>';
    var read =
      '<div class="tp-read" aria-live="polite" aria-label="' + (p.ampm === 'pm' ? '오후' : '오전') + ' ' + p.h12 + '시 ' + pad2(p.m) + '분">' +
      '<span class="tp-read-num">' + p.h12 + '</span><span class="tp-read-colon">:</span><span class="tp-read-num">' + pad2(p.m) + '</span>' +
      '</div>';
    var steps =
      '<div class="tp-steps">' +
      '<div class="tp-stepgroup" role="group" aria-label="시 조정">' +
      '<button type="button" class="tp-step" data-action="tpHour" data-tp="' + target + '" data-dir="-1" aria-label="시를 하나 줄이기">−</button>' +
      '<span class="tp-val tp-val-h">' + p.h12 + '시</span>' +
      '<button type="button" class="tp-step" data-action="tpHour" data-tp="' + target + '" data-dir="1" aria-label="시를 하나 늘리기">+</button>' +
      '</div>' +
      '<div class="tp-stepgroup" role="group" aria-label="분 조정">' +
      '<button type="button" class="tp-step" data-action="tpMin" data-tp="' + target + '" data-dir="-1" aria-label="분을 5분 줄이기">−</button>' +
      '<span class="tp-val tp-val-m">' + pad2(p.m) + '분</span>' +
      '<button type="button" class="tp-step" data-action="tpMin" data-tp="' + target + '" data-dir="1" aria-label="분을 5분 늘리기">+</button>' +
      '</div>' +
      '</div>';
    return '<div class="time-pick' + (opts.tone === 'child' ? ' tp-child' : '') + '" id="' + TP_IDS[target] + '" role="group" aria-label="' + esc(opts.label || '시각 선택') + '">' +
      '<div class="tp-quick">' + quick + '</div>' +
      '<div class="tp-face">' + seg + read + '</div>' +
      steps +
      '</div>';
  }

  /* ───────────── 상태 · 저장 ───────────── */

  function defaultAdult() {
    return { v: 1, memo: { meds: '없음', allergy: '없음' }, records: [], custom: [] };
  }
  function defaultChild() {
    return {
      v: 1,
      profile: { name: '우리 아이', age: '', weight: '', allergy: '없음' },
      temps: [], meds: [], checks: [], custom: []
    };
  }
  function defaultUi() {
    return { onboardingDone: false, view: 'adult', adultTab: 'pre', adultMore: false, childMore: false };
  }

  function normalizeAdult(a) {
    var out = defaultAdult();
    if (!a || typeof a !== 'object') return out;
    if (a.memo && typeof a.memo === 'object') {
      if (typeof a.memo.meds === 'string') out.memo.meds = a.memo.meds;
      if (typeof a.memo.allergy === 'string') out.memo.allergy = a.memo.allergy;
    }
    if (Array.isArray(a.records)) {
      out.records = a.records.filter(function (r) { return r && r.id && r.ts; }).map(function (r) {
        return {
          id: String(r.id),
          type: r.type === 'med' ? 'med' : 'state',
          ts: String(r.ts),
          sleep: r.sleep ? String(r.sleep) : null,
          cond: r.cond ? String(r.cond) : null,
          symptoms: Array.isArray(r.symptoms) ? r.symptoms.map(String) : [],
          note: typeof r.note === 'string' ? r.note : '',
          medName: typeof r.medName === 'string' ? r.medName : '',
          medTime: typeof r.medTime === 'string' ? r.medTime : ''
        };
      });
    }
    if (Array.isArray(a.custom)) out.custom = a.custom.map(String).filter(Boolean).slice(0, 20);
    return out;
  }
  function normalizeChild(c) {
    var out = defaultChild();
    if (!c || typeof c !== 'object') return out;
    if (c.profile && typeof c.profile === 'object') {
      var p = c.profile;
      out.profile.name = typeof p.name === 'string' && p.name.trim() ? p.name : '우리 아이';
      out.profile.age = p.age == null ? '' : String(p.age);
      out.profile.weight = p.weight == null ? '' : String(p.weight);
      out.profile.allergy = typeof p.allergy === 'string' ? p.allergy : '없음';
    }
    if (Array.isArray(c.temps)) {
      out.temps = c.temps.filter(function (t) { return t && t.id && t.ts && typeof t.value === 'number' && isFinite(t.value); })
        .map(function (t) { return { id: String(t.id), ts: String(t.ts), value: Math.round(t.value * 10) / 10 }; });
    }
    if (Array.isArray(c.meds)) {
      out.meds = c.meds.filter(function (m) { return m && m.id && m.ts && (m.ingredient === 'acetaminophen' || m.ingredient === 'nsaid'); })
        .map(function (m) { return { id: String(m.id), ts: String(m.ts), ingredient: m.ingredient, note: typeof m.note === 'string' ? m.note : '' }; });
    }
    if (Array.isArray(c.checks)) {
      out.checks = c.checks.filter(function (k) { return k && k.id && k.ts; }).map(function (k) {
        return {
          id: String(k.id), ts: String(k.ts),
          symptoms: Array.isArray(k.symptoms) ? k.symptoms.map(String) : [],
          care: Array.isArray(k.care) ? k.care.map(String) : [],
          note: typeof k.note === 'string' ? k.note : ''
        };
      });
    }
    if (Array.isArray(c.custom)) out.custom = c.custom.map(String).filter(Boolean).slice(0, 20);
    return out;
  }
  function normalizeUi(u) {
    var out = defaultUi();
    if (!u || typeof u !== 'object') return out;
    out.onboardingDone = !!u.onboardingDone;
    out.view = u.view === 'child' ? 'child' : 'adult';
    out.adultTab = u.adultTab === 'post' ? 'post' : 'pre';
    out.adultMore = !!u.adultMore;
    out.childMore = !!u.childMore;
    return out;
  }

  var state = {
    adult: defaultAdult(),
    child: defaultChild(),
    ui: defaultUi(),
    view: 'adult',
    summaryScope: 'adult',
    summaryFrom: 'adult',
    summaryExpanded: false,
    form: null,
    voice: null,
    modal: null,
    onb: { index: 0, checked: false },
    toastTimer: null,
    speakErrorShown: false
  };

  /* ───────────── 안드로이드 뒤로가기 대응 ───────────── */
  // 열린 레이어(모달·요약표·아동 탭·'진료 후' 탭)마다 history 항목 하나를 쌓는다.
  //  · 화면 상태에서 열린 레이어 id 목록(우선순위 순: 뒤일수록 위)을 계산해 맞춘다
  //  · UI로 닫으면 history.back()으로 항목을 정리해 '두 번 눌러야 닫히는' 잔여 항목을 남기지 않고,
  //  · popstate(뒤로가기)면 가장 위 레이어부터 닫거나 기본 화면으로 돌아간다.
  var BackNav = (function () {
    var KEY = '__backNav';
    var APP = 'haru-anbu';
    var stack = [];
    var closers = {};
    var busy = false;
    var pending = false;
    var scheduled = false;
    var started = false;

    function depth() {
      var s = window.history.state;
      return s && s[KEY] === APP && typeof s.d === 'number' ? s.d : 0;
    }

    function run() {
      scheduled = false;
      if (busy || pending) return;
      var d = depth();
      if (!started) {
        started = true;
        // 새로고침·앱 재실행으로 새 문서가 열렸는데 이전 history 항목(d>0)이 남아 있으면
        // 뒤로 보내지 않고 현재 항목을 기준(0)으로 다시 맞춘 뒤, 지금 화면에 필요한 만큼 새로 쌓는다.
        if (d > 0 && stack.length < d) {
          try { window.history.replaceState({ __backNav: APP, d: 0 }, ''); } catch (e) {}
          d = 0;
        }
      }
      if (stack.length > d) {
        for (var i = d + 1; i <= stack.length; i++) {
          try { window.history.pushState({ __backNav: APP, d: i }, ''); } catch (e) {}
        }
      } else if (stack.length < d) {
        pending = true;
        try { window.history.back(); } catch (e) { pending = false; }
      }
    }

    function schedule() {
      if (scheduled) return;
      scheduled = true;
      if (typeof Promise === 'function') Promise.resolve().then(run);
      else setTimeout(run, 0);
    }

    window.addEventListener('popstate', function (e) {
      var s = e.state;
      var d = s && s[KEY] === APP && typeof s.d === 'number' ? s.d : 0;
      if (pending) { pending = false; schedule(); return; }
      var toClose = [];
      while (stack.length > d) toClose.push(stack.pop());
      if (toClose.length) {
        busy = true;
        try {
          for (var i = 0; i < toClose.length; i++) {
            var fn = closers[toClose[i]];
            if (typeof fn === 'function') { try { fn(); } catch (err) {} }
          }
        } finally { busy = false; }
      }
      schedule();
    });

    return {
      register: function (id, fn) { closers[id] = fn; },
      set: function (ids) {
        stack = ids.slice();
        schedule();
      }
    };
  })();

  // 지금 화면 상태에서 열려 있는 레이어를 우선순위 순서로 계산한다(뒤일수록 위에 있다).
  function syncBackNav() {
    var ids = [];
    if (state.view === 'child') ids.push('child');
    else if (state.view === 'adult' && state.ui.adultTab === 'post') ids.push('post');
    else if (state.view === 'summary') {
      if (state.summaryFrom === 'child') ids.push('child');
      else if (state.ui.adultTab === 'post') ids.push('post');
      ids.push('summary');
    }
    if (state.modal) ids.push('modal');
    BackNav.set(ids);
  }

  var deferredPrompt = null;
  var SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition || null;
  var recog = null;
  var listeningScope = null;

  function newForms() {
    return {
      adultPre: { sleep: null, cond: null, symptoms: new Set(), note: '' },
      adultPost: { cond: null, symptoms: new Set(), note: '', medName: '', medTime: '' },
      child: { tempValue: '37.0', tempTime: '', symptoms: new Set(), note: '' }
    };
  }

  function storageGet(key) {
    try {
      var raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : null;
    } catch (e) { return null; }
  }
  function storageSet(key, val) {
    try {
      localStorage.setItem(key, JSON.stringify(val));
      return true;
    } catch (e) {
      toast('이 브라우저에 저장하지 못했어요. 저장 공간이나 시크릿 모드를 확인해 주세요.');
      return false;
    }
  }
  function saveAdult() { return storageSet(STORAGE_KEYS.adult, state.adult); }
  function saveChild() { return storageSet(STORAGE_KEYS.child, state.child); }
  function saveUi() { return storageSet(STORAGE_KEYS.ui, state.ui); }

  function loadState() {
    state.adult = normalizeAdult(storageGet(STORAGE_KEYS.adult));
    state.child = normalizeChild(storageGet(STORAGE_KEYS.child));
    state.ui = normalizeUi(storageGet(STORAGE_KEYS.ui));
    state.view = state.ui.view === 'child' ? 'child' : 'adult';
    state.form = newForms();
    // 마지막 체온을 다음 입력 기본값으로
    if (state.child.temps.length) {
      var last = state.child.temps.slice().sort(byTsAsc).pop();
      state.form.child.tempValue = last.value.toFixed(1);
    }
  }

  function childName() {
    var n = String(state.child.profile.name == null ? '' : state.child.profile.name).trim();
    return n || '우리 아이';
  }
  function childLabel() {
    var a = String(state.child.profile.age == null ? '' : state.child.profile.age).trim();
    return childName() + (a !== '' ? '(' + a + '세)' : '');
  }

  /* ───────────── 토스트 ───────────── */

  function toast(msg) {
    var el = $('#toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('show');
    if (state.toastTimer) clearTimeout(state.toastTimer);
    state.toastTimer = setTimeout(function () { el.classList.remove('show'); }, 2400);
  }

  /* ───────────── 렌더: 헤더 ───────────── */

  function headerIcons() {
    return '<div class="hdr-btns">' +
      '<button type="button" class="hdr-pill" data-action="guide">안내</button>' +
      '<button type="button" class="hdr-pill" data-action="install">설치</button>' +
      '<button type="button" class="hdr-pill hdr-i" data-action="localInfo" aria-label="내 폰만 저장 안내">i</button>' +
      '</div>';
  }

  function renderHeader() {
    var el = $('#appHeader');
    if (state.view === 'summary') { el.hidden = true; el.innerHTML = ''; return; }
    el.hidden = false;
    var isAdult = state.view === 'adult';
    var seg = '<div class="seg" role="tablist" aria-label="기록 대상 선택">' +
      '<button type="button" class="seg-btn" role="tab" aria-selected="' + (isAdult ? 'true' : 'false') + '" data-action="switchAdult">성인 · 본인</button>' +
      '<button type="button" class="seg-btn" role="tab" aria-selected="' + (isAdult ? 'false' : 'true') + '" data-action="switchChild">아동 · ' + esc(childLabel()) + '</button>' +
      '</div>';
    if (isAdult) {
      el.className = 'app-header';
      el.innerHTML =
        '<div class="hdr-top"><h1 class="brand"><span class="brand-text">하루안부</span></h1>' + headerIcons() + '</div>' +
        seg +
        '<button type="button" class="memo-line" data-action="editMemo" aria-label="고정 메모 편집">' +
        '<span class="memo-tag">고정 메모 ·&nbsp;</span>' +
        '<span class="memo-text">복용약: ' + esc((state.adult.memo.meds || '').trim() || '없음') + ' | 알레르기: ' + esc((state.adult.memo.allergy || '').trim() || '없음') + '</span>' +
        '<span class="edit-ic" aria-hidden="true">✎</span></button>';
    } else {
      var p = state.child.profile;
      var age = String(p.age == null ? '' : p.age).trim();
      var wt = String(p.weight == null ? '' : p.weight).trim();
      el.className = 'app-header child';
      el.innerHTML =
        '<div class="hdr-top"><h1 class="brand child-brand"><span class="brand-bear" aria-hidden="true">' + BEAR_SVG + '</span><span class="brand-text">' + esc(childName()) + ' 하루안부</span></h1>' + headerIcons() + '</div>' +
        seg +
        '<button type="button" class="memo-line" data-action="editChildInfo" aria-label="아이 정보 편집">' +
        '<span class="memo-tag">아이 정보 ·&nbsp;</span>' +
        '<span class="memo-text">나이 ' + (age ? esc(age) + '세' : '미입력') + ' · 체중 ' + (wt ? esc(wt) + 'kg' : '미입력') + ' · 알레르기 ' + esc((p.allergy || '').trim() || '없음') + '</span>' +
        '<span class="edit-ic" aria-hidden="true">✎</span></button>';
    }
  }

  /* ───────────── 렌더: 음성 카드 ───────────── */

  function voiceCardHtml(scope, opts) {
    var v = state.voice && state.voice.scope === scope ? state.voice : null;
    var listening = !!(v && v.status === 'listening');
    var live = listening ? mergeSpoken(v.finalText, v.interim) : '';
    var sub = listening
      ? (live ? '“' + esc(live) + '”' : '듣고 있어요… 말씀해 주세요')
      : opts.placeholder;
    var extra = '';
    if (listening) {
      var elapsed = voiceElapsedText(Date.now() - (v.startedAt || Date.now()));
      extra += '<p class="voice-msg listening-msg"><span class="rec-live"><span class="rec-dot" aria-hidden="true"></span>녹음 중 <b class="rec-elapsed">' + elapsed + '</b></span> · 다 말씀하신 뒤 <button type="button" class="stop-btn" data-action="voiceStop">멈추고 적용</button> 버튼을 눌러 주세요.</p>';
      if (v.hint) extra += '<p class="voice-msg hint">' + esc(v.hint) + '</p>';
    }
    if (v && v.status === 'error' && v.error) extra += '<p class="voice-msg error">' + esc(v.error) + '</p>';
    if (v && v.notice && !listening) extra += '<p class="voice-msg">' + esc(v.notice) + '</p>';
    if (v && v.result) extra += renderVoiceResult(scope, v.result);
    if (v && v.kbOpen) {
      extra += '<div class="voice-kb"><div class="kb-row">' +
        '<input class="kb-input" id="voiceKbInput" data-model="voiceKb" type="text" maxlength="120" placeholder="말하듯 적어 보세요. 예) 어젯밤 4시간 자고 두통이 있어" value="' + esc(v.kbText || '') + '" aria-label="글로 남기기">' +
        '<button type="button" class="kb-btn" data-action="voiceApplyKb" data-scope="' + scope + '">반영</button></div>' +
        '<p class="vr-note">적은 내용에서 체온·증상·해열제·수면을 찾아 칸에 채워요. 말한 내용은 메모에 그대로 남아요.</p></div>';
    }
    var kbLabel = (v && v.kbOpen) ? '키보드 입력 닫기' : '음성 대신 글로 남기기';
    return '<section class="card voice-card' + (listening ? ' listening' : '') + '" data-scope="' + scope + '">' +
      '<button type="button" class="voice-main" data-action="voice" data-scope="' + scope + '" aria-label="' + (listening ? '음성 입력 멈추기' : '음성으로 기록하기') + '">' +
      '<span class="mic-orb" aria-hidden="true">' + MIC_SVG + '</span>' +
      '<span class="voice-text"><strong class="voice-title">' + esc(opts.title) + '</strong><span class="voice-sub">' + sub + '</span></span>' +
      '</button>' +
      extra +
      '<div class="voice-foot"><button type="button" class="link-btn" data-action="voiceKeyboard" data-scope="' + scope + '">' + kbLabel + '</button></div>' +
      '</section>';
  }

  function renderVoiceResult(scope, p) {
    var said = state.voice && state.voice.scope === scope ? String(state.voice.resultText || '').trim() : '';
    var saidHtml = said ? '<p class="vr-said"><span class="vr-said-k">들린 말:</span> “' + esc(said) + '”</p>' : '';
    if (scope === 'child') {
      var tags = [];
      if (p.temp != null) tags.push('체온 ' + p.temp.toFixed(1) + '℃');
      p.meds.forEach(function (m, i) {
        tags.push('해열제 ' + esc(p.medLabels[i] || MED[m].short));
      });
      p.symptoms.forEach(function (s) { tags.push(esc(s)); });
      p.care.forEach(function (s) { tags.push(esc(s)); });
      var btns = [];
      if (p.temp != null) btns.push('<button type="button" class="vr-btn" data-action="voiceAct" data-kind="temp">체온 기록</button>');
      p.meds.forEach(function (m, i) {
        btns.push('<button type="button" class="vr-btn" data-action="voiceAct" data-kind="med" data-ing="' + m + '">' + esc(p.medLabels[i] || MED[m].short) + ' 기록</button>');
      });
      if (p.symptoms.length || p.care.length) btns.push('<button type="button" class="vr-btn" data-action="voiceAct" data-kind="check">증상·돌봄 저장</button>');
      return '<div class="voice-result">' +
        '<div class="vr-head"><span>말에서 찾은 내용</span><button type="button" class="vr-clear" data-action="voiceClear" data-scope="child">닫기</button></div>' +
        saidHtml +
        (tags.length
          ? '<div class="vr-tags">' + tags.map(function (t) { return '<span class="vr-tag">' + t + '</span>'; }).join('') + '</div>'
          : '<p class="vr-note">체온·증상·해열제 낱말을 찾지 못했어요. 말한 내용은 메모에 적어 뒀어요.</p>') +
        (btns.length
          ? '<div class="vr-actions">' + btns.join('') + '</div><p class="vr-note">체온·증상은 아래 칸에 채워 뒀어요. 버튼을 누르면 바로 기록돼요.</p>'
          : '') +
        '</div>';
    }
    var tags2 = [];
    if (p.sleep) tags2.push('수면 ' + labelOf(ADULT_SLEEP, p.sleep));
    if (p.cond) tags2.push('컨디션 ' + labelOf(ADULT_COND, p.cond));
    if (p.symptoms.length) tags2.push('증상 ' + p.symptoms.join(', '));
    if (scope === 'adult-post') {
      if (p.medLabels.length) tags2.push('약 ' + p.medLabels.join(', '));
      if (p.medTime) tags2.push('시각 ' + p.medTime.hm);
    }
    return '<div class="voice-result">' +
      '<div class="vr-head"><span>말에서 찾은 내용</span><button type="button" class="vr-clear" data-action="voiceClear" data-scope="' + scope + '">닫기</button></div>' +
      saidHtml +
      (tags2.length
        ? '<div class="vr-tags">' + tags2.map(function (t) { return '<span class="vr-tag">' + esc(t) + '</span>'; }).join('') + '</div>' +
          '<p class="vr-note">아래 칸에 채워 뒀어요. 확인한 뒤 저장 버튼을 눌러 주세요.</p>'
        : '<p class="vr-note">선택할 항목을 찾지 못했어요. 말한 내용은 메모에 적어 뒀어요.</p>') +
      '</div>';
  }

  /* ───────────── 메모 노트 카드 (v1.1.8) ───────────── */

  var NOTE_SVG = '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M4 20h4L19.5 8.5a2.1 2.1 0 0 0-3-3L5 17v3z" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M14.5 7.5l2 2" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';

  function noteCardHtml(o) {
    var v = String(o.value || '');
    return '<section class="card note-card">' +
      '<div class="note-head">' +
      '<label class="note-label" for="' + o.id + '"><span class="note-label-ic" aria-hidden="true">' + NOTE_SVG + '</span>메모 <span class="f-hint">(선택)</span></label>' +
      '<div class="note-tools"><span class="note-count" id="' + o.id + 'Count">' + v.length + ' / 300</span>' +
      '<button type="button" class="note-clear" data-action="clearNote" data-scope="' + o.scope + '">비우기</button></div>' +
      '</div>' +
      '<div class="note-paper"><textarea class="textarea note-input" id="' + o.id + '" data-model="' + o.model + '" maxlength="300" placeholder="' + o.placeholder + '">' + esc(v) + '</textarea></div>' +
      '</section>';
  }

  /* ───────────── 렌더: 성인 ───────────── */

  function adultSymChip(sym, set, form) {
    var sel = set.has(sym);
    return '<button type="button" class="chip' + (sel ? ' sel-sym' : '') + '" data-action="toggleAdultSym" data-form="' + form + '" data-sym="' + esc(sym) + '" aria-pressed="' + sel + '">' + esc(sym) + '</button>';
  }

  function adultSymSections(set, form, more) {
    var primary = ADULT_GROUPS[0].items.map(function (s) { return adultSymChip(s, set, form); }).join('');
    var moreHtml = '';
    if (more) {
      moreHtml = '<div class="sym-more">' +
        ADULT_GROUPS.slice(1).map(function (g) {
          return '<div class="group-label">' + esc(g.label) + '</div><div class="chip-grid">' +
            g.items.map(function (s) { return adultSymChip(s, set, form); }).join('') + '</div>';
        }).join('') +
        '<div class="group-label">직접 입력</div><div class="chip-grid">' +
        state.adult.custom.map(function (s) { return adultSymChip(s, set, form); }).join('') +
        '<button type="button" class="chip chip-add" data-action="openCustom" data-scope="adult">+ 직접입력</button>' +
        '</div></div>';
    }
    return '<div class="chip-grid">' + primary + '</div>' + moreHtml;
  }

  function adultListRow(r) {
    var d = new Date(tsOf(r));
    if (r.type === 'state') {
      var main = [];
      if (r.sleep) main.push('수면 ' + labelOf(ADULT_SLEEP, r.sleep));
      if (r.cond) main.push('컨디션 ' + labelOf(ADULT_COND, r.cond));
      var sub = [];
      if (r.symptoms.length) sub.push(r.symptoms.join(', '));
      return '<div class="list-row">' +
        '<span class="lr-time"><span class="lr-date">' + fmtMD(d) + '</span>' + fmtHM(d) + '</span>' +
        '<div class="lr-body"><div class="lr-title">' + esc(main.join(' · ') || '메모만 기록') + '</div>' +
        (sub.length ? '<div class="lr-sub">' + esc(sub.join(' · ')) + '</div>' : '') +
        (r.note ? '<div class="lr-note">' + esc(r.note) + '</div>' : '') + '</div>' +
        '<button type="button" class="lr-del" data-action="delAdultRecord" data-id="' + esc(r.id) + '" aria-label="이 기록 지우기">✕</button></div>';
    }
    var mt = r.medTime ? new Date(r.medTime) : d;
    var sub2 = ['복용 시각 ' + fmtHM(mt) + ' (' + elapsedText(mt.getTime()) + ')'];
    if (r.cond) sub2.push('컨디션 ' + labelOf(ADULT_COND, r.cond));
    if (r.symptoms.length) sub2.push(r.symptoms.join(', '));
    return '<div class="list-row">' +
      '<span class="lr-time"><span class="lr-date">' + fmtMD(d) + '</span>' + fmtHM(d) + '</span>' +
      '<div class="lr-body"><div class="lr-title">복용: ' + esc(r.medName || '이름 미입력') + '</div>' +
      '<div class="lr-sub">' + esc(sub2.join(' · ')) + '</div>' +
      (r.note ? '<div class="lr-note">' + esc(r.note) + '</div>' : '') + '</div>' +
      '<button type="button" class="lr-del" data-action="delAdultRecord" data-id="' + esc(r.id) + '" aria-label="이 기록 지우기">✕</button></div>';
  }

  function renderAdultPre() {
    var f = state.form.adultPre;
    var more = !!state.ui.adultMore;
    var sleepHtml = ADULT_SLEEP.map(function (o) {
      var sel = f.sleep === o.key;
      return '<button type="button" class="chip' + (sel ? ' sel-strong' : '') + '" data-action="toggleSleep" data-key="' + o.key + '" aria-pressed="' + sel + '">' + o.label + '</button>';
    }).join('');
    var condHtml = ADULT_COND.map(function (o) {
      var sel = f.cond === o.key;
      return '<button type="button" class="chip' + (sel ? ' sel-strong' : '') + '" data-action="toggleCond" data-form="pre" data-key="' + o.key + '" aria-pressed="' + sel + '">' + o.label + '</button>';
    }).join('');
    var list = state.adult.records.filter(function (r) { return r.type === 'state'; }).sort(function (a, b) { return tsOf(b) - tsOf(a); }).slice(0, 8);
    return voiceCardHtml('adult-pre', { title: '말로 편하게 남기기', placeholder: '“어젯밤 4시간 자고 아침에 두통 있어”' }) +
      '<section class="card"><h2>어젯밤 수면 &amp; 오늘 컨디션</h2>' +
      '<div class="chip-row" role="group" aria-label="어젯밤 수면 시간">' + sleepHtml + '</div>' +
      '<div class="chip-row" role="group" aria-label="오늘 컨디션">' + condHtml + '</div></section>' +
      '<section class="card"><div class="card-head">' +
      '<h2>어디가 불편하신가요?</h2>' +
      '<button type="button" class="more-btn" data-action="toggleAdultMore" aria-expanded="' + more + '">' + (more ? '접기 ▲ (30종)' : '+ 더보기 (30종)') + '</button></div>' +
      adultSymSections(f.symptoms, 'pre', more) +
      '<p class="hint">' + (more ? '항목을 누르면 바로 선택/해제돼요. 접으려면 제목 옆 [접기 ▲]를 누르세요.' : '↕ [+ 더보기]를 누르면 호흡기·소화·통증·기분·피부 항목까지 펼쳐져요.') + '</p></section>' +
      noteCardHtml({
        id: 'adultNote', model: 'adultPreNote', scope: 'adultPre', value: f.note,
        placeholder: '오늘 몸이 어땠는지 편하게 적어 주세요&#10;예) 어젯밤 2시에 깨서 다시 못 잤어요'
      }) +
      '<button type="button" class="save-btn" data-action="saveAdultState">오늘 상태 기록 저장</button>' +
      '<section class="list-card"><h2>최근 기록</h2>' +
      (list.length ? list.map(adultListRow).join('') : '<p class="empty-note">아직 저장한 기록이 없어요. 위에서 고르고 [오늘 상태 기록 저장]을 눌러 보세요.</p>') +
      '</section>' + makerCreditHtml();
  }

  function renderAdultPost() {
    var f = state.form.adultPost;
    var more = !!state.ui.adultMore;
    var condHtml = ADULT_COND.map(function (o) {
      var sel = f.cond === o.key;
      return '<button type="button" class="chip' + (sel ? ' sel-strong' : '') + '" data-action="toggleCond" data-form="post" data-key="' + o.key + '" aria-pressed="' + sel + '">' + o.label + '</button>';
    }).join('');
    var list = state.adult.records.filter(function (r) { return r.type === 'med'; }).sort(function (a, b) { return tsOf(b) - tsOf(a); }).slice(0, 8);
    return voiceCardHtml('adult-post', { title: '말로 편하게 남기기', placeholder: '“10시에 약 먹고 한 시간 뒤에 속이 나아졌어”' }) +
      '<section class="card"><h2>복용한 약</h2>' +
      '<div class="field"><label class="field-label" for="adultMedName">약 이름 <span class="f-hint">(선택)</span></label>' +
      '<input class="text-input" id="adultMedName" data-model="adultPostMedName" type="text" maxlength="30" placeholder="예) 처방약 1정, 타이레놀 1정" value="' + esc(f.medName) + '"></div>' +
      '<div class="field" style="margin-bottom:0"><label class="field-label">복용 시각</label>' +
      timePickerHtml('adultPost', { label: '약 복용 시각' }) + '</div>' +
      '<p class="modal-note">시각을 바꾸지 않으면 저장하는 순간의 시각으로 기록돼요.</p></section>' +
      '<section class="card"><h2>약 먹은 뒤 몸 상태</h2>' +
      '<div class="chip-row" role="group" aria-label="약 먹은 뒤 컨디션">' + condHtml + '</div>' +
      '<div class="card-head" style="margin-top:12px;margin-bottom:10px"><h2 style="font-size:13.5px">나타난 증상·변화</h2>' +
      '<button type="button" class="more-btn" data-action="toggleAdultMore" aria-expanded="' + more + '">' + (more ? '접기 ▲ (30종)' : '+ 더보기 (30종)') + '</button></div>' +
      adultSymSections(f.symptoms, 'post', more) + '</section>' +
      noteCardHtml({
        id: 'adultPostNote', model: 'adultPostNote', scope: 'adultPost', value: f.note,
        placeholder: '약 먹고 난 뒤 어땠는지 편하게 적어 주세요&#10;예) 10시에 약 먹고 30분 뒤 속쓰림이 가라앉았어요'
      }) +
      '<button type="button" class="save-btn" data-action="saveAdultPost">약 경과 기록 저장</button>' +
      '<section class="list-card"><h2>진료 후 약 경과 기록</h2>' +
      (list.length ? list.map(adultListRow).join('') : '<p class="empty-note">아직 약 경과 기록이 없어요.</p>') +
      '</section>' + makerCreditHtml();
  }

  function renderAdult() {
    var el = $('#viewAdult');
    var isPre = state.ui.adultTab !== 'post';
    el.innerHTML =
      '<div class="subtabs" role="tablist" aria-label="기록 종류">' +
      '<button type="button" class="subtab" role="tab" aria-selected="' + isPre + '" data-action="adultTab" data-tab="pre">진료 전 기록</button>' +
      '<button type="button" class="subtab" role="tab" aria-selected="' + (!isPre) + '" data-action="adultTab" data-tab="post">진료 후 약 경과</button>' +
      '</div>' + (isPre ? renderAdultPre() : renderAdultPost());
  }

  /* ───────────── 렌더: 아동 ───────────── */

  function childChip(sym, set) {
    var sel = set.has(sym);
    var care = CHILD_CARE.indexOf(sym) !== -1;
    return '<button type="button" class="chip ' + (care ? 'care' : 'sym') + (sel ? (care ? ' sel-care' : ' sel-sym') : '') + '" data-action="toggleChildChip" data-sym="' + esc(sym) + '" aria-pressed="' + sel + '">' + esc(sym) + '</button>';
  }

  function medItemHtml(ing) {
    var info = MED[ing];
    var list = state.child.meds.filter(function (m) { return m.ingredient === ing; }).sort(byTsAsc);
    var last = list[list.length - 1] || null;
    var status = '<span class="med-none">오늘 기록 없음</span>';
    if (last) {
      var d = new Date(tsOf(last));
      var prefix = isToday(d) ? '' : (isYesterday(d) ? '어제 ' : fmtMD(d) + ' ');
      status = '<span class="med-hm">' + prefix + fmtHM(d) + '</span> <span class="med-ago">(' + elapsedText(tsOf(last)) + ')</span>';
    }
    return '<div class="med-item ' + (ing === 'acetaminophen' ? 'med-acet' : 'med-nsaid') + '">' +
      '<div class="med-line"><div class="med-name">' + esc(info.name) + ' <small>(' + (ing === 'acetaminophen' ? '타이레놀' : '부루펜/맥시') + ')</small></div>' +
      '<div class="med-time">' + status + '</div></div>' +
      '<div class="med-btns">' +
      '<button type="button" class="med-btn" data-action="medNow" data-ing="' + ing + '">+ 지금 먹였어요</button>' +
      '<button type="button" class="med-btn ghost" data-action="medLog" data-ing="' + ing + '">시각·메모 넣기</button>' +
      '</div></div>';
  }

  function trendInfo(cur, prev) {
    if (cur == null) return { text: '아직 기록 없음', cls: '' };
    if (prev == null) return { text: '첫 기록이에요', cls: '' };
    var d = Math.round((cur - prev) * 10) / 10;
    if (d >= 0.5) return { text: '많이 올랐어요', cls: 'up' };
    if (d >= 0.2) return { text: '조금 올랐어요', cls: 'up' };
    if (d <= -0.5) return { text: '많이 내렸어요', cls: '' };
    if (d <= -0.2) return { text: '조금 내렸어요', cls: '' };
    return { text: '그대로예요', cls: '' };
  }

  function buildTempSvg(pts) {
    var W = 340, H = 158, L = 30, R = 318, T = 30, B = 112;
    var vals = pts.map(function (p) { return p.value; });
    var lo = Math.min.apply(null, vals.concat([37.6]));
    var hi = Math.max.apply(null, vals.concat([38.2]));
    lo = Math.floor((lo - 0.3) * 10) / 10;
    hi = Math.ceil((hi + 0.3) * 10) / 10;
    if (lo < 34) lo = 34;
    if (hi - lo < 1.4) hi = lo + 1.4;
    function y(v) { return T + (hi - v) / (hi - lo) * (B - T); }
    var n = pts.length;
    function x(i) { return n === 1 ? (L + R) / 2 : L + i * (R - L) / (n - 1); }
    var maxV = Math.max.apply(null, vals);
    var lastIdx = n - 1;
    var s = '';
    if (38.0 >= lo && 38.0 <= hi) {
      var gy = y(38.0);
      s += '<line x1="' + L + '" y1="' + gy.toFixed(1) + '" x2="' + R + '" y2="' + gy.toFixed(1) + '" stroke="#E8C9BB" stroke-width="1.2" stroke-dasharray="5 5"/>';
      s += '<text x="' + R + '" y="' + (gy - 6).toFixed(1) + '" text-anchor="end" font-size="10.5" font-weight="700" fill="#C99B8A">38.0°</text>';
    }
    if (n > 1) {
      var linePts = pts.map(function (p, i) { return x(i).toFixed(1) + ',' + y(p.value).toFixed(1); }).join(' ');
      s += '<polyline points="' + linePts + '" fill="none" stroke="#EB8668" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>';
    }
    pts.forEach(function (p, i) {
      var cx = x(i), cy = y(p.value);
      var fill = '#EB8668';
      if (i === lastIdx) fill = '#2F9E8F';
      else if (p.value >= 38.0) fill = '#D9534F';
      var r = i === lastIdx ? 5.2 : 4.6;
      s += '<circle cx="' + cx.toFixed(1) + '" cy="' + cy.toFixed(1) + '" r="' + r + '" fill="' + fill + '"/>';
      var lc = '#D66C4E';
      var fw = 700;
      if (i === lastIdx) lc = '#2F8572';
      else if (p.value === maxV) { lc = '#D64545'; fw = 800; }
      s += '<text x="' + cx.toFixed(1) + '" y="' + (cy - 10).toFixed(1) + '" text-anchor="middle" font-size="11.5" font-weight="' + fw + '" fill="' + lc + '">' + p.value.toFixed(1) + '°</text>';
      s += '<text x="' + cx.toFixed(1) + '" y="' + (H - 14) + '" text-anchor="middle" font-size="10.5" font-weight="600" fill="#9C857B">' + fmtHM(new Date(tsOf(p))) + '</text>';
    });
    return '<svg class="temp-chart" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="체온 기록 그래프">' + s + '</svg>';
  }

  function renderChild() {
    var el = $('#viewChild');
    var c = state.child;
    var f = state.form.child;
    var name = childName();
    var more = !!state.ui.childMore;
    var todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);
    var all = c.temps.slice().sort(byTsAsc);
    var pts = all.filter(function (t) { return tsOf(t) >= todayStart.getTime(); });
    var titleLabel = '오늘 체온';
    if (!pts.length && all.length) {
      var dayAgo = Date.now() - 24 * 3600 * 1000;
      pts = all.filter(function (t) { return tsOf(t) >= dayAgo; });
      if (pts.length) titleLabel = '최근 24시간 체온';
    }
    pts = pts.slice(-8);
    var latest = all.length ? all[all.length - 1] : null;
    var prev = all.length > 1 ? all[all.length - 2] : null;
    var tr = trendInfo(latest ? latest.value : null, prev ? prev.value : null);
    var maxInfo = '';
    if (pts.length) {
      var maxPt = pts[0];
      pts.forEach(function (p) { if (p.value > maxPt.value) maxPt = p; });
      maxInfo = '<span class="graph-max">최고 ' + maxPt.value.toFixed(1) + '°C · ' + fmtHM(new Date(tsOf(maxPt))) + ' 기록</span>';
    }
    var graphHtml = pts.length
      ? buildTempSvg(pts)
      : '<div class="chart-empty">아직 체온 기록이 없어요.<br>아래 − / + 로 체온을 고르고 [기록]을 눌러 보세요.</div>';

    var primaryHtml = CHILD_PRIMARY.map(function (s) { return childChip(s, f.symptoms); }).join('') +
      '<button type="button" class="chip chip-add" data-action="openCustom" data-scope="child">+ 직접입력</button>';
    var moreHtml = '';
    if (more) {
      moreHtml = '<div class="sym-more">' +
        '<div class="group-label">증상 더보기</div><div class="chip-grid">' + CHILD_MORE_SYMPTOMS.map(function (s) { return childChip(s, f.symptoms); }).join('') + '</div>' +
        '<div class="group-label">돌봄 기록</div><div class="chip-grid">' + CHILD_MORE_CARE.map(function (s) { return childChip(s, f.symptoms); }).join('') + '</div>' +
        (c.custom.length ? '<div class="group-label">직접 입력한 항목</div><div class="chip-grid">' + c.custom.map(function (s) { return childChip(s, f.symptoms); }).join('') + '</div>' : '') +
        '</div>';
    }

    var entries = childEntries(Date.now() - 48 * 3600 * 1000).slice(0, 8);
    var listHtml = entries.length
      ? entries.map(function (e) {
          var d = new Date(e.ts);
          return '<div class="list-row">' +
            '<span class="lr-time"><span class="lr-date">' + fmtMD(d) + '</span>' + fmtHM(d) + '</span>' +
            '<div class="lr-body"><div class="lr-title">' + esc(e.text) + '</div><div class="lr-sub">' + esc(e.tag === '체크' ? '증상·돌봄' : e.tag) + '</div>' +
            (e.note ? '<div class="lr-note">' + esc(e.note) + '</div>' : '') + '</div>' +
            '<button type="button" class="lr-del" data-action="delChildEntry" data-kind="' + e.kind + '" data-id="' + esc(e.id) + '" aria-label="이 기록 지우기">✕</button></div>';
        }).join('')
      : '<p class="empty-note">아직 기록이 없어요. 체온·해열제·증상을 남기면 여기에 시간순으로 쌓여요.</p>';

    var resetBtn = all.length
      ? '<button type="button" class="temp-reset" data-action="askResetTemp" aria-label="체온 기록 초기화">' +
        '<svg viewBox="0 0 24 24" width="12" height="12" aria-hidden="true" focusable="false"><path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round"/><path d="M3 3v5h5" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/></svg>' +
        '<span>초기화</span></button>'
      : '';

    el.innerHTML =
      '<section class="card graph-card">' +
      '<div class="graph-head"><div class="graph-head-l"><div class="graph-title-row"><div class="graph-title">' + esc(name) + ' ' + titleLabel + '</div>' + resetBtn + '</div>' + maxInfo + '</div>' +
      '<div class="graph-cur"><span class="temp-big' + (latest ? (latest.value >= 38.0 ? ' hot' : '') : ' none') + '">' + (latest ? latest.value.toFixed(1) + '°C' : '—') + '</span>' +
      '<span class="temp-trend ' + tr.cls + '">' + tr.text + '</span></div></div>' +
      graphHtml +
      '<div class="temp-form">' +
      '<button type="button" class="step-btn" data-action="tempMinus" aria-label="0.1도 내리기">−</button>' +
      '<input class="temp-input" id="tempInput" data-model="childTemp" type="number" inputmode="decimal" step="0.1" min="34" max="43" value="' + esc(f.tempValue) + '" aria-label="체온 입력">' +
      '<span class="temp-unit">℃</span>' +
      '<button type="button" class="step-btn" data-action="tempPlus" aria-label="0.1도 올리기">+</button>' +
      '<button type="button" class="temp-save" data-action="saveTemp">기록</button>' +
      '</div>' +
      '<div class="tp-caption"><span class="tp-caption-label">기록 시각</span><span class="tp-caption-hint">바꾸지 않으면 저장할 때 시각</span></div>' +
      timePickerHtml('childTemp', { label: '체온 기록 시각' }) +
      '</section>' +
      '<section class="card"><h2>해열제 마지막 먹인 시각</h2>' + medItemHtml('acetaminophen') + medItemHtml('nsaid') + '</section>' +
      voiceCardHtml('child', { title: '말로 바로 남기기', placeholder: '“우리 아이 37.4도, 물 반 컵 마셨어”' }) +
      '<section class="card"><div class="card-head"><h2>아이 증상 &amp; 돌봄 체크</h2>' +
      '<button type="button" class="more-btn" data-action="toggleChildMore" aria-expanded="' + more + '">' + (more ? '접기 ▲ (18종)' : '+ 더보기 (18종)') + '</button></div>' +
      '<div class="chip-grid">' + primaryHtml + '</div>' + moreHtml +
      '<p class="hint">누르면 배앓이·눈곱·소변 적음·잠투정까지 펼쳐져요. 초록 칩은 돌봄 기록이에요.</p></section>' +
      noteCardHtml({
        id: 'childNote', model: 'childNote', scope: 'child', value: f.note,
        placeholder: '우리 아이 오늘 상태를 적어 주세요&#10;예) 물 반 컵 마시고 잠들었어요'
      }) +
      '<button type="button" class="save-btn" data-action="saveChildCheck">오늘 증상·돌봄 기록 저장</button>' +
      '<section class="list-card"><h2>최근 기록</h2>' + listHtml + '</section>' + makerCreditHtml();
  }

  // 입력 화면(성인·아동) 본문 스크롤 맨 아래의 [💬 사용해보니 어떠신가요? 의견 남기기] — 누르면 피드백 팝업이 열린다.
  // v1.1.13: 14px·800 굵기·높이 46px 알약 버튼(성인 틸 테두리+스카이 배경 / 아동 테라코타 테두리+살구 배경).
  // v1.1.12부터 만든 사람 실명·소속 표시는 두지 않는다.
  function makerCreditHtml() {
    return '<div class="fb-credit-row">' +
      '<button type="button" class="fb-credit-link" data-action="feedback">' +
      '<span class="fb-bubble" aria-hidden="true">💬</span><span class="fb-c-txt">사용해보니 어떠신가요? 의견 남기기</span></button></div>';
  }

  /* ───────────── 타임라인 · 요약표 ───────────── */

  function childEntries(fromTs) {
    var c = state.child;
    var list = [];
    c.temps.forEach(function (t) {
      if (tsOf(t) < fromTs) return;
      list.push({ kind: 'temp', id: t.id, ts: tsOf(t), tag: '체온', text: t.value.toFixed(1) + '°C' });
    });
    c.meds.forEach(function (m) {
      if (tsOf(m) < fromTs) return;
      var info = MED[m.ingredient] || { full: m.ingredient };
      list.push({ kind: 'med', id: m.id, ts: tsOf(m), tag: '해열제', text: info.full + ' 복용' + (m.note ? ' · ' + m.note : '') });
    });
    c.checks.forEach(function (k) {
      if (tsOf(k) < fromTs) return;
      var parts = [];
      if (k.symptoms && k.symptoms.length) parts.push('증상 ' + k.symptoms.join(', '));
      if (k.care && k.care.length) parts.push('돌봄 ' + k.care.join(', '));
      list.push({ kind: 'check', id: k.id, ts: tsOf(k), tag: '체크', text: parts.join(' · ') || (k.note ? '메모' : '증상·돌봄 체크'), note: k.note || '' });
    });
    list.sort(function (a, b) { return b.ts - a.ts; });
    return list;
  }

  function adultEntries(fromTs) {
    var list = [];
    state.adult.records.forEach(function (r) {
      if (tsOf(r) < fromTs) return;
      if (r.type === 'state') {
        var parts = [];
        if (r.sleep) parts.push('수면 ' + labelOf(ADULT_SLEEP, r.sleep));
        if (r.cond) parts.push('컨디션 ' + labelOf(ADULT_COND, r.cond));
        if (r.symptoms && r.symptoms.length) parts.push('증상 ' + r.symptoms.join(', '));
        list.push({ kind: 'record', id: r.id, ts: tsOf(r), tag: '기록', text: parts.join(' · ') || (r.note ? '메모' : '오늘 상태 기록'), note: r.note || '' });
      } else {
        var mt = r.medTime ? new Date(r.medTime) : new Date(r.ts);
        var p2 = ['약 ' + (r.medName || '이름 미입력') + ' (' + fmtHM(mt) + ' 복용)'];
        if (r.cond) p2.push('컨디션 ' + labelOf(ADULT_COND, r.cond));
        if (r.symptoms && r.symptoms.length) p2.push('증상 ' + r.symptoms.join(', '));
        list.push({ kind: 'record', id: r.id, ts: tsOf(r), tag: '약 경과', text: p2.join(' · ') || '약 경과 기록', note: r.note || '' });
      }
    });
    list.sort(function (a, b) { return b.ts - a.ts; });
    return list;
  }

  function noneHtml() { return '<span class="t-none">기록 없음</span>'; }
  function tile(label, html, cls) { return { label: label, html: html, cls: cls || '' }; }

  function buildSummary(scope) {
    var now = Date.now();
    var from = now - 48 * 3600 * 1000;
    var out = { scope: scope, title: '', badge: '', sub: '', infoMain: '', visit: '', tiles: [], entries: [] };

    if (scope === 'child') {
      var p = state.child.profile;
      var w = String(p.weight == null ? '' : p.weight).trim();
      var a = String(p.age == null ? '' : p.age).trim();
      out.title = childName() + ' 하루안부 요약표';
      out.badge = '아동 · ' + childLabel();
      out.sub = '최근 48시간 · 보호자 직접 기록';
      out.infoMain = '기본 정보 · 체중 ' + (w ? esc(w) + 'kg' : '미입력') + ' · 나이 ' + (a ? esc(a) + '세' : '미입력') + ' · 약물 알레르기 ' + esc((p.allergy || '').trim() || '없음');

      var temps = state.child.temps.filter(function (t) { return tsOf(t) >= from; });
      var meds = state.child.meds.filter(function (m) { return tsOf(m) >= from; });
      var checks = state.child.checks.filter(function (k) { return tsOf(k) >= from; });
      out.visit = meds.length ? '진료 후 약 경과 기록 포함' : '진료 전 방문 (오늘 기록 기준)';

      var maxT = null;
      temps.forEach(function (t) {
        if (!maxT || t.value > maxT.value || (t.value === maxT.value && tsOf(t) > tsOf(maxT))) maxT = t;
      });
      var tileMax = maxT
        ? tile('최고 체온', maxT.value.toFixed(1) + '°C<span class="t-sub">' + fmtHM(new Date(tsOf(maxT))) + ' 기록</span>', maxT.value >= 38.0 ? 'hot' : '')
        : tile('최고 체온', noneHtml(), '');

      var acet = meds.filter(function (m) { return m.ingredient === 'acetaminophen'; }).sort(byTsAsc);
      var ns = meds.filter(function (m) { return m.ingredient === 'nsaid'; }).sort(byTsAsc);
      var medLines = [];
      if (acet.length) medLines.push(esc(MED.acetaminophen.short) + ' ' + acet.length + '회 (' + fmtHM(new Date(tsOf(acet[acet.length - 1]))) + ')');
      if (ns.length) medLines.push(esc(MED.nsaid.short) + ' ' + ns.length + '회 (' + fmtHM(new Date(tsOf(ns[ns.length - 1]))) + ')');
      var tileMed = medLines.length
        ? tile('해열제 투여', medLines.map(function (x, i) { return i === 0 ? x : '<span class="t-sub">' + x + '</span>'; }).join(''), 'small')
        : tile('해열제 투여', noneHtml(), '');

      var wf = [];
      checks.slice().sort(byTsAsc).forEach(function (k) {
        (k.care || []).forEach(function (c2) {
          if ((c2 === '물 잘 마심' || c2 === '식사 소량') && wf.indexOf(c2) === -1) wf.push(c2);
        });
      });
      var tileWF = tile('수분·식사', wf.length ? esc(wf.join(' · ')) : noneHtml(), wf.length ? 'small' : '');

      var syms = [];
      checks.forEach(function (k) {
        (k.symptoms || []).forEach(function (s) { if (syms.indexOf(s) === -1) syms.push(s); });
      });
      var tileSym = tile('동반 증상', syms.length ? esc(syms.join(' · ')) : noneHtml(), syms.length ? 'small' : '');

      out.tiles = [tileMax, tileMed, tileWF, tileSym];
      out.entries = childEntries(from).map(function (e) { e.timeLabel = fmtMDHM(e.ts); return e; });
      return out;
    }

    // adult
    out.title = '하루안부 요약표';
    out.badge = '성인 · 본인';
    out.sub = '최근 48시간 · 본인 직접 기록';
    var mem = state.adult.memo;
    out.infoMain = '기본 정보 · 복용약: ' + esc((mem.meds || '').trim() || '없음') + ' · 약물 알레르기: ' + esc((mem.allergy || '').trim() || '없음');
    var recs = state.adult.records.filter(function (r) { return tsOf(r) >= from; });
    var hasPost = recs.some(function (r) { return r.type === 'med'; });
    out.visit = hasPost ? '진료 후 약 경과 기록 포함' : '진료 전 방문 (오늘 기록 기준)';
    var states = recs.filter(function (r) { return r.type === 'state'; }).sort(byTsAsc);
    var sleepRecs = states.filter(function (r) { return !!r.sleep; });
    var lastSleep = sleepRecs[sleepRecs.length - 1] || null;
    var condRecs = recs.filter(function (r) { return !!r.cond; }).sort(byTsAsc);
    var lastCond = condRecs[condRecs.length - 1] || null;
    var symsA = [];
    recs.slice().sort(byTsAsc).forEach(function (r) {
      (r.symptoms || []).forEach(function (s) { if (symsA.indexOf(s) === -1) symsA.push(s); });
    });
    out.tiles = [
      tile('어젯밤 수면', lastSleep ? esc(labelOf(ADULT_SLEEP, lastSleep.sleep)) : noneHtml(), 'small'),
      tile('오늘 컨디션', lastCond ? esc(labelOf(ADULT_COND, lastCond.cond)) : noneHtml(), 'small'),
      tile('최근 증상', symsA.length ? esc(symsA.join(' · ')) : noneHtml(), symsA.length ? 'small' : ''),
      tile('복용약', esc((mem.meds || '').trim() || '없음'), 'small')
    ];
    out.entries = adultEntries(from).map(function (e) { e.timeLabel = fmtMDHM(e.ts); return e; });
    return out;
  }

  function renderSummary() {
    var el = $('#viewSummary');
    var data = buildSummary(state.summaryScope);
    var total = data.entries.length;
    var hasMore = total > SUMMARY_ENTRY_LIMIT;
    var expanded = !!state.summaryExpanded && hasMore;
    var shown = expanded ? data.entries : data.entries.slice(0, SUMMARY_ENTRY_LIMIT);
    var hiddenCount = total - SUMMARY_ENTRY_LIMIT;
    var countNote = total ? (expanded ? '전체 ' + total + '건' : (hasMore ? '최근 ' + SUMMARY_ENTRY_LIMIT + '건 / 전체 ' + total + '건' : '')) : '';
    el.innerHTML =
      '<div class="sum-top">' +
      '<div class="sum-topline"><span class="sum-kicker">진료실에서 보여드리는 화면</span></div>' +
      '<div class="sum-title-row"><h1 class="sum-title">' + esc(data.title) + '</h1><span class="sum-badge">' + esc(data.badge) + '</span></div>' +
      '<p class="sum-sub">' + esc(data.sub) + '</p>' +
      '</div>' +
      '<div class="sum-body" id="summarySheet">' +
      '<div class="sum-card"><div class="sum-info-line">' + data.infoMain + '</div>' +
      '<div class="sum-info-line"><span class="si-label">진료 구분</span><span>' + esc(data.visit) + '</span></div></div>' +
      '<div class="tile-grid">' +
      data.tiles.map(function (t) {
        return '<div class="tile ' + t.cls + '"><div class="t-label">' + esc(t.label) + '</div><div class="t-val">' + t.html + '</div></div>';
      }).join('') +
      '</div>' +
      '<div class="timeline' + (expanded ? ' expanded' : '') + '"><div class="timeline-head"><span>시간순 상세 메모 (최신순)</span>' +
      (countNote ? '<span class="tl-count">' + esc(countNote) + '</span>' : '') + '</div>' +
      (total
        ? shown.map(function (e) {
            return '<div class="tl-row"><span class="tl-time">' + esc(e.timeLabel) + '</span>' +
              '<span class="tl-text"><span class="tl-tag ' + e.kind + '">' + esc(e.tag) + '</span>' + esc(e.text) +
              (e.note ? '\n<span class="tl-note">' + esc(e.note) + '</span>' : '') + '</span>' +
              '<button type="button" class="tl-del" data-action="sumDelete" data-kind="' + e.kind + '" data-id="' + esc(e.id) + '" aria-label="이 기록 지우기">✕</button></div>';
          }).join('') +
          (hasMore
            ? '<button type="button" class="tl-toggle" data-action="toggleSummaryAll" aria-expanded="' + expanded + '">' +
              (expanded ? '접기' : '이전 기록 ' + hiddenCount + '건 더보기') +
              '<span class="tl-caret" aria-hidden="true">' + (expanded ? '▲' : '▼') + '</span></button>'
            : '')
        : '<p class="sum-empty">최근 48시간 동안 기록이 없어요.<br>기록을 남기면 시간순으로 여기에 정리돼요.</p>') +
      '</div>' +
      '<p class="sum-disclaimer">* 이 화면은 환자·보호자가 사실만 기록한 메모이며, 의학적 판단·진단·해석을 포함하지 않습니다.</p>' +
      '</div>' +
      '<div class="sum-actions">' +
      // v1.1.13 — 요약표 확인 직후 바로 피드백 팝업을 열 수 있는 보조 알약 버튼(13px·700·높이 36px·민트 #2c766c)
      '<button type="button" class="sum-fb-link" data-action="feedback"><span class="fb-bubble" aria-hidden="true">💬</span> 사용 의견 남기기</button>' +
      '<button type="button" class="btn-ghost" data-action="closeSummary">돌아가기</button>' +
      '<button type="button" class="btn-main" data-action="sumCopy">텍스트 복사</button>' +
      '</div>';
  }

  function buildSummaryText(scope) {
    var d = buildSummary(scope);
    var lines = [];
    lines.push('[' + d.title + ']');
    lines.push(d.sub);
    lines.push('');
    lines.push('■ ' + d.infoMain);
    lines.push('■ 진료 구분: ' + d.visit);
    d.tiles.forEach(function (t) { lines.push('■ ' + t.label + ': ' + htmlToText(t.html)); });
    lines.push('');
    lines.push('[시간순 상세 메모 (최신순)]');
    if (d.entries.length) {
      d.entries.forEach(function (e) {
        var line = '- ' + e.timeLabel + ' [' + e.tag + '] ' + e.text;
        // 여러 줄 메모('• ...' 불릿)는 한 줄로 뭉개지지 않도록 줄을 나눠 그대로 옮긴다.
        if (e.note) line += '\n  ' + String(e.note).replace(/\n/g, '\n  ');
        lines.push(line);
      });
    } else {
      lines.push('(최근 48시간 기록 없음)');
    }
    lines.push('');
    lines.push('* 이 화면은 환자·보호자가 사실만 기록한 메모이며, 의학적 판단·진단·해석을 포함하지 않습니다.');
    return lines.join('\n');
  }

  function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(text).catch(function () { return legacyCopy(text); });
    }
    return Promise.resolve(legacyCopy(text));
  }
  function legacyCopy(text) {
    try {
      var ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.left = '-9999px';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
    } catch (e) { /* ignore */ }
  }

  /* ───────────── 렌더: 하단 버튼 ───────────── */

  function renderBottom() {
    var el = $('#bottomBar');
    if (state.view === 'summary') { el.hidden = true; el.innerHTML = ''; return; }
    el.hidden = false;
    if (state.view === 'adult') {
      el.innerHTML = '<button type="button" class="cta" data-action="openSummary" data-scope="adult">의사 선생님께 보여줄 1장 열기</button>';
    } else {
      el.innerHTML = '<button type="button" class="cta" data-action="openSummary" data-scope="child">소아과 선생님께 1장 보여주기</button>';
    }
  }

  /* ───────────── 렌더: 모달 ───────────── */

  function sheetHtml(title, body, foot, footClass) {
    return '<div class="modal-root"><div class="modal-backdrop" data-action="modalClose"></div>' +
      '<div class="modal-sheet" role="dialog" aria-modal="true" aria-label="' + esc(title) + '">' +
      '<div class="modal-grip" aria-hidden="true"></div>' +
      '<div class="modal-head"><h2>' + esc(title) + '</h2><button type="button" class="modal-x" data-action="modalClose" aria-label="닫기">✕</button></div>' +
      '<div class="modal-body">' + body + '</div>' +
      (foot ? '<div class="modal-foot' + (footClass ? ' ' + footClass : '') + '">' + foot + '</div>' : '') +
      '</div></div>';
  }

  function onboardingHtml() {
    var i = state.onb.index;
    var s = ONB_SLIDES[i];
    return '<div class="onb-root"><div class="onb-backdrop"></div>' +
      '<div class="onb-sheet" data-slide="' + (i + 1) + '" role="dialog" aria-modal="true" aria-label="하루안부 안내 ' + (i + 1) + '/3">' +
      '<div class="onb-top"><span class="onb-brand">하루안부</span><button type="button" class="onb-skip" data-action="onbSkip">건너뛰기</button></div>' +
      '<div class="onb-body">' +
      '<div class="onb-num" aria-hidden="true"><span>' + ('0' + (i + 1)) + '</span></div>' +
      '<span class="onb-badge">' + s.badge + '</span>' +
      '<h2 class="onb-h">' + s.title + '</h2>' +
      '<div class="onb-cards">' +
      s.cards.map(function (c) {
        return '<div class="onb-card"><div class="onb-card-t"><i></i><span>' + c.t + '</span></div><p>' + c.d + '</p></div>';
      }).join('') +
      '</div></div>' +
      '<div class="onb-foot">' +
      '<div class="onb-dots" aria-hidden="true">' + [0, 1, 2].map(function (n) { return '<span class="' + (n === i ? 'on' : '') + '"></span>'; }).join('') + '</div>' +
      '<label class="onb-check"><input type="checkbox" id="onbDontShow"' + (state.onb.checked ? ' checked' : '') + '><span class="box"></span><span>다음부터 다시 보지 않기</span></label>' +
      '<button type="button" class="onb-next" data-action="onbNext">' + s.btn + '</button>' +
      '</div></div></div>';
  }

  function detectEnv() {
    var ua = navigator.userAgent || '';
    var standalone = false;
    try { standalone = (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) || window.navigator.standalone === true; } catch (e) { standalone = false; }
    var isAndroid = /Android/i.test(ua);
    // 앱 안에 넣은 웹뷰(피클 앱·카톡 등)는 Android WebView 표준 토큰 '; wv)' 또는 'WebView'를 단다.
    // 일반 삼성 인터넷·크롬·사파리·데스크톱 브라우저 UA에는 이 토큰이 없고,
    // 홈 화면에 설치한 PWA(standalone)에서는 토큰이 있어도 인앱으로 보지 않는다.
    var inApp = /KAKAOTALK|Instagram|FBAN|FBAV|Line\/|NAVER\(inapp|DaumApps|BAND/i.test(ua) ||
      (isAndroid && /; wv\)|WebView/i.test(ua));
    if (standalone) inApp = false;
    var isIOS = /iPhone|iPad|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    var isEdge = /Edg\//.test(ua);
    var isSamsung = /SamsungBrowser/i.test(ua);
    var isChrome = /Chrome\//.test(ua) && !isEdge && !/OPR\/|SamsungBrowser|Whale|Daum|; wv\)|WebView/i.test(ua);
    var isSafari = /Safari\//.test(ua) && !/Chrome|CriOS|FxiOS|EdgiOS|OPiOS|Whale|Daum/i.test(ua);
    return { ua: ua, standalone: standalone, inApp: inApp, isIOS: isIOS, isAndroid: isAndroid, isEdge: isEdge, isChrome: isChrome, isSafari: isSafari, isSamsung: isSamsung };
  }

  /* ───────────── 인앱 브라우저 자동 안내 배너 ───────────── */
  /* 카톡·인스타·네이버·라인·밴드·다음 같은 인앱 브라우저나 Android WebView('; wv)'·'WebView')에서만 보인다.
   * 인앱에서는 음성 입력과 홈 화면 설치가 막히므로 크롬·삼성 브라우저·사파리로 열도록 안내한다. */

  function inappDismissed() {
    try { return sessionStorage.getItem(INAPP_DISMISS_KEY) === '1'; } catch (e) { return false; }
  }

  // 현재 주소를 안드로이드 지정 브라우저 패키지로 넘기는 intent 링크.
  // 브라우저가 없거나 막혔을 때를 대비해 browser_fallback_url에 현재 주소도 함께 넣는다.
  function buildAppIntentUrl(pkg) {
    var href = location.href.split('#')[0];
    try {
      var u = new URL(href);
      var scheme = u.protocol.replace(':', '');
      if (!scheme || !u.host) return '';
      return 'intent://' + u.host + u.pathname + u.search +
        '#Intent;scheme=' + scheme + ';package=' + pkg + ';S.browser_fallback_url=' +
        encodeURIComponent(href) + ';end';
    } catch (e) { return ''; }
  }

  // 안드로이드 크롬(com.android.chrome) intent 링크.
  function buildChromeIntentUrl() { return buildAppIntentUrl('com.android.chrome'); }
  // 안드로이드 삼성 인터넷(com.sec.android.app.sbrowser) intent 링크.
  function buildSamsungIntentUrl() { return buildAppIntentUrl('com.sec.android.app.sbrowser'); }

  function inappBannerHtml(env) {
    var closeBtn = '<button type="button" class="inapp-x" data-action="inappClose" aria-label="인앱 브라우저 안내 닫기"><span aria-hidden="true">✕</span></button>';
    var copyBtn = '<button type="button" class="inapp-btn" data-action="copyUrl">주소 복사</button>';
    if (env.isIOS) {
      return closeBtn +
        '<p class="inapp-msg"><span class="inapp-tag">인앱 브라우저</span>인앱에서는 음성 입력·홈 화면 설치가 제한돼요. <b>Safari로 열면</b> 바로 쓸 수 있어요</p>' +
        '<div class="inapp-actions">' +
        '<span class="inapp-how">오른쪽 위(또는 아래) ··· 메뉴 → Safari로 열기</span>' +
        copyBtn +
        '</div>';
    }
    var intent = buildChromeIntentUrl();
    var openBtn = intent
      ? '<a class="inapp-btn inapp-primary" id="inappOpenChrome" href="' + esc(intent) + '" data-action="inappOpenChrome">크롬으로 열기</a>'
      : '';
    var samsungIntent = buildSamsungIntentUrl();
    var samsungBtn = samsungIntent
      ? '<a class="inapp-btn inapp-primary" id="inappOpenSamsung" href="' + esc(samsungIntent) + '" data-action="inappOpenSamsung">삼성 인터넷으로 열기</a>'
      : '';
    return closeBtn +
      '<p class="inapp-msg"><span class="inapp-tag">인앱 브라우저</span>인앱에서는 음성 입력·홈 화면 설치가 제한돼요. <b>크롬이나 삼성 브라우저로 열면</b> 바로 쓸 수 있어요</p>' +
      '<p class="inapp-how-line">오른쪽 위(⋮) → 다른 브라우저 / 삼성 브라우저에서 열기</p>' +
      '<div class="inapp-actions">' +
      openBtn + samsungBtn + copyBtn +
      '</div>';
  }

  function renderInappBanner() {
    var el = $('#inappBanner');
    if (!el) return;
    var env = detectEnv();
    if (!env.inApp || inappDismissed()) {
      el.hidden = true;
      el.innerHTML = '';
      el.dataset.built = '';
      return;
    }
    if (el.dataset.built !== '1') {
      el.innerHTML = inappBannerHtml(env);
      el.dataset.built = '1';
    }
    // 의사에게 보여 주는 1장 요약표에서는 배너를 숨겨 화면이 밀리지 않게 한다.
    el.hidden = state.view === 'summary';
  }

  function closeInappBanner() {
    try { sessionStorage.setItem(INAPP_DISMISS_KEY, '1'); } catch (e) { /* ignore */ }
    renderInappBanner();
  }

  var inappOpenTimer = null;
  function onInappOpenBrowser(name, where) {
    if (inappOpenTimer) clearTimeout(inappOpenTimer);
    // 브라우저가 열리면 페이지가 곧바로 숨겨지고, 안 열리면 잠시 뒤 주소 복사를 안내한다.
    inappOpenTimer = setTimeout(function () {
      inappOpenTimer = null;
      if (document.visibilityState === 'visible') {
        toast(name + '이 열리지 않으면 [주소 복사]를 눌러 ' + where + ' 주소창에 붙여 넣어 주세요');
      }
    }, 1500);
  }
  function onInappOpenChrome() { onInappOpenBrowser('크롬', '크롬'); }
  function onInappOpenSamsung() { onInappOpenBrowser('삼성 인터넷', '삼성 인터넷'); }

  /* ───────────── 설치 안내 (환경별 1·2·3단계) ───────────── */

  function installStepsHtml(steps) {
    return '<div class="info-list">' + steps.map(function (st) {
      return '<div class="info-item"><span class="info-ic">' + st[0] + '</span>' +
        '<div class="info-tx"><b>' + st[1] + '</b><span>' + st[2] + '</span></div></div>';
    }).join('') + '</div>';
  }

  // 현재 브라우저에 맞는 ‘직접 홈 화면에 추가’ 단계.
  // 설치 안내 모달과 원클릭 설치 보조 안내에서 함께 쓴다.
  function directInstallSteps(env) {
    if (env.isIOS && env.isSafari) {
      return [
        [1, '화면 맨 아래(가운데) <b>공유 아이콘(□↑)</b>을 누르세요', 'Safari 맨 아래 가운데에 있는 네모 상자에서 화살표가 위로 나가는 <b>□↑</b> 모양이에요. 아이패드는 오른쪽 위에 있어요.'],
        [2, '아래로 내려 <b>‘홈 화면에 추가’</b>를 누르세요', '공유 메뉴가 열리면 목록을 아래로 조금 내려서 <b>‘홈 화면에 추가’</b>를 찾아 누르세요.'],
        [3, '오른쪽 위 <b>‘추가’</b>를 누르세요', '홈 화면에 <b>하루안부</b> 아이콘이 생겨요. 아이콘을 누르면 앱처럼 열려요.']
      ];
    }
    if (env.isIOS) {
      return [
        [1, '아래 <b>[주소 복사]</b> 버튼을 누르세요', '이 페이지 주소가 복사돼요.'],
        [2, '아이폰 <b>Safari</b> 앱을 열어 주소창에 붙여넣기', '맨 아래 주소창을 길게 눌러 <b>붙여넣기</b>를 누르고, 키보드의 <b>이동</b>(또는 ⏎)을 누르세요.'],
        [3, '<b>공유(□↑) → ‘홈 화면에 추가’ → ‘추가’</b>', 'Safari 맨 아래 가운데 공유 아이콘을 누르고 <b>‘홈 화면에 추가’</b> → 오른쪽 위 <b>‘추가’</b>를 누르면 홈 화면에 <b>하루안부</b> 아이콘이 생겨요.']
      ];
    }
    if (env.isAndroid && env.isSamsung) {
      return [
        [1, '화면 오른쪽 아래(또는 위) <b>줄 3개(≡)</b> 메뉴를 누르세요', '삼성 인터넷 화면 오른쪽 아래(또는 오른쪽 위)에 있는 가로줄 3개 <b>≡</b> 아이콘을 누르세요.'],
        [2, '<b>‘현재 페이지 추가’</b> → <b>‘홈 화면’</b>을 누르세요', '메뉴를 내려 <b>‘현재 페이지 추가’</b>를 누르고, 이어서 나오는 <b>‘홈 화면’</b>을 고르세요.'],
        [3, '<b>‘추가’</b>를 누르세요', '바탕화면에 <b>하루안부</b> 아이콘이 생겨요. 아이콘을 누르면 앱처럼 열려요.']
      ];
    }
    if (env.isAndroid && env.isChrome) {
      return [
        [1, '화면 오른쪽 위 <b>점 3개(⋮)</b> 메뉴를 누르세요', '크롬 화면 오른쪽 위(주소창 오른쪽)에 있는 세로 점 3개 <b>⋮</b> 아이콘을 누르세요.'],
        [2, '<b>‘홈 화면에 추가’</b>(또는 <b>‘앱 설치’</b>)를 누르세요', '메뉴가 길게 나오면 아래로 조금 내려서 찾으세요. 휴대폰에 따라 <b>‘앱 설치’</b>로 보일 수 있어요.'],
        [3, '<b>‘설치’</b> 또는 <b>‘추가’</b>를 누르세요', '바탕화면에 <b>하루안부</b> 아이콘이 생겨요. 아이콘을 누르면 앱처럼 열려요.']
      ];
    }
    if (env.isAndroid) {
      return [
        [1, '아래 <b>[주소 복사]</b> 버튼을 누르세요', '이 페이지 주소가 복사돼요.'],
        [2, '<b>크롬</b> 앱을 열고 주소창에 붙여넣으세요', '크롬 맨 위 주소창을 길게 눌러 <b>붙여넣기</b>를 누르면 이 페이지가 열려요.'],
        [3, '<b>오른쪽 위 ⋮ → ‘홈 화면에 추가’ → ‘설치’</b>', '안드로이드는 <b>크롬</b>이나 <b>삼성 인터넷</b>에서 열면 바로 홈 화면에 추가할 수 있어요. 바탕화면에 <b>하루안부</b> 아이콘이 생겨요.']
      ];
    }
    if (env.isChrome || env.isEdge) {
      return [
        [1, '주소창 오른쪽 <b>설치 아이콘</b>을 누르세요', '주소창 오른쪽에 있는 모니터·화살표 모양의 설치 아이콘이에요. 보이지 않으면 오른쪽 위 <b>⋮</b>(엣지는 <b>···</b>) 메뉴를 누르세요.'],
        [2, '<b>‘설치’</b>(또는 <b>‘앱 설치’</b>)를 누르세요', '브라우저 메뉴에서는 <b>‘앱’</b> → <b>‘이 사이트를 앱으로 설치’</b>로도 찾을 수 있어요. 완료하면 내 컴퓨터에도 하루안부 앱이 생겨요.']
      ];
    }
    return null;
  }

  function installModalHtml() {
    var env = detectEnv();
    var body = '', foot = '', footClass = '';
    var copyBtn = '<button type="button" class="btn-soft" data-action="copyUrl">주소 복사</button>';
    var okBtn = '<button type="button" class="btn-primary" data-action="modalClose">확인</button>';
    var okSoftBtn = '<button type="button" class="btn-soft" data-action="modalClose">확인</button>';
    // 안드로이드(삼성 인터넷 제외)에서는 탭 한 번으로 삼성 인터넷으로 넘어가는 인텐트 버튼을 함께 보여 준다.
    var samsungIntent = (env.isAndroid && !env.isSamsung) ? buildSamsungIntentUrl() : '';
    var openSamsungBtn = samsungIntent
      ? '<a class="btn-primary btn-link" id="installOpenSamsung" href="' + esc(samsungIntent) + '" data-action="inappOpenSamsung">삼성 인터넷으로 열기</a>'
      : '';
    var steps = directInstallSteps(env);
    if (env.standalone) {
      body = '<p class="modal-desc">이미 앱처럼 열려 있어요. 홈 화면의 <b>하루안부</b> 아이콘으로 언제든 바로 켤 수 있어요.</p>';
      foot = okBtn;
    } else if (deferredPrompt) {
      body = '<p class="modal-desc">아래 <b>[지금 앱처럼 설치하기]</b> 버튼을 누르면 홈 화면에 <b>하루안부</b> 아이콘이 생겨요. 한 번 설치하면 인터넷이 없어도 열려요.</p>' +
        '<p class="install-sub">버튼이 안 먹히면 아래 순서로 직접 추가하세요.</p>' +
        installStepsHtml(steps || [
          [1, '브라우저 메뉴를 여세요', '오른쪽 위 메뉴(⋮ 또는 ···)를 누르세요.'],
          [2, '<b>‘홈 화면에 추가’</b> 또는 <b>‘앱 설치’</b>를 누르세요', '메뉴를 아래로 내려 찾으세요.'],
          [3, '<b>‘설치’</b> 또는 <b>‘추가’</b>를 누르세요', '홈 화면에 <b>하루안부</b> 아이콘이 생겨요.']
        ]);
      foot = '<button type="button" class="btn-soft" data-action="modalClose">나중에</button><button type="button" class="btn-primary" data-action="doInstall">지금 앱처럼 설치하기</button>';
    } else if (env.inApp && env.isIOS) {
      body = '<p class="modal-desc">지금은 카톡 같은 <b>인앱 브라우저</b>라 여기서는 바로 설치할 수 없어요. <b>Safari</b>로 옮겨서 설치해 주세요.</p>' +
        installStepsHtml([
          [1, '오른쪽 위(또는 아래) <b>···</b> 메뉴 → <b>‘Safari로 열기’</b>', '화면 오른쪽 위 또는 아래쪽의 점 3개 <b>···</b> 아이콘을 누르고 <b>‘Safari로 열기’</b>를 고르세요.'],
          [2, 'Safari <b>아래쪽 공유(□↑)</b> 버튼을 누르세요', 'Safari 맨 아래 가운데에 있는 네모 상자에서 화살표가 위로 나가는 <b>□↑</b> 아이콘을 누르세요.'],
          [3, '<b>‘홈 화면에 추가’</b> → <b>‘추가’</b> 탭', '메뉴를 아래로 내려 <b>‘홈 화면에 추가’</b>를 누르고, 오른쪽 위 <b>‘추가’</b>를 누르면 홈 화면에 <b>하루안부</b> 아이콘이 생겨요.']
        ]);
      foot = copyBtn + okBtn;
    } else if (env.inApp && env.isAndroid) {
      var intent = buildChromeIntentUrl();
      var openChromeBtn = intent
        ? '<a class="btn-primary btn-link" id="installOpenChrome" href="' + esc(intent) + '" data-action="inappOpenChrome">크롬으로 열기</a>'
        : '';
      body = '<p class="modal-desc">지금은 카톡 같은 <b>인앱 브라우저</b>라 여기서는 바로 설치할 수 없어요. <b>크롬이나 삼성 브라우저</b>로 옮겨서 설치해 주세요.</p>' +
        installStepsHtml([
          [1, '아래 <b>[크롬으로 열기]</b> 버튼을 누르거나, 오른쪽 위 <b>⋮</b> 메뉴 → <b>‘다른 브라우저로 열기’</b> / <b>‘삼성 브라우저에서 열기’</b>를 누르세요.', '아래 <b>[크롬으로 열기]</b>를 누르세요. 버튼이 안 되면 화면 오른쪽 위 <b>⋮</b> 메뉴에서 <b>‘다른 브라우저로 열기’</b> 또는 <b>‘삼성 브라우저에서 열기’</b>를 고르세요.'],
          [2, '크롬·삼성 브라우저가 열리면 오른쪽 위 <b>⋮</b> 메뉴를 누르세요', '크롬은 오른쪽 위(주소창 오른쪽) 세로 점 3개 <b>⋮</b>, 삼성 브라우저는 오른쪽 아래(또는 위) 가로줄 3개 <b>≡</b> 아이콘을 누르세요.'],
          [3, '<b>‘홈 화면에 추가’</b> → <b>‘설치’</b> 탭', '크롬은 메뉴에서 <b>‘홈 화면에 추가’</b>(또는 <b>‘앱 설치’</b>)를 눌러 <b>‘설치’</b>를 누르고, 삼성 브라우저는 <b>‘현재 페이지 추가’</b> → <b>‘홈 화면’</b>을 누르면 홈 화면에 <b>하루안부</b> 아이콘이 생겨요.']
        ]);
      foot = openChromeBtn + openSamsungBtn + copyBtn + okSoftBtn;
      footClass = openSamsungBtn ? 'modal-foot-4' : 'modal-foot-3';
    } else if (env.inApp) {
      body = '<p class="modal-desc">지금은 카톡 같은 <b>인앱 브라우저</b>라 설치가 막혀 있어요. 오른쪽 위 메뉴에서 <b>‘다른 브라우저로 열기’</b>를 누르거나, 주소를 복사해 크롬·사파리·엣지 주소창에 붙여 여세요.</p>' +
        installStepsHtml([
          [1, '아래 <b>[주소 복사]</b> 버튼을 누르세요', '이 페이지 주소가 복사돼요.'],
          [2, '<b>크롬·엣지·사파리</b> 주소창에 붙여넣으세요', '맨 위 주소창을 길게 눌러(또는 오른쪽 클릭해) <b>붙여넣기</b>를 누르세요.'],
          [3, '브라우저 메뉴에서 <b>‘홈 화면에 추가’</b>·<b>‘앱 설치’</b>', '크롬 오른쪽 위 <b>⋮</b> → <b>‘홈 화면에 추가’</b>(PC는 <b>‘앱 설치’</b>)를 누르면 아이콘이 생겨요.']
        ]);
      foot = copyBtn + okBtn;
    } else if (env.isIOS && env.isSafari) {
      body = '<p class="modal-desc">사파리에서 <b>하루안부</b>를 홈 화면에 추가해요. 아래 순서대로만 누르면 돼요.</p>' + installStepsHtml(steps);
      foot = okBtn;
    } else if (env.isIOS) {
      body = '<p class="modal-desc">아이폰에서는 <b>Safari</b>로 열어야 홈 화면에 추가할 수 있어요. 아래 순서대로 옮겨 주세요.</p>' + installStepsHtml(steps);
      foot = copyBtn + okBtn;
    } else if (env.isAndroid && env.isSamsung) {
      body = '<p class="modal-desc">삼성 인터넷에서 <b>하루안부</b>를 홈 화면에 추가해요. 아래 순서대로만 누르면 돼요.</p>' + installStepsHtml(steps) +
        '<p class="modal-note samsung-fallback">삼성 브라우저에서 <b>[설치]</b>가 실패하면 오른쪽 아래 줄 3개(≡) → <b>‘현재 페이지 추가’</b> → <b>‘홈 화면’</b>을 누르면 바로 아이콘이 생겨요.</p>';
      foot = okBtn;
    } else if (env.isAndroid && env.isChrome) {
      body = '<p class="modal-desc">크롬에서 <b>하루안부</b>를 홈 화면에 추가해요. <b>오른쪽 위 ⋮ 메뉴를 아래로 내려 ‘홈 화면에 추가’ 또는 ‘앱 설치’를 눌러 주세요.</b> 아래 순서대로만 누르면 돼요.</p>' + installStepsHtml(steps);
      foot = openSamsungBtn + (openSamsungBtn ? okSoftBtn : okBtn);
      if (openSamsungBtn) footClass = 'modal-foot-2';
    } else if (env.isAndroid) {
      body = '<p class="modal-desc">지금 브라우저에서는 홈 화면 추가 메뉴가 없을 수 있어요. 안드로이드는 <b>크롬</b>이나 <b>삼성 인터넷</b>에서 열면 바로 추가할 수 있어요.</p>' + installStepsHtml(steps);
      foot = openSamsungBtn + copyBtn + (openSamsungBtn ? okSoftBtn : okBtn);
      if (openSamsungBtn) footClass = 'modal-foot-3';
    } else if (env.isChrome || env.isEdge) {
      body = '<p class="modal-desc">컴퓨터 크롬·엣지에서는 주소창 오른쪽의 설치 아이콘으로 내 컴퓨터에도 앱처럼 설치할 수 있어요.</p>' + installStepsHtml(steps);
      foot = okBtn;
    } else {
      body = '<p class="modal-desc">이 브라우저는 홈 화면 설치를 지원하지 않아요. 안드로이드는 <b>크롬</b>, 아이폰은 <b>사파리</b>에서 열어 주세요.</p>';
      foot = copyBtn + okBtn;
    }
    return sheetHtml('앱처럼 설치하기', body, foot, footClass);
  }

  // i 정보 모달 안의 의견 안내 카드 — 실명·소속·외부 링크 없이 안내 문구와 [💬 바로 의견 남기기] 버튼만 둔다.
  function makerBoxHtml() {
    return '<div class="maker-box">' +
      '<p class="maker-msg">일상에서 겪는 작은 불편을 덜어 드리기 위해, 사람들의 편의를 위한 도구를 계속 만들고 싶어 하는 사람입니다.</p>' +
      '<p class="maker-fb">써 보시고 불편한 점이나 있었으면 하는 기능이 있다면 편하게 피드백을 남겨 주세요.</p>' +
      '<button type="button" class="fb-maker-btn" data-action="feedback"><span class="fb-bubble" aria-hidden="true">💬</span> 바로 의견 남기기</button>' +
      '</div>';
  }

  function localInfoModalHtml() {
    return sheetHtml('기록은 이 폰에만 있어요',
      '<div class="info-list">' +
      '<div class="info-item"><span class="info-ic">1</span><div class="info-tx"><b>회원가입 · 서버 저장 없음</b><span>이름·전화번호 없이 바로 쓸 수 있고, 기록은 외부 서버로 보내지 않아요.</span></div></div>' +
      '<div class="info-item"><span class="info-ic">2</span><div class="info-tx"><b>성인 · 아동 따로 저장</b><span>본인 기록과 아이 기록이 섞이지 않게 이 기기 안에서 따로 보관해요.</span></div></div>' +
      '<div class="info-item"><span class="info-ic">3</span><div class="info-tx"><b>인터넷 없이도 열려요</b><span>홈 화면에 설치하면 비행기 모드에서도 기록할 수 있어요.</span></div></div>' +
      '<div class="info-item"><span class="info-ic">4</span><div class="info-tx"><b>브라우저 데이터를 지우면 사라져요</b><span>중요한 기록은 요약표의 [텍스트 복사]로 남겨 두세요. 사진·음성 파일은 저장하지 않아요.</span></div></div>' +
      '<div class="info-item"><span class="info-ic">5</span><div class="info-tx"><b>음성 입력은 브라우저 기능을 빌려 써요</b><span>말한 내용은 글로 바꿔 칸에 넣을 뿐, 앱이 음성을 저장하거나 보내지는 않아요. 브라우저에 따라 음성 인식 처리가 제조사 서버를 거칠 수 있어요.</span></div></div>' +
      '</div>' +
      makerBoxHtml() +
      '<a class="privacy-link" href="privacy.html">개인정보 처리방침 전문 보기 →</a>' +
      '<p class="modal-note">이 앱은 의학적 진단·해석을 하지 않아요. 응급 상황이면 119 또는 가까운 응급실을 이용해 주세요.</p>',
      '<button type="button" class="btn-soft" data-action="clearAll">기록 전체 지우기</button><button type="button" class="btn-primary" data-action="modalClose">확인</button>');
  }

  /* ───────────── 앱 내 피드백 팝업 (v1.1.12) ───────────── */

  function openFeedback() {
    state.modal = { type: 'feedback', rating: '', screen: '', text: '', sending: false, done: false, error: '' };
    render();
  }

  function feedbackChipHtml(kind, value, inner, selected) {
    return '<button type="button" class="fb-chip' + (selected ? ' is-sel' : '') + '" data-action="fbPick" data-fb="' + kind + '" data-val="' + esc(value) + '" aria-pressed="' + (selected ? 'true' : 'false') + '">' + inner + '</button>';
  }

  function feedbackDoneHtml(m) {
    var sent = [];
    if (m.rating) sent.push(m.rating);
    if (m.screen) sent.push(m.screen);
    var sentText = sent.join(' · ');
    if (!sentText && m.text) sentText = m.text.length > 24 ? m.text.slice(0, 24) + '…' : m.text;
    return '<div class="modal-root"><div class="modal-backdrop" data-action="modalClose"></div>' +
      '<div class="modal-sheet fb-sheet fb-done" role="dialog" aria-modal="true" aria-labelledby="fbDoneTitle">' +
      '<div class="modal-grip" aria-hidden="true"></div>' +
      '<div class="modal-head fb-head"><h2 id="fbDoneTitle">의견 보내기</h2>' +
      '<button type="button" class="modal-x" data-action="modalClose" aria-label="닫기">✕</button></div>' +
      '<div class="fb-done-body">' +
      '<div class="fb-check" aria-hidden="true"><svg width="30" height="30" viewBox="0 0 24 24" fill="none"><path d="M5 12.6l4.1 4.1L19 7.4" stroke="#fff" stroke-width="2.7" stroke-linecap="round" stroke-linejoin="round"/></svg></div>' +
      '<h3 class="fb-done-title">의견을 보냈어요. 고마워요!</h3>' +
      '<p class="fb-done-desc">남겨 주신 말씀은 하나하나 잘 읽어 볼게요. 더 편한 하루안부를 만드는 데 꼭 쓰겠습니다.</p>' +
      (sentText ? '<div class="fb-sent"><span class="fb-sent-l">보낸 내용</span><span class="fb-sent-v">' + esc(sentText) + '</span></div>' : '') +
      '</div>' +
      '<div class="modal-foot fb-foot"><button type="button" class="btn-primary fb-send" data-action="modalClose">닫기</button></div>' +
      '</div></div>';
  }

  function feedbackModalHtml() {
    var m = state.modal;
    if (m.done) return feedbackDoneHtml(m);
    var sending = !!m.sending;
    var ratingChips = FEEDBACK_RATINGS.map(function (o) {
      return feedbackChipHtml('rating', o.value, '<span class="fb-emoji" aria-hidden="true">' + o.emoji + '</span>' + o.label, m.rating === o.value);
    }).join('');
    var screenChips = FEEDBACK_SCREENS.map(function (o) {
      return feedbackChipHtml('screen', o, esc(o), m.screen === o);
    }).join('');
    var desc = m.error
      ? '<p class="fb-desc fb-err" role="alert">지금은 보낼 수 없어요. 잠시 후 다시 시도해 주세요.</p>'
      : '<p class="fb-desc">로그인 없이 <b>10초</b>면 충분해요. 보내주신 의견은 <b>더 편한 하루안부</b>를 만드는 데 쓰여요.</p>';
    return '<div class="modal-root"><div class="modal-backdrop" data-action="modalClose"></div>' +
      '<div class="modal-sheet fb-sheet" role="dialog" aria-modal="true" aria-labelledby="fbTitle">' +
      '<div class="modal-grip" aria-hidden="true"></div>' +
      '<div class="modal-head fb-head"><h2 id="fbTitle"><span class="fb-bubble" aria-hidden="true">💬</span> 하루안부 의견 남기기</h2>' +
      '<button type="button" class="modal-x" data-action="modalClose" aria-label="닫기">✕</button></div>' +
      desc +
      '<div class="fb-q">' +
      '<div class="fb-qhead"><span class="fb-num" aria-hidden="true">1</span><span class="fb-label">써 보니 어떠셨나요?</span></div>' +
      '<div class="fb-chips fb-chips-2" role="group" aria-label="만족도">' + ratingChips + '</div></div>' +
      '<div class="fb-q">' +
      '<div class="fb-qhead"><span class="fb-num" aria-hidden="true">2</span><span class="fb-label">어떤 화면을 쓰셨나요?</span></div>' +
      '<div class="fb-chips fb-chips-3" role="group" aria-label="사용한 화면">' + screenChips + '</div></div>' +
      '<div class="fb-q">' +
      '<div class="fb-qhead"><span class="fb-num" aria-hidden="true">3</span><label class="fb-label" for="fbText">불편했던 점이나 있었으면 하는 기능</label><span class="fb-opt">선택</span></div>' +
      '<div class="fb-ta-wrap"><textarea class="fb-ta" id="fbText" data-model="fbText" rows="3" maxlength="' + FEEDBACK_TEXT_MAX + '" placeholder="예) 아이 해열제 시간 칸이 좁아요">' + esc(m.text) + '</textarea></div>' +
      '<div class="fb-tafoot"><span class="fb-hint">이름·연락처는 적지 않아도 돼요</span><span class="fb-count" id="fbCount">' + (m.text ? m.text.length : 0) + ' / ' + FEEDBACK_TEXT_MAX + '</span></div></div>' +
      '<div class="modal-foot fb-foot">' +
      '<button type="button" class="btn-soft" data-action="modalClose">닫기</button>' +
      '<button type="button" class="btn-primary fb-send" data-action="fbSend"' + (sending ? ' disabled' : '') + '>' + (sending ? '보내는 중…' : '의견 보내기') + '</button>' +
      '</div></div></div>';
  }

  // 보내는 값은 설문 3문항뿐 — 체온·증상·메모 같은 건강 기록은 절대 담지 않는다.
  function sendFeedback() {
    var m = state.modal;
    if (!m || m.type !== 'feedback' || m.done || m.sending) return;
    var rating = m.rating || '';
    var screen = m.screen || '';
    var text = String(m.text || '').trim().slice(0, FEEDBACK_TEXT_MAX);
    if (!rating && !screen && !text) {
      toast('느낀 점이나 바라는 점을 한 가지 이상 알려 주세요');
      return;
    }
    m.sending = true;
    m.error = '';
    renderModal();
    var body = new FormData();
    if (rating) body.append(FEEDBACK_FORM.entryRating, rating);
    if (screen) body.append(FEEDBACK_FORM.entryScreen, screen);
    if (text) body.append(FEEDBACK_FORM.entryText, text);
    var ctrl = typeof AbortController === 'function' ? new AbortController() : null;
    var timer = setTimeout(function () { if (ctrl) { try { ctrl.abort(); } catch (e) { /* ignore */ } } }, 15000);
    var opts = { method: 'POST', mode: 'no-cors', body: body };
    if (ctrl) opts.signal = ctrl.signal;
    fetch(FEEDBACK_FORM.action, opts)
      .then(function () {
        clearTimeout(timer);
        if (state.modal !== m) return;
        m.sending = false;
        m.done = true;
        renderModal();
      })
      .catch(function () {
        clearTimeout(timer);
        if (state.modal !== m) return;
        m.sending = false;
        m.error = 'fail';
        renderModal();
      });
  }

  function memoModalHtml() {
    var d = state.modal.draft;
    return sheetHtml('고정 메모 편집',
      '<p class="modal-desc">상대에게 늘 말하게 되는 내용을 적어 두면 화면 위에 계속 보여요. 요약표의 기본 정보에도 들어가요.</p>' +
      '<div class="field"><label for="memoMeds">복용 중인 약 <span class="f-hint">(선택)</span></label>' +
      '<input class="text-input" id="memoMeds" data-model="memoMeds" type="text" maxlength="40" placeholder="예) 수면·불안 처방약" value="' + esc(d.meds) + '"></div>' +
      '<div class="field"><label for="memoAllergy">알레르기 <span class="f-hint">(선택)</span></label>' +
      '<input class="text-input" id="memoAllergy" data-model="memoAllergy" type="text" maxlength="40" placeholder="예) 페니실린" value="' + esc(d.allergy) + '"></div>',
      '<button type="button" class="btn-soft" data-action="modalClose">취소</button><button type="button" class="btn-primary" data-action="saveMemo">저장</button>');
  }

  function childInfoModalHtml() {
    var d = state.modal.draft;
    return sheetHtml('아이 정보',
      '<p class="modal-desc">요약표 위쪽 기본 정보로 쓰여요. 입력한 내용은 이 폰에만 저장됩니다.</p>' +
      '<div class="field"><label for="ciName">아이 이름 (또는 애칭)</label>' +
      '<input class="text-input" id="ciName" data-model="ciName" type="text" maxlength="12" placeholder="우리 아이" value="' + esc(d.name) + '"></div>' +
      '<div class="field-row">' +
      '<div class="field"><label for="ciAge">나이</label><div class="field-unit"><input class="text-input" id="ciAge" data-model="ciAge" type="number" inputmode="numeric" min="0" max="18" step="1" placeholder="예) 9" value="' + esc(d.age) + '"><span class="unit">세</span></div></div>' +
      '<div class="field"><label for="ciWeight">체중</label><div class="field-unit"><input class="text-input" id="ciWeight" data-model="ciWeight" type="number" inputmode="decimal" min="0" max="150" step="0.1" placeholder="예) 29" value="' + esc(d.weight) + '"><span class="unit">kg</span></div></div>' +
      '</div>' +
      '<div class="field"><label for="ciAllergy">알레르기 <span class="f-hint">(없으면 비워 두세요)</span></label>' +
      '<input class="text-input" id="ciAllergy" data-model="ciAllergy" type="text" maxlength="40" placeholder="예) 없음" value="' + esc(d.allergy) + '"></div>',
      '<button type="button" class="btn-soft" data-action="modalClose">취소</button><button type="button" class="btn-primary child" data-action="saveChildInfo">저장</button>');
  }

  function customModalHtml() {
    var isChild = state.modal.scope === 'child';
    return sheetHtml(isChild ? '증상·돌봄 직접 입력' : '증상 직접 입력',
      '<p class="modal-desc">' + (isChild ? '목록에 없는 증상이나 돌봄 내용을 짧게 적어 주세요.' : '목록에 없는 증상을 짧게 적어 주세요.') + ' 적은 항목은 이 폰에만 저장돼요.</p>' +
      '<div class="field"><label for="customInput">내용</label>' +
      '<input class="text-input" id="customInput" data-model="customInput" type="text" maxlength="14" placeholder="' + (isChild ? '예) 다리에 멍이 들었어요' : '예) 다리 저림') + '" value="' + esc(state.modal.draft) + '"></div>',
      '<button type="button" class="btn-soft" data-action="modalClose">취소</button><button type="button" class="btn-primary' + (isChild ? ' child' : '') + '" data-action="saveCustom">추가</button>');
  }

  function medLogModalHtml() {
    var m = state.modal;
    var info = MED[m.ing] || MED.acetaminophen;
    var list = state.child.meds.filter(function (x) { return x.ingredient === m.ing; })
      .sort(function (a, b) { return tsOf(b) - tsOf(a); }).slice(0, 5);
    var hist = list.length
      ? '<div class="med-hist"><h3>최근 기록</h3>' + list.map(function (x) {
          return '<div class="mh-row"><span class="mh-text">' + fmtMDHM(tsOf(x)) + ' · ' + esc(x.note || '메모 없음') + '</span>' +
            '<button type="button" class="mh-del" data-action="medHistDel" data-id="' + esc(x.id) + '">삭제</button></div>';
        }).join('') + '</div>'
      : '<div class="med-hist"><h3>최근 기록</h3><p class="modal-note">이 성분의 기록이 아직 없어요.</p></div>';
    return sheetHtml(info.name + ' 기록',
      '<p class="modal-desc"><b>' + esc(info.full) + '</b> 해열제를 언제 먹였는지 사실만 적어 두면 요약표에 남아요. 복용량·추가 복용 안내는 하지 않아요.</p>' +
      '<div class="field"><label>먹인 시각</label>' + timePickerHtml('medLog', { label: '해열제 먹인 시각', tone: 'child' }) + '</div>' +
      '<div class="field"><label for="medLogNote">메모 <span class="f-hint">(선택)</span></label><input class="text-input" id="medLogNote" data-model="medLogNote" type="text" maxlength="20" placeholder="예) 시럽 5ml" value="' + esc(m.note || '') + '"></div>' +
      hist,
      '<button type="button" class="btn-soft" data-action="modalClose">취소</button><button type="button" class="btn-primary child" data-action="saveMedLog">기록 저장</button>');
  }

  function confirmModalHtml() {
    var m = state.modal;
    return sheetHtml(m.title || '확인',
      '<p class="modal-desc">' + esc(m.message || '') + '</p>',
      '<button type="button" class="btn-soft" data-action="modalClose">취소</button>' +
      '<button type="button" class="' + (m.danger ? 'btn-danger' : 'btn-primary') + '" data-action="confirmOk">' + esc(m.confirmLabel || '확인') + '</button>');
  }

  function renderModal() {
    var root = $('#modalRoot');
    var m = state.modal;
    document.documentElement.classList.toggle('modal-open', !!m);
    if (!m) { root.innerHTML = ''; return; }
    var html = '';
    if (m.type === 'onboarding') html = onboardingHtml();
    else if (m.type === 'install') html = installModalHtml();
    else if (m.type === 'localInfo') html = localInfoModalHtml();
    else if (m.type === 'memo') html = memoModalHtml();
    else if (m.type === 'childInfo') html = childInfoModalHtml();
    else if (m.type === 'custom') html = customModalHtml();
    else if (m.type === 'medLog') html = medLogModalHtml();
    else if (m.type === 'feedback') html = feedbackModalHtml();
    else if (m.type === 'confirm') html = confirmModalHtml();
    root.innerHTML = html;
  }

  /* ───────────── 전체 렌더 ───────────── */

  function render() {
    var phone = $('#phone');
    phone.dataset.theme = state.view === 'summary' ? 'summary' : state.view;
    phone.classList.toggle('is-summary', state.view === 'summary');
    renderHeader();
    renderInappBanner();
    var va = $('#viewAdult'), vc = $('#viewChild'), vs = $('#viewSummary');
    va.hidden = state.view !== 'adult';
    vc.hidden = state.view !== 'child';
    vs.hidden = state.view !== 'summary';
    if (state.view === 'adult') renderAdult();
    else if (state.view === 'child') renderChild();
    else renderSummary();
    renderBottom();
    renderModal();
    syncBackNav();
  }

  /* ───────────── 동작: 화면 전환 ───────────── */

  function resetScroll() {
    var main = $('#appMain');
    if (main) main.scrollTop = 0;
    try { window.scrollTo(0, 0); } catch (e) { /* ignore */ }
  }

  var slideAnimTimer = null;

  // 성인 ↔ 아동을 옮길 때 새 화면이 옆에서 살짝 밀려 들어오는 효과.
  // side: 'from-right'(아동으로 — 왼쪽으로 밀었을 때) / 'from-left'(성인으로 — 오른쪽으로 밀었을 때)
  function animateViewSlide(side) {
    var main = $('#appMain');
    if (!main) return;
    main.classList.remove('slide-from-left', 'slide-from-right');
    void main.offsetWidth; // 같은 효과를 연달아 재생해도 처음부터 다시 시작
    if (slideAnimTimer) { clearTimeout(slideAnimTimer); slideAnimTimer = null; }
    if (side !== 'from-left' && side !== 'from-right') return;
    main.classList.add('slide-' + side);
    slideAnimTimer = setTimeout(function () {
      main.classList.remove('slide-from-left', 'slide-from-right');
      slideAnimTimer = null;
    }, SWIPE_SLIDE_MS + 60);
  }

  function setView(view) {
    var prev = state.view;
    if (view !== state.view) stopVoiceIfListening();
    state.view = view;
    state.ui.view = view;
    saveUi();
    document.title = APP_TITLE;
    cancelSpringCleanup();
    clearViewStyles($('#viewAdult'));
    clearViewStyles($('#viewChild'));
    render();
    resetScroll();
    if (prev !== view && (view === 'adult' || view === 'child')) {
      animateViewSlide(view === 'child' ? 'from-right' : 'from-left');
    }
  }

  function openSummary(scope) {
    stopVoiceIfListening();
    state.summaryFrom = state.view;
    state.summaryScope = scope === 'child' ? 'child' : 'adult';
    state.summaryExpanded = false;
    state.view = 'summary';
    render();
    var d = buildSummary(state.summaryScope);
    document.title = d.title + ' — 하루안부';
    resetScroll();
  }

  function closeSummary() {
    state.view = state.summaryFrom === 'child' ? 'child' : 'adult';
    document.title = APP_TITLE;
    render();
    resetScroll();
  }

  function closeModal() {
    var wasFbDone = !!(state.modal && state.modal.type === 'feedback' && state.modal.done);
    state.modal = null;
    render();
    if (wasFbDone) toast('의견을 보내 주셔서 고마워요');
  }

  function confirmOk() {
    var m = state.modal;
    if (!m || m.type !== 'confirm') return;
    var fn = m.onOk;
    state.modal = null;
    if (typeof fn === 'function') fn();
    else render();
  }

  /* ───────────── 동작: 온보딩 ───────────── */

  function openOnboarding() {
    state.onb = { index: 0, checked: !!state.ui.onboardingDone };
    state.modal = { type: 'onboarding' };
    render();
  }
  function onbNext() {
    if (state.onb.index < ONB_SLIDES.length - 1) {
      state.onb.index += 1;
      renderModal();
      var b = $('.onb-body');
      if (b) b.scrollTop = 0;
      return;
    }
    finishOnboarding();
  }
  function finishOnboarding() {
    state.ui.onboardingDone = !!state.onb.checked;
    saveUi();
    state.modal = null;
    render();
  }

  /* ───────────── 동작: 저장 ───────────── */

  function saveMemo() {
    var m = state.modal;
    if (!m || m.type !== 'memo') return;
    state.adult.memo.meds = String(m.draft.meds || '').trim() || '없음';
    state.adult.memo.allergy = String(m.draft.allergy || '').trim() || '없음';
    saveAdult();
    state.modal = null;
    render();
    toast('고정 메모를 저장했어요');
  }

  function saveChildInfo() {
    var m = state.modal;
    if (!m || m.type !== 'childInfo') return;
    var d = m.draft;
    var name = String(d.name || '').trim().slice(0, 12) || '우리 아이';
    var age = String(d.age == null ? '' : d.age).trim();
    if (age !== '') {
      var an = parseFloat(age);
      age = (!isNaN(an) && an >= 0 && an <= 18) ? String(Math.round(an)) : '';
    }
    var wt = String(d.weight == null ? '' : d.weight).trim();
    if (wt !== '') {
      var wn = parseFloat(wt);
      wt = (!isNaN(wn) && wn >= 0 && wn <= 150) ? String(Math.round(wn * 10) / 10) : '';
    }
    var al = String(d.allergy || '').trim().slice(0, 40) || '없음';
    state.child.profile = { name: name, age: age, weight: wt, allergy: al };
    saveChild();
    state.modal = null;
    render();
    toast('아이 정보를 저장했어요');
  }

  function saveCustom() {
    var m = state.modal;
    if (!m || m.type !== 'custom') return;
    var text = String(m.draft || '').trim().replace(/\s+/g, ' ');
    if (!text) { toast('내용을 적어 주세요'); return; }
    text = text.slice(0, 14);
    if (m.scope === 'child') {
      if (CHILD_ALL.indexOf(text) === -1 && state.child.custom.indexOf(text) === -1) state.child.custom.push(text);
      state.form.child.symptoms.add(text);
      if (CHILD_PRIMARY.indexOf(text) === -1) state.ui.childMore = true;
      saveChild();
    } else {
      if (ADULT_ALL.indexOf(text) === -1 && state.adult.custom.indexOf(text) === -1) state.adult.custom.push(text);
      if (state.ui.adultTab === 'post') state.form.adultPost.symptoms.add(text);
      else state.form.adultPre.symptoms.add(text);
      state.ui.adultMore = true;
      saveAdult();
    }
    saveUi();
    state.modal = null;
    render();
    toast('‘' + text + '’ 항목을 추가했어요');
  }

  function saveAdultState() {
    var f = state.form.adultPre;
    var picked = Array.from(f.symptoms);
    var note = String(f.note || '').trim();
    if (!f.sleep && !f.cond && !picked.length && !note) { toast('수면·컨디션·증상 중 하나 이상을 골라 주세요'); return; }
    state.adult.records.push({
      id: uid(), type: 'state', ts: new Date().toISOString(),
      sleep: f.sleep, cond: f.cond, symptoms: picked, note: note, medName: '', medTime: ''
    });
    saveAdult();
    state.form.adultPre = { sleep: null, cond: null, symptoms: new Set(), note: '' };
    if (state.voice && state.voice.scope === 'adult-pre') state.voice = null;
    render();
    toast('오늘 상태를 기록했어요');
  }

  function saveAdultPost() {
    var f = state.form.adultPost;
    var picked = Array.from(f.symptoms);
    var note = String(f.note || '').trim();
    var medName = String(f.medName || '').trim().slice(0, 30);
    if (!medName && !f.cond && !picked.length && !note) { toast('복용한 약이나 몸 상태를 하나 이상 적어 주세요'); return; }
    var taken = f.medTime ? resolveTimeInput(f.medTime) : new Date();
    state.adult.records.push({
      id: uid(), type: 'med', ts: new Date().toISOString(),
      sleep: null, cond: f.cond, symptoms: picked, note: note, medName: medName, medTime: taken.toISOString()
    });
    saveAdult();
    state.form.adultPost = { cond: null, symptoms: new Set(), note: '', medName: '', medTime: '' };
    if (state.voice && state.voice.scope === 'adult-post') state.voice = null;
    render();
    toast('약 경과 기록을 저장했어요');
  }

  function saveChildCheck() {
    var f = state.form.child;
    var picked = Array.from(f.symptoms);
    var note = String(f.note || '').trim();
    if (!picked.length && !note) { toast('증상이나 돌봄 항목을 하나 이상 골라 주세요'); return; }
    var symptoms = picked.filter(function (s) { return CHILD_CARE.indexOf(s) === -1; });
    var care = picked.filter(function (s) { return CHILD_CARE.indexOf(s) !== -1; });
    state.child.checks.push({ id: uid(), ts: new Date().toISOString(), symptoms: symptoms, care: care, note: note });
    saveChild();
    state.form.child.symptoms = new Set();
    state.form.child.note = '';
    if (state.voice && state.voice.scope === 'child') state.voice = null;
    render();
    toast('오늘 증상·돌봄을 기록했어요');
  }

  function stepTemp(delta) {
    var f = state.form.child;
    var cur = parseFloat(f.tempValue);
    if (isNaN(cur)) cur = 37.0;
    var next = Math.round((cur + delta) * 10) / 10;
    next = Math.max(34.0, Math.min(43.0, next));
    f.tempValue = next.toFixed(1);
    var input = $('#tempInput');
    if (input) input.value = f.tempValue;
  }

  function saveTempFromInput() {
    var f = state.form.child;
    var v = parseFloat(f.tempValue);
    if (isNaN(v) || v < 34 || v > 43) { toast('체온을 34.0~43.0℃ 사이로 입력해 주세요'); return; }
    v = Math.round(v * 10) / 10;
    var ts = f.tempTime ? resolveTimeInput(f.tempTime) : new Date();
    state.child.temps.push({ id: uid(), ts: ts.toISOString(), value: v });
    saveChild();
    state.form.child.tempTime = '';
    state.form.child.tempValue = v.toFixed(1);
    if (state.voice && state.voice.scope === 'child') state.voice = null;
    render();
    toast(v.toFixed(1) + '℃ 체온을 기록했어요');
  }

  function addMed(ing, ts, note) {
    if (!MED[ing]) return;
    state.child.meds.push({ id: uid(), ingredient: ing, ts: ts.toISOString(), note: note || '' });
    saveChild();
  }

  function addMedNow(ing) {
    var ts = new Date();
    addMed(ing, ts, '');
    render();
    toast(MED[ing].name + '을 ' + hmOf(ts) + '에 먹인 것으로 기록했어요');
  }

  function openMedLog(ing) {
    if (!MED[ing]) return;
    state.modal = { type: 'medLog', ing: ing, time: nowHM(), note: '' };
    render();
  }

  function saveMedLog() {
    var m = state.modal;
    if (!m || m.type !== 'medLog') return;
    var ts = resolveTimeInput(m.time || nowHM());
    var note = String(m.note || '').trim().slice(0, 20);
    addMed(m.ing, ts, note);
    state.modal = null;
    render();
    toast(MED[m.ing].name + '을 ' + hmOf(ts) + '에 먹인 것으로 기록했어요');
  }

  /* ───────────── 동작: 삭제 ───────────── */

  function deleteAdultRecord(id) {
    state.adult.records = state.adult.records.filter(function (r) { return r.id !== id; });
    saveAdult();
  }
  function deleteChildEntry(kind, id) {
    if (kind === 'temp') state.child.temps = state.child.temps.filter(function (x) { return x.id !== id; });
    else if (kind === 'med') state.child.meds = state.child.meds.filter(function (x) { return x.id !== id; });
    else if (kind === 'check') state.child.checks = state.child.checks.filter(function (x) { return x.id !== id; });
    saveChild();
  }

  function askDeleteAdult(id) {
    state.modal = {
      type: 'confirm', title: '이 기록을 지울까요?', message: '지우면 되돌릴 수 없어요.', confirmLabel: '지우기', danger: true,
      onOk: function () { deleteAdultRecord(id); render(); toast('기록을 지웠어요'); }
    };
    render();
  }
  function askDeleteChild(kind, id) {
    state.modal = {
      type: 'confirm', title: '이 기록을 지울까요?', message: '지우면 되돌릴 수 없어요.', confirmLabel: '지우기', danger: true,
      onOk: function () { deleteChildEntry(kind, id); render(); toast('기록을 지웠어요'); }
    };
    render();
  }
  function askDeleteSummary(kind, id) {
    state.modal = {
      type: 'confirm', title: '이 기록을 지울까요?', message: '지우면 되돌릴 수 없어요.', confirmLabel: '지우기', danger: true,
      onOk: function () {
        if (state.summaryScope === 'child') deleteChildEntry(kind, id); else deleteAdultRecord(id);
        render();
        toast('기록을 지웠어요');
      }
    };
    render();
  }
  function askDeleteMed(id) {
    var ing = state.modal && state.modal.ing;
    state.modal = {
      type: 'confirm', title: '이 해열제 기록을 지울까요?', message: '지우면 되돌릴 수 없어요.', confirmLabel: '지우기', danger: true,
      onOk: function () {
        state.child.meds = state.child.meds.filter(function (x) { return x.id !== id; });
        saveChild();
        state.modal = { type: 'medLog', ing: ing, time: nowHM(), note: '' };
        render();
        toast('기록을 지웠어요');
      }
    };
    render();
  }
  function askResetTemp() {
    var n = state.child.temps.length;
    if (!n) { toast('초기화할 체온 기록이 없어요'); return; }
    state.modal = {
      type: 'confirm',
      title: '체온 기록을 초기화할까요?',
      message: '저장된 체온 기록 ' + n + '개를 모두 지우고 그래프를 처음 상태로 되돌려요. 지우면 되돌릴 수 없어요.',
      confirmLabel: '지우기',
      danger: true,
      onOk: function () {
        state.child.temps = [];
        state.form.child.tempTime = '';
        saveChild();
        render();
        toast('체온 기록을 초기화했어요');
      }
    };
    render();
  }

  function askClearAll() {
    state.modal = {
      type: 'confirm', title: '모든 기록을 지울까요?',
      message: '성인·아동 기록, 아이 정보, 고정 메모가 이 폰에서 모두 지워지고 되돌릴 수 없어요.',
      confirmLabel: '모두 지우기', danger: true,
      onOk: function () {
        state.adult = defaultAdult();
        state.child = defaultChild();
        state.form = newForms();
        state.voice = null;
        saveAdult();
        saveChild();
        render();
        toast('모든 기록을 지웠어요');
      }
    };
    render();
  }

  /* ───────────── 동작: 음성 ───────────── */

  // v1.1.25 — 「말로 보육일지」(voice-care-log) 검증본과 같은 '끊기지 않는 연속 녹음' 방식.
  //  · 마이크를 한 번 누르면 voiceUserStopped = false 로 녹음 시작. 사용자가 다시 눌러 멈추기 전까지 계속 듣는다.
  //  · 안드로이드 크롬은 continuous = true일 때 results에 이전 문장을 중복 포함하므로 모든 기기에서 continuous = false로 두고,
  //    브라우저가 onend를 부를 때마다(무음·no-speech 등) 짧은 지연(VOICE_RESTART_DELAY = 150ms) 뒤
  //    새 SpeechRecognition으로 자동 재시작한다.
  //  · onend로 세션이 끝나면 진행 중이던 interim을 pendingInterim에 보관하고, 다음 세션의 final과 겹치면
  //    한 번만 남긴다(commitVoiceFinal). mergeSpoken이 앞뒤 겹침·누적 덮어쓰기를 합쳐 같은 말이 두 번 붙지 않는다.
  //  · 권한 거부(not-allowed·service-not-allowed)·인터넷 끊김(network)·마이크 없음(audio-capture)·언어 미지원(language-not-supported)처럼
  //    다시 시도해도 소용없는 치명 오류일 때만 깔끔하게 종료하고 안내 문구를 띄운다.
  //  · no-speech 같은 일시 오류나 빈 재시작 횟수는 녹음을 끄지 않는다(재시작 한도 없음). 사용자가 멈출 때까지 계속 듣는다.
  //  · [멈추고 적용]을 누른 뒤에는 마지막 final이 최대 1.8초(VOICE_STOP_FALLBACK) 늦게 도착해도 놓치지 않고 반영한다.
  //  · 세션 신원 가드(recog === r)로 이전 세션의 늦은 onend·onresult가 새 세션을 끄거나 덮어쓰지 못한다.
  var voiceUserStopped = false;
  var voiceRestartTimer = null;
  var voiceStopTimer = null;
  var voiceElapsedTimer = null;
  var voiceStartFailCount = 0;
  var voiceMobileMode = false;
  var VOICE_RESTART_DELAY = 150;          // onend 뒤 자동 재시작까지 기다리는 시간(120~200ms)
  var VOICE_NETWORK_RESTART_DELAY = 1200; // (예전 network 일시 오류용 값 — 지금은 network를 치명 오류로 즉시 중단)
  var VOICE_START_RETRY_MAX_DELAY = 1200; // rec.start()가 곧바로 실패할 때 다시 시도하는 간격(점점 길게)
  var VOICE_STOP_FALLBACK = 1800;         // [멈추고 적용] 뒤 마지막 final·onend를 기다리는 최대 시간(ms) — 안드로이드 크롬은 최대 1.8초 늦게 온다
  var VOICE_FATAL_ERRORS = {
    'not-allowed': '마이크 권한이 꺼져 있어요. 주소창 옆 자물쇠(또는 사이트 설정)에서 마이크를 허용해 주세요.',
    'service-not-allowed': '마이크 권한이 꺼져 있어요. 주소창 옆 자물쇠(또는 사이트 설정)에서 마이크를 허용해 주세요.',
    'network': '음성 인식에 인터넷 연결이 필요해요. 연결을 확인한 뒤 마이크를 다시 눌러 주세요.',
    'audio-capture': '마이크를 찾지 못했어요. 마이크가 연결돼 있는지 확인해 주세요.',
    'language-not-supported': '이 기기는 한국어 음성 인식을 지원하지 않아요. 아래 칸에 말하듯 적어 주세요.'
  };

  // 음성 조각 비교용 정규화: 공백은 무시하고, 숫자 뒤 '도'/'℃'/'º'는 '°'로 맞춰 비교한다.
  // (삼성 인터넷은 같은 말을 "37.5도" → "37.5°"처럼 표기만 바꿔 다시 보내기도 한다.)
  // map[i]는 정규화 문자열 i번째 글자가 원래 문자열에서 있던 위치다.
  function speechNormChars(s) {
    var src = String(s == null ? '' : s).trim();
    var chars = [], map = [];
    for (var i = 0; i < src.length; i++) {
      var ch = src.charAt(i);
      if (/\s/.test(ch)) continue;
      if (ch === '도' || ch === '℃' || ch === 'º') {
        var p = i - 1;
        while (p >= 0 && /\s/.test(src.charAt(p))) p--;
        var prev = p >= 0 ? src.charAt(p) : '';
        if (prev >= '0' && prev <= '9') ch = '°';
      }
      chars.push(ch.toLowerCase());
      map.push(i);
    }
    return { text: chars.join(''), map: map, src: src };
  }

  // 두 음성 조각 a(이미 쌓인 말)와 b(새로 온 말)를 같은 말이 겹치지 않게 하나로 합친다.
  // 1) b가 a로 시작하면(누적 덮어쓰기) b가 더 최신 문장이다 → b
  // 2) a 안에 이미 b가 들어 있으면(같은 말의 짧은 조각이 뒤늦게 옴) → a
  // 3) a의 끝과 b의 앞이 겹치면 겹친 부분을 한 번만 남기고 잇는다.
  //    (단어 경계가 맞거나 글자 2개 이상 겹칠 때만 겹침으로 본다)
  // '많이 많이'처럼 한 조각 안의 의도된 반복은 건드리지 않는다.
  function mergeSpoken(a, b) {
    a = String(a == null ? '' : a).trim();
    b = String(b == null ? '' : b).trim();
    if (!a) return b;
    if (!b) return a;
    var na = speechNormChars(a), nb = speechNormChars(b);
    var aq = na.text, bq = nb.text;
    if (!aq) return b;
    if (!bq) return a;
    if (aq === bq) return b;
    if (bq.indexOf(aq) === 0) return b;
    if (aq.indexOf(bq) === 0) return a;
    if (aq.length > bq.length && aq.slice(aq.length - bq.length) === bq) return a;
    var max = Math.min(aq.length, bq.length);
    for (var len = max; len >= 1; len--) {
      if (aq.slice(aq.length - len) !== bq.slice(0, len)) continue;
      var aStart = na.map[aq.length - len];
      var bCut = len < bq.length ? nb.map[len] : b.length;
      var aWordOk = aStart === 0 || /\s/.test(a.charAt(aStart - 1));
      var bFull = len === bq.length;
      var bWordOk = bFull || /\s/.test(b.charAt(bCut - 1));
      if (len < 2 && !(aWordOk && bWordOk)) continue;
      var rest = bFull ? '' : b.slice(bCut).trim();
      return rest ? (a + ' ' + rest) : a;
    }
    return a + ' ' + b;
  }

  /* ── 녹음 경과 시각(00:00) 표시 ── */
  function voicePad2(n) { return n < 10 ? '0' + n : '' + n; }
  function voiceElapsedText(ms) {
    var total = Math.max(0, Math.floor((ms || 0) / 1000));
    var h = Math.floor(total / 3600), m = Math.floor((total % 3600) / 60), s = total % 60;
    return h > 0 ? h + ':' + voicePad2(m) + ':' + voicePad2(s) : voicePad2(m) + ':' + voicePad2(s);
  }
  // 전체를 다시 그리지 않고 카드 안 .rec-elapsed 글자만 바꾼다.
  function updateVoiceClock() {
    var v = state.voice;
    if (!v || v.status !== 'listening' || !v.startedAt) return;
    var txt = voiceElapsedText(Date.now() - v.startedAt);
    var els = document.querySelectorAll('.rec-elapsed');
    for (var i = 0; i < els.length; i++) els[i].textContent = txt;
  }
  function startVoiceClock() {
    stopVoiceClock();
    updateVoiceClock();
    voiceElapsedTimer = setInterval(updateVoiceClock, 250);
  }
  function stopVoiceClock() {
    if (voiceElapsedTimer) { clearInterval(voiceElapsedTimer); voiceElapsedTimer = null; }
  }

  // 지금까지 들린 말 = 확정(finalText) + 세션이 끝날 때 보관한 말(pendingInterim) + 진행 중(interim).
  // 같은 말이 겹치면 mergeSpoken이 한 번만 남긴다.
  function voiceDraft(v) {
    if (!v) return '';
    return mergeSpoken(mergeSpoken(v.finalText || '', v.pendingInterim || ''), v.interim || '');
  }

  // 새 세션에서 확정된 말(text)을 안전하게 누적한다. 직전 세션이 final 없이 끝나 pendingInterim에 남아 있던 말과
  // 이번 final이 같은 말이면 한 번만 남기고, 다른 말이면 앞에 붙인 뒤 이번 final을 더한다.
  function commitVoiceFinal(v, text) {
    if (!v || !text) return;
    if (v.pendingInterim) {
      var pi = speechNormChars(v.pendingInterim).text;
      var tc = speechNormChars(text).text;
      if (!pi || !tc || tc.indexOf(pi) === 0 || pi.indexOf(tc) === 0) {
        v.pendingInterim = '';
      } else {
        v.finalText = mergeSpoken(v.finalText || '', v.pendingInterim);
        v.pendingInterim = '';
      }
    }
    v.finalText = mergeSpoken(v.finalText || '', text);
    v.interim = '';
  }

  function detachVoiceRecog(r) {
    if (!r) return;
    try { r.onstart = null; r.onresult = null; r.onerror = null; r.onend = null; } catch (e) { /* ignore */ }
  }

  function clearVoiceRecog() {
    if (voiceRestartTimer) { clearTimeout(voiceRestartTimer); voiceRestartTimer = null; }
    if (voiceStopTimer) { clearTimeout(voiceStopTimer); voiceStopTimer = null; }
    if (recog) {
      var r = recog;
      recog = null;
      detachVoiceRecog(r);
      try { r.stop(); } catch (e1) { try { r.abort(); } catch (e2) { /* ignore */ } }
    }
  }

  function updateVoiceLive(scope) {
    var v = state.voice;
    if (!v || v.scope !== scope || v.status !== 'listening') return;
    var live = voiceDraft(v);
    var cards = document.querySelectorAll('.voice-card');
    for (var i = 0; i < cards.length; i++) {
      if (cards[i].getAttribute('data-scope') !== scope) continue;
      var subEl = cards[i].querySelector('.voice-sub');
      if (subEl) subEl.textContent = live ? '“' + live + '”' : '듣고 있어요… 말씀해 주세요';
      if (live) {
        var hintEl = cards[i].querySelector('.voice-msg.hint');
        if (hintEl) hintEl.hidden = true;
      }
    }
  }

  // 사용자가 [멈추고 적용]을 눌렀을 때. waitFinal=true이면 마지막 final·onend를 최대 VOICE_STOP_FALLBACK(1.8초)까지
  // 기다렸다가 그때까지 들린 말을 적용한다(안드로이드 크롬은 stop() 뒤 마지막 final이 최대 1.8초 늦게 온다).
  // 화면 전환·다른 카드로 이동처럼 앱이 곧바로 정리해야 할 때는 waitFinal=false로 즉시 마무리한다.
  function stopVoice(silent, waitFinal) {
    var v = state.voice;
    var wasListening = !!(v && v.status === 'listening');
    var scope = wasListening ? v.scope : null;
    voiceUserStopped = true;
    if (!wasListening || !scope) {
      clearVoiceRecog();
      stopVoiceClock();
      listeningScope = null;
      if (!silent) render();
      return;
    }
    var r = recog;
    if (waitFinal && r && r.stop) {
      if (voiceRestartTimer) { clearTimeout(voiceRestartTimer); voiceRestartTimer = null; }
      stopVoiceClock();
      listeningScope = null;
      if (voiceStopTimer) clearTimeout(voiceStopTimer);
      voiceStopTimer = setTimeout(function () { voiceStopTimer = null; finalizeVoiceStop(silent); }, VOICE_STOP_FALLBACK);
      try { r.stop(); } catch (e1) { finalizeVoiceStop(silent); }
      return;
    }
    finalizeVoiceStop(silent);
  }

  function finalizeVoiceStop(silent) {
    if (voiceStopTimer) { clearTimeout(voiceStopTimer); voiceStopTimer = null; }
    var v = state.voice;
    var wasListening = !!(v && v.status === 'listening');
    var scope = wasListening ? v.scope : null;
    clearVoiceRecog();
    stopVoiceClock();
    listeningScope = null;
    if (!wasListening || !scope) { if (!silent) render(); return; }
    var combined = voiceDraft(v);
    if (!combined) {
      state.voice = {
        scope: scope, status: 'idle', finalText: '', pendingInterim: '', interim: '', startedAt: null, error: null,
        notice: '들린 말이 없어요. 다시 눌러 말씀해 주세요.',
        result: v.result || null, resultText: v.resultText || '',
        kbOpen: !!v.kbOpen, kbText: v.kbText || ''
      };
      render();
      toast('들린 말이 없어요. 다시 눌러 말씀해 주세요.');
      return;
    }
    applyVoiceText(scope, combined);
  }

  function stopVoiceIfListening() {
    if (state.voice && state.voice.status === 'listening') stopVoice(true, false);
  }

  // 치명 오류(권한 거부·마이크 없음·언어 미지원)일 때만 호출한다. 이미 들린 말은 잃지 않고 적용한 뒤 안내한다.
  function failVoiceWithError(scope, msg) {
    var v = state.voice;
    if (!v || v.scope !== scope || v.status !== 'listening') return;
    var combined = voiceDraft(v);
    voiceUserStopped = true;
    clearVoiceRecog();
    stopVoiceClock();
    listeningScope = null;
    if (combined) {
      // 멈출 수 없게 된 상황이라도 이미 들린 말은 텍스트로 적용해 둔다.
      applyVoiceText(scope, combined, { status: 'error', error: msg });
    } else {
      state.voice = {
        scope: scope, status: 'error', finalText: '', pendingInterim: '', interim: '', startedAt: null, error: msg, notice: null,
        result: v.result || null, resultText: v.resultText || '',
        kbOpen: !!v.kbOpen, kbText: v.kbText || ''
      };
      render();
    }
  }

  function applyVoiceText(scope, text, opts) {
    var raw = String(text || '').trim();
    if (!raw) return false;
    var kind = scope === 'child' ? 'child' : 'adult';
    var p = parseKoreanNote(raw, kind);
    if (scope === 'adult-pre') {
      var f = state.form.adultPre;
      if (p.sleep) f.sleep = p.sleep;
      if (p.cond) f.cond = p.cond;
      p.symptoms.forEach(function (s) {
        if (ADULT_ALL.indexOf(s) !== -1) {
          f.symptoms.add(s);
          if (ADULT_PRIMARY.indexOf(s) === -1) state.ui.adultMore = true;
        }
      });
      f.note = appendNote(f.note, raw);
    } else if (scope === 'adult-post') {
      var fp = state.form.adultPost;
      if (p.cond) fp.cond = p.cond;
      p.symptoms.forEach(function (s) {
        if (ADULT_ALL.indexOf(s) !== -1) {
          fp.symptoms.add(s);
          if (ADULT_PRIMARY.indexOf(s) === -1) state.ui.adultMore = true;
        }
      });
      if (p.medLabels.length && !fp.medName) fp.medName = p.medLabels[0];
      if (p.medTime) fp.medTime = p.medTime.hm;
      fp.note = appendNote(fp.note, raw);
    } else {
      var fc = state.form.child;
      if (p.temp != null) fc.tempValue = p.temp.toFixed(1);
      p.symptoms.concat(p.care).forEach(function (s) {
        if (CHILD_ALL.indexOf(s) !== -1) {
          fc.symptoms.add(s);
          if (CHILD_PRIMARY.indexOf(s) === -1) state.ui.childMore = true;
        }
      });
      fc.note = appendNote(fc.note, raw);
    }
    saveUi();
    state.voice = {
      scope: scope, status: (opts && opts.status) || 'idle', finalText: '', pendingInterim: '', interim: '', startedAt: null,
      error: (opts && opts.error) || null, notice: null,
      result: p, resultText: raw,
      kbOpen: false, kbText: ''
    };
    render();
    toast('말한 내용을 칸에 채웠어요');
    return true;
  }

  // 새 SpeechRecognition 세션을 시작한다. 세션이 끝나도 voiceUserStopped = false 이면 onend가 다시 불러준다.
  function spawnVoiceRecog(scope) {
    if (voiceUserStopped) return;
    var v0 = state.voice;
    if (!v0 || v0.scope !== scope || v0.status !== 'listening') return;
    var r;
    try { r = new SpeechRec(); } catch (e) { scheduleVoiceStartRetry(scope); return; }
    recog = r;
    var env = detectEnv();
    // 안드로이드 크롬은 continuous = true일 때 results에 이전 문장을 중복 포함한다.
    // 모든 기기에서 continuous = false로 두고, onend 때마다 150ms 뒤 자동 재시작해 [멈추고 적용] 전까지 계속 듣는다.
    voiceMobileMode = !!(env.isAndroid || env.isSamsung || env.isIOS || /Mobile/i.test(env.ua || ''));
    r.lang = 'ko-KR';
    r.interimResults = true;
    r.continuous = false;
    r.maxAlternatives = 1;
    var sessFinal = '';
    r.onstart = function () {
      if (recog !== r) return;
      voiceStartFailCount = 0;
    };
    r.onresult = function (ev) {
      if (recog !== r) return;
      var cur = state.voice;
      if (!cur || cur.scope !== scope || cur.status !== 'listening') return;
      var results = ev && ev.results ? ev.results : [];
      var resStart = (ev && typeof ev.resultIndex === 'number') ? ev.resultIndex : 0;
      if (resStart < 0) resStart = 0;
      var sessInterim = '';
      for (var i = resStart; i < results.length; i++) {
        var res = results[i];
        var txt = res && res[0] && res[0].transcript ? String(res[0].transcript) : '';
        if (!txt) continue;
        if (res.isFinal) sessFinal = mergeSpoken(sessFinal, txt);
        else sessInterim = mergeSpoken(sessInterim, txt);
      }
      if (sessFinal) commitVoiceFinal(cur, sessFinal);
      cur.interim = sessInterim.trim();
      if (sessFinal || cur.interim) cur.hint = null;
      updateVoiceLive(scope);
    };
    r.onerror = function (ev) {
      if (recog !== r) return;
      var code = ev && ev.error ? String(ev.error) : '';
      if (code === 'aborted') return; // 사용자가 멈췄거나 브라우저가 정리 — onend에서 처리
      if (voiceUserStopped) return;
      var cur = state.voice;
      if (!cur || cur.scope !== scope || cur.status !== 'listening') return;
      if (VOICE_FATAL_ERRORS[code]) { failVoiceWithError(scope, VOICE_FATAL_ERRORS[code]); return; }
      // no-speech 같은 일시 오류는 녹음을 끄지 않는다. 뒤따르는 onend에서 자동 재시작한다.
    };
    r.onend = function () {
      if (recog !== r) return;
      if (voiceUserStopped) { finalizeVoiceStop(); return; }
      var cur = state.voice;
      if (!cur || cur.scope !== scope || cur.status !== 'listening') return;
      // 브라우저가 침묵·일시정지로 스스로 멈췄을 때: 진행 중이던 말을 버리지 않고 pendingInterim에 보관한 뒤
      // 짧은 지연 뒤 다시 듣는다(사용자가 멈추기 전까지 횟수 제한 없음).
      if (cur.interim) {
        cur.pendingInterim = mergeSpoken(cur.pendingInterim || '', cur.interim);
        cur.interim = '';
      }
      updateVoiceLive(scope);
      scheduleVoiceRestart(scope);
    };
    try {
      r.start();
    } catch (e) {
      if (recog === r) recog = null;
      detachVoiceRecog(r);
      scheduleVoiceStartRetry(scope);
    }
  }

  // rec.start()가 곧바로 실패(예: 아직 정리되지 않아 InvalidStateError)하면 조금씩 더 쉬었다 다시 시도한다.
  // 사용자가 멈추기 전에는 포기하지 않는다.
  function scheduleVoiceStartRetry(scope) {
    voiceStartFailCount += 1;
    if (voiceRestartTimer) { clearTimeout(voiceRestartTimer); voiceRestartTimer = null; }
    var cur = state.voice;
    if (voiceUserStopped || !cur || cur.scope !== scope || cur.status !== 'listening') return;
    var delay = Math.min(VOICE_RESTART_DELAY * voiceStartFailCount, VOICE_START_RETRY_MAX_DELAY);
    voiceRestartTimer = setTimeout(function () {
      voiceRestartTimer = null;
      var now = state.voice;
      if (voiceUserStopped || !now || now.scope !== scope || now.status !== 'listening') return;
      spawnVoiceRecog(scope);
    }, delay);
  }

  // onend 뒤 자동 재시작. 기본 150ms, 인터넷 끊김 안내 중일 때는 1.2초 쉬었다 다시 듣는다.
  function scheduleVoiceRestart(scope) {
    if (voiceRestartTimer) { clearTimeout(voiceRestartTimer); voiceRestartTimer = null; }
    var cur = state.voice;
    if (voiceUserStopped || !cur || cur.scope !== scope || cur.status !== 'listening') return;
    var delay = cur.hint ? VOICE_NETWORK_RESTART_DELAY : VOICE_RESTART_DELAY;
    voiceRestartTimer = setTimeout(function () {
      voiceRestartTimer = null;
      var now = state.voice;
      if (voiceUserStopped || !now || now.scope !== scope || now.status !== 'listening') return;
      spawnVoiceRecog(scope);
    }, delay);
  }

  function startVoice(scope) {
    if (!SpeechRec) {
      state.voice = {
        scope: scope, status: 'error', kbOpen: true, kbText: '',
        error: '이 브라우저는 음성 입력을 지원하지 않아요. 아래 칸에 말하듯 적어 주세요. (안드로이드 크롬·아이폰 사파리에서 음성 입력이 돼요.)'
      };
      render();
      return;
    }
    try {
      clearVoiceRecog();
      stopVoiceClock();
      voiceUserStopped = false;
      voiceStartFailCount = 0;
      var prev = state.voice && state.voice.scope === scope ? state.voice : {};
      state.voice = {
        scope: scope, status: 'listening', finalText: '', pendingInterim: '', interim: '',
        startedAt: Date.now(), error: null, notice: null, hint: null,
        result: prev.result || null, resultText: prev.resultText || '',
        kbOpen: !!prev.kbOpen, kbText: prev.kbText || ''
      };
      listeningScope = scope;
      render();
      startVoiceClock();
      spawnVoiceRecog(scope);
      updateVoiceLive(scope);
    } catch (e1) {
      voiceUserStopped = true;
      stopVoiceClock();
      state.voice = {
        scope: scope, status: 'error', kbOpen: true, kbText: '',
        error: '음성 입력을 시작하지 못했어요. 아래 칸에 말하듯 적어 주세요.'
      };
      render();
    }
  }

  function onVoiceTap(scope) {
    if (state.voice && state.voice.status === 'listening') {
      if (state.voice.scope === scope) { stopVoice(undefined, true); return; }
      stopVoice(true, false);
    }
    startVoice(scope);
  }

  function toggleVoiceKb(scope) {
    if (state.voice && state.voice.status === 'listening' && state.voice.scope === scope) {
      stopVoice(true, false);
    }
    if (state.voice && state.voice.scope === scope) {
      state.voice.kbOpen = !state.voice.kbOpen;
    } else {
      state.voice = { scope: scope, status: 'idle', finalText: '', pendingInterim: '', interim: '', startedAt: null, kbOpen: true, kbText: '', error: null, result: null };
    }
    render();
    setTimeout(function () {
      var el = $('#voiceKbInput');
      if (el && state.voice && state.voice.kbOpen) { try { el.focus(); } catch (e) { /* ignore */ } }
    }, 40);
  }

  function applyVoiceKb(scope) {
    var v = state.voice;
    var text = v && v.scope === scope ? String(v.kbText || '').trim() : '';
    if (!text) { toast('말하듯 적어 주세요'); return; }
    applyVoiceText(scope, text);
  }

  function onVoiceAct(kind, ing) {
    var v = state.voice;
    if (!v || !v.result || v.scope !== 'child') return;
    if (kind === 'temp') { saveTempFromInput(); return; }
    if (kind === 'med') {
      var ts = v.result.medTime ? resolveMedTime(v.result.medTime) : new Date();
      addMed(ing, ts, '');
      state.voice = null;
      render();
      toast(MED[ing].name + '을 ' + hmOf(ts) + '에 먹인 것으로 기록했어요');
      return;
    }
    if (kind === 'check') { saveChildCheck(); }
  }

  /* ───────────── 동작: 요약표 도구 ───────────── */

  function copySummary() {
    var text = buildSummaryText(state.summaryScope);
    copyText(text).then(function () { toast('요약 내용을 복사했어요. 메시지에 붙여 넣어 보세요'); });
  }
  function copyUrl() {
    var url = location.href.split('#')[0];
    copyText(url).then(function () { toast('주소를 복사했어요'); });
  }
  // 상단 [설치] 버튼: 브라우저가 설치 팝업을 지원하면(deferredPrompt) 모달 없이
  // 곧바로 기본 설치 팝업을 띄우고, 지원하지 않을 때만 단계별 안내 모달을 연다.
  function onInstallTap() {
    if (deferredPrompt) {
      var p = deferredPrompt;
      deferredPrompt = null;
      try {
        p.prompt();
        if (p.userChoice && p.userChoice.then) {
          p.userChoice.then(function (choice) {
            if (choice && choice.outcome === 'accepted') toast('홈 화면에 추가했어요');
          }, function () { /* ignore */ });
        }
      } catch (e) { /* ignore */ }
      return;
    }
    state.modal = { type: 'install' };
    render();
  }

  function doInstall() {
    if (!deferredPrompt) { state.modal = { type: 'install' }; render(); return; }
    var p = deferredPrompt;
    deferredPrompt = null;
    try {
      p.prompt();
      if (p.userChoice && p.userChoice.then) {
        p.userChoice.then(function (choice) {
          if (choice && choice.outcome === 'accepted') toast('홈 화면에 추가했어요');
          state.modal = null;
          render();
        });
      }
    } catch (e) { /* ignore */ }
  }

  /* ───────────── 이벤트 ───────────── */

  function handleAction(action, el) {
    var d = el.dataset;
    switch (action) {
      case 'guide': openOnboarding(); break;
      case 'install': onInstallTap(); break;
      case 'localInfo': state.modal = { type: 'localInfo' }; render(); break;
      case 'feedback': openFeedback(); break;
      case 'fbPick': {
        var fbm = state.modal;
        if (!fbm || fbm.type !== 'feedback' || fbm.done || fbm.sending) break;
        var fbKey = d.fb === 'screen' ? 'screen' : 'rating';
        fbm[fbKey] = fbm[fbKey] === d.val ? '' : d.val;
        fbm.error = '';
        renderModal();
        break;
      }
      case 'fbSend': sendFeedback(); break;
      case 'modalClose': closeModal(); break;
      case 'confirmOk': confirmOk(); break;
      case 'switchAdult': setView('adult'); break;
      case 'switchChild': setView('child'); break;
      case 'editMemo':
        state.modal = { type: 'memo', draft: { meds: state.adult.memo.meds || '', allergy: state.adult.memo.allergy || '' } };
        render();
        break;
      case 'saveMemo': saveMemo(); break;
      case 'editChildInfo':
        state.modal = {
          type: 'childInfo',
          draft: {
            name: state.child.profile.name || '우리 아이',
            age: String(state.child.profile.age == null ? '' : state.child.profile.age),
            weight: String(state.child.profile.weight == null ? '' : state.child.profile.weight),
            allergy: state.child.profile.allergy || ''
          }
        };
        render();
        break;
      case 'saveChildInfo': saveChildInfo(); break;
      case 'adultTab':
        if (state.voice && state.voice.status === 'listening') stopVoice(true, false);
        state.ui.adultTab = d.tab === 'post' ? 'post' : 'pre';
        saveUi();
        render();
        break;
      case 'toggleAdultMore':
        state.ui.adultMore = !state.ui.adultMore;
        saveUi();
        render();
        break;
      case 'toggleChildMore':
        state.ui.childMore = !state.ui.childMore;
        saveUi();
        render();
        break;
      case 'toggleSleep': {
        var f1 = state.form.adultPre;
        f1.sleep = f1.sleep === d.key ? null : d.key;
        render();
        break;
      }
      case 'toggleCond': {
        var f2 = d.form === 'post' ? state.form.adultPost : state.form.adultPre;
        f2.cond = f2.cond === d.key ? null : d.key;
        render();
        break;
      }
      case 'toggleAdultSym': {
        var f3 = d.form === 'post' ? state.form.adultPost : state.form.adultPre;
        toggleSet(f3.symptoms, d.sym);
        render();
        break;
      }
      case 'toggleChildChip':
        toggleSet(state.form.child.symptoms, d.sym);
        render();
        break;
      case 'saveAdultState': saveAdultState(); break;
      case 'saveAdultPost': saveAdultPost(); break;
      case 'saveChildCheck': saveChildCheck(); break;
      case 'tempMinus': stepTemp(-0.1); break;
      case 'tempPlus': stepTemp(0.1); break;
      case 'saveTemp': saveTempFromInput(); break;
      case 'askResetTemp': askResetTemp(); break;
      case 'tpQuick': tpQuick(d.tp, parseInt(d.mins, 10) || 0); break;
      case 'tpAmpm': tpSetAmpm(d.tp, d.ampm === 'pm' ? 'pm' : 'am'); break;
      case 'tpHour': tpStepHour(d.tp, parseInt(d.dir, 10) < 0 ? -1 : 1); break;
      case 'tpMin': tpStepMin(d.tp, parseInt(d.dir, 10) < 0 ? -1 : 1); break;
      case 'medNow': addMedNow(d.ing); break;
      case 'medLog': openMedLog(d.ing); break;
      case 'saveMedLog': saveMedLog(); break;
      case 'medHistDel': askDeleteMed(d.id); break;
      case 'clearNote': {
        var sc = d.scope;
        if (sc === 'adultPre') state.form.adultPre.note = '';
        else if (sc === 'adultPost') state.form.adultPost.note = '';
        else if (sc === 'child') state.form.child.note = '';
        render();
        toast('메모를 비웠어요');
        break;
      }
      case 'voice': onVoiceTap(d.scope); break;
      case 'voiceStop': stopVoice(undefined, true); break;
      case 'voiceClear':
        if (state.voice && state.voice.scope === d.scope) { state.voice = null; render(); }
        break;
      case 'voiceKeyboard': toggleVoiceKb(d.scope); break;
      case 'voiceApplyKb': applyVoiceKb(d.scope); break;
      case 'voiceAct': onVoiceAct(d.kind, d.ing); break;
      case 'openCustom': state.modal = { type: 'custom', scope: d.scope === 'child' ? 'child' : 'adult', draft: '' }; render(); break;
      case 'saveCustom': saveCustom(); break;
      case 'openSummary': openSummary(d.scope); break;
      case 'closeSummary': closeSummary(); break;
      case 'sumCopy': copySummary(); break;
      case 'toggleSummaryAll': state.summaryExpanded = !state.summaryExpanded; render(); break;
      case 'sumDelete': askDeleteSummary(d.kind, d.id); break;
      case 'delAdultRecord': askDeleteAdult(d.id); break;
      case 'delChildEntry': askDeleteChild(d.kind, d.id); break;
      case 'onbSkip': finishOnboarding(); break;
      case 'onbNext': onbNext(); break;
      case 'doInstall': doInstall(); break;
      case 'copyUrl': copyUrl(); break;
      case 'inappClose': closeInappBanner(); break;
      case 'clearAll': askClearAll(); break;
    }
  }

  function onDocClick(e) {
    var t = e.target && e.target.closest ? e.target.closest('[data-action]') : null;
    if (!t) return;
    var action = t.dataset.action;
    if (!action) return;
    if (t.tagName === 'A') {
      // intent:// 링크는 기본 이동을 그대로 두고, 실패 시 안내 타이머만 건다.
      if (action === 'inappOpenChrome') onInappOpenChrome();
      else if (action === 'inappOpenSamsung') onInappOpenSamsung();
      return;
    }
    e.preventDefault();
    handleAction(action, t);
  }

  function onDocInput(e) {
    var t = e.target;
    if (!t || !t.dataset) return;
    var model = t.dataset.model;
    if (!model) return;
    if (model === 'fbText') {
      var fbm = state.modal && state.modal.type === 'feedback' ? state.modal : null;
      if (fbm) { fbm.text = t.value.slice(0, FEEDBACK_TEXT_MAX); if (fbm.error) fbm.error = ''; }
      var fbc = document.getElementById('fbCount');
      if (fbc) fbc.textContent = t.value.length + ' / ' + FEEDBACK_TEXT_MAX;
      return;
    }
    if (model === 'adultPreNote' || model === 'adultPostNote' || model === 'childNote') {
      var cnt = document.getElementById(t.id + 'Count');
      if (cnt) cnt.textContent = t.value.length + ' / 300';
    }
    switch (model) {
      case 'adultPreNote': state.form.adultPre.note = t.value; break;
      case 'adultPostNote': state.form.adultPost.note = t.value; break;
      case 'adultPostMedName': state.form.adultPost.medName = t.value; break;
      case 'adultPostMedTime': state.form.adultPost.medTime = t.value; break;
      case 'childNote': state.form.child.note = t.value; break;
      case 'childTemp': state.form.child.tempValue = t.value; break;
      case 'childTempTime': state.form.child.tempTime = t.value; break;
      case 'voiceKb': if (state.voice) state.voice.kbText = t.value; break;
      case 'memoMeds': if (state.modal && state.modal.draft) state.modal.draft.meds = t.value; break;
      case 'memoAllergy': if (state.modal && state.modal.draft) state.modal.draft.allergy = t.value; break;
      case 'ciName': if (state.modal && state.modal.draft) state.modal.draft.name = t.value; break;
      case 'ciAge': if (state.modal && state.modal.draft) state.modal.draft.age = t.value; break;
      case 'ciWeight': if (state.modal && state.modal.draft) state.modal.draft.weight = t.value; break;
      case 'ciAllergy': if (state.modal && state.modal.draft) state.modal.draft.allergy = t.value; break;
      case 'customInput': if (state.modal) state.modal.draft = t.value; break;
      case 'medLogTime': if (state.modal) state.modal.time = t.value; break;
      case 'medLogNote': if (state.modal) state.modal.note = t.value; break;
    }
  }

  function onDocChange(e) {
    var t = e.target;
    if (!t) return;
    if (t.id === 'onbDontShow' && state.modal && state.modal.type === 'onboarding') {
      state.onb.checked = !!t.checked;
    }
  }

  /* ───────────── 좌우 스와이프: 성인 ↔ 아동 전환 (v1.1.9 손끝 따라오기) ───────────── */

  // 손가락을 미는 동안 화면이 손끝을 부드럽게 따라오고, 놓으면 넘어가거나 제자리로 스프링백한다.
  // 세로 스크롤 · 입력칸/글상자 안의 커서 이동 · 모달/첫 안내/요약표가 열려 있을 때는 동작하지 않는다.
  var SWIPE_LOCK_PX = 10;       // 이만큼(px) 움직이면 가로/세로 축을 고정
  var SWIPE_DOMINANCE = 0.9;    // |dy| >= |dx| * 0.9 이면 세로 스크롤로 보고 건드리지 않음
  var SWIPE_MIN_X = 56;         // 천천히 밀 때 전환 기준(px)
  var SWIPE_FLICK_X = 32;       // 빠르게 튕길 때 전환 기준(px)
  var SWIPE_FLICK_MS = 260;     // 이 시간(ms) 안에 끝낸 손짓은 튕김으로 봄
  var SWIPE_FOLLOW = 0.85;      // 손가락을 따라오는 비율
  var SWIPE_MAX_OFFSET = 180;   // 따라오는 최대 이동(px)
  var SWIPE_RUBBER = 0.18;      // 갈 곳 없는 방향으로 당길 때 고무줄 저항
  var SWIPE_RUBBER_MAX = 28;    // 고무줄 최대 이동(px)
  var SWIPE_SPRING_MS = 240;    // 제자리로 돌아오는 시간(styles.css와 맞춤)
  var SWIPE_SLIDE_MS = 300;     // 새 화면이 밀려 들어오는 시간(styles.css와 맞춤)
  var swipe = null;
  var swipeLastAxis = null;
  var swipeSpringTimer = null;

  function prefersReducedMotion() {
    try {
      return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    } catch (e) { return false; }
  }

  function isSwipeBlockedTarget(el) {
    if (!el || !el.closest) return false;
    return !!el.closest('input, textarea, select, [contenteditable="true"]');
  }

  function activeViewEl(view) {
    var v = view || state.view;
    if (v === 'adult') return $('#viewAdult');
    if (v === 'child') return $('#viewChild');
    return null;
  }

  function cancelSpringCleanup() {
    if (swipeSpringTimer) { clearTimeout(swipeSpringTimer); swipeSpringTimer = null; }
  }

  function clearViewStyles(el) {
    if (!el) return;
    el.style.transition = '';
    el.style.transform = '';
    el.style.opacity = '';
  }

  // 손끝을 따라오는 동안의 위치·투명도(전환 효과는 끔)
  function applyDragStyles(el, offset) {
    el.style.transition = 'none';
    el.style.transform = 'translate3d(' + offset.toFixed(1) + 'px, 0, 0)';
    el.style.opacity = String(Math.max(0, 1 - Math.abs(offset) / 600));
  }

  // 기준을 못 넘겼거나 취소되면 제자리로 부드럽게 되돌린다.
  function springBackView(el) {
    if (!el) return;
    cancelSpringCleanup();
    if (prefersReducedMotion()) { clearViewStyles(el); return; }
    var sec = (SWIPE_SPRING_MS / 1000) + 's';
    el.style.transition = 'transform ' + sec + ' cubic-bezier(0.22, 1, 0.36, 1), opacity ' + sec + ' ease';
    el.style.transform = 'translate3d(0, 0, 0)';
    el.style.opacity = '1';
    swipeSpringTimer = setTimeout(function () {
      swipeSpringTimer = null;
      if (swipe && swipe.el === el) return;
      clearViewStyles(el);
    }, SWIPE_SPRING_MS + 40);
  }

  function onTouchStart(e) {
    swipe = null;
    swipeLastAxis = null;
    if (e.touches.length !== 1) return;
    if (state.view !== 'adult' && state.view !== 'child') return;
    if (state.modal) return;
    if (isSwipeBlockedTarget(e.target)) return;
    cancelSpringCleanup();
    clearViewStyles($('#viewAdult'));
    clearViewStyles($('#viewChild'));
    var t = e.touches[0];
    swipe = {
      x: t.clientX, y: t.clientY, t: e.timeStamp || Date.now(),
      axis: null, dragging: false, view: state.view, el: activeViewEl(state.view), offset: 0
    };
  }

  function onTouchMove(e) {
    var s = swipe;
    if (!s) return;
    if (state.view !== 'adult' && state.view !== 'child') { swipe = null; return; }
    if (state.modal) { swipe = null; if (s.dragging && s.el) springBackView(s.el); return; }
    var t = e.touches && e.touches[0];
    if (!t) return;
    var dx = t.clientX - s.x;
    var dy = t.clientY - s.y;
    if (!s.axis) {
      if (Math.abs(dx) <= SWIPE_LOCK_PX && Math.abs(dy) <= SWIPE_LOCK_PX) return;
      if (Math.abs(dy) >= Math.abs(dx) * SWIPE_DOMINANCE) { s.axis = 'y'; swipeLastAxis = 'y'; return; } // 세로 스크롤: 손대지 않음
      s.axis = 'x';
      swipeLastAxis = 'x';
      s.dragging = true;
    }
    if (s.axis !== 'x') return;
    var el = s.el;
    if (!el) return;
    var validDir = (s.view === 'adult' && dx < 0) || (s.view === 'child' && dx > 0);
    var offset;
    if (validDir) {
      offset = Math.max(-SWIPE_MAX_OFFSET, Math.min(SWIPE_MAX_OFFSET, dx * SWIPE_FOLLOW));
    } else {
      offset = Math.max(-SWIPE_RUBBER_MAX, Math.min(SWIPE_RUBBER_MAX, dx * SWIPE_RUBBER));
    }
    s.offset = offset;
    cancelSpringCleanup();
    applyDragStyles(el, offset);
  }

  function onTouchEnd(e) {
    var s = swipe;
    swipe = null;
    if (!s) return;
    if (!s.dragging || s.axis !== 'x' || !s.el) return;
    var t = e.changedTouches && e.changedTouches[0];
    if (!t) { springBackView(s.el); return; }
    if (state.view !== s.view || state.modal) { springBackView(s.el); return; }
    var dx = t.clientX - s.x;
    var dt = (e.timeStamp || Date.now()) - s.t;
    var validDir = (state.view === 'adult' && dx < 0) || (state.view === 'child' && dx > 0);
    var passed = validDir && (Math.abs(dx) >= SWIPE_MIN_X || (Math.abs(dx) >= SWIPE_FLICK_X && dt < SWIPE_FLICK_MS));
    if (passed) {
      var next = state.view === 'adult' ? 'child' : 'adult';
      clearViewStyles(s.el);
      setView(next);
    } else {
      springBackView(s.el);
    }
  }

  function onTouchCancel() {
    var s = swipe;
    swipe = null;
    if (s && s.axis === 'x' && s.el) springBackView(s.el);
  }

  function onKeydown(e) {
    if (e.key === 'Escape' && state.modal) {
      if (state.modal.type === 'onboarding') return;
      if (state.modal.type === 'confirm' && state.modal.onOk && state.modal.danger) {
        // 실수로 넘어가지 않게 danger 확인은 Esc로 닫지 않고 취소만 한다
        state.modal = null;
        render();
        return;
      }
      closeModal();
    }
  }

  function registerSW() {
    if (!('serviceWorker' in navigator)) return;
    var ok = location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1';
    if (!ok) return;
    window.addEventListener('load', function () {
      try { navigator.serviceWorker.register('./sw.js').catch(function () { /* ignore */ }); } catch (e) { /* ignore */ }
    });
  }

  /* ───────────── 초기화 ───────────── */

  function init() {
    loadState();
    // 뒤로가기로 닫을 때의 동작 — 가장 위에 열린 레이어부터 순서대로
    BackNav.register('child', function () { setView('adult'); });
    BackNav.register('post', function () {
      if (state.voice && state.voice.status === 'listening') stopVoice(true, false);
      state.ui.adultTab = 'pre';
      saveUi();
      render();
    });
    BackNav.register('summary', function () { closeSummary(); });
    BackNav.register('modal', function () {
      if (state.modal && state.modal.type === 'onboarding') { finishOnboarding(); return; }
      closeModal();
    });
    document.addEventListener('click', onDocClick);
    document.addEventListener('input', onDocInput);
    document.addEventListener('change', onDocChange);
    document.addEventListener('keydown', onKeydown);
    var mainEl = $('#appMain');
    if (mainEl) {
      mainEl.addEventListener('touchstart', onTouchStart, { passive: true });
      mainEl.addEventListener('touchmove', onTouchMove, { passive: true });
      mainEl.addEventListener('touchend', onTouchEnd, { passive: true });
      mainEl.addEventListener('touchcancel', onTouchCancel, { passive: true });
    }
    window.addEventListener('beforeinstallprompt', function (e) {
      e.preventDefault();
      deferredPrompt = e;
    });
    window.addEventListener('appinstalled', function () {
      deferredPrompt = null;
      toast('홈 화면에 추가했어요');
    });
    document.addEventListener('visibilitychange', function () {
      if (document.visibilityState !== 'visible' && inappOpenTimer) {
        clearTimeout(inappOpenTimer);
        inappOpenTimer = null;
      }
    });
    if (!state.ui.onboardingDone) {
      state.onb = { index: 0, checked: false };
      state.modal = { type: 'onboarding' };
    }
    document.title = APP_TITLE;
    render();
    registerSW();
  }

  // 테스트·점검용 노출 (앱 동작에는 쓰지 않음)
  window.HaruAnbu = {
    version: '1.1.25',
    feedbackForm: FEEDBACK_FORM,
    appendNote: appendNote,
    parseKoreanNote: parseKoreanNote,
    mergeSpoken: mergeSpoken,
    getSwipeState: function () {
      return swipe
        ? { axis: swipe.axis, dragging: swipe.dragging, offset: swipe.offset, view: swipe.view, lastAxis: swipeLastAxis }
        : { axis: null, dragging: false, offset: 0, view: state.view, lastAxis: swipeLastAxis };
    },
    buildSummaryText: function (scope) { return buildSummaryText(scope); },
    storageKeys: STORAGE_KEYS
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
