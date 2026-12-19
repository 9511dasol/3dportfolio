import { useInView, animate } from "motion/react";
import { useEffect, useRef, useState } from "react";

type CounterProps = {
  from?: number;
  to: number;
  /** 초 단위 */
  duration?: number;
};

// 화면에 처음 들어올 때 한 번만 from → to로 올라가는 숫자
function Counter({ from = 0, to, duration = 2 }: CounterProps) {
  const [count, setCount] = useState(from);
  const ref = useRef<HTMLSpanElement>(null);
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
