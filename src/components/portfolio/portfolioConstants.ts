import { PROJECTS, type MainProject, type OtherProject } from "../../data/projects";

// 대표·주요 프로젝트는 한 화면에 하나씩, '그 외 프로젝트'는 한 화면에 모아서 보여 준다.
export const MAIN_PROJECTS: MainProject[] = PROJECTS.filter(
  (item): item is MainProject => item.tier !== "other"
);
export const OTHER_PROJECTS: OtherProject[] = PROJECTS.filter(
  (item): item is OtherProject => item.tier === "other"
);

// 지연 로딩 전 자리 높이 계산용 — 가로 스크롤 화면(슬라이드) 수.
export const NUM_PORTFOLIO_ITEMS =
  MAIN_PROJECTS.length + (OTHER_PROJECTS.length > 0 ? 1 : 0);
