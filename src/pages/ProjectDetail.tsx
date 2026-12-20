import { lazy, Suspense, useLayoutEffect, useRef, type ComponentType, type LazyExoticComponent, type ReactNode } from "react";
import { Link, useLocation, useNavigationType, useParams } from "react-router-dom";
import RichText from "../components/RichText";
import { getAdjacentCases, getCase, type CaseStudy } from "../data/cases";
import { casePath } from "../data/cases/ids";
import type { CaseDemoId, CaseStar } from "../data/cases/types";
import ErrorBoundary from "../components/ErrorBoundary";
import { SITE_NAME, useDocumentTitle } from "../lib/pageMeta";
import NotFound from "./NotFound";
import "./projectDetail.css";

const CONTACT = {
  pdf: "/portfolio_HDS.pdf",
  email: "9511dasole@gmail.com",
  github: "https://github.com/9511dasol",
};

const STAR_BLOCKS: { key: keyof CaseStar; letter: string; label: string }[] = [
  { key: "situation", letter: "S", label: "상황" },
  { key: "problem", letter: "P", label: "문제" },
  { key: "action", letter: "A", label: "해결" },
  { key: "result", letter: "R", label: "성과" },
];

// 데모는 해당 프로젝트 페이지에서만 따로 받는다.
const DEMOS: Record<CaseDemoId, { title: string; intro: string; Component: LazyExoticComponent<ComponentType> }> = {
  "stock-palette": {
    title: "⌘K 검색 팔레트 직접 해 보기",
    // 「…무시)을」처럼 닫는 괄호 뒤에 조사를 붙이면 괄호 뒤에서 줄이 바뀌어 「을」만 다음 줄로 떨어진다 — 괄호를 문장 끝으로 옮겼다
    intro:
      "AIOT21 Stock의 종목 검색 규칙을 브라우저 안에서 그대로 돌려 봅니다(초성 검색 · 접두어 범위 지정 · 등급 안 시가총액순 · 한글 조합 중 Enter 무시). 서버 없이 예시 종목으로 동작합니다.",
    Component: lazy(() => import("../components/demo/StockPaletteDemo")),
  },
};

const DemoFallback = () => <div className="csDemoFallback" aria-busy="true" />;

const PORTFOLIO_LIST = { pathname: "/", hash: "#portfolio" };

// 외주 소개(/freelance)의 「자세히 보기」로 들어오면 router state { from: "freelance" }가 붙는다 —
// 그때만 위쪽 「←」 링크가 외주 소개로 돌아간다. 그 밖에는 홈의 프로젝트 목록으로.
const isFromFreelance = (state: unknown): boolean =>
  typeof state === "object" && state !== null && "from" in state && state.from === "freelance";

const ExternalIcon = () => (
  <svg className="csIcon" viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
    <path
      d="M6 3h7v7M13 3 6.5 9.5M11 9.5V13H3V5h3.5"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

const Paragraphs = ({ text }: { text: string }) => (
  <>
    {text
      .split(/\n{2,}/)
      .filter(Boolean)
      .map((para, i) => (
        <p key={i}>
          <RichText text={para} />
        </p>
      ))}
  </>
);

/** 제목(h2)이 있는 본문 구간. id는 aria-labelledby에 쓴다 */
const Section = ({
  id,
  title,
  eyebrow,
  children,
}: {
  id: string;
  title: string;
  eyebrow?: string;
  children: ReactNode;
}) => (
  <section className="csSection" aria-labelledby={`${id}-title`}>
    <div className="csSectionHead">
      {eyebrow && (
        <p className="csEyebrow" aria-hidden="true">
          {eyebrow}
        </p>
      )}
      <h2 id={`${id}-title`} className="csH2">
        {title}
      </h2>
    </div>
    {children}
  </section>
);

const CaseView = ({ data }: { data: CaseStudy }) => {
  const titleRef = useRef<HTMLHeadingElement>(null);
  const navigationType = useNavigationType();
  const location = useLocation();
  const fromFreelance = isFromFreelance(location.state);
  const { prev, next } = getAdjacentCases(data.id);

  useDocumentTitle(`${data.title} · ${SITE_NAME}`);

  // 상세 페이지에 들어오면(다른 프로젝트로 넘어가도) 맨 위에서 시작한다.
  // 링크로 들어온 경우에는 화면 읽기 프로그램이 새 페이지를 알도록 제목에 초점을 둔다.
  useLayoutEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
    if (navigationType !== "POP") titleRef.current?.focus({ preventScroll: true });
  }, [data.id, navigationType]);

  const meta = [data.period, data.team, data.role].filter(Boolean);
  const hasStar = STAR_BLOCKS.some(({ key }) => data.star[key]);
  const team = data.contributions.team ?? [];
  const hasContrib = data.contributions.mine.length > 0 || team.length > 0;
  const figures = data.figures ?? [];
  const integrated = data.stack.integrated ?? [];
  const hasStack = data.stack.main.length > 0 || integrated.length > 0;
  const demo = data.demo ? DEMOS[data.demo] : undefined;

  return (
    <div className="cs">
      <a className="csSkip" href="#cs-main">
        본문으로 건너뛰기
      </a>
      <header className="csTop">
        <nav className="csTopInner" aria-label="사이트">
          {fromFreelance ? (
            <Link to="/freelance" state={{ restore: true }} className="csBack">
              <span aria-hidden="true">←</span> 외주 소개로
            </Link>
          ) : (
            <Link to={PORTFOLIO_LIST} className="csBack">
              <span aria-hidden="true">←</span> 프로젝트 목록
            </Link>
          )}
          <Link to="/" className="csHome">
            한다솔
          </Link>
        </nav>
      </header>

      <main id="cs-main" className="csMain" tabIndex={-1}>
        <header className="csHero">
          <div className="csHeroMeta">
            <span className="csCategory">{data.category}</span>
            {data.status && (
              <span className="csBadge">
                <span className="csBadgeDot" aria-hidden="true" />
                {data.status}
              </span>
            )}
          </div>
          <h1 className="csTitle" ref={titleRef} tabIndex={-1}>
            {data.title}
          </h1>
          <p className="csSummary">
            <RichText text={data.summary} />
          </p>
          {meta.length > 0 && (
            <dl className="csInfo">
              {[
                ["기간", data.period],
                ["구성", data.team],
                ["역할", data.role],
              ]
                .filter(([, value]) => value)
                .map(([label, value]) => (
                  <div key={label}>
                    <dt>{label}</dt>
                    <dd>{value}</dd>
                  </div>
                ))}
            </dl>
          )}
          {data.links.length > 0 && (
            <div className="csLinks">
              {data.links.map((link, i) => (
                <a
                  key={link.href}
                  href={link.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`csBtn ${i === 0 ? "csBtnPrimary" : ""}`}
                >
                  {link.label}
                  <ExternalIcon />
                  <span className="srOnly">(새 창)</span>
                </a>
              ))}
            </div>
          )}
        </header>

        {data.metrics.length > 0 && (
          <section className="csSection csMetricsWrap" aria-labelledby="cs-metrics-title">
            <h2 id="cs-metrics-title" className="srOnly">
              핵심 수치
            </h2>
            <ul className="csMetrics">
              {data.metrics.map((metric) => (
                <li key={metric.label} className="csMetric">
                  <p className="csMetricValue">
                    {metric.value}
                    {metric.unit && <span className="csMetricUnit">{metric.unit}</span>}
                  </p>
                  <p className="csMetricLabel">{metric.label}</p>
                  {metric.note && (
                    <p className="csMetricNote">
                      <RichText text={metric.note} />
                    </p>
                  )}
                </li>
              ))}
            </ul>
          </section>
        )}

        {hasStar && (
          <Section id="cs-star" eyebrow="Problem → Solution → Result" title="문제와 해결">
            <ol className="csStar">
              {STAR_BLOCKS.filter(({ key }) => data.star[key]).map(({ key, letter, label }) => (
                <li key={key} className={`csStarItem csStar-${key}`}>
                  <h3 className="csStarHead">
                    <span className="csStarLetter" aria-hidden="true">
                      {letter}
                    </span>
                    {label}
                  </h3>
                  <p>
                    <RichText text={data.star[key]} />
                  </p>
                </li>
              ))}
            </ol>
          </Section>
        )}

        {hasContrib && (
          <Section id="cs-role" eyebrow="My Role" title="내 역할과 기여">
            <div className={`csContrib ${team.length > 0 ? "csContribTwo" : ""}`}>
              <div className="csContribCol">
                <h3 className="csH3">직접 구현</h3>
                {team.length === 0 && (
                  <p className="csContribNote">{data.team} 프로젝트 — 아래 항목을 모두 직접 맡았습니다.</p>
                )}
                <ul className="csList">
                  {data.contributions.mine.map((item) => (
                    <li key={item}>
                      <RichText text={item} />
                    </li>
                  ))}
                </ul>
              </div>
              {team.length > 0 && (
                <div className="csContribCol csContribTeam">
                  <h3 className="csH3">팀원 구현 · 연동</h3>
                  <p className="csContribNote">팀원이 구현한 부분 — 저는 연동 · 활용만 했습니다.</p>
                  <ul className="csList csListMuted">
                    {team.map((item) => (
                      <li key={item}>
                        <RichText text={item} />
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </Section>
        )}

        {data.deepDives.length > 0 && (
          <Section id="cs-deep" eyebrow="Deep Dive" title="기술 심화">
            <div className="csDives">
              {data.deepDives.map((dive, i) => (
                <article key={dive.title} className="csDive">
                  <h3 className="csDiveTitle">
                    <span className="csDiveNum" aria-hidden="true">
                      {String(i + 1).padStart(2, "0")}
                    </span>
                    {dive.title}
                  </h3>
                  <div className="csProse">
                    <Paragraphs text={dive.body} />
                  </div>
                  {dive.steps && dive.steps.length > 0 && (
                    <ol className="csSteps" aria-label={`${dive.title} 단계`}>
                      {dive.steps.map((step) => (
                        <li key={step}>{step}</li>
                      ))}
                    </ol>
                  )}
                  {dive.points && dive.points.length > 0 && (
                    <ul className="csList">
                      {dive.points.map((point) => (
                        <li key={point}>
                          <RichText text={point} />
                        </li>
                      ))}
                    </ul>
                  )}
                </article>
              ))}
            </div>
          </Section>
        )}

        {demo && (
          <Section id="cs-demo" eyebrow="Live Demo" title={demo.title}>
            <p className="csDemoIntro">{demo.intro}</p>
            <ErrorBoundary fallback={<p className="csDemoIntro">데모를 불러오지 못했습니다.</p>}>
              <Suspense fallback={<DemoFallback />}>
                <demo.Component />
              </Suspense>
            </ErrorBoundary>
          </Section>
        )}

        {figures.length > 0 && (
          <Section id="cs-figures" eyebrow="Screens" title="화면">
            <div className="csFigures">
              {figures.map((figure) => {
                const img = (
                  <img
                    src={figure.src}
                    alt={figure.alt}
                    width={figure.width}
                    height={figure.height}
                    loading="lazy"
                    decoding="async"
                  />
                );
                return (
                  <figure key={figure.src} className="csFigure">
                    {figure.href ? (
                      <a href={figure.href} target="_blank" rel="noopener noreferrer" className="csFigureLink">
                        {img}
                        <span className="srOnly">(새 창에서 열기)</span>
                      </a>
                    ) : (
                      img
                    )}
                    <figcaption>
                      <RichText text={figure.caption} />
                    </figcaption>
                  </figure>
                );
              })}
            </div>
          </Section>
        )}

        {hasStack && (
          <Section id="cs-stack" eyebrow="Tech Stack" title="기술 스택">
            <div className="csStack">
              {data.stack.main.length > 0 && (
                <div className="csStackGroup">
                  <h3 className="csStackLabel">주력</h3>
                  <ul className="csChips">
                    {data.stack.main.map((name) => (
                      <li key={name} className="csChip">
                        {name}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              {integrated.length > 0 && (
                <div className="csStackGroup">
                  <h3 className="csStackLabel">
                    연동 <span className="csStackHint">직접 구현하지 않고 연결해 사용</span>
                  </h3>
                  <ul className="csChips">
                    {integrated.map((name) => (
                      <li key={name} className="csChip csChipSub">
                        {name}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </Section>
        )}

        <nav className="csPager" aria-label="다른 프로젝트">
          {prev ? (
            <Link to={casePath(prev.id)} state={fromFreelance ? location.state : undefined} className="csPagerLink csPagerPrev" rel="prev">
              <span className="csPagerDir">
                <span aria-hidden="true">←</span> 이전 프로젝트
              </span>
              <span className="csPagerTitle">{prev.title}</span>
            </Link>
          ) : (
            <span />
          )}
          {next ? (
            <Link to={casePath(next.id)} state={fromFreelance ? location.state : undefined} className="csPagerLink csPagerNext" rel="next">
              <span className="csPagerDir">
                다음 프로젝트 <span aria-hidden="true">→</span>
              </span>
              <span className="csPagerTitle">{next.title}</span>
            </Link>
          ) : (
            <Link to={PORTFOLIO_LIST} className="csPagerLink csPagerNext">
              <span className="csPagerDir">
                전체 목록 <span aria-hidden="true">→</span>
              </span>
              <span className="csPagerTitle">프로젝트 목록</span>
            </Link>
          )}
        </nav>

        <section className="csCta" aria-labelledby="cs-cta-title">
          <h2 id="cs-cta-title" className="csCtaTitle">
            더 궁금한 점이 있으신가요?
          </h2>
          <p className="csCtaDesc">전체 포트폴리오와 코드를 확인하거나 메일로 편하게 연락해 주세요.</p>
          <div className="csLinks csCtaLinks">
            <a href={CONTACT.pdf} target="_blank" rel="noopener noreferrer" className="csBtn csBtnPrimary">
              포트폴리오 PDF
              <span className="srOnly">(새 창)</span>
            </a>
            <a href={`mailto:${CONTACT.email}`} className="csBtn">
              {CONTACT.email}
            </a>
            <a href={CONTACT.github} target="_blank" rel="noopener noreferrer" className="csBtn">
              GitHub
              <ExternalIcon />
              <span className="srOnly">(새 창)</span>
            </a>
          </div>
        </section>
      </main>

      <footer className="csFooter">
        <Link to="/">한다솔 · 프론트엔드 · 백엔드 개발자 포트폴리오</Link>
      </footer>
    </div>
  );
};

const ProjectDetail = () => {
  const { id } = useParams();
  const data = getCase(id);
  if (!data) return <NotFound />;
  // key: 다른 프로젝트로 넘어가면 화면 상태를 새로 시작한다.
  return <CaseView key={data.id} data={data} />;
};

export default ProjectDetail;
