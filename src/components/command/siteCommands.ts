// 사이트 ⌘K 팔레트의 명령 목록과 검색. 검색 규칙은 lib/search/hangul.ts(초성 · 등급)를 같이 쓴다.

import { CASE_IDS, casePath, isCaseId, type CaseId } from "../../data/cases/ids";
import { PROJECTS, type MainProject, type Project } from "../../data/projects";
import { matchText, type MatchGrade, type TextMatch } from "../../lib/search/hangul";

export const CONTACT_EMAIL = "9511dasole@gmail.com";

export type CommandRun =
  | { type: "section"; id: string }
  | { type: "route"; to: string }
  | { type: "open"; href: string }
  | { type: "copy"; text: string; done: string };

export interface SiteCommand {
  id: string;
  group: CommandGroup;
  label: string;
  /** 오른쪽에 작게 붙는 설명 */
  hint?: string;
  /** 제목 외에 검색에 걸리게 할 말(보이지 않는다) */
  keywords: string[];
  run: CommandRun;
}

export type CommandGroup = "프로젝트" | "이동" | "바로 실행";

export const GROUP_ORDER: CommandGroup[] = ["프로젝트", "이동", "바로 실행"];

// 상세 페이지가 있는 프로젝트는 모두 대표·주요 프로젝트(main)다.
type CaseProject = MainProject & { id: CaseId };

const isCaseProject = (project: Project): project is CaseProject =>
  project.tier === "main" && isCaseId(project.id);

const projectCommands: SiteCommand[] = PROJECTS.filter(isCaseProject)
  .sort((a, b) => CASE_IDS.indexOf(a.id) - CASE_IDS.indexOf(b.id))
  .map((project) => ({
    id: `project-${project.id}`,
    group: "프로젝트",
    label: project.title,
    hint: project.category,
    keywords: [project.category, ...project.stack.map((item) => item.name), "프로젝트", "상세"],
    run: { type: "route", to: casePath(project.id) },
  }));

const sectionCommands: SiteCommand[] = (
  [
  { id: "home", label: "처음 화면", hint: "소개", keywords: ["홈", "소개", "home"], run: { type: "section", id: "home" } },
  { id: "services", label: "숫자로 보는 작업", hint: "핵심 수치", keywords: ["수치", "성과", "services"], run: { type: "section", id: "services" } },
  { id: "skills", label: "기술 스택", hint: "주력 · 경험", keywords: ["스킬", "skill", "기술"], run: { type: "section", id: "skills" } },
  { id: "portfolio", label: "프로젝트 목록", hint: "전체 프로젝트", keywords: ["포트폴리오", "portfolio", "작업"], run: { type: "section", id: "portfolio" } },
  { id: "contact", label: "연락하기", hint: "문의 메일 보내기", keywords: ["문의", "메일", "contact", "연락"], run: { type: "section", id: "contact" } },
  ] satisfies Omit<SiteCommand, "group">[]
).map((command) => ({ ...command, group: "이동" }));

const actionCommands: SiteCommand[] = (
  [
  {
    id: "pdf",
    label: "포트폴리오 PDF 열기",
    hint: "새 창",
    keywords: ["이력서", "pdf", "다운로드", "resume"],
    run: { type: "open", href: "/portfolio_HDS.pdf" },
  },
  {
    id: "copy-email",
    label: "이메일 주소 복사",
    hint: CONTACT_EMAIL,
    keywords: ["메일", "email", "연락처", "복사"],
    run: { type: "copy", text: CONTACT_EMAIL, done: "이메일 주소를 복사했습니다" },
  },
  {
    id: "github",
    label: "GitHub 열기",
    hint: "새 창",
    keywords: ["깃허브", "코드", "github"],
    run: { type: "open", href: "https://github.com/9511dasol" },
  },
  ] satisfies Omit<SiteCommand, "group">[]
).map((command) => ({ ...command, group: "바로 실행" }));

export const SITE_COMMANDS: readonly SiteCommand[] = [
  ...projectCommands,
  ...sectionCommands,
  ...actionCommands,
];

export interface CommandHit {
  command: SiteCommand;
  grade: MatchGrade;
  /** 제목에서 일치한 구간. 키워드로만 걸렸으면 null */
  labelMatch: TextMatch | null;
}

/**
 * 제목 · 키워드 중 가장 좋은 등급으로 매긴다. 같은 등급이면 제목 일치를 먼저,
 * 그다음 원래 순서(묶음 순서)대로 둔다. 검색어가 없으면 전부 원래 순서로 보여 준다.
 */
export const searchCommands = (query: string): CommandHit[] => {
  const order = (command: SiteCommand) =>
    GROUP_ORDER.indexOf(command.group) * 100 + SITE_COMMANDS.indexOf(command);

  if (!query.trim()) {
    return [...SITE_COMMANDS]
      .sort((a, b) => order(a) - order(b))
      .map((command) => ({ command, grade: 0, labelMatch: null }));
  }

  const hits: (CommandHit & { byLabel: boolean })[] = [];
  for (const command of SITE_COMMANDS) {
    const labelMatch = matchText(command.label, query);
    const keywordGrade = command.keywords.reduce<MatchGrade | null>((best, word) => {
      const match = matchText(word, query);
      return match && (best === null || match.grade < best) ? match.grade : best;
    }, null);
    if (!labelMatch && keywordGrade === null) continue;
    const grade = Math.min(labelMatch?.grade ?? 2, keywordGrade ?? 2) as MatchGrade;
    hits.push({ command, grade, labelMatch, byLabel: labelMatch !== null && labelMatch.grade === grade });
  }

  return hits
    .sort(
      (a, b) =>
        a.grade - b.grade ||
        Number(b.byLabel) - Number(a.byLabel) ||
        order(a.command) - order(b.command),
    )
    .map(({ command, grade, labelMatch }) => ({ command, grade, labelMatch }));
};
