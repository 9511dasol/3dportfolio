import { afterEach, describe, expect, it, vi } from "vitest";
import {
  detectPlatform,
  isPaletteShortcut,
  isTouchKeyboard,
  shortcutAria,
  shortcutLabel,
  type Platform,
} from "./platform";

// 실제 브라우저가 보내는 값(navigator.userAgent · platform · userAgentData.platform)
const NAV = {
  macSafari: {
    userAgent:
      "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.4 Safari/605.1.15",
    platform: "MacIntel",
  },
  macChrome: {
    userAgent:
      "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
    platform: "MacIntel",
    userAgentData: { platform: "macOS", mobile: false },
  },
  iPhone: {
    userAgent:
      "Mozilla/5.0 (iPhone; CPU iPhone OS 17_4 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.4 Mobile/15E148 Safari/604.1",
    platform: "iPhone",
  },
  // iPadOS Safari 모바일 모드(데스크톱 웹사이트 요청을 끈 경우): UA에 iPad가 드러난다
  iPadMobile: {
    userAgent:
      "Mozilla/5.0 (iPad; CPU OS 17_4 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.4 Mobile/15E148 Safari/604.1",
    platform: "iPad",
  },
  // iPadOS Safari 데스크톱 모드(기본값): userAgent · platform 모두 macOS Safari와 글자 하나 다르지 않다.
  // 일부러 macSafari와 같은 값을 둔다 — 구분할 수 없어도 Apple(⌘K)로 판정되는지가 확인할 점이다.
  iPadDesktop: {
    userAgent:
      "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.4 Safari/605.1.15",
    platform: "MacIntel",
  },
  windowsChrome: {
    userAgent:
      "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
    platform: "Win32",
    userAgentData: { platform: "Windows", mobile: false },
  },
  windowsEdge: {
    userAgent:
      "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36 Edg/124.0.2478.51",
    platform: "Win32",
    userAgentData: { platform: "Windows", mobile: false },
  },
  windowsFirefox: {
    userAgent: "Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:125.0) Gecko/20100101 Firefox/125.0",
    platform: "Win32",
  },
  androidChrome: {
    userAgent:
      "Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Mobile Safari/537.36",
    platform: "Linux armv81",
    userAgentData: { platform: "Android", mobile: true },
  },
  samsungInternet: {
    userAgent:
      "Mozilla/5.0 (Linux; Android 14; SAMSUNG SM-S918N) AppleWebKit/537.36 (KHTML, like Gecko) SamsungBrowser/24.0 Chrome/117.0.0.0 Mobile Safari/537.36",
    platform: "Linux armv81",
  },
  // Android Chrome '데스크톱 사이트 보기': UA는 Linux 데스크톱이지만 userAgentData는 Android
  androidDesktopMode: {
    userAgent:
      "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
    platform: "Linux x86_64",
    userAgentData: { platform: "Android", mobile: false },
  },
  linuxChrome: {
    userAgent:
      "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
    platform: "Linux x86_64",
    userAgentData: { platform: "Linux", mobile: false },
  },
  chromeOS: {
    userAgent:
      "Mozilla/5.0 (X11; CrOS x86_64 14541.0.0) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
    platform: "Linux x86_64",
    userAgentData: { platform: "Chrome OS", mobile: false },
  },
};

describe("detectPlatform", () => {
  it.each([
    ["macOS Safari", NAV.macSafari, "apple"],
    ["macOS Chrome", NAV.macChrome, "apple"],
    ["iPhone Safari", NAV.iPhone, "apple"],
    ["iPadOS 모바일 모드", NAV.iPadMobile, "apple"],
    ["iPadOS 데스크톱 모드", NAV.iPadDesktop, "apple"],
    ["Windows Chrome", NAV.windowsChrome, "windows"],
    ["Windows Edge", NAV.windowsEdge, "windows"],
    ["Windows Firefox", NAV.windowsFirefox, "windows"],
    ["Android Chrome", NAV.androidChrome, "android"],
    ["삼성 인터넷", NAV.samsungInternet, "android"],
    ["Android 데스크톱 사이트 보기", NAV.androidDesktopMode, "android"],
    ["Linux Chrome", NAV.linuxChrome, "other"],
    ["ChromeOS", NAV.chromeOS, "other"],
  ] as const)("%s → %s", (_label, nav, expected) => {
    expect(detectPlatform(nav)).toBe(expected);
  });

  it("navigator가 없으면 other다", () => {
    expect(detectPlatform(undefined)).toBe("other");
  });

  it("platform 값만 있어도 판별한다", () => {
    expect(detectPlatform({ userAgent: "", platform: "MacIntel" })).toBe("apple");
    expect(detectPlatform({ userAgent: "", platform: "Win32" })).toBe("windows");
  });
});

interface KeyInit {
  key?: string;
  code?: string;
  metaKey?: boolean;
  ctrlKey?: boolean;
  altKey?: boolean;
  shiftKey?: boolean;
  isComposing?: boolean;
  repeat?: boolean;
}

const key = (init: KeyInit) => ({
  key: "k",
  code: "KeyK",
  metaKey: false,
  ctrlKey: false,
  altKey: false,
  shiftKey: false,
  isComposing: false,
  repeat: false,
  ...init,
});

const NON_APPLE: Platform[] = ["windows", "android", "other"];

describe("isPaletteShortcut", () => {
  it("Apple에서는 ⌘K만 받는다", () => {
    expect(isPaletteShortcut(key({ metaKey: true }), "apple")).toBe(true);
  });

  it("Apple에서 Ctrl+K는 가로채지 않는다", () => {
    expect(isPaletteShortcut(key({ ctrlKey: true }), "apple")).toBe(false);
    expect(isPaletteShortcut(key({ ctrlKey: true, metaKey: true }), "apple")).toBe(false);
  });

  it.each(NON_APPLE)("%s에서는 Ctrl+K를 받고 Meta+K는 받지 않는다", (platform) => {
    expect(isPaletteShortcut(key({ ctrlKey: true }), platform)).toBe(true);
    expect(isPaletteShortcut(key({ metaKey: true }), platform)).toBe(false);
    expect(isPaletteShortcut(key({ ctrlKey: true, metaKey: true }), platform)).toBe(false);
  });

  it("수정 키 없이 K만 누르면 아니다", () => {
    expect(isPaletteShortcut(key({}), "apple")).toBe(false);
    expect(isPaletteShortcut(key({}), "windows")).toBe(false);
  });

  it("한글 입력기에서 key가 ㅏ여도 물리 키 KeyK면 받는다", () => {
    expect(isPaletteShortcut(key({ key: "ㅏ", ctrlKey: true }), "windows")).toBe(true);
    expect(isPaletteShortcut(key({ key: "ㅏ", metaKey: true }), "apple")).toBe(true);
  });

  it("Caps Lock으로 대문자 K가 와도 받는다", () => {
    expect(isPaletteShortcut(key({ key: "K", ctrlKey: true }), "windows")).toBe(true);
  });

  it("다른 배열 자판에서 key가 k면 물리 키가 달라도 받는다", () => {
    expect(isPaletteShortcut(key({ key: "k", code: "KeyV", ctrlKey: true }), "windows")).toBe(true);
  });

  it("다른 키는 받지 않는다", () => {
    expect(isPaletteShortcut(key({ key: "j", code: "KeyJ", ctrlKey: true }), "windows")).toBe(false);
    expect(isPaletteShortcut(key({ key: "ㅓ", code: "KeyJ", metaKey: true }), "apple")).toBe(false);
  });

  it.each([
    ["조합 중(isComposing)", { isComposing: true }],
    ["Alt", { altKey: true }],
    ["Shift", { shiftKey: true }],
    ["길게 눌러 반복", { repeat: true }],
  ] as const)("%s이면 받지 않는다", (_label, extra) => {
    expect(isPaletteShortcut(key({ metaKey: true, ...extra }), "apple")).toBe(false);
    expect(isPaletteShortcut(key({ ctrlKey: true, ...extra }), "windows")).toBe(false);
  });

  it("repeat 값이 없으면 반복이 아닌 것으로 본다", () => {
    const event: Partial<ReturnType<typeof key>> = key({ ctrlKey: true });
    delete event.repeat;
    expect(isPaletteShortcut(event as Parameters<typeof isPaletteShortcut>[0], "windows")).toBe(true);
  });
});

describe("단축키 표시", () => {
  it("Apple은 ⌘K, 나머지는 Ctrl K로 보여 준다", () => {
    expect(shortcutLabel("apple")).toBe("⌘K");
    for (const platform of NON_APPLE) expect(shortcutLabel(platform)).toBe("Ctrl K");
  });

  it("aria-keyshortcuts 값은 Meta+K · Control+K다", () => {
    expect(shortcutAria("apple")).toBe("Meta+K");
    for (const platform of NON_APPLE) expect(shortcutAria(platform)).toBe("Control+K");
  });
});

describe("isTouchKeyboard", () => {
  const original = window.matchMedia;

  afterEach(() => {
    window.matchMedia = original;
    vi.restoreAllMocks();
  });

  const mockMatchMedia = (matchingQuery: string | null) => {
    const spy = vi.fn((query: string) => ({
      matches: query === matchingQuery,
      media: query,
      onchange: null,
      addListener: () => undefined,
      removeListener: () => undefined,
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
      dispatchEvent: () => false,
    }));
    window.matchMedia = spy as unknown as typeof window.matchMedia;
    return spy;
  };

  it("터치 화면(hover 없음 · 굵은 포인터)이면 참이다", () => {
    const spy = mockMatchMedia("(hover: none) and (pointer: coarse)");
    expect(isTouchKeyboard()).toBe(true);
    expect(spy).toHaveBeenCalledWith("(hover: none) and (pointer: coarse)");
  });

  it("마우스 · 트랙패드 환경이면 거짓이다", () => {
    mockMatchMedia(null);
    expect(isTouchKeyboard()).toBe(false);
  });

  it("matchMedia가 없으면 거짓이다", () => {
    (window as unknown as { matchMedia?: unknown }).matchMedia = undefined;
    expect(isTouchKeyboard()).toBe(false);
  });
});
