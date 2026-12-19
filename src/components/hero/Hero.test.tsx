import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

// jsdom에는 canvas가 없다. 일부 의존 라이브러리가 2D 컨텍스트를 쓰므로 무엇을 불러도 아무 일도 하지 않는
// 2D 객체를 주고,
// WebGL은 브라우저가 이 사이트의 WebGL을 막은 상황처럼 null을 돌려준다.
vi.hoisted(() => {
  HTMLCanvasElement.prototype.getContext = function (type: string) {
    if (type !== "2d") return null;
    const noop = () => undefined;
    return new Proxy({}, { get: () => noop }) as unknown as CanvasRenderingContext2D;
  } as typeof HTMLCanvasElement.prototype.getContext;
});

describe("Hero — WebGL을 쓸 수 없을 때", () => {
  it("3D 대신 정적인 도형을 두고, 제목 · 사진 · 연락 링크는 그대로 보여 준다", async () => {
    const { default: Hero } = await import("./Hero");
    const { container } = render(<Hero />);

    expect(container.querySelector(".hBlob")).not.toBeNull();
    expect(container.querySelector("canvas")).toBeNull();
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Dasol Han");
    expect(screen.getByAltText("한다솔 프로필 사진")).toBeInTheDocument();
    expect(container.querySelector('a[href="#contact"]')).not.toBeNull();
  });
});
