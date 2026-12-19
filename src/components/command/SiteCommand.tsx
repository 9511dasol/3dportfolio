import { useCallback, useEffect, useRef, useState, type ComponentType } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import ErrorBoundary from "../ErrorBoundary.jsx";
import type { SiteCommand as Command } from "./siteCommands";
import "./siteCommand.css";

// 사이트 전체 ⌘K(Windows는 Ctrl+K) 팔레트를 여는 버튼 · 단축키. 창(SitePalette)은 따로 받는다:
// 페이지가 한가해지면 미리 받아 두고, 그 전에 열면 그때 받는다.
//
// React.lazy를 쓰지 않는 이유: lazy는 한 번 실패한 import를 그대로 기억해서, 배포로 파일 이름이
// 바뀌었거나 잠깐 오프라인이었을 때 다시 받을 길이 없다. 여기서는 실패하면 알리고 다음에 다시 받는다.

type PaletteProps = { open: boolean; onClose: () => void; onRun: (command: Command) => void };

const loadPalette = () => import("./SitePalette");

const IS_APPLE = typeof navigator !== "undefined" && /Mac|iPhone|iPad|iPod/.test(navigator.userAgent);
const SHORTCUT_LABEL = IS_APPLE ? "⌘K" : "Ctrl K";
const TOAST_MS = 2600;

const prefersReducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * 이동한 구간으로 키보드 초점도 옮긴다(화면 읽기 프로그램 · Tab 사용자가 이어서 읽도록).
 * 구간의 첫 제목, 없으면 구간 자체에 초점을 둔다. 초점 테두리는 그리지 않는다(.cmdFocusTarget).
 */
const focusSection = (id: string): void => {
  const section = document.getElementById(id);
  if (!section) return;
  const target = section.querySelector<HTMLElement>("h1, h2") ?? section;
  if (!target.hasAttribute("tabindex")) target.setAttribute("tabindex", "-1");
  target.classList.add("cmdFocusTarget");
  target.focus({ preventScroll: true });
};

/**
 * 홈의 구간으로 스크롤한다. 프로젝트 목록처럼 화면에 들어와야 그려지는(지연 로드) 구간은
 * 처음에는 스냅 지점이 없어서, 세로 스냅이 켜져 있으면 바로 위 구간으로 끌려가 끝내 그려지지 않는다.
 * 그래서 이동하는 동안 스냅을 잠시 끄고, 내용이 그려질 시간을 둔 뒤 위치를 다시 맞추고 스냅을 켠다.
 * 사용자가 먼저 움직이면 바로 스냅을 켜고 그만둔다.
 */
const scrollToSection = (id: string): void => {
  const html = document.documentElement;
  const hadSnap = html.classList.contains("homeSnap");
  html.classList.remove("homeSnap");

  const align = (behavior: ScrollBehavior) =>
    document.getElementById(id)?.scrollIntoView({ behavior, block: "start" });
  align(prefersReducedMotion() ? "instant" : "smooth");

  const events = ["wheel", "touchstart", "keydown", "pointerdown"] as const;
  const fix = () => {
    const top = document.getElementById(id)?.getBoundingClientRect().top ?? 0;
    if (Math.abs(top) > 4) align("instant");
  };
  let timers: number[] = [];
  const finish = () => {
    timers.forEach(clearTimeout);
    timers = [];
    events.forEach((name) => window.removeEventListener(name, finish));
    // 그사이 홈을 떠났으면(상세 페이지로 이동 등) 스냅을 되살리지 않는다.
    if (hadSnap && window.location.pathname === "/") html.classList.add("homeSnap");
  };
  timers = [
    window.setTimeout(fix, 900),
    window.setTimeout(() => {
      fix();
      finish();
    }, 1800),
  ];
  // 이 이동을 시작한 키 입력(Enter)이 끝난 다음부터 사용자 조작을 본다.
  window.setTimeout(() => {
    events.forEach((name) => window.addEventListener(name, finish, { once: true, passive: true }));
  }, 0);
};

const SiteCommand = () => {
  const [open, setOpen] = useState(false);
  const [Palette, setPalette] = useState<ComponentType<PaletteProps> | null>(null);
  const [toast, setToast] = useState({ id: 0, text: "" });
  const toastTimer = useRef<number>();
  const navigate = useNavigate();
  const { pathname } = useLocation();

  const notify = useCallback((text: string) => {
    window.clearTimeout(toastTimer.current);
    // 같은 문구를 다시 띄워도 읽어 주도록 매번 새 id로 바꾼다.
    setToast((prev) => ({ id: prev.id + 1, text }));
    toastTimer.current = window.setTimeout(() => setToast((prev) => ({ ...prev, text: "" })), TOAST_MS);
  }, []);

  useEffect(() => () => window.clearTimeout(toastTimer.current), []);

  /** 창 코드를 받아 둔다. 실패하면 false — 다음에 열 때 다시 시도한다 */
  const ensurePalette = useCallback(
    () =>
      loadPalette().then(
        (module) => {
          setPalette(() => module.default);
          return true;
        },
        () => false,
      ),
    [],
  );

  const toggle = useCallback(
    (next?: boolean) => {
      ensurePalette().then((ok) => {
        if (ok) setOpen((value) => next ?? !value);
        else notify("검색 창을 불러오지 못했습니다. 잠시 후 다시 시도해 주세요.");
      });
    },
    [ensurePalette, notify],
  );

  // ⌘K / Ctrl+K: 열려 있으면 닫는다. 한글 조합 중에는 가로채지 않는다.
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.isComposing || !(event.metaKey || event.ctrlKey) || event.altKey || event.shiftKey) return;
      if (event.key.toLowerCase() !== "k" && event.code !== "KeyK") return;
      event.preventDefault();
      toggle();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [toggle]);

  // 첫 화면이 다 그려진 뒤 한가할 때 창을 미리 받아 둔다.
  useEffect(() => {
    const preload = () => void ensurePalette();
    if ("requestIdleCallback" in window) {
      const id = window.requestIdleCallback(preload, { timeout: 6000 });
      return () => window.cancelIdleCallback(id);
    }
    const id = setTimeout(preload, 4000);
    return () => clearTimeout(id);
  }, [ensurePalette]);

  const run = (command: Command) => {
    setOpen(false);
    const { run: action } = command;
    // 창이 닫히면서 브라우저가 초점을 여는 버튼으로 되돌린다. 그 뒤에 초점을 옮겨야 하므로 한 박자 늦춘다.
    const later = (fn: () => void, ms = 50) => window.setTimeout(fn, ms);

    switch (action.type) {
      case "section": {
        const hash = `#${action.id}`;
        if (pathname === "/") {
          // 주소의 #도 맞춰 둔다 — 새로고침 · 뒤로 가기가 보던 구간 기준으로 동작하게.
          navigate({ pathname: "/", hash }, { replace: true });
          scrollToSection(action.id);
          later(() => focusSection(action.id));
        } else {
          navigate({ pathname: "/", hash });
          // 홈의 구간은 지연 로드되므로 내용이 그려진 다음에 초점을 옮긴다.
          later(() => focusSection(action.id), 700);
        }
        break;
      }
      case "route":
        if (action.to === pathname) {
          // 이미 보고 있는 페이지면 맨 위로만 올린다.
          window.scrollTo({ top: 0, behavior: prefersReducedMotion() ? "instant" : "smooth" });
          later(() => document.querySelector<HTMLElement>("main h1")?.focus({ preventScroll: true }));
        } else {
          navigate(action.to);
        }
        break;
      case "open":
        window.open(action.href, "_blank", "noopener,noreferrer");
        break;
      case "copy":
        if (!navigator.clipboard) {
          notify(`복사하지 못했습니다 — ${action.text}`);
          break;
        }
        navigator.clipboard.writeText(action.text).then(
          () => notify(action.done),
          () => notify(`복사하지 못했습니다 — ${action.text}`),
        );
        break;
      default:
    }
  };

  return (
    <>
      <button
        type="button"
        className="scTrigger"
        onClick={() => toggle(true)}
        onPointerEnter={() => void ensurePalette()}
        aria-label="사이트 검색 열기"
        aria-haspopup="dialog"
        aria-keyshortcuts={IS_APPLE ? "Meta+K" : "Control+K"}
      >
        <svg viewBox="0 0 20 20" width="16" height="16" aria-hidden="true">
          <circle cx="8.5" cy="8.5" r="5.5" fill="none" stroke="currentColor" strokeWidth="1.8" />
          <path d="m13 13 4 4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
        <span>검색</span>
        <kbd className="scKbd" aria-hidden="true">
          {SHORTCUT_LABEL}
        </kbd>
      </button>

      {/* 창이 그리는 중에 고장 나도 여는 버튼 · 단축키는 남는다 */}
      {Palette && (
        <ErrorBoundary fallback={null}>
          <Palette open={open} onClose={() => setOpen(false)} onRun={run} />
        </ErrorBoundary>
      )}

      <div className="srOnly" role="status" aria-live="polite">
        {toast.text && <span key={toast.id}>{toast.text}</span>}
      </div>
      {toast.text && (
        <div className="scToast" aria-hidden="true">
          {toast.text}
        </div>
      )}
    </>
  );
};

export default SiteCommand;
