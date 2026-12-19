import { useEffect, useRef, useState } from "react";
import "./portfolio.css";
import { motion, useInView, useScroll, useTransform, type Variants } from "motion/react";
import { Link } from "react-router-dom";
import { casePath, isCaseId } from "../../data/cases/ids";
import type { MainProject, OtherProject, Project, ProjectLinkType, StackItem } from "../../data/projects";
import { preloadProjectDetail } from "../../routes/lazyPages";
import {
  MAIN_PROJECTS,
  NUM_PORTFOLIO_ITEMS,
  OTHER_PROJECTS,
} from "./portfolioConstants";

const imgVariants: Variants = {
  initial: {
    x: -500,
    y: 500,
    opacity: 0,
  },
  animate: {
    x: 0,
    y: 0,
    opacity: 1,
    transition: {
      duration: 0.5,
      ease: "easeInOut",
    },
  },
};

const textVariants: Variants = {
  initial: {
    x: 500,
    y: 500,
    opacity: 0,
  },
  animate: {
    x: 0,
    y: 0,
    opacity: 1,
    transition: {
      duration: 0.5,
      ease: "easeInOut",
      staggerChildren: 0.05,
    },
  },
};

const LINK_LABELS: Record<ProjectLinkType, string> = {
  service: "서비스 보기",
  code: "코드 보기",
};

const linkLabel = (item: Project): string => LINK_LABELS[item.linkType ?? "service"];

// 상세 페이지 링크에 마우스를 올리거나 포커스하면 상세 페이지 묶음을 미리 받는다.
const preloadProps = {
  onPointerEnter: preloadProjectDetail,
  onFocus: preloadProjectDetail,
};

const MotionLink = motion.create(Link);

const StackChips = ({ list }: { list: StackItem[] }) =>
  list.map((tech) => (
    <div className="pStackItem" key={tech.name}>
      {tech.icon && <img src={tech.icon} alt="" />}
      <span>{tech.name}</span>
    </div>
  ));

const ListItem = ({ item, index }: { item: MainProject; index: number }) => {
  const ref = useRef<HTMLDivElement>(null);
  const isInView = useInView(ref, { margin: "-100px", once: true });
  const [imgLoaded, setImgLoaded] = useState(false);
  const info = [item.period, item.team, item.role].filter(Boolean);
  // 상세 페이지가 있으면 캡처 이미지는 상세 페이지로, 없으면 예전처럼 외부 링크로 연결한다.
  const detailPath = isCaseId(item.id) ? casePath(item.id) : null;
  // 상세 페이지 이미지 링크는 아래 '자세히 보기' 버튼과 목적지가 같으므로, 키보드 · 화면 읽기
  // 프로그램에서는 건너뛰게 해 같은 링크가 두 번 읽히지 않게 한다(마우스 클릭은 그대로 동작).
  const imgLinkProps = detailPath
    ? { to: detailPath, tabIndex: -1, "aria-hidden": true, ...preloadProps }
    : {
        href: item.link,
        target: "_blank",
        rel: "noopener noreferrer",
        "aria-label": `${item.title} ${linkLabel(item)} (새 창)`,
      };
  const ImgLink = detailPath ? MotionLink : motion.a;

  return (
    <div className="pItem" ref={ref}>
      <ImgLink
        variants={imgVariants}
        animate={isInView ? "animate" : "initial"}
        className="pImg"
        {...imgLinkProps}
      >
        {!imgLoaded && <div className="pImgSkeleton" />}
        <img
          src={item.img}
          alt={`${item.title} 화면 캡처`}
          loading="lazy"
          onLoad={() => setImgLoaded(true)}
          style={{ opacity: imgLoaded ? 1 : 0, transition: "opacity 0.4s ease" }}
        />
        <div className="pImgOverlay" aria-hidden="true">
          {detailPath ? <span className="pImgOverlayText">자세히 보기 →</span> : <span>↗</span>}
        </div>
      </ImgLink>
      <motion.div
        variants={textVariants}
        animate={isInView ? "animate" : "initial"}
        className="pText"
      >
        <motion.div variants={textVariants} className="pMeta">
          <span className="pNum">{String(index + 1).padStart(2, "0")}</span>
          {item.category && <span className="pCategory">{item.category}</span>}
          {item.status && (
            <span className="pBadge">
              <span className="pBadgeDot" />
              {item.status}
            </span>
          )}
        </motion.div>
        <motion.h3 variants={textVariants} className="pTitle">
          {item.title}
        </motion.h3>
        {info.length > 0 && (
          <motion.div variants={textVariants} className="pInfo">
            {info.map((text) => (
              <span key={text}>{text}</span>
            ))}
          </motion.div>
        )}
        <motion.p variants={textVariants} className="pDesc">
          {item.desc}
        </motion.p>
        {item.stack?.length > 0 && (
          <motion.div variants={textVariants} className="pStack">
            <StackChips list={item.stack} />
          </motion.div>
        )}
        {item.integrated && item.integrated.length > 0 && (
          <motion.div variants={textVariants} className="pStack pStackSub">
            <span className="pStackLabel">{item.integratedLabel ?? "연동"}</span>
            <StackChips list={item.integrated} />
          </motion.div>
        )}
        {(detailPath || item.link) && (
          <motion.div variants={textVariants} className="pActions">
            {detailPath && (
              <Link
                to={detailPath}
                className="pLink pLinkPrimary"
                aria-label={`${item.title} 자세히 보기`}
                {...preloadProps}
              >
                자세히 보기 <span aria-hidden="true">→</span>
              </Link>
            )}
            {item.link && (
              <a
                href={item.link}
                target="_blank"
                rel="noopener noreferrer"
                className={detailPath ? "pLinkSub" : "pLink"}
                aria-label={`${item.title} ${linkLabel(item)} (새 창)`}
              >
                {linkLabel(item)} <span aria-hidden="true">↗</span>
              </a>
            )}
          </motion.div>
        )}
      </motion.div>
    </div>
  );
};

// '그 외 프로젝트' — 작은 카드 여러 개를 한 화면에 모아 보여 준다.
const OtherList = ({ list, index }: { list: OtherProject[]; index: number }) => {
  const ref = useRef<HTMLDivElement>(null);
  const isInView = useInView(ref, { margin: "-100px", once: true });

  return (
    <div className="pItem pOthers" ref={ref}>
      <motion.div
        variants={textVariants}
        animate={isInView ? "animate" : "initial"}
        className="pOthersInner"
      >
        <motion.div variants={textVariants} className="pMeta">
          <span className="pNum">{String(index + 1).padStart(2, "0")}</span>
          <span className="pCategory">Other Projects</span>
        </motion.div>
        <motion.h3 variants={textVariants} className="pTitle">
          그 외 프로젝트
        </motion.h3>
        <motion.ul variants={textVariants} className="pOtherGrid">
          {list.map((item) => (
            <li className="pOtherCard" key={item.id}>
              <img
                className="pOtherThumb"
                src={item.img}
                alt={`${item.title} 화면 캡처`}
                loading="lazy"
              />
              <div className="pOtherBody">
                <div className="pOtherHead">
                  <h4>{item.title}</h4>
                  <span className="pOtherPeriod">{item.period}</span>
                </div>
                <p>{item.desc}</p>
                <div className="pOtherFoot">
                  <span className="pOtherStack">{item.stack.join(" · ")}</span>
                  {item.link && (
                    <a
                      href={item.link}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`${item.title} ${linkLabel(item)} (새 창)`}
                    >
                      {linkLabel(item)} <span aria-hidden="true">→</span>
                    </a>
                  )}
                </div>
              </div>
            </li>
          ))}
        </motion.ul>
      </motion.div>
    </div>
  );
};

const SLIDE_KEYS = [
  ...MAIN_PROJECTS.map((item) => item.id),
  ...(OTHER_PROJECTS.length > 0 ? ["others"] : []),
];

const Portfolio = () => {
  const [containerDistance, setContainerDistance] = useState(0);
  const [windowWidth, setWindowWidth] = useState(window.innerWidth);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const calculateDistance = () => {
      if (ref.current) {
        const rect = ref.current.getBoundingClientRect();
        setContainerDistance(rect.left);
      }
      setWindowWidth(window.innerWidth);
    };

    calculateDistance();

    window.addEventListener("resize", calculateDistance);

    return () => {
      window.removeEventListener("resize", calculateDistance);
    };
  }, []);

  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start start", "end end"],
  });

  const xTranslate = useTransform(
    scrollYProgress,
    [0, 1],
    [0, -windowWidth * NUM_PORTFOLIO_ITEMS]
  );

  return (
    // 높이는 CSS(.portfolio, --pcount)에서 svh 단위로 지정 — 안쪽 트랙·섹션과 단위를 맞춰 스냅 위치가 어긋나지 않게 한다.
    <div className="portfolio" ref={ref}>
      <motion.div className="pList" style={{ x: xTranslate }}>
        {/* 첫 화면: 구간 제목. 예전에는 빈 화면이어서 다음 스냅 지점까지 두 화면을 한 번에 넘겨야 했다. */}
        <div
          className="empty"
          style={{
            width: windowWidth - containerDistance,
          }}
        >
          <div className="pIntro">
            <h2 className="pIntroTitle">프로젝트</h2>
            <p className="pIntroHint">
              아래로 스크롤하면 옆으로 넘어갑니다{" "}
              <span aria-hidden="true">→</span>
            </p>
          </div>
        </div>
        {MAIN_PROJECTS.map((item, idx) => (
          <ListItem item={item} key={item.id} index={idx} />
        ))}
        {OTHER_PROJECTS.length > 0 && (
          <OtherList list={OTHER_PROJECTS} index={MAIN_PROJECTS.length} />
        )}
      </motion.div>
      {/* 제목 화면에도 스냅 지점을 둔다 */}
      <div className="pSnapStart" aria-hidden="true" />
      {/* 슬라이드마다 한 화면씩 세로 스크롤 구간(스냅 지점)을 만든다 */}
      {SLIDE_KEYS.map((key) => (
        <section key={key} />
      ))}
      <div className="pProgress">
        <svg width="100%" height="100%" viewBox="0 0 160 160" aria-hidden="true">
          <circle
            cx="80"
            cy="80"
            r="70"
            fill="none"
            stroke="#ddd"
            strokeWidth={20}
          />
          <motion.circle
            cx="80"
            cy="80"
            r="70"
            fill="none"
            stroke="#dd4c62"
            strokeWidth={20}
            style={{ pathLength: scrollYProgress }}
            transform="rotate(-90 80 80)"
          />
        </svg>
      </div>
    </div>
  );
};

export default Portfolio;
