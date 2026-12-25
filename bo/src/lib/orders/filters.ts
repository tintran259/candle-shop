import dayjs from "dayjs";
import { slugify } from "@/lib/slug";
import { deadline, paymentState, realOrders, remaining, type PaymentState } from "@/lib/orders/labels";
import type { Order, OrderStatus } from "@/lib/orders/types";

export type OrderFilters = {
  q: string;
  status: OrderStatus | "all";
  payment?: PaymentState;
  // Khoảng ngày đặt (YYYY-MM-DD), đủ cả hai đầu
  range?: [string, string];
  sort: "newest" | "ready-soon" | "total-desc";
  // Chỉ đơn trễ hạn làm (từ Tổng quan, ?late=1)
  late?: boolean;
  // Chỉ đơn sỉ (?wholesale=1)
  wholesale?: boolean;
};

export const defaultOrderFilters: OrderFilters = { q: "", status: "all", sort: "newest" };

export const SORTS: { value: OrderFilters["sort"]; label: string }[] = [
  { value: "newest", label: "Mới đặt nhất" },
  { value: "ready-soon", label: "Sắp tới hạn làm" },
  { value: "total-desc", label: "Giá trị cao nhất" },
];

// Số bộ lọc phụ đang bật (thanh toán, ngày đặt, sắp xếp khác mặc định) — hiện trên nút Lọc ở điện thoại
export const activeFilters = (f: OrderFilters) => [f.payment, f.range, f.late, f.wholesale, f.sort !== defaultOrderFilters.sort].filter(Boolean).length;

const UNFINISHED: OrderStatus[] = ["pending", "paid", "producing"];
const digits = (s: string) => s.replace(/\D/g, "");

// Tìm theo mã đơn, mã vận đơn, tên khách (không dấu) hoặc số điện thoại
export function applyOrderFilters(list: Order[], f: OrderFilters) {
  const q = slugify(f.q);
  const qDigits = digits(f.q);
  // Chỉ gõ ký tự đặc biệt (vd "%"): không khớp đơn nào, không phải "chưa tìm gì"
  const blank = !f.q.trim();
  return (
    list
      .filter((o) => f.status === "all" || o.status === f.status)
      // Sắp tới hạn làm: chỉ đơn chưa làm xong (chọn riêng một tab trạng thái thì theo tab)
      .filter((o) => f.sort !== "ready-soon" || f.status !== "all" || UNFINISHED.includes(o.status))
      .filter((o) => !f.late || (!o.isTest && deadline(o)?.tone === "danger"))
      .filter((o) => !f.wholesale || o.wholesale !== undefined)
      .filter((o) => !f.payment || paymentState(o) === f.payment)
      .filter((o) => {
        if (!f.range) return true;
        const d = dayjs(o.createdAt).format("YYYY-MM-DD");
        return d >= f.range[0] && d <= f.range[1];
      })
      .filter(
        (o) =>
          blank ||
          (!!q && (slugify(o.code).includes(q) || slugify(o.shipment?.trackingCode ?? "").includes(q) || slugify(o.customer.name).includes(q))) ||
          (qDigits.length >= 3 && digits(o.customer.phone).includes(qDigits)),
      )
      .sort((a, b) => {
        if (f.sort === "ready-soon") return a.readyDate.localeCompare(b.readyDate);
        if (f.sort === "total-desc") return b.total - a.total;
        return b.createdAt.localeCompare(a.createdAt);
      })
  );
}

// Một trang đơn (GET /admin/orders/page): đơn đầy đủ của trang + tổng khớp bộ lọc, số theo trạng thái + số liệu tính trên mọi đơn
export type OrderPage = { items: Order[]; total: number; counts: Record<OrderStatus | "all", number>; summary: { late: number; toCollect: number } };

// Tham số gửi BE (bỏ ô trống); khoảng ngày thành from / to
export const orderPageQuery = (f: OrderFilters, page: number, limit: number) =>
  new URLSearchParams(
    Object.entries({
      q: f.q,
      status: f.status,
      payment: f.payment,
      from: f.range?.[0],
      to: f.range?.[1],
      sort: f.sort,
      late: f.late ? "1" : undefined,
      wholesale: f.wholesale ? "1" : undefined,
      page: String(page),
      limit: String(limit),
    }).filter((e): e is [string, string] => !!e[1]),
  ).toString();

// Chế độ dữ liệu trong máy (e2e): tính cùng dạng như BE
export function localOrderPage(list: Order[], f: OrderFilters, page: number, limit: number): OrderPage {
  const filtered = applyOrderFilters(list, f);
  const counts = { all: list.length } as OrderPage["counts"];
  for (const o of list) counts[o.status] = (counts[o.status] ?? 0) + 1;
  return {
    items: filtered.slice((page - 1) * limit, page * limit),
    total: filtered.length,
    counts,
    summary: {
      late: realOrders(list).filter((o) => deadline(o)?.tone === "danger").length,
      toCollect: realOrders(list)
        .filter((o) => !["pending", "cancelled"].includes(o.status))
        .reduce((s, o) => s + remaining(o), 0),
    },
  };
}
