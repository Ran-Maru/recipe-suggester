import { defineConfig, lazyPlugins } from "vite-plus";
import react from "@vitejs/plugin-react";
import { tanstackRouter } from "@tanstack/router-plugin/vite";
import { playwright } from "vite-plus/test/browser-playwright";
import {
  worktreeDevPort,
  worktreePreviewPort,
  worktreeVitestBrowserApiPort,
} from "./scripts/worktree-ports.ts";

function viteBase(): string {
  const raw = process.env.VITE_BASE ?? "/";
  if (raw === "/" || raw === "") {
    return "/";
  }
  return raw.endsWith("/") ? raw : `${raw}/`;
}

// https://vite.dev/config/
export default defineConfig({
  staged: {
    "*": ["vp check --fix", "secretlint --no-glob"],
    "*.css": "stylelint --fix",
  },
  lint: {
    plugins: [
      "eslint",
      "oxc",
      "typescript",
      "unicorn",
      "react",
      "jsx-a11y",
      "import",
      "vitest",
    ],
    categories: {
      correctness: "error",
      suspicious: "error",
      perf: "error",
    },
    env: {
      builtin: true,
      // playwright.config.tsでNodeJS.processを使用するため設定
      node: true,
    },
    ignorePatterns: ["dist", "generated", "src/routeTree.gen.ts", ".claude"],
    overrides: [
      {
        files: ["**/*.{ts,tsx}"],
        rules: {
          // correctness / suspicious / perf は categories で error。ここにはカテゴリ外と、severity やオプションを変える指定だけ残す
          "no-case-declarations": "error",
          "no-empty": "error",
          "no-fallthrough": "error",
          "no-prototype-builtins": "error",
          "no-redeclare": "error",
          "no-regex-spaces": "error",
          "no-undef": "error",
          "no-unexpected-multiline": "off",
          "no-array-constructor": "error",
          "typescript/ban-ts-comment": "error",
          "typescript/no-empty-object-type": "error",
          "typescript/no-explicit-any": "error",
          "typescript/no-namespace": "error",
          "typescript/no-require-imports": "error",
          "typescript/no-unsafe-function-type": "error",
          "typescript/no-misused-promises": "warn",
          "typescript/switch-exhaustiveness-check": "warn",
          "react/rules-of-hooks": "error",
          "react/exhaustive-deps": "warn",
          // tsconfig の jsx は react-jsx。JSX に React の import は不要
          "react/react-in-jsx-scope": "off",
          "react/only-export-components": [
            "error",
            {
              allowConstantExport: true,
            },
          ],
          curly: "off",
          "unicorn/empty-brace-spaces": "off",
          "unicorn/no-nested-ternary": "off",
          "unicorn/number-literal-case": "off",
        },
        jsPlugins: [],
        env: {
          es2020: true,
          browser: true,
        },
        globals: {
          AudioWorkletGlobalScope: "readonly",
          AudioWorkletProcessor: "readonly",
          currentFrame: "readonly",
          currentTime: "readonly",
          registerProcessor: "readonly",
          sampleRate: "readonly",
          WorkletGlobalScope: "readonly",
        },
      },
      {
        files: ["src/routes/**/*.{ts,tsx}"],
        rules: {
          // TanStack Router の route ファイルは Route 定数とコンポーネントを同じファイルに置く
          "react/only-export-components": "off",
        },
      },
      {
        files: [
          "src/**/*.test.ts",
          "src/**/*.browser.test.tsx",
          "src/test/**",
          "scripts/**/*.test.ts",
        ],
        rules: {
          "react/only-export-components": "off",
          // Vitest の expect は第2引数に失敗時のメッセージを取れる
          "vitest/valid-expect": ["warn", { maxArgs: 2 }],
          // 画面操作は前の結果を待ってから次へ進む
          "no-await-in-loop": "off",
        },
      },
    ],
    options: {
      typeAware: true,
      typeCheck: true,
    },
    jsPlugins: [
      {
        name: "vite-plus",
        specifier: "vite-plus/oxlint-plugin",
      },
    ],
    rules: {
      "vite-plus/prefer-vite-plus-imports": "error",
      complexity: ["warn", { max: 20 }],
      // TanStack Router の Link は遷移先を to で渡す
      "jsx-a11y/anchor-is-valid": ["warn", { specialLink: ["to"] }],
      eqeqeq: "error",
      "prefer-const": "error",
      "no-var": "error",
      "no-duplicate-imports": "error",
      "default-case": "error",
      "require-unicode-regexp": "warn",
      "typescript/consistent-type-imports": "error",
      "typescript/prefer-optional-chain": "error",
      "typescript/prefer-nullish-coalescing": "warn",
      "typescript/no-unnecessary-condition": "warn",
      "typescript/no-deprecated": "warn",
      "typescript/strict-boolean-expressions": "warn",
      "typescript/no-non-null-assertion": "warn",
      "unicorn/prefer-node-protocol": "error",
      "react/jsx-no-useless-fragment": "error",
      "react/button-has-type": "error",
      // restriction。プラグインを足しただけでは入らない
      "import/no-cycle": "error",
      // CSS の副作用 import は許可する
      "import/no-unassigned-import": ["error", { allow: ["**/*.css"] }],
    },
    settings: {
      "jsx-a11y": {
        components: {
          ActionIcon: "button",
          Anchor: "a",
          Button: "button",
        },
      },
    },
  },
  fmt: {
    singleQuote: false,
    printWidth: 80,
    sortPackageJson: false,
    ignorePatterns: [
      "generated",
      "src/routeTree.gen.ts",
      // 取り込んだ Agent Skill の文書。上流の文言を Oxfmt で書き換えない
      ".agents/**/*.md",
    ],
  },
  test: {
    projects: [
      {
        extends: true,
        test: {
          name: "unit",
          include: ["src/**/*.test.ts", "scripts/**/*.test.ts"],
          environment: "node",
        },
      },
      {
        extends: true,
        test: {
          name: "browser",
          api: { port: worktreeVitestBrowserApiPort() },
          include: ["src/**/*.browser.test.tsx"],
          browser: {
            enabled: true,
            provider: playwright(),
            instances: [{ browser: "chromium" }],
            viewport: { width: 390, height: 844 },
          },
        },
      },
    ],
  },
  base: viteBase(),
  server: {
    port: worktreeDevPort(),
    strictPort: true,
  },
  preview: {
    port: worktreePreviewPort(),
    strictPort: true,
  },
  plugins: lazyPlugins(() => [
    tanstackRouter({
      target: "react",
      autoCodeSplitting: true,
      routeFileIgnorePattern: "\\.(?:browser\\.)?test\\.[jt]sx?$",
    }),
    react({ compiler: true }),
  ]),
});
