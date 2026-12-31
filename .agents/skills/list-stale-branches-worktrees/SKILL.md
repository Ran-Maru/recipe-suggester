---
name: list-stale-branches-worktrees
description: >-
  Lists obsolete git branches and worktrees for recipe-suggester and prints
  deletion commands. Invoke manually with /list-stale-branches-worktrees.
  Expected prompt: 「不要になったブランチとworktreeを教えてください。削除コマンドもセットで教えてください。」
disable-model-invocation: true
---

# 不要なブランチと worktree の一覧

手動呼び出し専用。`/list-stale-branches-worktrees` で起動したときだけ使う。入力プロンプトは次のとおり。

```
不要になったブランチとworktreeを教えてください。
削除コマンドもセットで教えてください。
```

一覧と削除コマンドを返す。削除は実行しない。ブランチ名と worktree パスは、その時点の git と GitHub の状態から取る。過去の一覧を再利用しない。

## 調べ方

読み取りだけ行う。

1. worktree とブランチを取る。

```bash
git worktree list --porcelain
git status -sb
git branch -vv
git branch -r
git branch --merged
git branch --no-merged
git remote show origin
```

2. GitHub の PR を取る。squash merge では `git branch --merged` に出ないので、PR の状態を正とする。

```bash
gh pr list --state all --limit 100 --json number,title,state,headRefName,mergedAt,isDraft
```

3. 各 worktree の未コミット変更を見る。

```bash
git -C <worktree-path> status -sb --porcelain=v1
```

未コミットがある worktree は、差分と未追跡ファイルを確認し、`main` に同じ内容があるかも見る。

4. ローカルとリモートの先端がずれていないか、必要なブランチだけ比べる。

## 残すもの

- `main`
- いまチェックアウトしているブランチと、その worktree
- OPEN の PR があるブランチ（draft を含む）

OPEN の PR ブランチは、削除コマンドに入れない。

## 不要とするもの

- MERGED の PR に対応するローカルブランチ、リモートブランチ、worktree
- CLOSED の PR で、同じ内容が別のマージ済み PR に置き換わっているブランチと worktree
- `main` の祖先になっているローカルのエージェント用ブランチ
- リモートが無く、内容がすでに `main` にあるローカルブランチ
- `git remote show origin` で stale と出た追跡ブランチ（削除コマンドは `git fetch --prune`）

CLOSED で置き換え先が無いブランチは、クローズ済みと書いて削除候補に含める。

## 出力

前回と同じ構成で返す。先頭で、残すものと理由を書く。

1. 残すリモートブランチ（OPEN の PR）
2. `## worktree` — 表（worktree、ブランチ、状態）。未コミットがあるものは、失われるファイルを具体的に書く。変更がある worktree は `git worktree remove` が失敗するので、捨てる場合だけ `--force` と書く
3. worktree の `git worktree remove` コマンド。パスはその時点の絶対パス
4. `## ローカルブランチ` — worktree を外したあとに実行する `git branch -D`。squash merge では `-d` が拒否されるので `-D` を使う
5. `## リモートブランチ` — OPEN を除いた `git push origin --delete`
6. stale な Dependabot 追跡は `git fetch --prune`

削除コマンドはコピーできるコードブロックにする。コマンドは提示するだけにする。
