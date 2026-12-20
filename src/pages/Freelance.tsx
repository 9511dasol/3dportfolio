import { Fragment, useLayoutEffect, useRef, useState, type FormEvent } from "react";
import { Link, useLocation, useNavigationType } from "react-router-dom";
import { casePath } from "../data/cases/ids";
import {
  FREELANCE_CONTACT,
  FREELANCE_HERO,
  FREELANCE_KINDS,
  FREELANCE_MESSAGE_PLACEHOLDER,
  FREELANCE_NOTE,
  FREELANCE_PROCESS,
  FREELANCE_SERVICES_MAIN,
  FREELANCE_SERVICES_SUB,
  FREELANCE_TITLE,
  FREELANCE_TRUST,
  FREELANCE_WORKS,
  type FreelanceKind,
  type FreelanceService,
  type FreelanceWork,
} from "../data/freelance";
import { useDocumentTitle, usePageMeta } from "../lib/pageMeta";
import { preloadProjectDetail } from "../routes/lazyPages";
import "./freelance.css";

// 외주 소개 페이지(/freelance) — 홈 · 메뉴 · ⌘K 검색에는 걸지 않고 링크로만 공유한다.
// three.js · motion을 쓰지 않는다(첫 화면이 가볍게 뜨도록 CSS 애니메이션만).

const { email: EMAIL, github: GITHUB_URL, githubLabel: GITHUB_LABEL, pdf: PDF_URL } = FREELANCE_CONTACT;

// 메일은 서버 함수(api/contact.ts)가 보낸다. kind가 있으면 제목이 [외주 문의 · <kind>]가 된다.
const CONTACT_ENDPOINT = "/api/contact";
// 링크로만 공유하는 페이지라 검색 결과에는 내지 않는다(떠 있는 동안만 — 벗어나면 index.html 값으로 되돌린다).
const PAGE_META = { robots: "noindex", canonical: "https://portfolio3d-coral.vercel.app/freelance" };
// 내려받을 때 파일 이름(사이트 주소의 파일 이름은 freelance_HDS.pdf 그대로)
const PDF_FILENAME = "한다솔_프리랜서소개서.pdf";
// 허니팟 칸 이름 — 자동 완성이 알아보는 이름(company · organization 등)을 피한다. 서버에는 company로 보낸다.
const HONEYPOT_NAME = "fl_hp_field";
// 상세 페이지에 넘기는 표시 — 상세의 「←」 링크가 이 페이지로 돌아오게 한다(ProjectDetail.tsx).
const FROM_FREELANCE = { from: "freelance" } as const;
// 「자세히 보기」를 누를 때 이 페이지의 스크롤 위치를 적어 두고, 상세의 「← 외주 소개로」로 돌아오면 되살린다.
const FREELANCE_SCROLL_KEY = "fl-scroll";
const saveScroll = () => {
  try {
    sessionStorage.setItem(FREELANCE_SCROLL_KEY, String(window.scrollY));
  } catch {
    // 저장소를 못 쓰면(사생활 보호 모드 등) 맨 위에서 다시 시작한다.
  }
};
const readSavedScroll = (): number | null => {
  try {
    const v = Number(sessionStorage.getItem(FREELANCE_SCROLL_KEY));
    return Number.isFinite(v) && v > 0 ? v : null;
  } catch {
    return null;
  }
};
const wantsRestore = (state: unknown): boolean =>
  typeof state === "object" && state !== null && "restore" in state && state.restore === true;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
// 서버(api/contact.ts)의 LIMITS와 같다.
const LIMITS = { name: 50, email: 120, message: 2000 };

type Status = "idle" | "sending" | "success" | "error" | "invalid" | "unavailable" | "limited";
type Field = "name" | "email" | "kind" | "message";
type FormValues = Record<Field, string>;
type FormErrors = Partial<Record<Field, string>>;

const FIELDS: Field[] = ["name", "email", "kind", "message"];
const EMPTY: FormValues = { name: "", email: "", kind: "", message: "" };

const isKind = (value: string): value is FreelanceKind => (FREELANCE_KINDS as readonly string[]).includes(value);

function validate({ name, email, kind, message }: FormValues): FormErrors {
  const errors: FormErrors = {};
  if (!name.trim()) errors.name = "이름을 입력해 주세요.";
  else if (name.trim().length < 2) errors.name = "이름은 2자 이상 입력해 주세요.";
  if (!email.trim()) errors.email = "이메일을 입력해 주세요.";
  else if (!EMAIL_PATTERN.test(email.trim())) errors.email = "이메일 형식을 확인해 주세요.";
  if (!isKind(kind)) errors.kind = "작업 종류를 골라 주세요.";
  if (!message.trim()) errors.message = "문의 내용을 입력해 주세요.";
  else if (message.trim().length < 2) errors.message = "문의 내용은 2자 이상 입력해 주세요.";
  return errors;
}

// 400 응답 본문의 error 문구만 꺼낸다.
function readServerError(data: unknown): string {
  if (typeof data === "object" && data !== null && "error" in data) {
    return typeof data.error === "string" ? data.error : "";
  }
  return "";
}

// 폼을 쓸 수 없을 때 메일 앱으로 — 제목에 작업 종류만 미리 넣는다(입력한 개인 정보는 주소에 싣지 않는다).
const mailtoHref = (kind: string) =>
  isKind(kind) ? `mailto:${EMAIL}?subject=${encodeURIComponent(`[외주 문의 · ${kind}]`)}` : `mailto:${EMAIL}`;

const ExternalIcon = () => (
  <svg className="flIcon" viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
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

// "배포 · 운영까지"처럼 가운뎃점으로 이은 두 낱말은 한 줄에 둔다 — 줄 첫머리가 "·"로 시작하지 않게.
const KeepMiddot = ({ text }: { text: string }) => (
  <>
    {text.split(/(\S+ · \S+)/).map((chunk, i) =>
      i % 2 === 1 ? (
        <span key={i} className="flNoWrap">
          {chunk}
        </span>
      ) : (
        chunk
      ),
    )}
  </>
);

const NewTab = () => <span className="flSrOnly">(새 창)</span>;

const SectionHead = ({ id, eyebrow, title }: { id: string; eyebrow: string; title: string }) => (
  <div className="flSectionHead">
    <p className="flEyebrow" aria-hidden="true">
      {eyebrow}
    </p>
    <h2 id={id} className="flH2">
      {title}
    </h2>
  </div>
);

const PSR: { key: "problem" | "solution" | "result"; label: string }[] = [
  { key: "problem", label: "문제" },
  { key: "solution", label: "해결" },
  { key: "result", label: "결과" },
];

const WorkCard = ({ work }: { work: FreelanceWork }) => {
  const titleId = `fl-work-${work.id}`;
  return (
    <article className="flWork" aria-labelledby={titleId}>
      <div className="flWorkMedia">
        <img
          src={work.image.src}
          srcSet={work.image.srcSet}
          sizes="(max-width: 900px) 100vw, 540px"
          alt={work.image.alt}
          width={work.image.width}
          height={work.image.height}
          loading="lazy"
          decoding="async"
        />
      </div>
      <div className="flWorkBody">
        <header className="flWorkHead">
          <h3 id={titleId} className="flWorkTitle">
            {work.name}
            <span className="flWorkTagline">
              <span className="flSrOnly"> — </span>
              {work.tagline}
            </span>
          </h3>
          <p className="flWorkMeta">
            <span>{work.team}</span>
            <span className="flWorkPeriod">{work.period}</span>
          </p>
        </header>
        <dl className="flPsr">
          {PSR.map(({ key, label }) => (
            <div key={key} className={`flPsrItem flPsr-${key}`}>
              <dt>{label}</dt>
              <dd>{work[key]}</dd>
            </div>
          ))}
        </dl>
        <div className="flWorkLinks">
          <a href={work.link.href} target="_blank" rel="noopener noreferrer" className="flBtn flBtnSmall">
            {work.link.kind === "service" ? "서비스 보기" : "코드 보기"}
            <ExternalIcon />
            <NewTab />
          </a>
          <Link
            to={casePath(work.id)}
            state={FROM_FREELANCE}
            onClick={saveScroll}
            className="flBtn flBtnSmall flBtnGhost"
            onPointerEnter={preloadProjectDetail}
            onFocus={preloadProjectDetail}
          >
            자세히 보기
            <span className="flSrOnly">: {work.name}</span>
            <span aria-hidden="true">→</span>
          </Link>
        </div>
      </div>
    </article>
  );
};

const ServiceCard = ({ service, tier }: { service: FreelanceService; tier: "main" | "sub" }) => (
  <li className={`flService flService-${tier}`}>
    <span className="flServiceTier">{tier === "main" ? "주력" : "가능"}</span>
    <h3 className="flServiceTitle">{service.title}</h3>
    <p className="flServiceDesc">{service.description}</p>
    <p className="flServiceBasis">
      <span className="flServiceBasisLabel">근거</span>
      {service.basis}
    </p>
  </li>
);

const InquiryForm = () => {
  const [status, setStatus] = useState<Status>("idle");
  const [serverMessage, setServerMessage] = useState("");
  const [errors, setErrors] = useState<FormErrors>({});
  const [values, setValues] = useState<FormValues>(EMPTY);
  const form = useRef<HTMLFormElement>(null);
  const isSending = status === "sending";

  const update = (field: Field, value: string) => {
    setValues((prev) => ({ ...prev, [field]: value }));
    setErrors((prev) => (prev[field] ? { ...prev, [field]: undefined } : prev));
  };

  const fieldProps = (field: Field) => ({
    id: `fl-${field}`,
    name: field,
    "data-field": field,
    required: true,
    "aria-required": true,
    "aria-invalid": errors[field] ? true : undefined,
    "aria-describedby": errors[field] ? `fl-${field}-error` : undefined,
    value: values[field],
  });

  const fieldError = (field: Field) =>
    errors[field] && (
      <p className="flFieldError" id={`fl-${field}-error`}>
        {errors[field]}
      </p>
    );

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (isSending) return;

    const nextErrors = validate(values);
    setErrors(nextErrors);
    const firstInvalid = FIELDS.find((f) => nextErrors[f]);
    if (firstInvalid) {
      setStatus("idle");
      form.current?.querySelector<HTMLElement>(`[data-field="${firstInvalid}"]`)?.focus();
      return;
    }

    const honeypot = form.current?.elements.namedItem(HONEYPOT_NAME);
    setStatus("sending");
    setServerMessage("");
    try {
      const response = await fetch(CONTACT_ENDPOINT, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: values.name.trim(),
          email: values.email.trim(),
          message: values.message.trim(),
          kind: values.kind,
          // 허니팟: 사람은 볼 수 없는 칸이라 항상 비어 있다.
          company: honeypot instanceof HTMLInputElement ? honeypot.value : "",
        }),
      });

      if (response.ok) {
        setStatus("success");
        setValues(EMPTY);
        return;
      }
      if (response.status === 503) return setStatus("unavailable");
      if (response.status === 429) return setStatus("limited");
      if (response.status === 400) {
        // 서버 검증 메시지는 사용자에게 그대로 보여 줘도 되는 문구다.
        const data: unknown = await response.json().catch(() => null);
        setServerMessage(readServerError(data));
        return setStatus("invalid");
      }
      setStatus("error");
    } catch {
      setStatus("error");
    }
  };

  const mailto = mailtoHref(values.kind);
  // 「이메일(주소)로」 — 주소 바로 뒤에 조사를 붙이면 「….com로」가 되므로 괄호로 감싼다.
  const mailLink = (
    <>
      이메일(<a href={mailto}>{EMAIL}</a>)
    </>
  );

  return (
    <form ref={form} className="flForm" onSubmit={submit} noValidate aria-labelledby="fl-form-title">
      <h3 id="fl-form-title" className="flSrOnly">
        외주 문의 보내기
      </h3>
      <div className="flFieldRow">
        <div className="flField">
          <label className="flLabel" htmlFor="fl-name">
            이름
          </label>
          <input
            {...fieldProps("name")}
            className="flInput"
            type="text"
            autoComplete="name"
            maxLength={LIMITS.name}
            placeholder="이름 또는 회사명"
            onChange={(e) => update("name", e.target.value)}
          />
          {fieldError("name")}
        </div>
        <div className="flField">
          <label className="flLabel" htmlFor="fl-email">
            이메일
          </label>
          <input
            {...fieldProps("email")}
            className="flInput"
            type="email"
            autoComplete="email"
            inputMode="email"
            maxLength={LIMITS.email}
            placeholder="답장 받을 이메일 주소"
            onChange={(e) => update("email", e.target.value)}
          />
          {fieldError("email")}
        </div>
      </div>
      <div className="flField">
        <label className="flLabel" htmlFor="fl-kind">
          작업 종류
        </label>
        <div className="flSelectWrap">
          <select
            {...fieldProps("kind")}
            className="flInput flSelect"
            data-empty={values.kind === "" ? "true" : undefined}
            onChange={(e) => update("kind", e.target.value)}
          >
            <option value="" disabled>
              골라 주세요
            </option>
            {FREELANCE_KINDS.map((kind) => (
              <option key={kind} value={kind}>
                {kind}
              </option>
            ))}
          </select>
        </div>
        {fieldError("kind")}
      </div>
      <div className="flField">
        <label className="flLabel" htmlFor="fl-message">
          내용
        </label>
        <textarea
          {...fieldProps("message")}
          className="flInput flTextarea"
          rows={6}
          maxLength={LIMITS.message}
          placeholder={FREELANCE_MESSAGE_PLACEHOLDER}
          onChange={(e) => update("message", e.target.value)}
        />
        {fieldError("message")}
      </div>
      {/* 허니팟: 화면과 스크린리더에서 숨긴 칸. 채워져 있으면 서버가 봇으로 본다. */}
      <div className="flHoneypot" aria-hidden="true">
        <label htmlFor="fl-hp">이 칸은 비워 두세요</label>
        <input type="text" id="fl-hp" name={HONEYPOT_NAME} tabIndex={-1} autoComplete="off" />
      </div>
      <div className="flFormFoot">
        {/* 보내는 중에도 disabled를 쓰지 않는다 — 초점이 버튼에 남도록. 두 번 보내기는 submit()의 isSending이 막는다. */}
        <button
          className="flBtn flBtnPrimary flSubmit"
          type="submit"
          aria-disabled={isSending ? "true" : undefined}
          aria-busy={isSending}
        >
          {isSending ? "보내는 중…" : "보내기"}
        </button>
        <div className="flFormStatus" role="status" aria-live="polite">
          {status === "success" && <p className="flStatusOk">메시지를 보냈습니다. 확인 후 답장드리겠습니다.</p>}
          {status === "error" && (
            <p className="flStatusError">전송에 실패했습니다. 잠시 후 다시 시도하거나 {mailLink}로 보내 주세요.</p>
          )}
          {status === "invalid" && (
            <p className="flStatusError">
              {serverMessage || "입력한 내용을 확인해 주세요."} 메일로도 보낼 수 있어요: <a href={mailto}>{EMAIL}</a>
            </p>
          )}
          {status === "limited" && (
            <p className="flStatusError">요청이 너무 많습니다. 잠시 후 다시 시도하거나 {mailLink}로 보내 주세요.</p>
          )}
          {status === "unavailable" && (
            <p className="flStatusError">지금은 폼 전송을 사용할 수 없습니다. {mailLink}로 보내 주세요.</p>
          )}
        </div>
      </div>
    </form>
  );
};

// 이 문서에서 외주 소개 화면을 그린 적이 있는지(새로고침하면 처음부터)
let freelanceMountedBefore = false;

const Freelance = () => {
  const navigationType = useNavigationType();
  const location = useLocation();
  useDocumentTitle(FREELANCE_TITLE);
  usePageMeta(PAGE_META);

  // 링크로 들어오면(PUSH · REPLACE) 맨 위에서 시작한다. #fl-contact 같은 앵커가 있으면 그 구간으로 간다.
  // 뒤로 · 앞으로 가기(POP — 상세 페이지에서 돌아온 경우 등)는 브라우저가 되돌린 스크롤 위치를 그대로 둔다.
  // 단, 주소창으로 처음 열 때도 POP이므로, 문서를 연 뒤 첫 화면이면 #앵커 이동만은 한다
  // (앵커 대상이 React가 그린 뒤에야 생겨서 브라우저가 스스로 찾아가지 못한다).
  useLayoutEffect(() => {
    const firstMount = !freelanceMountedBefore;
    freelanceMountedBefore = true;
    const target = window.location.hash ? document.getElementById(window.location.hash.slice(1)) : null;
    if (navigationType === "POP") {
      if (firstMount && target) target.scrollIntoView();
      return;
    }
    const saved = wantsRestore(location.state) ? readSavedScroll() : null;
    if (saved !== null) window.scrollTo({ top: saved, behavior: "instant" });
    else if (target) target.scrollIntoView();
    else window.scrollTo({ top: 0, behavior: "instant" });
    // 마운트 시점의 이동 종류만 본다.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="fl">
      <a className="flSkip" href="#fl-main">
        본문으로 건너뛰기
      </a>
      <header className="flTop">
        <nav className="flTopInner" aria-label="사이트">
          <Link to="/" className="flHome">
            한다솔
          </Link>
          <a href={`mailto:${EMAIL}`} className="flTopMail">
            {EMAIL}
          </a>
        </nav>
      </header>

      <main id="fl-main" className="flMain" tabIndex={-1}>
        <header className="flHero">
          <p className="flHeroEyebrow">{FREELANCE_HERO.eyebrow}</p>
          <h1 className="flTitle">
            {/* 쉼표 뒤에서 줄을 나눠 "웹 / 개발자"처럼 한 단어만 다음 줄로 떨어지지 않게 한다(문구는 그대로) */}
            {/* 낱말 사이 빈칸은 inline-block 밖에 둔다 — 안쪽 맨 앞 빈칸은 사라져 한 줄일 때 「운영까지,끝까지」로 붙는다 */}
            {FREELANCE_HERO.title.split(", ").map((part, i, parts) => (
              <Fragment key={i}>
                {i > 0 && " "}
                <span className="flTitlePart">
                  <KeepMiddot text={i < parts.length - 1 ? `${part},` : part} />
                </span>
              </Fragment>
            ))}
          </h1>
          <p className="flSubtitle">{FREELANCE_HERO.subtitle}</p>
          <p className="flHeroName">{FREELANCE_HERO.name}</p>
          <ul className="flMetrics" aria-label="핵심 수치">
            {FREELANCE_HERO.metrics.map((metric) => (
              <li key={metric.value} className="flMetric">
                <p className="flMetricValue">{metric.value}</p>
                <p className="flMetricLabel">{metric.label}</p>
              </li>
            ))}
          </ul>
          <div className="flHeroActions">
            <a href="#fl-contact" className="flBtn flBtnPrimary">
              {FREELANCE_HERO.primaryCta}
            </a>
            {/* download를 무시하는 브라우저(iOS Safari 등)에서는 새 창으로 열린다 */}
            <a href={PDF_URL} download={PDF_FILENAME} target="_blank" rel="noopener noreferrer" className="flBtn">
              {FREELANCE_HERO.pdfCta}
            </a>
          </div>
        </header>

        <section className="flSection" aria-labelledby="fl-works-title">
          <SectionHead id="fl-works-title" eyebrow="Problem → Solution → Result" title="대표 작업" />
          <div className="flWorks">
            {FREELANCE_WORKS.map((work) => (
              <WorkCard key={work.id} work={work} />
            ))}
          </div>
        </section>

        <section className="flSection" aria-labelledby="fl-services-title">
          <SectionHead id="fl-services-title" eyebrow="Services" title="맡길 수 있는 일" />
          <ul className="flServices">
            {FREELANCE_SERVICES_MAIN.map((service) => (
              <ServiceCard key={service.title} service={service} tier="main" />
            ))}
            {FREELANCE_SERVICES_SUB.map((service) => (
              <ServiceCard key={service.title} service={service} tier="sub" />
            ))}
          </ul>
        </section>

        <section className="flSection" aria-labelledby="fl-process-title">
          <SectionHead id="fl-process-title" eyebrow="How I Work" title="일하는 방식 · 믿을 근거" />
          <div className="flHow">
            <div className="flHowCol">
              <h3 className="flH3">진행 절차</h3>
              <ol className="flSteps">
                {FREELANCE_PROCESS.map((step, i) => (
                  <li key={step.title} className="flStep">
                    <span className="flStepNum" aria-hidden="true">
                      {String(i + 1).padStart(2, "0")}
                    </span>
                    <span className="flStepText">
                      <strong className="flStepTitle">{step.title}</strong>
                      <span className="flStepDesc">{step.description}</span>
                    </span>
                  </li>
                ))}
              </ol>
            </div>
            <div className="flHowCol">
              <h3 className="flH3">믿을 근거</h3>
              <ul className="flTrust">
                {FREELANCE_TRUST.map((item) => (
                  <li key={item.title} className="flTrustItem">
                    <strong className="flTrustTitle">{item.title}</strong>
                    <span className="flTrustDesc">{item.description}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
          <p className="flNote">{FREELANCE_NOTE}</p>
        </section>

        <section id="fl-contact" className="flSection flContact" aria-labelledby="fl-contact-title">
          <div className="flContactIntro">
            <SectionHead id="fl-contact-title" eyebrow="Contact" title="문의" />
            <p className="flContactDesc">폼으로 보내거나 메일로 편하게 연락해 주세요.</p>
            <ul className="flContactLinks">
              <li>
                <span className="flContactLabel">이메일</span>
                <a href={`mailto:${EMAIL}`}>{EMAIL}</a>
              </li>
              <li>
                <span className="flContactLabel">GitHub</span>
                <a href={GITHUB_URL} target="_blank" rel="noopener noreferrer">
                  {GITHUB_LABEL}
                  <NewTab />
                </a>
              </li>
            </ul>
          </div>
          <InquiryForm />
        </section>
      </main>

      <footer className="flFooter">
        {/* 의뢰인이 외주 소개를 보던 창은 그대로 두고, 전체 포트폴리오는 새 창으로 연다 */}
        <a href="/" target="_blank" rel="noopener noreferrer">
          한다솔 · 프론트엔드 · 백엔드 개발자 포트폴리오
          <ExternalIcon />
          <NewTab />
        </a>
      </footer>
    </div>
  );
};

export default Freelance;
