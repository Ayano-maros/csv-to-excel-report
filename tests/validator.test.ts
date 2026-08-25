import { describe, expect, it } from "vitest";
import { parseCsvString } from "../src/csv-parser";
import { supplierSchema } from "../src/schema";
import { validate } from "../src/validator";

function v(csv: string) {
  return validate(parseCsvString(csv), supplierSchema);
}

describe("validate", () => {
  it("validates normal data without errors", () => {
    const csv = [
      "取引先コード,取引先名,郵便番号,住所,電話番号,メールアドレス,取引開始日,取引金額",
      "A001,株式会社テスト,100-0001,東京都千代田区,03-1234-5678,test@example.com,2024/04/01,1500000",
    ].join("\n");
    const result = v(csv);
    expect(result.errors.filter((e) => e.severity === "error")).toHaveLength(0);
    expect(result.validRows).toHaveLength(1);
    expect(result.totalRows).toBe(1);
  });

  it("catches empty required fields", () => {
    const csv = [
      "取引先コード,取引先名,郵便番号",
      ",株式会社テスト,100-0001",
      "A002,,100-0001",
    ].join("\n");
    const result = v(csv);
    const errors = result.errors.filter((e) => e.severity === "error");
    expect(errors.length).toBeGreaterThanOrEqual(2);
    expect(errors.some((e) => e.column === "partner_code" && e.row === 2)).toBe(
      true,
    );
    expect(errors.some((e) => e.column === "partner_name" && e.row === 3)).toBe(
      true,
    );
  });

  it("catches invalid number fields", () => {
    const csv = [
      "取引先コード,取引先名,取引金額",
      "A001,株式会社テスト,百万円",
    ].join("\n");
    const result = v(csv);
    expect(
      result.errors.some(
        (e) => e.column === "amount" && e.message.includes("数値"),
      ),
    ).toBe(true);
  });

  it("catches invalid date fields", () => {
    const csv = [
      "取引先コード,取引先名,取引開始日",
      "A001,株式会社テスト,2024/13/40",
    ].join("\n");
    const result = v(csv);
    expect(
      result.errors.some((e) => e.column === "start_date"),
    ).toBe(true);
  });

  it("catches invalid email fields", () => {
    const csv = [
      "取引先コード,取引先名,メールアドレス",
      "A001,株式会社テスト,not-an-email",
    ].join("\n");
    const result = v(csv);
    expect(
      result.errors.some(
        (e) => e.column === "email" && e.message.includes("メール"),
      ),
    ).toBe(true);
  });

  it("catches invalid postal code", () => {
    const csv = [
      "取引先コード,取引先名,郵便番号",
      "A001,株式会社テスト,あいう",
    ].join("\n");
    const result = v(csv);
    expect(
      result.errors.some(
        (e) => e.column === "postal_code" && e.message.includes("郵便番号"),
      ),
    ).toBe(true);
  });

  it("catches invalid phone number", () => {
    const csv = [
      "取引先コード,取引先名,電話番号",
      "A001,株式会社テスト,電話未登録",
    ].join("\n");
    const result = v(csv);
    expect(
      result.errors.some(
        (e) => e.column === "phone" && e.message.includes("電話番号"),
      ),
    ).toBe(true);
  });

  it("catches invalid partner code format", () => {
    const csv = [
      "取引先コード,取引先名",
      "A@@3,株式会社テスト",
    ].join("\n");
    const result = v(csv);
    expect(
      result.errors.some(
        (e) => e.column === "partner_code" && e.message.includes("形式"),
      ),
    ).toBe(true);
  });

  it("detects short rows (missing columns)", () => {
    const csv = [
      "取引先コード,取引先名,郵便番号,住所,電話番号,メールアドレス,取引開始日,取引金額",
      "A001,株式会社テスト,100-0001",
    ].join("\n");
    const result = v(csv);
    expect(
      result.errors.some((e) => e.message.includes("列数が不足")),
    ).toBe(true);
  });

  it("handles header-only input", () => {
    const csv = "取引先コード,取引先名";
    const result = v(csv);
    expect(result.totalRows).toBe(0);
    expect(result.validRows).toHaveLength(0);
  });

  it("handles empty input", () => {
    const csv = "";
    const result = v(csv);
    expect(result.errors.some((e) => e.message.includes("ヘッダ"))).toBe(true);
  });

  it("handles columns in different order", () => {
    const csv = [
      "取引先名,取引先コード,取引金額",
      "株式会社テスト,A001,1500000",
    ].join("\n");
    const result = v(csv);
    expect(result.errors.filter((e) => e.severity === "error")).toHaveLength(0);
    expect(result.validRows).toHaveLength(1);
    expect(result.validRows[0]["partner_code"]).toBe("A001");
  });

  it("accepts commas in numeric fields", () => {
    const csv = [
      "取引先コード,取引先名,取引金額",
      "A001,株式会社テスト,1,500,000",
    ].join("\n");
    const result = v(csv);
    expect(result.validRows).toHaveLength(1);
  });

  it("reports all-empty row as error", () => {
    const csv = [
      "取引先コード,取引先名",
      ",,",
    ].join("\n");
    const result = v(csv);
    expect(result.errors.filter((e) => e.severity === "error").length).toBeGreaterThanOrEqual(1);
  });

  it("validates non-existent date (Feb 30)", () => {
    const csv = [
      "取引先コード,取引先名,取引開始日",
      "A001,株式会社テスト,2024/02/30",
    ].join("\n");
    const result = v(csv);
    expect(
      result.errors.some(
        (e) => e.column === "start_date" && e.message.includes("存在しない"),
      ),
    ).toBe(true);
  });
});
