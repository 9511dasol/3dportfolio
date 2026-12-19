import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent } from "react";
import { GRADE_LABEL } from "../../lib/search/hangul";
import { isTouchKeyboard } from "../command/platform";
import { DEMO_STOCKS, EXAMPLE_QUERIES } from "./stockData";
import {
  modeLabel,
  searchStocks,
  type Mode,
  type Stock,
  type StockGroup,
  type StockHit,
} from "./stockSearch";
import "./stockPaletteDemo.css";

// AIOT21 Stock의 ⌘K 종목 검색 팔레트를 페이지 안에 옮긴 데모. 서버 없이 브라우저에서만 돈다.
// 실제 서비스는 ⌘K로 열리는 창이지만, 여기서는 읽는 흐름을 끊지 않도록 본문 안에 둔다.

const MODE_CHIPS: { key: Mode; label: string }[] = [
  { key: "name", label: "이름" },
  { key: "initials", label: "초성" },
  { key: "code", label: "코드" },
  { key: "ticker", label: "티커" },
];

const RECENT_LIMIT = 5;

/** 일치한 구간만 <mark>로 감싼다 */
const Highlighted = ({ text, start, end }: { text: string; start: number; end: number }) =>
  start >= end ? (
    <>{text}</>
  ) : (
    <>
      {text.slice(0, start)}
      <mark className="spdMark">{text.slice(start, end)}</mark>
      {text.slice(end)}
    </>
  );

const StockPaletteDemo = () => {
  const [raw, setRaw] = useState("");
  const [active, setActive] = useState(0);
  const [recent, setRecent] = useState<Stock[]>([]);
  const [picked, setPicked] = useState<Stock | null>(null);
  const composingRef = useRef(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const baseId = useId();
  const listId = `${baseId}-list`;
  const optionId = (index: number) => `${baseId}-opt-${index}`;

  const result = useMemo(() => searchStocks(DEMO_STOCKS, raw), [raw]);
  const { parsed } = result;

  // 검색어가 비었으면 최근 선택을 보여 준다(AIOT21의 '최근 검색' 그룹).
  const groups: StockGroup[] = useMemo(() => {
    if (parsed.query || parsed.prefix) return result.groups;
    if (recent.length === 0) return [];
    return [
      {
        key: "name",
        label: "최근 선택",
        hits: recent.map((stock) => ({
          stock,
          grade: 0,
          match: { grade: 0, start: 0, end: 0 },
          field: "name",
        })),
      },
    ];
  }, [parsed.query, parsed.prefix, result.groups, recent]);

  const flat: StockHit[] = useMemo(() => groups.flatMap((group) => group.hits), [groups]);
  const activeIndex = flat.length === 0 ? -1 : Math.min(active, flat.length - 1);

  // 검색어가 바뀌면 첫 결과로 돌아간다.
  useEffect(() => setActive(0), [raw]);

  // 키보드로 고른 항목이 목록 밖으로 나가면 목록만 스크롤한다(페이지는 움직이지 않는다).
  useEffect(() => {
    const list = listRef.current;
    const option = activeIndex >= 0 ? document.getElementById(optionId(activeIndex)) : null;
    if (!list || !option) return;
    const top = option.offsetTop;
    const bottom = top + option.offsetHeight;
    if (top < list.scrollTop) list.scrollTop = top;
    else if (bottom > list.scrollTop + list.clientHeight) list.scrollTop = bottom - list.clientHeight;
    // optionId는 baseId에서만 바뀐다.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeIndex]);

  const choose = (stock: Stock) => {
    setPicked(stock);
    setRecent((list) => [stock, ...list.filter((item) => item.code !== stock.code)].slice(0, RECENT_LIMIT));
  };

  const pendingEnterRef = useRef(false);
  const chooseActiveRef = useRef<() => void>(() => undefined);
  chooseActiveRef.current = () => {
    if (activeIndex >= 0) choose(flat[activeIndex].stock);
  };

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    // 한글 조합 중의 Enter · 방향키는 글자 확정용이다 — 목록 선택으로 가로채지 않는다.
    // (Safari는 조합을 끝내는 keydown에 isComposing=false · keyCode 229를 보낸다)
    // 화면 키보드(휴대폰)의 Enter는 '검색' 버튼이라, 조합이 끝난 뒤 선택까지 이어서 한다.
    if (composingRef.current || event.nativeEvent.isComposing || event.keyCode === 229) {
      if (event.key === "Enter" && isTouchKeyboard()) pendingEnterRef.current = true;
      return;
    }

    switch (event.key) {
      case "ArrowDown":
        if (flat.length === 0) return;
        event.preventDefault();
        setActive((activeIndex + 1) % flat.length);
        break;
      case "ArrowUp":
        if (flat.length === 0) return;
        event.preventDefault();
        setActive((activeIndex - 1 + flat.length) % flat.length);
        break;
      case "Enter":
        if (activeIndex < 0) return;
        event.preventDefault();
        choose(flat[activeIndex].stock);
        break;
      case "Escape":
        if (!raw) return;
        event.preventDefault();
        setRaw("");
        break;
      default:
    }
  };

  const tryExample = (query: string) => {
    setRaw(query);
    inputRef.current?.focus();
  };

  const chipOn = (key: Mode) => parsed.mode === key && (parsed.query !== "" || parsed.prefix !== null);
  const hasQuery = parsed.query !== "";
  const statusText = hasQuery
    ? result.total > 0
      ? `결과 ${result.total}건`
      : "일치하는 종목이 없습니다"
    : "";

  let optionIndex = -1;

  return (
    <div className="spd">
      <div className="spdWindow">
        <div className="spdBar">
          <svg className="spdSearchIcon" viewBox="0 0 20 20" width="18" height="18" aria-hidden="true">
            <circle cx="8.5" cy="8.5" r="5.5" fill="none" stroke="currentColor" strokeWidth="1.8" />
            <path d="m13 13 4 4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
          </svg>
          <input
            ref={inputRef}
            className="spdInput"
            type="text"
            value={raw}
            onChange={(event) => setRaw(event.target.value)}
            onKeyDown={onKeyDown}
            onCompositionStart={() => {
              composingRef.current = true;
            }}
            onCompositionEnd={() => {
              composingRef.current = false;
              if (pendingEnterRef.current) {
                pendingEnterRef.current = false;
                window.setTimeout(() => chooseActiveRef.current(), 0);
              }
            }}
            /* 320px 폭에서도 잘리지 않게 짧게 — 초성 예시(ㅅㅅ)는 아래 「눌러 보기」에 있다 */
            placeholder="종목명 · 초성 · 코드 · 티커"
            role="combobox"
            aria-label="종목 검색 데모"
            aria-expanded={flat.length > 0}
            aria-controls={listId}
            aria-autocomplete="list"
            aria-activedescendant={activeIndex >= 0 ? optionId(activeIndex) : undefined}
            aria-describedby={`${baseId}-help`}
            autoComplete="off"
            autoCorrect="off"
            autoCapitalize="off"
            spellCheck={false}
            enterKeyHint="search"
            inputMode="search"
          />
          {raw && (
            <button
              type="button"
              className="spdClear"
              onClick={() => {
                setRaw("");
                inputRef.current?.focus();
              }}
            >
              지우기
            </button>
          )}
        </div>

        <div className="spdModes">
          <span className="spdModesLabel">해석</span>
          {(parsed.query || parsed.prefix) && (
            <span className="srOnly">{modeLabel(parsed.mode, parsed.query)}</span>
          )}
          <ul className="spdChips" aria-hidden="true">
            {MODE_CHIPS.map(({ key, label }) => (
              <li key={key} className={`spdChip ${chipOn(key) ? "spdChipOn" : ""}`}>
                {chipOn(key) ? modeLabel(key, parsed.query) : label}
              </li>
            ))}
          </ul>
          {parsed.prefix && (
            <span className="spdPrefix">
              접두어 <kbd>{parsed.prefix}</kbd>
            </span>
          )}
        </div>

        <div className="spdBody">
          <div ref={listRef} id={listId} className="spdList" role="listbox" aria-label="검색 결과">
            {groups.map((group, groupIndex) => {
              const headId = `${baseId}-group-${groupIndex}`;
              return (
                <div key={group.label} role="group" aria-labelledby={headId} className="spdGroup">
                  <p id={headId} className="spdGroupHead">
                    {group.label}
                  </p>
                  {group.hits.map((hit) => {
                    optionIndex += 1;
                    const index = optionIndex;
                    const { stock } = hit;
                    const isActive = index === activeIndex;
                    const isRecent = group.label === "최근 선택";
                    return (
                      <div
                        key={stock.code}
                        id={optionId(index)}
                        role="option"
                        aria-selected={isActive}
                        className={`spdOption ${isActive ? "spdOptionActive" : ""}`}
                        onMouseMove={() => index !== activeIndex && setActive(index)}
                        onMouseDown={(event) => event.preventDefault()}
                        onClick={() => choose(stock)}
                      >
                        <span className="spdName">
                          {hit.field === "name" ? (
                            <Highlighted text={stock.name} start={hit.match.start} end={hit.match.end} />
                          ) : (
                            stock.name
                          )}
                        </span>
                        <span className="spdCode">
                          {hit.field === "code" ? (
                            <Highlighted text={stock.code} start={hit.match.start} end={hit.match.end} />
                          ) : (
                            stock.code
                          )}
                        </span>
                        <span className={`spdEn ${hit.field === "nameEn" ? "spdEnHit" : ""}`}>
                          {hit.field === "nameEn" ? (
                            <Highlighted text={stock.nameEn} start={hit.match.start} end={hit.match.end} />
                          ) : (
                            stock.nameEn
                          )}
                        </span>
                        <span className="spdMeta">
                          <span className={`spdMarket spdMarket-${stock.market}`}>{stock.market}</span>
                          {!isRecent && <span className="spdGrade">{GRADE_LABEL[hit.grade]}</span>}
                        </span>
                      </div>
                    );
                  })}
                </div>
              );
            })}
          </div>
          {hasQuery && result.total === 0 && <p className="spdEmpty">일치하는 종목이 없습니다.</p>}
          {!hasQuery && groups.length === 0 && (
            <p className="spdEmpty">
              {parsed.prefix
                ? "접두어 뒤에 검색어를 입력해 보세요."
                : "아래 예시를 눌러 보거나 직접 입력해 보세요."}
            </p>
          )}
        </div>

        <div className="spdFoot">
          <p className="spdKeys spdKeysTouch" aria-hidden="true">
            종목을 눌러 선택
          </p>
          <p id={`${baseId}-help`} className="spdKeys spdKeysDesktop">
            <kbd>↑</kbd>
            <kbd>↓</kbd> 이동 <kbd>Enter</kbd> 선택 <kbd>Esc</kbd> 지우기
          </p>
          <p className="spdStat" aria-hidden="true">
            {hasQuery && `${result.total}건`}
          </p>
        </div>
      </div>

      <p className="srOnly" role="status" aria-live="polite">
        {statusText}
      </p>

      <div className="spdExamples">
        <p className="spdExamplesLabel">눌러 보기</p>
        <ul className="spdExampleList">
          {EXAMPLE_QUERIES.map(({ query, hint }) => (
            <li key={query}>
              <button type="button" className="spdExample" onClick={() => tryExample(query)}>
                <code>{query}</code>
                <span>{hint}</span>
              </button>
            </li>
          ))}
        </ul>
      </div>

      <p className="spdPicked" role="status" aria-live="polite">
        {picked ? (
          <>
            선택: <strong>{picked.name}</strong> · {picked.code} — 실제 서비스에서는 이 종목의 상세 화면으로
            이동합니다.
          </>
        ) : (
          "데모 데이터는 예시 종목 25개이며, 시가총액 순서도 예시입니다."
        )}
      </p>
    </div>
  );
};

export default StockPaletteDemo;
