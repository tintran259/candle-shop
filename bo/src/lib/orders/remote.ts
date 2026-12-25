// Đơn hàng ở chế độ BE (docs/api.md#đơn-hàng): đổi dữ liệu BO đang dùng sang dữ liệu gửi lên API.
// BE tự làm các việc đi kèm (giữ / trừ / hoàn Kho, lượt mã giảm giá, hồ sơ khách, sản phẩm hủy đơn), BO không làm lại
import { api } from "@/lib/api";
import type { EditOrderInput } from "@/lib/orders/edit";
import { createBody, editBody } from "@/lib/orders/payload";
import type { Order, Shipment } from "@/lib/orders/types";

export const createOrder = (o: Order, allowShort?: boolean) => api<{ order: Order }>("POST", "/admin/orders", createBody(o, allowShort));

export const editOrder = (id: string, input: EditOrderInput) => api<{ order: Order; changes: string[] }>("PUT", `/admin/orders/${id}`, editBody(input));

export const shipBody = (s: Shipment) => ({ carrierId: s.carrierId, trackingCode: s.trackingCode, cost: s.cost });

// Thao tác đổi trạng thái / giao hàng / hoàn tiền: trả đơn sau khi đổi
export const orderAction = (id: string, method: "POST" | "PUT" | "PATCH", action: string, body?: object) => api<Order>(method, `/admin/orders/${id}/${action}`, body);
