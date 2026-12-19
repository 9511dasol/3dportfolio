import type { CaseStudy } from "./types";

// 내용 출처: 포트폴리오 PDF(한다솔_포트폴리오) 해당 프로젝트 페이지
const aiot21Stock: CaseStudy = {
  id: "aiot21-stock",
  title: "AIOT21 Stock",
  category: "AI 주식 리서치",
  summary:
    "LangGraph 멀티 에이전트가 시세 · 뉴스 · 리포트 근거로 종목별 BUY / WATCH / AVOID 판단을 실시간 스트리밍하는 주식 리서치 서비스",
  period: "2026.04 – 2026.12",
  team: "팀 2명 · 중도 합류",
  role: "프론트엔드 재기획 · 리팩터링 · 보안 · AI 판단 그래프 공동 설계",
  links: [
    { label: "서비스 보기", href: "https://www.aiot21.com/stock", kind: "service" },
  ],
  metrics: [
    {
      value: "328",
      unit: "파일",
      label: "프론트엔드 전담",
      note: "TypeScript **약 3만 줄** · 화면 재기획 · 리팩터링",
    },
    {
      value: "193",
      unit: "건",
      label: "node:test 단위 테스트",
      note: "**22개 파일** · 인증 · 모델",
    },
    {
      value: "48.5",
      unit: "초",
      label: "LLM 호출 1회 최악 소요",
      note: "**48.5초 < 소프트 예산 54초** · 기동 시 불변식 검증",
    },
    {
      value: "15",
      unit: "노드",
      label: "LangGraph 판단 그래프",
      note: "하이브리드 RAG · 인용 검증 루프 · **공동 설계**",
    },
  ],
  star: {
    situation:
      "개인 투자자는 종목 하나를 판단하려고 시세 · 뉴스 · 증권사 리포트를 여러 곳에서 찾아 읽어야 하고, 범용 챗봇의 답변은 근거가 불분명해 투자 판단에 그대로 쓰기 어려움.",
    problem:
      "에이전트 **LLM 4회 호출**과 검색 · 재시도 루프가 겹치면 응답 시간이 끝없이 늘어남(LLM 호출 1회가 **44초 만에 504**로 실패한 사례). 존재하지 않는 근거를 인용하는 환각, 프록시 구간의 SSE 끊김, 같은 종목 반복 요청의 비용 문제.",
    action:
      "**LangGraph 15노드** 그래프를 PM 겸 풀스택 개발자와 공동 설계 — pgvector + pg_trgm 하이브리드 검색(RRF), 문서 부족 시 질의 재작성 루프, 3인 에이전트 병렬 fan-out → 의사결정 → 인용 검증(1회 재시도 → 규칙 기반 폴백). **소프트 54초 / 하드 90초** 실행 예산, TTL · 기사 지문 2계층 캐시. Next.js BFF로 API 키를 서버에만 두고 **SSE 4단계 스트리밍 UI** 구현.",
    result:
      "예산을 넘어도 **에러 대신 판단을 반환**(LLM 호출 1회 최악 소요 48.5초 < 소프트 예산 54초, 기동 시 불변식 검증). 기사가 그대로면 **LLM 0회**로 응답. 프론트엔드 **328파일 · 약 3만 줄**을 전담해 재기획 · 리팩터링하고 테스트 **22파일 · 193건**으로 검증. 시장 · 스크리너 · 차트 · 관심종목 · 관리자 콘솔 제공.",
  },
  contributions: {
    mine: [
      "중도 합류 후 프론트엔드 **328파일 · 약 3만 줄**을 전담해 화면 재기획 · 리팩터링",
      "LangGraph 15노드 AI 판단 그래프를 **PM 겸 풀스택 개발자와 공동 설계**",
      "fetch POST + ReadableStream 기반 **SSE 4단계 스트리밍 UI** — 깨진 프레임만 버리고 계속 진행",
      "lightweight-charts 종목 차트 — 캔들/라인 · MA20/60 · 볼린저밴드 · 거래량 pane · 골든/데드크로스 마커",
      "한글 IME · 초성 검색을 지원하는 **⌘K 검색 팔레트**",
      "dnd-kit 관심종목 대시보드 — 드래그 정렬 · 일괄 AI 판단 · 로그인 시 목록 승계",
      "Next.js BFF(**Route Handler 10개** · BFF 9 · 인증 1)와 인증 / 권한 · 레이트리밋 · 감사 로그 설계",
    ],
    team: [
      "PM 겸 풀스택 개발자 — 서비스 기획 · FastAPI 백엔드(판단 그래프 설계는 공동), 저는 Next.js BFF로 연동",
    ],
  },
  deepDives: [
    {
      title: "LangGraph 15노드 AI 투자 판단 그래프 · 공동 설계",
      body:
        "선형 파이프라인(LLM 4회)으로는 재검색 · 인용 재검증 루프를 표현하기 어렵고, 응답 시간 상한이 프론트 타임아웃(5분)뿐이었습니다. PM 겸 풀스택 개발자와 함께 **LangGraph 15노드** 그래프로 다시 설계했습니다.\n\n시세 수집 뒤 **TTL 600초 캐시**와 **기사 지문 비교**로 기사가 그대로면 LLM 0회로 응답합니다. 관련 문서가 2개 미만이면 질의를 재작성해 재검색(최대 2회)하고, journalist · economist · analyst 3인 에이전트가 병렬로 의견을 낸 뒤 decide → verify로 인용을 검증합니다.",
      steps: [
        "collect_price · 시세",
        "check_cache · TTL 600초",
        "collect_context · 뉴스 · 리포트",
        "check_fingerprint · 기사 지문",
        "retrieve · pgvector + pg_trgm",
        "grade_documents",
        "journalist · economist · analyst",
        "decide",
        "verify",
        "store_result",
      ],
      points: [
        "**하이브리드 RAG** — 벡터 코사인 + 트라이그램 유사도를 RRF로 순위 결합, 한쪽 검색기의 맹점 보완",
        "**인용 검증 루프** — verify가 존재하지 않는 근거(D번호)를 잡아 1회 재시도, 실패 시 규칙 기반 폴백(force_fallback)",
        "**무한 대기 없는 그래프** — 소프트 54초를 넘으면 재작성 · 재시도 중단, 하드 90초 → 규칙 기반 판단. LLM 1회 최악 소요가 소프트 예산을 넘는 설정은 기동 거부",
        "**LLM 교체 격리** — SDK import를 한 파일로 제한, 프로바이더 3회 교체에도 에이전트 코드 무수정",
        "에이전트 병렬 fan-out 결과는 operator.add로 병합",
      ],
    },
    {
      title: "SSE 4단계 스트리밍 UI",
      body:
        "판단 과정을 **4단계로 나눠 스트리밍**합니다. EventSource 대신 **fetch POST + ReadableStream**으로 SSE를 받고, 깨진 프레임만 버리고 나머지는 계속 처리합니다.\n\n에디토리얼 / 콘솔 2뷰가 **AI 드로어 하나를 공유**해 스트림을 1개만 유지합니다.",
      steps: [
        "주가",
        "뉴스 · 리포트",
        "에이전트 의견(완료 순)",
        "최종 판단",
      ],
      points: [
        "stage0 실패 처리까지 포함한 **SSE 4단계 스트리밍 계약**",
        "10초 keep-alive로 프록시 구간 SSE 끊김 방지",
      ],
    },
    {
      title: "⌘K 검색 팔레트",
      body:
        "종목명 검색에서 **한글 IME 입력에 대응**하고, ㅅㅅ → 삼성처럼 **초성 검색**을 지원합니다. 접두어로 검색 범위를 지정할 수 있습니다.",
      points: [
        "접두어(> : @)로 범위 지정",
        "완전일치 · 접두 · 부분 등급 안에서 **시가총액순** 정렬",
      ],
    },
    {
      title: "관심종목 대시보드",
      body:
        "dnd-kit으로 **드래그 정렬**(키보드 접근성 포함)을 구현했습니다. 정렬은 드래그 즉시 화면에 반영하고, 저장이 실패하면 이전 순서로 롤백합니다. 관심종목 여러 개를 한 번에 AI로 판단할 수 있습니다.",
      points: [
        "드래그 정렬 낙관적 반영 · 실패 시 롤백",
        "일괄 AI 판단 — **동시 3스트림 · 최대 10종목**",
        "익명 목록을 로그인 시 계정으로 승계",
      ],
    },
    {
      title: "feature 경계 아키텍처 · 종목 차트",
      body:
        "features/<domain>마다 공개 **index.ts**와 서버 전용 **server.ts**를 분리해 기능 간 교차 import를 **0건**으로 유지했습니다. 장중 60초 · 장외 900초 fetch 캐시로 force-dynamic 없이 시세를 갱신합니다.\n\n종목 차트는 lightweight-charts로 캔들/라인 · MA20/60 · 볼린저밴드 · 거래량 pane · 골든/데드크로스 마커 · 휠/핀치 줌을 구현했습니다. 라이브러리에 없는 볼린저 ‘띠’는 **AreaSeries 2개를 겹쳐** 표현하고, 색은 CSS 변수로 테마와 연동했습니다.",
      points: [
        "교차 import **0건** — 공개 index.ts · 서버 전용 server.ts",
        "fetch 캐시 장중 60초 · 장외 900초로 force-dynamic 회피",
        "볼린저 띠 = AreaSeries 2개 · 색은 CSS 변수로 테마 연동",
      ],
    },
    {
      title: "보안 설계 · BFF 키 격리와 인증 / 권한",
      body:
        "브라우저는 FastAPI 주소를 모릅니다. Next.js 서버(BFF)가 용도별 API 키 헤더를 붙여 대신 호출하고, Route Handler는 **10개**(BFF 9 · 인증 1)입니다. 비밀번호 저장 · 경로 보호 · 남용 방지 · 감사 로그까지 서버에서 처리합니다.",
      steps: ["브라우저", "Next.js BFF · 용도별 API 키", "FastAPI"],
      points: [
        "**비밀번호 저장** — scrypt(N=65536) + timingSafeEqual, 없는 계정도 같은 시간 소비 → 계정 존재 노출 방지",
        "**경로 보호** — proxy.ts에서 쿠키 없는 /admin 요청은 404",
        "**권한 최신화** — JWT 콜백이 요청마다 역할 재조회",
        "**남용 방지** — 소유자당 15회/5분 레이트리밋, 동시 4개 초과 시 429 + Retry-After",
        "**감사** — 거절된 관리자 시도까지 감사 로그 기록",
      ],
    },
  ],
  figures: [
    {
      src: "/img/cases/aiot21/aiot_chart.jpg",
      alt: "AIOT21 Stock 종목 차트 화면",
      caption:
        "종목 차트(라이트 테마) — lightweight-charts로 캔들 · MA20/60 · 볼린저밴드 · 거래량 pane · 골든/데드크로스 마커 구현",
      width: 1140,
      height: 760,
      href: "https://www.aiot21.com/stocks/005930",
    },
    {
      src: "/img/cases/aiot21/aiot_palette.jpg",
      alt: "AIOT21 Stock 검색 팔레트에서 초성 ㅅㅅ 검색",
      caption:
        "⌘K 검색 팔레트(다크 테마) — 한글 IME 대응 + 초성 검색(ㅅㅅ → 삼성…), 접두어(> : @)로 범위 지정",
      width: 1140,
      height: 760,
      href: "https://www.aiot21.com/stock",
    },
  ],
  demo: "stock-palette",
  stack: {
    main: [
      "Next.js 16",
      "React 19",
      "TypeScript",
      "Tailwind CSS 4",
      "TanStack Query 5",
      "Zustand 5",
      "lightweight-charts 5",
      "dnd-kit",
      "Auth.js v5",
      "pg-adapter",
      "node:crypto",
      "node:test",
      "LangGraph",
      "Vercel",
    ],
    integrated: [
      "FastAPI · SQLAlchemy (async)",
      "PostgreSQL · pgvector · pg_trgm",
      "Gemini 2.5 Flash",
      "gemini-embedding-001",
      "Cloud Run",
      "Amplitude",
    ],
  },
};

export default aiot21Stock;
