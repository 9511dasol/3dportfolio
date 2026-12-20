/**
 * 문의 메일 발송 — Vercel 서버 함수 (POST /api/contact)
 *
 * 브라우저는 메일 서비스를 직접 부르지 않는다. 키(RESEND_API_KEY)는 서버 환경변수에만
 * 있고 번들에 들어가지 않는다. 예전 EmailJS 방식은 키가 브라우저에 노출됐다.
 *
 * 환경변수 (Vercel → Settings → Environment Variables)
 *   RESEND_API_KEY  Resend API 키 (필수)
 *   CONTACT_TO      문의를 받을 주소 (필수)
 *   CONTACT_FROM    보내는 주소 (선택, 기본값은 Resend 테스트 발신자)
 */

// @vercel/node 의존성 없이, 이 함수가 실제로 쓰는 만큼만 선언한다.
interface ContactRequest {
  method?: string;
  headers: Record<string, string | string[] | undefined>;
  body?: unknown;
  socket?: { remoteAddress?: string };
}

interface ContactResponse {
  setHeader(name: string, value: string): unknown;
  status(code: number): { json(body: unknown): unknown };
}

interface ContactValue {
  name: string;
  email: string;
  message: string;
  /** 외주 문의(/freelance)에서만 온다. 없으면 일반 포트폴리오 문의 */
  kind?: ContactKind;
}

type ContactResult =
  | { error: string; value?: undefined }
  | { value: ContactValue; error?: undefined };

type RateLimitResult = { ok: true } | { ok: false; retryAfter: number };

const LIMITS = { name: 50, email: 120, message: 2000 };

/**
 * 외주 문의 폼(src/data/freelance.ts의 FREELANCE_KINDS)의 작업 종류. 이 목록에 있는 값만 받는다 —
 * 메일 제목에 그대로 들어가므로 자유 입력을 받지 않는다(헤더 주입 · 스팸 제목 방지).
 */
export const CONTACT_KINDS = [
  "관리자 · 대시보드",
  "AI · 업무 자동화",
  "MVP · 웹 서비스",
  "웹사이트 · 랜딩페이지",
  "기타",
] as const;

export type ContactKind = (typeof CONTACT_KINDS)[number];

const isContactKind = (value: unknown): value is ContactKind =>
  typeof value === "string" && (CONTACT_KINDS as readonly string[]).includes(value);
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * 아주 단순한 인메모리 요청 상한 — IP당 10분에 5건.
 *
 * 서버 함수 인스턴스가 여러 개 뜨면 그만큼 느슨해진다. 그래도 스크립트 하나가
 * 폼을 연달아 두드리는 뻔한 남용은 막는다. 문의 폼 규모에서는 이 정도면 충분하다.
 */
const WINDOW_MS = 10 * 60 * 1000;
const MAX_PER_WINDOW = 5;
const buckets = new Map<string, { count: number; resetAt: number }>();

function consumeRateLimit(key: string, now: number = Date.now()): RateLimitResult {
  for (const [k, bucket] of buckets) {
    if (bucket.resetAt <= now) buckets.delete(k);
  }
  const bucket = buckets.get(key);
  if (!bucket) {
    buckets.set(key, { count: 1, resetAt: now + WINDOW_MS });
    return { ok: true };
  }
  if (bucket.count >= MAX_PER_WINDOW) {
    return { ok: false, retryAfter: Math.ceil((bucket.resetAt - now) / 1000) };
  }
  bucket.count += 1;
  return { ok: true };
}

function clientIp(req: ContactRequest): string {
  const forwarded = req.headers["x-forwarded-for"];
  const first = Array.isArray(forwarded) ? forwarded[0] : forwarded;
  return first?.split(",")[0].trim() || req.socket?.remoteAddress || "unknown";
}

/** 입력을 검증하고 정리한다. 문제가 있으면 { error }, 없으면 { value }. */
export function validateContact(input: unknown): ContactResult {
  if (!input || typeof input !== "object") return { error: "요청 형식이 올바르지 않습니다." };
  const body = input as Record<string, unknown>;

  const name = typeof body.name === "string" ? body.name.trim() : "";
  const email = typeof body.email === "string" ? body.email.trim() : "";
  const message = typeof body.message === "string" ? body.message.trim() : "";

  if (name.length < 2 || name.length > LIMITS.name) {
    return { error: `이름은 2~${LIMITS.name}자로 입력해 주세요.` };
  }
  // 줄바꿈이 들어간 주소는 메일 헤더를 조작하려는 입력이다.
  if (email.length > LIMITS.email || /[\r\n]/.test(email) || !EMAIL_PATTERN.test(email)) {
    return { error: "이메일 주소를 확인해 주세요." };
  }
  if (message.length < 2 || message.length > LIMITS.message) {
    return { error: `내용은 2~${LIMITS.message}자로 입력해 주세요.` };
  }
  const value: ContactValue = { name: name.replace(/[\r\n]+/g, " "), email, message };
  // kind는 선택 항목이다. 보냈다면 목록에 있는 값과 글자 하나까지 같아야 한다.
  if (body.kind !== undefined) {
    if (!isContactKind(body.kind)) return { error: "작업 종류를 목록에서 골라 주세요." };
    value.kind = body.kind;
  }
  return { value };
}

export default async function handler(req: ContactRequest, res: ContactResponse): Promise<unknown> {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "POST 요청만 받습니다." });
  }

  let body: unknown = req.body;
  if (typeof body === "string") {
    try {
      body = JSON.parse(body) as unknown;
    } catch {
      return res.status(400).json({ error: "요청 형식이 올바르지 않습니다." });
    }
  }

  // 허니팟: 사람 눈에 안 보이는 칸이 채워져 있으면 봇이다. 성공한 척하고 버린다.
  const company = body && typeof body === "object" ? (body as Record<string, unknown>).company : undefined;
  if (typeof company === "string" && company.trim() !== "") {
    return res.status(200).json({ ok: true });
  }

  const result = validateContact(body);
  if (result.error !== undefined) return res.status(400).json({ error: result.error });
  const { value } = result;

  const apiKey = process.env.RESEND_API_KEY;
  const to = process.env.CONTACT_TO;
  if (!apiKey || !to) {
    console.error("[contact] RESEND_API_KEY 또는 CONTACT_TO 환경변수가 없습니다.");
    return res.status(503).json({ error: "메일 발송이 아직 설정되지 않았습니다." });
  }

  const limit = consumeRateLimit(clientIp(req));
  if (!limit.ok) {
    res.setHeader("Retry-After", String(limit.retryAfter));
    return res.status(429).json({ error: "요청이 너무 많습니다. 잠시 후 다시 시도해 주세요." });
  }

  try {
    const upstream = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: process.env.CONTACT_FROM || "Portfolio <onboarding@resend.dev>",
        to: [to],
        reply_to: value.email,
        subject: value.kind ? `[외주 문의 · ${value.kind}] ${value.name}` : `[포트폴리오 문의] ${value.name}`,
        // HTML 이 아니라 text 로 보낸다 — 입력값을 이스케이프할 일이 없다.
        text: value.kind
          ? `보낸 사람: ${value.name} <${value.email}>\n작업 종류: ${value.kind}\n\n${value.message}`
          : `보낸 사람: ${value.name} <${value.email}>\n\n${value.message}`,
      }),
      signal: AbortSignal.timeout(10_000),
    });

    if (!upstream.ok) {
      // 상류 오류 내용은 로그에만 남기고 브라우저에는 내보내지 않는다.
      console.error("[contact] Resend 응답 오류", upstream.status, await upstream.text());
      return res.status(502).json({ error: "메일을 보내지 못했습니다. 잠시 후 다시 시도해 주세요." });
    }
    return res.status(200).json({ ok: true });
  } catch (err) {
    console.error("[contact] 발송 실패", err);
    return res.status(502).json({ error: "메일을 보내지 못했습니다. 잠시 후 다시 시도해 주세요." });
  }
}
