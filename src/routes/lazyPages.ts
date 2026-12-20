// 상세 페이지 묶음은 홈 번들과 따로 받는다(three.js · @react-three/*를 가져오지 않는다).
// 홈 카드의 '자세히 보기'에 마우스를 올리거나 포커스하면 미리 받아 둔다.
export const loadProjectDetail = () => import("../pages/ProjectDetail");
export const loadNotFound = () => import("../pages/NotFound");
// 외주 소개(/freelance)도 따로 받는다. 홈 · 메뉴 · ⌘K에서 걸지 않고 링크로만 공유하므로 미리 받지 않는다.
export const loadFreelance = () => import("../pages/Freelance");

export const preloadProjectDetail = (): void => {
  loadProjectDetail().catch(() => {
    // 미리 받기 실패는 무시한다 — 실제 이동할 때 다시 받는다.
  });
};
