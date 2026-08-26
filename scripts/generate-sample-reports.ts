/**
 * サンプルCSVからExcelレポートを生成して out/ に書き出す。
 *
 * ブラウザを開かずに出力物を確認したいとき、およびポートフォリオ用の
 * スクリーンショットを撮るときに使う。
 *
 *   npx vite-node scripts/generate-sample-reports.ts
 */
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { parseCsv } from "../src/csv-parser";
import { generateReportBuffer } from "../src/excel-writer";
import { supplierSchema } from "../src/schema";
import { validate } from "../src/validator";

const SAMPLES = join(import.meta.dirname, "..", "public", "samples");
const OUT = join(import.meta.dirname, "..", "out");

mkdirSync(OUT, { recursive: true });

for (const name of readdirSync(SAMPLES).filter((f) => f.endsWith(".csv"))) {
  const bytes = new Uint8Array(readFileSync(join(SAMPLES, name)));
  const parsed = parseCsv(bytes);
  const result = validate(parsed, supplierSchema);
  const buf = generateReportBuffer(result, supplierSchema, name);
  const out = name.replace(/\.csv$/i, "") + "_検証レポート.xlsx";
  writeFileSync(join(OUT, out), buf);
  const errors = result.errors.filter((e) => e.severity === "error").length;
  const warnings = result.errors.filter((e) => e.severity === "warning").length;
  console.log(
    `${name.padEnd(24)} encoding=${parsed.encoding.padEnd(10)} ` +
      `rows=${result.totalRows} valid=${result.validRows.length} ` +
      `error=${errors} warning=${warnings} -> ${out}`,
  );
}
