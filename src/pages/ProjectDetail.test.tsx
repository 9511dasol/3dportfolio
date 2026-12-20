import { render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import ProjectDetail from "./ProjectDetail";

beforeEach(() => {
  vi.spyOn(window, "scrollTo").mockImplementation(() => undefined);
});

const renderDetail = (entry: string | { pathname: string; state?: unknown }) =>
  render(
    <MemoryRouter initialEntries={[entry]}>
      <Routes>
        <Route path="/projects/:id" element={<ProjectDetail />} />
      </Routes>
    </MemoryRouter>,
  );

describe("ProjectDetail 위쪽 「←」 링크", () => {
  it("보통은 홈의 프로젝트 목록(/#portfolio)으로 간다", () => {
    renderDetail("/projects/maia");
    const back = screen.getByRole("link", { name: "프로젝트 목록" });
    expect(back).toHaveAttribute("href", "/#portfolio");
    expect(screen.queryByRole("link", { name: "외주 소개로" })).not.toBeInTheDocument();
  });

  it("외주 소개(/freelance)에서 들어오면 「← 외주 소개로」가 /freelance로 간다", () => {
    renderDetail({ pathname: "/projects/maia", state: { from: "freelance" } });
    const back = screen.getByRole("link", { name: "외주 소개로" });
    expect(back).toHaveAttribute("href", "/freelance");
    expect(back).toHaveTextContent("← 외주 소개로");
    // 맨 위 링크만 바뀐다 — 아래쪽 목록 링크(있을 때)는 그대로 홈 목록이다.
    for (const link of screen.queryAllByRole("link", { name: /프로젝트 목록/ })) {
      expect(link).toHaveAttribute("href", "/#portfolio");
    }
  });

  it("다른 state 값이면 원래대로 프로젝트 목록을 보여 준다", () => {
    renderDetail({ pathname: "/projects/maia", state: { from: "home" } });
    expect(screen.getByRole("link", { name: "프로젝트 목록" })).toHaveAttribute("href", "/#portfolio");
  });
});
