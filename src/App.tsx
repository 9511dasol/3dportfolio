import { lazy, Suspense, useEffect, type CSSProperties } from "react";
import LazyLoad from "react-lazy-load";
import ErrorBoundary from "./components/ErrorBoundary";
import { NUM_PORTFOLIO_ITEMS } from "./components/portfolio/portfolioConstants";
const Hero = lazy(() => import("./components/hero/Hero"));
const Services = lazy(() => import("./components/services/Services"));
const Skill = lazy(() => import("./components/skill/Skill"));
const Portfolio = lazy(() => import("./components/portfolio/Portfolio"));
const Contact = lazy(() => import("./components/contact/Contact"));

const fallbackStyle: CSSProperties = {
  height: "100%",
  display: "flex",
  flexDirection: "column",
  alignItems: "center",
  justifyContent: "center",
  gap: 16,
  textAlign: "center",
};

// 3D(WebGL) 화면을 그리지 못했을 때 첫 화면 대신 보여 주는 최소 안내
const HeroFallback = () => (
  <div style={fallbackStyle}>
    <h1>한다솔</h1>
    <p>Frontend Developer · React · Next.js · TypeScript</p>
    <p>
      <a href="#services">작업 보기</a> · <a href="#contact">Contact Me</a>
    </p>
  </div>
);

const SectionFallback = () => (
  <div style={fallbackStyle}>
    <p>이 구간을 표시하지 못했습니다.</p>
    <a href="mailto:9511dasole@gmail.com">9511dasole@gmail.com</a>
  </div>
);

// CSS 사용자 정의 속성(--pcount)을 style에 넣기 위한 타입
type ContainerStyle = CSSProperties & { "--pcount": number };

const containerStyle: ContainerStyle = { "--pcount": 1 + NUM_PORTFOLIO_ITEMS };

const App = () => {
  // 주소에 #contact 같은 앵커를 달고 처음 들어오면, 브라우저가 앵커를 찾는 시점에는 아직 섹션이
  // 그려지지 않아 맨 위에 머문다. 섹션이 그려진 뒤 직접 이동하고, 위쪽 구간 높이가 늦게 정해지는
  // 경우에 대비해 몇 번 더 맞춘다. 사용자가 먼저 스크롤하면 그만둔다.
  useEffect(() => {
    let id = "";
    try {
      id = decodeURIComponent(window.location.hash.slice(1));
    } catch {
      return;
    }
    if (!id) return;
    const go = () =>
      document.getElementById(id)?.scrollIntoView({ behavior: "instant" });
    const timers = [0, 300, 1000, 2000].map((ms) => setTimeout(go, ms));
    const stop = () => timers.forEach(clearTimeout);
    const events: (keyof WindowEventMap)[] = ["wheel", "touchstart", "keydown", "pointerdown"];
    events.forEach((name) =>
      window.addEventListener(name, stop, { once: true, passive: true })
    );
    return () => {
      stop();
      events.forEach((name) => window.removeEventListener(name, stop));
    };
  }, []);

  return (
    // --pcount: 포트폴리오 구간 높이(1 + 항목 수) — 자리표시자와 실제 섹션이 같은 단위(svh)를 쓰게 한다.
    // 섹션 껍데기(id)는 항상 렌더링해 첫 로드에서도 #contact 같은 앵커가 동작하게 하고,
    // 무거운 포트폴리오 내용만 화면 근처에서 지연 로드한다.
    <div className="container" style={containerStyle}>
      <section id="home">
        <ErrorBoundary fallback={<HeroFallback />}>
          <Suspense fallback={null}>
            <Hero />
          </Suspense>
        </ErrorBoundary>
      </section>
      <section id="services">
        <ErrorBoundary fallback={<SectionFallback />}>
          <Suspense fallback={null}>
            <Services />
          </Suspense>
        </ErrorBoundary>
      </section>
      <section id="skills">
        <ErrorBoundary fallback={<SectionFallback />}>
          <Suspense fallback={null}>
            <Skill />
          </Suspense>
        </ErrorBoundary>
      </section>
      {/* LazyLoad의 height prop은 로드 후에도 inline 고정 높이로 남아 내용이 넘치므로,
          높이는 CSS의 min-height(.lazySlot)로만 지정한다. */}
      <div id="portfolio">
        <ErrorBoundary fallback={null}>
          <Suspense fallback={null}>
            <LazyLoad className="lazySlot lazyPortfolio" offset={-100}>
              <Portfolio />
            </LazyLoad>
          </Suspense>
        </ErrorBoundary>
      </div>
      <section id="contact">
        <ErrorBoundary fallback={<SectionFallback />}>
          <Suspense fallback={null}>
            <Contact />
          </Suspense>
        </ErrorBoundary>
      </section>
    </div>
  );
};

export default App;
