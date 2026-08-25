import { describe, expect, it } from "vitest";
import * as XLSX from "xlsx";
import { parseCsvString } from "../src/csv-parser";
import { generateReportBuffer } from "../src/excel-writer";
import { supplierSchema } from "../src/schema";
import { validate } from "../src/validator";

describe("generateReportBuffer", () => {
  it("generates a valid XLSX with summary sheet", () => {
    const csv = [
      "取引先コード,取引先名,郵便番号",
      "A001,株式会社テスト,100-0001",
    ].join("\n");
    const parsed = parseCsvString(csv);
    const result = validate(parsed, supplierSchema);
    const buf = generateReportBuffer(result, supplierSchema, "test.csv");

    expect(buf).toBeInstanceOf(Uint8Array);
    expect(buf.length).toBeGreaterThan(0);

    const wb = XLSX.read(buf, { type: "array" });
    expect(wb.SheetNames).toContain("サマリー");
    expect(wb.SheetNames).toContain("検証済みデータ");
  });

  it("includes error sheet when errors exist", () => {
    const csv = [
      "取引先コード,取引先名,取引金額",
      "A001,株式会社テスト,百万円",
    ].join("\n");
    const parsed = parseCsvString(csv);
    const result = validate(parsed, supplierSchema);
    const buf = generateReportBuffer(result, supplierSchema, "test.csv");

    const wb = XLSX.read(buf, { type: "array" });
    expect(wb.SheetNames).toContain("エラー詳細");
  });

  it("omits data sheet when no valid rows", () => {
    const csv = "取引先コード,取引先名";
    const parsed = parseCsvString(csv);
    const result = validate(parsed, supplierSchema);
    const buf = generateReportBuffer(result, supplierSchema, "test.csv");

    const wb = XLSX.read(buf, { type: "array" });
    expect(wb.SheetNames).not.toContain("検証済みデータ");
  });

  it("omits error sheet when no errors", () => {
    const csv = [
      "取引先コード,取引先名,郵便番号",
      "A001,株式会社テスト,100-0001",
    ].join("\n");
    const parsed = parseCsvString(csv);
    const result = validate(parsed, supplierSchema);
    const buf = generateReportBuffer(result, supplierSchema, "test.csv");

    const wb = XLSX.read(buf, { type: "array" });
    expect(wb.SheetNames).not.toContain("エラー詳細");
  });
});
