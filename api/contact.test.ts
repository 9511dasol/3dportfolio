// @vitest-environment node
// 서버 함수라 브라우저 전역 없이(node 환경) 돌린다. 공용 src/test/setup.ts 는 DOM 전역을 typeof 로 확인해 node 에서도 안전하다.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
// 작업 종류 목록은 상태가 없어 매 테스트 새로 불러올 필요가 없다(it.each 이름에 쓴다).
import { CONTACT_KINDS } from "./contact";

type Handler = typeof import("./contact").default;
type Validate = typeof import("./contact").validateContact;

interface FakeRes {
  statusCode?: number;
  body?: unknown;
  headers: Record<string, string>;
  setHeader(name: string, value: string): void;
  status(code: number): { json(body: unknown): unknown };
}

function makeRes(): FakeRes {
  const res: FakeRes = {
    headers: {},
    setHeader(name, value) {
      res.headers[name] = value;
    },
    status(code) {
      res.statusCode = code;
      return {
        json(body) {
          res.body = body;
          return res;
        },
      };
    },
  };
  return res;
}

const VALID = { name: "홍길동", email: "hong@example.com", message: "안녕하세요, 문의드립니다." };

function post(body: unknown, ip = "1.2.3.4") {
  return { method: "POST", headers: { "x-forwarded-for": ip }, body };
}

let handler: Handler;
let validateContact: Validate;
let fetchMock: ReturnType<typeof vi.fn>;

beforeEach(async () => {
  // 모듈을 새로 불러 인메모리 요청 상한(buckets)을 매 테스트마다 비운다.
  vi.resetModules();
  ({ default: handler, validateContact } = await import("./contact"));
  vi.stubEnv("RESEND_API_KEY", "re_test_key");
  vi.stubEnv("CONTACT_TO", "owner@example.com");
  vi.stubEnv("CONTACT_FROM", "");
  fetchMock = vi.fn(async () => new Response("{}", { status: 200 }));
  vi.stubGlobal("fetch", fetchMock);
  vi.spyOn(console, "error").mockImplementation(() => undefined);
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  vi.useRealTimers();
});

describe("validateContact", () => {
  it("객체가 아니면 형식 오류를 돌려준다", () => {
    expect(validateContact(null).error).toBe("요청 형식이 올바르지 않습니다.");
    expect(validateContact("문자열").error).toBe("요청 형식이 올바르지 않습니다.");
  });

  it("이름이 없거나 너무 짧거나 길면 이름 오류를 돌려준다", () => {
    expect(validateContact({ ...VALID, name: undefined }).error).toBe("이름은 2~50자로 입력해 주세요.");
    expect(validateContact({ ...VALID, name: " 가 " }).error).toBe("이름은 2~50자로 입력해 주세요.");
    expect(validateContact({ ...VALID, name: "가".repeat(51) }).error).toBe("이름은 2~50자로 입력해 주세요.");
  });

  it("이메일 형식이 틀리거나 너무 길면 이메일 오류를 돌려준다", () => {
    expect(validateContact({ ...VALID, email: "" }).error).toBe("이메일 주소를 확인해 주세요.");
    expect(validateContact({ ...VALID, email: "not-an-email" }).error).toBe("이메일 주소를 확인해 주세요.");
    expect(validateContact({ ...VALID, email: `${"a".repeat(115)}@b.com` }).error).toBe(
      "이메일 주소를 확인해 주세요.",
    );
  });

  it("이메일 안의 줄바꿈(헤더 주입 시도)을 거부한다", () => {
    expect(validateContact({ ...VALID, email: "a@b.com\r\nBcc: x@y.com" }).error).toBe(
      "이메일 주소를 확인해 주세요.",
    );
    expect(validateContact({ ...VALID, email: "a@b.com\nX: y" }).error).toBe("이메일 주소를 확인해 주세요.");
  });

  it("내용이 없거나 너무 길면 내용 오류를 돌려준다", () => {
    expect(validateContact({ ...VALID, message: "" }).error).toBe("내용은 2~2000자로 입력해 주세요.");
    expect(validateContact({ ...VALID, message: "가".repeat(2001) }).error).toBe(
      "내용은 2~2000자로 입력해 주세요.",
    );
  });

  it("앞뒤 공백을 지우고 이름의 줄바꿈은 공백으로 바꾼다", () => {
    const result = validateContact({ name: "  홍\r\n길동 ", email: " hong@example.com ", message: " 내용입니다 " });
    expect(result.value).toEqual({ name: "홍 길동", email: "hong@example.com", message: "내용입니다" });
  });
});

describe("POST /api/contact", () => {
  it("POST가 아니면 405와 Allow 헤더를 돌려준다", async () => {
    const res = makeRes();
    await handler({ method: "GET", headers: {} }, res);
    expect(res.statusCode).toBe(405);
    expect(res.headers.Allow).toBe("POST");
    expect(res.body).toEqual({ error: "POST 요청만 받습니다." });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("검증에 실패하면 400과 오류 문구를 돌려주고 메일을 보내지 않는다", async () => {
    const res = makeRes();
    await handler(post({ ...VALID, email: "a@b.com\nBcc: x@y.com" }), res);
    expect(res.statusCode).toBe(400);
    expect(res.body).toEqual({ error: "이메일 주소를 확인해 주세요." });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("문자열 JSON 본문도 해석해서 보낸다", async () => {
    const res = makeRes();
    await handler(post(JSON.stringify(VALID)), res);
    expect(res.statusCode).toBe(200);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("해석할 수 없는 문자열 본문은 400을 돌려준다", async () => {
    const res = makeRes();
    await handler(post("{not json"), res);
    expect(res.statusCode).toBe(400);
    expect(res.body).toEqual({ error: "요청 형식이 올바르지 않습니다." });
  });

  it("허니팟 company가 채워져 있으면 보내지 않고 200을 돌려준다", async () => {
    const res = makeRes();
    await handler(post({ ...VALID, company: "봇 회사" }), res);
    expect(res.statusCode).toBe(200);
    expect(res.body).toEqual({ ok: true });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("RESEND_API_KEY가 없으면 503을 돌려준다", async () => {
    vi.stubEnv("RESEND_API_KEY", "");
    const res = makeRes();
    await handler(post(VALID), res);
    expect(res.statusCode).toBe(503);
    expect(res.body).toEqual({ error: "메일 발송이 아직 설정되지 않았습니다." });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("CONTACT_TO가 없으면 503을 돌려준다", async () => {
    vi.stubEnv("CONTACT_TO", "");
    const res = makeRes();
    await handler(post(VALID), res);
    expect(res.statusCode).toBe(503);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("성공하면 Resend에 text 메일을 보내고 200을 돌려준다", async () => {
    const res = makeRes();
    await handler(post({ ...VALID, company: "" }), res);
    expect(res.statusCode).toBe(200);
    expect(res.body).toEqual({ ok: true });

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe("https://api.resend.com/emails");
    expect(init.method).toBe("POST");
    expect((init.headers as Record<string, string>).Authorization).toBe("Bearer re_test_key");
    const sent = JSON.parse(init.body as string) as Record<string, unknown>;
    expect(sent).toMatchObject({
      from: "Portfolio <onboarding@resend.dev>",
      to: ["owner@example.com"],
      reply_to: "hong@example.com",
      subject: "[포트폴리오 문의] 홍길동",
      text: "보낸 사람: 홍길동 <hong@example.com>\n\n안녕하세요, 문의드립니다.",
    });
    expect(sent).not.toHaveProperty("html");
  });

  it("CONTACT_FROM이 있으면 그 주소로 보낸다", async () => {
    vi.stubEnv("CONTACT_FROM", "Me <me@example.com>");
    await handler(post(VALID), makeRes());
    const init = fetchMock.mock.calls[0][1] as RequestInit;
    expect(JSON.parse(init.body as string).from).toBe("Me <me@example.com>");
  });

  it("Resend가 오류로 응답하면 502를 돌려준다", async () => {
    fetchMock.mockResolvedValueOnce(new Response("upstream detail", { status: 500 }));
    const res = makeRes();
    await handler(post(VALID), res);
    expect(res.statusCode).toBe(502);
    expect(res.body).toEqual({ error: "메일을 보내지 못했습니다. 잠시 후 다시 시도해 주세요." });
    expect(JSON.stringify(res.body)).not.toContain("upstream detail");
  });

  it("fetch 자체가 실패해도 502를 돌려준다", async () => {
    fetchMock.mockRejectedValueOnce(new TypeError("network down"));
    const res = makeRes();
    await handler(post(VALID), res);
    expect(res.statusCode).toBe(502);
  });

  describe("작업 종류(kind) — 외주 문의", () => {
    it("목록에 있는 kind면 제목에 [외주 문의 · 종류]를, 본문에 작업 종류 줄을 넣는다", async () => {
      const res = makeRes();
      await handler(post({ ...VALID, kind: "AI · 업무 자동화" }), res);
      expect(res.statusCode).toBe(200);
      const init = fetchMock.mock.calls[0][1] as RequestInit;
      const sent = JSON.parse(init.body as string) as Record<string, unknown>;
      expect(sent.subject).toBe("[외주 문의 · AI · 업무 자동화] 홍길동");
      expect(sent.text).toBe(
        "보낸 사람: 홍길동 <hong@example.com>\n작업 종류: AI · 업무 자동화\n\n안녕하세요, 문의드립니다.",
      );
      expect(sent.reply_to).toBe("hong@example.com");
    });

    it.each(CONTACT_KINDS)("'%s'를 받는다", (kind) => {
      expect(validateContact({ ...VALID, kind }).value?.kind).toBe(kind);
    });

    it.each([
      ["목록에 없는 값", "쇼핑몰"],
      ["빈 문자열", ""],
      ["가운뎃점 대신 다른 점", "AI ・ 업무 자동화"],
      ["앞뒤 공백", " 기타 "],
      ["줄바꿈으로 헤더 주입 시도", "기타\r\nBcc: x@y.com"],
      ["문자열이 아닌 값", 3],
      ["null", null],
    ])("%s이면 400과 한국어 오류를 돌려주고 메일을 보내지 않는다", async (_label, kind) => {
      const res = makeRes();
      await handler(post({ ...VALID, kind }), res);
      expect(res.statusCode).toBe(400);
      expect(res.body).toEqual({ error: "작업 종류를 목록에서 골라 주세요." });
      expect(fetchMock).not.toHaveBeenCalled();
    });

    it("kind가 없으면 예전과 같은 제목 · 본문으로 보내고 kind를 결과에 넣지 않는다", async () => {
      expect(validateContact(VALID).value).not.toHaveProperty("kind");
      const res = makeRes();
      await handler(post(VALID), res);
      expect(res.statusCode).toBe(200);
      const init = fetchMock.mock.calls[0][1] as RequestInit;
      const sent = JSON.parse(init.body as string) as Record<string, unknown>;
      expect(sent.subject).toBe("[포트폴리오 문의] 홍길동");
      expect(sent.text).toBe("보낸 사람: 홍길동 <hong@example.com>\n\n안녕하세요, 문의드립니다.");
    });

    it("kind가 있어도 이름의 줄바꿈은 제목에 들어가기 전에 공백이 된다", async () => {
      await handler(post({ ...VALID, name: "홍\r\nBcc: x@y.com", kind: "기타" }), makeRes());
      const init = fetchMock.mock.calls[0][1] as RequestInit;
      const subject = JSON.parse(init.body as string).subject as string;
      expect(subject).toBe("[외주 문의 · 기타] 홍 Bcc: x@y.com");
      expect(subject).not.toMatch(/[\r\n]/);
    });
  });

  describe("요청 상한", () => {
    it("같은 IP는 10분에 5건까지 받고 6번째는 429와 Retry-After를 돌려준다", async () => {
      vi.useFakeTimers();
      vi.setSystemTime(new Date("2026-01-01T00:00:00Z"));

      for (let i = 0; i < 5; i++) {
        const res = makeRes();
        await handler(post(VALID), res);
        expect(res.statusCode).toBe(200);
      }

      vi.setSystemTime(new Date("2026-01-01T00:01:00Z"));
      const res = makeRes();
      await handler(post(VALID), res);
      expect(res.statusCode).toBe(429);
      expect(res.headers["Retry-After"]).toBe("540");
      expect(res.body).toEqual({ error: "요청이 너무 많습니다. 잠시 후 다시 시도해 주세요." });
      expect(fetchMock).toHaveBeenCalledTimes(5);
    });

    it("다른 IP는 따로 센다", async () => {
      for (let i = 0; i < 5; i++) await handler(post(VALID, "1.1.1.1"), makeRes());
      const res = makeRes();
      await handler(post(VALID, "2.2.2.2"), res);
      expect(res.statusCode).toBe(200);
    });

    it("x-forwarded-for의 첫 번째 주소를 기준으로 센다", async () => {
      for (let i = 0; i < 5; i++) await handler(post(VALID, "9.9.9.9, 10.0.0.1"), makeRes());
      const res = makeRes();
      await handler(post(VALID, "9.9.9.9, 10.0.0.2"), res);
      expect(res.statusCode).toBe(429);
    });

    it("10분이 지나면 다시 받는다", async () => {
      vi.useFakeTimers();
      vi.setSystemTime(new Date("2026-01-01T00:00:00Z"));
      for (let i = 0; i < 5; i++) await handler(post(VALID), makeRes());

      vi.setSystemTime(new Date("2026-01-01T00:10:00Z"));
      const res = makeRes();
      await handler(post(VALID), res);
      expect(res.statusCode).toBe(200);
    });

    it("검증에 실패한 요청은 상한에 세지 않는다", async () => {
      for (let i = 0; i < 10; i++) await handler(post({ ...VALID, email: "bad" }), makeRes());
      const res = makeRes();
      await handler(post(VALID), res);
      expect(res.statusCode).toBe(200);
    });
  });
});
