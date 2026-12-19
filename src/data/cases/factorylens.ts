import type { CaseStudy } from "./types";

// 내용 출처: 포트폴리오 PDF(한다솔_포트폴리오) 해당 프로젝트 페이지
// 측정한 수치 성과가 없어 metrics는 비워 둔다.
const factorylens: CaseStudy = {
  id: "factorylens",
  title: "FactoryLens",
  category: "ESG 대시보드",
  summary:
    "해외 협력 공장의 감사(Audit) 유효기간을 만료 임박 기준으로 자동 분류해 모니터링하고 ESG 데이터를 시각화해 공급망 리스크를 사전 관리하는 내부 대시보드",
  period: "2026.03 – 2026.04",
  team: "팀 3명(PM · BE · FE)",
  role: "프론트엔드 담당",
  links: [
    { label: "코드 보기", href: "https://github.com/9511dasol/Factory-DASHBOARD", kind: "code" },
  ],
  metrics: [],
  star: {
    situation:
      "해외 협력 공장의 **감사(Audit) 유효기간**과 ESG 데이터를 관리해 공급망 리스크를 미리 잡아야 하는 내부 업무 — 팀 3명(PM · BE · FE) 중 **프론트엔드**를 맡음.",
    problem:
      "공장마다 감사 만료 시점이 달라 **어느 공장이 만료 임박인지** 한눈에 보기 어렵고, 공장별 · 연도별 전력 사용량에는 **미입력 데이터**가 섞여 있음. 공장 목록은 공장명 · 바이어 · 그룹 기준으로 함께 좁혀 볼 수 있어야 함.",
    action:
      "감사 데이터를 **만료 기간 기준으로 자동 분류**해 파이 차트 · 필터 카드로 시각화. 전력 사용량은 **가로 막대 ESG 에너지 차트**로 그리고 미입력 데이터 예외 처리 · 커스텀 툴팁을 직접 설계. 공장 목록은 **Intersection Observer 무한 스크롤** + 공장명 · 바이어 실시간 검색 + 그룹 필터를 조합한 복합 필터링으로 구현.",
    result:
      "감사 현황 · ESG 에너지 · 공장 목록을 한 대시보드에서 확인하는 화면 완성. Next.js App Router의 **SSR/CSR 경계**를 실전에서 체득하고, **TypeScript 인터페이스**로 도메인 모델과 데이터 흐름을 타입으로 보장.",
  },
  contributions: {
    mine: [
      "감사 데이터를 만료 기간 기준으로 **자동 분류**하는 감사 현황 대시보드 — 파이 차트 · 필터 카드",
      "공장별 · 연도별 전력 사용량 **가로 막대 ESG 에너지 차트** — 미입력 데이터 예외 처리 · 커스텀 툴팁",
      "Intersection Observer 기반 **무한 스크롤**",
      "공장명 · 바이어 실시간 검색 + 그룹 필터를 조합한 **복합 필터링**",
      "TypeScript 인터페이스로 도메인 모델과 데이터 흐름 타입 정의",
    ],
    team: [
      "기획 — PM",
      "백엔드 — BE 팀원 (프론트에서 연동)",
    ],
  },
  deepDives: [
    {
      title: "만료 임박 기준 자동 분류 · 감사 현황 시각화",
      body:
        "공장 감사 데이터를 **만료 기간 기준으로 자동 분류**하고, 분류 결과를 파이 차트와 필터 카드로 보여 줘 리스크를 한눈에 파악하게 했습니다.",
      steps: ["감사 데이터", "만료 기간 기준 자동 분류", "파이 차트 · 필터 카드"],
    },
    {
      title: "ESG 에너지 차트 — Chart.js 커스텀 옵션",
      body:
        "공장별 · 연도별 전력 사용량을 **가로 막대그래프**로 그렸습니다. 미입력 데이터가 차트를 깨뜨리지 않도록 예외 처리하고, 툴팁은 콜백으로 직접 구성했습니다.",
      points: [
        "Chart.js 커스텀 옵션 직접 설계 — **null 처리 · 툴팁 콜백 · 가로형 막대**",
      ],
    },
    {
      title: "무한 스크롤 + 복합 필터링",
      body:
        "공장 목록은 **Intersection Observer**로 끝에 닿으면 다음 목록을 이어 불러오고, 공장명 · 바이어 실시간 검색과 그룹 필터를 함께 걸 수 있게 했습니다.",
      steps: ["공장명 · 바이어 실시간 검색", "그룹 필터", "무한 스크롤 목록"],
    },
  ],
  figures: [
    {
      src: "/img/project/Factory_DASHBOARD.png",
      alt: "FactoryLens 공장 평가 현황 화면 — 만료 기간별 필터 카드와 리스크 분포 비율 도넛 차트",
      caption:
        "공장 평가 현황 — 감사 데이터를 만료 기간별 필터 카드로 나누고 리스크 분포 비율을 차트로 표시",
      width: 2368,
      height: 1176,
    },
  ],
  stack: {
    main: [
      "Next.js 16 (App Router)",
      "React 19",
      "TypeScript",
      "Tailwind CSS 4",
      "Chart.js",
      "Recharts",
      "TanStack Query 5",
      "Zustand",
      "Axios",
      "date-fns",
    ],
  },
};

export default factorylens;
