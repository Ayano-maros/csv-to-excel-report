import type { ParseResult } from "./types";

const BOM_UTF8 = new Uint8Array([0xef, 0xbb, 0xbf]);

function hasBom(bytes: Uint8Array): boolean {
  return (
    bytes.length >= 3 &&
    bytes[0] === BOM_UTF8[0] &&
    bytes[1] === BOM_UTF8[1] &&
    bytes[2] === BOM_UTF8[2]
  );
}

function isValidUtf8(bytes: Uint8Array): boolean {
  let i = 0;
  while (i < bytes.length) {
    const b = bytes[i];
    if (b <= 0x7f) {
      i++;
    } else if (b >= 0xc2 && b <= 0xdf) {
      if (i + 1 >= bytes.length || (bytes[i + 1] & 0xc0) !== 0x80) return false;
      i += 2;
    } else if (b >= 0xe0 && b <= 0xef) {
      if (
        i + 2 >= bytes.length ||
        (bytes[i + 1] & 0xc0) !== 0x80 ||
        (bytes[i + 2] & 0xc0) !== 0x80
      )
        return false;
      if (b === 0xe0 && bytes[i + 1] < 0xa0) return false;
      i += 3;
    } else if (b >= 0xf0 && b <= 0xf4) {
      if (
        i + 3 >= bytes.length ||
        (bytes[i + 1] & 0xc0) !== 0x80 ||
        (bytes[i + 2] & 0xc0) !== 0x80 ||
        (bytes[i + 3] & 0xc0) !== 0x80
      )
        return false;
      i += 4;
    } else {
      return false;
    }
  }
  return true;
}

function detectEncoding(bytes: Uint8Array): string {
  if (hasBom(bytes)) return "UTF-8 (BOM)";
  if (isValidUtf8(bytes)) return "UTF-8";
  return "Shift_JIS";
}

function decodeBytes(bytes: Uint8Array, encoding: string): string {
  if (encoding === "UTF-8 (BOM)") {
    return new TextDecoder("utf-8").decode(bytes.slice(3));
  }
  if (encoding === "UTF-8") {
    return new TextDecoder("utf-8").decode(bytes);
  }
  return new TextDecoder("shift_jis").decode(bytes);
}

function splitCsvLine(line: string): string[] {
  const fields: string[] = [];
  let current = "";
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (inQuotes) {
      if (ch === '"') {
        if (i + 1 < line.length && line[i + 1] === '"') {
          current += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        current += ch;
      }
    } else {
      if (ch === '"') {
        inQuotes = true;
      } else if (ch === ",") {
        fields.push(current.trim());
        current = "";
      } else {
        current += ch;
      }
    }
  }
  fields.push(current.trim());
  return fields;
}

export function parseCsv(bytes: Uint8Array): ParseResult {
  const encoding = detectEncoding(bytes);
  const text = decodeBytes(bytes, encoding);
  const lines = text.split(/\r?\n/).filter((line) => line.trim() !== "");

  if (lines.length === 0) {
    return { headers: [], rows: [], encoding, rowCount: 0 };
  }

  const headers = splitCsvLine(lines[0]);
  const rows = lines.slice(1).map(splitCsvLine);

  return { headers, rows, encoding, rowCount: rows.length };
}

export function parseCsvString(text: string): ParseResult {
  const lines = text.split(/\r?\n/).filter((line) => line.trim() !== "");
  if (lines.length === 0) {
    return { headers: [], rows: [], encoding: "string", rowCount: 0 };
  }
  const headers = splitCsvLine(lines[0]);
  const rows = lines.slice(1).map(splitCsvLine);
  return { headers, rows, encoding: "string", rowCount: rows.length };
}
