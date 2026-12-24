// Nhập đơn từ Excel: đọc file .xlsx (không nén / nén deflate như Excel lưu), tách đơn theo dòng, khớp sản phẩm, chia Tổng bill,
// đổi chữ trạng thái / thanh toán, báo lỗi từng đơn, bước chuyển tiến (docs/pages/orders.md#nhập-excel)
import { expect, test } from "@playwright/test";
import { crc32, deflateRawSync } from "node:zlib";
import { ordersSheets } from "@/lib/orders/export";
import { dateOf, parseOrderSheet, phoneOf, planOf, priceLines, productParts, statusOfText, stepsTo, type ImportContext } from "@/lib/orders/import";
import type { Order } from "@/lib/orders/types";
import type { Product } from "@/lib/products/types";
import type { Carrier } from "@/lib/settings/types";
import { xlsxBlob } from "@/lib/xlsx";
import { readXlsx, type XlsxReadSheet } from "@/lib/xlsx-read";

const product = (id: string, name: string, price: number, salePrice?: number) => ({ id, name, price, salePrice, images: [`${id}.jpg`] }) as unknown as Product;
const PRODUCTS = [product("tree", "Christmas Tree", 170_000), product("egg", "Santa Egg", 120_000, 100_000), product("mix", "Cam, Quế", 90_000)];
const CARRIERS: Carrier[] = [
  { id: "self", name: "Shop tự giao", requireCode: false, enabled: true },
  { id: "ghn", name: "Giao Hàng Nhanh", requireCode: true, enabled: true },
];
const EXISTING = { id: "o1", code: "SC261201001", status: "producing", paymentPlan: "full", customer: { name: "Cũ", phone: "0900000000", email: "" } } as unknown as Order;
const ctx: ImportContext = { products: PRODUCTS, carriers: CARRIERS, orders: [EXISTING], depositPercent: 50, today: "2026-12-22" };

// Sổ đơn cũ (chưa có cột PHÍ SHIP, ĐÃ THU) vẫn nhập được
const HEAD = [
  "STT",
  "TÊN KHÁCH HÀNG",
  "SĐT",
  "ĐỊA CHỈ",
  "MẪU SẢN PHẨM",
  "MÙI HƯƠNG",
  "SỐ LƯỢNG",
  "NGÀY GIAO",
  "TỔNG BILL",
  "THANH TOÁN",
  "TRẠNG THÁI ĐƠN",
  "HÌNH THỨC GIAO",
  "TRẠNG THÁI CHUYỂN QUỸ",
  "MÃ ĐƠN",
];
const sheet = (rows: (string | number | undefined)[][]): XlsxReadSheet => ({ name: "Thông tin", hidden: false, rows: [HEAD, ...rows] });

// Gói zip nén deflate (như Excel lưu) — tự dựng để thử nhánh giải nén
function deflateZip(files: Record<string, string>) {
  const enc = new TextEncoder();
  const locals: Buffer[] = [];
  const centrals: Buffer[] = [];
  let offset = 0;
  for (const [name, content] of Object.entries(files)) {
    const raw = enc.encode(content);
    const data = deflateRawSync(raw);
    const n = Buffer.from(name);
    const head = Buffer.alloc(30);
    head.writeUInt32LE(0x04034b50, 0);
    head.writeUInt16LE(20, 4);
    head.writeUInt16LE(8, 8);
    head.writeUInt32LE(crc32(raw), 14);
    head.writeUInt32LE(data.length, 18);
    head.writeUInt32LE(raw.length, 22);
    head.writeUInt16LE(n.length, 26);
    const cen = Buffer.alloc(46);
    cen.writeUInt32LE(0x02014b50, 0);
    cen.writeUInt16LE(20, 4);
    cen.writeUInt16LE(20, 6);
    cen.writeUInt16LE(8, 10);
    cen.writeUInt32LE(crc32(raw), 16);
    cen.writeUInt32LE(data.length, 20);
    cen.writeUInt32LE(raw.length, 24);
    cen.writeUInt16LE(n.length, 28);
    cen.writeUInt32LE(offset, 42);
    locals.push(head, n, data);
    centrals.push(cen, n);
    offset += 30 + n.length + data.length;
  }
  const dir = Buffer.concat(centrals);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0);
  end.writeUInt16LE(centrals.length / 2, 8);
  end.writeUInt16LE(centrals.length / 2, 10);
  end.writeUInt32LE(dir.length, 12);
  end.writeUInt32LE(offset, 16);
  const buf = Buffer.concat([...locals, dir, end]);
  return buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.length) as ArrayBuffer;
}

test.describe("Nhập Excel đơn hàng", () => {
  test("đọc file: file mẫu của BO (không nén) và file Excel nén deflate — chuỗi dùng chung, số, ô trống, trang ẩn", async () => {
    const lists = { products: ["Christmas Tree"], scents: ["Ngọt"], carriers: ["Shop tự giao"], depositPercent: 50 };
    const [main, list] = await readXlsx(await xlsxBlob(ordersSheets([], new Map(), lists)).arrayBuffer());
    expect(main).toMatchObject({ name: "Thông tin", hidden: false });
    // File mẫu: tiêu đề + 50 dòng kẻ sẵn (ô trống có viền / màu, không có giá trị)
    expect(main.rows[0]).toEqual([...HEAD.slice(0, 9), "PHÍ SHIP", "HÌNH THỨC THANH TOÁN", ...HEAD.slice(10, 13), "ĐÃ THU", "MÃ ĐƠN"]);
    expect(main.rows).toHaveLength(51);
    expect(main.rows.slice(1).every((r) => !r.length)).toBe(true);
    expect(list).toMatchObject({ name: "Danh sách", hidden: true });

    const buf = deflateZip({
      "xl/workbook.xml": '<workbook xmlns:r="r"><sheets><sheet name="Thông tin" sheetId="1" r:id="rId1"/></sheets></workbook>',
      "xl/_rels/workbook.xml.rels": '<Relationships><Relationship Id="rId1" Target="worksheets/sheet1.xml"/></Relationships>',
      "xl/sharedStrings.xml": "<sst><si><t>Thanh Tâm</t></si><si><r><t>Christmas </t></r><r><t>Tree</t></r></si></sst>",
      "xl/worksheets/sheet1.xml":
        '<worksheet><sheetData><row r="1"><c r="B1" t="s"><v>0</v></c><c r="C1"><v>363480361</v></c></row><row r="3"><c r="E3" t="s"><v>1</v></c><c r="H3"><v>46376</v></c></row></sheetData></worksheet>',
    });
    const [s] = await readXlsx(buf);
    expect(s.rows[0]).toEqual([undefined, "Thanh Tâm", 363480361]);
    expect(s.rows[1]).toEqual([]);
    expect(s.rows[2][4]).toBe("Christmas Tree");
    expect(dateOf(s.rows[2][7], ctx.today)).toBe("2026-12-20");
    await expect(readXlsx(new TextEncoder().encode("không phải zip").buffer as ArrayBuffer)).rejects.toThrow("Không phải file Excel");
  });

  test("đọc từng ô: SĐT mất số 0, ngày chữ, thanh toán, trạng thái, tách sản phẩm, chia Tổng bill", () => {
    expect(phoneOf(363480361)).toBe("0363480361");
    expect(phoneOf("0944 889 900")).toBe("0944 889 900");
    expect(dateOf("Trước 24/12", "2026-12-22")).toBe("2026-12-24");
    expect(dateOf("5/1/27", "2026-12-22")).toBe("2027-01-05");
    expect(dateOf("31/02", "2026-12-22")).toBeUndefined();
    expect(planOf("Cọc 30%")).toEqual({ plan: "deposit", percent: 30 });
    expect(planOf("Trả full")).toEqual({ plan: "full" });
    expect(planOf("Chưa thanh toán")).toEqual({ plan: "later" });
    expect(planOf("Trả khi nhận hàng")).toEqual({ plan: "later" });
    expect(planOf("???")).toEqual({});
    expect(statusOfText("Đã nhận đơn", false)).toBe("pending");
    expect(statusOfText("Đã nhận đơn", true)).toBe("paid");
    expect(statusOfText("đã giao", true)).toBe("completed");
    expect(statusOfText("Hoàn tất", true)).toBe("completed");
    expect(productParts("1 trứng, 2× Santa Egg + Winter Garden", 5)).toEqual([
      { quantity: 1, name: "trứng" },
      { quantity: 2, name: "Santa Egg" },
      { quantity: 1, name: "Winter Garden" },
    ]);
    expect(productParts("Christmas Tree", 3)).toEqual([{ quantity: 3, name: "Christmas Tree" }]);
    // 170k × 1 + 100k × 2 = 370k, bill 360k → đơn giá theo tỉ lệ, phần lẻ thành phí giao
    const r = priceLines(
      [
        { productId: "tree", name: "Christmas Tree", quantity: 1 },
        { productId: "egg", name: "Santa Egg", quantity: 2 },
      ],
      [170_000, 100_000],
      360_000,
    );
    expect(r.lines.map((l) => l.price)).toEqual([165_405, 97_297]);
    expect(r.lines.reduce((s, l) => s + l.price * l.quantity, 0) + r.shippingFee).toBe(360_000);
  });

  test("tách đơn theo dòng: dòng chỉ có sản phẩm / mùi thuộc đơn trên; Mã đơn có sẵn → cập nhật; lỗi từng đơn", () => {
    const list = parseOrderSheet(
      sheet([
        [1, "Thanh Tâm", 363480361, "81 Bình Chiểu", "Christmas Tree", "Ngọt", 1, "20/12", 360_000, "Cọc 30%", "Đã giao", "Shop tự giao", "ĐÃ CHUYỂN"],
        [undefined, undefined, undefined, undefined, "santa egg", "Thông", 2],
        [],
        [2, "Lan", "0912345678", "12 Lê Lợi", "Cam, Quế", undefined, 2, undefined, undefined, "Trả full", "Đã nhận đơn", undefined, "CHƯA CHUYỂN"],
        [3, "Hùng", "Sỉ", undefined, "Nến lạ", undefined, 1, undefined, undefined, "Trả góp", "Đang bay", "Ship SPX"],
        [undefined, undefined, undefined, undefined, "Santa Egg", undefined, 1, undefined, undefined, undefined, "Đã xong chờ giao", undefined, undefined, "SC261201001"],
        [undefined, undefined, undefined, undefined, undefined, undefined, undefined, undefined, undefined, undefined, undefined, undefined, undefined, "SC000"],
      ]),
      ctx,
    );
    expect(list.map((o) => o.row)).toEqual([2, 5, 6, 7, 8]);
    const [a, b, c, d, e] = list;

    expect(a).toMatchObject({ name: "Thanh Tâm", phone: "0363480361", plan: "deposit", depositPercent: 30, received: true, target: "completed", readyDate: "2026-12-20", errors: [] });
    expect(a.carrier?.id).toBe("self");
    expect(a.lines.map((l) => [l.productId, l.quantity])).toEqual([
      ["tree", 1],
      ["egg", 2],
    ]);
    expect(a.lines.reduce((s, l) => s + l.price * l.quantity, 0) + a.shippingFee).toBe(360_000);
    expect(a.scentNote).toBe("Mùi hương: Christmas Tree – Ngọt; santa egg – Thông");
    expect(a.warnings.join()).toContain("khác giá bán");

    // Tên có dấu phẩy khớp cả ô; Trả full + chưa chuyển → chưa nhận tiền → Chờ thanh toán; không có bill → giá bán
    expect(b).toMatchObject({ plan: "full", received: false, target: "pending", errors: [], shippingFee: 0 });
    expect(b.lines).toEqual([{ productId: "mix", name: "Cam, Quế", quantity: 2, price: 90_000, scent: undefined }]);

    expect(c.errors.join("\n")).toContain("Nến lạ");
    expect(c.errors.join("\n")).toContain('SĐT "Sỉ"');
    expect(c.errors.join("\n")).toContain("Trả góp");
    expect(c.errors.join("\n")).toContain("Đang bay");
    expect(c.errors.join("\n")).toContain("Ship SPX");
    expect(c.errors.join("\n")).toContain("Thiếu địa chỉ");

    // Đơn có sẵn (Đang làm): không cần tên / SĐT, sản phẩm không đổi được → cảnh báo
    expect(d).toMatchObject({ existing: EXISTING, target: "ready", errors: [] });
    expect(d.warnings.join()).toContain("không đổi sản phẩm");
    expect(e.errors.join()).toContain("Không có đơn mã SC000");

    expect(() => parseOrderSheet({ name: "x", hidden: false, rows: [["a", "b"]] }, ctx)).toThrow("Tải file mẫu");
  });

  test("phí ship trong Tổng bill không đội đơn giá: có cột PHÍ SHIP thì trừ trước, trống thì phần cao hơn giá bán là ship", () => {
    const line = [{ productId: "tree", name: "Christmas Tree", quantity: 2 }];
    expect(priceLines(line, [170_000], 370_000, 30_000)).toMatchObject({ lines: [{ price: 170_000 }], shippingFee: 30_000 });
    expect(priceLines(line, [170_000], 370_000)).toMatchObject({ lines: [{ price: 170_000 }], shippingFee: 30_000 });
    // Ghi rõ không thu ship: chênh lệch là giá bán
    expect(priceLines(line, [170_000], 370_000, 0)).toMatchObject({ lines: [{ price: 185_000 }], shippingFee: 0 });

    const head = [...HEAD.slice(0, 9), "PHÍ SHIP", ...HEAD.slice(9)];
    const row = (bill: number, ship?: number) => [1, "Lan", "0912345678", "12 Lê Lợi", "Christmas Tree", undefined, 2, "24/12", bill, ship, "Trả full", "Đã nhận đơn", "Shop tự giao", "ĐÃ CHUYỂN"];
    const [ok, guess, bad] = parseOrderSheet({ name: "Thông tin", hidden: false, rows: [head, row(370_000, 30_000), row(370_000), row(20_000, 30_000)] }, ctx);
    expect(ok).toMatchObject({ shippingFee: 30_000, warnings: [], errors: [] });
    expect(guess.shippingFee).toBe(30_000);
    expect(guess.warnings.join()).toContain("tính là phí ship");
    expect(bad.errors.join()).toContain("lớn hơn Tổng bill");
  });

  test("bước chuyển: chỉ tiến, Chờ giao → Đang giao là bàn giao vận chuyển", () => {
    expect(stepsTo("pending", "completed")).toEqual(["advance", "advance", "advance", "ship", "advance"]);
    expect(stepsTo("producing", "ready")).toEqual(["advance"]);
    expect(stepsTo("ready", "paid")).toEqual([]);
    expect(stepsTo("paid", undefined)).toEqual([]);
  });
});
