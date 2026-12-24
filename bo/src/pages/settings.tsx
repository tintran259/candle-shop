import { ReloadOutlined } from "@ant-design/icons";
import { AddressField } from "@/components/form/address-input";
import { App, Button, Col, Flex, Form, Grid, Input, InputNumber, Popconfirm, Row, Typography } from "antd";
import { useEffect, useState } from "react";
import { useBlocker } from "react-router";
import { FormSection } from "@/components/form/form-section";
import { MoneyInput } from "@/components/money-input";
import { SettingsSkeleton } from "@/components/skeletons";
import { useSaving } from "@/hooks/use-saving";
import { useSettings } from "@/hooks/use-settings";
import { defaultSettings, type ShopSettings } from "@/lib/settings/types";
import { useTitle } from "@/lib/use-title";
import { PageHeader } from "@/components/page-header";
import { Preview } from "@/components/settings/settings-preview";
import { BackupSection } from "@/components/settings/backup-section";
import { ResetSection } from "@/components/settings/reset-section";
import { SessionSection } from "@/components/settings/session-section";
import { CarrierFields } from "@/components/settings/carrier-fields";
import { SocialFields } from "@/components/settings/social-fields";
import { SupplyRows } from "@/components/orders/supply-rows";
import { toDrafts, toSupplies, type SupplyDraft } from "@/lib/orders/supplies";
import { useInventory } from "@/hooks/use-inventory";
import { toMap } from "@/lib/inventory/stock";
import { ShippingOptionFields } from "@/components/settings/shipping-option-fields";

export function SettingsPage() {
  useTitle("Cài đặt");
  const { settings, loading, save } = useSettings();
  if (loading) return <SettingsSkeleton />;
  return <SettingsForm settings={settings} save={save} />;
}

function SettingsForm({ settings, save }: { settings: ShopSettings; save: (s: ShopSettings) => Promise<void> }) {
  const { modal } = App.useApp();
  const { saving, run } = useSaving();
  const [form] = Form.useForm<ShopSettings>();
  const [dirty, setDirty] = useState(false);
  const { materials } = useInventory();
  const phone = Grid.useBreakpoint().sm === false;
  const values = (Form.useWatch([], { form, preserve: true }) ?? settings) as ShopSettings;

  // Rời trang khi còn thay đổi chưa lưu thì hỏi lại
  // Mở từ link có # (vd Tạo đơn › Sửa danh sách mặc định → #vat-dung-kem-don): cuộn tới mục đó
  useEffect(() => {
    if (window.location.hash) document.getElementById(window.location.hash.slice(1))?.scrollIntoView({ block: "start" });
  }, []);

  const blocker = useBlocker(dirty);
  useEffect(() => {
    if (blocker.state !== "blocked") return;
    modal.confirm({
      title: "Bỏ các thay đổi chưa lưu?",
      okText: "Bỏ thay đổi",
      okButtonProps: { danger: true },
      cancelText: "Tiếp tục sửa",
      onOk: () => blocker.proceed(),
      onCancel: () => blocker.reset(),
    });
  }, [blocker, modal]);

  const finish = async () => {
    // getFieldsValue(true): lấy cả id của phương thức — trường không có ô nhập nên onFinish bỏ mất
    const v = form.getFieldsValue(true) as ShopSettings;
    const next: ShopSettings = {
      ...v,
      shippingOptions: v.shippingOptions.map((o) => ({ ...o, name: o.name.trim() })),
      sender: {
        name: v.sender.name?.trim() ?? "",
        phone: v.sender.phone?.trim() ?? "",
        address: v.sender.address?.trim() ?? "",
        area: v.sender.address?.trim() ? v.sender.area : undefined,
        geo: v.sender.address?.trim() ? v.sender.geo : undefined,
      },
      carriers: v.carriers.map((c) => ({ ...c, name: c.name.trim(), trackingUrl: c.trackingUrl?.trim() || undefined })),
      socials: (v.socials ?? []).map((s) => ({ ...s, label: s.label?.trim() ?? "", url: s.url.trim() })),
      orderSupplies: toSupplies(v.orderSupplies as SupplyDraft[] | undefined, toMap(materials)).map(({ materialId, quantity, price }) => ({ materialId, quantity, price })),
    };
    if (await run(() => save(next), "Đã lưu cài đặt. Áp dụng cho đơn tạo từ bây giờ.")) setDirty(false);
  };

  return (
    <Form
      form={form}
      layout="vertical"
      initialValues={{ ...settings, orderSupplies: toDrafts(settings.orderSupplies) }}
      onFinish={finish}
      onValuesChange={() => setDirty(true)}
      scrollToFirstError={{ behavior: "smooth", block: "center", focus: true }}
    >
      <Flex vertical gap={16}>
        <PageHeader
          title="Cài đặt"
          description={<>Tiền cọc, công suất xưởng, giá bán, giao hàng và phí vận chuyển. Đổi ở đây chỉ áp dụng cho đơn mới, đơn cũ giữ nguyên.</>}
          actions={
            <>
              {dirty && !phone && (
                <Typography.Text type="secondary" style={{ fontSize: 13 }}>
                  Có thay đổi chưa lưu
                </Typography.Text>
              )}
              <div className="mobile-dock">
                <Popconfirm
                  title="Khôi phục mặc định?"
                  description="Điền lại các giá trị mặc định. Chỉ có hiệu lực khi bấm Lưu."
                  okText="Khôi phục"
                  cancelText="Hủy"
                  onConfirm={() => {
                    form.setFieldsValue(defaultSettings);
                    setDirty(true);
                  }}
                >
                  <Button icon={<ReloadOutlined />}>Mặc định</Button>
                </Popconfirm>
                <Button type="primary" htmlType="submit" loading={saving} disabled={!dirty}>
                  {dirty ? "Lưu cài đặt" : "Đã lưu"}
                </Button>
              </div>
            </>
          }
        />

        <Row gutter={[16, 16]} align="top">
          <Col xs={24} lg={16}>
            <Flex vertical gap={16}>
              <FormSection title="Đặt cọc" description="Khách chọn đặt cọc thì trả trước phần này. Tính trên tiền hàng (sau giảm giá), không gồm phí vận chuyển; còn lại và phí giao thu khi giao.">
                <Form.Item name="depositPercent" label="Mức cọc" rules={[{ required: true, type: "number", min: 1, max: 99, message: "Nhập từ 1 đến 99%." }]} style={{ marginBottom: 0 }}>
                  <InputNumber min={1} max={99} precision={0} suffix="%" aria-label="Mức cọc" style={{ width: 160 }} />
                </Form.Item>
              </FormSection>

              <FormSection title="Xưởng" description="Dùng để gợi ý ngày làm xong khi tạo, sửa đơn và báo ngày quá tải. Chỉ cảnh báo, không chặn nhận đơn.">
                <Row gutter={[16, 16]}>
                  <Col xs={24} sm={12}>
                    <Form.Item
                      name="dailyCapacity"
                      label="Số cây làm được mỗi ngày"
                      extra="Tính theo số cây của đơn chưa làm xong, theo ngày làm xong. 0 = không giới hạn."
                      rules={[{ required: true, type: "number", min: 0, max: 1000, message: "Nhập từ 0 đến 1.000 cây." }]}
                      style={{ marginBottom: 0 }}
                    >
                      <InputNumber min={0} max={1000} precision={0} suffix="cây" aria-label="Số cây làm được mỗi ngày" style={{ width: "100%" }} />
                    </Form.Item>
                  </Col>
                  <Col xs={24} sm={12}>
                    <Form.Item
                      name="leadDays"
                      label="Số ngày làm tối thiểu"
                      extra="Ngày làm xong gợi ý sớm nhất là hôm nay cộng số ngày này."
                      rules={[{ required: true, type: "number", min: 0, max: 30, message: "Nhập từ 0 đến 30 ngày." }]}
                      style={{ marginBottom: 0 }}
                    >
                      <InputNumber min={0} max={30} precision={0} suffix="ngày" aria-label="Số ngày làm tối thiểu" style={{ width: "100%" }} />
                    </Form.Item>
                  </Col>
                </Row>
              </FormSection>

              <FormSection title="Giá bán" description="So giá bán (sản phẩm, nến theo yêu cầu, đơn hàng) với giá vốn nguyên liệu trong Kho. Chỉ cảnh báo và gợi ý, không tự đổi giá.">
                <Row gutter={[16, 16]}>
                  <Col xs={24} sm={12}>
                    <Form.Item
                      name="minMargin"
                      label="Lãi tối thiểu"
                      extra="Sản phẩm, nến theo yêu cầu hoặc đơn lãi thấp hơn mức này có cảnh báo."
                      rules={[{ required: true, type: "number", min: 0, max: 95, message: "Nhập từ 0 đến 95%." }]}
                      style={{ marginBottom: 0 }}
                    >
                      <InputNumber min={0} max={95} precision={0} suffix="%" aria-label="Lãi tối thiểu" style={{ width: "100%" }} />
                    </Form.Item>
                  </Col>
                  <Col xs={24} sm={12}>
                    <Form.Item
                      name="priceMarkup"
                      label="Hệ số gợi ý giá"
                      extra="Gợi ý giá bán = giá vốn × hệ số, không thấp hơn mức lãi tối thiểu, làm tròn lên 5.000&nbsp;₫."
                      rules={[{ required: true, type: "number", min: 1, max: 20, message: "Nhập từ 1 đến 20." }]}
                      style={{ marginBottom: 0 }}
                    >
                      <InputNumber min={1} max={20} step={0.1} precision={1} prefix="×" aria-label="Hệ số gợi ý giá" style={{ width: "100%" }} />
                    </Form.Item>
                  </Col>
                </Row>
              </FormSection>

              <FormSection title="Giao hàng" description="Áp dụng khi giao không thành.">
                <Row gutter={16}>
                  <Col xs={24} sm={12}>
                    <Form.Item
                      name="maxDeliveryAttempts"
                      label="Số lần giao tối đa"
                      extra="Hết số lần này thì đơn chuyển sang hoàn về."
                      rules={[{ required: true, type: "number", min: 1, max: 10, message: "Nhập từ 1 đến 10 lần." }]}
                    >
                      <InputNumber min={1} max={10} precision={0} suffix="lần" aria-label="Số lần giao tối đa" style={{ width: "100%" }} />
                    </Form.Item>
                  </Col>
                  <Col xs={24} sm={12}>
                    <Form.Item name="resendFee" label="Phí gửi lại đơn" extra="Khách trả khi gửi lại đơn đã hoàn về." rules={[{ required: true, message: "Nhập phí gửi lại." }]}>
                      <MoneyInput aria-label="Phí gửi lại đơn" />
                    </Form.Item>
                  </Col>
                </Row>
              </FormSection>

              <ShippingOptionFields />

              <div id="vat-dung-kem-don">
                <FormSection
                  title="Vật dụng kèm đơn"
                  description="Danh sách mặc định (hộp đóng gói, thiệp…): nút “Thêm vật dụng mặc định” ở Tạo đơn thêm cả danh sách, sửa / xóa từng dòng trên đơn. Bật “Tính tiền khách” cho vật dụng luôn bán kèm (vd hũ trứng 30.000&nbsp;₫); tắt là tặng — shop chịu giá nhập. Chỉ nguyên liệu theo dõi tồn."
                >
                  <SupplyRows name="orderSupplies" empty="Chưa có vật dụng mặc định." />
                </FormSection>
              </div>

              <FormSection title="Người gửi" description="In trên nhãn giao hàng và phiếu đơn. Số điện thoại cũng hiện trên web: nút “Liên hệ đặt nến” mở Zalo theo số này.">
                <Row gutter={16}>
                  <Col xs={24} sm={12}>
                    <Form.Item name={["sender", "name"]} label="Tên shop" rules={[{ required: true, whitespace: true, message: "Nhập tên shop." }]}>
                      <Input maxLength={60} aria-label="Tên shop" />
                    </Form.Item>
                  </Col>
                  <Col xs={24} sm={12}>
                    <Form.Item name={["sender", "phone"]} label="Số điện thoại" rules={[{ pattern: /^[\d\s+.()-]{8,20}$/, message: "Số điện thoại không đúng." }]}>
                      <Input maxLength={20} inputMode="tel" placeholder="VD: 0901 234 567" aria-label="Số điện thoại người gửi" />
                    </Form.Item>
                  </Col>
                </Row>
                <AddressField form={form} name={["sender", "address"]} areaName={["sender", "area"]} label="Địa chỉ lấy hàng" style={{ marginBottom: 0 }} />
              </FormSection>

              <CarrierFields />

              <SocialFields />

              <BackupSection />

              <SessionSection />

              <ResetSection />
            </Flex>
          </Col>

          <Col xs={24} lg={8}>
            <Preview values={values} />
          </Col>
        </Row>
      </Flex>
    </Form>
  );
}
