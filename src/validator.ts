import type {
  ColumnDef,
  ParseResult,
  Schema,
  ValidationError,
  ValidationResult,
} from "./types";

function normalizeWidth(s: string): string {
  return s.replace(/[！-～]/g, (ch) =>
    String.fromCharCode(ch.charCodeAt(0) - 0xfee0),
  );
}

function validateField(
  value: string,
  col: ColumnDef,
  row: number,
): ValidationError[] {
  const errors: ValidationError[] = [];
  const base = { row, column: col.name, columnLabel: col.label };

  if (value === "") {
    if (col.required) {
      errors.push({
        ...base,
        value,
        message: "必須項目が空です",
        severity: "error",
      });
    }
    return errors;
  }

  if (col.maxLength && value.length > col.maxLength) {
    errors.push({
      ...base,
      value,
      message: `${col.maxLength}文字以内で入力してください（現在${value.length}文字）`,
      severity: "error",
    });
  }

  if (col.pattern && !col.pattern.test(value)) {
    errors.push({
      ...base,
      value,
      message: `形式が不正です（英数字のみ使用可）`,
      severity: "error",
    });
  }

  const normalized = normalizeWidth(value);

  switch (col.type) {
    case "number": {
      const cleaned = normalized.replace(/,/g, "");
      if (!/^-?\d+(\.\d+)?$/.test(cleaned)) {
        errors.push({
          ...base,
          value,
          message: "数値として解釈できません",
          severity: "error",
        });
      }
      break;
    }
    case "date": {
      if (
        !/^\d{4}[/-]\d{1,2}[/-]\d{1,2}$/.test(normalized)
      ) {
        errors.push({
          ...base,
          value,
          message: "日付形式が不正です（YYYY/MM/DD または YYYY-MM-DD）",
          severity: "error",
        });
      } else {
        const parts = normalized.split(/[/-]/);
        const y = parseInt(parts[0], 10);
        const m = parseInt(parts[1], 10);
        const d = parseInt(parts[2], 10);
        const date = new Date(y, m - 1, d);
        if (
          date.getFullYear() !== y ||
          date.getMonth() !== m - 1 ||
          date.getDate() !== d
        ) {
          errors.push({
            ...base,
            value,
            message: "存在しない日付です",
            severity: "error",
          });
        }
      }
      break;
    }
    case "email": {
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalized)) {
        errors.push({
          ...base,
          value,
          message: "メールアドレスの形式が不正です",
          severity: "error",
        });
      }
      break;
    }
    case "postalCode": {
      const cleaned = normalizeWidth(value).replace(/\s/g, "");
      if (!/^\d{3}-?\d{4}$/.test(cleaned)) {
        errors.push({
          ...base,
          value,
          message: "郵便番号の形式が不正です（XXX-XXXX）",
          severity: "error",
        });
      }
      break;
    }
    case "phone": {
      const cleaned = normalizeWidth(value).replace(/[\s　]/g, "");
      if (!/^[\d-]+$/.test(cleaned)) {
        errors.push({
          ...base,
          value,
          message: "電話番号に使用できない文字が含まれています",
          severity: "error",
        });
      }
      break;
    }
  }

  if (value !== normalized && value !== normalizeWidth(value)) {
    errors.push({
      ...base,
      value,
      message: "全角文字が含まれています（半角への変換を推奨）",
      severity: "warning",
    });
  }

  return errors;
}

function matchHeaders(
  csvHeaders: string[],
  schema: Schema,
): Map<number, ColumnDef> {
  const mapping = new Map<number, ColumnDef>();
  for (const col of schema.columns) {
    const idx = csvHeaders.findIndex(
      (h) => h === col.label || h === col.name,
    );
    if (idx >= 0) {
      mapping.set(idx, col);
    }
  }
  return mapping;
}

export function validate(
  parsed: ParseResult,
  schema: Schema,
): ValidationResult {
  const errors: ValidationError[] = [];
  const validRows: Record<string, string>[] = [];

  if (parsed.headers.length === 0) {
    errors.push({
      row: 0,
      column: "-",
      columnLabel: "-",
      value: "",
      message: "ヘッダ行がありません",
      severity: "error",
    });
    return { errors, validRows, totalRows: 0, errorRowCount: 0, warningRowCount: 0 };
  }

  const mapping = matchHeaders(parsed.headers, schema);

  for (const col of schema.columns) {
    if (col.required && ![...mapping.values()].includes(col)) {
      errors.push({
        row: 0,
        column: col.name,
        columnLabel: col.label,
        value: "",
        message: `必須列「${col.label}」がCSVに存在しません`,
        severity: "error",
      });
    }
  }

  const errorRows = new Set<number>();
  const warningRows = new Set<number>();

  for (let r = 0; r < parsed.rows.length; r++) {
    const row = parsed.rows[r];
    const rowNum = r + 2;
    let rowHasError = false;
    const record: Record<string, string> = {};

    if (row.length < parsed.headers.length) {
      errors.push({
        row: rowNum,
        column: "-",
        columnLabel: "-",
        value: `${row.length}列`,
        message: `列数が不足しています（期待: ${parsed.headers.length}列、実際: ${row.length}列）`,
        severity: "error",
      });
      rowHasError = true;
    }

    for (const [colIdx, col] of mapping) {
      const value = colIdx < row.length ? row[colIdx] : "";
      record[col.name] = value;
      const fieldErrors = validateField(value, col, rowNum);
      for (const e of fieldErrors) {
        errors.push(e);
        if (e.severity === "error") {
          rowHasError = true;
          errorRows.add(rowNum);
        } else {
          warningRows.add(rowNum);
        }
      }
    }

    if (!rowHasError) {
      validRows.push(record);
    }
  }

  return {
    errors,
    validRows,
    totalRows: parsed.rows.length,
    errorRowCount: errorRows.size,
    warningRowCount: warningRows.size,
  };
}
