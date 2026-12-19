import { expect, test } from "vitest";
import { initialConsonants } from "../lib/search/hangul";

test("vitest 설정이 동작한다", () => {
  expect(initialConsonants("삼성")).toBe("ㅅㅅ");
  expect(document.createElement("dialog")).toBeInstanceOf(HTMLElement);
});
