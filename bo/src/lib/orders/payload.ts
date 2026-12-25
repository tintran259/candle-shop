// Đơn trong BO → thân gửi lên API (docs/api.md#đơn-hàng). Chỉ đổi dữ liệu, không gọi mạng (lib/orders/remote.ts gọi)
import { boChannel, channelLabels, type OrderChannel } from "@/lib/orders/create";
import type { EditOrderInput } from "@/lib/orders/edit";
import type { Order, OrderItem } from "@/lib/orders/types";

const line = (i: OrderItem) =>
  i.unit
    ? { kind: "material", materialId: i.recipe?.[0]?.materialId, price: i.price, quantity: i.quantity }
    : i.custom
      ? { kind: "custom", name: i.name, custom: i.custom, recipe: i.recipe ?? [], price: i.price, quantity: i.quantity }
      : { kind: "product", productId: i.productId, name: i.name, image: i.image, price: i.price, quantity: i.quantity };

// "Tạo đơn tại BO · Zalo" → "zalo"
const channelOf = (o: Order): OrderChannel => {
  const label = boChannel(o.history[0]?.note);
  return (Object.entries(channelLabels).find(([, l]) => l === label)?.[0] as OrderChannel | undefined) ?? "other";
};

// Đơn BO vừa dựng (buildOrder) → POST /admin/orders. Khách bị chặn đã được admin xác nhận "Vẫn tạo đơn" trước đó
// Thân POST /admin/orders (cũng dùng cho nhập Excel)
export const createBody = (o: Order, allowShort?: boolean) => ({
  id: o.id,
  customer: o.customer,
  shippingAddress: o.shippingAddress,
  shippingArea: o.shippingArea,
  shippingMethod: o.shippingMethod,
  shippingFee: o.shippingFee,
  carrierId: o.carrier?.id,
  lines: o.items.map(line),
  supplies: o.supplies?.map(({ materialId, quantity, price }) => ({ materialId, quantity, price })),
  discountCode: o.discountCode,
  wholesale: o.wholesale,
  paymentPlan: o.paymentPlan,
  depositPercent: o.depositPercent,
  paymentMethod: o.paymentMethod,
  received: o.status === "paid",
  transactionId: o.payments[0]?.transactionId,
  readyDate: o.readyDate,
  channel: channelOf(o),
  note: o.note,
  internalNote: o.internalNote,
  allowBlocked: true,
  allowShort,
});

// Thân PUT /admin/orders/:id (cũng dùng cho nhập Excel)
export const editBody = (input: EditOrderInput) => ({
  customer: input.customer,
  shippingAddress: input.shippingAddress,
  shippingArea: input.shippingArea,
  shippingMethod: input.shipping?.id,
  carrierId: input.carrier?.id,
  shippingFee: Math.max(0, Math.round(input.shippingFee)),
  readyDate: input.readyDate,
  ...(input.lines && {
    lines: input.lines.map((l) =>
      line({
        id: "",
        productId: l.kind === "product" ? l.productId : undefined,
        name: l.name ?? "",
        image: l.image,
        price: Math.round(l.price ?? 0),
        quantity: Math.round(l.quantity ?? 1),
        custom: l.kind === "custom" ? l.custom : undefined,
        recipe: l.recipe,
        unit: l.kind === "material" ? l.unit : undefined,
      }),
    ),
    discountCode: input.discount?.discount?.code ?? "",
    wholesale: input.wholesale,
    supplies: (input.supplies ?? []).map(({ materialId, quantity, price }) => ({ materialId, quantity, price })),
  }),
  note: input.note ?? "",
  internalNote: input.internalNote ?? "",
  allowShort: input.allowShort,
});
