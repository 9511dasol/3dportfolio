// 상세 페이지(/projects/<id>)가 있는 프로젝트와 그 순서(이전 · 다음 이동 순서).
// 홈(Portfolio.jsx)도 이 목록만 가져다 쓴다 — 본문 데이터(index.ts)는 상세 페이지 묶음에만 들어간다.
// id는 src/data/projects.json의 id와 같아야 한다.
export const CASE_IDS = ["maia", "aiot21-stock", "hrproject", "factorylens"] as const;

export type CaseId = (typeof CASE_IDS)[number];

export const isCaseId = (value: unknown): value is CaseId =>
  typeof value === "string" && (CASE_IDS as readonly string[]).includes(value);

export const casePath = (id: CaseId): string => `/projects/${id}`;
