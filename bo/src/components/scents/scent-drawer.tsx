import { DeleteOutlined } from "@ant-design/icons";
import { App, Button, Col, Drawer, Form, Grid, Input, InputNumber, Popconfirm, Row, Select, Switch, Typography } from "antd";
import { DrawerFooter } from "@/components/drawer-footer";
import { useMemo, useState } from "react";
import { ImageUpload } from "@/components/form/image-upload";
import { useInventory } from "@/hooks/use-inventory";
import { useProducts } from "@/hooks/use-products";
import { useScents } from "@/hooks/use-scents";
import { ASPECT } from "@/lib/crop";
import { uploadError } from "@/lib/image";
import { emptyScent, LIMITS, productsOfScent, SCENT_FAMILIES, scentSlug, type Scent, type ScentFamily } from "@/lib/scents/types";

type Values = {
  name: string;
  nameEn?: string;
  slug?: string;
  family: ScentFamily;
  tagline?: string;
  description?: string;
  topNotes?: string;
  heartNotes?: string;
  baseNotes?: string;
  moods: string[];
  images: string[];
  materialIds: string[];
  sortOrder: number;
  published: boolean;
};

const trim = (v?: string) => v?.trim() || undefined;
const max = (n: number, label: string) => ({ max: n, message: `${label} tối đa ${n} ký tự.` });

// Thêm / sửa mùi hương: tên, nhóm, câu giới thiệu, mô tả, tháp hương, Hợp với, ảnh 4:5, tinh dầu trong Kho, hiện trên web. scent = null: thêm mới
export function ScentDrawer({ open, scent, onClose }: { open: boolean; scent: Scent | null; onClose: () => void }) {
  const { message } = App.useApp();
  const { save, remove } = useScents();
  const { materials } = useInventory();
  const { products } = useProducts();
  const [form] = Form.useForm<Values>();
  const [saving, setSaving] = useState(false);
  const narrow = Grid.useBreakpoint().sm === false;
  const name = Form.useWatch("name", form) ?? "";
  const slug = Form.useWatch("slug", form) ?? "";
  const oils = Form.useWatch("materialIds", form) ?? [];
  const used = productsOfScent({ materialIds: oils }, products);

  // Tinh dầu trong Kho; tinh dầu đã chọn nhưng không còn trong Kho vẫn hiện để bỏ chọn
  const oilOptions = useMemo(() => {
    const list = materials.filter((m) => m.category === "fragrance").map((m) => ({ value: m.id, label: m.name }));
    const gone = (scent?.materialIds ?? []).filter((id) => !list.some((o) => o.value === id)).map((id) => ({ value: id, label: "Đã xóa khỏi Kho" }));
    return [...list, ...gone];
  }, [materials, scent]);

  const base = scent ?? emptyScent();
  const initial: Values = {
    name: base.name,
    nameEn: base.nameEn,
    slug: base.slug,
    family: base.family,
    tagline: base.tagline,
    description: base.description,
    topNotes: base.topNotes,
    heartNotes: base.heartNotes,
    baseNotes: base.baseNotes,
    moods: base.moods,
    images: base.image ? [base.image] : [],
    materialIds: base.materialIds,
    sortOrder: base.sortOrder,
    published: base.published,
  };

  const finish = async (v: Values) => {
    if (saving) return;
    const next: Scent = {
      ...base,
      name: v.name.trim(),
      nameEn: trim(v.nameEn),
      slug: v.slug?.trim() ?? "",
      family: v.family,
      tagline: trim(v.tagline),
      description: v.description?.trim() ?? "",
      topNotes: trim(v.topNotes),
      heartNotes: trim(v.heartNotes),
      baseNotes: trim(v.baseNotes),
      moods: [...new Set(v.moods.map((m) => m.trim()).filter(Boolean))],
      image: v.images[0],
      materialIds: v.materialIds,
      sortOrder: v.sortOrder ?? 0,
      published: v.published,
    };
    setSaving(true);
    try {
      await save(next);
    } catch (e) {
      return message.error(uploadError(e));
    } finally {
      setSaving(false);
    }
    message.success(scent ? `Đã lưu ${next.name}` : `Đã thêm ${next.name}`);
    onClose();
  };

  return (
    <Drawer
      open={open}
      onClose={onClose}
      title={scent ? "Sửa mùi hương" : "Thêm mùi hương"}
      size={narrow ? "100%" : 640}
      destroyOnHidden
      styles={{ header: { background: "#fff" }, body: { padding: 16 }, footer: { background: "#fff" } }}
      footer={
        <DrawerFooter
          start={
            <>
              {scent && (
                <Popconfirm
                  title={`Xóa “${scent.name}”?`}
                  description="Trang mùi này trên web sẽ mất. Không ảnh hưởng Kho và sản phẩm."
                  okText="Xóa"
                  okButtonProps={{ danger: true }}
                  cancelText="Hủy"
                  onConfirm={() => {
                    remove(scent.id);
                    message.success(`Đã xóa ${scent.name}`);
                    onClose();
                  }}
                >
                  <Button danger type="text" icon={<DeleteOutlined />}>
                    Xóa
                  </Button>
                </Popconfirm>
              )}
            </>
          }
          secondary={<Button onClick={onClose}>Hủy</Button>}
          primary={
            <Button type="primary" loading={saving} onClick={() => form.submit()}>
              {scent ? "Lưu" : "Thêm mùi hương"}
            </Button>
          }
        />
      }
    >
      <Form form={form} layout="vertical" initialValues={initial} onFinish={finish} requiredMark="optional" className="supplier-form">
        <div className="supplier-section">
          <Row gutter={12}>
            <Col xs={24} sm={14}>
              <Form.Item name="name" label="Tên mùi" rules={[{ required: true, whitespace: true, message: "Nhập tên mùi." }, max(LIMITS.name, "Tên")]}>
                <Input placeholder="Vd: Vanilla Madagascar" autoComplete="off" />
              </Form.Item>
            </Col>
            <Col xs={24} sm={10}>
              <Form.Item name="family" label="Nhóm hương" rules={[{ required: true }]}>
                <Select options={SCENT_FAMILIES.map((f) => ({ value: f.id, label: f.name }))} />
              </Form.Item>
            </Col>
          </Row>
          <Form.Item name="nameEn" label="Tên tiếng Anh" rules={[max(LIMITS.nameEn, "Tên tiếng Anh")]}>
            <Input placeholder="Hiện nhỏ dưới tên" autoComplete="off" />
          </Form.Item>
          <Form.Item name="slug" label="Đường dẫn" rules={[max(LIMITS.slug, "Đường dẫn")]} extra={`Web: /mui-huong/${scentSlug({ slug, name }) || "…"} — để trống thì tạo từ tên.`}>
            <Input placeholder="vanilla-madagascar" autoComplete="off" />
          </Form.Item>
          <Form.Item name="tagline" label="Câu giới thiệu" rules={[max(LIMITS.tagline, "Câu giới thiệu")]} style={{ marginBottom: 0 }}>
            <Input placeholder="Vd: Ngọt ấm như bánh vừa ra lò." showCount maxLength={LIMITS.tagline} />
          </Form.Item>
        </div>

        <div className="supplier-section">
          <Form.Item
            name="description"
            label="Mô tả"
            dependencies={["published"]}
            rules={[
              max(LIMITS.description, "Mô tả"),
              ({ getFieldValue }) => ({
                validator: (_, v?: string) => (!getFieldValue("published") || v?.trim() ? Promise.resolve() : Promise.reject(new Error("Viết mô tả trước khi hiện mùi hương trên web."))),
              }),
            ]}
            extra="Xuống dòng để tách đoạn, dòng bắt đầu bằng “- ” thành gạch đầu dòng."
          >
            <Input.TextArea autoSize={{ minRows: 4, maxRows: 12 }} placeholder="Mùi này gợi cảm giác gì, hợp lúc nào…" />
          </Form.Item>
          <Typography.Text strong style={{ display: "block", marginBottom: 8 }}>
            Tháp hương
          </Typography.Text>
          {(
            [
              ["topNotes", "Nốt đầu", "Ngửi thấy ngay khi đốt"],
              ["heartNotes", "Nốt giữa", "Hiện rõ sau vài phút"],
              ["baseNotes", "Nốt cuối", "Đọng lại lâu nhất"],
            ] as const
          ).map(([k, label, hint]) => (
            <Form.Item key={k} name={k} label={label} rules={[max(LIMITS.notes, label)]} style={{ marginBottom: 12 }}>
              <Input placeholder={hint} autoComplete="off" />
            </Form.Item>
          ))}
          <Form.Item
            name="moods"
            label="Hợp với"
            rules={[{ type: "array", max: LIMITS.moods, message: `Tối đa ${LIMITS.moods} ý.` }]}
            extra="Gõ rồi Enter: phòng ngủ, đọc sách, làm quà…"
            style={{ marginBottom: 0 }}
          >
            <Select mode="tags" open={false} tokenSeparators={[","]} aria-label="Hợp với" placeholder="Phòng ngủ, thư giãn" />
          </Form.Item>
        </div>

        <div className="supplier-section">
          <Form.Item name="images" label="Ảnh" extra="Ảnh dọc 4:5 trên trang Mùi hương. Không có ảnh thì web hiện logo." style={{ marginBottom: 0 }}>
            <ImageUpload max={1} aspects={[ASPECT.tall, ASPECT.square, ASPECT.free]} cropHint="trên trang Mùi hương" />
          </Form.Item>
        </div>

        <div className="supplier-section">
          <Form.Item
            name="materialIds"
            label="Tinh dầu trong Kho"
            rules={[{ type: "array", max: LIMITS.materials, message: `Tối đa ${LIMITS.materials} tinh dầu.` }]}
            extra={oils.length ? `Web hiện ${used.length} mẫu nến có công thức dùng tinh dầu này (chỉ mẫu đang bán).` : "Chọn để web tự hiện các mẫu nến có mùi này."}
          >
            <Select mode="multiple" allowClear optionFilterProp="label" options={oilOptions} placeholder="Chọn tinh dầu" notFoundContent="Kho chưa có tinh dầu" />
          </Form.Item>
          <Row gutter={12} align="middle">
            <Col xs={12}>
              <Form.Item name="sortOrder" label="Thứ tự" extra="Số nhỏ đứng trước." style={{ marginBottom: 0 }}>
                <InputNumber min={0} max={9999} precision={0} style={{ width: "100%" }} />
              </Form.Item>
            </Col>
            <Col xs={12}>
              <Form.Item name="published" label="Hiện trên web" valuePropName="checked" style={{ marginBottom: 0 }}>
                <Switch />
              </Form.Item>
            </Col>
          </Row>
        </div>
      </Form>
    </Drawer>
  );
}
