import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, useLocation } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";
import SiteCommand from "./SiteCommand";
import { CONTACT_EMAIL } from "./siteCommands";

// 사이트 ⌘K 팔레트(SiteCommand + 지연 로드되는 SitePalette)를 사용자가 보는 그대로 확인한다.

const MAC_UA =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Safari/605.1.15";
const WINDOWS_UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Safari/537.36";

const LocationDisplay = () => {
  const { pathname, hash } = useLocation();
  return <p data-testid="location">{`${pathname}${hash}`}</p>;
};

const location = () => screen.getByTestId("location").textContent;

const renderAt = (path = "/") => {
  const user = userEvent.setup();
  const utils = render(
    <MemoryRouter initialEntries={[path]}>
      <SiteCommand />
      <LocationDisplay />
    </MemoryRouter>,
  );
  return { user, ...utils };
};

// 닫힌 <dialog>는 접근성 트리에서 빠져 이름으로 찾을 수 없으므로 열림 여부는 요소로 본다.
const getDialog = () => document.querySelector("dialog") as HTMLDialogElement;

/** 버튼으로 창을 열고(지연 로드가 끝날 때까지 기다린다) 입력창을 돌려준다 */
const openWithButton = async (user: ReturnType<typeof userEvent.setup>) => {
  await user.click(screen.getByRole("button", { name: "사이트 검색 열기" }));
  const input = await screen.findByRole("combobox", { name: "사이트 검색" });
  await waitFor(() => expect(getDialog()).toHaveAttribute("open"));
  return input as HTMLInputElement;
};

/** 브라우저의 Esc 처리 흉내: cancel 이벤트를 보내고, 막지 않았으면 창을 닫는다(jsdom은 하지 않는다) */
const pressEscape = (dialog: HTMLElement) => {
  const event = new Event("cancel", { cancelable: true });
  act(() => {
    dialog.dispatchEvent(event);
    if (!event.defaultPrevented) (dialog as HTMLDialogElement).close();
  });
};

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

const activeOption = (input: HTMLElement) => {
  const id = input.getAttribute("aria-activedescendant");
  expect(id).toBeTruthy();
  return document.getElementById(id as string) as HTMLElement;
};

const toast = (text: string) => screen.findByText(text, { selector: "[role=status] span" });

describe("SiteCommand 열기 · 닫기", () => {
  it("「사이트 검색 열기」 버튼을 누르면 검색 창이 열리고 입력창에 초점이 간다", async () => {
    const { user } = renderAt();
    const input = await openWithButton(user);
    expect(input).toHaveFocus();
    expect(screen.getByRole("dialog", { name: "사이트 검색" })).toBeInTheDocument();
    expect(screen.getByRole("listbox", { name: "검색 결과" })).toBeInTheDocument();
  });

  it("「닫기」 버튼을 누르면 창이 닫힌다", async () => {
    const { user } = renderAt();
    await openWithButton(user);
    await user.click(screen.getByRole("button", { name: "닫기" }));
    expect(getDialog()).not.toHaveAttribute("open");
  });

  it("Esc를 누르면 검색어를 먼저 지우고, 한 번 더 누르면 닫는다", async () => {
    const { user } = renderAt();
    const input = await openWithButton(user);
    await user.type(input, "github");
    expect(input).toHaveValue("github");

    pressEscape(getDialog());
    expect(input).toHaveValue("");
    expect(getDialog()).toHaveAttribute("open");

    pressEscape(getDialog());
    expect(getDialog()).not.toHaveAttribute("open");
  });

  it("다시 열면 지난 검색어가 지워져 있다", async () => {
    const { user } = renderAt();
    const input = await openWithButton(user);
    await user.type(input, "github");
    await user.click(screen.getByRole("button", { name: "닫기" }));
    await openWithButton(user);
    expect(screen.getByRole("combobox", { name: "사이트 검색" })).toHaveValue("");
  });
});

describe("SiteCommand 운영체제별 단축키", () => {
  // PLATFORM은 모듈을 읽을 때 정해지므로, userAgent를 바꾼 뒤 모듈을 새로 읽는다.
  const loadWithUserAgent = async (userAgent: string) => {
    vi.spyOn(navigator, "userAgent", "get").mockReturnValue(userAgent);
    vi.spyOn(navigator, "platform", "get").mockReturnValue("");
    vi.resetModules();
    const [{ default: FreshSiteCommand }, router] = await Promise.all([
      import("./SiteCommand"),
      import("react-router-dom"),
    ]);
    const user = userEvent.setup();
    render(
      <router.MemoryRouter>
        <FreshSiteCommand />
      </router.MemoryRouter>,
    );
    return user;
  };

  const isOpen = () => document.querySelector("dialog")?.hasAttribute("open") ?? false;

  it("Mac에서는 ⌘K로 열고 닫으며, Ctrl+K는 가로채지 않는다", async () => {
    const user = await loadWithUserAgent(MAC_UA);
    const trigger = screen.getByRole("button", { name: "사이트 검색 열기" });
    expect(trigger).toHaveAttribute("aria-keyshortcuts", "Meta+K");
    expect(trigger).toHaveTextContent("⌘K");

    await user.keyboard("{Control>}k{/Control}");
    // 지연 로드가 끝날 시간을 준 뒤에도 창이 없어야 한다.
    await act(() => new Promise((resolve) => setTimeout(resolve, 20)));
    expect(isOpen()).toBe(false);

    await user.keyboard("{Meta>}k{/Meta}");
    await waitFor(() => expect(isOpen()).toBe(true));
    expect(screen.getByRole("combobox", { name: "사이트 검색" })).toBeInTheDocument();

    await user.keyboard("{Meta>}k{/Meta}");
    await waitFor(() => expect(isOpen()).toBe(false));
  });

  it("Windows에서는 Ctrl+K로 열고 닫으며, 버튼에 Ctrl K로 표시한다", async () => {
    const user = await loadWithUserAgent(WINDOWS_UA);
    const trigger = screen.getByRole("button", { name: "사이트 검색 열기" });
    expect(trigger).toHaveAttribute("aria-keyshortcuts", "Control+K");
    expect(trigger).toHaveTextContent("Ctrl K");

    await user.keyboard("{Meta>}k{/Meta}");
    await act(() => new Promise((resolve) => setTimeout(resolve, 20)));
    expect(isOpen()).toBe(false);

    await user.keyboard("{Control>}k{/Control}");
    await waitFor(() => expect(isOpen()).toBe(true));

    await user.keyboard("{Control>}k{/Control}");
    await waitFor(() => expect(isOpen()).toBe(false));
  });

  it("창 코드를 받지 못하면 알림을 띄우고 버튼은 그대로 남는다", async () => {
    vi.resetModules();
    vi.doMock("./SitePalette", () => {
      throw new Error("chunk load failed");
    });
    try {
      const [{ default: FreshSiteCommand }, router] = await Promise.all([
        import("./SiteCommand"),
        import("react-router-dom"),
      ]);
      const user = userEvent.setup();
      render(
        <router.MemoryRouter>
          <FreshSiteCommand />
        </router.MemoryRouter>,
      );
      await user.click(screen.getByRole("button", { name: "사이트 검색 열기" }));
      expect(await toast("검색 창을 불러오지 못했습니다. 잠시 후 다시 시도해 주세요.")).toBeInTheDocument();
      expect(screen.queryByRole("combobox")).not.toBeInTheDocument();
      expect(screen.getByRole("button", { name: "사이트 검색 열기" })).toBeInTheDocument();
    } finally {
      vi.doUnmock("./SitePalette");
    }
  });
});

describe("SitePalette 검색 · 실행", () => {
  it("검색어를 입력하면 결과가 걸러지고 일치한 글자를 강조한다", async () => {
    const { user } = renderAt();
    const input = await openWithButton(user);
    const listbox = screen.getByRole("listbox", { name: "검색 결과" });
    const before = within(listbox).getAllByRole("option").length;

    await user.type(input, "Factory");
    const options = within(listbox).getAllByRole("option");
    expect(options.length).toBeLessThan(before);
    expect(options[0]).toHaveTextContent("FactoryLens");
    const mark = options[0].querySelector("mark") as HTMLElement;
    // 일치한 글자만 정확히 감싸고, 나머지(Lens)는 mark 바로 뒤에 그대로 둔다.
    expect(mark.textContent).toBe("Factory");
    expect(mark.nextSibling?.textContent).toBe("Lens");
    expect(mark.parentElement?.textContent).toBe("FactoryLens");
    expect(screen.getByText(/^결과 \d+건$/)).toBeInTheDocument();
  });

  it("일치하는 항목이 없으면 안내 문구를 보여 준다", async () => {
    const { user } = renderAt();
    const input = await openWithButton(user);
    await user.type(input, "zzzzqq");
    expect(within(getDialog()).queryAllByRole("option")).toHaveLength(0);
    expect(screen.getByText("일치하는 항목이 없습니다.")).toBeInTheDocument();
    expect(input).toHaveAttribute("aria-expanded", "false");
    expect(input).not.toHaveAttribute("aria-activedescendant");
  });

  it("aria-activedescendant는 선택된 항목을 가리키고, ↓로 다음 항목으로 옮긴다", async () => {
    const { user } = renderAt();
    const input = await openWithButton(user);
    expect(input).toHaveAttribute("aria-expanded", "true");
    expect(input).toHaveAttribute("aria-controls", screen.getByRole("listbox").id);

    const first = activeOption(input);
    expect(first).toHaveAttribute("role", "option");
    expect(first).toHaveAttribute("aria-selected", "true");
    expect(first).toHaveTextContent("MAIA");

    await user.keyboard("{ArrowDown}");
    const second = activeOption(input);
    expect(second).not.toBe(first);
    expect(second).toHaveAttribute("aria-selected", "true");
    expect(first).toHaveAttribute("aria-selected", "false");
    expect(screen.getAllByRole("option", { selected: true })).toHaveLength(1);

    // 맨 위에서 ↑를 누르면 맨 아래(마지막 항목)로 돈다.
    await user.keyboard("{ArrowUp}{ArrowUp}");
    expect(activeOption(input)).toHaveTextContent("GitHub 열기");
  });

  it("↓로 옮긴 뒤 글자를 더 입력하면 선택이 첫 결과로 돌아가고 Enter는 맨 위 항목을 실행한다", async () => {
    const { user } = renderAt();
    const input = await openWithButton(user);
    await user.type(input, "e");
    await user.keyboard("{ArrowDown}{ArrowDown}");
    const listbox = screen.getByRole("listbox", { name: "검색 결과" });
    expect(input.getAttribute("aria-activedescendant")).toBe(within(listbox).getAllByRole("option")[2].id);

    await user.type(input, "r");
    expect(input).toHaveValue("er");
    const first = within(listbox).getAllByRole("option")[0];
    expect(input.getAttribute("aria-activedescendant")).toBe(first.id);
    expect(first).toHaveAttribute("aria-selected", "true");
    expect(first).toHaveTextContent("MAIA");

    await user.keyboard("{Enter}");
    expect(location()).toBe("/projects/maia");
  });

  it("검색어가 없으면 묶음별 제목 아래 항목을 보여 준다", async () => {
    const { user } = renderAt();
    await openWithButton(user);
    for (const name of ["프로젝트", "이동", "바로 실행"]) {
      expect(screen.getByRole("group", { name })).toBeInTheDocument();
    }
  });

  it("↓ 다음 Enter를 누르면 고른 프로젝트 상세 페이지로 이동하고 창을 닫는다", async () => {
    const { user } = renderAt();
    await openWithButton(user);
    await user.keyboard("{ArrowDown}");
    expect(activeOption(screen.getByRole("combobox"))).toHaveTextContent("AIOT21 Stock");
    await user.keyboard("{Enter}");
    expect(location()).toBe("/projects/aiot21-stock");
    expect(getDialog()).not.toHaveAttribute("open");
  });

  it("상세 페이지에서 구간을 고르면 홈의 해당 구간 주소로 이동한다", async () => {
    const { user } = renderAt("/projects/maia");
    const input = await openWithButton(user);
    await user.type(input, "연락하기");
    await user.keyboard("{Enter}");
    expect(location()).toBe("/#contact");
  });

  it("항목을 누르면 실행한다", async () => {
    const { user } = renderAt();
    const input = await openWithButton(user);
    await user.type(input, "HRProject");
    await user.click(screen.getByRole("option", { name: /HRProject/ }));
    expect(location()).toBe("/projects/hrproject");
  });

  it("「이메일 주소 복사」는 클립보드에 쓰고 완료 알림을 띄운다", async () => {
    const { user } = renderAt();
    const writeText = vi.spyOn(navigator.clipboard, "writeText").mockResolvedValue(undefined);
    const input = await openWithButton(user);
    await user.type(input, "복사");
    await user.keyboard("{Enter}");

    expect(writeText).toHaveBeenCalledWith(CONTACT_EMAIL);
    expect(await toast("이메일 주소를 복사했습니다")).toBeInTheDocument();
  });

  it("클립보드 쓰기가 실패하면 주소를 담은 실패 알림을 띄운다", async () => {
    const { user } = renderAt();
    vi.spyOn(navigator.clipboard, "writeText").mockRejectedValue(new Error("denied"));
    const input = await openWithButton(user);
    await user.type(input, "복사");
    await user.keyboard("{Enter}");
    expect(await toast(`복사하지 못했습니다 — ${CONTACT_EMAIL}`)).toBeInTheDocument();
  });

  it("완료 알림은 잠시 뒤 사라진다", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    try {
      const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
      render(
        <MemoryRouter>
          <SiteCommand />
        </MemoryRouter>,
      );
      vi.spyOn(navigator.clipboard, "writeText").mockResolvedValue(undefined);
      const input = await openWithButton(user);
      await user.type(input, "복사");
      await user.keyboard("{Enter}");
      await toast("이메일 주소를 복사했습니다");

      await act(() => vi.advanceTimersByTimeAsync(3000));
      expect(screen.queryByText("이메일 주소를 복사했습니다")).not.toBeInTheDocument();
    } finally {
      vi.useRealTimers();
    }
  });

  it("「GitHub 열기」는 noopener로 새 창을 연다", async () => {
    const { user } = renderAt();
    const open = vi.spyOn(window, "open").mockReturnValue(null);
    const input = await openWithButton(user);
    await user.type(input, "github");
    await user.keyboard("{Enter}");
    expect(open).toHaveBeenCalledTimes(1);
    const [href, target, features] = open.mock.calls[0];
    expect(String(href)).toMatch(/^https:\/\/github\.com\//);
    expect(target).toBe("_blank");
    expect(features).toContain("noopener");
    expect(location()).toBe("/");
  });
});

describe("SitePalette 한글 조합(IME) 중 Enter", () => {
  it("데스크톱에서는 조합 중 Enter가 실행되지 않는다", async () => {
    mockTouchKeyboard(false);
    const { user } = renderAt();
    const input = await openWithButton(user);
    await user.type(input, "HRProject");

    fireEvent.compositionStart(input);
    fireEvent.keyDown(input, { key: "Enter", isComposing: true, keyCode: 229 });
    fireEvent.compositionEnd(input);
    await act(() => new Promise((resolve) => setTimeout(resolve, 10)));

    expect(location()).toBe("/");
    expect(getDialog()).toHaveAttribute("open");
  });

  it("compositionStart 뒤의 Enter는 isComposing · keyCode 없이 와도 실행하지 않는다", async () => {
    mockTouchKeyboard(false);
    const { user } = renderAt();
    const input = await openWithButton(user);
    await user.type(input, "HRProject");

    fireEvent.compositionStart(input);
    fireEvent.keyDown(input, { key: "Enter" });
    await act(() => new Promise((resolve) => setTimeout(resolve, 10)));

    expect(location()).toBe("/");
    expect(getDialog()).toHaveAttribute("open");
  });

  it("isComposing만 참인 Enter(조합 이벤트 없이)도 실행하지 않는다", async () => {
    mockTouchKeyboard(false);
    const { user } = renderAt();
    const input = await openWithButton(user);
    await user.type(input, "HRProject");

    fireEvent.keyDown(input, { key: "Enter", isComposing: true });
    await act(() => new Promise((resolve) => setTimeout(resolve, 10)));

    expect(location()).toBe("/");
    expect(getDialog()).toHaveAttribute("open");
  });

  it("keyCode 229만 온 Enter(Safari 조합 종료)도 실행하지 않는다", async () => {
    mockTouchKeyboard(false);
    const { user } = renderAt();
    const input = await openWithButton(user);
    await user.type(input, "HRProject");
    fireEvent.keyDown(input, { key: "Enter", keyCode: 229 });
    expect(location()).toBe("/");
  });

  it("화면 키보드에서는 조합 중 누른 Enter를 조합이 끝난 뒤 실행한다", async () => {
    mockTouchKeyboard(true);
    const { user } = renderAt();
    const input = await openWithButton(user);
    await user.type(input, "HRProject");

    fireEvent.compositionStart(input);
    fireEvent.keyDown(input, { key: "Enter", isComposing: true, keyCode: 229 });
    expect(location()).toBe("/");

    fireEvent.compositionEnd(input);
    await waitFor(() => expect(location()).toBe("/projects/hrproject"));
  });

  it("화면 키보드에서 조합 중 Enter는 한 번만 실행되고, 그 뒤 Enter 없는 조합에서는 다시 실행하지 않는다", async () => {
    mockTouchKeyboard(true);
    const open = vi.spyOn(window, "open").mockReturnValue(null);
    const { user } = renderAt();
    const input = await openWithButton(user);
    await user.type(input, "github");

    fireEvent.compositionStart(input);
    fireEvent.keyDown(input, { key: "Enter", isComposing: true, keyCode: 229 });
    fireEvent.compositionEnd(input);
    await waitFor(() => expect(open).toHaveBeenCalledTimes(1));

    fireEvent.compositionStart(input);
    fireEvent.compositionEnd(input);
    await act(() => new Promise((resolve) => setTimeout(resolve, 10)));
    expect(open).toHaveBeenCalledTimes(1);
  });
});
