import { IdcardOutlined } from "@ant-design/icons";
import { App, Button, Flex, Form, Grid, Input, Modal, Select, Typography } from "antd";
import { useState } from "react";
import { useCategories } from "@/hooks/use-categories";
import { useConcepts } from "@/hooks/use-concepts";
import { useProducts } from "@/hooks/use-products";
import { useSettings } from "@/hooks/use-settings";
import { productCards } from "@/lib/product-cards";

type Values = { ids: string[]; tagline: string };
const TAGLINE = "Nến thơm thủ công";

// Nút "Xuất thẻ sản phẩm" (docs/pages/product-cards.md): chọn sản phẩm (mặc định mọi mẫu đang bán, theo thứ tự trang Sản phẩm) → PDF A4 ngang,
// mỗi trang một thẻ mẫu A. Thiếu ảnh / thông số thì thẻ vẫn xuất, hộp nhắc trước
export function ProductCardsButton() {
  const { message } = App.useApp();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [form] = Form.useForm<Values>();
  const ids = (Form.useWatch("ids", form) as string[] | undefined) ?? [];
  const { products } = useProducts();
  const { categories } = useCategories();
  const { items: concepts } = useConcepts();
  const { settings } = useSettings();
  const narrow = Grid.useBreakpoint().sm === false;
  const active = products.filter((p) => p.status === "active").map((p) => p.id);
  const picked = products.filter((p) => ids.includes(p.id));
  const missing = picked.filter((p) => !p.dimensions || !p.weight).length;

  const exportPdf = async () => {
    const v = await form.validateFields();
    setBusy(true);
    try {
      const { downloadProductCards } = await import("./product-cards-export");
      await downloadProductCards(productCards(v.ids, products, categories, concepts), settings.sender.name || "2510 Candle", v.tagline?.trim() ?? "");
      message.success(`Đã tải file PDF ${v.ids.length} thẻ sản phẩm.`);
      setOpen(false);
    } catch {
      message.error("Không tạo được file PDF, thử lại.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <Button icon={<IdcardOutlined />} onClick={() => setOpen(true)}>
        Xuất thẻ sản phẩm
      </Button>
      <Modal
        open={open}
        title="Xuất thẻ sản phẩm"
        onCancel={() => setOpen(false)}
        width={narrow ? "100%" : 560}
        destroyOnHidden
        centered
        footer={
          <Flex align="center" gap={8}>
            <Typography.Text type="secondary" role="status" style={{ marginRight: "auto" }}>
              {ids.length ? `${ids.length} trang · A4 ngang` : "Chưa chọn sản phẩm"}
            </Typography.Text>
            <Button onClick={() => setOpen(false)}>Hủy</Button>
            <Button type="primary" icon={<IdcardOutlined />} loading={busy} disabled={!ids.length} onClick={exportPdf}>
              Tải PDF
            </Button>
          </Flex>
        }
      >
        <Typography.Paragraph type="secondary">Mỗi trang một sản phẩm: ảnh, tên, giá, kích thước, trọng lượng, nốt hương, thời gian cháy, loại sáp — gửi khách hoặc in.</Typography.Paragraph>
        <Form form={form} layout="vertical" requiredMark={false} initialValues={{ ids: active, tagline: TAGLINE }}>
          <Form.Item
            name="ids"
            label={
              <Flex gap={4} align="center" wrap>
                Sản phẩm
                <Button type="link" size="small" onClick={() => form.setFieldValue("ids", active)}>
                  Tất cả đang bán
                </Button>
                <Button type="link" size="small" onClick={() => form.setFieldValue("ids", [])}>
                  Bỏ chọn
                </Button>
              </Flex>
            }
            rules={[{ required: true, type: "array", min: 1, message: "Chọn ít nhất một sản phẩm." }]}
            extra={missing ? `${missing} sản phẩm chưa có kích thước hoặc trọng lượng — thẻ bỏ dòng đó. Điền ở Sửa sản phẩm.` : undefined}
          >
            <Select
              mode="multiple"
              allowClear
              aria-label="Sản phẩm"
              placeholder="Chọn sản phẩm"
              optionFilterProp="label"
              maxTagCount="responsive"
              options={products.map((p) => ({ value: p.id, label: p.status === "active" ? p.name : `${p.name} (đang ẩn)` }))}
            />
          </Form.Item>
          <Form.Item name="tagline" label="Dòng dưới logo" rules={[{ max: 40 }]} style={{ marginBottom: 0 }}>
            <Input placeholder={TAGLINE} />
          </Form.Item>
        </Form>
      </Modal>
    </>
  );
}
