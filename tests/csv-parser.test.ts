import { describe, expect, it } from "vitest";
import { parseCsv, parseCsvString } from "../src/csv-parser";

describe("parseCsvString", () => {
  it("parses a normal CSV", () => {
    const csv = "a,b,c\n1,2,3\n4,5,6";
    const result = parseCsvString(csv);
    expect(result.headers).toEqual(["a", "b", "c"]);
    expect(result.rows).toEqual([
      ["1", "2", "3"],
      ["4", "5", "6"],
    ]);
    expect(result.rowCount).toBe(2);
  });

  it("handles empty input", () => {
    const result = parseCsvString("");
    expect(result.headers).toEqual([]);
    expect(result.rows).toEqual([]);
    expect(result.rowCount).toBe(0);
  });

  it("handles header-only CSV", () => {
    const result = parseCsvString("a,b,c\n");
    expect(result.headers).toEqual(["a", "b", "c"]);
    expect(result.rows).toEqual([]);
    expect(result.rowCount).toBe(0);
  });

  it("handles quoted fields with commas", () => {
    const csv = 'a,b\n"hello, world",test';
    const result = parseCsvString(csv);
    expect(result.rows[0][0]).toBe("hello, world");
  });

  it("handles escaped quotes", () => {
    const csv = 'a,b\n"he said ""hi""",test';
    const result = parseCsvString(csv);
    expect(result.rows[0][0]).toBe('he said "hi"');
  });

  it("trims whitespace from fields", () => {
    const csv = "a , b , c\n 1 , 2 , 3 ";
    const result = parseCsvString(csv);
    expect(result.headers).toEqual(["a", "b", "c"]);
    expect(result.rows[0]).toEqual(["1", "2", "3"]);
  });

  it("handles CRLF line endings", () => {
    const csv = "a,b\r\n1,2\r\n3,4";
    const result = parseCsvString(csv);
    expect(result.rows.length).toBe(2);
  });
});

describe("parseCsv (binary)", () => {
  it("detects UTF-8", () => {
    const text = "名前,値\nテスト,100";
    const bytes = new TextEncoder().encode(text);
    const result = parseCsv(bytes);
    expect(result.encoding).toBe("UTF-8");
    expect(result.headers).toEqual(["名前", "値"]);
  });

  it("detects UTF-8 BOM", () => {
    const text = "名前,値\nテスト,100";
    const encoded = new TextEncoder().encode(text);
    const bom = new Uint8Array([0xef, 0xbb, 0xbf]);
    const bytes = new Uint8Array(bom.length + encoded.length);
    bytes.set(bom);
    bytes.set(encoded, bom.length);
    const result = parseCsv(bytes);
    expect(result.encoding).toBe("UTF-8 (BOM)");
    expect(result.headers).toEqual(["名前", "値"]);
  });

  it("detects Shift_JIS", () => {
    const sjisBytes = new Uint8Array([
      0x83, 0x65, 0x83, 0x58, 0x83, 0x67, 0x0a,
    ]);
    const result = parseCsv(sjisBytes);
    expect(result.encoding).toBe("Shift_JIS");
  });
});
