import type { Market, Stock } from "./stockSearch";

// 데모용 예시 종목. 시세는 담지 않는다(AIOT21의 자동완성도 이름 · 코드 · 시장만 받는다).
// 배열 순서가 곧 정렬에 쓰는 시가총액 순위다 — 실제 순위가 아니라 데모를 위한 예시 순서다.
const SEEDS: [name: string, code: string, nameEn: string, market: Market][] = [
  ["엔비디아", "NVDA", "NVIDIA", "NASDAQ"],
  ["애플", "AAPL", "Apple", "NASDAQ"],
  ["마이크로소프트", "MSFT", "Microsoft", "NASDAQ"],
  ["아마존", "AMZN", "Amazon", "NASDAQ"],
  ["테슬라", "TSLA", "Tesla", "NASDAQ"],
  ["삼성전자", "005930", "Samsung Electronics", "KOSPI"],
  ["SK하이닉스", "000660", "SK hynix", "KOSPI"],
  ["LG에너지솔루션", "373220", "LG Energy Solution", "KOSPI"],
  ["삼성바이오로직스", "207940", "Samsung Biologics", "KOSPI"],
  ["삼성전자우", "005935", "Samsung Elec. Pref.", "KOSPI"],
  ["현대차", "005380", "Hyundai Motor", "KOSPI"],
  ["셀트리온", "068270", "Celltrion", "KOSPI"],
  ["기아", "000270", "Kia", "KOSPI"],
  ["KB금융", "105560", "KB Financial", "KOSPI"],
  ["네이버", "035420", "NAVER", "KOSPI"],
  ["삼성물산", "028260", "Samsung C&T", "KOSPI"],
  ["현대모비스", "012330", "Hyundai Mobis", "KOSPI"],
  ["POSCO홀딩스", "005490", "POSCO Holdings", "KOSPI"],
  ["삼성SDI", "006400", "Samsung SDI", "KOSPI"],
  ["LG화학", "051910", "LG Chem", "KOSPI"],
  ["카카오", "035720", "Kakao", "KOSPI"],
  ["삼성전기", "009150", "Samsung Electro-Mechanics", "KOSPI"],
  ["카카오뱅크", "323410", "KakaoBank", "KOSPI"],
  ["에코프로비엠", "247540", "Ecopro BM", "KOSDAQ"],
  ["에코프로", "086520", "Ecopro", "KOSDAQ"],
];

export const DEMO_STOCKS: readonly Stock[] = SEEDS.map(([name, code, nameEn, market], index) => ({
  name,
  code,
  nameEn,
  market,
  rank: index + 1,
}));

/** 눌러 보기 예시 — 각 규칙을 하나씩 보여 준다 */
export const EXAMPLE_QUERIES: { query: string; hint: string }[] = [
  { query: "ㅅㅅ", hint: "초성" },
  { query: "삼성", hint: "등급 · 시총순" },
  { query: "에코프로", hint: "완전 일치가 시총보다 먼저" },
  { query: ":0059", hint: "코드만" },
  { query: "@a", hint: "해외 티커만" },
  { query: ">ㅎㄷ", hint: "이름만" },
];
