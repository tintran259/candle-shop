// Chạy nhập đơn từ Excel (docs/pages/orders.md#nhập-excel): đơn mới đi đúng đường Tạo đơn rồi chuyển bước tới trạng thái trong file,
// đơn có mã thì Sửa đơn (chỉ khi có thay đổi) rồi chuyển bước tiến. Chế độ BE: gửi một lần POST /admin/orders/import, BE làm lần lượt từng đơn
// (trừ Kho, ghi thu tiền như thao tác tay) và trả kết quả từng đơn. Chế độ local (e2e): chạy ngay bằng các thao tác của kho đơn hàng
import dayjs from "dayjs";
import { currentOrders, type OrdersApi } from "@/hooks/use-orders";
import { api } from "@/lib/api";
import { staffName } from "@/lib/auth";
import { REMOTE } from "@/lib/data-mode";
import { refreshStores } from "@/lib/local-store";
import { buildOrder, type DraftLine } from "@/lib/orders/create";
import { applyEdit, type EditOrderInput } from "@/lib/orders/edit";
import { stepsTo, type ImportOrder } from "@/lib/orders/import";
import { createBody, editBody } from "@/lib/orders/payload";
import type { Order, OrderStatus } from "@/lib/orders/types";
import type { Product } from "@/lib/products/types";
import type { ShopSettings } from "@/lib/settings/types";

export type ImportResult = { row: number; ok: boolean; code?: string; action: "create" | "update" | "none"; status?: OrderStatus; message?: string };
type Env = { settings: ShopSettings; products: Product[]; today: string };

const IMPORT_NOTE = "Nhập từ Excel";
const editable = (s: OrderStatus) => s === "pending" || s === "paid";
const draftLines = (o: ImportOrder, products: Product[]): DraftLine[] =>
  o.lines.map((l) => ({ kind: "product", productId: l.productId, name: l.name, image: products.find((p) => p.id === l.productId)?.images[0], price: l.price, quantity: l.quantity }));

// Đơn mới → đơn BO dựng như form Tạo đơn (kênh Khác, thu tiền mặt / chuyển khoản, ghi chú nội bộ "Nhập từ Excel" + mùi hương)
export function newOrder(o: ImportOrder, env: Env, orders: Order[]): Order {
  const shipping = env.settings.shippingOptions.find((s) => s.enabled) ?? env.settings.shippingOptions[0];
  return buildOrder(
    {
      customer: { name: o.name ?? "", phone: o.phone ?? "", email: "" },
      shippingAddress: o.address ?? "",
      shipping,
      carrier: o.carrier,
      shippingFee: o.shippingFee,
      depositPercent: o.depositPercent ?? env.settings.depositPercent,
      lines: draftLines(o, env.products),
      discount: { amount: 0 },
      paymentPlan: o.plan ?? "later",
      paymentMethod: "cod",
      received: o.received,
      readyDate: o.readyDate ?? env.today,
      channel: "other",
      internalNote: [IMPORT_NOTE, o.scentNote].filter(Boolean).join(" · "),
      by: staffName(),
    },
    orders,
  );
}

// Đơn có mã → dữ liệu Sửa đơn (ô trống giữ như cũ; sản phẩm chỉ đổi khi đơn còn Chờ thanh toán / Đã thanh toán). Không đổi gì → undefined
export function editInput(o: ImportOrder, ex: Order, env: Env): EditOrderInput | undefined {
  const lines = o.lines.length && editable(ex.status) ? draftLines(o, env.products) : undefined;
  const internal = o.scentNote && !ex.internalNote?.includes(o.scentNote) ? [ex.internalNote, o.scentNote].filter(Boolean).join(" · ") : ex.internalNote;
  const input: EditOrderInput = {
    customer: { name: o.name ?? ex.customer.name, phone: o.phone ?? ex.customer.phone, email: ex.customer.email },
    shippingAddress: o.address ?? ex.shippingAddress,
    shippingArea: o.address && o.address !== ex.shippingAddress ? undefined : ex.shippingArea,
    carrier: o.carrier,
    shippingFee: lines ? o.shippingFee : ex.shippingFee,
    readyDate: o.readyDate ?? ex.readyDate,
    lines,
    discount: lines ? { amount: 0 } : undefined,
    note: ex.note,
    internalNote: internal,
  };
  return applyEdit(ex, input, staffName()).changes.length ? input : undefined;
}

// Chạy ngay trên trình duyệt (chế độ local)
function runLocal(list: ImportOrder[], env: Env, api: OrdersApi): ImportResult[] {
  return list.map((o, i) => {
    let id: string;
    let action: ImportResult["action"] = "none";
    if (o.existing) {
      id = o.existing.id;
      const input = editInput(o, o.existing, env);
      if (input) {
        api.edit(id, input);
        action = "update";
      }
    } else {
      const created = { ...newOrder(o, env, currentOrders()), id: `ord-${Date.now().toString(36)}-${i}` };
      api.create(created);
      id = created.id;
      action = "create";
    }
    let order = currentOrders().find((x) => x.id === id)!;
    for (const step of stepsTo(order.status, o.target)) {
      if (step === "ship") {
        if (!order.carrier) return { row: o.row, ok: true, code: order.code, action, status: order.status, message: "Dừng ở Chờ giao — đơn chưa có hình thức giao." };
        api.ship(id, { carrierId: order.carrier.id, carrier: order.carrier.name, at: new Date().toISOString() });
      } else api.advance(id);
      order = currentOrders().find((x) => x.id === id)!;
      if (step !== "ship" && action === "none") action = "update";
    }
    return { row: o.row, ok: true, code: order.code, action, status: order.status };
  });
}

// Nhập các đơn không có lỗi. Trả kết quả từng đơn
export async function runImport(list: ImportOrder[], env: Env, ordersApi: OrdersApi): Promise<ImportResult[]> {
  const valid = list.filter((o) => !o.errors.length);
  if (!REMOTE) return runLocal(valid, env, ordersApi);
  const items = valid.map((o) => {
    if (o.existing) {
      const input = editInput(o, o.existing, env);
      return { row: o.row, id: o.existing.id, edit: input && editBody(input), target: o.target };
    }
    // Không gửi id: BE tự cấp (nhiều đơn tạo cùng lúc)
    const create = { ...createBody(newOrder(o, env, ordersApi.orders)), id: undefined };
    return { row: o.row, create, target: o.target };
  });
  const results = await api<ImportResult[]>("POST", "/admin/orders/import", { items });
  await refreshStores();
  return results;
}

export const todayYmd = () => dayjs().format("YYYY-MM-DD");
