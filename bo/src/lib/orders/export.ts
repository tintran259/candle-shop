import dayjs from "dayjs";
import { paidAmount, planLabel, itemLabel } from "@/lib/orders/labels";
import { carrierName } from "@/lib/orders/shipping";
import type { Order, OrderItem, OrderStatus } from "@/lib/orders/types";
import { downloadXlsx, type XlsxCell, type XlsxColor, type XlsxSheet } from "@/lib/xlsx";

// Xuất Excel theo mẫu sổ đơn của shop (file "THÔNG TIN ĐƠN HÀNG" — docs/pages/orders.md#xuất-excel): trang "Thông tin", mỗi sản phẩm một dòng
// (dòng đầu của đơn có đủ thông tin, dòng sau chỉ có sản phẩm / mùi / số lượng), cột MÃ ĐƠN cuối để đối chiếu khi nhập lại.
// Các cột có lựa chọn (sản phẩm, mùi hương, thanh toán, trạng thái, hình thức giao, chuyển quỹ) có danh sách chọn trong Excel — lấy từ trang ẩn "Danh sách"

// Lựa chọn từ dữ liệu của shop: tên sản phẩm, mùi hương, đơn vị vận chuyển (Cài đặt), % cọc mặc định
export type ExportLists = { products: string[]; scents: string[]; carriers: string[]; depositPercent: number };
// Tên sản phẩm hiện tại + nốt hương theo id (đơn lưu tên lúc đặt)
export type ProductInfo = Map<string, { name: string; scent?: string }>;

// Trạng thái theo chữ trong sổ của shop
export const sheetStatus: Record<OrderStatus, string> = {
  pending: "Đã nhận đơn",
  paid: "Đã nhận đơn",
  producing: "Đang thực hiện",
  ready: "Đã xong chờ giao",
  shipping: "Đang giao",
  completed: "Đã giao",
  delivery_failed: "Giao không thành",
  returning: "Đang hoàn về",
  returned: "Đã hoàn về",
  cancelled: "Đã hủy",
};

// Hình thức thanh toán khách chọn: Trả full / Cọc n% / Trả khi nhận hàng — đã thu bao nhiêu xem cột ĐÃ THU
export const sheetPayment = (o: Order) => (o.paymentPlan === "full" ? "Trả full" : o.paymentPlan === "later" ? "Trả khi nhận hàng" : planLabel(o));

// Chuyển quỹ = tiền khách đã chuyển: đủ → ĐÃ CHUYỂN, một phần (cọc) → CHUYỂN CỌC, chưa có → CHƯA CHUYỂN
export const FUND = ["ĐÃ CHUYỂN", "CHƯA CHUYỂN", "CHUYỂN CỌC"] as const;
export const sheetFund = (o: Order) => {
  const paid = paidAmount(o);
  return paid >= o.total && o.total > 0 ? FUND[0] : paid > 0 ? FUND[2] : FUND[1];
};

// Ngày giao: đã giao xong → ngày Hoàn tất, đang giao → ngày bàn giao, còn lại → ngày làm xong (dự kiến)
const deliveredAt = (o: Order) => {
  if (o.status === "completed") return [...o.history].reverse().find((e) => e.status === "completed" && (e.kind ?? "status") === "status")?.at;
  if (o.status === "shipping") return o.shipment?.at;
  return undefined;
};
const sheetDate = (o: Order) => {
  const at = deliveredAt(o);
  return at ? dayjs(at).startOf("day").toDate() : o.readyDate ? dayjs(o.readyDate).toDate() : undefined;
};

// Nến có sẵn: tên + nốt hương của sản phẩm; nến theo yêu cầu: mùi là phần cuối mô tả ("… · Vanilla 70% + Lavender 30%")
const itemName = (i: OrderItem, info: ProductInfo) => (i.productId ? (info.get(i.productId)?.name ?? i.name) : itemLabel(i));
const itemScent = (i: OrderItem, info: ProductInfo) => (i.productId ? info.get(i.productId)?.scent : i.custom?.split(" · ").pop());

const LIST_SHEET = "Danh sách";
// Màu từng lựa chọn (như ô chọn có màu của Google Sheets): nền nhạt + chữ đậm cùng tông.
// Trạng thái / thanh toán / chuyển quỹ theo ý nghĩa; sản phẩm, mùi hương, đơn vị giao xoay vòng bảng màu
const TONE = {
  green: { fill: "D4EDBC", font: "11734B" },
  yellow: { fill: "FFE5A0", font: "473821" },
  red: { fill: "FFCFC9", font: "B10202" },
  blue: { fill: "BFE1F6", font: "0A53A8" },
  cyan: { fill: "C6EFEF", font: "0B5C5C" },
  orange: { fill: "FFC8AA", font: "753800" },
  purple: { fill: "E6CFF2", font: "5A3286" },
  gray: { fill: "E8EAED", font: "3C4043" },
  dark: { fill: "3D3D3D", font: "FFFFFF" },
} as const;
type Tone = keyof typeof TONE;
const CYCLE: Tone[] = ["blue", "purple", "cyan", "orange", "green", "yellow", "red", "gray"];
const STATUS_TONE: Record<string, Tone> = {
  "Đã nhận đơn": "blue",
  "Đang thực hiện": "yellow",
  "Đã xong chờ giao": "cyan",
  "Đang giao": "orange",
  "Đã giao": "green",
  "Giao không thành": "red",
  "Đang hoàn về": "purple",
  "Đã hoàn về": "gray",
  "Đã hủy": "dark",
};
const FUND_TONE: Record<(typeof FUND)[number], Tone> = { "ĐÃ CHUYỂN": "green", "CHUYỂN CỌC": "yellow", "CHƯA CHUYỂN": "red" };
const cycle = (values: string[]): XlsxColor[] => values.map((value, i) => ({ value, ...TONE[CYCLE[i % CYCLE.length]] }));
const toned = (values: string[], tone: (v: string) => Tone): XlsxColor[] => values.map((value) => ({ value, ...TONE[tone(value)] }));
const PAYMENT_COLORS: XlsxColor[] = [
  { value: "Trả full", ...TONE.green },
  { value: "Cọc", prefix: true, ...TONE.yellow },
  { value: "Trả khi nhận hàng", ...TONE.blue },
];

// File mẫu (chưa có đơn): kẻ sẵn ngần ấy dòng có viền + màu xen kẽ như sổ đơn
const TEMPLATE_ROWS = 50;
const uniq = (xs: (string | undefined)[]) => [...new Set(xs.map((x) => x?.trim()).filter((x): x is string => !!x))];

export function ordersSheets(orders: Order[], info: ProductInfo, lists: ExportLists): XlsxSheet[] {
  const rows: XlsxCell[][] = [];
  orders.forEach((o, n) => {
    const items = o.items.length ? o.items : [undefined];
    items.forEach((i, k) => {
      const item: XlsxCell[] = [i && itemName(i, info), i && itemScent(i, info), i?.quantity];
      rows.push(
        k === 0
          ? [
              n + 1,
              o.customer.name,
              o.customer.phone,
              o.shippingAddress,
              ...item,
              sheetDate(o),
              o.total,
              o.shippingFee ?? 0,
              sheetPayment(o),
              sheetStatus[o.status],
              carrierName(o),
              sheetFund(o),
              paidAmount(o),
              o.code,
            ]
          : [undefined, undefined, undefined, undefined, ...item, ...Array<undefined>(8).fill(undefined), o.code],
      );
    });
  });

  // Danh sách chọn: dữ liệu của shop + giá trị đang có trong file (để ô đã điền không bị báo ngoài danh sách)
  const pick = {
    products: uniq([...lists.products, ...rows.map((r) => r[4] as string)]),
    scents: uniq([...lists.scents, ...rows.map((r) => r[5] as string)]),
    payments: uniq(["Trả full", `Cọc ${lists.depositPercent}%`, "Trả khi nhận hàng", ...orders.map(sheetPayment)]),
    statuses: uniq(Object.values(sheetStatus)),
    carriers: uniq([...lists.carriers, ...orders.map(carrierName)]),
    fund: [...FUND],
  };
  const keys = Object.keys(pick) as (keyof typeof pick)[];
  const ref = (key: keyof typeof pick) => {
    const col = String.fromCharCode(65 + keys.indexOf(key));
    return pick[key].length ? `'${LIST_SHEET}'!$${col}$2:$${col}$${pick[key].length + 1}` : undefined;
  };
  const longest = Math.max(...keys.map((k) => pick[k].length));

  return [
    {
      name: "Thông tin",
      book: { minRows: orders.length ? 0 : TEMPLATE_ROWS },
      freeze: { cols: 2, rows: 1 },
      columns: [
        { header: "STT", format: "number", width: 5 },
        { header: "TÊN KHÁCH HÀNG", width: 18 },
        { header: "SĐT", format: "text", width: 14 },
        { header: "ĐỊA CHỈ", width: 36, align: "left", wrap: true },
        { header: "MẪU SẢN PHẨM", width: 20, list: ref("products"), wrap: true, colors: cycle(pick.products) },
        { header: "MÙI HƯƠNG", width: 19, list: ref("scents"), colors: cycle(pick.scents) },
        { header: "SỐ LƯỢNG", format: "number", width: 10 },
        { header: "NGÀY GIAO", format: "date", width: 13 },
        { header: "TỔNG BILL", format: "money", width: 13 },
        { header: "PHÍ SHIP", format: "money", width: 12 },
        { header: "HÌNH THỨC THANH TOÁN", width: 22, list: ref("payments"), colors: PAYMENT_COLORS },
        { header: "TRẠNG THÁI ĐƠN", width: 17, list: ref("statuses"), colors: toned(pick.statuses, (v) => STATUS_TONE[v] ?? "gray") },
        { header: "HÌNH THỨC GIAO", width: 18, list: ref("carriers"), colors: cycle(pick.carriers) },
        { header: "TRẠNG THÁI CHUYỂN QUỸ", width: 23, list: ref("fund"), colors: toned(pick.fund, (v) => FUND_TONE[v as (typeof FUND)[number]]) },
        { header: "ĐÃ THU", format: "money", width: 13 },
        { header: "MÃ ĐƠN", width: 16 },
      ],
      rows,
    },
    {
      name: LIST_SHEET,
      hidden: true,
      columns: ["Sản phẩm", "Mùi hương", "Thanh toán", "Trạng thái đơn", "Hình thức giao", "Trạng thái chuyển quỹ"].map((header) => ({ header, width: 24 })),
      rows: Array.from({ length: longest }, (_, r) => keys.map((k) => pick[k][r])),
    },
  ];
}

export const exportOrdersXlsx = (orders: Order[], info: ProductInfo, lists: ExportLists) => downloadXlsx(`don-hang-${dayjs().format("YYYY-MM-DD")}`, ordersSheets(orders, info, lists));
