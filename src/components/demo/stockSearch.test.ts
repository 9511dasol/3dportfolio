import { describe, expect, it } from "vitest";
import { DEMO_STOCKS } from "./stockData";
import { GROUP_LIMIT, modeLabel, parseQuery, searchStocks, type StockSearchResult } from "./stockSearch";

const search = (raw: string) => searchStocks(DEMO_STOCKS, raw);

/** 그룹 키별 종목 이름 목록 */
const names = (result: StockSearchResult, key: "name" | "code"): string[] =>
  result.groups.find((group) => group.key === key)?.hits.map((hit) => hit.stock.name) ?? [];

describe("parseQuery 접두어", () => {
  it("> 는 이름 · 초성 검색이다", () => {
    expect(parseQuery(">삼성")).toEqual({ prefix: ">", query: "삼성", scope: "name", mode: "name" });
    expect(parseQuery(">ㅅㅅ").mode).toBe("initials");
    expect(parseQuery(">삼ㅅ").mode).toBe("initials");
  });

  it(": 는 종목 코드 검색이다", () => {
    expect(parseQuery(":005930")).toEqual({ prefix: ":", query: "005930", scope: "code", mode: "code" });
  });

  it("@ 는 해외 티커 검색이다", () => {
    expect(parseQuery("@NVDA")).toEqual({ prefix: "@", query: "NVDA", scope: "ticker", mode: "ticker" });
  });

  it("접두어 앞뒤 공백을 지운다", () => {
    expect(parseQuery("   > 삼성  ")).toEqual({ prefix: ">", query: "삼성", scope: "name", mode: "name" });
    expect(parseQuery("  :0059").prefix).toBe(":");
  });

  it("접두어만 입력하면 검색어는 비어 있고 범위는 유지한다", () => {
    expect(parseQuery(">")).toEqual({ prefix: ">", query: "", scope: "name", mode: "name" });
    expect(parseQuery(":")).toMatchObject({ query: "", scope: "code", mode: "code" });
    expect(parseQuery(" @ ")).toMatchObject({ query: "", scope: "ticker", mode: "ticker" });
  });

  it("접두어 범위가 정해지면 모양과 상관없이 그 모드다", () => {
    expect(parseQuery(":ㅅㅅ").mode).toBe("code");
    expect(parseQuery("@005930").mode).toBe("ticker");
  });

  it("중간에 있는 기호는 접두어가 아니다", () => {
    expect(parseQuery("삼성>")).toMatchObject({ prefix: null, query: "삼성>", scope: "all" });
  });
});

describe("parseQuery 모드 감지", () => {
  it("빈 입력은 이름 모드다", () => {
    expect(parseQuery("")).toEqual({ prefix: null, query: "", scope: "all", mode: "name" });
    expect(parseQuery("   ").mode).toBe("name");
  });

  it("초성만 입력하면 초성 모드로 해석한다", () => {
    expect(parseQuery("ㅅㅅ").mode).toBe("initials");
    expect(parseQuery("ㅅ ㅅ").mode).toBe("initials");
  });

  it("초성과 완성 글자가 섞이면 초성 모드다", () => {
    expect(parseQuery("삼ㅅ").mode).toBe("initials");
  });

  it("1–6자리 숫자는 코드 모드다", () => {
    expect(parseQuery("0").mode).toBe("code");
    expect(parseQuery("005930").mode).toBe("code");
  });

  it("7자리 이상 숫자는 코드 모드가 아니다", () => {
    expect(parseQuery("0059301").mode).toBe("name");
  });

  it("영문만 입력하면 영문 · 티커 모드다", () => {
    expect(parseQuery("NVDA").mode).toBe("ticker");
    expect(parseQuery("samsung e").mode).toBe("ticker");
    expect(parseQuery("Samsung C&T").mode).toBe("ticker");
  });

  it("한글이나 한글 · 영문 혼합은 이름 모드다", () => {
    expect(parseQuery("삼성").mode).toBe("name");
    expect(parseQuery("SK하이").mode).toBe("name");
  });

  it("앞뒤 공백을 지운 검색어를 돌려준다", () => {
    expect(parseQuery("  삼성  ").query).toBe("삼성");
  });
});

describe("searchStocks 그룹", () => {
  it("빈 검색어는 결과가 없다", () => {
    expect(search("")).toMatchObject({ groups: [], total: 0 });
    expect(search(">")).toMatchObject({ groups: [], total: 0 });
  });

  it("맞는 종목이 없으면 그룹도 없다", () => {
    expect(search("없는종목")).toMatchObject({ groups: [], total: 0 });
  });

  it("이름 일치는 이름 · 초성 그룹에 넣는다", () => {
    const result = search("현대");
    expect(result.groups.map((group) => group.label)).toEqual(["이름 · 초성 일치"]);
    expect(names(result, "name")).toEqual(["현대차", "현대모비스"]);
    expect(result.total).toBe(2);
  });

  it("코드 일치는 코드 · 해외 티커 그룹에 넣는다", () => {
    const result = search("0059");
    expect(result.groups.map((group) => group.label)).toEqual(["코드 · 해외 티커"]);
    expect(names(result, "code")).toEqual(["삼성전자", "삼성전자우"]);
    expect(result.groups[0].hits[0]).toMatchObject({ field: "code", match: { start: 0, end: 4 } });
  });

  it("그룹마다 최대 GROUP_LIMIT개만 보여 준다", () => {
    expect(GROUP_LIMIT).toBe(5);
    // ㅅㅅ으로 시작하는 이름은 6개(삼성전기까지) — 순위가 가장 낮은 삼성전기가 빠진다.
    const result = search("ㅅㅅ");
    expect(names(result, "name")).toEqual(["삼성전자", "삼성바이오로직스", "삼성전자우", "삼성물산", "삼성SDI"]);
    expect(result.total).toBe(5);
  });

  it("코드 그룹도 GROUP_LIMIT개에서 자른다", () => {
    const result = search("00");
    expect(names(result, "code")).toEqual(["삼성전자", "SK하이닉스", "삼성전자우", "현대차", "기아"]);
  });

  it("total은 보여 주는 결과 수의 합이다", () => {
    const result = search("삼성");
    expect(result.total).toBe(result.groups.reduce((sum, group) => sum + group.hits.length, 0));
  });
});

describe("searchStocks 정렬", () => {
  it("완전 일치를 순위와 상관없이 맨 위에 둔다", () => {
    // 에코프로(25위)는 완전 일치, 에코프로비엠(24위)은 앞부분 일치
    const hits = search("에코프로").groups[0].hits;
    expect(hits.map((hit) => [hit.stock.name, hit.grade])).toEqual([
      ["에코프로", 0],
      ["에코프로비엠", 1],
    ]);
  });

  it("앞부분 일치를 순위가 높은 부분 일치보다 위에 둔다", () => {
    // 마이크로소프트(3위)는 중간에 ㅋ, 카카오(21위) · 카카오뱅크(23위)는 ㅋ로 시작
    const hits = search("ㅋ").groups[0].hits;
    expect(hits.map((hit) => [hit.stock.name, hit.grade])).toEqual([
      ["카카오", 1],
      ["카카오뱅크", 1],
      ["마이크로소프트", 2],
      ["에코프로비엠", 2],
      ["에코프로", 2],
    ]);
  });

  it("같은 등급 안에서는 시가총액 순이다", () => {
    const hits = search("전자").groups[0].hits;
    expect(hits.map((hit) => hit.stock.name)).toEqual(["삼성전자", "삼성전자우"]);
    expect(hits.every((hit) => hit.grade === 2)).toBe(true);
  });
});

describe("searchStocks 중복 제거", () => {
  it("이름과 영문 이름이 모두 맞아도 이름 그룹에만 한 번 나온다", () => {
    const result = search("sk");
    expect(names(result, "name")).toEqual(["SK하이닉스"]);
    expect(names(result, "code")).toEqual([]);
    expect(result.total).toBe(1);
  });

  it("한 종목은 두 그룹에 겹치지 않는다", () => {
    for (const query of ["삼성", "LG", "ㅅ", "0", "a", "s"]) {
      const result = search(query);
      const all = result.groups.flatMap((group) => group.hits.map((hit) => hit.stock.code));
      expect(new Set(all).size).toBe(all.length);
    }
  });
});

describe("searchStocks 범위", () => {
  it("통합 검색은 국내 종목의 영문 이름도 본다", () => {
    const result = search("samsung");
    expect(names(result, "code")).toEqual(["삼성전자", "삼성바이오로직스", "삼성전자우", "삼성물산", "삼성SDI"]);
    expect(result.groups[0].hits.every((hit) => hit.field === "nameEn")).toBe(true);
  });

  it("영문 이름 강조 구간에 공백이 포함된다", () => {
    const hit = search("samsung e").groups[0].hits[0];
    expect(hit).toMatchObject({ field: "nameEn", match: { start: 0, end: 9 } });
    expect(hit.stock.nameEn.slice(hit.match.start, hit.match.end)).toBe("Samsung E");
  });

  it("> 는 이름만 보고 티커 · 코드는 보지 않는다", () => {
    expect(search(">nvda").total).toBe(0);
    expect(search(">005930").total).toBe(0);
    expect(names(search(">ㅇㅍ"), "name")).toEqual(["애플"]);
  });

  it(": 는 국내 코드만 보고 해외 티커 · 영문 이름은 보지 않는다", () => {
    expect(search(":nvda").total).toBe(0);
    expect(search(":samsung").total).toBe(0);
    expect(search(":삼성").total).toBe(0);
    expect(names(search(":005930"), "code")).toEqual(["삼성전자"]);
    expect(search(":005930").groups[0].hits[0].grade).toBe(0);
  });

  it(": 는 코드 중간 일치를 받지 않는다", () => {
    expect(search(":5930").total).toBe(0);
  });

  it("@ 는 해외 티커 · 영문 이름만 본다", () => {
    expect(search("@엔비").total).toBe(0);
    expect(search("@samsung").total).toBe(0);
    expect(search("@005930").total).toBe(0);
    expect(search("@nv").groups[0].hits[0]).toMatchObject({ field: "code", grade: 1 });
    expect(search("@aapl").groups[0].hits[0]).toMatchObject({ field: "code", grade: 0 });
  });

  it("@ 로 해외 종목의 영문 이름을 찾는다", () => {
    const hit = search("@nvidia").groups[0].hits[0];
    expect(hit).toMatchObject({ field: "nameEn", grade: 0 });
    expect(hit.stock.code).toBe("NVDA");
  });

  it("해외 종목도 통합 검색에서 한글 이름으로 찾는다", () => {
    expect(names(search("테슬"), "name")).toEqual(["테슬라"]);
  });
});

describe("modeLabel", () => {
  it("초성 모드는 해석한 초성을 함께 보여 준다", () => {
    expect(modeLabel("initials", "ㅅㅅ")).toBe("초성 ㅅㅅ");
    expect(modeLabel("initials", "삼ㅅ")).toBe("초성 ㅅㅅ");
    expect(modeLabel("initials", "ㅅ ㅅ")).toBe("초성 ㅅㅅ");
  });

  it("나머지 모드 이름을 보여 준다", () => {
    expect(modeLabel("code", "005930")).toBe("코드");
    expect(modeLabel("ticker", "NVDA")).toBe("영문 · 티커");
    expect(modeLabel("name", "삼성")).toBe("이름");
  });
});
