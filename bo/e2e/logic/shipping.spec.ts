// Vận chuyển và xuất Excel: link tra cứu, mã vận đơn, thu hộ, tìm theo mã vận đơn, file Excel đơn hàng (docs/pages/orders.md#vận-chuyển)
import { expect, test } from "@playwright/test";
import { applyOrderFilters, defaultOrderFilters } from "@/lib/orders/filters";
import { ordersSheets } from "@/lib/orders/export";
import { codAmount, itemsSummary, normalizeTrackingCode, shipmentText, trackingOwner } from "@/lib/orders/shipping";
import type { Order } from "@/lib/orders/types";
import { trackingLink } from "@/lib/settings/types";
import { xlsxBlob } from "@/lib/xlsx";
import { cellXf, readXlsx } from "../support/xlsx";

const order = (over: Partial<Order> & { code: string }) =>
  ({
    id: over.code,
    status: "shipping",
    createdAt: "2026-11-03T02:00:00.000Z",
    readyDate: "2026-11-06",
    customer: { name: "Khách", email: "", phone: "0900 000 000" },
    shippingAddress: "12 Lý Thường Kiệt",
    shippingMethod: "standard",
    shippingName: "Tiêu chuẩn (3 ngày)",
    paymentPlan: "deposit",
    paymentMethod: "cod",
    payments: [{ id: "p", provider: "cod", amount: 300_000, status: "success", createdAt: "2026-11-03T02:00:00.000Z" }],
    items: [
      { id: "a", name: "Moon Morning", price: 250_000, quantity: 2 },
      { id: "b", name: "Nến tự phối", custom: "Hũ gốm · 150 ml", price: 300_000, quantity: 1 },
    ],
    subtotal: 800_000,
    discount: 0,
    shippingFee: 30_000,
    total: 830_000,
    history: [],
    ...over,
  }) as unknown as Order;

test.describe("Mã vận đơn", () => {
  test("Link tra cứu thay {code}, không có mẫu thì không có link", () => {
    expect(trackingLink("https://donhang.ghn.vn/?order_code={code}", "GHN 1/2")).toBe("https://donhang.ghn.vn/?order_code=GHN%201%2F2");
    expect(trackingLink(undefined, "X")).toBeUndefined();
    expect(trackingLink("https://a.vn/track", "X")).toBeUndefined();
    expect(trackingLink("https://a.vn/{code}", undefined)).toBeUndefined();
  });

  test("Chuẩn hóa mã: bỏ khoảng trắng, viết hoa", () => {
    expect(normalizeTrackingCode(" ghn 8xk 2p ")).toBe("GHN8XK2P");
    expect(normalizeTrackingCode()).toBe("");
  });

  test("Mã trùng: bỏ qua chính đơn đó và đơn đã hủy", () => {
    const ship = (code: string) => ({ carrierId: "ghn", carrier: "Giao Hàng Nhanh", trackingCode: code, at: "" });
    const list = [order({ code: "A", shipment: ship("X1") }), order({ code: "B", status: "cancelled", shipment: ship("X2") })];
    expect(trackingOwner(list, "X1")?.code).toBe("A");
    expect(trackingOwner(list, "X1", "A")).toBeUndefined();
    expect(trackingOwner(list, "X2")).toBeUndefined();
    expect(trackingOwner(list, "")).toBeUndefined();
  });

  test("Thu hộ = phần khách còn phải trả; nội dung hàng và lịch sử", () => {
    expect(codAmount(order({ code: "A" }))).toBe(530_000);
    expect(codAmount(order({ code: "A", payments: [{ id: "p", provider: "vnpay", amount: 830_000, status: "success", createdAt: "" }] }))).toBe(0);
    expect(itemsSummary(order({ code: "A" }))).toBe("3 sản phẩm: 2× Moon Morning, 1× Nến tự phối");
    expect(shipmentText({ carrierId: "self", carrier: "Shop tự giao", at: "" })).toBe("Shop tự giao");
    expect(shipmentText({ carrierId: "ghn", carrier: "GHN", trackingCode: "X1", at: "" })).toBe("GHN · mã vận đơn X1");
  });

  test("Tìm đơn theo mã vận đơn", () => {
    const list = [order({ code: "SC1", shipment: { carrierId: "ghn", carrier: "GHN", trackingCode: "GHNABC123", at: "" } }), order({ code: "SC2" })];
    expect(applyOrderFilters(list, { ...defaultOrderFilters, q: "abc123" }).map((o) => o.code)).toEqual(["SC1"]);
  });
});

test.describe("Xuất Excel đơn hàng (mẫu sổ đơn của shop)", () => {
  const info = new Map([["moon", { name: "Moon Morning (mới)", scent: "Gỗ, Ngọt" }]]);
  const lists = { products: ["Moon Morning (mới)", "Winter Garden"], scents: ["Biển"], carriers: ["Shop tự giao", "Ship SPX"], depositPercent: 50 };
  const sheets = (orders: Order[]) => ordersSheets(orders, info, lists);
  const read = async (orders: Order[]) => readXlsx(Buffer.from(await xlsxBlob(sheets(orders)).arrayBuffer()));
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
    "PHÍ SHIP",
    "HÌNH THỨC THANH TOÁN",
    "TRẠNG THÁI ĐƠN",
    "HÌNH THỨC GIAO",
    "TRẠNG THÁI CHUYỂN QUỸ",
    "ĐÃ THU",
    "MÃ ĐƠN",
  ];

  test("Trang Thông tin: đúng cột của sổ đơn, mỗi sản phẩm một dòng (dòng sau chỉ sản phẩm / mùi / số lượng), SĐT giữ số 0", async () => {
    const o = order({
      code: "SC251103-01",
      customer: { name: "Thanh Tâm", email: "", phone: "0363480361" },
      carrier: { id: "self", name: "Shop tự giao" },
      items: [
        { id: "a", productId: "moon", name: "Moon Morning", price: 250_000, quantity: 2 },
        { id: "b", name: "Nến tự phối", custom: "Hũ gốm · 150 ml · Vanilla 70% + Lavender 30%", price: 300_000, quantity: 1 },
      ],
    });
    const [main, list] = await read([o, order({ code: "SC2", status: "completed", paymentPlan: "later", payments: [] })]);
    expect(main.name).toBe("Thông tin");
    expect(main.rows[0]).toEqual(HEAD);
    const row = (r: number) => Object.fromEntries(HEAD.map((h, i) => [h, main.rows[r][i] ?? ""]));
    expect(row(1)).toMatchObject({ STT: "1", "TÊN KHÁCH HÀNG": "Thanh Tâm", SĐT: "0363480361", "MẪU SẢN PHẨM": "Moon Morning (mới)", "MÙI HƯƠNG": "Gỗ, Ngọt", "SỐ LƯỢNG": "2" });
    expect(row(1)).toMatchObject({
      "TỔNG BILL": "830000",
      "PHÍ SHIP": "30000",
      "HÌNH THỨC THANH TOÁN": "Cọc 50%",
      "TRẠNG THÁI ĐƠN": "Đang giao",
      "HÌNH THỨC GIAO": "Shop tự giao",
      "TRẠNG THÁI CHUYỂN QUỸ": "CHUYỂN CỌC",
      "MÃ ĐƠN": "SC251103-01",
    });
    expect(Number(row(1)["NGÀY GIAO"])).toBeGreaterThan(46_000);
    // Dòng thứ hai cùng đơn: chỉ sản phẩm, mùi (phần cuối mô tả nến tự phối), số lượng, mã đơn
    expect(row(2)).toMatchObject({
      STT: "",
      "TÊN KHÁCH HÀNG": "",
      "MẪU SẢN PHẨM": "Nến tự phối",
      "MÙI HƯƠNG": "Vanilla 70% + Lavender 30%",
      "SỐ LƯỢNG": "1",
      "TỔNG BILL": "",
      "MÃ ĐƠN": "SC251103-01",
    });
    expect(row(3)).toMatchObject({ STT: "2", "HÌNH THỨC THANH TOÁN": "Trả khi nhận hàng", "ĐÃ THU": "0", "TRẠNG THÁI ĐƠN": "Đã giao", "TRẠNG THÁI CHUYỂN QUỸ": "CHƯA CHUYỂN" });
    // Tiêu đề hồng, cố định 2 cột đầu + dòng tiêu đề, bộ lọc, cột SĐT là ô chữ
    expect(main.xml).toContain('xSplit="2" ySplit="1" topLeftCell="C2"');
    expect(main.xml).toContain('<autoFilter ref="A1:P5"/>');
    // Kiểu sổ đơn: cột SĐT là ô chữ (@); tiêu đề hồng đậm; ô có viền, chữ Times New Roman, dòng xen kẽ xám nhạt / trắng; địa chỉ căn trái
    const xf = (re: RegExp) => cellXf(main.styles, Number(main.xml.match(re)![1]));
    expect(xf(/<col min="3" max="3" [^>]*style="(\d+)"\/>/)).toContain('numFmtId="49"');
    expect(main.styles).toContain('<fgColor rgb="FFEAD1DC"/>');
    expect(main.styles).toContain('<name val="Times New Roman"/>');
    expect(xf(/<c r="A1" [^>]*s="(\d+)"/)).toMatch(/fontId="3" fillId="\d+" borderId="1"/);
    expect(xf(/<c r="B2" s="(\d+)"/)).toMatch(/fontId="2" fillId="\d+" borderId="1".*horizontal="center"/);
    expect(xf(/<c r="B2" s="(\d+)"/)).not.toBe(xf(/<c r="B3" s="(\d+)"/));
    expect(xf(/<c r="D2" s="(\d+)"/)).toContain('horizontal="left"');
    expect(main.xml).toContain('<row r="1" ht="29.25" customHeight="1">');

    // Danh sách chọn ở trang ẩn: sản phẩm (gồm tên đang có trong file), mùi, thanh toán, trạng thái, hình thức giao, chuyển quỹ
    expect(list.name).toBe("Danh sách");
    const col = (c: number) =>
      list.rows
        .slice(1)
        .map((r) => r[c])
        .filter(Boolean);
    expect(col(0)).toEqual(["Moon Morning (mới)", "Winter Garden", "Nến tự phối", "Moon Morning"]);
    expect(col(1)).toEqual(expect.arrayContaining(["Biển", "Gỗ, Ngọt"]));
    expect(col(2)).toEqual(["Trả full", "Cọc 50%", "Trả khi nhận hàng"]);
    expect(col(3)).toEqual(expect.arrayContaining(["Đã nhận đơn", "Đang thực hiện", "Đã xong chờ giao", "Đang giao", "Đã giao"]));
    expect(col(4)).toEqual(["Shop tự giao", "Ship SPX"]);
    expect(col(5)).toEqual(["ĐÃ CHUYỂN", "CHƯA CHUYỂN", "CHUYỂN CỌC"]);
    expect(main.xml).toContain(`sqref="E2:E1000"><formula1>'Danh sách'!$A$2:$A$5</formula1>`);
    expect(main.xml).toContain("sqref=\"N2:N1000\"><formula1>'Danh sách'!$F$2:$F$4</formula1>");
    expect(main.xml).toContain('errorStyle="warning"');
    // Màu theo lựa chọn (định dạng có điều kiện, cùng vùng ô chọn): Đã giao xanh lá, Cọc… vàng, Đã hủy nền tối chữ trắng
    const rule = (value: string) => Number(main.xml.match(new RegExp(`dxfId="(\\d+)"[^>]*>(?:<formula>"${value}"|<formula>LEFT\\(K2,LEN\\("${value}"\\)\\))`))![1]);
    const dxf = (id: number) => [...main.styles.split("<dxfs")[1].matchAll(/<dxf>.*?<\/dxf>/g)][id][0];
    expect(main.xml).toContain('<conditionalFormatting sqref="L2:L1000">');
    expect(dxf(rule("Đã giao"))).toContain('<bgColor rgb="FFD4EDBC"/>');
    expect(dxf(rule("Đã hủy"))).toBe('<dxf><font><color rgb="FFFFFFFF"/></font><fill><patternFill patternType="solid"><bgColor rgb="FF3D3D3D"/></patternFill></fill></dxf>');
    expect(dxf(rule("Cọc"))).toContain('<bgColor rgb="FFFFE5A0"/>');
    expect(main.xml).toContain('<conditionalFormatting sqref="E2:E1000">');
  });

  test("Trả đủ đã thu đủ → ĐÃ CHUYỂN; đơn hủy ghi Đã hủy", async () => {
    const [main] = await read([
      order({ code: "F", paymentPlan: "full", payments: [{ id: "p", provider: "cod", amount: 830_000, status: "success", createdAt: "" }] }),
      order({ code: "H", status: "cancelled", items: [] }),
    ]);
    const at = (h: string, r: number) => main.rows[r][HEAD.indexOf(h)];
    expect(at("HÌNH THỨC THANH TOÁN", 1)).toBe("Trả full");
    expect(at("ĐÃ THU", 1)).toBe("830000");
    expect(at("TRẠNG THÁI CHUYỂN QUỸ", 1)).toBe("ĐÃ CHUYỂN");
    expect(at("TRẠNG THÁI ĐƠN", 3)).toBe("Đã hủy");
  });
});
