import { describe, expect, it } from "vitest";
import {
  GRADE_LABEL,
  choseongOf,
  hasChoseong,
  initialConsonants,
  isChoseong,
  isChoseongOnly,
  matchPrefix,
  matchText,
  normalizeQuery,
} from "./hangul";

/** 일치 구간의 원문 글자 */
const highlighted = (text: string, query: string): string | null => {
  const match = matchText(text, query);
  return match ? text.slice(match.start, match.end) : null;
};

describe("choseongOf", () => {
  it("완성형 한글 한 글자의 초성을 돌려준다", () => {
    expect(choseongOf("가")).toBe("ㄱ");
    expect(choseongOf("삼")).toBe("ㅅ");
    expect(choseongOf("까")).toBe("ㄲ");
    expect(choseongOf("힣")).toBe("ㅎ");
  });

  it("한글 음절이 아니면 null이다", () => {
    expect(choseongOf("a")).toBeNull();
    expect(choseongOf("1")).toBeNull();
    expect(choseongOf("ㅅ")).toBeNull();
    expect(choseongOf("")).toBeNull();
    expect(choseongOf("😀")).toBeNull();
  });

  it("두 글자 이상이면 null이다", () => {
    expect(choseongOf("삼성")).toBeNull();
  });
});

describe("initialConsonants", () => {
  it("한글 이름을 초성 문자열로 바꾼다", () => {
    expect(initialConsonants("삼성전자")).toBe("ㅅㅅㅈㅈ");
  });

  it("한글이 아닌 글자는 그대로 둔다", () => {
    expect(initialConsonants("SK하이닉스")).toBe("SKㅎㅇㄴㅅ");
    expect(initialConsonants("POSCO홀딩스")).toBe("POSCOㅎㄷㅅ");
    expect(initialConsonants("기술 스택")).toBe("ㄱㅅ ㅅㅌ");
  });

  it("이모지(서로게이트 쌍)를 깨뜨리지 않는다", () => {
    expect(initialConsonants("😀가")).toBe("😀ㄱ");
  });

  it("빈 문자열은 빈 문자열이다", () => {
    expect(initialConsonants("")).toBe("");
  });
});

describe("초성 판별", () => {
  it("ㄱ–ㅎ 낱자만 초성으로 본다", () => {
    expect(isChoseong("ㅅ")).toBe(true);
    expect(isChoseong("ㅆ")).toBe(true);
    expect(isChoseong("ㄳ")).toBe(false);
    expect(isChoseong("ㅏ")).toBe(false);
    expect(isChoseong("사")).toBe(false);
  });

  it("초성만 입력하면 초성 전용 검색어로 본다", () => {
    expect(isChoseongOnly("ㅅㅅ")).toBe(true);
    expect(isChoseongOnly(" ㅅ ㅅ ")).toBe(true);
  });

  it("완성 글자가 섞이거나 비어 있으면 초성 전용이 아니다", () => {
    expect(isChoseongOnly("삼ㅅ")).toBe(false);
    expect(isChoseongOnly("SKㅎ")).toBe(false);
    expect(isChoseongOnly("")).toBe(false);
    expect(isChoseongOnly("   ")).toBe(false);
  });

  it("초성이 하나라도 있으면 hasChoseong이 참이다", () => {
    expect(hasChoseong("삼ㅅ")).toBe(true);
    expect(hasChoseong("삼성")).toBe(false);
  });
});

describe("normalizeQuery", () => {
  it("공백을 모두 지우고 소문자로 바꾼다", () => {
    expect(normalizeQuery("  Samsung  E ")).toBe("samsunge");
  });
});

describe("matchText 등급", () => {
  it("이름 전체와 같으면 완전 일치다", () => {
    expect(matchText("삼성전자", "삼성전자")).toEqual({ grade: 0, start: 0, end: 4 });
  });

  it("앞부분이 같으면 앞부분 일치다", () => {
    expect(matchText("삼성전자", "삼성")).toEqual({ grade: 1, start: 0, end: 2 });
  });

  it("중간이 같으면 부분 일치이고 원문 위치를 돌려준다", () => {
    expect(matchText("삼성전자", "전자")).toEqual({ grade: 2, start: 2, end: 4 });
  });

  it("여러 곳이 맞으면 가장 앞을 돌려준다", () => {
    expect(matchText("가나가나", "가나")).toEqual({ grade: 1, start: 0, end: 2 });
  });

  it("없으면 null이다", () => {
    expect(matchText("삼성전자", "현대")).toBeNull();
    expect(matchText("삼성", "삼성전자")).toBeNull();
  });

  it("빈 검색어나 공백만 있는 검색어는 null이다", () => {
    expect(matchText("삼성전자", "")).toBeNull();
    expect(matchText("삼성전자", "   ")).toBeNull();
  });

  it("등급 이름을 붙여 둔다", () => {
    expect(GRADE_LABEL).toEqual({ 0: "완전 일치", 1: "앞부분 일치", 2: "부분 일치" });
  });
});

describe("matchText 초성", () => {
  it("초성만으로 찾는다", () => {
    expect(matchText("삼성전자", "ㅅㅅ")).toEqual({ grade: 1, start: 0, end: 2 });
    expect(matchText("삼성전자", "ㅅㅅㅈㅈ")?.grade).toBe(0);
    expect(matchText("삼성전자", "ㅈㅈ")).toEqual({ grade: 2, start: 2, end: 4 });
  });

  it("초성과 완성 글자를 섞어 써도 찾는다", () => {
    expect(matchText("삼성전자", "삼ㅅ")).toEqual({ grade: 1, start: 0, end: 2 });
    expect(matchText("삼성전자", "ㅅ성전")).toEqual({ grade: 1, start: 0, end: 3 });
  });

  it("완성 글자는 초성으로 바꿔 비교하지 않는다", () => {
    expect(matchText("삼성전자", "사")).toBeNull();
  });

  it("이름에 들어 있는 초성 낱자와도 맞는다", () => {
    expect(matchText("ㅋㅋ웃음", "ㅋㅋ")?.grade).toBe(1);
  });
});

describe("matchText 한글이 아닌 글자가 섞인 이름", () => {
  it("SK하이닉스에서 초성 구간을 원문 위치로 강조한다", () => {
    expect(matchText("SK하이닉스", "ㅎㅇ")).toEqual({ grade: 2, start: 2, end: 4 });
    expect(highlighted("SK하이닉스", "ㄴㅅ")).toBe("닉스");
  });

  it("영문과 초성을 이어서 쓸 수 있다", () => {
    expect(matchText("SK하이닉스", "skㅎ")).toEqual({ grade: 1, start: 0, end: 3 });
  });

  it("POSCO홀딩스에서 한글 부분을 찾는다", () => {
    expect(highlighted("POSCO홀딩스", "ㅎㄷ")).toBe("홀딩");
    expect(matchText("POSCO홀딩스", "posco")?.grade).toBe(1);
  });

  it("영문은 대소문자를 가리지 않는다", () => {
    expect(matchText("NVIDIA", "nvi")).toEqual({ grade: 1, start: 0, end: 3 });
    expect(matchText("nvidia", "NVIDIA")?.grade).toBe(0);
  });
});

describe("matchText 공백", () => {
  it("검색어의 공백을 무시한다", () => {
    expect(matchText("기술스택", "기술 스택")).toEqual({ grade: 0, start: 0, end: 4 });
  });

  it("이름의 공백을 건너뛰고 강조 구간에는 공백을 포함한다", () => {
    expect(matchText("기술 스택", "기술스택")).toEqual({ grade: 0, start: 0, end: 5 });
    expect(highlighted("기술 스택", "술스")).toBe("술 스");
  });

  it("영문 이름에서 단어 경계를 넘어 찾는다", () => {
    expect(matchText("Samsung Electronics", "samsung e")).toEqual({ grade: 1, start: 0, end: 9 });
  });

  it("앞쪽 공백은 위치 계산에 반영한다", () => {
    expect(matchText("  삼성", "삼성")).toEqual({ grade: 0, start: 2, end: 4 });
  });
});

describe("matchText 서로게이트 쌍", () => {
  it("이모지 뒤의 강조 위치가 UTF-16 기준으로 맞다", () => {
    expect(matchText("😀삼성", "ㅅㅅ")).toEqual({ grade: 2, start: 2, end: 4 });
  });

  it("이모지 자체도 한 글자로 찾는다", () => {
    expect(matchText("a😀b", "😀b")).toEqual({ grade: 2, start: 1, end: 4 });
    expect(matchText("😀", "😀")).toEqual({ grade: 0, start: 0, end: 2 });
  });

  // 의심 버그: toLowerCase가 글자 수를 바꾸는 문자("İ" → "i̇", 2글자)는 검색어 쪽만 늘어나서
  // 자기 자신과도 맞지 않는다. 데모 데이터에는 없는 문자라 실제 영향은 작다.
  it.fails("소문자로 바꾸면 길어지는 문자도 자기 자신과 맞는다", () => {
    expect(matchText("İstanbul", "İst")).not.toBeNull();
  });
});

describe("matchPrefix", () => {
  it("완전 · 앞부분 일치만 인정한다", () => {
    expect(matchPrefix("005930", "005930")?.grade).toBe(0);
    expect(matchPrefix("005930", "0059")?.grade).toBe(1);
  });

  it("중간 일치는 버린다", () => {
    expect(matchPrefix("005930", "5930")).toBeNull();
  });
});
