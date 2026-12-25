import { DeleteOutlined } from "@ant-design/icons";
import { Button } from "antd";
import { DrawerFooter, DrawerStatus } from "@/components/drawer-footer";
import { ProductRemove } from "@/components/products/product-remove";
import type { Product } from "@/lib/products/types";

type Props = {
  // Sửa sản phẩm có sẵn: nút Xóa
  product?: Product;
  onRemove: () => void;
  // Thêm mới: đang lưu nháp
  drafting: boolean;
  changed: boolean;
  onDiscard: () => void;
  onClose: () => void;
  onSubmit: () => void;
  saving: boolean;
  submitLabel: string;
};

// Chân drawer sản phẩm: trạng thái nháp + Bỏ nháp / Xóa, Hủy + nút chính (bố cục ở DrawerFooter)
export function ProductDrawerFooter({ product, onRemove, drafting, changed, onDiscard, onClose, onSubmit, saving, submitLabel }: Props) {
  return (
    <DrawerFooter
      status={changed && <DrawerStatus saved={drafting}>{drafting ? "Đã lưu nháp" : "Có thay đổi chưa lưu"}</DrawerStatus>}
      start={
        <>
          {product && <ProductRemove ids={[product.id]} title={`Xóa “${product.name}”?`} onConfirm={onRemove} />}
          {drafting && changed && (
            <Button danger type="text" icon={<DeleteOutlined />} onClick={onDiscard}>
              Bỏ nháp
            </Button>
          )}
        </>
      }
      secondary={<Button onClick={onClose}>Hủy</Button>}
      primary={
        <Button type="primary" loading={saving} onClick={onSubmit}>
          {submitLabel}
        </Button>
      }
    />
  );
}
