import { useEffect } from "react";

export const SITE_NAME = "한다솔 포트폴리오";
// index.html의 <title>과 같아야 한다.
export const HOME_TITLE = "한다솔 · 프론트엔드 · 백엔드 개발자 포트폴리오";

/** 이 화면이 떠 있는 동안 문서 제목을 바꾸고, 벗어나면 홈 제목으로 되돌린다. */
export const useDocumentTitle = (title: string): void => {
  useEffect(() => {
    document.title = title;
    return () => {
      document.title = HOME_TITLE;
    };
  }, [title]);
};

export interface PageMeta {
  /** <meta name="robots" content> — 예: "noindex" */
  robots?: string;
  /** <link rel="canonical" href> — 절대 주소 */
  canonical?: string;
}

/**
 * <head>의 태그 하나를 바꾸고, 되돌리는 함수를 돌려준다.
 * 태그가 원래 있었으면 원래 값으로, 없었으면 만든 태그를 지워서 되돌린다.
 */
function setHeadTag(selector: string, create: () => HTMLElement, attr: string, value: string): () => void {
  const existing = document.head.querySelector<HTMLElement>(selector);
  const el = existing ?? create();
  const previous = existing ? existing.getAttribute(attr) : null;
  el.setAttribute(attr, value);
  if (!existing) document.head.appendChild(el);
  return () => {
    if (!existing) el.remove();
    else if (previous === null) el.removeAttribute(attr);
    else el.setAttribute(attr, previous);
  };
}

/**
 * 페이지별 robots · canonical을 지금 문서에 적용하고, 원래대로 되돌리는 함수를 돌려준다.
 * (index.html에는 홈 기준 canonical 하나만 있다 — 다른 화면은 떠 있는 동안만 바꾼다.)
 */
export function applyPageMeta({ robots, canonical }: PageMeta): () => void {
  const restores: (() => void)[] = [];
  if (robots !== undefined) {
    restores.push(
      setHeadTag(
        'meta[name="robots"]',
        () => {
          const meta = document.createElement("meta");
          meta.setAttribute("name", "robots");
          return meta;
        },
        "content",
        robots,
      ),
    );
  }
  if (canonical !== undefined) {
    restores.push(
      setHeadTag(
        'link[rel="canonical"]',
        () => {
          const link = document.createElement("link");
          link.setAttribute("rel", "canonical");
          return link;
        },
        "href",
        canonical,
      ),
    );
  }
  return () => restores.reverse().forEach((restore) => restore());
}

/** 이 화면이 떠 있는 동안 robots · canonical을 바꾸고, 벗어나면 원래 값으로 되돌린다. */
export const usePageMeta = ({ robots, canonical }: PageMeta): void => {
  useEffect(() => applyPageMeta({ robots, canonical }), [robots, canonical]);
};
