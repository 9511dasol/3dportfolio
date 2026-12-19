import js from "@eslint/js";
import globals from "globals";
import react from "eslint-plugin-react";
import reactHooks from "eslint-plugin-react-hooks";
import reactRefresh from "eslint-plugin-react-refresh";
import tseslint from "typescript-eslint";

const reactPlugins = {
  react,
  "react-hooks": reactHooks,
  "react-refresh": reactRefresh,
};

const reactRules = {
  ...react.configs.recommended.rules,
  ...react.configs["jsx-runtime"].rules,
  ...reactHooks.configs.recommended.rules,
  "react/prop-types": "off",
  "react/jsx-no-target-blank": "off",
  "react-refresh/only-export-components": [
    "warn",
    { allowConstantExport: true },
  ],
};

export default [
  { ignores: ["dist"] },
  {
    files: ["**/*.{js,jsx}"],
    languageOptions: {
      ecmaVersion: 2020,
      globals: globals.browser,
      parserOptions: {
        ecmaVersion: "latest",
        ecmaFeatures: { jsx: true },
        sourceType: "module",
      },
    },
    settings: { react: { version: "18.3" } },
    plugins: reactPlugins,
    rules: {
      ...js.configs.recommended.rules,
      ...reactRules,
      "no-unused-vars": "warn",
    },
  },
  // TypeScript(새 코드): 타입 정보 없이 도는 typescript-eslint 권장 규칙만 쓴다(빠르고 설정이 단순).
  ...tseslint.configs.recommended.map((config) => ({
    ...config,
    files: ["**/*.{ts,tsx}"],
  })),
  {
    files: ["**/*.{ts,tsx}"],
    languageOptions: {
      ecmaVersion: 2020,
      globals: globals.browser,
    },
    settings: { react: { version: "18.3" } },
    plugins: reactPlugins,
    rules: {
      ...reactRules,
      "@typescript-eslint/no-unused-vars": "warn",
      // JSX 속성은 TypeScript가 검사한다. three.js 요소 속성(position, geometry 등)을 오탐하므로 끈다.
      "react/no-unknown-property": "off",
    },
  },
  // 테스트와 api/ 서버 함수는 Node 전역(process 등)을 쓴다.
  {
    files: ["**/*.test.{ts,tsx}", "src/test/**", "api/**"],
    languageOptions: {
      globals: { ...globals.browser, ...globals.node },
    },
  },
];
