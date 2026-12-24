import type { FormInstance } from "antd";
import { App } from "antd";
import dayjs from "dayjs";
import { useEffect, useRef, useState } from "react";
import { guestProfile, type OrderFormValues } from "@/components/orders/order-form/model";
import { staffName } from "@/lib/auth";
import type { CustomersApi } from "@/hooks/use-customers";
import { releaseDiscount } from "@/hooks/use-discounts";
import { saveOrderDraft } from "@/hooks/use-order-draft";
import type { OrdersApi } from "@/hooks/use-orders";
import type { Customer } from "@/lib/customers/types";
import type { Discount } from "@/lib/discounts/types";
import { ApiError } from "@/lib/api";
import { REMOTE } from "@/lib/data-mode";
import { buildOrder, type DiscountResult } from "@/lib/orders/create";
import { recentDuplicate } from "@/lib/orders/duplicates";
import type { shortages } from "@/lib/orders/materials";
import type { Order } from "@/lib/orders/types";
import { toSupplies } from "@/lib/orders/supplies";
import type { MaterialMap } from "@/lib/inventory/stock";
import type { Carrier, ShippingOption } from "@/lib/settings/types";

type Args = {
  open: boolean;
  form: FormInstance<OrderFormValues>;
  order?: Order;
  lockItems: boolean;
  discount: DiscountResult;
  shortage: ReturnType<typeof shortages>;
  profile?: Customer;
  // Đơn trước của số điện thoại này — báo khi có thể nhập trùng
  previous: Order[];
  shippingOptions: ShippingOption[];
  carriers: Carrier[];
  shippingFee: number;
  depositPercent: number;
  // Tồn kho (để chụp tên vật dụng kèm đơn)
  map: MaterialMap;
  orders: OrdersApi;
  customers: CustomersApi;
  patchDiscount: (id: string, patch: Partial<Discount>) => void;
  onClose: () => void;
  onCreated?: (orderId: string) => void;
};

// Tạo đơn mới hoặc lưu sửa đơn sau khi kiểm tra sản phẩm, mã giảm giá, Kho, khách bị chặn
export function useOrderSubmit(a: Args) {
  const { message, modal } = App.useApp();
  const { form, order, lockItems, discount, profile } = a;
  const editing = !!order;
  // Khóa ngay khi bấm (state đổi chậm một nhịp nên bấm đúp vẫn lọt): đang gửi hoặc đã tạo xong thì bỏ qua lần bấm sau. Chỉ mở lại khi tạo lỗi
  const locked = useRef(false);
  const [submitting, setSubmitting] = useState(false);
  // Đang gửi mà người dùng rời form (nút Back) thì tạo xong chỉ báo, không mở chi tiết đơn đè lên trang khác
  const visible = useRef(a.open);
  useEffect(() => {
    visible.current = a.open;
    return () => {
      visible.current = false;
    };
  }, [a.open]);

  // Khóa form, chờ gửi xong; lỗi thì báo và mở lại form với dữ liệu đã nhập
  const run = async (task: () => Promise<void>, failed: string) => {
    locked.current = true;
    setSubmitting(true);
    try {
      await task();
    } catch (e) {
      locked.current = false;
      setSubmitting(false);
      // 401: đã về trang đăng nhập, đơn nháp vẫn còn
      if (!(e instanceof ApiError && e.status === 401)) message.error(`${failed}: ${e instanceof Error ? e.message : "có lỗi, thử lại."} Thông tin đã nhập vẫn còn.`, 6);
    }
  };

  // Gửi đơn, chờ BE nhận rồi mới xóa nháp và báo đã tạo
  const create = async (values: OrderFormValues) => {
    const draft = buildOrder(
      {
        customer: { name: values.name, phone: values.phone, email: values.email ?? "" },
        shippingAddress: values.address,
        shippingArea: values.area,
        shipping: a.shippingOptions.find((o) => o.id === values.shippingMethod) ?? a.shippingOptions[0],
        carrier: a.carriers.find((c) => c.id === values.carrierId),
        shippingFee: a.shippingFee,
        depositPercent: a.depositPercent,
        lines: values.lines,
        supplies: toSupplies(values.supplies, a.map),
        discount,
        paymentPlan: values.paymentPlan,
        paymentMethod: values.paymentMethod,
        received: values.received,
        transactionId: values.transactionId,
        readyDate: values.readyDate.format("YYYY-MM-DD"),
        channel: values.channel,
        note: values.note,
        internalNote: values.internalNote,
        by: staffName(),
      },
      a.orders.orders,
    );
    const created = await a.orders.create(draft);
    // Khách chưa có hồ sơ (gộp theo SĐT) thì tạo hồ sơ khách vãng lai
    if (!profile && !REMOTE)
      a.customers.add({
        id: `cus-${created.id.replace("ord-", "")}`,
        name: created.customer.name,
        phone: created.customer.phone,
        email: created.customer.email,
        hasAccount: false,
        newsletter: false,
        tags: [],
        blocked: false,
        createdAt: created.createdAt,
      });
    if (discount.discount && !REMOTE) a.patchDiscount(discount.discount.id, { used: discount.discount.used + 1 });
    saveOrderDraft(null);
    message.success(`Đã tạo đơn ${created.code}${profile ? "" : " · thêm khách mới"}`);
    if (visible.current) a.onCreated?.(created.id);
  };

  // Lưu sửa đơn, chờ BE nhận rồi mới báo đã lưu và đóng form: mã giảm giá đổi thì trả lượt mã cũ, tính lượt mã mới
  const saveEdit = async (values: OrderFormValues) => {
    if (!order) return;
    const changes = await a.orders.edit(order.id, {
      customer: { name: values.name, phone: values.phone, email: values.email ?? "" },
      shippingAddress: values.address,
      shippingArea: values.area,
      shipping: a.shippingOptions.find((o) => o.id === values.shippingMethod),
      carrier: a.carriers.find((c) => c.id === values.carrierId),
      shippingFee: a.shippingFee,
      readyDate: values.readyDate.format("YYYY-MM-DD"),
      lines: lockItems ? undefined : values.lines,
      supplies: lockItems ? undefined : toSupplies(values.supplies, a.map),
      discount: lockItems ? undefined : discount,
      note: values.note,
      internalNote: values.internalNote,
    });
    const before = order.discountCode;
    const after = lockItems ? before : discount.discount?.code;
    if (changes.length && before !== after && !REMOTE) {
      if (before) releaseDiscount(before);
      if (!lockItems && discount.discount) a.patchDiscount(discount.discount.id, { used: discount.discount.used + 1 });
    }
    // Đổi sang số điện thoại chưa có hồ sơ: tạo hồ sơ khách vãng lai như lúc tạo đơn
    if (changes.length && !profile && !REMOTE) a.customers.add(guestProfile(values));
    if (changes.length) message.success(`Đã lưu ${changes.length} thay đổi của đơn ${order.code}`);
    else message.info("Không có thay đổi nào.");
    if (visible.current) a.onClose();
  };

  const send = (values: OrderFormValues) => run(() => create(values), "Chưa tạo được đơn");
  const submit = (validated: OrderFormValues) => {
    if (locked.current) return;
    // onFinish chỉ trả trường có ô nhập — lấy đủ cả loại dòng, tên / ảnh / giá / cấu hình
    const all = form.getFieldsValue(true) as OrderFormValues;
    const values = { ...all, ...validated, lines: all.lines ?? [], supplies: all.supplies };
    if (!lockItems && !values.lines.length) return message.error("Thêm ít nhất một sản phẩm.");
    if (discount.error) return message.error(`Mã giảm giá: ${discount.error}`);
    if (a.shortage.length) return message.error(`Kho không đủ ${a.shortage.map(({ m }) => m.name).join(", ")} — giảm số lượng hoặc đổi cấu hình.`);
    if (editing) return void run(() => saveEdit(values), "Chưa lưu được thay đổi");
    // Cần xác nhận: khách bị chặn, hoặc vừa có đơn y hệt (chỉ hỏi, không chặn — khách có thể đặt thêm thật)
    const twin = recentDuplicate(a.previous, values.lines);
    const warnings = [
      profile?.blocked && { title: `${profile.name} đang bị chặn đặt hàng`, content: profile.blockReason ? `Lý do: ${profile.blockReason}` : "Vẫn tạo đơn cho khách này?" },
      twin && {
        title: `Có thể trùng với đơn ${twin.code}`,
        content: `Khách này vừa có đơn giống hệt sản phẩm, đặt lúc ${dayjs(twin.createdAt).format("HH:mm DD/MM")}. Chỉ tạo tiếp nếu khách đặt thêm thật.`,
      },
    ].filter((w) => !!w);
    if (!warnings.length) return void send(values);
    locked.current = true;
    modal.confirm({
      title: warnings[0].title,
      content: warnings.map((w, i) => (i ? `${w.title}. ${w.content}` : w.content)).join(" "),
      okText: "Vẫn tạo đơn",
      okButtonProps: { danger: true },
      cancelText: "Xem lại",
      onOk: () => void send(values),
      onCancel: () => {
        locked.current = false;
      },
    });
  };
  return { submit, submitting };
}
