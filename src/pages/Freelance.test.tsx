import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { existsSync } from "node:fs";
import { join, resolve } from "node:path";
import { Link, MemoryRouter, Route, Routes } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CONTACT_KINDS } from "../../api/contact";
import { CASE_LIST } from "../data/cases";
import * as copy from "../data/freelance";
import { FREELANCE_KINDS, FREELANCE_TITLE, FREELANCE_WORKS } from "../data/freelance";
import Freelance from "./Freelance";
import ProjectDetail from "./ProjectDetail";

const PUBLIC = resolve(__dirname, "../../public");

let fetchMock: ReturnType<typeof vi.fn>;

beforeEach(() => {
  fetchMock = vi.fn();
  vi.stubGlobal("fetch", fetchMock);
  vi.spyOn(window, "scrollTo").mockImplementation(() => undefined);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

const renderPage = () =>
  render(
    <MemoryRouter initialEntries={["/freelance"]}>
      <Freelance />
    </MemoryRouter>,
  );

function jsonResponse(status: number, body: unknown) {
  return new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
}

async function fillAndSubmit(kind = "AI · 업무 자동화") {
  const user = userEvent.setup();
  renderPage();
  await user.type(screen.getByLabelText("이름"), " 홍길동 ");
  await user.type(screen.getByLabelText("이메일"), "hong@example.com");
  await user.selectOptions(screen.getByLabelText("작업 종류"), kind);
  await user.type(screen.getByLabelText("내용"), "관리자 화면이 필요합니다.");
  await user.click(screen.getByRole("button", { name: "보내기" }));
  return user;
}

describe("Freelance 페이지", () => {
  it("h1 제목 하나와 문서 제목을 보여 준다", () => {
    renderPage();
    const headings = screen.getAllByRole("heading", { level: 1 });
    expect(headings).toHaveLength(1);
    expect(headings[0]).toHaveTextContent("기획부터 배포 · 운영까지, 끝까지 만드는 웹 개발자");
    expect(document.title).toBe(FREELANCE_TITLE);
  });

  it("하단 포트폴리오 링크는 홈을 새 창으로 연다", () => {
    renderPage();
    const link = screen.getByRole("link", { name: /한다솔 · 프론트엔드 · 백엔드 개발자 포트폴리오/ });
    expect(link).toHaveAttribute("href", "/");
    expect(link).toHaveAttribute("target", "_blank");
    expect(link).toHaveAttribute("rel", "noopener noreferrer");
    expect(link).toHaveTextContent("(새 창)");
  });

  it("대표 작업 카드 4개가 이미지 · 서비스 링크 · 상세 링크를 갖는다", () => {
    renderPage();
    const cards = screen.getAllByRole("article");
    expect(cards).toHaveLength(4);
    cards.forEach((card, i) => {
      const work = FREELANCE_WORKS[i];
      const img = within(card).getByRole("img");
      expect(img).toHaveAttribute("alt", work.image.alt);
      expect(img).toHaveAttribute("loading", "lazy");
      expect(img).toHaveAttribute("width", "1080");
      expect(img).toHaveAttribute("height");
      expect(img).toHaveAttribute("sizes", "(max-width: 900px) 100vw, 540px");
      expect(img.getAttribute("srcset")).toBe(work.image.srcSet);
      const links = within(card).getAllByRole("link");
      expect(links.map((a) => a.getAttribute("href"))).toEqual([work.link.href, `/projects/${work.id}`]);
      expect(within(card).getByText("문제")).toBeInTheDocument();
      expect(within(card).getByText("결과")).toBeInTheDocument();
    });
  });

  it("카드 이미지의 WebP 판(640 · 1080px)이 public에 있다", () => {
    for (const work of FREELANCE_WORKS) {
      const files = work.image.srcSet.split(",").map((part) => part.trim().split(" ")[0]);
      expect(files).toHaveLength(2);
      expect(files).toContain(work.image.src);
      for (const file of files) {
        expect(file).toMatch(/^\/img\/project\/freelance\/.+-(640|1080)\.webp$/);
        expect(existsSync(join(PUBLIC, file)), file).toBe(true);
      }
    }
  });

  it("소개서 PDF 버튼은 /freelance_HDS.pdf를 한글 파일 이름으로 내려받고 문의 버튼은 문의 구간으로 간다", () => {
    renderPage();
    const pdf = screen.getByRole("link", { name: "소개서 PDF 받기" });
    expect(pdf).toHaveAttribute("href", "/freelance_HDS.pdf");
    expect(pdf).toHaveAttribute("download", "한다솔_프리랜서소개서.pdf");
    expect(screen.getByRole("link", { name: "프로젝트 문의하기" })).toHaveAttribute("href", "#fl-contact");
    expect(document.getElementById("fl-contact")).not.toBeNull();
  });

  it("작업 종류 목록이 서버(api/contact.ts)가 받는 목록과 같다", () => {
    expect([...FREELANCE_KINDS]).toEqual([...CONTACT_KINDS]);
    renderPage();
    const options = within(screen.getByLabelText("작업 종류")).getAllByRole("option");
    expect(options.slice(1).map((o) => o.textContent)).toEqual([...CONTACT_KINDS]);
  });
});

describe("Freelance 문의 폼", () => {
  it("빈 채로 보내면 네 칸의 오류를 보여 주고 첫 칸에 포커스하며 요청하지 않는다", async () => {
    const user = userEvent.setup();
    renderPage();
    await user.click(screen.getByRole("button", { name: "보내기" }));

    expect(screen.getByText("이름을 입력해 주세요.")).toBeInTheDocument();
    expect(screen.getByText("이메일을 입력해 주세요.")).toBeInTheDocument();
    expect(screen.getByText("작업 종류를 골라 주세요.")).toBeInTheDocument();
    expect(screen.getByText("문의 내용을 입력해 주세요.")).toBeInTheDocument();
    const name = screen.getByLabelText("이름");
    expect(name).toHaveFocus();
    expect(name).toHaveAttribute("aria-invalid", "true");
    expect(name).toHaveAccessibleDescription("이름을 입력해 주세요.");
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("작업 종류만 비었으면 작업 종류 칸에 포커스하고, 고르면 오류가 사라진다", async () => {
    const user = userEvent.setup();
    renderPage();
    await user.type(screen.getByLabelText("이름"), "홍길동");
    await user.type(screen.getByLabelText("이메일"), "hong@example.com");
    await user.type(screen.getByLabelText("내용"), "문의드립니다.");
    await user.click(screen.getByRole("button", { name: "보내기" }));

    const kind = screen.getByLabelText("작업 종류");
    expect(kind).toHaveFocus();
    expect(kind).toHaveAccessibleDescription("작업 종류를 골라 주세요.");
    await user.selectOptions(kind, "기타");
    expect(screen.queryByText("작업 종류를 골라 주세요.")).not.toBeInTheDocument();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("이름이 한 글자면 서버와 같은 기준(2자 이상)으로 막는다", async () => {
    const user = userEvent.setup();
    renderPage();
    await user.type(screen.getByLabelText("이름"), "홍");
    await user.click(screen.getByRole("button", { name: "보내기" }));
    expect(screen.getByText("이름은 2자 이상 입력해 주세요.")).toBeInTheDocument();
  });

  it("올바르게 보내면 kind를 담아 /api/contact로 JSON을 보내고 성공 문구를 보여 준 뒤 칸을 비운다", async () => {
    fetchMock.mockResolvedValue(jsonResponse(200, { ok: true }));
    await fillAndSubmit();

    expect(await screen.findByText("메시지를 보냈습니다. 확인 후 답장드리겠습니다.")).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe("/api/contact");
    expect(init.method).toBe("POST");
    expect((init.headers as Record<string, string>)["Content-Type"]).toBe("application/json");
    expect(JSON.parse(init.body as string)).toEqual({
      name: "홍길동",
      email: "hong@example.com",
      message: "관리자 화면이 필요합니다.",
      kind: "AI · 업무 자동화",
      company: "",
    });
    expect(screen.getByLabelText("이름")).toHaveValue("");
    expect(screen.getByLabelText("작업 종류")).toHaveValue("");
    expect(screen.getByLabelText("내용")).toHaveValue("");
  });

  it("보내는 동안 버튼을 aria-disabled로 막되 초점은 버튼에 남기고, 다시 눌러도 한 번만 보낸다", async () => {
    let resolve!: (r: Response) => void;
    fetchMock.mockReturnValue(new Promise<Response>((r) => (resolve = r)));
    const user = await fillAndSubmit();
    const sending = screen.getByRole("button", { name: "보내는 중…" });
    expect(sending).toHaveAttribute("aria-disabled", "true");
    expect(sending).not.toHaveAttribute("disabled");
    expect(sending).toHaveFocus();
    await user.click(sending);
    await user.keyboard("{Enter}");
    expect(fetchMock).toHaveBeenCalledTimes(1);
    resolve(jsonResponse(200, { ok: true }));
    const idle = await screen.findByRole("button", { name: "보내기" });
    expect(idle).not.toHaveAttribute("aria-disabled");
  });

  it("허니팟 칸은 자동 완성이 알아보지 않는 이름이고, 서버에는 company로 보낸다", async () => {
    fetchMock.mockResolvedValue(jsonResponse(200, { ok: true }));
    const { container } = renderPage();
    const trap = container.querySelector<HTMLInputElement>("#fl-hp");
    expect(trap).not.toBeNull();
    expect(trap).toHaveAttribute("name", "fl_hp_field");
    expect(trap).toHaveAttribute("autocomplete", "off");
    expect(trap).toHaveAttribute("tabindex", "-1");
    expect(trap?.closest("[aria-hidden='true']")).not.toBeNull();
    expect(container.querySelector("[name='company']")).toBeNull();
  });

  it("503이면 폼을 쓸 수 없다고 알리고 작업 종류를 제목에 넣은 메일 링크를 준다", async () => {
    fetchMock.mockResolvedValue(jsonResponse(503, { error: "x" }));
    await fillAndSubmit("관리자 · 대시보드");
    const status = screen.getByRole("status");
    await waitFor(() => expect(status).toHaveTextContent("지금은 폼 전송을 사용할 수 없습니다."));
    const mail = within(status).getByRole("link", { name: "9511dasole@gmail.com" });
    expect(mail.getAttribute("href")).toBe(
      `mailto:9511dasole@gmail.com?subject=${encodeURIComponent("[외주 문의 · 관리자 · 대시보드]")}`,
    );
    // 입력은 남겨 둔다(메일로 옮겨 적을 수 있게)
    expect(screen.getByLabelText("내용")).toHaveValue("관리자 화면이 필요합니다.");
  });

  it("400이면 서버 오류 문구 다음에 메일 주소를 준다(다시 시도하라고 하지 않는다)", async () => {
    fetchMock.mockResolvedValue(jsonResponse(400, { error: "작업 종류를 목록에서 골라 주세요." }));
    await fillAndSubmit();
    const status = screen.getByRole("status");
    await waitFor(() =>
      expect(status).toHaveTextContent(
        "작업 종류를 목록에서 골라 주세요. 메일로도 보낼 수 있어요: 9511dasole@gmail.com",
      ),
    );
    expect(status).not.toHaveTextContent("잠시 후 다시 시도");
    expect(within(status).getByRole("link", { name: "9511dasole@gmail.com" }).getAttribute("href")).toMatch(
      /^mailto:9511dasole@gmail\.com/,
    );
  });

  it("안내 문구는 「이메일(주소)로」 — 주소 바로 뒤에 「로」를 붙이지 않는다", async () => {
    fetchMock.mockResolvedValue(jsonResponse(429, { error: "x" }));
    await fillAndSubmit();
    const status = screen.getByRole("status");
    await waitFor(() => expect(status).toHaveTextContent("이메일(9511dasole@gmail.com)로 보내 주세요."));
    expect(document.body.textContent).not.toMatch(/com로/);
  });

  it("429면 요청이 너무 많다고 알려 준다", async () => {
    fetchMock.mockResolvedValue(jsonResponse(429, { error: "x" }));
    await fillAndSubmit();
    await waitFor(() => expect(screen.getByRole("status")).toHaveTextContent("요청이 너무 많습니다."));
  });

  it("네트워크가 끊기면 실패 문구를 보여 주고 다시 보낼 수 있다", async () => {
    fetchMock.mockRejectedValue(new TypeError("Failed to fetch"));
    await fillAndSubmit();
    await waitFor(() => expect(screen.getByRole("status")).toHaveTextContent("전송에 실패했습니다."));
    expect(screen.getByRole("button", { name: "보내기" })).toBeEnabled();
  });
});

describe("Freelance 스크롤 · 상세 페이지 오가기", () => {
  it("링크로 들어오면(PUSH) 맨 위로 올린다", async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter initialEntries={["/"]}>
        <Routes>
          <Route path="/" element={<Link to="/freelance">외주 소개</Link>} />
          <Route path="/freelance" element={<Freelance />} />
        </Routes>
      </MemoryRouter>,
    );
    await user.click(screen.getByRole("link", { name: "외주 소개" }));
    expect(window.scrollTo).toHaveBeenCalledWith({ top: 0, behavior: "instant" });
  });

  it("뒤로 · 앞으로 가기(POP)로 돌아오면 스크롤을 건드리지 않는다(브라우저가 되돌린다)", () => {
    renderPage();
    expect(window.scrollTo).not.toHaveBeenCalled();
  });

  it("「자세히 보기」로 상세에 가면 위쪽 링크가 「← 외주 소개로」이고 /freelance로 돌아온다", async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter initialEntries={["/freelance"]}>
        <Routes>
          <Route path="/freelance" element={<Freelance />} />
          <Route path="/projects/:id" element={<ProjectDetail />} />
        </Routes>
      </MemoryRouter>,
    );
    await user.click(screen.getByRole("link", { name: /자세히 보기.*AIOT21 Stock/ }));
    const back = await screen.findByRole("link", { name: "외주 소개로" });
    expect(back).toHaveAttribute("href", "/freelance");
    await user.click(back);
    expect(await screen.findByRole("heading", { level: 1 })).toHaveTextContent("끝까지 만드는 웹 개발자");
  });

  it("상세의 「← 외주 소개로」로 돌아오면 「자세히 보기」를 누르던 위치로 되돌린다", async () => {
    const user = userEvent.setup();
    sessionStorage.clear();
    render(
      <MemoryRouter initialEntries={["/freelance"]}>
        <Routes>
          <Route path="/freelance" element={<Freelance />} />
          <Route path="/projects/:id" element={<ProjectDetail />} />
        </Routes>
      </MemoryRouter>,
    );
    Object.defineProperty(window, "scrollY", { value: 1595, configurable: true });
    await user.click(screen.getByRole("link", { name: /자세히 보기.*AIOT21 Stock/ }));
    vi.mocked(window.scrollTo).mockClear();
    await user.click(await screen.findByRole("link", { name: "외주 소개로" }));
    await screen.findByRole("heading", { level: 1, name: /끝까지 만드는 웹 개발자/ });
    expect(window.scrollTo).toHaveBeenCalledWith({ top: 1595, behavior: "instant" });
    Object.defineProperty(window, "scrollY", { value: 0, configurable: true });
  });
});

describe("Freelance 페이지 메타(robots · canonical)", () => {
  it("떠 있는 동안 noindex · /freelance canonical을 걸고, 벗어나면 되돌린다", () => {
    const canonical = document.createElement("link");
    canonical.rel = "canonical";
    canonical.href = "https://portfolio3d-coral.vercel.app/";
    document.head.appendChild(canonical);
    const { unmount } = renderPage();
    expect(document.head.querySelector('meta[name="robots"]')).toHaveAttribute("content", "noindex");
    expect(canonical).toHaveAttribute("href", "https://portfolio3d-coral.vercel.app/freelance");
    unmount();
    expect(document.head.querySelector('meta[name="robots"]')).toBeNull();
    expect(canonical).toHaveAttribute("href", "https://portfolio3d-coral.vercel.app/");
    canonical.remove();
  });
});

describe("외주 페이지 문구의 숫자", () => {
  // 문구 속 숫자는 모두 프로젝트 상세 데이터(src/data/cases)에 있어야 한다 — 숫자를 지어내지 않는다.
  // 상세 데이터 밖의 사실은 출처를 적어 여기서만 허용한다.
  const OUTSIDE_CASES: Record<string, string> = {
    "2025.09": "정보처리기사 취득 — 홈 Hero.tsx",
  };

  const strings = (value: unknown): string[] =>
    typeof value === "string"
      ? [value]
      : Array.isArray(value)
        ? value.flatMap(strings)
        : value && typeof value === "object"
          ? Object.values(value).flatMap(strings)
          : [];

  it("상세 데이터에 없는 숫자를 쓰지 않는다", () => {
    const source = JSON.stringify(CASE_LIST);
    const texts = strings(copy).filter((text) => !/^(\/|https?:|mailto:)/.test(text));
    const missing = new Set<string>();
    for (const text of texts) {
      for (const [token] of text.matchAll(/\d[\d,.]*\d(?:[가-힣]+)?|\d(?:[가-힣]+)?/g)) {
        const number = token.replace(/[가-힣]+$/, "");
        if (token in OUTSIDE_CASES || number in OUTSIDE_CASES) continue;
        if (!source.includes(number)) missing.add(token);
      }
    }
    expect([...missing]).toEqual([]);
  });
});
