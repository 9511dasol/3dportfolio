import { describe, expect, it } from "vitest";
import { CASE_IDS, casePath } from "../../data/cases/ids";
import { getCase } from "../../data/cases";
import { GROUP_ORDER, SITE_COMMANDS, searchCommands } from "./siteCommands";

const ids = (query: string) => searchCommands(query).map((hit) => hit.command.id);

describe("searchCommands", () => {
  it("검색어가 없으면 모든 명령을 묶음 순서대로 보여 준다", () => {
    const hits = searchCommands("");
    expect(hits).toHaveLength(SITE_COMMANDS.length);
    const groups = hits.map((hit) => GROUP_ORDER.indexOf(hit.command.group));
    expect(groups).toEqual([...groups].sort((a, b) => a - b));
    expect(hits.every((hit) => hit.labelMatch === null)).toBe(true);
  });

  it("공백만 입력해도 전체 목록을 보여 준다", () => {
    expect(searchCommands("   ")).toHaveLength(SITE_COMMANDS.length);
  });

  it("초성 'ㅇㄹ'을 입력하면 연락하기가 맨 위에 온다", () => {
    const [first] = searchCommands("ㅇㄹ");
    expect(first.command.label).toBe("연락하기");
    expect(first.labelMatch).not.toBeNull();
  });

  it("같은 등급이면 제목 일치가 키워드 일치보다 먼저 온다", () => {
    // '포트'는 PDF 명령의 제목(앞부분)과 프로젝트 목록의 키워드 '포트폴리오'(앞부분)에 같은 등급으로 걸린다.
    const result = ids("포트");
    expect(result.indexOf("pdf")).toBeGreaterThanOrEqual(0);
    expect(result.indexOf("portfolio")).toBeGreaterThanOrEqual(0);
    expect(result.indexOf("pdf")).toBeLessThan(result.indexOf("portfolio"));
  });

  it("띄어쓰기 없이 '기술스택'을 입력해도 기술 스택이 맨 위에 온다", () => {
    const [first] = searchCommands("기술스택");
    expect(first.command.label).toBe("기술 스택");
    expect(first.grade).toBe(0);
  });

  it("'aiot21 stock'으로 AIOT21 Stock 프로젝트를 찾는다", () => {
    const [first] = searchCommands("aiot21 stock");
    expect(first.command.label).toBe("AIOT21 Stock");
    expect(first.command.run).toEqual({ type: "route", to: "/projects/aiot21-stock" });
  });

  it("키워드로만 걸리면 강조 구간 없이 결과에 넣는다", () => {
    const hits = searchCommands("이력서");
    expect(hits.map((hit) => hit.command.id)).toEqual(["pdf"]);
    expect(hits[0].labelMatch).toBeNull();
  });

  it("아무것에도 걸리지 않으면 빈 목록을 돌려준다", () => {
    expect(searchCommands("zzzz없는말")).toEqual([]);
  });
});

describe("SITE_COMMANDS", () => {
  it("명령 id가 겹치지 않는다", () => {
    const all = SITE_COMMANDS.map((command) => command.id);
    expect(new Set(all).size).toBe(all.length);
  });

  it("상세 페이지가 있는 프로젝트마다 명령이 하나씩 CASE_IDS 순서로 있다", () => {
    const routes = SITE_COMMANDS.filter((command) => command.group === "프로젝트").map((command) =>
      command.run.type === "route" ? command.run.to : null,
    );
    expect(routes).toEqual(CASE_IDS.map(casePath));
  });

  it("프로젝트 명령은 모두 실제 상세 데이터가 있는 경로로 이동한다", () => {
    for (const command of SITE_COMMANDS.filter((item) => item.group === "프로젝트")) {
      expect(command.run.type).toBe("route");
      if (command.run.type !== "route") continue;
      const match = /^\/projects\/([^/]+)$/.exec(command.run.to);
      expect(match, command.run.to).not.toBeNull();
      expect(getCase(match?.[1])?.title).toBe(command.label);
    }
  });

  it("새 창으로 여는 외부 주소는 https다", () => {
    for (const command of SITE_COMMANDS) {
      if (command.run.type === "open" && !command.run.href.startsWith("/")) {
        expect(command.run.href).toMatch(/^https:\/\//);
      }
    }
  });
});
