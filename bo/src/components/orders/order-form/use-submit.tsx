import type { FormInstance } from "antd";
import { App, Button, Flex } from "antd";
import dayjs from "dayjs";
import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router";
import { guestProfile, type OrderFormValues } from "@/components/orders/order-form/model";
import { staffName } from "@/lib/auth";
import type { CustomersApi } from "@/hooks/use-customers";
import { releaseDiscount } from "@/hooks/use-discounts";
import { useGreetings } from "@/hooks/use-greetings";
import { greetingProblem } from "@/lib/greetings/types";
import { flushOrderDraft, saveOrderDraft } from "@/hooks/use-order-draft";
import type { OrdersApi } from "@/hooks/use-orders";
import type { Customer } from "@/lib/customers/types";
import type { Discount } from "@/lib/discounts/types";
import { ApiError } from "@/lib/api";
import { REMOTE } from "@/lib/data-mode";
import { buildOrder, type DiscountResult } from "@/lib/orders/create";
import { recentDuplicate } from "@/lib/orders/duplicates";
import type { shortages } from "@/lib/orders/materials";
import type { Order } from "@/lib/orders/types";
import { formatNumber } from "@/lib/format";
import { roundQty, unitLabel } from "@/lib/units";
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
  const navigate = useNavigate();
  const { form, order, lockItems, discount, profile } = a;
  const editing = !!order;
  const greetings = useGreetings();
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

  // Đơn đã tạo xong mới gắn thiệp (cần mã đơn); gắn lỗi thì chỉ báo — đơn vẫn giữ, gắn lại ở mục Thiệp trong chi tiết đơn. Trả tên người nhận nếu gắn được
  const attachGreeting = async (raw: string | undefined, orderCode: string) => {
    if (!raw?.trim()) return null;
    try {
      const g = await greetings.findByCode(raw);
      const problem = greetingProblem(g, raw);
      if (problem || !g) throw new Error(problem ?? "");
      await greetings.update(g.id, { orderCode });
      return g.to;
    } catch (e) {
      message.warning(`Đơn ${orderCode} đã tạo nhưng chưa gắn được thiệp: ${e instanceof Error ? e.message : "thử lại"} Gắn lại ở mục Thiệp lời chúc trong chi tiết đơn.`, 8);
      return null;
    }
  };

  // Gửi đơn, chờ BE nhận rồi mới xóa nháp và báo đã tạo
  const short = a.shortage.length > 0;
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
        wholesale: values.wholesale,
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
    const created = await a.orders.create(draft, short);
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
    const card = await attachGreeting(values.greetingCode, created.code);
    message.success(`Đã tạo đơn ${created.code}${profile ? "" : " · thêm khách mới"}${card ? ` · gắn thiệp gửi ${card}` : ""}`);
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
      wholesale: lockItems ? undefined : (values.wholesale ?? null),
      note: values.note,
      internalNote: values.internalNote,
      allowShort: short,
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
    // Cần xác nhận: Kho thiếu (vẫn nhận, mua thêm rồi mới làm được), khách bị chặn, hoặc vừa có đơn y hệt (khách có thể đặt thêm thật)
    const twin = !editing && recentDuplicate(a.previous, values.lines);
    const warnings = [
      short && {
        title: "Kho không đủ nguyên liệu",
        content: `Cần mua thêm ${a.shortage.map(({ m, need }) => `${m.name} ${formatNumber(roundQty(need - m.stock))} ${unitLabel[m.unit]}`).join(", ")}. Đơn vẫn nhận được, có đủ nguyên liệu mới Bắt đầu làm.`,
      },
      !editing && profile?.blocked && { title: `${profile.name} đang bị chặn đặt hàng`, content: profile.blockReason ? `Lý do: ${profile.blockReason}` : "Vẫn tạo đơn cho khách này?" },
      twin && {
        title: `Có thể trùng với đơn ${twin.code}`,
        content: `Khách này vừa có đơn giống hệt sản phẩm, đặt lúc ${dayjs(twin.createdAt).format("HH:mm DD/MM")}. Chỉ tạo tiếp nếu khách đặt thêm thật.`,
      },
    ].filter((w) => !!w);
    const go = () => (editing ? void run(() => saveEdit(values), "Chưa lưu được thay đổi") : void send(values));
    if (!warnings.length) return go();
    locked.current = true;
    // Thiếu nguyên liệu lúc tạo đơn: sang Kho nhập trước, đơn đang nhập giữ thành đơn nháp
    const toStock = async () => {
      dialog.destroy();
      if (await flushOrderDraft()) message.info("Đã lưu nháp đơn — nhập kho xong, vào Đơn hàng bấm Tiếp tục đơn nháp.", 6);
      void navigate("/inventory");
    };
    const dialog = modal.confirm({
      title: warnings[0].title,
      content: warnings.map((w, i) => (i ? `${w.title}. ${w.content}` : w.content)).join(" "),
      okText: editing ? "Vẫn lưu" : short && warnings.length === 1 ? "Vẫn nhận đơn" : "Vẫn tạo đơn",
      okButtonProps: { danger: !short },
      cancelText: "Xem lại",
      footer: (_, { OkBtn, CancelBtn }) => (
        <Flex justify="flex-end" gap={8} wrap>
          <CancelBtn />
          {short && !editing && <Button onClick={() => void toStock()}>Lưu nháp, sang Kho</Button>}
          <OkBtn />
        </Flex>
      ),
      onOk: go,
      onCancel: () => {
        locked.current = false;
      },
    });
  };
  return { submit, submitting };
}
