// 데이터(src/data) 무결성 — 상세 페이지 · 홈 목록이 가리키는 id · 이미지 · 링크가 실제로 있는지 본다.
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { join, resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { CASE_IDS } from "./cases/ids";
import { CASE_LIST } from "./cases";
import type { CaseDemoId } from "./cases/types";
import { PROJECTS } from "./projects";

const ROOT = resolve(__dirname, "../..");
const PUBLIC = join(ROOT, "public");
const SRC_DIR = join(ROOT, "src");

// ProjectDetail.tsx의 DEMOS에 등록된 데모. CaseDemoId가 늘면 타입 검사에서 걸린다.
const KNOWN_DEMOS = { "stock-palette": true } satisfies Record<CaseDemoId, true>;

/** "./img/a.png" · "/img/a.png" → public 아래 실제 파일 경로 */
const publicFile = (src: string) => join(PUBLIC, src.replace(/^\.?\//, ""));

const listFiles = (dir: string): string[] =>
  readdirSync(dir).flatMap((name) => {
    const full = join(dir, name);
    return statSync(full).isDirectory() ? listFiles(full) : [full];
  });

describe("CASE_IDS와 projects.json", () => {
  it.each(CASE_IDS)("%s가 projects.json에 대표·주요(main) 프로젝트로 있다", (id) => {
    const project = PROJECTS.find((item) => item.id === id);
    expect(project).toBeDefined();
    expect(project?.tier).toBe("main");
  });

  it("projects.json의 id가 겹치지 않는다", () => {
    const all = PROJECTS.map((project) => project.id);
    expect(new Set(all).size).toBe(all.length);
  });

  it("projects.json의 대표 이미지와 기술 아이콘 파일이 public에 있다", () => {
    const missing: string[] = [];
    for (const project of PROJECTS) {
      const paths = [project.img];
      if (project.tier === "main") {
        for (const item of [...project.stack, ...(project.integrated ?? [])]) {
          if (item.icon) paths.push(item.icon);
        }
      }
      for (const path of paths) if (!existsSync(publicFile(path))) missing.push(`${project.id}: ${path}`);
    }
    expect(missing).toEqual([]);
  });

  it("projects.json의 링크는 https이고 링크 종류는 service 또는 code다", () => {
    for (const project of PROJECTS) {
      if (project.link) expect(project.link).toMatch(/^https:\/\//);
      if (project.linkType) expect(["service", "code"]).toContain(project.linkType);
    }
  });
});

describe.each(CASE_LIST.map((data) => [data.id, data] as const))("상세 데이터 %s", (id, data) => {
  it("id가 CASE_IDS 순서 자리와 같다", () => {
    expect(CASE_IDS[CASE_LIST.indexOf(data)]).toBe(id);
  });

  it("제목 · 소개 · STAR 네 문단이 비어 있지 않다", () => {
    for (const text of [data.title, data.summary, ...Object.values(data.star)]) {
      expect(text.trim()).not.toBe("");
    }
    expect(Object.keys(data.star).sort()).toEqual(["action", "problem", "result", "situation"]);
  });

  // 측정한 수치가 없는 프로젝트(factorylens)는 일부러 비워 두므로 0개도 허용한다.
  it("핵심 수치는 4개 이하이고 값과 설명이 있다", () => {
    expect(data.metrics.length).toBeLessThanOrEqual(4);
    for (const metric of data.metrics) {
      expect(metric.value.trim()).not.toBe("");
      expect(metric.label.trim()).not.toBe("");
    }
  });

  it("링크는 https이고 종류는 service 또는 code다", () => {
    for (const link of data.links) {
      expect(link.label.trim()).not.toBe("");
      expect(link.href).toMatch(/^https:\/\//);
      expect(["service", "code"]).toContain(link.kind);
    }
  });

  it("그림 파일이 public에 있고 크기 · 대체 텍스트가 있다", () => {
    for (const figure of data.figures ?? []) {
      expect(figure.src).toMatch(/^\//);
      expect(existsSync(publicFile(figure.src)), figure.src).toBe(true);
      expect(figure.alt.trim()).not.toBe("");
      expect(figure.width).toBeGreaterThan(0);
      expect(figure.height).toBeGreaterThan(0);
      if (figure.href) expect(figure.href).toMatch(/^https:\/\//);
    }
  });

  it("데모가 있으면 등록된 데모다", () => {
    if (data.demo) expect(Object.keys(KNOWN_DEMOS)).toContain(data.demo);
  });

  it("직접 한 일이 하나 이상 있다", () => {
    expect(data.contributions.mine.length).toBeGreaterThan(0);
  });
});

// 이 파일 자체에 걸리지 않게 금지어를 유니코드 이스케이프로 적는다(테스트 파일은 검사에서 뺀다)
const FORBIDDEN = ["\uCC3D\uC5C5", "\uBAA8\uB450\uC758"];
// 예외 하나: 프리랜서 소개(/freelance)에는 모두의 창업 2기 참여를 한 줄로 표시하기로 사용자가 결정(2026-12-21).
// 홈 · 상세 · 회사용 자료에는 계속 금지. src/data/freelance.ts의 그 한 줄(아래 문구)만 빼고 검사한다 —
// 같은 파일이라도 다른 곳에 금지어가 있으면 걸린다. (테스트 파일 Freelance.test.tsx는 원래 검사 대상이 아니다.)
const ALLOWED_IN_FREELANCE = "\uBAA8\uB450\uC758 \uCC3D\uC5C5 2\uAE30 \uC120\uC815 \u00B7 1\uB77C\uC6B4\uB4DC \uCC38\uC5EC";
const FREELANCE_DATA = join(SRC_DIR, "data", "freelance.ts");

describe("금지어", () => {
  it("src 아래 모든 소스 · 스타일 · 데이터와 index.html 어디에도 금지어가 없다", () => {
    const files = [
      ...listFiles(SRC_DIR).filter(
        (file) => /\.(ts|tsx|js|jsx|json|css|html|md)$/.test(file) && !/\.test\.[jt]sx?$/.test(file),
      ),
      join(ROOT, "index.html"),
    ];
    // 검사 대상이 실제로 잡혔는지(경로 실수로 빈 목록이 되어 통과하지 않게) 확인한다.
    expect(files.some((file) => file.endsWith(join("src", "data", "projects.ts")))).toBe(true);
    expect(files.some((file) => file.endsWith(join("src", "App.tsx")))).toBe(true);
    const found = files.flatMap((file) => {
      const raw = readFileSync(file, "utf8");
      const text = file === FREELANCE_DATA ? raw.split(ALLOWED_IN_FREELANCE).join("") : raw;
      return FORBIDDEN.filter((word) => text.includes(word)).map((word) => `${file}: ${word}`);
    });
    expect(found).toEqual([]);
  });
});
