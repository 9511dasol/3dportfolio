import "./hero.css";
import { motion, type Variants } from "motion/react";
import Speech from "./Speech";
import Shape from "./Shape";
import { Suspense, useState } from "react";
import { Canvas } from "@react-three/fiber";
import ErrorBoundary from "../ErrorBoundary";
import "boxicons/css/boxicons.min.css";
const followVariants: Variants = {
  initial: {
    y: -100,
    opacity: 0,
  },
  animate: {
    y: 0,
    opacity: 1,
    transition: { duration: 1, staggerChildren: 0.2 },
  },
};

// 브라우저가 WebGL을 쓸 수 있는지 미리 확인한다. GPU 오류가 반복되면 브라우저가 이 사이트의 WebGL을
// 막는데(context loss 뒤 차단), 그때 3D를 그리려 하면 오류가 나 첫 화면 전체가 대체 화면으로 바뀌었다.
function canUseWebGL(): boolean {
  try {
    const canvas = document.createElement("canvas");
    const gl = canvas.getContext("webgl2") ?? canvas.getContext("webgl");
    if (!gl) return false;
    // 확인용 컨텍스트는 바로 돌려준다(브라우저마다 동시에 쓸 수 있는 개수가 정해져 있다)
    gl.getExtension("WEBGL_lose_context")?.loseContext();
    return true;
  } catch {
    return false;
  }
}

// 3D 도형을 그릴 수 없을 때 같은 자리에 두는 정적인 분홍 도형
const StaticBlob = () => <div className="hBlob" aria-hidden="true" />;

function Hero() {
  // 처음부터 WebGL을 못 쓰거나, 쓰는 도중 컨텍스트를 잃으면 3D 대신 정적인 도형을 보여 준다
  const [webgl, setWebgl] = useState(canUseWebGL);

  return (
    <div className="hero">
      <div className="hSection left">
        {/* TITLE */}
        <motion.h1
          initial={{ y: -100, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ duration: 1 }}
          className="hTitle"
        >
          Hi! <br /> <span>{"I'm Dasol Han."}</span>
        </motion.h1>
        {/* ROLE */}
        <motion.p
          initial={{ y: -40, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ duration: 1, delay: 0.2 }}
          className="hRole"
        >
          <strong>Frontend Developer</strong>
          <span>React · Next.js · FastAPI</span>
        </motion.p>
        {/* PORTFOLIO PDF */}
        <motion.a
          initial={{ y: 40, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ duration: 1, delay: 0.4 }}
          href="/portfolio_HDS.pdf"
          download="한다솔_프론트엔드_포트폴리오.pdf"
          className="pdfLink"
          aria-label="포트폴리오 PDF 내려받기"
        >
          <i className="bx bx-download" aria-hidden="true"></i>
          포트폴리오 PDF
        </motion.a>
      </div>
      <div className="hSection right">
        {/* Follow */}
        <motion.div
          className="follow"
          variants={followVariants}
          initial="initial"
          animate="animate"
        >
          <motion.a
            variants={followVariants}
            href="https://github.com/9511dasol"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="GitHub (새 창)"
            title="GitHub"
          >
            <i className="bx bxl-github" aria-hidden="true"></i>
          </motion.a>
          <motion.a
            variants={followVariants}
            href="https://velog.io/@9511dasol"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="기술 블로그 velog (새 창)"
            title="Blog (velog)"
          >
            <img src="/blog.png" alt="" />
          </motion.a>
          <motion.a
            variants={followVariants}
            href="mailto:9511dasole@gmail.com"
            aria-label="이메일 보내기 9511dasole@gmail.com"
            title="9511dasole@gmail.com"
          >
            <i className="bx bx-envelope" aria-hidden="true"></i>
          </motion.a>
        </motion.div>
        {/* BUBBLE */}
        <Speech />
        {/* CERTIFICATE */}
        <motion.div
          className="certificate"
          animate={{ opacity: [0, 1] }}
          transition={{ duration: 1 }}
        >
          <img src="/certificate.png" alt="" />
          <strong>정보처리기사</strong>
          <span>2025.09 취득</span>
        </motion.div>
        {/* CONTACT BUTTON */}
        <motion.a
          href="#contact"
          className="contactLink"
          animate={{ x: [200, 0], opacity: [0, 1] }}
          transition={{ duration: 2 }}
        >
          <motion.div
            className="contactButton"
            animate={{ rotate: [0, 360] }}
            transition={{ duration: 10, repeat: Infinity, ease: "linear" }}
          >
            <svg viewBox="0 0 200 200" width="150" height="150">
              <circle cx="100" cy="100" r="90" fill="pink" />
              <path
                id="innerCirclePath"
                fill="none"
                d="M 100,100 m -60,0 a 60,60 0 1,1 120,0 a 60,60 0 1,1 -120,0"
              />
              <text className="circleText">
                <textPath href="#innerCirclePath">Hire Now •</textPath>
              </text>
              <text className="circleText">
                <textPath href="#innerCirclePath" startOffset="44%">
                  Contact Me •
                </textPath>
              </text>
            </svg>
            <div className="arrow">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 24 24"
                width="50"
                height="50"
                fill="none"
                stroke="black"
                strokeWidth="2"
              >
                <line x1="6" y1="18" x2="18" y2="6" />
                <polyline points="9 6 18 6 18 15" />
              </svg>
            </div>
          </motion.div>
        </motion.a>
      </div>
      <div className="bg">
        {/* 3D — 실패해도 사진 · 제목 등 나머지 첫 화면은 그대로 보이게 도형만 대체한다 */}
        {webgl ? (
          <ErrorBoundary fallback={<StaticBlob />}>
            <Canvas
              onCreated={({ gl }) => {
                gl.domElement.addEventListener(
                  "webglcontextlost",
                  () => setWebgl(false),
                  { once: true }
                );
              }}
            >
              <Suspense fallback={null}>
                <Shape />
              </Suspense>
            </Canvas>
          </ErrorBoundary>
        ) : (
          <StaticBlob />
        )}
        <div className="hImg">
          <img src="/my_pic.png" alt="한다솔 프로필 사진" />
        </div>
      </div>
    </div>
  );
}

export default Hero;
