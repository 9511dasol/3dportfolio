import type { CaseStudy } from "./types";

// 내용 출처: 포트폴리오 PDF(한다솔_포트폴리오) 해당 프로젝트 페이지
const maia: CaseStudy = {
  id: "maia",
  title: "MAIA",
  category: "마케팅 AI 자동화",
  summary:
    "광고 성과 리포트 · AI 코멘트 · 메일 발송 · 키워드 순위 · 소재 정제를 자동화하는 멀티테넌트 웹 서비스",
  period: "2026.05 – 운영 중",
  team: "1인",
  role: "기획 · 개발 · 배포",
  status: "운영 중",
  links: [
    { label: "서비스 보기", href: "https://sy-project-tau.vercel.app/", kind: "service" },
  ],
  metrics: [
    {
      value: "1.1",
      unit: "초",
      label: "엑셀 리포트 파싱",
      note: "**309.9초 → 1.1초**(약 280배) · 86MB · 18개 기간 실파일",
    },
    {
      value: "100",
      unit: "MB",
      label: "업로드 한도",
      note: "**4.5MB → 100MB** · 분할 업로드로 Vercel 요청 본문 한도 해결",
    },
    {
      value: "3.0",
      unit: "초",
      label: "주간 RAW .xlsb 57만 행 읽기",
      note: "**49.2초 → 3.0초** · python-calamine 도입",
    },
    {
      value: "1,182",
      unit: "건",
      label: "배포 전 통과 테스트",
      note: "테스트를 **모두 통과한 커밋만** 배포",
    },
  ],
  star: {
    situation:
      "디지털 광고 마케터가 매월 매체별 CSV · 엑셀을 내려받아 병합 · 전월 비교 · 코멘트 작성 · 메일 발송까지 수작업으로 반복 — 실무자 인터뷰 기준 **광고주 1곳당 월 약 17.5시간**(데일리 30분 · 주간 1시간 30분)이 드는 워크플로우. 파일럿 대행사 1곳의 실데이터(월 86~90MB 엑셀)로 운영.",
    problem:
      "매체 · 대행사마다 양식이 다르고(.csv · .xlsx · .xlsb), 90MB 엑셀은 **Vercel 요청 본문 한도(4.5MB)**에 막히고 **파싱에 310초**가 걸리는 동안 서버 전체가 멈춤. 여러 조직이 함께 쓰면 데이터가 섞일 수 있는 단일 테넌트 구조, 특정 LLM 종속도 부담.",
    action:
      "OpenAI · Claude · Gemini **교체형 LLM 추상화** + 프롬프트 지문 캐시. 시트 구성 기반 양식 레지스트리, **3.5MB 조각 업로드**, 시트별 1회 읽기 + 스레드풀 이관. 4역할 멀티테넌시를 DB 제약(CHECK · 부분 유니크)으로 강제하고 감사 로그 · AI 예산 · 기능 플래그 도입. GitHub Actions 테스트 게이트 → NCP VM 배포.",
    result:
      "업로드 → AI 코멘트 → 메일 발송 원클릭 + 매월 1일 자동 발송. 엑셀 파싱 **309.9초 → 1.1초(약 280배)**, 90MB 리포트 정상 처리. **테스트 1,182건**을 통과한 커밋만 배포. 키워드 순위 모니터링 · AI 이미지 정제(시안 병렬 생성)까지 확장. 파일럿 대행사 데이터 **35개월분(7,867행)**으로 운영 중.",
  },
  contributions: {
    mine: [
      "실무자 인터뷰로 리포트 워크플로우를 정리하고 서비스를 **1인 기획**",
      "Next.js 16 **BFF**(Route Handler 68개) — 토큰은 서버에만 두고 브라우저는 BFF만 호출",
      "90MB 파일을 **3.5MB 조각 26개**로 나눠 한 번에 올리는 분할 업로드",
      "FastAPI API 97개 · 엑셀 파싱 성능 개선 · 이벤트 루프 비차단 처리",
      "OpenAI · Claude · Gemini 교체형 LLM 추상화와 프롬프트 지문 캐시",
      "4역할 멀티테넌시 전환 — 마이그레이션 5단계 · 격리 테스트 상시 검증",
      "GitHub Actions 테스트 게이트 → NCP VM 배포 파이프라인 · APScheduler 잡 6개 운영",
    ],
  },
  deepDives: [
    {
      title: "엑셀 리포트 파싱 309.9초 → 1.1초",
      body:
        "86MB · 18개 기간 실파일 기준으로 파싱에 309.9초가 걸렸고, 그동안 서버 전체가 멈췄습니다. 셀 단위로 시트를 다시 훑던 방식을 **시트별 1회 읽기**로 바꾸고, 매체 · 대행사마다 다른 양식은 시트 구성으로 판별하는 **양식 레지스트리**로 묶었습니다.",
      points: [
        "셀 단위 재탐색 → 시트별 1회 읽기 — **309.9초 → 1.1초**(약 280배)",
        "대행사 주간 RAW .xlsb 57만 행 — python-calamine 도입으로 **49.2초 → 3.0초**, DB 35개월 재구축",
        "지원 양식 .csv · .xlsx · .xlsb — pandas · openpyxl · calamine",
      ],
    },
    {
      title: "분할 업로드로 Vercel 요청 본문 한도 해결",
      body:
        "Vercel 요청 본문 한도는 4.5MB라 월 86~90MB 엑셀을 그대로 보낼 수 없었습니다. 파일을 **3.5MB 조각**으로 나눠 올리는 분할 업로드로 업로드 한도를 **100MB**까지 올렸습니다.",
      points: [
        "90MB 파일을 3.5MB 조각 26개로 1회 업로드",
        "업로드 한도 **4.5MB → 100MB**",
      ],
    },
    {
      title: "이벤트 루프 비차단 · 동시 요청 병렬 처리",
      body:
        "async 함수 안의 블로킹 호출이 요청을 줄 세우고 있었습니다. 파싱 · DB 쓰기를 run_in_threadpool로 옮기고, 같은 기업의 작업은 **기업별 Lock**으로 순서를 보장했습니다. 회귀 테스트로 이 동작을 고정했습니다.",
      points: [
        "async 내 블로킹 호출 **19곳** 스레드풀 이관",
        "동시 요청 2건 처리 **2.40초 → 1.21초**(직렬 → 병렬)",
      ],
    },
    {
      title: "멀티테넌시 전환과 격리 검증",
      body:
        "여러 조직이 함께 쓰면 데이터가 섞일 수 있는 단일 테넌트 구조를 **마이그레이션 5단계**로 전환했습니다. companies 테이블과 4역할(dev · admin · member · trial)을 두고 전 테이블에 company_id를 전파했습니다. 테넌트는 JWT와 DB만 신뢰합니다.",
      points: [
        "“A기업 토큰으로 B기업 데이터 접근 시 404”를 **격리 테스트가 상시 검증**",
        "4역할 멀티테넌시를 DB 제약(CHECK · 부분 유니크)으로 강제",
        "감사 로그 · AI 예산 · 기능 플래그 도입",
        "데모 계정은 샘플 데이터 · 토큰 예산으로 격리되고 만료 시 자동 정리",
      ],
    },
    {
      title: "BFF 경계와 요청 흐름",
      body:
        "브라우저는 Vercel의 **Next.js 16 BFF**(Route Handler 68개)만 부르고, 토큰은 서버에만 둡니다. 그 뒤에 NCP VM의 FastAPI(Docker Compose · API 97개)가 있고, PostgreSQL · Supabase Storage · OpenAI / Claude / Gemini · 네이버 검색광고 API · Resend 메일 · APScheduler KST 잡 6개가 이어집니다.",
      steps: [
        "브라우저",
        "Next.js 16 BFF · Vercel",
        "FastAPI · NCP VM",
        "PostgreSQL · Supabase · 외부 API",
      ],
      points: [
        "공유 비밀 **상수 시간 비교**",
        "IP 헤더 위조 차단",
        "계정 잠금 · 레이트리밋",
        "운영 /docs 비공개",
      ],
    },
    {
      title: "테스트 게이트 배포 · 크론 누락 방지",
      body:
        "테스트 1,182건을 통과한 커밋만 배포합니다. 마이그레이션은 기동 전 단계로 분리하고 advisory lock으로 직렬화해 **깨진 스키마가 배포되는 일을 원천 차단**했습니다. 월간 리포트 크론은 시간대와 misfire 설정을 바로잡아 누락을 막았습니다.",
      steps: [
        "uv sync --locked",
        "ruff",
        "pytest 1,182건",
        "SSH → VM 빌드",
        "크론 시간대 회피",
        "migrate 선행",
        "compose up",
        "/healthz 확인",
      ],
      points: [
        "크론 시간대 UTC → Asia/Seoul",
        "misfire 1초 → 3600초 · 크론 전용 스레드풀",
      ],
    },
  ],
  figures: [
    {
      src: "/img/project/MAIA.png",
      alt: "MAIA 서비스 화면 캡처",
      caption: "MAIA 서비스 화면 — 광고 성과 리포트 · AI 코멘트 · 메일 발송을 한 곳에서 처리",
      width: 2304,
      height: 1440,
      href: "https://sy-project-tau.vercel.app/",
    },
  ],
  stack: {
    main: [
      "Next.js 16",
      "React 19",
      "TypeScript",
      "Tailwind CSS 4",
      "TanStack Query 5",
      "Auth.js v5",
      "FastAPI",
      "Python 3.14",
      "PostgreSQL",
      "SQLAlchemy",
      "Alembic",
      "APScheduler",
      "pandas",
      "openpyxl",
      "calamine",
      "Docker",
      "NCP",
      "GitHub Actions",
      "Vercel",
    ],
    integrated: [
      "OpenAI",
      "Claude",
      "Gemini",
      "Supabase Storage",
      "네이버 검색광고 API",
      "Resend",
    ],
  },
};

export default maia;
