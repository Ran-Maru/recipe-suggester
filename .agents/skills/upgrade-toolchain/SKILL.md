---
name: upgrade-toolchain
description: >-
  Upgrades the Vite Plus global CLI, the project-local vite-plus package,
  Node.js, and pnpm in recipe-suggester. Use when bumping Vite Plus, vp,
  Node.js, .node-version, pnpm, devEngines, or the Vitest pin in
  pnpm-workspace.yaml.
---

# ツールチェーンのバージョンアップ

Vite Plus、Node.js、pnpm は別々に上げる。バージョン番号の正はリポジトリのファイルであり、このスキルに書いてある番号ではない。

作業前に公式を読む。

- グローバル CLI: https://viteplus.dev/guide/upgrade
- プロジェクトの `vite-plus`: https://viteplus.dev/guide/upgrade-project
- Node.js とパッケージマネージャ: https://viteplus.dev/guide/env

rc の間はピンの書き先が変わり得る。公式とこのリポジトリの配置が食い違ったら公式の新しいピンに合わせ、下の「残すもの」は維持する。

人間向けの短いメモは `SETUP.md`。手順を変えたときだけ、その節も合わせる。

## 残すもの

- Node.js は `.node-version` のみ。`.nvmrc` と `devEngines.runtime` は追加しない。`v` プレフィックスは付けない。
- pnpm は `package.json` の `devEngines.packageManager`（`name`、`version`、`onFail: "download"`）。トップレベルの `packageManager` は追加しない。
- `pnpm-workspace.yaml` の default catalog で `vite` は `npm:@voidzero-dev/vite-plus-core@<vp toolchain vite-plus-core --global のバージョン>`。Vite+ 1.7 以降、core の版は `vite-plus` の版と違う。
- `package.json` の `vite` と `vite-plus` は `catalog:` のまま。
- overrides のキーは `vite@*` と `vitest@*`。bare key（`vite`、`vitest`）に戻さない。bare key は `catalog:` まで上書きし、更新コマンドが具体バージョンへ書き換える。
- `vite@*` の値は `"catalog:"`。

## 現状の確認

ワークスペースルートで実行する。

```bash
vp toolchain
vp toolchain --global
vp env current
```

あわせて `.node-version`、`package.json` の `devEngines`、`pnpm-workspace.yaml` の catalog と overrides を読む。

`vp upgrade`、`vp env`、バージョンを上げるための `vp migrate` はグローバル CLI で実行する。プロジェクトの `node_modules/.bin/vp` は、上げる前の `vite-plus` のままである。

## Vite Plus

グローバル CLI と、プロジェクトの `vite-plus` は独立している。プロジェクトを上げるときは、グローバル CLI を先に目的のバージョンにする。グローバルの方が新しい状態で `vp migrate` を実行すると、プロジェクトはそのグローバルのバージョンへ上がる。

### グローバル CLI

```bash
vp upgrade --check
vp upgrade
vp toolchain --global
```

特定バージョンは `vp upgrade <version>`。Homebrew 管理のインストールでは `vp upgrade` が `brew upgrade vite-plus` を案内するので、それに従う。

### プロジェクト

ワークスペースルートで、対話なし・初回セットアップなしで実行する。

```bash
vp migrate --no-interactive
```

`--full` は付けない。既存の Vite+ プロジェクトでは git hooks、`AGENTS.md`、エディタ設定の再セットアップと、`renovate.json5` の確認が走る。`--agent` や `--editor` も付けない。

差分を確認する。残す変更は catalog、`vite` の core エイリアス、`vitest@*` のピン、lockfile、Vitest に追随する直接依存だけにする。`AGENTS.md`、hooks、エディタ設定、無関係な依存の差分は戻す。

`vp migrate` を使わない場合:

1. catalog の `vite-plus` を目的の版にし、`vite` は `npm:@voidzero-dev/vite-plus-core@<vp toolchain vite-plus-core --global の版>` にする。core の版を `vite-plus` の版と揃えない。
2. そのバージョンのグローバル CLI でバンドルされている Vitest を確認する。

   ```bash
   vp toolchain vitest --global
   ```

3. `overrides` の `vitest@*` をその正確なバージョンにする。古いままだと `vp test` と依存の Vitest が分裂する。
4. `vp install` で lockfile を更新する。

`@vitest/browser-playwright` は `vitest@*` と同じバージョンに揃える。`playwright` と `@playwright/test` は互いのバージョンを揃える。`vitest-browser-react` は Vitest 本体とは別パッケージなので、互換を確認してから上げる。

`vp update` は依存全体を上げる。Vite+ だけの更新では使わない。インストールは `vp install`。

### Renovate による更新

`renovate.json5` の `extends` には、Vite+ と Vitest の関連パッケージを1つのグループにまとめる preset `group:vitePlus` を入れている。`vp migrate --full --no-interactive` が足す preset で、対象は `voidzero-dev/vite-plus` と `vitest-dev/vitest` のリポジトリから公開されたパッケージだ。

この preset だけでは、ブランチ名が `renovate/vite+-packages` になって `hold` も付かず、Vite+ がまだバンドルしていない Vitest も提案される。そのため、同じファイルの `packageRules` で次のように上書きしている。preset より後に適用されるので、`packageRules` の指定が優先される。

- `vite-plus`、`vite`、`@voidzero-dev/vite-plus-core` は `groupName` を `vite-plus` にしてブランチ `renovate/vite-plus` にまとめ、`hold` を付ける。`groupName` を外すと preset の `renovate/vite+-packages` になり、下のワークフローが動かない。
- `rebaseWhen` は `never` なので、main が進んでも migrate のコミットは残る。ブランチを追随させるときは Renovate の `rebase` ラベルを付ける。
- Vitest と `@vitest/*` は Renovate が上げない。ピンは、その Vite+ がバンドルする版に合わせる。
- `vitest-browser-react` は preset の対象外で、グループの外で `hold` だけ付く。

preset の対象になるパッケージを新しく入れるときは、`packageRules` の Vite+ か Vitest のルールにも足す。漏れると `renovate/vite+-packages` に PR ができ、minor と patch には `hold` が付かないので CI が squash マージする。Vite+ のルールに足す場合は、`automerge` を付けるルールの除外にも加える。

`renovate/vite-plus` の PR では `.github/workflows/vite-plus-migrate.yml` が、catalog の版のグローバル CLI を入れてから `node --experimental-strip-types scripts/vp-migrate-renovate.ts apply` を実行する。中身は `vp migrate --no-interactive` と、catalog、`vite@*` / `vitest@*` の戻しである。差分があれば `chore: vp migrate <版>` を同じブランチへ push する。push はリポジトリシークレット `VP_MIGRATE_PUSH_TOKEN`（contents の読み書きができる fine-grained PAT）を使う。HEAD がすでにその題名なら何もしない。差分が無いときは Tests を手動起動する。Renovate の最初のコミットでは `test` がスキップされる。`hold` は残る。マージは人が行う。

## Node.js

```bash
vp env list-remote --lts
```

`.node-version` を正確なバージョンに書き換えてからインストールする。

```bash
vp env install
vp env current
```

`vp env pin <version> --target node-version --force` でも同じファイルを更新できる。`--target` を省略すると、このリポジトリでは既存の `.node-version` が更新される。`devEngines.runtime` へ書かない。

Node.js のメジャーを上げたら `@types/node` のメジャーも合わせる。Renovate は `.node-version` を 26 系（`allowedVersions: "^26"`）だけ自動更新し、`@types/node` のメジャー更新は出さない。次のメジャーへ進むときは両方を同じ PR で上げ、Vite+ と `setup-vp` が通ってから `allowedVersions` を付け替える。

CI と GitHub Pages は `voidzero-dev/setup-vp` の `node-version-file: ".node-version"` を読む。ワークフローに Node のバージョンを直書きしない。

## pnpm

```bash
vp env list-remote pnpm
```

`package.json` の `devEngines.packageManager.version` を書き換え、`onFail` は `"download"` のままにする。`.cursor/install.sh` はそのフィールドを読んで corepack に渡す。版はスクリプトに書かない。

```bash
vp install
```

`vp env pin pnpm@<version>` はトップレベルの `packageManager` を書くので使わない。

## バージョン表記の追随

`.agents/skills/cursor-cloud-setup/SKILL.md` には Node と pnpm の版番号を書かない。正は `.node-version` と `package.json` の `devEngines.packageManager.version` である。

`AGENTS.md` はどの作業でどのスキルを読むかの索引だけなので、バージョン番号は書かない。Claude Code もこのファイルを読む。`.claude/skills` と `.claude/rules` は実体へのリンクで、Cursor は `.cursorignore` で読まない。

## 検証

```bash
vp install
vp run check
vp test
vp run build
```

Node.js か pnpm を変えたあとにランタイムが怪しいときは `vp env doctor` の出力を残す。`npx` と `npm` は使わない。コミットと push は依頼されたときだけ行う。
