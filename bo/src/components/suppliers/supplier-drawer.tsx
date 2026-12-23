import { DeleteOutlined } from "@ant-design/icons";
import { App, Button, Drawer, Form, Grid, Input, Popconfirm, Segmented, Typography } from "antd";
import { DrawerFooter } from "@/components/drawer-footer";
import { useState } from "react";
import { ImageUpload } from "@/components/form/image-upload";
import { supplierIcons } from "@/components/suppliers/supplier-icons";
import { useSuppliers } from "@/hooks/use-suppliers";
import { uploadError, uploadImages } from "@/lib/image";
import { isValidLink, normalizeLink, phoneDigits, SUPPLIER_ICONS, type Supplier, type SupplierIcon } from "@/lib/suppliers/types";

type Values = { name: string; description?: string; avatar: "image" | "icon"; images?: string[]; icon?: SupplierIcon; link?: string; phone?: string };

// Thêm / sửa nguồn sỉ: tên, mô tả, ảnh hoặc icon, link hoặc SĐT (ít nhất một). supplier = null: thêm mới
export function SupplierDrawer({ open, supplier, onClose }: { open: boolean; supplier: Supplier | null; onClose: () => void }) {
  const { message } = App.useApp();
  const { save, remove } = useSuppliers();
  const [form] = Form.useForm<Values>();
  const [saving, setSaving] = useState(false);
  const avatar = Form.useWatch("avatar", form) ?? "icon";
  const phone = Form.useWatch("phone", form);
  const narrow = Grid.useBreakpoint().sm === false;

  const initial: Values = supplier
    ? {
        name: supplier.name,
        description: supplier.description,
        avatar: supplier.image ? "image" : "icon",
        images: supplier.image ? [supplier.image] : [],
        icon: supplier.icon,
        link: supplier.link,
        phone: supplier.phone,
      }
    : { name: "", avatar: "icon", images: [], icon: "shop" };

  const finish = async (v: Values) => {
    if (saving) return;
    const name = v.name.trim();
    let image: string | undefined;
    if (v.avatar === "image" && v.images?.length) {
      // Ảnh mới chọn tải lên kho ảnh trước (lỗi thì drawer giữ nguyên)
      setSaving(true);
      try {
        image = (await uploadImages(v.images.slice(0, 1), "misc", name))[0];
      } catch (e) {
        return message.error(uploadError(e));
      } finally {
        setSaving(false);
      }
    }
    const next: Supplier = {
      id: supplier?.id ?? `sup-${Date.now().toString(36)}`,
      name,
      description: v.description?.trim() || undefined,
      image,
      icon: image ? undefined : v.icon,
      link: normalizeLink(v.link),
      phone: v.phone?.trim() || undefined,
      createdAt: supplier?.createdAt ?? new Date().toISOString(),
    };
    if (!save(next)) return message.error("Bộ nhớ trình duyệt đã đầy.");
    message.success(supplier ? `Đã lưu ${name}` : `Đã thêm ${name}`);
    onClose();
  };

  // Link hoặc SĐT: ít nhất một
  const needContact = ({ getFieldValue }: { getFieldValue: (n: string) => unknown }) => ({
    validator: () => ((getFieldValue("link") as string)?.trim() || (getFieldValue("phone") as string)?.trim() ? Promise.resolve() : Promise.reject(new Error("Nhập link hoặc số điện thoại."))),
  });

  return (
    <Drawer
      open={open}
      onClose={onClose}
      title={supplier ? "Sửa nguồn sỉ" : "Thêm nguồn sỉ"}
      size={narrow ? "100%" : 520}
      destroyOnHidden
      styles={{ header: { background: "#fff" }, body: { padding: 16 }, footer: { background: "#fff" } }}
      footer={
        <DrawerFooter
          start={
            <>
              {supplier && (
                <Popconfirm
                  title={`Xóa “${supplier.name}”?`}
                  description="Chỉ xóa liên lạc này, không ảnh hưởng Kho."
                  okText="Xóa"
                  okButtonProps={{ danger: true }}
                  cancelText="Hủy"
                  onConfirm={() => {
                    remove(supplier.id);
                    message.success(`Đã xóa ${supplier.name}`);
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
              {supplier ? "Lưu" : "Thêm nguồn sỉ"}
            </Button>
          }
        />
      }
    >
      <Form form={form} layout="vertical" initialValues={initial} onFinish={finish} requiredMark="optional" className="supplier-form">
        <div className="supplier-section">
          <Form.Item name="name" label="Tên" rules={[{ required: true, whitespace: true, message: "Nhập tên nguồn sỉ." }, { max: 120 }]}>
            <Input placeholder="Vd: Sáp Minh Long" autoComplete="off" />
          </Form.Item>
          <Form.Item name="description" label="Mô tả" rules={[{ max: 1000 }]} style={{ marginBottom: 0 }}>
            <Input.TextArea autoSize={{ minRows: 2, maxRows: 6 }} placeholder="Bán gì, đặt tối thiểu bao nhiêu, giao mấy ngày…" />
          </Form.Item>
        </div>

        <div className="supplier-section">
          <Form.Item name="avatar" label="Hình đại diện" style={{ marginBottom: 12 }}>
            <Segmented
              block
              options={[
                { value: "icon", label: "Chọn icon" },
                { value: "image", label: "Tải ảnh" },
              ]}
            />
          </Form.Item>
          {avatar === "image" ? (
            <Form.Item name="images" extra="Logo, ảnh cửa hàng hoặc ảnh sản phẩm của nguồn này." style={{ marginBottom: 0 }}>
              <ImageUpload max={1} cropHint="trên thẻ Nguồn sỉ" />
            </Form.Item>
          ) : (
            <Form.Item name="icon" style={{ marginBottom: 0 }}>
              <IconPicker />
            </Form.Item>
          )}
        </div>

        <div className="supplier-section">
          <Typography.Text type="secondary" style={{ display: "block", marginBottom: 12, fontSize: 13 }}>
            Cần ít nhất một: link hoặc số điện thoại.
          </Typography.Text>
          <Form.Item
            name="link"
            required
            label="Link"
            dependencies={["phone"]}
            rules={[needContact, { validator: (_, v?: string) => (!v?.trim() || isValidLink(normalizeLink(v)!) ? Promise.resolve() : Promise.reject(new Error("Link không hợp lệ."))) }]}
            extra="Shopee, Facebook, Zalo OA, web… Không cần gõ https://"
          >
            <Input placeholder="shopee.vn/ten-shop" inputMode="url" autoComplete="off" />
          </Form.Item>
          <Form.Item
            name="phone"
            required
            label="Số điện thoại"
            dependencies={["link"]}
            rules={[
              needContact,
              { pattern: /^[\d\s+().-]*$/, message: "Chỉ gồm số, dấu cách, + ( ) . -" },
              { validator: (_, v?: string) => (!v?.trim() || phoneDigits(v).length >= 8 ? Promise.resolve() : Promise.reject(new Error("Số điện thoại quá ngắn."))) },
            ]}
            extra={phone?.trim() ? "Bấm số trên danh sách để gọi hoặc nhắn Zalo." : undefined}
            style={{ marginBottom: 0 }}
          >
            <Input placeholder="0901 234 567" inputMode="tel" autoComplete="off" />
          </Form.Item>
        </div>
      </Form>
    </Drawer>
  );
}

// Lưới icon chọn một (radio): dùng như một field của antd Form
function IconPicker({ value, onChange }: { value?: SupplierIcon; onChange?: (v: SupplierIcon) => void }) {
  return (
    <div role="radiogroup" aria-label="Icon" className="supplier-icons">
      {SUPPLIER_ICONS.map((k) => (
        <button
          key={k}
          type="button"
          role="radio"
          aria-checked={value === k}
          aria-label={supplierIcons[k].label}
          title={supplierIcons[k].label}
          className={value === k ? "is-on" : undefined}
          onClick={() => onChange?.(k)}
        >
          {supplierIcons[k].icon}
        </button>
      ))}
    </div>
  );
}
