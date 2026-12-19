// 운영체제별 검색 단축키 · 표시. 화면 코드와 분리해 테스트할 수 있게 순수 함수로 둔다.
//
// - Apple(macOS · iPadOS · iOS): ⌘K. Ctrl+K는 macOS 입력창에서 "줄 끝까지 지우기"라 가로채지 않는다.
// - Windows · Linux · ChromeOS · Android(외장 키보드): Ctrl+K.
// - 한글 입력기가 켜져 있으면 key가 "k" 대신 "ㅏ"(Windows) 등으로 오므로 물리 키(code)로도 본다.

export type Platform = "apple" | "windows" | "android" | "other";

interface NavigatorLike {
  userAgent: string;
  platform?: string;
  userAgentData?: { platform?: string; mobile?: boolean };
}

export const detectPlatform = (nav: NavigatorLike | undefined): Platform => {
  if (!nav) return "other";
  const hint = `${nav.userAgentData?.platform ?? ""} ${nav.platform ?? ""} ${nav.userAgent}`;
  // Android UA에도 "Linux"가 있으므로 Android를 먼저 본다.
  if (/android/i.test(hint)) return "android";
  // iPadOS Safari는 데스크톱 모드에서 "Macintosh"로 자신을 소개한다 — 그래도 Apple 단축키가 맞다.
  if (/mac|iphone|ipad|ipod/i.test(hint)) return "apple";
  if (/win/i.test(hint)) return "windows";
  return "other";
};

interface ShortcutEventLike {
  key: string;
  code: string;
  metaKey: boolean;
  ctrlKey: boolean;
  altKey: boolean;
  shiftKey: boolean;
  isComposing: boolean;
  repeat?: boolean;
}

/** 이 키 입력이 검색 팔레트 단축키(⌘K / Ctrl+K)인가 */
export const isPaletteShortcut = (event: ShortcutEventLike, platform: Platform): boolean => {
  if (event.isComposing || event.altKey || event.shiftKey || event.repeat) return false;
  const modifier = platform === "apple" ? event.metaKey && !event.ctrlKey : event.ctrlKey && !event.metaKey;
  if (!modifier) return false;
  return event.code === "KeyK" || event.key.toLowerCase() === "k";
};

/** 버튼에 보여 줄 단축키 글자 */
export const shortcutLabel = (platform: Platform): string => (platform === "apple" ? "⌘K" : "Ctrl K");

/** aria-keyshortcuts 값(화면 읽기 프로그램용) */
export const shortcutAria = (platform: Platform): string => (platform === "apple" ? "Meta+K" : "Control+K");

/**
 * 주 입력이 터치(휴대폰 · 태블릿 화면 키보드)인가.
 * 화면 키보드의 Enter는 '이동 · 검색' 버튼이라, 한글 조합 중에 눌러도 사용자는 실행을 기대한다.
 * (데스크톱 키보드에서는 조합 중 Enter = 글자 확정 — AIOT21 원본과 같다)
 */
export const isTouchKeyboard = (): boolean =>
  typeof window !== "undefined" &&
  typeof window.matchMedia === "function" &&
  window.matchMedia("(hover: none) and (pointer: coarse)").matches;
