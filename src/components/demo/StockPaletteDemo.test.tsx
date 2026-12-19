import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";
import StockPaletteDemo from "./StockPaletteDemo";

// AIOT21 상세 페이지 안의 종목 검색 데모를 사용자가 보는 그대로 확인한다.

const DEFAULT_PICKED = "데모 데이터는 예시 종목 25개이며, 시가총액 순서도 예시입니다.";

const setup = () => {
  const user = userEvent.setup();
  render(
    <MemoryRouter>
      <StockPaletteDemo />
    </MemoryRouter>,
  );
  const input = screen.getByRole("combobox", { name: "종목 검색 데모" }) as HTMLInputElement;
  return { user, input };
};

const listbox = () => screen.getByRole("listbox", { name: "검색 결과" });
const options = () => within(listbox()).queryAllByRole("option");

/** 선택 결과 안내(「선택: …」 또는 기본 문구) */
const pickedStatus = () =>
  screen.getAllByRole("status").find((element) => element.classList.contains("spdPicked")) as HTMLElement;

/** 화면 읽기 프로그램에만 들리는 모드 칩 문구(aria-hidden 칩 목록은 제외) */
const spokenMode = (text: string) =>
  screen.queryAllByText(text).filter((element) => !element.closest('[aria-hidden="true"]'));

const exampleButton = (query: string) =>
  screen.getByRole("button", { name: new RegExp(`^${query.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}`) });

const mockTouchKeyboard = (touch: boolean) =>
  vi.spyOn(window, "matchMedia").mockImplementation(
    (query: string) =>
      ({
        matches: touch && query === "(hover: none) and (pointer: coarse)",
        media: query,
        onchange: null,
        addListener: () => undefined,
        removeListener: () => undefined,
        addEventListener: () => undefined,
        removeEventListener: () => undefined,
        dispatchEvent: () => false,
      }) as MediaQueryList,
  );

describe("StockPaletteDemo 예시 · 결과", () => {
  it("처음에는 결과 없이 예시를 눌러 보라는 안내를 보여 준다", () => {
    const { input } = setup();
    expect(input).toHaveValue("");
    expect(options()).toHaveLength(0);
    expect(screen.getByText("아래 예시를 눌러 보거나 직접 입력해 보세요.")).toBeInTheDocument();
    expect(pickedStatus()).toHaveTextContent(DEFAULT_PICKED);
  });

  it("예시 「삼성」을 누르면 입력창을 채우고 이름 묶음에 일치 구간을 강조한다", async () => {
    const { user, input } = setup();
    await user.click(exampleButton("삼성"));

    expect(input).toHaveValue("삼성");
    expect(input).toHaveFocus();
    const group = screen.getByRole("group", { name: "이름 · 초성 일치" });
    const found = within(group).getAllByRole("option");
    expect(found.length).toBeGreaterThan(0);
    for (const option of found) {
      // 일치 구간만 정확히 감싼다(앞뒤 글자가 mark 안에 섞이지 않는다).
      expect(option.querySelector("mark")?.textContent).toBe("삼성");
    }
    expect(found[0]).toHaveTextContent("삼성전자");
    expect(screen.getByText(/^결과 \d+건$/)).toBeInTheDocument();
  });

  it("초성 예시 「ㅅㅅ」는 초성 모드로 해석했다고 화면 읽기 프로그램에 알린다", async () => {
    const { user } = setup();
    await user.click(exampleButton("ㅅㅅ"));
    expect(spokenMode("초성 ㅅㅅ")).toHaveLength(1);
    expect(options()[0]).toHaveTextContent("삼성전자");
  });

  it("접두어 「:0059」는 코드 묶음만 보여 주고 코드의 일치 구간을 강조한다", async () => {
    const { user } = setup();
    await user.click(exampleButton(":0059"));

    expect(screen.queryByRole("group", { name: "이름 · 초성 일치" })).not.toBeInTheDocument();
    const group = screen.getByRole("group", { name: "코드 · 해외 티커" });
    const found = within(group).getAllByRole("option");
    expect(found).toHaveLength(options().length);
    expect(found.map((option) => option.querySelector("mark")?.textContent)).toEqual(
      found.map(() => "0059"),
    );
    expect(found[0]).toHaveTextContent("005930");
    expect(spokenMode("코드")).toHaveLength(1);
    expect(screen.getByText("접두어")).toBeInTheDocument();
  });

  it("접두어 「@a」는 해외 티커만 보여 주고 영문 · 티커 모드로 알린다", async () => {
    const { user } = setup();
    await user.click(exampleButton("@a"));
    expect(screen.getByRole("group", { name: "코드 · 해외 티커" })).toBeInTheDocument();
    for (const option of options()) expect(option).toHaveTextContent("NASDAQ");
    expect(spokenMode("영문 · 티커")).toHaveLength(1);
  });

  it("접두어만 입력하면 검색어를 이어 쓰라고 안내한다", async () => {
    const { user, input } = setup();
    await user.type(input, ">");
    expect(screen.getByText("접두어 뒤에 검색어를 입력해 보세요.")).toBeInTheDocument();
  });

  it("일치하는 종목이 없으면 안내 문구를 보여 준다", async () => {
    const { user, input } = setup();
    await user.type(input, "zzzz");
    expect(options()).toHaveLength(0);
    expect(screen.getByText("일치하는 종목이 없습니다.")).toBeInTheDocument();
    expect(input).toHaveAttribute("aria-expanded", "false");
    expect(input).not.toHaveAttribute("aria-activedescendant");
  });
});

describe("StockPaletteDemo 키보드 선택", () => {
  it("aria-activedescendant가 선택된 항목을 가리키고 ↓로 옮긴다", async () => {
    const { user, input } = setup();
    await user.type(input, "삼성");
    const first = document.getElementById(input.getAttribute("aria-activedescendant") ?? "");
    expect(first).toHaveAttribute("aria-selected", "true");
    expect(first).toHaveTextContent("삼성전자");

    await user.keyboard("{ArrowDown}");
    const second = document.getElementById(input.getAttribute("aria-activedescendant") ?? "");
    expect(second).not.toBe(first);
    expect(second).toHaveAttribute("aria-selected", "true");
    expect(within(listbox()).getAllByRole("option", { selected: true })).toHaveLength(1);
  });

  it("Enter로 고르면 「선택: …」을 알리고, 입력을 지우면 「최근 선택」에 보인다", async () => {
    const { user, input } = setup();
    await user.type(input, "에코프로");
    expect(options()[0]).toHaveTextContent("에코프로");
    await user.keyboard("{Enter}");
    expect(pickedStatus()).toHaveTextContent(/^선택: 에코프로 · 086520/);

    await user.click(screen.getByRole("button", { name: "지우기" }));
    expect(input).toHaveValue("");
    expect(input).toHaveFocus();
    const recent = screen.getByRole("group", { name: "최근 선택" });
    expect(within(recent).getAllByRole("option")).toHaveLength(1);
    expect(within(recent).getByRole("option")).toHaveTextContent("에코프로");
  });

  it("최근 선택은 같은 종목을 겹치지 않고 마지막에 고른 것을 맨 위에 둔다", async () => {
    const { user, input } = setup();
    for (const query of ["기아", "카카오", "기아"]) {
      await user.clear(input);
      await user.type(input, query);
      await user.keyboard("{Enter}");
    }
    await user.clear(input);
    const recent = within(screen.getByRole("group", { name: "최근 선택" })).getAllByRole("option");
    expect(recent.map((option) => option.querySelector(".spdName")?.textContent)).toEqual(["기아", "카카오"]);
  });

  it("↓로 옮긴 뒤 글자를 더 입력하면 선택이 첫 결과로 돌아가고 Enter는 맨 위 종목을 고른다", async () => {
    const { user, input } = setup();
    await user.type(input, "삼");
    await user.keyboard("{ArrowDown}{ArrowDown}");
    expect(input.getAttribute("aria-activedescendant")).toBe(options()[2].id);

    await user.type(input, "성");
    expect(input).toHaveValue("삼성");
    const first = options()[0];
    expect(input.getAttribute("aria-activedescendant")).toBe(first.id);
    expect(first).toHaveAttribute("aria-selected", "true");
    expect(first).toHaveTextContent("삼성전자");

    await user.keyboard("{Enter}");
    expect(pickedStatus()).toHaveTextContent(/^선택: 삼성전자 · 005930/);
  });

  it("Esc를 누르면 검색어를 지운다", async () => {
    const { user, input } = setup();
    await user.type(input, "삼성");
    await user.keyboard("{Escape}");
    expect(input).toHaveValue("");
  });

  it("항목을 누르면 고른다", async () => {
    const { user, input } = setup();
    await user.type(input, "현대");
    await user.click(screen.getByRole("option", { name: /^현대\s*모비스/ }));
    expect(pickedStatus()).toHaveTextContent(/^선택: 현대모비스/);
  });
});

describe("StockPaletteDemo 한글 조합(IME) 중 Enter", () => {
  it("데스크톱에서는 조합 중 Enter로 고르지 않는다", async () => {
    mockTouchKeyboard(false);
    const { user, input } = setup();
    await user.type(input, "기아");

    fireEvent.compositionStart(input);
    fireEvent.keyDown(input, { key: "Enter", isComposing: true, keyCode: 229 });
    fireEvent.compositionEnd(input);
    await act(() => new Promise((resolve) => setTimeout(resolve, 10)));

    expect(pickedStatus()).toHaveTextContent(DEFAULT_PICKED);
  });

  it("keyCode 229만 온 Enter(조합 시작 · isComposing 없이)도 고르지 않는다", async () => {
    mockTouchKeyboard(false);
    const { user, input } = setup();
    await user.type(input, "기아");
    fireEvent.keyDown(input, { key: "Enter", keyCode: 229 });
    await act(() => new Promise((resolve) => setTimeout(resolve, 10)));
    expect(pickedStatus()).toHaveTextContent(DEFAULT_PICKED);
  });

  it("데스크톱에서 조합 중 ↓는 선택을 옮기지 않는다", async () => {
    mockTouchKeyboard(false);
    const { user, input } = setup();
    await user.type(input, "삼성");
    const before = input.getAttribute("aria-activedescendant");
    fireEvent.compositionStart(input);
    fireEvent.keyDown(input, { key: "ArrowDown", isComposing: true, keyCode: 229 });
    expect(input.getAttribute("aria-activedescendant")).toBe(before);
  });

  it("화면 키보드에서는 조합 중 누른 Enter를 조합이 끝난 뒤 실행한다", async () => {
    mockTouchKeyboard(true);
    const { user, input } = setup();
    await user.type(input, "기아");

    fireEvent.compositionStart(input);
    fireEvent.keyDown(input, { key: "Enter", isComposing: true, keyCode: 229 });
    expect(pickedStatus()).toHaveTextContent(DEFAULT_PICKED);

    fireEvent.compositionEnd(input);
    await waitFor(() => expect(pickedStatus()).toHaveTextContent(/^선택: 기아 · 000270/));
  });

  it("화면 키보드에서 조합 중 Enter는 한 번만 실행되고, 그 뒤 Enter 없는 조합에서는 다시 고르지 않는다", async () => {
    mockTouchKeyboard(true);
    const { user, input } = setup();
    await user.type(input, "삼성");

    fireEvent.compositionStart(input);
    fireEvent.keyDown(input, { key: "Enter", isComposing: true, keyCode: 229 });
    fireEvent.compositionEnd(input);
    await waitFor(() => expect(pickedStatus()).toHaveTextContent(/^선택: 삼성전자 · 005930/));

    // 선택을 다른 종목으로 옮겨 두면, 다시 골랐을 때 안내가 바뀌어 드러난다.
    await user.keyboard("{ArrowDown}");
    expect(options()[1]).toHaveAttribute("aria-selected", "true");

    fireEvent.compositionStart(input);
    fireEvent.compositionEnd(input);
    await act(() => new Promise((resolve) => setTimeout(resolve, 10)));
    expect(pickedStatus()).toHaveTextContent(/^선택: 삼성전자 · 005930/);
  });
});
