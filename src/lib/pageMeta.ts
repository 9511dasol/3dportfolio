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
