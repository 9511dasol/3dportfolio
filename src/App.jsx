import { lazy, Suspense } from "react";
import LazyLoad from "react-lazy-load";
import { NUM_PORTFOLIO_ITEMS } from "./components/portfolio/portfolioConstants";
const Hero = lazy(() => import("./components/hero/Hero"));
const Services = lazy(() => import("./components/services/Services"));
const Portfolio = lazy(() => import("./components/portfolio/Portfolio"));
const Contact = lazy(() => import("./components/contact/Contact"));

const App = () => {
  return (
    // --pcount: 포트폴리오 구간 높이(1 + 항목 수) — 자리표시자와 실제 섹션이 같은 단위(svh)를 쓰게 한다.
    // LazyLoad의 height prop은 로드 후에도 inline 고정 높이로 남아 내용이 넘치므로,
    // 높이는 CSS의 min-height(.lazySlot)로만 지정한다.
    <div className="container" style={{ "--pcount": 1 + NUM_PORTFOLIO_ITEMS }}>
      <section id="home">
        <Hero />
      </section>
      <Suspense fallback={"loading..."}>
        <LazyLoad className="lazySlot" offset={-100}>
          <section id="services">
            <Services />
          </section>
        </LazyLoad>
      </Suspense>
      <Suspense fallback={"loading..."}>
        <LazyLoad className="lazySlot lazyPortfolio" offset={-100}>
          {/* <section id="#portfo/lio"> */}
          <Portfolio />
        </LazyLoad>
      </Suspense>
      {/* </section> */}
      <Suspense fallback={"loading..."}>
        <LazyLoad className="lazySlot" offset={-100}>
          <section id="contact">
            <Contact />
          </section>
        </LazyLoad>
      </Suspense>
    </div>
    // <Test3D />
  );
};

export default App;
