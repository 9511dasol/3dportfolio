import { renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { applyPageMeta, usePageMeta } from "./pageMeta";

const robots = () => document.head.querySelector('meta[name="robots"]');
const canonical = () => document.head.querySelector('link[rel="canonical"]');

afterEach(() => {
  document.head.innerHTML = "";
});

describe("applyPageMeta", () => {
  it("없던 robots 태그는 만들었다가 되돌릴 때 지운다", () => {
    const restore = applyPageMeta({ robots: "noindex" });
    expect(robots()).toHaveAttribute("content", "noindex");
    restore();
    expect(robots()).toBeNull();
  });

  it("있던 canonical은 값을 바꿨다가 원래 값으로 되돌린다", () => {
    document.head.innerHTML = '<link rel="canonical" href="https://example.com/" />';
    const restore = applyPageMeta({ canonical: "https://example.com/freelance" });
    expect(canonical()).toHaveAttribute("href", "https://example.com/freelance");
    expect(document.head.querySelectorAll('link[rel="canonical"]')).toHaveLength(1);
    restore();
    expect(canonical()).toHaveAttribute("href", "https://example.com/");
  });

  it("있던 robots 값도 되돌리고, 주지 않은 항목은 건드리지 않는다", () => {
    document.head.innerHTML =
      '<meta name="robots" content="index, follow" /><link rel="canonical" href="https://example.com/" />';
    const restore = applyPageMeta({ robots: "noindex" });
    expect(robots()).toHaveAttribute("content", "noindex");
    expect(canonical()).toHaveAttribute("href", "https://example.com/");
    restore();
    expect(robots()).toHaveAttribute("content", "index, follow");
  });
});

describe("usePageMeta", () => {
  it("떠 있는 동안만 적용하고 화면을 벗어나면 되돌린다", () => {
    document.head.innerHTML = '<link rel="canonical" href="https://example.com/" />';
    const { unmount } = renderHook(() =>
      usePageMeta({ robots: "noindex", canonical: "https://example.com/freelance" }),
    );
    expect(robots()).toHaveAttribute("content", "noindex");
    expect(canonical()).toHaveAttribute("href", "https://example.com/freelance");
    unmount();
    expect(robots()).toBeNull();
    expect(canonical()).toHaveAttribute("href", "https://example.com/");
  });
});
