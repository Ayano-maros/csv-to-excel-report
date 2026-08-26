import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { join, basename } from "node:path";
import { marked } from "marked";

const DOCS_DIR = join(import.meta.dirname, "..", "docs");
const OUT_DIR = join(import.meta.dirname, "..", "dist", "docs");

const files = [
  { src: "requirements.md", title: "要件定義書" },
  { src: "design.md", title: "設計書" },
];

function buildHtml(title: string, bodyHtml: string): string {
  return `<!DOCTYPE html>
<html lang="ja">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${title} - CSV検証 &amp; Excelレポート出力ツール</title>
    <link rel="stylesheet" href="../assets/docs.css" />
  </head>
  <body>
    <div class="doc-container">
      <nav class="doc-nav">
        <a href="../index.html">&larr; デモに戻る</a>
        <span class="doc-nav-sep">|</span>
        <a href="requirements.html">要件定義書</a>
        <a href="design.html">設計書</a>
      </nav>
      <article class="doc-body">
        ${bodyHtml}
      </article>
      <footer class="doc-footer">
        <a href="../index.html">&larr; デモに戻る</a>
      </footer>
    </div>
  </body>
</html>`;
}

mkdirSync(OUT_DIR, { recursive: true });

for (const file of files) {
  const md = readFileSync(join(DOCS_DIR, file.src), "utf-8");
  const html = marked.parse(md) as string;
  const outPath = join(OUT_DIR, basename(file.src, ".md") + ".html");
  writeFileSync(outPath, buildHtml(file.title, html), "utf-8");
  console.log(`Generated: ${outPath}`);
}
