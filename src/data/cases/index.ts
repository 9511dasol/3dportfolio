import { CASE_IDS, isCaseId, type CaseId } from "./ids";
import type { CaseStudy } from "./types";
import maia from "./maia";
import aiot21Stock from "./aiot21-stock";
import hrproject from "./hrproject";
import factorylens from "./factorylens";

// 프로젝트 하나 = 파일 하나. 새 프로젝트는 ids.ts의 CASE_IDS에 id를 넣고 여기에 등록한다
// (Record라서 빠뜨리면 타입 검사에서 걸린다).
const CASES: Record<CaseId, CaseStudy> = {
  maia,
  "aiot21-stock": aiot21Stock,
  hrproject,
  factorylens,
};

/** 이전 · 다음 이동 순서(홈 카드 순서와 같다) */
export const CASE_LIST: readonly CaseStudy[] = CASE_IDS.map((id) => CASES[id]);

export const getCase = (id: string | undefined): CaseStudy | undefined =>
  isCaseId(id) ? CASES[id] : undefined;

export const getAdjacentCases = (
  id: CaseId,
): { prev?: CaseStudy; next?: CaseStudy } => {
  const index = CASE_IDS.indexOf(id);
  return {
    prev: index > 0 ? CASE_LIST[index - 1] : undefined,
    next: index < CASE_LIST.length - 1 ? CASE_LIST[index + 1] : undefined,
  };
};

export type { CaseStudy } from "./types";
