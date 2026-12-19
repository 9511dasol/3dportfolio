import type { CaseId } from "./ids";

/**
 * 프로젝트 상세(케이스 스터디) 한 건.
 *
 * 문구 규칙
 * - 내용은 포트폴리오 PDF에 적힌 사실만 쓴다. 숫자 · 사실을 지어내지 않는다.
 * - 나열은 앞뒤 한 칸 띄운 가운뎃점 " · ", 기간은 "YYYY.MM – YYYY.MM"(en dash), 문장 연결은 "—".
 * - 문자열 안의 **굵게** 표시만 <strong>으로 바뀐다(RichText). 그 밖의 마크다운 · HTML은 글자 그대로 나온다.
 * - 팀 프로젝트는 contributions.team(팀원이 만든 것 · 나는 연동만 한 것)을 반드시 채운다.
 */
export interface CaseStudy {
  /** projects.json의 id와 같다. URL은 /projects/<id> */
  id: CaseId;
  title: string;
  /** 예: "마케팅 AI 자동화" */
  category: string;
  /** 제목 아래 한 줄 소개(RichText) */
  summary: string;
  /** "2026.05 – 운영 중" */
  period: string;
  /** "1인", "팀 5명(PM · FE 1 · BE 3)" */
  team: string;
  /** 본인 역할 — 과장 없이 정확하게 */
  role: string;
  /** 있으면 제목 옆 배지(예: "운영 중") */
  status?: string;
  links: CaseLink[];
  /** 핵심 수치 3–4개 */
  metrics: CaseMetric[];
  star: CaseStar;
  contributions: CaseContributions;
  /** 기술 심화 구간 */
  deepDives: CaseDeepDive[];
  figures?: CaseFigure[];
  /** 있으면 '직접 해 보기' 구간에 브라우저에서 바로 써 보는 데모를 넣는다(기술 심화 다음) */
  demo?: CaseDemoId;
  stack: CaseStack;
}

/** 상세 페이지에 넣을 수 있는 데모. 화면은 ProjectDetail.tsx의 DEMOS에 등록한다 */
export type CaseDemoId = "stock-palette";

export interface CaseLink {
  /** 버튼 글자. 예: "서비스 보기", "코드 보기" */
  label: string;
  href: string;
  kind: "service" | "code";
}

export interface CaseMetric {
  /** 큰 글자로 보이는 값. 예: "1.1" */
  value: string;
  /** 값 뒤에 작게 붙는 단위. 예: "초", "MB", "건" */
  unit?: string;
  /** 무엇의 수치인지. 예: "엑셀 리포트 파싱" */
  label: string;
  /** 비교 기준 · 측정 조건(RichText). 예: "309.9초 → 1.1초 · 86MB 실파일" */
  note?: string;
}

/** 상황 → 문제 → 해결 → 성과. 각 값은 한 문단(RichText) */
export interface CaseStar {
  situation: string;
  problem: string;
  action: string;
  result: string;
}

export interface CaseContributions {
  /** 내가 직접 한 일(RichText, 한 항목 = 한 문장) */
  mine: string[];
  /** 팀원이 구현했고 나는 연동 · 활용만 한 것. 1인 프로젝트는 생략 */
  team?: string[];
}

export interface CaseDeepDive {
  title: string;
  /** 한두 문단. 빈 줄(\n\n)로 문단을 나눈다(RichText) */
  body: string;
  /** 핵심 포인트 목록(RichText) */
  points?: string[];
  /** 순서가 있는 흐름(파이프라인 단계 등). 화살표로 이어 보여 준다 */
  steps?: string[];
}

export interface CaseFigure {
  /** public 기준 절대 경로. 예: "/img/project/MAIA.png" */
  src: string;
  /** 화면을 설명하는 대체 텍스트 */
  alt: string;
  /** 그림 아래 설명(RichText) */
  caption: string;
  /** 원본 이미지 크기(px) — 자리를 먼저 잡아 레이아웃 흔들림을 막는다 */
  width: number;
  height: number;
  /** 있으면 그림을 이 주소로 연결(새 창) */
  href?: string;
}

export interface CaseStack {
  /** 직접 다룬 기술 */
  main: string[];
  /** 직접 구현하지 않고 연동만 한 기술 · 외부 서비스 */
  integrated?: string[];
}
