import { useInView, animate } from "motion/react";
import { useEffect, useRef, useState } from "react";

// 화면에 처음 들어올 때 한 번만 from → to로 올라가는 숫자
function Counter({ from = 0, to, duration = 2 }) {
  const [count, setCount] = useState(from);
  const ref = useRef();
  const isInView = useInView(ref, { once: true });

  useEffect(() => {
    if (!isInView) return;
    const animation = animate(from, to, {
      duration,
      ease: "easeOut",
      onUpdate: (value) => setCount(Math.round(value)),
    });

    return () => animation.cancel();
  }, [isInView, from, to, duration]);

  return (
    <span ref={ref} aria-label={to.toLocaleString("ko-KR")}>
      {count.toLocaleString("ko-KR")}
    </span>
  );
}

export default Counter;
