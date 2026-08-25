export interface ColumnDef {
  name: string;
  label: string;
  required: boolean;
  type: "text" | "number" | "date" | "email" | "postalCode" | "phone";
  maxLength?: number;
  pattern?: RegExp;
}

export interface ValidationError {
  row: number;
  column: string;
  columnLabel: string;
  value: string;
  message: string;
  severity: "error" | "warning";
}

export interface ParseResult {
  headers: string[];
  rows: string[][];
  encoding: string;
  rowCount: number;
}

export interface ValidationResult {
  errors: ValidationError[];
  validRows: Record<string, string>[];
  totalRows: number;
  errorRowCount: number;
  warningRowCount: number;
}

export interface Schema {
  name: string;
  columns: ColumnDef[];
}
