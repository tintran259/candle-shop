// Đọc file Excel (.xlsx) ngay trên trình duyệt, không cần thư viện: xlsx là gói zip chứa các tệp XML.
// Excel lưu dạng nén deflate — giải nén bằng DecompressionStream có sẵn trong trình duyệt (và Node 18+ cho test).
// Chỉ lấy giá trị ô (chữ / số; ngày là số ngày Excel), không lấy công thức hay định dạng.

export type XlsxValue = string | number;
export type XlsxReadSheet = { name: string; hidden: boolean; rows: (XlsxValue | undefined)[][] };

async function inflate(data: Uint8Array) {
  const stream = new Blob([data as BlobPart]).stream().pipeThrough(new DecompressionStream("deflate-raw"));
  return new Uint8Array(await new Response(stream).arrayBuffer());
}

// Đọc mục lục cuối file zip (central directory) — đúng cả khi phần đầu mỗi tệp không ghi cỡ (data descriptor)
async function unzip(buf: ArrayBuffer) {
  const view = new DataView(buf);
  const bytes = new Uint8Array(buf);
  let end = -1;
  for (let i = buf.byteLength - 22; i >= Math.max(0, buf.byteLength - 65_557); i--)
    if (view.getUint32(i, true) === 0x06054b50) {
      end = i;
      break;
    }
  if (end < 0) throw new Error("Không phải file Excel (.xlsx).");
  const count = view.getUint16(end + 10, true);
  let p = view.getUint32(end + 16, true);
  const dec = new TextDecoder();
  const files = new Map<string, string>();
  for (let k = 0; k < count; k++) {
    if (view.getUint32(p, true) !== 0x02014b50) throw new Error("File Excel bị hỏng.");
    const method = view.getUint16(p + 10, true);
    const size = view.getUint32(p + 20, true);
    const nameLen = view.getUint16(p + 28, true);
    const skip = nameLen + view.getUint16(p + 30, true) + view.getUint16(p + 32, true);
    const local = view.getUint32(p + 42, true);
    const name = dec.decode(bytes.subarray(p + 46, p + 46 + nameLen));
    p += 46 + skip;
    if (!name.endsWith(".xml") && !name.endsWith(".rels")) continue;
    const start = local + 30 + view.getUint16(local + 26, true) + view.getUint16(local + 28, true);
    const raw = bytes.subarray(start, start + size);
    if (method !== 0 && method !== 8) throw new Error("File Excel nén kiểu lạ — mở bằng Excel rồi lưu lại.");
    files.set(name, dec.decode(method === 8 ? await inflate(raw) : raw));
  }
  return files;
}

const unescape = (s: string) =>
  s
    .replace(/&#x([0-9a-f]+);/gi, (_, h: string) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, d: string) => String.fromCodePoint(Number(d)))
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&amp;/g, "&");
const attr = (tag: string, name: string) => tag.match(new RegExp(`\\b${name}="([^"]*)"`))?.[1];
// Chữ trong ô / chuỗi dùng chung: ghép mọi <t> (chữ nhiều định dạng tách thành nhiều đoạn), bỏ phiên âm <rPh>
const texts = (xml: string) => [...xml.replace(/<rPh\b[\s\S]*?<\/rPh>/g, "").matchAll(/<t(?:\s[^>]*)?>([\s\S]*?)<\/t>/g)].map((m) => unescape(m[1])).join("");
// A → 0, Z → 25, AA → 26
const colIndex = (ref: string) => [...ref.replace(/\d+/g, "")].reduce((n, ch) => n * 26 + ch.charCodeAt(0) - 64, 0) - 1;
// Đường dẫn trong rels: tương đối với xl/ hoặc tuyệt đối từ gốc
const resolve = (target: string) => (target.startsWith("/") ? target.slice(1) : `xl/${target.replace(/^\.\//, "")}`);

function readSheet(xml: string, shared: string[]) {
  const rows: (XlsxValue | undefined)[][] = [];
  for (const r of xml.matchAll(/<row\b([^>]*?)(?:\/>|>([\s\S]*?)<\/row>)/g)) {
    const index = Number(attr(r[1], "r") ?? rows.length + 1) - 1;
    const cells: (XlsxValue | undefined)[] = [];
    for (const c of (r[2] ?? "").matchAll(/<c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)) {
      const ref = attr(c[1], "r");
      const col = ref ? colIndex(ref) : cells.length;
      const type = attr(c[1], "t");
      const body = c[2] ?? "";
      const v = body.match(/<v>([\s\S]*?)<\/v>/)?.[1];
      let value: XlsxValue | undefined;
      if (type === "s") value = v === undefined ? undefined : shared[Number(v)];
      else if (type === "inlineStr") value = texts(body);
      else if (type === "str" || type === "e") value = v === undefined ? undefined : unescape(v);
      else if (type === "b") value = v === "1" ? "TRUE" : "FALSE";
      else value = v === undefined || v === "" ? undefined : Number(v);
      if (value !== undefined && value !== "") cells[col] = value;
    }
    rows[index] = cells;
  }
  return Array.from(rows, (r) => r ?? []);
}

// Mọi trang tính theo thứ tự trong file (kèm trang ẩn)
export async function readXlsx(buf: ArrayBuffer): Promise<XlsxReadSheet[]> {
  const files = await unzip(buf);
  const workbook = files.get("xl/workbook.xml");
  if (!workbook) throw new Error("Không phải file Excel (.xlsx).");
  const rels = new Map([...(files.get("xl/_rels/workbook.xml.rels") ?? "").matchAll(/<Relationship\b([^>]*)\/?>/g)].map((m) => [attr(m[1], "Id"), attr(m[1], "Target") ?? ""]));
  const shared = [...(files.get("xl/sharedStrings.xml") ?? "").matchAll(/<si>([\s\S]*?)<\/si>/g)].map((m) => texts(m[1]));
  return [...workbook.matchAll(/<sheet\b([^>]*)\/?>/g)].map((m) => {
    const target = rels.get(attr(m[1], "r:id"));
    return { name: unescape(attr(m[1], "name") ?? ""), hidden: !!attr(m[1], "state")?.includes("hidden"), rows: target ? readSheet(files.get(resolve(target)) ?? "", shared) : [] };
  });
}

// Số ngày Excel → YYYY-MM-DD (ngày Excel không có múi giờ)
export const excelDate = (serial: number) => new Date(Math.round((serial - 25_569) * 86_400_000)).toISOString().slice(0, 10);
