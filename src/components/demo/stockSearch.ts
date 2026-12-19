// AIOT21 Stock ⌘K 종목 검색을 옮긴 데모용 검색 규칙. 화면은 StockPaletteDemo.tsx.
//
// 접두어 문법(AIOT21과 같다)
//   >삼성     이름 · 초성만
//   :005930  6자리 종목 코드만
//   @NVDA    해외 티커(영문 이름 포함)만
//   접두어가 없으면 통합 검색
//
// 정렬: 완전 일치 → 앞부분 일치 → 부분 일치, 같은 등급 안에서는 시가총액 순(rank가 작을수록 위).

import {
  hasChoseong,
  initialConsonants,
  isChoseongOnly,
  matchPrefix,
  matchText,
  type MatchGrade,
  type TextMatch,
} from "../../lib/search/hangul";

export type Market = "KOSPI" | "KOSDAQ" | "NASDAQ";

export interface Stock {
  name: string;
  /** 국내는 6자리 코드, 해외는 티커 */
  code: string;
  nameEn: string;
  market: Market;
  /** 시가총액 순위(데모 데이터의 예시 순서) */
  rank: number;
}

export type Prefix = ">" | ":" | "@";
export type Scope = "all" | "name" | "code" | "ticker";
/** 화면의 모드 칩 — 사용자가 고르는 값이 아니라 "입력을 이렇게 해석했다"는 표시 */
export type Mode = "name" | "initials" | "code" | "ticker";

export interface ParsedQuery {
  prefix: Prefix | null;
  /** 접두어를 떼고 앞뒤 공백을 지운 검색어 */
  query: string;
  scope: Scope;
  mode: Mode;
}

const PREFIX_SCOPE: Record<Prefix, Exclude<Scope, "all">> = {
  ">": "name",
  ":": "code",
  "@": "ticker",
};

const isPrefix = (char: string | undefined): char is Prefix =>
  char === ">" || char === ":" || char === "@";

const nameMode = (query: string): Mode => (hasChoseong(query) ? "initials" : "name");

/** 접두어가 없을 때는 검색어 모양으로 모드를 정한다 */
const detectMode = (query: string): Mode => {
  if (!query) return "name";
  if (isChoseongOnly(query)) return "initials";
  if (/^\d{1,6}$/.test(query)) return "code";
  // 영문만이면 티커 · 영문 이름으로 본다("NVDA", "samsung")
  if (/^[A-Za-z][A-Za-z .&-]*$/.test(query)) return "ticker";
  return nameMode(query);
};

export const parseQuery = (raw: string): ParsedQuery => {
  const head = raw.trimStart()[0];
  if (isPrefix(head)) {
    const query = raw.trimStart().slice(1).trim();
    const scope = PREFIX_SCOPE[head];
    return {
      prefix: head,
      query,
      scope,
      mode: scope === "name" ? nameMode(query) : scope,
    };
  }
  const query = raw.trim();
  return { prefix: null, query, scope: "all", mode: detectMode(query) };
};

export interface StockHit {
  stock: Stock;
  grade: MatchGrade;
  /** 이 구간을 강조한다. field가 가리키는 글자열 기준 */
  match: TextMatch;
  field: "name" | "code" | "nameEn";
}

export interface StockGroup {
  key: "name" | "code";
  label: string;
  hits: StockHit[];
}

export interface StockSearchResult {
  parsed: ParsedQuery;
  groups: StockGroup[];
  total: number;
}

/** 그룹마다 최대 개수 — AIOT21과 같다 */
export const GROUP_LIMIT = 5;

const byGradeThenRank = (a: StockHit, b: StockHit): number =>
  a.grade - b.grade || a.stock.rank - b.stock.rank;

const isOverseas = (stock: Stock): boolean => stock.market === "NASDAQ";

/** 코드 · 티커 쪽 일치. 국내 코드는 숫자 앞부분, 해외는 티커 · 영문 이름 앞부분 */
const matchCode = (stock: Stock, query: string, scope: Scope): StockHit | null => {
  const wantDomestic = scope === "all" || scope === "code";
  const wantOverseas = scope === "all" || scope === "ticker";

  if (isOverseas(stock)) {
    if (!wantOverseas) return null;
    const byTicker = matchPrefix(stock.code, query);
    if (byTicker) return { stock, grade: byTicker.grade, match: byTicker, field: "code" };
    const byEn = matchPrefix(stock.nameEn, query);
    if (byEn) return { stock, grade: byEn.grade, match: byEn, field: "nameEn" };
    return null;
  }

  if (!wantDomestic) return null;
  const byCode = matchPrefix(stock.code, query);
  if (byCode) return { stock, grade: byCode.grade, match: byCode, field: "code" };
  // 통합 검색일 때만 국내 종목의 영문 이름도 본다("samsung" → 삼성전자)
  if (scope === "all") {
    const byEn = matchPrefix(stock.nameEn, query);
    if (byEn) return { stock, grade: byEn.grade, match: byEn, field: "nameEn" };
  }
  return null;
};

export const searchStocks = (universe: readonly Stock[], raw: string): StockSearchResult => {
  const parsed = parseQuery(raw);
  const { query, scope } = parsed;

  const byName: StockHit[] = [];
  const byCode: StockHit[] = [];

  if (query) {
    for (const stock of universe) {
      // 한 종목이 두 그룹에 겹치지 않게 이름 일치를 먼저 본다.
      if (scope === "all" || scope === "name") {
        const match = matchText(stock.name, query);
        if (match) {
          byName.push({ stock, grade: match.grade, match, field: "name" });
          continue;
        }
      }
      if (scope !== "name") {
        const hit = matchCode(stock, query, scope);
        if (hit) byCode.push(hit);
      }
    }
  }

  byName.sort(byGradeThenRank);
  byCode.sort(byGradeThenRank);

  const groups = (
    [
      { key: "name", label: "이름 · 초성 일치", hits: byName.slice(0, GROUP_LIMIT) },
      { key: "code", label: "코드 · 해외 티커", hits: byCode.slice(0, GROUP_LIMIT) },
    ] satisfies StockGroup[]
  ).filter((group) => group.hits.length > 0);

  return {
    parsed,
    groups,
    total: groups.reduce((sum, group) => sum + group.hits.length, 0),
  };
};

/** 모드 칩 글자. 초성 모드는 실제로 해석한 초성을 함께 보여 준다 */
export const modeLabel = (mode: Mode, query: string): string => {
  switch (mode) {
    case "initials":
      return `초성 ${initialConsonants(query.replace(/\s+/g, ""))}`;
    case "code":
      return "코드";
    case "ticker":
      return "영문 · 티커";
    default:
      return "이름";
  }
};
