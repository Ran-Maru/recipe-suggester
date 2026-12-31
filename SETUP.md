# 環境構築方法

## 事前準備

- VSCode(Cursor)のインストール
- Gitのインストール
- 本リポジトリのgit clone

Node.js, pnpm のバージョンは Vite Plus で管理する。（[`.node-version`](.node-version)[`package.json`](package.json) の `devEngines` の pnpm）。セットアップやランタイムがおかしいときは `vp env doctor` を実行する。

## 構築手順

1. リポジトリを clone したフォルダで `vp install` を実行する（Vite Plus がランタイムと pnpm を揃える）。
2. Playwright のブラウザをインストールする（Vitest Browser Mode と E2E の両方で使う）。

   ```sh
   vp exec playwright install chromium webkit
   ```

3. VSCodeで本フォルダを開く。
4. `vp run dev` を実行し、ターミナルに表示された Local URL で起動を確認する（ポートは `vp run print:dev-port` でも確認できる）。

テスト:

- `vp test` — Vitest の unit と Browser Mode
- `vp exec playwright test` — クリップボード / 別タブの E2E

## デバッグの手順

1. [実行とデバッグ] から **Vite: dev + Chrome** を選ぶ（`vp run dev` 起動後、表示された Local URL で Chrome が開く）。
2. すでに `vp run dev` を起動している場合は **Vite: Chrome（dev 起動済み）** を使い、`vp run print:dev-port` で確認したポートを含む URL を入力する。
3. ステップ実行が必要ならブレークポイントを貼ってから上記を実行する。

## Vite Plusのアップデート手順

- 手元で上げるときは `vp upgrade` でグローバル CLI を上げ、ワークスペースルートで `vp migrate --no-interactive` を実行する。`--full` は付けない。
- catalog の `vite`（`@voidzero-dev/vite-plus-core`）が `vp toolchain vite-plus-core --global` の版か、`pnpm-workspace.yaml` の `vitest` が `vp toolchain vitest --global` の版かを確認する。core の版は `vite-plus` の版と別に合わせる。override の値は `catalog:` のまま。
- 依存の入れ直しは `vp install`。`vp update` は依存全体が上がる。
- Renovate は `renovate/vite-plus` を開き、`hold` を付ける。`renovate.json5` では Vite+ と Vitest をまとめる preset `group:vitePlus` を読み込み、`packageRules` の `groupName` でブランチを `renovate/vite-plus` にし、`hold` を付ける。Vitest の版は `vp migrate` が合わせるので、Renovate の更新対象から外している。
- その PR では、ワークフローが対象版のグローバル CLI で同じ migrate を実行し、差分があれば `chore: vp migrate <版>` を同じブランチへ載せる。このコミットが載ってから見る。差分が無いときは Tests を手動起動する。
- その push にはリポジトリシークレット `VP_MIGRATE_PUSH_TOKEN` が要る。中身は、このリポジトリの contents を読み書きできる fine-grained PAT にする。

詳細は [`.agents/skills/upgrade-toolchain/SKILL.md`](.agents/skills/upgrade-toolchain/SKILL.md) を参照する。

## Node.jsのアップデート方法

- 26 系は Renovate が `.node-version` を更新する。メジャーは人が上げる。
- `vp env list-remote`でインストール可能なnode.jsのバージョンを確認する。
- .node-version に記載されている node.js のバージョンを変更してから`vp env install`を実行する。メジャーのときは `@types/node` のメジャーも合わせる。

## pnpmのアップデート方法

- `package.json` の `devEngines.packageManager.version` を変更する。
- [`.cursor/install.sh`](.cursor/install.sh) はそのフィールドを読む。同じ番号をスクリプトに書かない。
- `vp install` を実行する。

## npm Packages, Action(GitHub Actions)のアップデート方法

- Renovate が作る PR のうち、`hold` が無いものは CI が squash マージする。
- `hold` が付いた PR（vite-plus、`vitest-browser-react`、`oxc-transform-react`、major）は内容を見てからマージする。vite-plus は `chore: vp migrate` のコミットが載ってから見る。
- `hold` が付くパッケージの minor と patch には `automerge` を付けない。
- Node の 26 系は `.node-version`、pnpm は `devEngines.packageManager.version` を Renovate が更新する。

## Zed Editorについて

- VSCodeの前提で記載しているが、Zed Editorで動かす場合は以下を前提とする。
- 拡張機能
  - Oxc
