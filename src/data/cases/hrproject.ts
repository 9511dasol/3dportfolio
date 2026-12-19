import type { CaseStudy } from "./types";

// 내용 출처: 포트폴리오 PDF(한다솔_포트폴리오) 해당 프로젝트 페이지
const hrproject: CaseStudy = {
  id: "hrproject",
  title: "HRProject",
  category: "AI 채용 관리",
  summary:
    "이력서 파싱 · AI 면접 질문 생성 · 면접 일정 조율을 한 플랫폼에서 처리하는 채용 관리 시스템",
  period: "2026.04 – 2026.06",
  team: "팀 5명(PM · FE 1 · BE 3)",
  role: "프론트엔드 전담",
  links: [
    { label: "서비스 보기", href: "https://www.ai-hr.kr/", kind: "service" },
  ],
  metrics: [
    {
      value: "26",
      unit: "개",
      label: "페이지(라우트) 단독 구현",
      note: "레이아웃 6개 · HR · 면접관 · 관리자 · 지원자 4개 역할",
    },
    {
      value: "99",
      unit: "%",
      label: "프론트 코드 작성 비중",
      note: "TS · TSX **약 3.1만 줄** 중 99%",
    },
    {
      value: "20",
      unit: "개",
      label: "이력서 일괄 업로드",
      note: "PDF · DOCX · HWP 등 **8종** 확장자",
    },
    {
      value: "1.5",
      unit: "초",
      label: "Job 폴링 간격",
      note: "대기 · 실행 중에만 폴링 · 페이지를 옮겨도 진행 상태 유지",
    },
  ],
  star: {
    situation:
      "채용 담당자가 지원자마다 이력서 검토 · 면접 질문 작성 · 일정 조율을 수작업으로 반복 — 인원이 늘수록 부담이 커지는 고비용 워크플로우.",
    problem:
      "이력서 포맷이 제각각(PDF·DOCX·HWP)이고, 면접 질문은 담당자 주관에 의존해 품질 편차 · 공정성 이슈가 발생. 대량 처리 시 진행 상태 추적도 어려움.",
    action:
      "HR · 면접관 · 관리자 · 지원자 4개 역할을 proxy.ts 라우트 가드로 분리하고 **화면 26개**를 구현. 이력서 **최대 20개** 일괄 업로드 → 파싱 Job API(백엔드까지 직접 구현)를 1.5초 간격으로 폴링해 진행률 토스트 · 취소 제공, 페이지를 옮겨도 진행 상태 유지. 지원자 목록은 TanStack Table에 **가상 스크롤**을, 면접 일정은 date-fns로 월 · 주 캘린더를 직접 구현.",
    result:
      "이력서 파싱 → AI 질문 생성 → 면접 일정 · 초대 메일을 한 플랫폼에서 처리. 프론트엔드 코드 **약 3.1만 줄 중 99%**를 작성. 팀원이 구현한 LangGraph 질문 생성 API를 면접관 포털에 연동하고, 질문 생성 Job은 새로고침 후에도 진행 상태를 복원. 저장 결과는 setQueryData · invalidateQueries로 목록과 직무별 개수에 즉시 반영.",
  },
  contributions: {
    mine: [
      "프론트엔드 **화면 26개 · 레이아웃 6개**를 단독 구현 — 프론트 코드 약 3.1만 줄 중 99% 작성",
      "Next 16 proxy.ts로 4개 역할을 나누는 **역할 라우트 가드**",
      "이력서 **파싱 Job API**(생성 · 조회 · 취소 · 파일별 순차 처리)를 백엔드까지 직접 구현",
      "이력서 파싱 · 질문 생성 **Job 진행률 UI** — 1.5초 폴링 · 진행률 토스트 · 새로고침 후 상태 복원",
      "지원자 목록 TanStack Table에 라이브러리 없이 **가상 스크롤** 직접 구현",
      "react-calendar를 걷어내고 **date-fns로 월 · 주 캘린더** 직접 구현",
      "캐럿 위치 기반 변수 자동완성이 되는 **메일 템플릿 편집기**",
      "**LLM 호출 안정화** — 레이트리밋 지수 백오프 재시도(최대 3회) · LLM 예외를 사용자 메시지로 매핑",
      "SMTP **메일 백그라운드 발송** 분리 · 면접관 참여 여부 응답 API",
    ],
    team: [
      "LangGraph **7단계 질문 생성 파이프라인**(검토–수정 최대 3회) — 면접관 포털에 연동",
      "**민감정보 제외** 처리",
      "이력서 **LLM 파싱** — 파싱 Job으로 연동",
      "**엑셀 변환 백엔드** — 결과 테이블의 엑셀 다운로드 UI로 연동",
      "질문 생성 백엔드 Job화 · 면접관 저장 → HR 화면 반영 갱신",
    ],
  },
  deepDives: [
    {
      title: "역할 기반 라우트 가드",
      body:
        "HR · 면접관 · 관리자 · 지원자가 한 서비스를 함께 씁니다. Next 16 **proxy.ts**에서 쿠키 JWT의 역할 · 만료를 검사해 /admin · /hr · /interviewer · /applicant 접근을 분리했습니다. 역할이 다르면 해당 역할의 홈으로 보내고, 초대 토큰으로 들어오는 공개 페이지는 예외로 처리했습니다.",
      points: [
        "proxy.ts + lib/route-guard.ts — 쿠키 JWT의 **역할 · 만료** 검사",
        "역할이 다르면 그 역할의 홈으로 리다이렉트",
        "초대 토큰 공개 페이지는 가드 예외",
      ],
    },
    {
      title: "백그라운드 Job 진행률 UI",
      body:
        "이력서를 한 번에 여러 개 올리면 파싱이 끝날 때까지 시간이 걸리고, 그동안 진행 상태를 알기 어려웠습니다. 파싱 Job API(생성 · 조회 · 취소)를 백엔드까지 직접 만들고, 프론트는 TanStack Query **refetchInterval(1.5초)**로 대기 · 실행 중에만 폴링합니다.\n\nSonner 커스텀 토스트로 진행률 · 최소화 · 취소를 제공하고, Provider를 HR 레이아웃에 둬 **페이지를 옮겨도 진행 상태가 유지**됩니다. 질문 생성 Job은 새로고침 후에도 진행 상태를 복원합니다.",
      steps: [
        "이력서 최대 20개 업로드",
        "파싱 Job 생성",
        "1.5초 폴링",
        "진행률 토스트 · 취소",
        "결과 테이블 편집 · 엑셀 다운로드",
      ],
      points: [
        "react-dropzone — 최대 20개 · PDF · DOC · DOCX · HWP · TXT · MD · PPT · PPTX",
        "파일별 순차 처리 · 취소 플래그까지 백엔드 직접 구현",
        "저장 결과는 **setQueryData · invalidateQueries**로 목록과 직무별 개수에 즉시 반영",
      ],
    },
    {
      title: "지원자 목록 가상 스크롤",
      body:
        "지원자 목록은 TanStack Table로 그리고, 가상 스크롤은 라이브러리 없이 **상 · 하단 spacer 방식**으로 직접 구현했습니다. 실제 행 높이를 측정해 보이는 범위만 렌더링합니다.",
      points: [
        "실제 행 높이 측정 · **overscan 8**",
        "검색 · 직무 · 중복 · 문제 항목 필터 조합",
      ],
    },
    {
      title: "date-fns 면접 일정 캘린더",
      body:
        "react-calendar를 걷어내고 **date-fns로 월 · 주 그리드**를 직접 구현했습니다. 면접 슬롯을 캘린더에서 바로 만들고 고칠 수 있습니다.",
      points: [
        "슬롯 생성 · 수정 · 일괄 삭제",
        "호버 카드 · Framer Motion 전환",
      ],
    },
    {
      title: "메일 템플릿 편집기와 백그라운드 발송",
      body:
        "초대 메일 템플릿에 변수를 넣을 때 **캐럿 위치 기반 자동완성**을 띄우고, 미리보기는 새 창에 localStorage로 초안을 넘겨 표시합니다. 백엔드에서는 SMTP 발송을 백그라운드로 분리하고 면접관 참여 여부 응답 API를 만들었습니다.",
      points: [
        "캐럿 위치 기반 템플릿 변수 자동완성",
        "초대 메일 미리보기 — 새 창 · localStorage로 초안 전달",
        "SMTP 발송 백그라운드 분리 · 면접관 참여 여부 응답 API",
      ],
    },
    {
      title: "LLM 호출 안정화와 AI 파이프라인 연동",
      body:
        "질문 생성은 팀원이 구현한 **LangGraph 7단계 파이프라인**(검토–수정 최대 3회)이 맡고, 저는 이 API를 면접관 포털에 연동했습니다. LLM 호출 안정화는 백엔드에서 직접 구현했습니다 — 레이트리밋에 걸리면 지수 백오프로 재시도하고, LLM 예외는 사용자 메시지로 바꿔 보여 줍니다.",
      points: [
        "레이트리밋 **지수 백오프 재시도**(최대 3회)",
        "LLM 예외를 사용자 메시지로 매핑",
        "질문 생성 Job 진행 상태를 새로고침 후에도 복원",
      ],
    },
  ],
  figures: [
    {
      src: "/img/project/HRProject.png",
      alt: "HRProject 서비스 첫 화면 캡처 — 이력서부터 면접 예약까지 채용 운영을 한 번에",
      caption: "HRProject 서비스 첫 화면 — 이력서 파싱 · AI 면접 질문 · 면접 일정을 하나의 포털로 연결",
      width: 2360,
      height: 1224,
      href: "https://www.ai-hr.kr/",
    },
  ],
  stack: {
    main: [
      "Next.js 16",
      "React 19",
      "TypeScript",
      "Tailwind CSS 4",
      "TanStack Query 5",
      "TanStack Table 8",
      "Zustand 5",
      "next-auth",
      "react-dropzone",
      "date-fns",
      "Framer Motion",
      "Sonner",
      "axios",
      "nodemailer",
    ],
    integrated: ["FastAPI", "PostgreSQL", "LangGraph", "OpenAI"],
  },
};

export default hrproject;
