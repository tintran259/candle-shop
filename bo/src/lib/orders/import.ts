// Nhập đơn từ Excel theo mẫu sổ đơn của shop (cùng mẫu với Xuất Excel — docs/pages/orders.md#nhập-excel).
// Đọc trang "Thông tin" → mỗi đơn một mục: đơn mới (MÃ ĐƠN trống) hoặc cập nhật đơn có mã. Dòng chỉ có sản phẩm / mùi / số lượng là sản phẩm tiếp theo của đơn phía trên.
// Lỗi (thiếu tên, SĐT sai, sản phẩm không có…) thì không nhập đơn đó; cảnh báo (lệch giá, thiếu ngày…) vẫn nhập.
import dayjs from "dayjs";
import { sheetStatus } from "@/lib/orders/export";
import { statusMeta } from "@/lib/orders/labels";
import { orderFlow, type Order, type OrderStatus, type PaymentPlan } from "@/lib/orders/types";
import type { Product } from "@/lib/products/types";
import type { Carrier } from "@/lib/settings/types";
import { excelDate, type XlsxReadSheet, type XlsxValue } from "@/lib/xlsx-read";

export type ImportContext = { products: Product[]; carriers: Carrier[]; orders: Order[]; depositPercent: number; today: string };
export type ImportLine = { productId: string; name: string; quantity: number; price: number; scent?: string };
export type ImportOrder = {
  // Dòng Excel đầu tiên của đơn (1 = tiêu đề)
  row: number;
  existing?: Order;
  name?: string;
  phone?: string;
  address?: string;
  lines: ImportLine[];
  // Phí giao = cột PHÍ SHIP (trống: phần Tổng bill cao hơn giá bán) + phần lẻ khi chia đơn giá, để tổng đơn đúng bằng Tổng bill
  shippingFee: number;
  bill?: number;
  plan?: PaymentPlan;
  depositPercent?: number;
  // Đã nhận tiền (cọc / đủ) — theo cột chuyển quỹ; trả sau thì là đã xác nhận đơn
  received: boolean;
  target?: OrderStatus;
  carrier?: Carrier;
  readyDate?: string;
  scentNote?: string;
  errors: string[];
  warnings: string[];
};

// So khớp không phân biệt hoa thường, dấu, khoảng trắng thừa
export const norm = (s: unknown) =>
  String(s ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/gi, "d")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
const text = (v: XlsxValue | undefined) => (v === undefined ? "" : String(v).trim());
const money = (v: XlsxValue | undefined) => (typeof v === "number" ? Math.round(v) : Number(text(v).replace(/[^\d]/g, "")) || undefined);

const COLUMNS = {
  stt: "STT",
  name: "TÊN KHÁCH HÀNG",
  phone: "SĐT",
  address: "ĐỊA CHỈ",
  product: "MẪU SẢN PHẨM",
  scent: "MÙI HƯƠNG",
  qty: "SỐ LƯỢNG",
  date: "NGÀY GIAO",
  bill: "TỔNG BILL",
  ship: "PHÍ SHIP",
  payment: "HÌNH THỨC THANH TOÁN",
  status: "TRẠNG THÁI ĐƠN",
  carrier: "HÌNH THỨC GIAO",
  fund: "TRẠNG THÁI CHUYỂN QUỸ",
  code: "MÃ ĐƠN",
} as const;
type Col = keyof typeof COLUMNS;
// Ô thuộc về đơn (khác ô sản phẩm): có một ô này là bắt đầu đơn mới
const ORDER_CELLS: Col[] = ["name", "phone", "address", "date", "bill", "ship", "payment", "status", "carrier", "fund"];

// 363480361 (Excel bỏ số 0) → 0363480361; "Sỉ", chữ khác → giữ nguyên để báo lỗi
export function phoneOf(v: XlsxValue | undefined) {
  const s = typeof v === "number" ? String(Math.round(v)) : text(v);
  const digits = s.replace(/[^\d+]/g, "");
  if (/^\d{9}$/.test(digits)) return `0${digits}`;
  return s;
}
const PHONE = /^[\d\s+.()-]{9,20}$/;

// Ngày Excel (số) hoặc chữ có dd/mm(/yyyy) — "Trước 24/12", "20/12/2026 (đã cọc)"
export function dateOf(v: XlsxValue | undefined, today: string) {
  if (typeof v === "number") return excelDate(v);
  const m = text(v).match(/(\d{1,2})\s*[/.-]\s*(\d{1,2})(?:\s*[/.-]\s*(\d{2,4}))?/);
  if (!m) return undefined;
  const year = m[3] ? (m[3].length === 2 ? 2000 + Number(m[3]) : Number(m[3])) : dayjs(today).year();
  const d = dayjs(`${year}-${m[2].padStart(2, "0")}-${m[1].padStart(2, "0")}`);
  return d.isValid() && d.date() === Number(m[1]) ? d.format("YYYY-MM-DD") : undefined;
}

// Trả full / Cọc n% / Chưa thanh toán (hoặc nhãn của BO: Trả đủ, Trả khi nhận hàng)
export function planOf(v: XlsxValue | undefined): { plan?: PaymentPlan; percent?: number } {
  const s = norm(v);
  if (!s) return {};
  const pct = s.match(/coc\s*(\d{1,2})/);
  if (pct) return { plan: "deposit", percent: Number(pct[1]) };
  if (s.startsWith("coc")) return { plan: "deposit" };
  if (/tra (full|du)|da thanh toan/.test(s)) return { plan: "full" };
  if (/chua thanh toan|tra (sau|khi nhan)|cod/.test(s)) return { plan: "later" };
  return {};
}

// Chữ trạng thái trong sổ (Đã giao…) hoặc nhãn của BO (Hoàn tất…) → trạng thái; "Đã nhận đơn" tùy đã nhận tiền chưa
const STATUS_BY_TEXT = new Map<string, OrderStatus>([
  ...Object.entries(statusMeta).map(([k, m]) => [norm(m.label), k as OrderStatus] as const),
  ...Object.entries(sheetStatus).map(([k, l]) => [norm(l), k as OrderStatus] as const),
  [norm("Chờ xác nhận"), "pending"],
  [norm("Đã xác nhận"), "paid"],
]);
export const statusOfText = (v: XlsxValue | undefined, received: boolean): OrderStatus | undefined => {
  const s = norm(v);
  if (!s) return undefined;
  if (s === norm("Đã nhận đơn")) return received ? "paid" : "pending";
  return STATUS_BY_TEXT.get(s);
};

// "1 trứng, 2× Santa Egg + Winter Garden" → [{1, trứng}, {2, Santa Egg}, {1, Winter Garden}]; một mẫu thì lấy số lượng ở cột SỐ LƯỢNG
export function productParts(cell: string, qty: number | undefined) {
  const parts = cell
    .split(/[,;+\n]/)
    .map((p) => p.trim())
    .filter(Boolean);
  return parts.map((p) => {
    const m = p.match(/^(\d+)\s*[x×]?\s+(.+)$/i) ?? p.match(/^(\d+)\s*[x×]\s*(.+)$/i);
    return m ? { quantity: Number(m[1]), name: m[2].trim() } : { quantity: parts.length === 1 && qty ? qty : 1, name: p };
  });
}

// Tổng bill gồm phí ship: tiền hàng = Tổng bill − phí ship, chia cho các dòng theo tỉ lệ giá bán (làm tròn xuống, phần lẻ vào phí giao) — tổng đơn đúng bằng Tổng bill.
// Cột PHÍ SHIP trống: phần cao hơn giá bán là phí ship, nên đơn giá không bao giờ bị đội lên vì ship
export function priceLines(lines: Omit<ImportLine, "price">[], prices: number[], bill: number | undefined, ship?: number) {
  const base = lines.reduce((s, l, i) => s + prices[i] * l.quantity, 0);
  if (bill === undefined) return { lines: lines.map((l, i) => ({ ...l, price: prices[i] })), shippingFee: ship ?? 0 };
  const goods = Math.max(0, bill - (ship ?? (base ? Math.max(0, bill - base) : 0)));
  const units = lines.map((_, i) => Math.floor(base ? (goods * prices[i]) / base : goods / lines.reduce((s, x) => s + x.quantity, 0)));
  const sum = lines.reduce((s, l, i) => s + units[i] * l.quantity, 0);
  return { lines: lines.map((l, i) => ({ ...l, price: units[i] })), shippingFee: Math.max(0, bill - sum) };
}

const fmt = (n: number) => `${n.toLocaleString("vi-VN")} ₫`;

// Các mã đơn có trong file — chế độ BE chỉ tải đúng những đơn này để đối chiếu (không tải mọi đơn)
export function sheetCodes(sheet: XlsxReadSheet) {
  const head = sheet.rows.slice(0, 10).find((r) => r.some((v) => norm(v) === norm(COLUMNS.name)));
  const col = head?.map(norm).indexOf(norm(COLUMNS.code)) ?? -1;
  return col < 0 ? [] : [...new Set(sheet.rows.map((r) => text(r[col])).filter((c) => c && norm(c) !== norm(COLUMNS.code)))];
}

// Trang tính → các đơn cần nhập. Lỗi chung (thiếu cột, không có dòng nào) ném ra
export function parseOrderSheet(sheet: XlsxReadSheet, ctx: ImportContext): ImportOrder[] {
  const headRow = sheet.rows.slice(0, 10).findIndex((r) => r.some((v) => norm(v) === norm(COLUMNS.name)));
  if (headRow < 0) throw new Error(`Không thấy dòng tiêu đề có cột "${COLUMNS.name}" — dùng file mẫu (nút Tải file mẫu).`);
  const head = sheet.rows[headRow].map(norm);
  const idx = Object.fromEntries((Object.keys(COLUMNS) as Col[]).map((k) => [k, head.indexOf(norm(COLUMNS[k]))])) as Record<Col, number>;
  if (idx.product < 0) throw new Error(`Thiếu cột "${COLUMNS.product}".`);
  // File cũ của shop: cột tên THANH TOÁN
  if (idx.payment < 0) idx.payment = head.indexOf(norm("THANH TOÁN"));
  const cell = (r: (XlsxValue | undefined)[], k: Col) => (idx[k] < 0 ? undefined : r[idx[k]]);
  const byName = new Map(ctx.products.map((p) => [norm(p.name), p]));
  const byCode = new Map(ctx.orders.map((o) => [norm(o.code), o]));

  type Draft = { row: number; cells: Partial<Record<Col, XlsxValue>>; items: { cell: string; qty?: number; scent: string; row: number }[] };
  const drafts: Draft[] = [];
  sheet.rows.slice(headRow + 1).forEach((r, k) => {
    const row = headRow + k + 2;
    const has = (c: Col) => text(cell(r, c)) !== "";
    const code = text(cell(r, "code"));
    const last = drafts.at(-1);
    const starts = ORDER_CELLS.some(has) || (code && norm(code) !== norm(last?.cells.code));
    if (!starts && !has("product") && !has("scent")) return;
    const target = starts || !last ? { row, cells: {}, items: [] } : last;
    if (target !== last) drafts.push(target);
    for (const c of Object.keys(COLUMNS) as Col[]) if (has(c) && c !== "product" && c !== "scent" && c !== "qty") target.cells[c] ??= cell(r, c);
    const q = cell(r, "qty");
    if (has("product") || has("scent")) target.items.push({ cell: text(cell(r, "product")), qty: typeof q === "number" ? q : Number(text(q)) || undefined, scent: text(cell(r, "scent")), row });
  });

  return drafts.map((d) => {
    const errors: string[] = [];
    const warnings: string[] = [];
    const c = d.cells;
    const code = text(c.code);
    const existing = code ? byCode.get(norm(code)) : undefined;
    if (code && !existing) errors.push(`Không có đơn mã ${code} — xóa mã để tạo đơn mới.`);

    // Sản phẩm
    const found: Omit<ImportLine, "price">[] = [];
    const prices: number[] = [];
    const missing: string[] = [];
    for (const it of d.items) {
      if (!it.cell) continue;
      // Tên sản phẩm có dấu phẩy / "+" (chọn từ danh sách) → khớp cả ô trước khi tách
      const parts = byName.has(norm(it.cell)) ? [{ quantity: it.qty ?? 1, name: it.cell }] : productParts(it.cell, it.qty);
      for (const p of parts) {
        const product = byName.get(norm(p.name));
        if (!product) missing.push(p.name);
        else {
          found.push({ productId: product.id, name: product.name, quantity: p.quantity, scent: parts.length === 1 ? it.scent || undefined : undefined });
          // Giá bán như form Tạo đơn: giá đang giảm nếu có
          prices.push(product.salePrice ?? product.price);
        }
      }
    }
    if (missing.length) errors.push(`Sản phẩm không có trong trang Sản phẩm: ${[...new Set(missing)].join(", ")} — chọn từ danh sách trong file mẫu.`);
    const scents = d.items.filter((it) => it.scent).map((it) => `${it.cell || "?"} – ${it.scent}`);
    const bill = money(c.bill);
    const ship = money(c.ship);
    const priced = priceLines(found, prices, bill, ship);
    const base = found.reduce((s, l, i) => s + prices[i] * l.quantity, 0);
    if (bill !== undefined && ship !== undefined && ship > bill) errors.push(`Phí ship ${fmt(ship)} lớn hơn Tổng bill ${fmt(bill)}.`);
    else if (found.length && bill !== undefined && bill - (ship ?? 0) !== base) {
      const over = bill - base;
      warnings.push(
        ship === undefined && over > 0 && base > 0
          ? `Tổng bill cao hơn giá bán ${fmt(over)} — tính là phí ship. Không phải thì ghi số đúng ở cột ${COLUMNS.ship} (0 nếu không thu ship).`
          : `Tiền hàng ${fmt(bill - (ship ?? 0))} khác giá bán ${fmt(base)} — đơn giá chia theo Tổng bill.`,
      );
    }

    // Khách, thanh toán, trạng thái, giao
    const phone = text(c.phone) ? phoneOf(c.phone) : undefined;
    if (phone && !PHONE.test(phone)) errors.push(`SĐT "${phone}" chưa đúng.`);
    const { plan, percent } = planOf(c.payment);
    if (text(c.payment) && !plan) errors.push(`Thanh toán "${text(c.payment)}" không hiểu — chọn Trả full / Cọc n% / Trả khi nhận hàng.`);
    const fund = norm(c.fund);
    const effPlan = plan ?? existing?.paymentPlan ?? "later";
    const received = effPlan === "later" || (fund ? !fund.startsWith("chua") : effPlan === "full");
    const target = statusOfText(c.status, received);
    if (text(c.status) && !target) errors.push(`Trạng thái "${text(c.status)}" không hiểu.`);
    if (target && !(orderFlow as readonly string[]).includes(target)) warnings.push(`Trạng thái "${text(c.status)}" không chuyển được bằng file — làm ở trang đơn.`);
    const carrier = text(c.carrier) ? ctx.carriers.find((x) => norm(x.name) === norm(c.carrier) || norm(x.id) === norm(c.carrier)) : undefined;
    if (text(c.carrier) && !carrier) errors.push(`Hình thức giao "${text(c.carrier)}" chưa có — thêm ở Cài đặt › Đơn vị vận chuyển.`);
    const readyDate = text(c.date) ? dateOf(c.date, ctx.today) : undefined;
    if (text(c.date) && !readyDate) warnings.push(`Ngày giao "${text(c.date)}" không đọc được — ${existing ? "giữ ngày cũ" : "lấy hôm nay"}.`);

    if (!existing) {
      if (!text(c.name)) errors.push("Thiếu tên khách.");
      if (!phone) errors.push("Thiếu SĐT.");
      if (!text(c.address)) errors.push("Thiếu địa chỉ.");
      if (!found.length && !missing.length) errors.push("Thiếu sản phẩm.");
      if (!plan) warnings.push("Không có cột Thanh toán — coi như Chưa thanh toán (trả khi nhận hàng).");
      if (bill === undefined && found.length) warnings.push("Không có Tổng bill — tính theo giá bán.");
    } else if (found.length && !["pending", "paid"].includes(existing.status)) warnings.push("Đơn đã qua bước làm — không đổi sản phẩm / tiền.");

    return {
      row: d.row,
      existing,
      name: text(c.name) || undefined,
      phone,
      address: text(c.address) || undefined,
      lines: priced.lines,
      shippingFee: priced.shippingFee,
      bill,
      plan: plan ?? (existing ? undefined : "later"),
      depositPercent: plan === "deposit" ? (percent ?? ctx.depositPercent) : undefined,
      received,
      target: target && (orderFlow as readonly string[]).includes(target) ? target : undefined,
      carrier,
      readyDate,
      scentNote: scents.length ? `Mùi hương: ${scents.join("; ")}` : undefined,
      errors,
      warnings,
    };
  });
}

// Bước tiến tới trạng thái đích (không lùi): danh sách thao tác advance / ship
export function stepsTo(from: OrderStatus, to: OrderStatus | undefined) {
  const flow = orderFlow as readonly OrderStatus[];
  const a = flow.indexOf(from);
  const b = to ? flow.indexOf(to) : -1;
  if (a < 0 || b <= a) return [];
  return flow.slice(a + 1, b + 1).map((s) => (s === "shipping" ? ("ship" as const) : ("advance" as const)));
}
