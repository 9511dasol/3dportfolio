import { TypeAnimation } from "react-type-animation";
import { motion } from "motion/react";
const texts = [
  "React · Next.js로 프론트엔드를 개발하는 한다솔입니다.",
  "AI 판단이 실시간으로 스트리밍되는 화면을 만듭니다.",
  "90MB 엑셀 파싱을 309.9초에서 1.1초로 줄였습니다.",
];
const sequence = texts.flatMap((text) => [text, 2000]);
function Speech() {
  return (
    <motion.div
      className="bubbleContainer"
      animate={{ opacity: [0, 1] }}
      transition={{ duration: 1 }}
    >
      {/* 타이핑 중인 글자를 스크린리더가 한 글자씩 읽지 않도록 전체 문장을 따로 제공 */}
      <div className="bubble" role="img" aria-label={texts.join(" ")}>
        <TypeAnimation
          sequence={[1000, ...sequence]}
          wrapper="span"
          speed={40}
          deletionSpeed={60}
          repeat={Infinity}
          aria-hidden="true"
        />
      </div>
      <img src="/my_pic.jpg" alt="" />
    </motion.div>
  );
}

export default Speech;
