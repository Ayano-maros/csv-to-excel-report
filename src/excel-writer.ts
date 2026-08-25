import * as XLSX from "xlsx";
import type { Schema, ValidationResult } from "./types";

export function generateReport(
  result: ValidationResult,
  schema: Schema,
  filename: string,
): void {
  const wb = XLSX.utils.book_new();

  const summaryData = [
    ["CSV検証レポート", ""],
    ["", ""],
    ["ファイル名", filename],
    ["スキーマ", schema.name],
    ["総行数", result.totalRows],
    ["正常行数", result.validRows.length],
    ["エラー行数", result.errorRowCount],
    ["警告行数", result.warningRowCount],
    ["エラー件数", result.errors.filter((e) => e.severity === "error").length],
    [
      "警告件数",
      result.errors.filter((e) => e.severity === "warning").length,
    ],
  ];
  const summarySheet = XLSX.utils.aoa_to_sheet(summaryData);
  summarySheet["!cols"] = [{ wch: 20 }, { wch: 40 }];
  XLSX.utils.book_append_sheet(wb, summarySheet, "サマリー");

  if (result.validRows.length > 0) {
    const headers = schema.columns.map((c) => c.label);
    const dataRows = result.validRows.map((row) =>
      schema.columns.map((c) => row[c.name] ?? ""),
    );
    const dataSheet = XLSX.utils.aoa_to_sheet([headers, ...dataRows]);
    dataSheet["!cols"] = headers.map(() => ({ wch: 20 }));
    XLSX.utils.book_append_sheet(wb, dataSheet, "検証済みデータ");
  }

  if (result.errors.length > 0) {
    const errorHeaders = ["行番号", "列名", "値", "内容", "重要度"];
    const errorRows = result.errors.map((e) => [
      e.row === 0 ? "ヘッダ" : e.row,
      e.columnLabel,
      e.value,
      e.message,
      e.severity === "error" ? "エラー" : "警告",
    ]);
    const errorSheet = XLSX.utils.aoa_to_sheet([errorHeaders, ...errorRows]);
    errorSheet["!cols"] = [
      { wch: 10 },
      { wch: 20 },
      { wch: 30 },
      { wch: 50 },
      { wch: 10 },
    ];
    XLSX.utils.book_append_sheet(wb, errorSheet, "エラー詳細");
  }

  const buf = XLSX.write(wb, { bookType: "xlsx", type: "array" });
  const blob = new Blob([buf], {
    type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename.replace(/\.csv$/i, "") + "_検証レポート.xlsx";
  a.click();
  URL.revokeObjectURL(url);
}

export function generateReportBuffer(
  result: ValidationResult,
  schema: Schema,
  filename: string,
): Uint8Array {
  const wb = XLSX.utils.book_new();

  const summaryData = [
    ["CSV検証レポート", ""],
    ["", ""],
    ["ファイル名", filename],
    ["スキーマ", schema.name],
    ["総行数", result.totalRows],
    ["正常行数", result.validRows.length],
    ["エラー行数", result.errorRowCount],
    ["警告行数", result.warningRowCount],
  ];
  const summarySheet = XLSX.utils.aoa_to_sheet(summaryData);
  XLSX.utils.book_append_sheet(wb, summarySheet, "サマリー");

  if (result.validRows.length > 0) {
    const headers = schema.columns.map((c) => c.label);
    const dataRows = result.validRows.map((row) =>
      schema.columns.map((c) => row[c.name] ?? ""),
    );
    const dataSheet = XLSX.utils.aoa_to_sheet([headers, ...dataRows]);
    XLSX.utils.book_append_sheet(wb, dataSheet, "検証済みデータ");
  }

  if (result.errors.length > 0) {
    const errorHeaders = ["行番号", "列名", "値", "内容", "重要度"];
    const errorRows = result.errors.map((e) => [
      e.row === 0 ? "ヘッダ" : e.row,
      e.columnLabel,
      e.value,
      e.message,
      e.severity === "error" ? "エラー" : "警告",
    ]);
    const errorSheet = XLSX.utils.aoa_to_sheet([errorHeaders, ...errorRows]);
    XLSX.utils.book_append_sheet(wb, errorSheet, "エラー詳細");
  }

  return new Uint8Array(XLSX.write(wb, { bookType: "xlsx", type: "array" }));
}
