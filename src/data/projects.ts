// 홈 포트폴리오 목록 데이터의 타입. 데이터 자체는 projects.json이 원본이다.

import projectsJson from "./projects.json";

/** 링크 버튼 문구 종류 — service: 서비스 보기, code: 코드 보기 */
export type ProjectLinkType = "service" | "code";

/** 기술 칩 하나. 아이콘이 없으면 null */
export interface StackItem {
  name: string;
  icon: string | null;
}

interface ProjectBase {
  id: string;
  img: string;
  title: string;
  period: string;
  desc: string;
  link?: string;
  linkType?: ProjectLinkType;
}

/** 대표 · 주요 프로젝트 — 한 화면에 하나씩 보여 준다. */
export interface MainProject extends ProjectBase {
  tier: "main";
  category: string;
  team: string;
  role: string;
  /** 배지로 보여 줄 상태(예: 운영 중) */
  status?: string;
  stack: StackItem[];
  /** 연동 기술 묶음 제목. 없으면 '연동' */
  integratedLabel?: string;
  integrated?: StackItem[];
}

/** '그 외 프로젝트' — 작은 카드로 모아 보여 준다. 기술은 이름만 */
export interface OtherProject extends ProjectBase {
  tier: "other";
  stack: string[];
}

export type Project = MainProject | OtherProject;

export const PROJECTS: readonly Project[] = projectsJson as Project[];
