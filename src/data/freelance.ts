/**
 * 외주 소개 페이지(/freelance) 문구.
 *
 * 문구 규칙 — 같은 문구를 외주 소개서 PDF도 쓴다.
 * - 사실 · 숫자는 src/data/cases/*.ts에 있는 것만 쓴다(freelance.test.ts가 숫자를 대조한다).
 * - 외주(유료 의뢰) 수행 실적은 없다. "고객사 납품" · "외주 n건" · "만족도" 같은 표현을 쓰지 않는다.
 * - 가격 · 작업 기간 약속 · 무상 수정 기간 · 근무 형태 · 소스코드 권리 같은 정책은 적지 않는다.
 * - 가운뎃점 " · "(앞뒤 한 칸), 기간 "YYYY.MM – YYYY.MM"(en dash).
 */
import type { CaseId } from "./cases/ids";

export const FREELANCE_TITLE = "한다솔 · 외주 개발 — 관리자 화면 · 업무 자동화";

export const FREELANCE_CONTACT = {
  email: "9511dasole@gmail.com",
  github: "https://github.com/9511dasol",
  githubLabel: "github.com/9511dasol",
  pdf: "/freelance_HDS.pdf",
};

export const FREELANCE_HERO = {
  eyebrow: "외주 · 프리랜서",
  title: "기획부터 배포 · 운영까지, 끝까지 만드는 웹 개발자",
  subtitle:
    "업무용 관리자 화면과 반복 업무 자동화를 주력으로, Next.js · React 프론트엔드와 FastAPI 백엔드를 함께 만듭니다.",
  name: "한다솔",
  metrics: [
    { value: "309.9초 → 1.1초", label: "엑셀 리포트 처리 시간 (MAIA · 86MB 실파일)" },
    {
      value: "월 약 17.5시간",
      label: "광고주 1곳당 반복되던 리포트 수작업을 원클릭 · 자동 발송으로 (실무자 인터뷰 기준)",
    },
    { value: "1,182건", label: "테스트를 모두 통과해야 배포 (MAIA)" },
  ],
  primaryCta: "프로젝트 문의하기",
  pdfCta: "소개서 PDF 받기",
};

export interface FreelanceWork {
  id: CaseId;
  name: string;
  tagline: string;
  /** 구성 · 역할 */
  team: string;
  period: string;
  problem: string;
  solution: string;
  result: string;
  link: { kind: "service" | "code"; href: string };
  /** width · height는 1080px 판의 크기(가로세로 비율 자리 잡기용) */
  image: { src: string; srcSet: string; alt: string; width: number; height: number };
}

// 카드용 이미지는 public/img/project/<이름>.png를 가로 640 · 1080px WebP로 줄인 판(public/img/project/freelance/)을 쓴다.
const webp = (name: string, width: 640 | 1080) => `/img/project/freelance/${name}-${width}.webp`;

export const FREELANCE_WORKS: readonly FreelanceWork[] = [
  {
    id: "maia",
    name: "MAIA",
    tagline: "마케팅 리포트 업무 자동화",
    team: "1인 · 기획 · 개발 · 배포",
    period: "2026.05 – 운영 중",
    problem:
      "마케터가 매월 매체별 CSV · 엑셀을 내려받아 병합 · 전월 비교 · 코멘트 작성 · 메일 발송까지 수작업으로 반복 — 광고주 1곳당 월 약 17.5시간 (실무자 인터뷰 기준)",
    solution:
      "업로드 → AI 코멘트 → 메일 발송을 원클릭으로, 매월 1일 자동 발송. 매체마다 다른 CSV · 엑셀 양식을 자동 인식하고, 90MB 파일은 나눠 올려 Vercel 요청 본문 한도를 해결",
    result: "엑셀 처리 309.9초 → 1.1초(약 280배) · 파일럿 대행사 실데이터 35개월분(7,867행)으로 운영 중",
    link: { kind: "service", href: "https://sy-project-tau.vercel.app/" },
    image: {
      src: webp("MAIA", 1080),
      srcSet: `${webp("MAIA", 640)} 640w, ${webp("MAIA", 1080)} 1080w`,
      alt: "MAIA 서비스 화면 캡처",
      width: 1080,
      height: 675,
    },
  },
  {
    id: "factorylens",
    name: "FactoryLens",
    tagline: "ESG 공급망 대시보드",
    team: "팀 3명 · 프론트엔드 담당",
    period: "2026.03 – 2026.04",
    problem:
      "공장마다 감사(Audit) 만료 시점이 달라 만료 임박 공장을 한눈에 보기 어렵고, 전력 사용량에 미입력 데이터가 섞여 있음",
    solution:
      "만료 기간 기준 자동 분류 + 파이 차트 · 필터 카드, 공장별 · 연도별 전력 사용량 차트(미입력 데이터 예외 처리), 무한 스크롤 + 실시간 검색 · 그룹 필터",
    result: "감사 현황 · ESG 에너지 · 공장 목록을 한 대시보드에서 확인",
    link: { kind: "code", href: "https://github.com/9511dasol/Factory-DASHBOARD" },
    image: {
      src: webp("Factory_DASHBOARD", 1080),
      srcSet: `${webp("Factory_DASHBOARD", 640)} 640w, ${webp("Factory_DASHBOARD", 1080)} 1080w`,
      alt: "FactoryLens 공장 평가 현황 화면 — 만료 기간별 필터 카드와 리스크 분포 비율 도넛 차트",
      width: 1080,
      height: 536,
    },
  },
  {
    id: "hrproject",
    name: "HRProject",
    tagline: "채용 관리 시스템",
    team: "팀 5명 · 프론트엔드 전담",
    period: "2026.04 – 2026.06",
    problem:
      "지원자마다 이력서 검토 · 면접 질문 작성 · 일정 조율을 수작업으로 반복하고, 이력서 형식(PDF · DOCX · HWP)이 제각각",
    solution:
      "HR · 면접관 · 관리자 · 지원자 4개 역할 화면 26개, 이력서 최대 20개 일괄 업로드와 진행률 표시(파싱 Job API는 백엔드까지 직접 구현), 월 · 주 면접 캘린더",
    result:
      "이력서 파싱 → AI 면접 질문 → 면접 일정 · 초대 메일을 한 플랫폼에서 처리 · 프론트엔드 코드 약 3.1만 줄 중 99% 작성",
    link: { kind: "service", href: "https://www.ai-hr.kr/" },
    image: {
      src: webp("HRProject", 1080),
      srcSet: `${webp("HRProject", 640)} 640w, ${webp("HRProject", 1080)} 1080w`,
      alt: "HRProject 서비스 첫 화면 캡처 — 이력서부터 면접 예약까지 채용 운영을 한 번에",
      width: 1080,
      height: 560,
    },
  },
  {
    id: "aiot21-stock",
    name: "AIOT21 Stock",
    tagline: "기존 서비스 프론트엔드 재기획 · 리팩터링",
    team: "팀 2명 · 중도 합류",
    period: "2026.04 – 2026.12",
    problem:
      "이미 운영 중인 AI 주식 리서치 서비스에 중도 합류 — 화면 구조 정리와 응답 지연 · 끊김 대응이 필요",
    solution:
      "프론트엔드 328파일 · 약 3만 줄을 전담해 화면 재기획 · 리팩터링, AI 판단을 4단계로 실시간 스트리밍하는 화면, 레이트리밋 · 감사 로그 등 보안 설계",
    result: "테스트 22파일 · 193건으로 검증 · LangGraph 15노드 AI 판단 그래프 공동 설계",
    link: { kind: "service", href: "https://www.aiot21.com/stock" },
    image: {
      src: webp("AIOT21", 1080),
      srcSet: `${webp("AIOT21", 640)} 640w, ${webp("AIOT21", 1080)} 1080w`,
      alt: "AIOT21 Stock 시장 화면 캡처 — 종목 검색창과 주요 지수 카드",
      width: 1080,
      height: 675,
    },
  },
];

export interface FreelanceService {
  title: string;
  description: string;
  /** 근거가 되는 작업 */
  basis: string;
}

/** 주력 — 크게 보인다 */
export const FREELANCE_SERVICES_MAIN: readonly FreelanceService[] = [
  {
    title: "관리자 화면 · 대시보드",
    description:
      "데이터 조회 · 검색 · 필터 · 차트, 역할별 권한 화면, 많은 데이터를 빠르게 보여 주는 목록(가상 스크롤 · 무한 스크롤)",
    basis: "FactoryLens · HRProject · MAIA",
  },
  {
    title: "AI 기능 · 업무 자동화",
    description: "엑셀 · CSV 리포트 자동 처리, OpenAI · Claude · Gemini 연동, 예약 메일 발송 · 반복 업무 원클릭화",
    basis: "MAIA · AIOT21 Stock",
  },
];

/** 가능 — 작게 보인다 */
export const FREELANCE_SERVICES_SUB: readonly FreelanceService[] = [
  {
    title: "MVP · 웹 서비스 개발",
    description: "요구사항 정리부터 프론트엔드 · 백엔드 · 배포까지 한 사람이",
    basis: "MAIA(1인 기획 · 개발 · 배포)",
  },
  {
    title: "웹사이트 · 랜딩페이지",
    description: "휴대폰부터 큰 모니터까지 반응형 · 문의 폼(메일 발송)",
    basis: "이 포트폴리오 사이트",
  },
];

export const FREELANCE_PROCESS: readonly { title: string; description: string }[] = [
  { title: "상담", description: "만들고 싶은 것과 상황을 듣고 범위를 정리" },
  { title: "범위 · 견적", description: "작업 범위 · 일정 · 비용을 합의" },
  { title: "화면 설계", description: "주요 화면 흐름을 먼저 확인" },
  { title: "개발", description: "배포된 미리보기 링크로 진행 상황을 공유" },
  { title: "검수", description: "확인하며 요청 사항 반영" },
  { title: "배포 · 인수인계", description: "운영 환경 배포, 실행 · 배포 방법 문서 전달" },
];

export const FREELANCE_TRUST: readonly { title: string; description: string }[] = [
  { title: "실제 운영 중인 서비스", description: "MAIA, 파일럿 대행사 실데이터로 운영" },
  {
    title: "테스트를 통과해야 배포",
    description: "MAIA 테스트 1,182건 · GitHub Actions 자동 검사(CI) · AIOT21 Stock 단위 테스트 193건",
  },
  { title: "성능 문제 해결", description: "엑셀 처리 309.9초 → 1.1초, 57만 행 읽기 49.2초 → 3.0초" },
  { title: "정보처리기사", description: "2025.09 취득" },
  // 외주 소개 자료(사이트 /freelance · 소개서 PDF)에만 쓰는 한 줄. 다른 항목과 같은 크기, 배지 · "진행 중" 금지.
  // dataIntegrity.test.ts 금지어 검사는 이 파일의 이 문구 하나만 예외로 둔다.
  { title: "모두의 창업 2기 선정 · 1라운드 참여", description: "2026, MAIA · AIOT21 Stock" },
];

export const FREELANCE_NOTE = "작업 형태 · 일정 · 수정 범위는 상담에서 함께 정합니다.";

/**
 * 문의 폼의 작업 종류. api/contact.ts의 CONTACT_KINDS와 글자 하나까지 같아야 한다
 * (서버가 이 목록 밖의 값은 400으로 거절한다 — Freelance.test.tsx가 대조한다).
 */
export const FREELANCE_KINDS = [
  "관리자 · 대시보드",
  "AI · 업무 자동화",
  "MVP · 웹 서비스",
  "웹사이트 · 랜딩페이지",
  "기타",
] as const;

export type FreelanceKind = (typeof FREELANCE_KINDS)[number];

export const FREELANCE_MESSAGE_PLACEHOLDER = "만들고 싶은 것, 희망 일정, 참고할 사이트가 있으면 함께 적어 주세요.";
