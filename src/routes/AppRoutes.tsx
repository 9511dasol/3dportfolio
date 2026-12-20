import { lazy, Suspense, useLayoutEffect } from "react";
import { Route, Routes, useNavigationType } from "react-router-dom";
import App from "../App";
import ErrorBoundary from "../components/ErrorBoundary";
import SiteCommand from "../components/command/SiteCommand";
import { HOME_TITLE } from "../lib/pageMeta";
import { loadFreelance, loadNotFound, loadProjectDetail } from "./lazyPages";

const ProjectDetail = lazy(loadProjectDetail);
const Freelance = lazy(loadFreelance);
const NotFound = lazy(loadNotFound);

// 같은 탭 안에서 홈 → 상세 → 뒤로 가기 했을 때 홈의 스크롤 위치를 되돌리기 위한 값.
// 새로고침하면 사라지므로(모듈 변수) 오래된 값으로 엉뚱한 곳에 가지 않는다.
let savedHomeScrollY: number | null = null;

const HomeRoute = () => {
  const navigationType = useNavigationType();

  useLayoutEffect(() => {
    const html = document.documentElement;
    document.title = HOME_TITLE;

    // 뒤로 · 앞으로 가기(POP)로 돌아왔고 #앵커가 없으면 떠날 때 위치로 되돌린다.
    // #portfolio 같은 앵커가 있으면 App.tsx의 앵커 처리가 이동을 맡는다.
    const restoreY =
      navigationType === "POP" && !window.location.hash ? savedHomeScrollY : null;
    let timers: number[] = [];
    const events = ["wheel", "touchstart", "keydown", "pointerdown"] as const;
    const enableSnap = () => html.classList.add("homeSnap");
    const stopRestore = () => {
      timers.forEach(clearTimeout);
      timers = [];
      events.forEach((name) => window.removeEventListener(name, stopRestore));
      enableSnap();
    };

    // 포트폴리오 구간은 화면에 들어온 뒤에야 내용(스냅 지점)이 생긴다. 그 전에 스냅을 켜면
    // 되돌린 위치나 #앵커 위치가 가까운 다른 섹션으로 끌려가므로, 내용이 그려질 시간을 두고
    // 위치를 다시 맞춘 다음 스냅을 켠다(#앵커 이동은 App.tsx가 0 · 0.3 · 1 · 2초에 맞춘다).
    // 사용자가 먼저 움직이면 바로 스냅을 켜고 그만둔다.
    if (restoreY === null && !window.location.hash) {
      // 세로 스냅은 홈(섹션 단위 화면)에서만 쓴다 — 상세 페이지는 보통 문서처럼 스크롤한다.
      enableSnap();
    } else {
      const go = () => {
        if (restoreY !== null) window.scrollTo({ top: restoreY, behavior: "instant" });
      };
      go();
      timers = [
        window.setTimeout(go, 300),
        window.setTimeout(go, 1000),
        window.setTimeout(() => {
          go();
          stopRestore();
        }, restoreY !== null ? 1200 : 2200),
      ];
      events.forEach((name) =>
        window.addEventListener(name, stopRestore, { once: true, passive: true }),
      );
    }

    return () => {
      savedHomeScrollY = window.scrollY;
      stopRestore();
      html.classList.remove("homeSnap");
    };
    // 마운트 시점의 이동 종류만 본다.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return <App />;
};

const PageFallback = () => <div style={{ minHeight: "100vh" }} aria-busy="true" />;

const LoadError = () => (
  <main style={{ minHeight: "100vh", display: "grid", placeItems: "center", padding: 24, textAlign: "center" }}>
    <p>
      페이지를 불러오지 못했습니다. <a href="/" style={{ textDecoration: "underline" }}>홈으로 가기</a>
    </p>
  </main>
);

const AppRoutes = () => (
  <>
    <ErrorBoundary fallback={<LoadError />}>
      <Suspense fallback={<PageFallback />}>
        <Routes>
          <Route path="/" element={<HomeRoute />} />
          <Route path="/projects/:id" element={<ProjectDetail />} />
          <Route path="/freelance" element={<Freelance />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </Suspense>
    </ErrorBoundary>
    {/* 사이트 전체 ⌘K 검색 — 페이지가 바뀌어도 그대로 남는다. 고장 나도 페이지는 살린다 */}
    <ErrorBoundary fallback={null}>
      <SiteCommand />
    </ErrorBoundary>
  </>
);

export default AppRoutes;
