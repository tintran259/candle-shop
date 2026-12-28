import { DeleteOutlined, EnvironmentOutlined } from "@ant-design/icons";
import { Button, Drawer, Flex, Form, Grid, Input, Popconfirm, Segmented, Typography } from "antd";
import { DrawerFooter } from "@/components/drawer-footer";
import { AddressField } from "@/components/form/address-input";
import { ImageUpload } from "@/components/form/image-upload";
import { supplierIcons } from "@/components/suppliers/supplier-icons";
import { useSuppliers } from "@/hooks/use-suppliers";
import { useSaving } from "@/hooks/use-saving";
import { useAskLeave } from "@/hooks/use-unsaved";
import { searchMap } from "@/lib/delivery/links";
import type { AddressArea } from "@/lib/address/admin";
import { uploadImages } from "@/lib/image";
import { isValidLink, normalizeLink, phoneDigits, SUPPLIER_ICONS, type Supplier, type SupplierIcon } from "@/lib/suppliers/types";

type Values = { name: string; description?: string; avatar: "image" | "icon"; images?: string[]; icon?: SupplierIcon; link?: string; phone?: string; address?: string; area?: AddressArea };
const EDITABLE: (keyof Values)[] = ["name", "description", "avatar", "images", "icon", "link", "phone", "address"];

// Thêm / sửa nguồn sỉ: tên, mô tả, ảnh hoặc icon, link hoặc SĐT (ít nhất một), địa chỉ (ô địa chỉ như Tạo đơn + nút Google Maps). supplier = null: thêm mới
export function SupplierDrawer({ open, supplier, onClose }: { open: boolean; supplier: Supplier | null; onClose: () => void }) {
  const { save, remove } = useSuppliers();
  const [form] = Form.useForm<Values>();
  const { saving, run } = useSaving();
  const askLeave = useAskLeave();
  // Mã tỉnh / phường (area) ô địa chỉ tự nhận khi mở form không tính là sửa; đổi tỉnh / phường thì address cũng đổi
  const close = () => !saving && askLeave(form.isFieldsTouched(EDITABLE), onClose);
  const avatar = Form.useWatch("avatar", form) ?? "icon";
  const phone = Form.useWatch("phone", form);
  const address = Form.useWatch("address", form)?.trim();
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
        address: supplier.address,
        area: supplier.area,
      }
    : { name: "", avatar: "icon", images: [], icon: "shop" };

  const finish = async (v: Values) => {
    const name = v.name.trim();
    const work = async () => {
      // Ảnh mới chọn tải lên kho ảnh trước
      const image = v.avatar === "image" && v.images?.length ? (await uploadImages(v.images.slice(0, 1), "misc", name))[0] : undefined;
      const next: Supplier = {
        id: supplier?.id ?? `sup-${Date.now().toString(36)}`,
        name,
        description: v.description?.trim() || undefined,
        image,
        icon: image ? undefined : v.icon,
        link: normalizeLink(v.link),
        phone: v.phone?.trim() || undefined,
        address: v.address?.trim().replace(/\s+/g, " ") || undefined,
        area: v.address?.trim() ? v.area : undefined,
        createdAt: supplier?.createdAt ?? new Date().toISOString(),
      };
      await save(next);
    };
    if (await run(work, supplier ? `Đã lưu ${name}` : `Đã thêm ${name}`)) onClose();
  };

  // Link hoặc SĐT: ít nhất một
  const needContact = ({ getFieldValue }: { getFieldValue: (n: string) => unknown }) => ({
    validator: () => ((getFieldValue("link") as string)?.trim() || (getFieldValue("phone") as string)?.trim() ? Promise.resolve() : Promise.reject(new Error("Nhập link hoặc số điện thoại."))),
  });

  return (
    <Drawer
      open={open}
      onClose={close}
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
                  onConfirm={async () => {
                    if (await run(() => remove(supplier.id), `Đã xóa ${supplier.name}`)) onClose();
                  }}
                >
                  <Button danger type="text" icon={<DeleteOutlined />}>
                    Xóa
                  </Button>
                </Popconfirm>
              )}
            </>
          }
          secondary={
            <Button onClick={close} disabled={saving}>
              Hủy
            </Button>
          }
          primary={
            <Button type="primary" loading={saving} onClick={() => form.submit()}>
              {supplier ? "Lưu" : "Thêm nguồn sỉ"}
            </Button>
          }
        />
      }
    >
      <Form form={form} disabled={saving} layout="vertical" initialValues={initial} onFinish={finish} requiredMark="optional" className="supplier-form">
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

        <div className="supplier-section">
          <AddressField form={form} name="address" areaName="area" label="Địa chỉ" style={{ marginBottom: 12 }} />
          <Flex gap={8} align="center" wrap>
            {/* Mở đúng địa chỉ đang nhập (cả khi chưa lưu) */}
            <Button icon={<EnvironmentOutlined />} href={address ? searchMap(address) : undefined} target="_blank" rel="noreferrer" disabled={!address}>
              Mở Google Maps
            </Button>
            <Typography.Text type="secondary" style={{ fontSize: 13 }}>
              {address ? "Xem đúng chỗ trước khi lưu." : "Kho, cửa hàng hoặc sạp chợ."}
            </Typography.Text>
          </Flex>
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
