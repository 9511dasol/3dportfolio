import "./contact.css";
import { useRef, useState, type FormEvent } from "react";
import { motion, useInView, type Variants } from "motion/react";
import ContactSvg from "./ContactSvg";

const EMAIL = "9511dasole@gmail.com";
const GITHUB_URL = "https://github.com/9511dasol";
const BLOG_URL = "https://velog.io/@9511dasol";

// 메일은 서버 함수(api/contact.ts)가 보낸다. 브라우저에는 메일 서비스 키가 없다.
const CONTACT_ENDPOINT = "/api/contact";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

type Status = "idle" | "sending" | "success" | "error" | "unavailable" | "limited";
type Field = "name" | "email" | "message";
type FormValues = Record<Field, string>;
type FormErrors = Partial<Record<Field, string>>;

const FIELDS: Field[] = ["name", "email", "message"];

const listVariant: Variants = {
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

function validate({ name, email, message }: FormValues): FormErrors {
  const errors: FormErrors = {};
  if (!name.trim()) errors.name = "이름을 입력해 주세요.";
  if (!email.trim()) errors.email = "이메일을 입력해 주세요.";
  else if (!EMAIL_PATTERN.test(email.trim()))
    errors.email = "이메일 형식을 확인해 주세요.";
  if (!message.trim()) errors.message = "문의 내용을 입력해 주세요.";
  return errors;
}

// 허니팟 칸 값. 칸이 없으면 빈 문자열.
function readHoneypot(formEl: HTMLFormElement | null): string {
  const field = formEl?.elements.namedItem("company");
  return field instanceof HTMLInputElement ? field.value : "";
}

// 400 응답 본문의 error 문구만 꺼낸다.
function readServerError(data: unknown): string {
  if (typeof data === "object" && data !== null && "error" in data) {
    return typeof data.error === "string" ? data.error : "";
  }
  return "";
}

function Contact() {
  // status: idle | sending | success | error | unavailable | limited
  const [status, setStatus] = useState<Status>("idle");
  const [serverMessage, setServerMessage] = useState("");
  const [errors, setErrors] = useState<FormErrors>({});
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const ref = useRef<HTMLDivElement>(null);
  const form = useRef<HTMLFormElement>(null);
  const isSending = status === "sending";

  const clearError = (field: Field) =>
    setErrors((prev) => (prev[field] ? { ...prev, [field]: undefined } : prev));

  const sendEmail = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (isSending) return;

    const nextErrors = validate({ name, email, message });
    setErrors(nextErrors);
    const firstInvalid = FIELDS.find((f) => nextErrors[f]);
    if (firstInvalid) {
      setStatus("idle");
      form.current
        ?.querySelector<HTMLElement>(`[data-field="${firstInvalid}"]`)
        ?.focus();
      return;
    }

    setStatus("sending");
    setServerMessage("");
    try {
      const response = await fetch(CONTACT_ENDPOINT, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim(),
          message: message.trim(),
          // 허니팟: 사람은 볼 수 없는 칸이라 항상 비어 있다.
          company: readHoneypot(form.current),
        }),
      });

      if (response.ok) {
        setStatus("success");
        setName("");
        setEmail("");
        setMessage("");
        return;
      }
      if (response.status === 503) {
        setStatus("unavailable");
        return;
      }
      if (response.status === 429) {
        setStatus("limited");
        return;
      }
      if (response.status === 400) {
        // 서버 검증 메시지는 사용자에게 그대로 보여 줘도 되는 문구다.
        const data: unknown = await response.json().catch(() => null);
        setServerMessage(readServerError(data));
      }
      setStatus("error");
    } catch {
      setStatus("error");
    }
  };

  // 고정 px 여백(-200px)은 좌우에도 적용돼 폭 400px 이하 폰에서 폼이 투명한 채로 남을 수 있다.
  // 비율(amount)은 섹션이 화면보다 훨씬 길면 충족되지 않으므로, 아래쪽만 20% 줄인 여백으로 판정한다.
  // once: 한 번 나타난 폼은 다시 숨지 않는다.
  const isInView = useInView(ref, { margin: "0px 0px -20% 0px", once: true });

  return (
    <div className="contact" ref={ref}>
      <div className="cSection">
        <motion.form
          ref={form}
          onSubmit={sendEmail}
          noValidate
          aria-label="1:1 문의"
          variants={listVariant}
          initial="initial"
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
              data-field="name"
              autoComplete="name"
              required
              aria-required="true"
              aria-invalid={errors.name ? "true" : undefined}
              aria-describedby={errors.name ? "user_username_error" : undefined}
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                clearError("name");
              }}
              placeholder="이름 또는 회사명"
            />
            {errors.name && (
              <p className="formError" id="user_username_error">
                {errors.name}
              </p>
            )}
          </motion.div>
          <motion.div variants={listVariant} className="formItem">
            <label htmlFor="user_email">이메일</label>
            <input
              type="email"
              id="user_email"
              name="user_email"
              data-field="email"
              autoComplete="email"
              inputMode="email"
              required
              aria-required="true"
              aria-invalid={errors.email ? "true" : undefined}
              aria-describedby={errors.email ? "user_email_error" : undefined}
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                clearError("email");
              }}
              placeholder="답장 받을 이메일 주소"
            />
            {errors.email && (
              <p className="formError" id="user_email_error">
                {errors.email}
              </p>
            )}
          </motion.div>
          <motion.div variants={listVariant} className="formItem">
            <label htmlFor="user_message">내용</label>
            <textarea
              rows={7}
              id="user_message"
              name="user_message"
              data-field="message"
              required
              aria-required="true"
              aria-invalid={errors.message ? "true" : undefined}
              aria-describedby={errors.message ? "user_message_error" : undefined}
              value={message}
              onChange={(e) => {
                setMessage(e.target.value);
                clearError("message");
              }}
              placeholder="문의 내용을 적어 주세요"
            ></textarea>
            {errors.message && (
              <p className="formError" id="user_message_error">
                {errors.message}
              </p>
            )}
          </motion.div>
          {/* 허니팟: 화면과 스크린리더에서 숨긴 칸. 채워져 있으면 서버가 봇으로 본다. */}
          <div className="formHoneypot" aria-hidden="true">
            <label htmlFor="company">회사 (비워 두세요)</label>
            <input
              type="text"
              id="company"
              name="company"
              tabIndex={-1}
              autoComplete="off"
            />
          </div>
          <motion.button
            variants={listVariant}
            className="formButton"
            type="submit"
            disabled={isSending}
            aria-busy={isSending}
          >
            {isSending ? "보내는 중…" : "보내기"}
          </motion.button>
          <div className="formStatus" role="status" aria-live="polite">
            {status === "success" && (
              <p className="formSuccess">
                메시지를 보냈습니다. 확인 후 답장드리겠습니다.
              </p>
            )}
            {status === "error" && (
              <p className="formError">
                {serverMessage || "전송에 실패했습니다."} 잠시 후 다시 시도하거나{" "}
                <a href={`mailto:${EMAIL}`}>{EMAIL}</a>로 보내 주세요.
              </p>
            )}
            {status === "limited" && (
              <p className="formError">
                요청이 너무 많습니다. 잠시 후 다시 시도하거나{" "}
                <a href={`mailto:${EMAIL}`}>{EMAIL}</a>로 보내 주세요.
              </p>
            )}
            {status === "unavailable" && (
              <p className="formError">
                지금은 폼 전송을 사용할 수 없습니다.{" "}
                <a href={`mailto:${EMAIL}`}>{EMAIL}</a>로 보내 주세요.
              </p>
            )}
          </div>
          <motion.div variants={listVariant} className="contactLinks">
            <a className="contactEmail" href={`mailto:${EMAIL}`}>
              {EMAIL}
            </a>
            <span className="contactSub">
              <a href={GITHUB_URL} target="_blank" rel="noopener noreferrer">
                GitHub
              </a>
              <span aria-hidden="true">·</span>
              <a href={BLOG_URL} target="_blank" rel="noopener noreferrer">
                Blog
              </a>
            </span>
          </motion.div>
        </motion.form>
      </div>
      <div className="cSection">
        <ContactSvg />
      </div>
    </div>
  );
}

export default Contact;
