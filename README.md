# 온-이음 On-ieum

> 온기를 잇고, 온 사람을 잇는 집

🔗 **공개 주소:** https://kate-young2026.github.io/on-ieum/

뉴스·수업·일·서재·가족이 함께 사는 **3층짜리 AI 워크스페이스**의 디자인 초안입니다.

## 이름의 뜻

| 조각 | 뜻 |
|---|---|
| **온** | 소리로는 온기(溫), 순우리말로는 '온 가족·온 세상'의 **모두** — 따뜻하고, 누구나 함께하는 집 |
| **-** | 붙임표. 예전 국어 문장부호 규정에서 '이음표'에 속했던 부호 — 이름 가운데의 **잇는 실** |
| **이음** | 잇다 → 이음. 뉴스와 수업, 일과 가족, AI와 사람, PC와 휴대폰을 끊김 없이 잇는 자리 |

영문 표기 *On*은 '켜다'이기도 합니다 — 매일 08:20, 뉴스 라운지에 불이 켜지는 집.
3층 서재와 루프탑은 **다락**, 집의 다짐은 **느루**(한꺼번에 몰아치지 않고 오래도록)입니다.

## 집의 구조

- **3층 · 다락** 서재(작품·독서·여행 지도) · 루프탑 수영장 · 캠핑 데크
- **2층** 교실(성취기준 MCP 연계) · 방탈출 · 작업실
- **1층** 거실·응접실(수납장 런처) · 뉴스 라운지 · 가족방(공개판은 예시 데이터) · 앞마당

## 디자인 원칙

- 로고의 붙임표(-)를 따뜻한 실로 그리고, 사이트의 모든 연결선은 그 실에서 나옵니다.
- 방을 열면 **이어지는 방**이 함께 표시되고, 실로 감싼 듯 강조됩니다.
- 색: 종이 같은 아이보리 바탕, 온기를 뜻하는 장작불색(ember)을 브랜드 색으로, 층마다 하나의 색.
- 글꼴: Gowun Batang(제목) · Noto Sans KR(본문) · JetBrains Mono(코드). 낮/밤 테마 지원.

## 페이지 (v0.6)

| 주소 | 하는 일 |
|---|---|
| [`/`](https://kate-young2026.github.io/on-ieum/) | v0.4: 아이소메트릭 집 디자인에 v0.3 내용(방 10곳 설명·이어지는 방·방 바로가기, 이름의 뜻, 뉴스 라운지 10, 계획·로드맵, 수납장)을 그대로 담음 |
| [`/v03.html`](https://kate-young2026.github.io/on-ieum/v03.html) | v0.3 기획 사이트: 우주선 집 · 타임캡슐 수납장 |
| [`/dashboard.html`](https://kate-young2026.github.io/on-ieum/dashboard.html) | 기획 대시보드 (숫자는 `data/plan.json`에서 계산) |
| [`/rooms/coding.html`](https://kate-young2026.github.io/on-ieum/rooms/coding.html) | 작업실 코딩방: 입찰공고·연구원동정·보도자료·언론기고·FOCUS·전망·현안·세미나 프로그램·메인비주얼 텍스트 → HTML, 미리보기, 유형 추가 |
| [`/rooms/classroom.html`](https://kate-young2026.github.io/on-ieum/rooms/classroom.html) | 교실: 초등 620·중등 3,838 성취기준 → 설명·지표 → 학습목표 → 학습지·활동지·게임·프로젝트 초안. **단원 찾기**: 낱말·과목·학년·코드로 단원과 그 단원의 성취기준 찾기 (`?find=광합성`으로 바로 열기) |
| [`/rooms/escape.html`](https://kate-young2026.github.io/on-ieum/rooms/escape.html) | 방탈출: 문제를 풀어야 열리는 문. 예시 방 3개(국어 「잠긴 이야기 도서관」, 수학 「곱셈 금고를 열어라」·「분수 실험실 탈출」 — 수학은 도전할 때마다 새 문제), 방 꾸미기(성취기준 검색·AI 문제 만들기), 학생용 링크·HTML 파일·교사용 정답지로 내보내기. 교실에서 성취기준을 고르고 '방탈출로'를 누르면 그 성취기준으로 새 방(`?std=6수01-08`) |
| [`/rooms/locker.html`](https://kate-young2026.github.io/on-ieum/rooms/locker.html) | 교실 사물함: 2027 수능 국어 45문항 사물함 · OMR 풀이·채점 · 정답 사물함 · 성취기준 매칭 |
| [`/rooms/portfolio.html`](https://kate-young2026.github.io/on-ieum/rooms/portfolio.html) | 서재 포트폴리오: 2025년 8월 이후 메인비주얼 작업 카드 |
| [`/rooms/album.html`](https://kate-young2026.github.io/on-ieum/rooms/album.html) | 가족방 앨범북 (비밀번호 잠금): ① 사진 DB에 사진 등록(찍은 날짜 자동) → ② 고른 사진만으로 앨범 만들기(성장앨범·가족앨범·여행·기념일·학교생활, 제목·날짜·내용, 표지·순서) → ③ 책처럼 넘겨 보기·21cm 정사각 인쇄/PDF. **디자인 템플릿 5종**(클래식·매거진·폴라로이드 콜라주·촘촘한 그리드·성장 타임라인)을 사진 장수에 맞춰 추천하고, 그림으로 만든 예시 사진 20·30·50·100장으로 **디자인 샘플 5권**을 넘겨 볼 수 있습니다. **사진은 저장소에 올리지 않고 그 기기 브라우저(IndexedDB)에만 저장**하며, 다른 기기로는 백업 파일로 옮깁니다. 비밀번호는 화면을 가리는 용도일 뿐 공개 저장소를 지키는 장치가 아니므로 가족 사진을 저장소에 커밋하지 않습니다. **가족 방 펼침메뉴**의 방 이름과 영상은 저장소 밖 보관함(Supabase Storage `onieum-family`)에 두고, 받은 가족 주소(`album.html#family=…`)로 열었을 때만 보입니다 |
| [`/rooms/living.html`](https://kate-young2026.github.io/on-ieum/rooms/living.html) | 거실 · 오늘 화면: 처리할 일·승인 대기·30일 안 일정 숫자, 꼭 할 일 3개, 승인함(문항 초안 확정·작품 공개 승인), 가족 메모판, 아침 브리핑, 오늘 시간표(잠금 연 창에서만), 수납장 서랍, 저장 창구(모든 방 기록 · 전체 백업/복원 · 휴대폰으로 보내기), 휴대폰 설치 |
| [`/rooms/assess.html`](https://kate-young2026.github.io/on-ieum/rooms/assess.html) | 평가실: 성취기준 → 서술형·논술형 문항 · 채점 기준표 · 예시 답안 틀([초안] → 선생님 확정, 인쇄·AI 다듬기 프롬프트) · 2028 수능 국어 작전 보드(2027-11-18 D-day, 모의고사 일정, 중학 국어 → 공통국어 → 화법과 언어·독서와 작문·문학 성취기준 체크) |
| [`/rooms/writing.html`](https://kate-young2026.github.io/on-ieum/rooms/writing.html) | 글방: 보고서 영문 변환(용어집 고정 지시문 → AI 번역 → 용어·숫자 검수, 용어집 CSV) · 설명글 요약(1문장·3문장·100자 추출 요약) |
| [`/rooms/library.html`](https://kate-young2026.github.io/on-ieum/rooms/library.html) | 서재 독서와 여행: 독서감상 노트(별점·태그·월별 그래프·마크다운) · 작품 카드 → 공개 후보 HTML · 세계지도 여행 코스(10개 나라, 주제·일수 → 코스, 회화 10문장, 예산 제안) |
| [`/rooms/timetable.html`](https://kate-young2026.github.io/on-ieum/rooms/timetable.html) | 가족 시간표 (비밀번호 잠금): 입력 폼 → 칸을 눌러 고치는 주간 시간표(등교·수업 빗금·점심·방과 후, 여러 칸·여러 요일 일정, 글자·칸 색) · 인쇄/PDF · PNG · 백업 · 모두 비는 시간. 이름·일정은 그 기기 브라우저에만 |
| [`/rooms/play.html`](https://kate-young2026.github.io/on-ieum/rooms/play.html) | 관심사 놀이 방(예시 3방): 공룡 크기 비교·도감 · 달 모양 기록장·별자리 그리기 · 동물 카드 덧셈·카드북 |
| [`/rooms/attic.html`](https://kate-young2026.github.io/on-ieum/rooms/attic.html) | 다락과 앞마당: 집중 타이머(25/5) · 저녁 회고(성과·내일로 미루기·한 줄 일기) · 주간 회고 |

### 휴대폰에서도 같은 집
- `manifest.webmanifest` + `sw.js`(서비스 워커): 휴대폰·PC 홈 화면에 앱처럼 설치하고, 한 번 연 방은 인터넷 없이도 열려요. 뉴스·계획 데이터는 새로 받고, 안 되면 저장본을 보여 줘요.
- 기록은 각 기기 브라우저에 있어요. 거실의 **저장 창구**에서 전체 백업 → 다른 기기에서 불러오기로 같은 집을 열어요(앨범 사진·비밀번호는 넣지 않음). 실시간 동기화는 서비스·계정을 정한 뒤 저장 창구(`js/store.js`)에 붙일 예정이에요.

### 뉴스 라운지 (실제 동작)
- `.github/workflows/news.yml`이 매일 새벽(00:07~07:37 KST, 아래 예약 실행 참고) `scripts/news/collect.mjs`를 돌려 공개 RSS 21곳(`data/news/feeds.json`: OpenAI·Anthropic·Google DeepMind·Google AI·Hugging Face·NVIDIA 공식 발표, AI타임스·인공지능신문·TechCrunch·ZDNet·전자신문·블로터·디지털투데이, 에듀프레스·교육플러스·에듀인뉴스, 한국교육신문, 구글 뉴스 검색 4개)을 읽습니다. 설명문이 있는 언론사 RSS가 먼저입니다.
- 제외 키워드(IPO·상장·주가·권력지도·CISO·실적 등, `feeds.json`의 `exclude`로 추가) → 분류(AI 출시 · AI · IT · EDU · 교육정책; 벤치마크·대시보드·보안 사고 기사는 '출시'에서 제외) → **교육 관련성 점수**(교육·학교·교사·수업 등 낱말, AI·IT 칸에서 크게 반영) → 중복 제거 → 설명문이 없는 후보는 원문 페이지의 요약 문구(`og:description`)를 읽어 채움(구글 뉴스 링크는 실제 기사 주소로 바꿔서) → 분야별 몫으로 상위 10 → 3줄 요약 → `data/news/today.json`, `archive/날짜.json`, AI 모델 출시 기록 `releases.json`(최근 20건). 원문 본문은 저장하지 않습니다.
- 3줄 요약: 저장소 비밀값 `ANTHROPIC_API_KEY`가 있으면 Claude가, 없으면 설명문(또는 원문 요약 문구) 앞 세 문장으로 씁니다.
- 알림: [ntfy](https://ntfy.sh) 예약 전달로 **08:20 KST**에 도착. ntfy 공개 주제는 이름만 알면 누구나 구독·발송할 수 있어서 **주제 이름을 공개 저장소·페이지에 적지 않습니다.** 저장소 Settings → Secrets and variables → Actions에 `NTFY_TOPIC`(추측할 수 없는 긴 이름, 필수)을 넣고 ntfy 앱에서 그 주제를 구독하세요. ntfy 계정의 예약 주제를 쓰면 `NTFY_TOKEN`(접근 토큰)도 넣으면 됩니다. `NTFY_TOPIC`이 없으면 알림은 보내지 않습니다. (예전에 공개됐던 주제는 저장소 기록에 남아 있으니 구독을 끊으세요.)
- 예약 실행: GitHub 예약 실행이 몇 시간씩 늦는 날이 있어(11/26·27 모두 06:07 예약이 12:30쯤 실행) 00:07 · 02:07 · 04:07 · 06:07 · 07:37 KST에 여러 번 걸어 둡니다. 그날 처음 돈 실행이 08:20 알림을 예약하고 `data/news/notified.json`에 적어 두며, 나중 실행은 뉴스만 새로 고칩니다. 손으로 보내 보려면 Actions → 뉴스 라운지 → Run workflow → `now`.
- 교실로 보내기: 기사 카드의 '교실로 보내기'를 누르면 교실(`rooms/classroom.html?news=…`)이 열려 기사 낱말로 맞는 단원을 찾고, 성취기준을 고르면 학습지에 그 기사(제목·출처·요약)와 학년군에 맞는 생각 질문 3개가 읽기 자료로 들어갑니다. 기사 정보는 주소에만 담기고 어디에도 저장·전송되지 않습니다.
- 음성 듣기: [`listen.html`](https://kate-young2026.github.io/on-ieum/listen.html)이 오늘의 뉴스를 휴대폰·PC에 들어 있는 한국어 음성(브라우저 음성 합성)으로 읽어 줍니다. 분야 골라 듣기, 이전·다음 기사, 빠르기 조절. 08:20 알림의 '🔊 음성으로 듣기' 버튼과 뉴스 라운지의 '음성으로 듣기' 버튼이 이 페이지를 엽니다. 키·서버가 필요 없고 음성 데이터는 어디로도 보내지 않습니다.
- 바로 돌려 보기: Actions → 뉴스 라운지 → Run workflow (알림 now/0820/none).

### 쓰는 법 요약
- **코딩방**: 공통 표기 `**굵게**` `__밑줄__` `[[주황:글]]` `[[파랑:글]]` `[글](주소)` `!이미지 경로`, 유형별 표기는 화면 위 안내. 미리보기는 KDI 홈페이지 CSS를 주소로 자동 연결(게시물: `/res/css/style.css` + `editor-template`, 메인비주얼: `/res/css/main.css`) — 파일은 복사하지 않음.
- **교실**: '과목별'은 학교급 → 과목 → 학년군 → 성취기준. '단원 찾기'는 낱말(예: 힘과 우리 생활, 분수의 덧셈, 4과01)과 학교급·학년·과목으로 단원을 찾고, 단원을 누르면 성취기준 전체와 'AI에게 단원 설계 맡기기', 성취기준을 누르면 수업 설계로 이어집니다. 학습목표를 고치면 초안이 바로 바뀌고, 인쇄·HTML 저장, "AI에게 맡기기"로 프롬프트 복사.
- **방탈출**: 문(객관식 번호·숫자 다이얼·낱말 자물쇠·자동 수학 문제)을 열 때마다 열쇠 조각을 얻고, 마지막 문에서 섞인 조각을 순서대로 맞추면 탈출. 힌트는 +30초, 별 3개 기록. 학생용 링크(`#play=…`)와 HTML 파일에는 정답 대신 해시만 들어가요.
- **사물함**: 문제 본문은 싣지 않음(평가원 공식 문제지 링크 또는 내 PC의 PDF 열기). 정답·배점은 평가원 정답표(홀수형·짝수형) 반영, 문제지 형을 고르면 그에 맞게 채점.
- **포트폴리오**: 메인비주얼 HTML 붙여 넣기(이미지 이름에서 vs_no를 찾아 CMS 미리보기 링크 생성), vs_no 번호로 추가, JSON·CSV 가져오기. 카드를 누르면 PC/모바일 미리보기.
- 모든 입력은 각자의 브라우저에만 저장돼요(내보내기/가져오기 지원).

## 개발

빌드 없이 정적 파일로 동작합니다. 데이터 파일을 불러오므로 로컬에서는 간단한 서버로 여세요.

```bash
python3 -m http.server 8000
```

```bash
for t in tests/*.cjs; do node "$t"; done
```

성취기준 데이터 다시 만들기(두 MCP 저장소를 받아 둔 경로를 넘김). 데이터를 바꾸면 단원 찾기 색인도 다시 만드세요:

```bash
node scripts/build-standards.mjs ../korean-elementary-learning-map-mcp ../korean-secondary-learning-map-mcp
node scripts/build-search-index.mjs   # data/standards/search.json
```

## 성취기준 MCP 서버

교실의 단원 찾기와 같은 검색을 Claude 같은 AI 도우미가 도구로 쓰게 하는 서버입니다(`mcp/server.mjs`, Node 18 이상, 설치할 것 없음).
도구: `find_unit`(단원 찾기) · `search_standards`(성취기준 찾기) · `get_standard`(지표·평가 질문까지 자세히) · `list_subjects`(과목 목록).
연결 방법은 [mcp/README.md](mcp/README.md)를 보세요.

데이터 출처와 원칙은 [NOTICE.md](NOTICE.md)를 보세요. 설계는 「개인 AI 워크스페이스 구축 가이드」(2026)의 10단계 구조를 따릅니다.

## PC ↔ 휴대폰 동기화 (Supabase)

- 표 만들기: `supabase/schema.sql`을 Supabase SQL Editor에서 실행 (방마다 한 줄, 본인 기록만 읽고 쓰는 RLS).
- 연결: `js/sync-config.js`에 Project URL과 **anon public 키**만 둔다. service_role 키는 절대 넣지 않는다.
- 로그인: 거실 → "PC ↔ 휴대폰 동기화"에서 이메일 로그인 링크. 같은 이메일로 로그인한 기기끼리 같은 기록을 쓴다.
- 맞추는 규칙: 한쪽만 바뀌었으면 그쪽을 따르고, 둘 다 바뀌었으면 이 기기 것을 올리고 다른 쪽은 `onieum-sync-conflicts`에 보관.
- 앨범 사진·잠금 키는 올리지 않는다. 가족 방(거실·시간표·놀이)은 거실에서 끌 수 있다.
- supabase-js 2.120.0 UMD는 `js/vendor/`에 함께 둔다(MIT).
