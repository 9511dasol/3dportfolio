import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { stubIntersectionObserver } from "../../test/contact-intersectionObserver";
import Contact from "./Contact";

let fetchMock: ReturnType<typeof vi.fn>;

beforeEach(() => {
  stubIntersectionObserver();
  fetchMock = vi.fn();
  vi.stubGlobal("fetch", fetchMock);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

function jsonResponse(status: number, body: unknown) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

async function fillAndSubmit() {
  const user = userEvent.setup();
  render(<Contact />);
  await user.type(screen.getByLabelText("이름"), "  홍길동 ");
  await user.type(screen.getByLabelText("이메일"), "hong@example.com");
  await user.type(screen.getByLabelText("내용"), "문의드립니다.");
  await user.click(screen.getByRole("button", { name: "보내기" }));
  return user;
}

describe("Contact", () => {
  it("빈 채로 보내면 세 칸의 오류를 보여 주고 첫 칸에 포커스하며 요청하지 않는다", async () => {
    const user = userEvent.setup();
    render(<Contact />);
    await user.click(screen.getByRole("button", { name: "보내기" }));

    expect(screen.getByText("이름을 입력해 주세요.")).toBeInTheDocument();
    expect(screen.getByText("이메일을 입력해 주세요.")).toBeInTheDocument();
    expect(screen.getByText("문의 내용을 입력해 주세요.")).toBeInTheDocument();
    const nameInput = screen.getByLabelText("이름");
    expect(nameInput).toHaveFocus();
    expect(nameInput).toHaveAttribute("aria-invalid", "true");
    expect(nameInput).toHaveAccessibleDescription("이름을 입력해 주세요.");
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("이메일 형식만 틀리면 이메일 칸에 포커스한다", async () => {
    const user = userEvent.setup();
    render(<Contact />);
    await user.type(screen.getByLabelText("이름"), "홍길동");
    await user.type(screen.getByLabelText("이메일"), "not-an-email");
    await user.type(screen.getByLabelText("내용"), "문의");
    await user.click(screen.getByRole("button", { name: "보내기" }));

    expect(screen.getByText("이메일 형식을 확인해 주세요.")).toBeInTheDocument();
    expect(screen.getByLabelText("이메일")).toHaveFocus();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("칸을 고치면 그 칸의 오류가 사라진다", async () => {
    const user = userEvent.setup();
    render(<Contact />);
    await user.click(screen.getByRole("button", { name: "보내기" }));
    await user.type(screen.getByLabelText("이름"), "홍");
    expect(screen.queryByText("이름을 입력해 주세요.")).not.toBeInTheDocument();
    expect(screen.getByText("이메일을 입력해 주세요.")).toBeInTheDocument();
  });

  it("올바르게 보내면 /api/contact 로 JSON 을 보내고 성공 문구를 보여 준 뒤 칸을 비운다", async () => {
    fetchMock.mockResolvedValue(jsonResponse(200, { ok: true }));
    await fillAndSubmit();

    expect(await screen.findByText("메시지를 보냈습니다. 확인 후 답장드리겠습니다.")).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe("/api/contact");
    expect(init.method).toBe("POST");
    expect((init.headers as Record<string, string>)["Content-Type"]).toBe("application/json");
    expect(JSON.parse(init.body as string)).toEqual({
      name: "홍길동",
      email: "hong@example.com",
      message: "문의드립니다.",
      company: "",
    });
    expect(screen.getByLabelText("이름")).toHaveValue("");
    expect(screen.getByLabelText("이메일")).toHaveValue("");
    expect(screen.getByLabelText("내용")).toHaveValue("");
  });

  it("숨은 허니팟 칸(#company)이 채워져 있으면 그 값을 company 로 함께 보낸다", async () => {
    fetchMock.mockResolvedValue(jsonResponse(200, { ok: true }));
    const user = userEvent.setup();
    const { container } = render(<Contact />);
    const honeypot = container.querySelector("#company") as HTMLInputElement;
    expect(honeypot).toBeInstanceOf(HTMLInputElement);
    fireEvent.change(honeypot, { target: { value: "bot" } });
    await user.type(screen.getByLabelText("이름"), "홍길동");
    await user.type(screen.getByLabelText("이메일"), "hong@example.com");
    await user.type(screen.getByLabelText("내용"), "문의드립니다.");
    await user.click(screen.getByRole("button", { name: "보내기" }));

    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));
    const [, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(JSON.parse(init.body as string)).toEqual({
      name: "홍길동",
      email: "hong@example.com",
      message: "문의드립니다.",
      company: "bot",
    });
  });

  it("보내는 동안 버튼을 막고 '보내는 중…'을 보여 준다", async () => {
    let resolve!: (r: Response) => void;
    fetchMock.mockReturnValue(new Promise<Response>((r) => (resolve = r)));
    await fillAndSubmit();

    const button = screen.getByRole("button", { name: "보내는 중…" });
    expect(button).toBeDisabled();
    resolve(jsonResponse(200, { ok: true }));
    expect(await screen.findByRole("button", { name: "보내기" })).toBeEnabled();
  });

  it("400 이면 서버 오류 문구를 그대로 보여 주고 입력은 남긴다", async () => {
    fetchMock.mockResolvedValue(jsonResponse(400, { error: "이메일 주소를 확인해 주세요." }));
    await fillAndSubmit();

    const status = screen.getByRole("status");
    await waitFor(() => expect(status).toHaveTextContent("이메일 주소를 확인해 주세요. 잠시 후 다시 시도하거나"));
    expect(screen.getByLabelText("이름")).toHaveValue("  홍길동 ");
  });

  it("400 본문에 error 가 없으면 기본 실패 문구를 보여 준다", async () => {
    fetchMock.mockResolvedValue(new Response("not json", { status: 400 }));
    await fillAndSubmit();
    await waitFor(() => expect(screen.getByRole("status")).toHaveTextContent("전송에 실패했습니다."));
  });

  it("429 면 요청이 너무 많다고 알려 준다", async () => {
    fetchMock.mockResolvedValue(jsonResponse(429, { error: "x" }));
    await fillAndSubmit();
    await waitFor(() =>
      expect(screen.getByRole("status")).toHaveTextContent("요청이 너무 많습니다. 잠시 후 다시 시도하거나"),
    );
  });

  it("503 이면 폼을 쓸 수 없다고 메일 주소를 안내한다", async () => {
    fetchMock.mockResolvedValue(jsonResponse(503, { error: "x" }));
    await fillAndSubmit();
    await waitFor(() =>
      expect(screen.getByRole("status")).toHaveTextContent("지금은 폼 전송을 사용할 수 없습니다."),
    );
    expect(screen.getAllByRole("link", { name: "9511dasole@gmail.com" }).length).toBeGreaterThan(1);
  });

  it("502 같은 다른 오류는 기본 실패 문구를 보여 준다", async () => {
    fetchMock.mockResolvedValue(jsonResponse(502, { error: "상류 오류" }));
    await fillAndSubmit();
    await waitFor(() => expect(screen.getByRole("status")).toHaveTextContent("전송에 실패했습니다."));
    expect(screen.getByRole("status")).not.toHaveTextContent("상류 오류");
  });

  it("네트워크가 끊기면 실패 문구를 보여 준다", async () => {
    fetchMock.mockRejectedValue(new TypeError("Failed to fetch"));
    await fillAndSubmit();
    await waitFor(() => expect(screen.getByRole("status")).toHaveTextContent("전송에 실패했습니다."));
    expect(screen.getByRole("button", { name: "보내기" })).toBeEnabled();
  });
});
