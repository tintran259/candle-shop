import { Alert, App, Col, Flex, Form, Input, Row, Select, Typography, type FormInstance } from "antd";
import { useMemo, useState } from "react";
import { AddressField } from "@/components/form/address-input";
import { loadAdmin } from "@/lib/address/admin";
import { tidyAddress } from "@/lib/address/detect";
import { PasteButton, PasteCustomer } from "@/components/orders/order-form/paste-customer";
import type { PastedCustomer } from "@/lib/orders/paste";
import { FormSection } from "@/components/form/form-section";
import { searchFilter, type OrderFormValues } from "@/components/orders/order-form/model";
import { phoneKey } from "@/lib/customers/stats";
import type { Customer } from "@/lib/customers/types";
import { channelLabels, orderChannels } from "@/lib/orders/create";
import { failedDeliveries } from "@/lib/orders/labels";
import type { Order } from "@/lib/orders/types";
import { fold } from "@/lib/search";

type Props = {
  form: FormInstance<OrderFormValues>;
  customers: Customer[];
  // Điền tên, SĐT, email, địa chỉ của khách đã chọn
  fromCustomer: (id?: string) => Partial<OrderFormValues>;
  editing: boolean;
  // Hồ sơ khách theo số điện thoại đang nhập, và các đơn trước của số đó
  profile?: Customer;
  phone: string;
  previous: Order[];
};

// Khối Khách hàng: chọn khách đã có hoặc nhập khách mới (hồ sơ gộp theo số điện thoại)
export function CustomerFields({ form, customers, fromCustomer, editing, profile, phone, previous }: Props) {
  const { message } = App.useApp();
  const [pasting, setPasting] = useState(false);
  // Form vẽ lại mỗi phím gõ: danh sách khách chỉ dựng lại khi kho khách đổi
  const customerOptions = useMemo(() => customers.map((c) => ({ value: c.id, search: `${c.name} ${c.phone} ${phoneKey(c.phone)}`, label: `${c.name} · ${c.phone}` })), [customers]);
  const filterCustomer = useMemo(() => searchFilter(fold), []);
  // Điền các ô nhận ra được; địa chỉ ghép gọn "số nhà, tên đường, Phường …, Tỉnh …" + mã (ô địa chỉ hiện số nhà + các ô chọn)
  const apply = async (v: PastedCustomer) => {
    const admins = await Promise.all([loadAdmin("new"), loadAdmin("old")])
      .then(([n, o]) => ({ new: n, old: o }))
      .catch(() => ({}));
    const addr = v.address ? tidyAddress(admins, v.address) : undefined;
    // Phần dư của tin nối vào Ghi chú của khách, không đè chữ đã có (ô ghi chú tối đa 300 ký tự)
    const old = (form.getFieldValue("note") as string | undefined)?.trim() ?? "";
    const note = v.note && !old.includes(v.note) ? [old, v.note].filter(Boolean).join("\n").slice(0, 300) : undefined;
    const values: Partial<OrderFormValues> = {
      ...(v.name && { name: v.name }),
      ...(v.phone && { phone: v.phone, customerId: undefined }),
      ...(v.email && { email: v.email }),
      ...(v.channel && !editing && { channel: v.channel }),
      ...(addr && { address: addr.address, area: addr.area }),
      ...(note && { note }),
      ...(v.greetingCode && !editing && { greetingCode: v.greetingCode }),
    };
    form.setFieldsValue(values);
    form.validateFields(Object.keys(values).filter((k) => k !== "customerId" && k !== "area") as (keyof OrderFormValues)[]).catch(() => undefined);
    message.success(`Đã điền ${Object.keys(values).filter((k) => k !== "customerId" && k !== "area").length} ô từ tin nhắn`);
  };
  return (
    <FormSection title="Khách hàng" description="Chọn khách đã có để điền nhanh, hoặc nhập khách mới — hồ sơ khách gộp theo số điện thoại.">
      <Flex className="paste-entry" align="center" justify="space-between" gap={8} wrap>
        <Typography.Text type="secondary" style={{ fontSize: 13 }}>
          Có tin nhắn của khách? Dán vào — tự điền tên, SĐT, {editing ? "" : "kênh đặt, "}địa chỉ.
        </Typography.Text>
        <PasteButton onClick={() => setPasting(true)} />
      </Flex>
      <PasteCustomer open={pasting} onClose={() => setPasting(false)} onApply={apply} creating={!editing} />
      <Form.Item name="customerId" label="Khách đã có">
        <Select
          allowClear
          showSearch
          placeholder="Tìm theo tên hoặc số điện thoại…"
          filterOption={filterCustomer}
          options={customerOptions}
          onChange={(id?: string) => id && form.setFieldsValue(fromCustomer(id))}
        />
      </Form.Item>
      <Row gutter={16}>
        <Col xs={24} sm={12}>
          <Form.Item name="name" label="Tên khách" rules={[{ required: true, whitespace: true, message: "Nhập tên khách." }]}>
            <Input maxLength={60} placeholder="VD: Nguyễn Minh Anh" />
          </Form.Item>
        </Col>
        <Col xs={24} sm={12}>
          <Form.Item
            name="phone"
            label="Số điện thoại"
            rules={[
              { required: true, message: "Nhập số điện thoại." },
              { validator: (_, value?: string) => (!value || /^\d{9,11}$/.test(phoneKey(value)) ? Promise.resolve() : Promise.reject(new Error("Số điện thoại 9–11 chữ số."))) },
            ]}
          >
            <Input maxLength={16} inputMode="tel" placeholder="VD: 0912 345 678" />
          </Form.Item>
        </Col>
        <Col xs={24} sm={12}>
          <Form.Item name="email" label="Email" rules={[{ type: "email", message: "Email chưa đúng." }]}>
            <Input maxLength={80} placeholder="Không bắt buộc" />
          </Form.Item>
        </Col>
        {!editing && (
          <Col xs={24} sm={12}>
            <Form.Item name="channel" label="Khách đặt qua">
              <Select options={orderChannels.map((c) => ({ value: c, label: channelLabels[c] }))} />
            </Form.Item>
          </Col>
        )}
      </Row>
      <AddressField form={form} name="address" areaName="area" label="Địa chỉ giao" required="Nhập địa chỉ giao." style={{ marginBottom: profile || phone.length >= 9 ? 12 : 0 }} />
      {profile?.blocked ? (
        <Alert type="error" showIcon title={`${profile.name} đang bị chặn đặt hàng`} description={profile.blockReason} />
      ) : profile ? (
        <Alert
          type="info"
          showIcon
          title={`Số này thuộc hồ sơ ${profile.name} · ${previous.filter((o) => o.status !== "cancelled").length} đơn trước${failedDeliveries(previous) ? ` · ${failedDeliveries(previous)} lần giao không thành` : ""}`}
        />
      ) : phone.length >= 9 ? (
        <Alert type="success" showIcon title={`Khách mới — tạo hồ sơ khách khi ${editing ? "lưu" : "tạo đơn"}.`} />
      ) : null}
    </FormSection>
  );
}
