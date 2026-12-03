import "./contact.css";
import emailjs from "@emailjs/browser";
import { useEffect, useRef, useState } from "react";
import { motion, useInView } from "motion/react";
import ContactSvg from "./ContactSvg";

const listVariant = {
  initial: {
    x: 100,
    opacity: 0,
  },
  animate: {
    x: 0,
    opacity: 1,
    transition: {
      duration: 0.5,
      staggerChildren: 0.2,
    },
  },
};

function Contact() {
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const ref = useRef();
  const form = useRef();

  const sendEmail = (e) => {
    e.preventDefault();

    if (name.length === 0) {
      alert("이름을 입력하여주십시오.(2글자 이상)");
      return;
    }
    if (email.length === 0 || message.length === 0) {
      alert("다시 확인하여 주십시오!");
      return;
    }
    emailjs
      .sendForm(
        import.meta.env.VITE_SERVICE_ID,
        import.meta.env.VITE_TEMPLATE_ID,
        form.current,
        {
          publicKey: import.meta.env.VITE_PUBLIC_KEY,
        }
      )
      .then(
        () => {
          setSuccess(true);
          setError(false);
          setName("");
          setEmail("");
          setMessage("");
        },
        (err) => {
          console.log("error:", err);
          setError(true);
          setSuccess(false);
        }
      );
  };

  // 고정 px 여백(-200px)은 좌우에도 적용돼 폭 400px 이하 폰에서 폼이 투명한 채로 남을 수 있다.
  // 비율(amount)은 섹션이 화면보다 훨씬 길면 충족되지 않으므로, 아래쪽만 20% 줄인 여백으로 판정한다.
  // once: 한 번 나타난 폼은 다시 숨지 않는다(벗어날 때마다 입력값이 지워지는 문제도 함께 막는다).
  const isInView = useInView(ref, { margin: "0px 0px -20% 0px", once: true });

  useEffect(() => {
    setName("");
    setEmail("");
    setMessage("");
  }, [isInView]);

  return (
    <div className="contact" ref={ref}>
      <div className="cSection">
        <motion.form
          ref={form}
          onSubmit={sendEmail}
          variants={listVariant}
          animate={isInView ? "animate" : "initial"}
        >
          <motion.h1 variants={listVariant} className="cTitle">
            1:1 문의
          </motion.h1>
          <motion.div variants={listVariant} className="formItem">
            <label htmlFor="user_username">이름</label>
            <input
              type="text"
              id="user_username"
              name="user_username"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="한다솔"
            />
          </motion.div>
          <motion.div variants={listVariant} className="formItem">
            <label htmlFor="user_email">이메일</label>
            <input
              type="email"
              id="user_email"
              name="user_email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="dasol@gmail.com"
            />
          </motion.div>
          <motion.div variants={listVariant} className="formItem">
            <label htmlFor="user_message">내용</label>
            <textarea
              rows={10}
              id="user_message"
              name="user_message"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="문의 내용"
            ></textarea>
          </motion.div>
          <motion.button variants={listVariant} className="formButton" type="submit">
            보내기
          </motion.button>
          {success && <span>Your message has been sent!</span>}
          {error && <span>Something went wrong!</span>}
        </motion.form>
      </div>
      <div className="cSection">
        <ContactSvg />
      </div>
    </div>
  );
}

export default Contact;
