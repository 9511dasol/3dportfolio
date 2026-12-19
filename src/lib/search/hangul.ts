// 한글 검색 엔진 — 순수 함수만 둔다(화면 · 데이터와 무관). 사이트 ⌘K 팔레트와
// AIOT21 상세 페이지의 종목 검색 데모가 같이 쓴다.
//
// AIOT21 Stock의 ⌘K 검색 규칙을 옮겼다.
// - 초성 검색: "ㅅㅅ" → 삼성전자.
//   (원본에 없는 확장) 초성과 완성 글자를 섞어 써도 된다("삼ㅅ" → 삼성전자) — 한글 입력 중간 상태도 걸리게.
// - 등급: 완전 일치 → 앞부분(접두) 일치 → 중간(부분) 일치. 같은 등급 안의 순서는 쓰는 쪽이 정한다.
//
// 원본과 다른 점: 원본은 이름 전체를 초성 문자열로 바꾼 뒤 찾아서, "SK하이닉스"처럼 한글이 아닌
// 글자가 섞인 이름에서는 강조 위치가 어긋날 수 있었다. 여기서는 원래 이름 위에서 글자 단위로
// 비교하므로 강조 구간이 항상 원문 위치와 같다.

export const CHOSEONG = [
  "ㄱ", "ㄲ", "ㄴ", "ㄷ", "ㄸ", "ㄹ", "ㅁ", "ㅂ", "ㅃ", "ㅅ",
  "ㅆ", "ㅇ", "ㅈ", "ㅉ", "ㅊ", "ㅋ", "ㅌ", "ㅍ", "ㅎ",
] as const;

const CHOSEONG_SET: ReadonlySet<string> = new Set(CHOSEONG);
const HANGUL_FIRST = 0xac00; // 가
const HANGUL_LAST = 0xd7a3; // 힣
const CHOSEONG_STRIDE = 588; // 중성 21 × 종성 28

export const isChoseong = (char: string): boolean => CHOSEONG_SET.has(char);

/** 완성형 한글 한 글자의 초성. 한글 음절이 아니면 null */
export const choseongOf = (char: string): string | null => {
  const code = char.charCodeAt(0);
  if (char.length !== 1 || code < HANGUL_FIRST || code > HANGUL_LAST) return null;
  return CHOSEONG[Math.floor((code - HANGUL_FIRST) / CHOSEONG_STRIDE)];
};

/** 삼성전자 → ㅅㅅㅈㅈ. 한글이 아닌 글자는 그대로 둔다(SK하이닉스 → SKㅎㅇㄴㅅ). */
export const initialConsonants = (text: string): string =>
  Array.from(text, (char) => choseongOf(char) ?? char).join("");

/** 검색어를 비교용으로 다듬는다: 공백 제거 · 소문자 (이름 쪽 공백은 matchText가 건너뛴다) */
export const normalizeQuery = (query: string): string => query.replace(/\s+/g, "").toLowerCase();

/** 검색어에 초성(ㄱ–ㅎ 낱자)이 하나라도 있는가 */
export const hasChoseong = (query: string): boolean => Array.from(query).some(isChoseong);

/** 검색어가 초성으로만 되어 있는가("ㅅㅅ") */
export const isChoseongOnly = (query: string): boolean => {
  const chars = Array.from(normalizeQuery(query));
  return chars.length > 0 && chars.every(isChoseong);
};

/** 0 완전 일치 · 1 앞부분 일치 · 2 중간 일치 — 작을수록 위에 */
export type MatchGrade = 0 | 1 | 2;

export const GRADE_LABEL: Record<MatchGrade, string> = {
  0: "완전 일치",
  1: "앞부분 일치",
  2: "부분 일치",
};

export interface TextMatch {
  grade: MatchGrade;
  /** 원문에서 일치한 구간 [start, end) — 강조 표시에 쓴다 */
  start: number;
  end: number;
}

/** 이름 한 글자와 검색어 한 글자가 같은가. 검색어 글자가 초성이면 이름 글자의 초성과 비교한다. */
const charMatches = (textChar: string, queryChar: string): boolean => {
  if (isChoseong(queryChar)) return textChar === queryChar || choseongOf(textChar) === queryChar;
  return textChar.toLowerCase() === queryChar;
};

/**
 * text 안에서 query를 찾는다. 가장 앞에서 일치한 곳을 돌려준다.
 * 공백은 양쪽 모두 무시한다 — "기술 스택" · "기술스택" · "samsung e"가 모두 걸린다.
 * 강조 구간은 원문 위치(공백 포함)로 돌려준다.
 */
export const matchText = (text: string, rawQuery: string): TextMatch | null => {
  const query = Array.from(normalizeQuery(rawQuery));
  if (query.length === 0) return null;

  // 공백을 뺀 글자들과, 각 글자의 원문(UTF-16) 시작 · 끝 위치. 서로게이트 쌍도 한 글자로 다룬다.
  const chars: { char: string; from: number; to: number }[] = [];
  let offset = 0;
  for (const char of text) {
    if (!/\s/.test(char)) chars.push({ char, from: offset, to: offset + char.length });
    offset += char.length;
  }

  const last = chars.length - query.length;
  for (let start = 0; start <= last; start += 1) {
    let ok = true;
    for (let i = 0; i < query.length; i += 1) {
      if (!charMatches(chars[start + i].char, query[i])) {
        ok = false;
        break;
      }
    }
    if (!ok) continue;
    const grade: MatchGrade = start === 0 ? (query.length === chars.length ? 0 : 1) : 2;
    return { grade, start: chars[start].from, end: chars[start + query.length - 1].to };
  }
  return null;
};

/** 앞부분 일치만 인정한다(코드 · 티커처럼 중간 일치가 의미 없는 값) */
export const matchPrefix = (text: string, rawQuery: string): TextMatch | null => {
  const match = matchText(text, rawQuery);
  return match && match.grade < 2 ? match : null;
};
