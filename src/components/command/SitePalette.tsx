import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent } from "react";
import { searchCommands, GROUP_ORDER, type CommandHit, type SiteCommand } from "./siteCommands";
import { isTouchKeyboard } from "./platform";
import "./sitePalette.css";

// 사이트 전체 ⌘K 팔레트(창). 처음 열 때 따로 받는다 — 여는 단축키와 버튼은 SiteCommand.tsx.
// 네이티브 <dialog>의 showModal()로 연다: 뒤 화면 조작 막기 · Esc 닫기 · 닫은 뒤 초점 되돌리기를
// 브라우저가 맡는다.

interface Props {
  open: boolean;
  onClose: () => void;
  onRun: (command: SiteCommand) => void;
}

const Highlighted = ({ text, hit }: { text: string; hit: CommandHit }) => {
  const match = hit.labelMatch;
  if (!match) return <>{text}</>;
  return (
    <>
      {text.slice(0, match.start)}
      <mark className="spMark">{text.slice(match.start, match.end)}</mark>
      {text.slice(match.end)}
    </>
  );
};

const SitePalette = ({ open, onClose, onRun }: Props) => {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const composingRef = useRef(false);
  // 입력창에서 누른 채 배경으로 끌고 나가 놓은 경우는 닫지 않는다.
  const pressedOnBackdrop = useRef(false);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const baseId = useId();
  const listId = `${baseId}-list`;
  const optionId = (index: number) => `${baseId}-opt-${index}`;

  const hits = useMemo(() => searchCommands(query), [query]);
  const activeIndex = hits.length === 0 ? -1 : Math.min(active, hits.length - 1);
  const searching = query.trim() !== "";

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      setQuery("");
      setActive(0);
      dialog.showModal();
      inputRef.current?.focus();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  useEffect(() => setActive(0), [query]);

  // 모바일: 화면 키보드가 올라오면 보이는 높이(visualViewport)가 줄어든다. 그 높이를 CSS 변수로 넘겨
  // 결과 목록이 키보드 뒤로 숨지 않게 한다(iOS Safari는 키보드가 떠도 dvh가 줄지 않는다).
  useEffect(() => {
    const dialog = dialogRef.current;
    const viewport = window.visualViewport;
    if (!open || !dialog || !viewport) return;
    const update = () => dialog.style.setProperty("--sp-vvh", `${Math.round(viewport.height)}px`);
    update();
    viewport.addEventListener("resize", update);
    return () => {
      viewport.removeEventListener("resize", update);
      dialog.style.removeProperty("--sp-vvh");
    };
  }, [open]);

  // 고른 항목이 보이도록 목록만 스크롤한다.
  useEffect(() => {
    const list = listRef.current;
    const option = activeIndex >= 0 ? document.getElementById(optionId(activeIndex)) : null;
    if (!list || !option) return;
    const top = option.offsetTop;
    const bottom = top + option.offsetHeight;
    if (top < list.scrollTop) list.scrollTop = top;
    else if (bottom > list.scrollTop + list.clientHeight) list.scrollTop = bottom - list.clientHeight;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeIndex]);

  // 조합 중에 누른 화면 키보드 Enter는 조합이 끝난 뒤(검색어가 확정된 뒤) 실행한다.
  const pendingEnterRef = useRef(false);
  const runActiveRef = useRef<() => void>(() => undefined);
  runActiveRef.current = () => {
    if (activeIndex >= 0) onRun(hits[activeIndex].command);
  };

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    // 한글 조합 중의 Enter는 글자 확정용이다(데스크톱). 화면 키보드에서는 조합이 끝나면 실행한다.
    if (composingRef.current || event.nativeEvent.isComposing || event.keyCode === 229) {
      if (event.key === "Enter" && isTouchKeyboard()) pendingEnterRef.current = true;
      return;
    }
    if (hits.length === 0) return;
    switch (event.key) {
      case "ArrowDown":
        event.preventDefault();
        setActive((activeIndex + 1) % hits.length);
        break;
      case "ArrowUp":
        event.preventDefault();
        setActive((activeIndex - 1 + hits.length) % hits.length);
        break;
      case "Home":
        event.preventDefault();
        setActive(0);
        break;
      case "End":
        event.preventDefault();
        setActive(hits.length - 1);
        break;
      case "Enter":
        event.preventDefault();
        onRun(hits[activeIndex].command);
        break;
      default:
    }
  };

  const renderOption = (hit: CommandHit, index: number) => {
    const { command } = hit;
    const isActive = index === activeIndex;
    return (
      <div
        key={command.id}
        id={optionId(index)}
        role="option"
        aria-selected={isActive}
        className={`spOption ${isActive ? "spOptionActive" : ""}`}
        onMouseMove={() => index !== activeIndex && setActive(index)}
        onMouseDown={(event) => event.preventDefault()}
        onClick={() => onRun(command)}
      >
        <span className="spLabel">
          <Highlighted text={command.label} hit={hit} />
        </span>
        {command.hint && <span className="spHint">{command.hint}</span>}
        {searching && <span className="spTag">{command.group}</span>}
      </div>
    );
  };

  // 검색어가 없으면 묶음별로, 있으면 일치 등급 순으로 한 줄에 늘어놓는다.
  let body;
  if (hits.length === 0) {
    body = null;
  } else if (searching) {
    body = hits.map(renderOption);
  } else {
    let index = -1;
    body = GROUP_ORDER.map((group, groupIndex) => {
      const inGroup = hits.filter((hit) => hit.command.group === group);
      if (inGroup.length === 0) return null;
      const headId = `${baseId}-g${groupIndex}`;
      return (
        <div key={group} role="group" aria-labelledby={headId}>
          <p id={headId} className="spGroupHead">
            {group}
          </p>
          {inGroup.map((hit) => {
            index += 1;
            return renderOption(hit, index);
          })}
        </div>
      );
    });
  }

  return (
    <dialog
      ref={dialogRef}
      className="sp"
      aria-label="사이트 검색"
      onClose={onClose}
      onCancel={(event) => {
        // Esc: 검색어가 있으면 먼저 지운다.
        if (query) {
          event.preventDefault();
          setQuery("");
        }
      }}
      onPointerDown={(event) => {
        pressedOnBackdrop.current = event.target === event.currentTarget;
      }}
      onClick={(event) => {
        // 창 바깥(배경)을 누르면 닫는다.
        if (pressedOnBackdrop.current && event.target === event.currentTarget) onClose();
        pressedOnBackdrop.current = false;
      }}
    >
      <div className="spPanel">
        <div className="spBar">
          <svg className="spIcon" viewBox="0 0 20 20" width="18" height="18" aria-hidden="true">
            <circle cx="8.5" cy="8.5" r="5.5" fill="none" stroke="currentColor" strokeWidth="1.8" />
            <path d="m13 13 4 4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
          </svg>
          <input
            ref={inputRef}
            className="spInput"
            type="text"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            onKeyDown={onKeyDown}
            onCompositionStart={() => {
              composingRef.current = true;
            }}
            onCompositionEnd={() => {
              composingRef.current = false;
              if (pendingEnterRef.current) {
                pendingEnterRef.current = false;
                // 조합 확정에 따른 입력값 갱신 · 다시 그리기가 끝난 뒤 실행한다.
                window.setTimeout(() => runActiveRef.current(), 0);
              }
            }}
            /* 320px 폭에서도 잘리지 않게 짧게 — 초성 안내는 아래 안내 줄에 둔다 */
            placeholder="프로젝트 · 메뉴 검색"
            role="combobox"
            aria-label="사이트 검색"
            aria-expanded={hits.length > 0}
            aria-controls={listId}
            aria-autocomplete="list"
            aria-activedescendant={activeIndex >= 0 ? optionId(activeIndex) : undefined}
            autoComplete="off"
            autoCorrect="off"
            autoCapitalize="off"
            spellCheck={false}
            enterKeyHint="go"
            inputMode="search"
          />
          <button type="button" className="spClose" onClick={onClose}>
            닫기
          </button>
        </div>
        <div ref={listRef} id={listId} role="listbox" aria-label="검색 결과" className="spList">
          {body}
        </div>
        {hits.length === 0 && <p className="spEmpty">일치하는 항목이 없습니다.</p>}
        <p className="spFoot spFootTouch" aria-hidden="true">
          초성 검색 가능(ㅇㄹ) · 항목을 눌러 이동 · 바깥을 누르면 닫힘
        </p>
        <p className="spFoot spFootKeys" aria-hidden="true">
          <kbd>↑</kbd>
          <kbd>↓</kbd> 이동 <kbd>Enter</kbd> 실행 <kbd>Esc</kbd> 닫기 · 초성 검색 가능(ㅇㄹ)
        </p>
        <p className="srOnly" role="status" aria-live="polite">
          {searching ? (hits.length > 0 ? `결과 ${hits.length}건` : "일치하는 항목이 없습니다") : ""}
        </p>
      </div>
    </dialog>
  );
};

export default SitePalette;
