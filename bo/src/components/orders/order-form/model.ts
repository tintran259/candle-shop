// Kiểu và hằng dùng chung của form Tạo / Sửa đơn (order-create-drawer.tsx)
import dayjs, { type Dayjs } from "dayjs";
import type { AddressArea } from "@/lib/address/admin";
import { toLines, type DraftLine, type OrderChannel } from "@/lib/orders/create";
import type { Discount } from "@/lib/discounts/types";
import type { Order, PaymentPlan, PaymentProvider, ShippingMethod } from "@/lib/orders/types";
import { toDrafts, type SupplyDraft } from "@/lib/orders/supplies";

// Hồ sơ khách vãng lai cho số điện thoại chưa có hồ sơ (sửa đơn đổi sang số mới)
export const guestProfile = (v: { name: string; phone: string; email?: string }) => ({
  id: `cus-${Date.now().toString(36)}`,
  name: v.name.trim(),
  phone: v.phone.trim(),
  email: v.email ?? "",
  hasAccount: false,
  newsletter: false,
  tags: [],
  blocked: false,
  createdAt: new Date().toISOString(),
});

export type OrderFormValues = {
  customerId?: string;
  name: string;
  phone: string;
  email?: string;
  address: string;
  // Mã hành chính của địa chỉ giao (ô địa chỉ tự nhận / chọn)
  area?: AddressArea;
  channel: OrderChannel;
  lines: DraftLine[];
  // Đơn sỉ: % chiết khấu đang tính vào giá các dòng (không có = bán lẻ), và ô nhập % (có lúc trống khi đang gõ)
  wholesale?: number;
  wholesaleInput?: number | null;
  // Vật dụng kèm đơn (hộp, thiệp…) — nguyên liệu trong Kho + lượng
  supplies?: SupplyDraft[];
  shippingMethod: ShippingMethod;
  carrierId?: string;
  shippingFee?: number;
  readyDate: Dayjs;
  discountCode?: string;
  paymentPlan: PaymentPlan;
  // % cọc của đơn này (điền sẵn theo Cài đặt), chỉ dùng khi Cọc
  depositPercent?: number;
  paymentMethod: PaymentProvider;
  received: boolean;
  transactionId?: string;
  note?: string;
  internalNote?: string;
  // Mã thiệp lời chúc khách gửi (chỉ form Tạo đơn) — tạo đơn xong gắn thiệp vào đơn
  greetingCode?: string;
};

// Lọc lựa chọn Select theo chuỗi search (không dấu)
export const searchFilter = (fold: (s: string) => string) => (input: string, o?: unknown) => fold((o as { search?: string })?.search ?? "").includes(fold(input.trim()));

// Sửa đơn: giá trị form ban đầu lấy từ đơn đã tạo
export const fromOrder = (order: Order): Partial<OrderFormValues> => ({
  name: order.customer.name,
  phone: order.customer.phone,
  email: order.customer.email,
  address: order.shippingAddress,
  area: order.shippingArea,
  lines: toLines(order.items),
  wholesale: order.wholesale,
  wholesaleInput: order.wholesale,
  supplies: toDrafts(order.supplies),
  shippingMethod: order.shippingMethod,
  carrierId: order.shipment?.carrierId ?? order.carrier?.id,
  shippingFee: order.shippingFee,
  readyDate: dayjs(order.readyDate),
  discountCode: order.discountCode,
  paymentPlan: order.paymentPlan,
  depositPercent: order.depositPercent,
  paymentMethod: order.paymentMethod,
  note: order.note,
  internalNote: order.internalNote,
});

// Sửa đơn giữ mã cũ: mã đã hợp lệ lúc đặt nên bỏ qua hạn dùng và số lượt (đơn này đã tính một lượt), chỉ kiểm tra lại đơn tối thiểu và phạm vi
export const discountPool = (discounts: Discount[], order?: Order) =>
  order?.discountCode
    ? discounts.map((d) =>
        d.code === order.discountCode
          ? { ...d, active: true, startsAt: "2000-01-01", endsAt: undefined, usageLimit: undefined, perCustomerLimit: undefined, firstOrderOnly: false, customerIds: undefined }
          : d,
      )
    : discounts;
