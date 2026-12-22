// Ghi file Excel (.xlsx) ngay trên trình duyệt, không cần thư viện: xlsx là gói zip chứa các tệp XML.
// Gói zip để dạng "store" (không nén) — file bảng tính của shop nhỏ, Excel / Google Sheets / Numbers đều mở được.

export type XlsxCell = string | number | Date | null | undefined;
// money: 1.234.000 · date: 05/11/2026 · datetime: 05/11/2026 14:30 · number: để nguyên
// text: cả cột là ô chữ (gõ thêm SĐT trong Excel không mất số 0 đầu)
// list: ô có danh sách chọn — tham chiếu vùng ô, vd 'Danh sách'!$A$2:$A$9 (gõ ngoài danh sách thì Excel cảnh báo, vẫn cho giữ)
// align / wrap: căn trái, xuống dòng (chỉ dùng ở trang kiểu sổ — mặc định căn giữa)
// colors: tô màu ô theo giá trị (như màu từng lựa chọn của ô chọn trong Google Sheets) — định dạng có điều kiện, chạy cả Excel lẫn Google Sheets.
// fill / font: màu nền / chữ dạng RRGGBB; prefix: khớp phần đầu (vd "Cọc" cho Cọc 30%, Cọc 50%)
export type XlsxColor = { value: string; fill: string; font?: string; prefix?: boolean };
export type XlsxColumn = { header: string; width?: number; format?: "text" | "number" | "money" | "date" | "datetime"; list?: string; align?: "left"; wrap?: boolean; colors?: XlsxColor[] };
// freeze: số cột / dòng cố định khi cuộn (mặc định dòng tiêu đề) · hidden: trang ẩn (vd chứa danh sách chọn, không có bộ lọc)
// book: kiểu sổ đơn của shop — chữ Times New Roman, tiêu đề hồng đậm, viền mảnh, dòng xen kẽ xám nhạt / trắng, căn giữa, dòng cao;
// minRows: kẻ sẵn ít nhất ngần ấy dòng (ô trống có viền + màu, cho file mẫu). Không có book: tiêu đề nền kem đậm, ô không viền
export type XlsxSheet = { name: string; columns: XlsxColumn[]; rows: XlsxCell[][]; freeze?: { cols?: number; rows?: number }; hidden?: boolean; book?: { minRows?: number } };

// Danh sách chọn áp tới dòng này — dòng thêm mới trong Excel vẫn có danh sách
const LIST_ROWS = 1000;

// Kiểu ô: tạo theo nhu cầu khi ghi, đánh số theo thứ tự trong styles.xml (0 = mặc định)
const FMT = { money: 164, date: 165, datetime: 166, text: 49 } as const;
const FILL = { brand: "FFF6EBDD", pink: "FFEAD1DC", band: "FFF6F8F9", white: "FFFFFFFF" } as const;
type Xf = { fmt?: number; bold?: boolean; serif?: boolean; fill?: keyof typeof FILL; border?: boolean; align?: "left" | "center"; wrap?: boolean };
const FILLS = Object.keys(FILL) as (keyof typeof FILL)[];

function styleBook() {
  const xfs: Xf[] = [{}];
  const keys = new Map<string, number>([[JSON.stringify({}), 0]]);
  const id = (x: Xf) => {
    const key = JSON.stringify(x);
    if (!keys.has(key)) keys.set(key, xfs.push(x) - 1);
    return keys.get(key)!;
  };
  const xml = () =>
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
    `<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">` +
    `<numFmts count="3"><numFmt numFmtId="164" formatCode="#,##0"/><numFmt numFmtId="165" formatCode="dd/mm/yyyy"/><numFmt numFmtId="166" formatCode="dd/mm/yyyy hh:mm"/></numFmts>` +
    `<fonts count="4"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font>` +
    `<font><sz val="11"/><name val="Times New Roman"/></font><font><b/><sz val="11"/><name val="Times New Roman"/></font></fonts>` +
    `<fills count="${FILLS.length + 2}"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill>` +
    FILLS.map((f) => `<fill><patternFill patternType="solid"><fgColor rgb="${FILL[f]}"/><bgColor indexed="64"/></patternFill></fill>`).join("") +
    `</fills><borders count="2"><border><left/><right/><top/><bottom/><diagonal/></border>` +
    `<border><left style="thin"><color auto="1"/></left><right style="thin"><color auto="1"/></right><top style="thin"><color auto="1"/></top><bottom style="thin"><color auto="1"/></bottom><diagonal/></border></borders>` +
    `<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="${xfs.length}">` +
    xfs
      .map((x) => {
        const font = (x.serif ? 2 : 0) + (x.bold ? 1 : 0);
        const fill = x.fill ? FILLS.indexOf(x.fill) + 2 : 0;
        const align = x.align || x.wrap ? `<alignment horizontal="${x.align ?? "general"}" vertical="center"${x.wrap ? ' wrapText="1"' : ""}/>` : "";
        const apply = `${x.fmt ? ' applyNumberFormat="1"' : ""}${font ? ' applyFont="1"' : ""}${fill ? ' applyFill="1"' : ""}${x.border ? ' applyBorder="1"' : ""}${align ? ' applyAlignment="1"' : ""}`;
        return `<xf numFmtId="${x.fmt ?? 0}" fontId="${font}" fillId="${fill}" borderId="${x.border ? 1 : 0}" xfId="0"${apply}${align ? `>${align}</xf>` : "/>"}`;
      })
      .join("") +
    `</cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`;
  // Kiểu của định dạng có điều kiện (màu nền + chữ), đánh số theo thứ tự
  const dxfs: string[] = [];
  const dxf = (c: XlsxColor) => {
    const x = `<dxf>${c.font ? `<font><color rgb="FF${c.font}"/></font>` : ""}<fill><patternFill patternType="solid"><bgColor rgb="FF${c.fill}"/></patternFill></fill></dxf>`;
    return dxfs.includes(x) ? dxfs.indexOf(x) : dxfs.push(x) - 1;
  };
  const full = () => xml().replace("</styleSheet>", `<dxfs count="${dxfs.length}">${dxfs.join("")}</dxfs></styleSheet>`);
  return { id, dxf, xml: full };
}
type Styles = ReturnType<typeof styleBook>;

const esc = (s: string) =>
  s
    // Ký tự điều khiển làm hỏng XML
    // eslint-disable-next-line no-control-regex
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

// A, B, …, Z, AA, AB…
const colName = (i: number): string => (i < 26 ? String.fromCharCode(65 + i) : colName(Math.floor(i / 26) - 1) + String.fromCharCode(65 + (i % 26)));

// Ngày giờ Excel: số ngày kể từ 30/12/1899 theo giờ máy
const serial = (d: Date) => (d.getTime() - d.getTimezoneOffset() * 60_000) / 86_400_000 + 25_569;

// Định dạng số của cột (ngày không ghi định dạng cột thì là ngày giờ) · kiểu sổ: chữ Times New Roman, căn giữa (hoặc trái), xuống dòng
const fmtOf = (col: XlsxColumn, v?: XlsxCell) => (col.format && col.format !== "number" ? FMT[col.format] : v instanceof Date ? FMT.datetime : undefined);
const bookXf = (col: XlsxColumn): Xf => ({ serif: true, align: col.align ?? "center", wrap: col.wrap });

function cellXml(ref: string, v: XlsxCell, s: number) {
  const style = s ? ` s="${s}"` : "";
  if (v === null || v === undefined || v === "" || (v instanceof Date && Number.isNaN(v.getTime())) || (typeof v === "number" && !Number.isFinite(v))) return style ? `<c r="${ref}"${style}/>` : "";
  if (v instanceof Date) return `<c r="${ref}"${style}><v>${serial(v)}</v></c>`;
  if (typeof v === "number") return `<c r="${ref}"${style}><v>${v}</v></c>`;
  return `<c r="${ref}"${style} t="inlineStr"><is><t xml:space="preserve">${esc(v)}</t></is></c>`;
}

function sheetXml(sheet: XlsxSheet, styles: Styles) {
  const last = colName(Math.max(0, sheet.columns.length - 1));
  const { book } = sheet;
  const headStyle = styles.id(book ? { bold: true, serif: true, fill: "pink", border: true, align: "center", wrap: true } : { bold: true, fill: "brand" });
  const head = `<row r="1"${book ? ' ht="29.25" customHeight="1"' : ""}>${sheet.columns.map((c, i) => `<c r="${colName(i)}1" t="inlineStr" s="${headStyle}"><is><t xml:space="preserve">${esc(c.header)}</t></is></c>`).join("")}</row>`;
  const rows = book ? [...sheet.rows, ...Array.from({ length: Math.max(0, (book.minRows ?? 0) - sheet.rows.length) }, (): XlsxCell[] => [])] : sheet.rows;
  const cellStyle = (c: XlsxColumn, v: XlsxCell, r: number) => styles.id(book ? { ...bookXf(c), fmt: fmtOf(c, v), border: true, fill: r % 2 ? "band" : "white" } : { fmt: fmtOf(c, v) });
  const body = rows.map((row, r) => `<row r="${r + 2}">${sheet.columns.map((c, i) => cellXml(`${colName(i)}${r + 2}`, row[i], cellStyle(c, row[i], r))).join("")}</row>`).join("");
  // Kiểu mặc định của cột: ô gõ thêm trong Excel (ngoài các dòng đã kẻ) vẫn đúng chữ / căn lề / định dạng
  const colStyle = (c: XlsxColumn) => styles.id(book ? { ...bookXf(c), fmt: fmtOf(c) } : { fmt: fmtOf(c) });
  const cols = sheet.columns
    .map((c, i) => {
      const s = colStyle(c);
      return `<col min="${i + 1}" max="${i + 1}" width="${c.width ?? Math.max(10, c.header.length + 2)}" customWidth="1"${s ? ` style="${s}"` : ""}/>`;
    })
    .join("");
  const { cols: fc = 0, rows: fr = 1 } = sheet.freeze ?? {};
  const top = `${colName(fc)}${fr + 1}`;
  const pane =
    sheet.hidden || (!fc && !fr)
      ? ""
      : `<pane${fc ? ` xSplit="${fc}"` : ""}${fr ? ` ySplit="${fr}"` : ""} topLeftCell="${top}" activePane="${fc && fr ? "bottomRight" : fr ? "bottomLeft" : "topRight"}" state="frozen"/>`;
  // Màu theo giá trị ô: cùng vùng với danh sách chọn
  let priority = 0;
  const colors = sheet.columns
    .map((c, i) => {
      if (!c.colors?.length) return "";
      const col = colName(i);
      const rules = c.colors.map((k) => {
        const text = esc(k.value);
        const quoted = `"${text.replace(/"/g, '""')}"`;
        return k.prefix
          ? `<cfRule type="beginsWith" dxfId="${styles.dxf(k)}" priority="${++priority}" operator="beginsWith" text="${text}"><formula>LEFT(${col}2,LEN(${quoted}))=${quoted}</formula></cfRule>`
          : `<cfRule type="cellIs" dxfId="${styles.dxf(k)}" priority="${++priority}" operator="equal"><formula>${quoted}</formula></cfRule>`;
      });
      return `<conditionalFormatting sqref="${col}2:${col}${Math.max(LIST_ROWS, rows.length + 1)}">${rules.join("")}</conditionalFormatting>`;
    })
    .join("");
  const lists = sheet.columns
    .map((c, i) =>
      c.list
        ? `<dataValidation type="list" allowBlank="1" showErrorMessage="1" errorStyle="warning" errorTitle="Ngoài danh sách" error="Giá trị không có trong danh sách — vẫn giữ?" sqref="${colName(i)}2:${colName(i)}${Math.max(LIST_ROWS, rows.length + 1)}"><formula1>${esc(c.list)}</formula1></dataValidation>`
        : "",
    )
    .filter(Boolean);
  return (
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
    `<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">` +
    // Cố định dòng tiêu đề (và các cột đầu nếu có) khi cuộn
    `<sheetViews><sheetView workbookViewId="0">${pane}</sheetView></sheetViews>` +
    (book ? `<sheetFormatPr defaultRowHeight="25.5" customHeight="1"/>` : "") +
    `<cols>${cols}</cols><sheetData>${head}${body}</sheetData>` +
    (sheet.hidden ? "" : `<autoFilter ref="A1:${last}${rows.length + 1}"/>`) +
    colors +
    (lists.length ? `<dataValidations count="${lists.length}">${lists.join("")}</dataValidations>` : "") +
    `</worksheet>`
  );
}

// Tên trang tính: tối đa 31 ký tự, không có []:*?/\
const sheetName = (s: string) => s.replace(/[[\]:*?/\\]/g, " ").slice(0, 31) || "Sheet";

function workbookFiles(sheets: XlsxSheet[]): [string, string][] {
  const names = sheets.map((s) => sheetName(s.name));
  const styles = styleBook();
  const sheetFiles = sheets.map((s, i): [string, string] => [`xl/worksheets/sheet${i + 1}.xml`, sheetXml(s, styles)]);
  const range = (s: XlsxSheet) => `$A$1:$${colName(Math.max(0, s.columns.length - 1))}$${s.rows.length + 1}`;
  return [
    [
      "[Content_Types].xml",
      `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">` +
        `<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>` +
        `<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>` +
        `<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>` +
        sheets.map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join("") +
        `</Types>`,
    ],
    [
      "_rels/.rels",
      `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">` +
        `<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>`,
    ],
    [
      "xl/workbook.xml",
      `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>` +
        names.map((n, i) => `<sheet name="${esc(n)}" sheetId="${i + 1}"${sheets[i].hidden ? ' state="hidden"' : ""} r:id="rId${i + 1}"/>`).join("") +
        `</sheets><definedNames>` +
        sheets.map((s, i) => (s.hidden ? "" : `<definedName name="_xlnm._FilterDatabase" localSheetId="${i}" hidden="1">'${esc(names[i].replace(/'/g, "''"))}'!${range(s)}</definedName>`)).join("") +
        `</definedNames></workbook>`,
    ],
    [
      "xl/_rels/workbook.xml.rels",
      `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">` +
        sheets.map((_, i) => `<Relationship Id="rId${i + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join("") +
        `<Relationship Id="rId${sheets.length + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`,
    ],
    ["xl/styles.xml", styles.xml()],
    ...sheetFiles,
  ];
}

// ---- Zip (store) ----

const CRC_TABLE = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
const crc32 = (data: Uint8Array) => {
  let c = 0xffffffff;
  for (const b of data) c = CRC_TABLE[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
};

function zip(files: [string, string][]) {
  const enc = new TextEncoder();
  const parts: Uint8Array[] = [];
  const central: Uint8Array[] = [];
  let offset = 0;
  // Giờ DOS cố định 01/01/2020 00:00 — Excel không dùng
  const time = 0;
  const date = ((2020 - 1980) << 9) | (1 << 5) | 1;
  for (const [name, text] of files) {
    const nameBytes = enc.encode(name);
    const data = enc.encode(text);
    const crc = crc32(data);
    const local = new DataView(new ArrayBuffer(30));
    local.setUint32(0, 0x04034b50, true);
    local.setUint16(4, 20, true);
    local.setUint16(6, 0x0800, true); // tên file UTF-8
    local.setUint16(8, 0, true); // store
    local.setUint16(10, time, true);
    local.setUint16(12, date, true);
    local.setUint32(14, crc, true);
    local.setUint32(18, data.length, true);
    local.setUint32(22, data.length, true);
    local.setUint16(26, nameBytes.length, true);
    local.setUint16(28, 0, true);
    parts.push(new Uint8Array(local.buffer), nameBytes, data);

    const dir = new DataView(new ArrayBuffer(46));
    dir.setUint32(0, 0x02014b50, true);
    dir.setUint16(4, 20, true);
    dir.setUint16(6, 20, true);
    dir.setUint16(8, 0x0800, true);
    dir.setUint16(10, 0, true);
    dir.setUint16(12, time, true);
    dir.setUint16(14, date, true);
    dir.setUint32(16, crc, true);
    dir.setUint32(20, data.length, true);
    dir.setUint32(24, data.length, true);
    dir.setUint16(28, nameBytes.length, true);
    dir.setUint32(42, offset, true);
    central.push(new Uint8Array(dir.buffer), nameBytes);
    offset += 30 + nameBytes.length + data.length;
  }
  const size = central.reduce((s, p) => s + p.length, 0);
  const end = new DataView(new ArrayBuffer(22));
  end.setUint32(0, 0x06054b50, true);
  end.setUint16(8, files.length, true);
  end.setUint16(10, files.length, true);
  end.setUint32(12, size, true);
  end.setUint32(16, offset, true);
  return new Blob([...parts, ...central, new Uint8Array(end.buffer)] as BlobPart[], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
}

export const xlsxBlob = (sheets: XlsxSheet[]) => zip(workbookFiles(sheets));

// Tải file về máy. filename không cần đuôi .xlsx
export function downloadXlsx(filename: string, sheets: XlsxSheet[]) {
  const url = URL.createObjectURL(xlsxBlob(sheets));
  const a = document.createElement("a");
  a.href = url;
  a.download = filename.endsWith(".xlsx") ? filename : `${filename}.xlsx`;
  a.click();
  // Để trình duyệt kịp bắt đầu tải rồi mới thu hồi
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
