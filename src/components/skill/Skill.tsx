import { useRef } from "react";
import { motion, useInView, type Variants } from "motion/react";
import "./skill.css";

interface SkillGroup {
  category: string;
  main: string[];
  exp: string[];
}

// 포트폴리오(PDF) '소개 & 핵심 기술'의 주력 / 경험 구분을 그대로 따른다.
const skills: SkillGroup[] = [
  {
    category: "Frontend",
    main: ["React", "Next.js", "TypeScript", "TanStack Query", "Zustand", "Tailwind CSS"],
    exp: ["Auth.js", "Framer Motion", "dnd-kit", "Three.js"],
  },
  {
    category: "Backend",
    main: ["FastAPI", "SQLAlchemy", "Alembic", "APScheduler", "SSE", "JWT 인증"],
    exp: ["Node.js", "Django", "Flask", "Spring"],
  },
  {
    category: "AI / ML",
    main: ["LangGraph", "LangChain", "RAG(pgvector)", "OpenAI", "Claude", "Gemini"],
    exp: ["TensorFlow", "NLP"],
  },
  {
    category: "Database",
    main: ["PostgreSQL", "Supabase", "pgvector"],
    exp: ["MySQL", "Oracle", "MongoDB", "Firebase"],
  },
  {
    category: "Data Viz",
    main: ["Chart.js", "Recharts", "lightweight-charts", "SVG 차트", "pandas"],
    exp: ["Matplotlib"],
  },
  {
    category: "DevOps / Cloud",
    main: ["Vercel", "NCP", "GCP Cloud Run", "Docker", "GitHub Actions CI/CD"],
    exp: ["AWS"],
  },
  {
    category: "Languages",
    main: ["TypeScript", "JavaScript", "Python"],
    exp: ["Java", "C / C++", "C#"],
  },
];

const listVariants: Variants = {
  initial: { opacity: 0, y: 30 },
  animate: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.5, staggerChildren: 0.08 },
  },
};

function Skill() {
  const ref = useRef<HTMLDivElement>(null);
  // 폰에서는 섹션이 화면보다 길어 비율(amount) 판정이 충족되지 않을 수 있어 여백으로 판정한다.
  const isInView = useInView(ref, { margin: "0px 0px -15% 0px", once: true });

  return (
    <div className="skill" ref={ref}>
      <motion.h1
        className="skTitle"
        initial={{ opacity: 0, x: -60 }}
        animate={isInView ? { opacity: 1, x: 0 } : { opacity: 0, x: -60 }}
        transition={{ duration: 0.8 }}
      >
        기술 스택
      </motion.h1>
      <div className="skLegend" aria-hidden="true">
        <span className="skChip main">주력</span>
        <span className="skChip">경험</span>
      </div>
      <motion.div
        className="skGrid"
        variants={listVariants}
        initial="initial"
        animate={isInView ? "animate" : "initial"}
      >
        {skills.map((group) => (
          <motion.div className="skCard" variants={listVariants} key={group.category}>
            <h2>{group.category}</h2>
            <dl>
              <div className="skRow">
                <dt>주력</dt>
                <dd>
                  {group.main.map((item) => (
                    <span className="skChip main" key={item}>
                      {item}
                    </span>
                  ))}
                </dd>
              </div>
              <div className="skRow">
                <dt>경험</dt>
                <dd>
                  {group.exp.map((item) => (
                    <span className="skChip" key={item}>
                      {item}
                    </span>
                  ))}
                </dd>
              </div>
            </dl>
          </motion.div>
        ))}
        <motion.div className="skCard skNote" variants={listVariants}>
          <h2>AI 코딩 도구</h2>
          <p>
            Claude Code · Codex · Cursor · Gemini를 활용한 페어 프로그래밍으로
            개발 생산성 향상
          </p>
        </motion.div>
      </motion.div>
    </div>
  );
}

export default Skill;
