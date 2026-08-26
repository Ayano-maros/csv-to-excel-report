import { parseCsv } from "./csv-parser";
import { generateReport } from "./excel-writer";
import { supplierSchema } from "./schema";
import "./style.css";
import { validate } from "./validator";

const dropZone = document.getElementById("drop-zone")!;
const fileInput = document.getElementById("file-input") as HTMLInputElement;
const resultSection = document.getElementById("result-section")!;

dropZone.addEventListener("click", () => fileInput.click());

dropZone.addEventListener("dragover", (e) => {
  e.preventDefault();
  dropZone.classList.add("dragover");
});

dropZone.addEventListener("dragleave", () => {
  dropZone.classList.remove("dragover");
});

dropZone.addEventListener("drop", (e) => {
  e.preventDefault();
  dropZone.classList.remove("dragover");
  const file = e.dataTransfer?.files[0];
  if (file) processFile(file);
});

fileInput.addEventListener("change", () => {
  const file = fileInput.files?.[0];
  if (file) processFile(file);
});

// サンプルCSVの「試す」ボタン。public/samples を相対パスで取得する
// （vite の base が "./" のため、GitHub Pages のサブパス配信でもそのまま解決される）
document.querySelectorAll<HTMLButtonElement>("[data-sample]").forEach((btn) => {
  btn.addEventListener("click", async () => {
    const name = btn.dataset.sample;
    if (!name) return;
    const label = btn.textContent;
    btn.disabled = true;
    btn.textContent = "読込中…";
    try {
      const res = await fetch(`samples/${name}`);
      if (!res.ok) throw new Error(String(res.status));
      const blob = await res.blob();
      await processFile(new File([blob], name));
      resultSection.scrollIntoView({ behavior: "smooth", block: "start" });
    } catch {
      window.alert(`サンプルの読み込みに失敗しました: ${name}`);
    } finally {
      btn.disabled = false;
      btn.textContent = label;
    }
  });
});

let lastResult: ReturnType<typeof validate> | null = null;
let lastFilename = "";

async function processFile(file: File) {
  const bytes = new Uint8Array(await file.arrayBuffer());
  const parsed = parseCsv(bytes);
  const result = validate(parsed, supplierSchema);
  lastResult = result;
  lastFilename = file.name;
  renderResult(result, parsed.encoding, file.name);
}

function renderResult(
  result: ReturnType<typeof validate>,
  encoding: string,
  filename: string,
) {
  const errorCount = result.errors.filter((e) => e.severity === "error").length;
  const warningCount = result.errors.filter(
    (e) => e.severity === "warning",
  ).length;

  resultSection.innerHTML = `
    <div class="card">
      <h2>検証結果</h2>
      <p class="meta">
        ファイル: ${escapeHtml(filename)} /
        文字コード: ${escapeHtml(encoding)} /
        スキーマ: ${escapeHtml(supplierSchema.name)}
        <span class="badge badge-safe">データ非送信</span>
      </p>
      <div class="summary-grid">
        <div class="summary-item total">
          <span class="label">総行数</span>
          <span class="value">${result.totalRows}</span>
        </div>
        <div class="summary-item valid">
          <span class="label">正常行数</span>
          <span class="value">${result.validRows.length}</span>
        </div>
        <div class="summary-item errors">
          <span class="label">エラー</span>
          <span class="value">${errorCount}</span>
        </div>
        <div class="summary-item warnings">
          <span class="label">警告</span>
          <span class="value">${warningCount}</span>
        </div>
      </div>
      ${renderErrors(result.errors)}
      <div class="actions">
        <button class="btn btn-primary" id="download-btn" ${result.totalRows === 0 ? "disabled" : ""}>
          Excelレポートをダウンロード
        </button>
        <button class="btn btn-secondary" id="reset-btn">
          別のファイルを検証
        </button>
      </div>
    </div>
  `;

  document.getElementById("download-btn")?.addEventListener("click", () => {
    if (lastResult) {
      generateReport(lastResult, supplierSchema, lastFilename);
    }
  });

  document.getElementById("reset-btn")?.addEventListener("click", () => {
    resultSection.innerHTML = "";
    fileInput.value = "";
    lastResult = null;
    lastFilename = "";
  });
}

function renderErrors(
  errors: ReturnType<typeof validate>["errors"],
): string {
  if (errors.length === 0) {
    return '<p style="color: var(--color-success); font-weight: 600; margin-top: 8px;">すべての行が正常です。</p>';
  }
  const rows = errors
    .map(
      (e) => `
    <tr>
      <td>${e.row === 0 ? "ヘッダ" : e.row}</td>
      <td>${escapeHtml(e.columnLabel)}</td>
      <td>${escapeHtml(e.value || "(空)")}</td>
      <td>${escapeHtml(e.message)}</td>
      <td class="severity-${e.severity}">${e.severity === "error" ? "エラー" : "警告"}</td>
    </tr>`,
    )
    .join("");

  return `
    <div class="error-list-wrap">
      <table class="error-table">
        <thead>
          <tr>
            <th>行</th>
            <th>列</th>
            <th>値</th>
            <th>内容</th>
            <th>重要度</th>
          </tr>
        </thead>
        <tbody>${rows}</tbody>
      </table>
    </div>`;
}

function escapeHtml(s: string): string {
  const div = document.createElement("div");
  div.textContent = s;
  return div.innerHTML;
}
