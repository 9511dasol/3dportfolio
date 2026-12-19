import Counter from "./Counter";
import { motion, useInView, type Variants } from "motion/react";
import "./services.css";
import { useRef } from "react";

const textVariants: Variants = {
  initial: {
    x: -100,
    y: -100,
    opacity: 0,
  },
  animate: {
    x: 0,
    y: 0,
    opacity: 1,
    transition: {
      duration: 1.5,
    },
  },
};

const listVariants: Variants = {
  initial: {
    x: -100,
    opacity: 0,
  },
  animate: {
    x: 0,
    opacity: 1,
    transition: {
      duration: 1,
      staggerChildren: 0.3,
    },
  },
};

// 수치는 count(+unit)로 올라가는 숫자, 또는 value 문자열 그대로 보여준다
type Metric = {
  project: string;
  color: string;
  label: string;
  value?: string;
  count?: number;
  unit?: string;
};

// 포트폴리오(PDF)에 실린 수치만 쓴다.
const metrics: Metric[] = [
  {
    project: "MAIA",
    color: "#dd4c62",
    value: "309.9초 → 1.1초",
    label: "90MB 엑셀 파싱",
  },
  {
    project: "MAIA",
    color: "#dd4c62",
    count: 1182,
    unit: "건",
    label: "테스트 · 통과 시에만 배포",
  },
  {
    project: "AIOT21",
    color: "#025656",
    count: 328,
    unit: "파일",
    label: "프론트엔드 · 약 3만 줄",
  },
  {
    project: "HRProject",
    color: "#4a3d6e",
    count: 26,
    unit: "개",
    label: "화면 · 프론트엔드 코드 99% 작성",
  },
];

function Services() {
  const ref = useRef<HTMLDivElement>(null);
  // 고정 px 여백(-200px)은 상하뿐 아니라 좌우에도 적용돼, 폭·높이 400px 이하 화면에서는
  // 판정 영역이 0이 되어 애니메이션이 시작되지 않을 수 있다. 화면 비율 기준으로 판정한다.
  const isInView = useInView(ref, { amount: 0.3 });
  return (
    <div className="services" ref={ref}>
      <div className="sSection">
        <motion.h1
          variants={textVariants}
          initial="initial"
          animate={isInView ? "animate" : "initial"}
          className="sTitle"
        >
          숫자로 보는 작업
        </motion.h1>
        <motion.ul
          variants={listVariants}
          initial="initial"
          animate={isInView ? "animate" : "initial"}
          className="serviceList"
        >
          {metrics.map((metric) => (
            <motion.li
              variants={listVariants}
              className="service"
              key={metric.label}
            >
              <span
                className="serviceBadge"
                style={{ backgroundColor: metric.color }}
              >
                {metric.project}
              </span>
              <div className="serviceInfo">
                <p className="serviceValue">
                  {metric.count ? (
                    <>
                      <Counter to={metric.count} />
                      {metric.unit}
                    </>
                  ) : (
                    metric.value
                  )}
                </p>
                <p className="serviceLabel">{metric.label}</p>
              </div>
            </motion.li>
          ))}
        </motion.ul>
      </div>
    </div>
  );
}

export default Services;
