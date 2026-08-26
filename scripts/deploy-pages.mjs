/**
 * dist/ の内容を gh-pages ブランチへ配信する。
 *
 *   npm run deploy      # ビルドしてから配信
 *
 * GitHub Actions を使わない理由: このリポジトリを操作する OAuth トークンに
 * workflow スコープが無く、ワークフローファイルを push できないため。
 *
 * 一時ワークツリーで gh-pages を checkout し、追跡ファイルを git rm で
 * 入れ替えてから commit / push する。`rm -rf` と force push は使わない。
 */
import { execFileSync } from "node:child_process";
import { cpSync, existsSync, mkdtempSync, readdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

const ROOT = resolve(import.meta.dirname, "..");
const DIST = join(ROOT, "dist");
const BRANCH = "gh-pages";
const REMOTE = "origin";

const message = process.argv.slice(2).join(" ") || "Deploy: dist を配信";

/** git を同期実行して stdout を返す。cwd 既定はリポジトリルート。 */
function git(args, cwd = ROOT) {
  try {
    return execFileSync("git", args, { cwd, encoding: "utf8" }).trim();
  } catch (err) {
    const detail = String(err.stderr || err.stdout || err.message).trim();
    throw new Error(`git ${args.join(" ")} が失敗しました\n${detail}`);
  }
}

function remoteHasBranch() {
  return git(["ls-remote", "--heads", REMOTE, BRANCH]).length > 0;
}

if (!existsSync(DIST) || readdirSync(DIST).length === 0) {
  console.error("dist/ が空です。先に `npm run build` を実行してください。");
  process.exit(1);
}

git(["fetch", "--quiet", REMOTE]);

const worktree = mkdtempSync(join(tmpdir(), "ghpages-"));
let added = false;

try {
  if (remoteHasBranch()) {
    // リモートの gh-pages を起点にする（ローカルの古いブランチに引きずられない）
    git(["worktree", "add", "--detach", worktree, `${REMOTE}/${BRANCH}`]);
    git(["switch", "-C", BRANCH, `${REMOTE}/${BRANCH}`], worktree);
  } else {
    git(["worktree", "add", "--detach", worktree]);
    git(["switch", "--orphan", BRANCH], worktree);
  }
  added = true;

  // 追跡ファイルを一旦すべて外す。消えたアセットが残り続けるのを防ぐ
  try {
    git(["rm", "-rq", "."], worktree);
  } catch {
    // 空ブランチのときは対象が無く失敗する。無視してよい
  }

  cpSync(DIST, worktree, { recursive: true });
  git(["add", "-A"], worktree);

  const staged = git(["diff", "--cached", "--name-only"], worktree);
  if (!staged) {
    console.log("配信済みの内容と同じでした。何もしません。");
  } else {
    git(["commit", "-q", "-m", message], worktree);
    git(["push", "-q", REMOTE, BRANCH], worktree);
    console.log(`配信しました: ${staged.split("\n").length} ファイル`);
    console.log("反映まで数十秒かかります。");
  }
} catch (err) {
  console.error(err.message);
  if (err.message.includes("is already used by worktree")) {
    console.error(
      "\n別のワークツリーが gh-pages を使用中です。" +
        "`git worktree list` で確認し、`git worktree remove --force <path>` で外してください。",
    );
  }
  process.exitCode = 1;
} finally {
  if (added) {
    try {
      git(["worktree", "remove", "--force", worktree]);
    } catch {
      console.warn(`一時ワークツリーが残りました: ${worktree}`);
      console.warn("`git worktree prune` のうえ手動で削除してください。");
    }
  }
}
