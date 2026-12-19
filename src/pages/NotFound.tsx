import { useLayoutEffect } from "react";
import { Link } from "react-router-dom";
import { SITE_NAME, useDocumentTitle } from "../lib/pageMeta";
import "./notFound.css";

const NotFound = () => {
  useDocumentTitle(`페이지를 찾을 수 없습니다 · ${SITE_NAME}`);
  useLayoutEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
  }, []);

  return (
    <main className="nf">
      <p className="nfCode" aria-hidden="true">
        404
      </p>
      <h1 className="nfTitle">페이지를 찾을 수 없습니다</h1>
      <p className="nfDesc">주소가 바뀌었거나 없는 프로젝트입니다.</p>
      <div className="nfActions">
        <Link to="/" className="nfBtn nfBtnPrimary">
          홈으로 가기
        </Link>
        <Link to={{ pathname: "/", hash: "#portfolio" }} className="nfBtn">
          프로젝트 목록 보기
        </Link>
      </div>
    </main>
  );
};

export default NotFound;
