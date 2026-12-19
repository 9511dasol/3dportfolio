import { Fragment } from "react";

const BOLD = /\*\*(.+?)\*\*/g;

/** "**굵게**" 표시만 <strong>으로 바꾼다. 나머지는 글자 그대로(HTML을 해석하지 않는다). */
const RichText = ({ text }: { text: string }) => (
  <>
    {text.split(BOLD).map((part, i) =>
      // split에 캡처 그룹이 있으면 홀수 번째 조각이 ** 사이 글자다.
      i % 2 === 1 ? <strong key={i}>{part}</strong> : <Fragment key={i}>{part}</Fragment>,
    )}
  </>
);

export default RichText;
