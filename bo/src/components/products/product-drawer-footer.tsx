import { DeleteOutlined } from "@ant-design/icons";
import { Button, Popconfirm } from "antd";
import { DrawerFooter, DrawerStatus } from "@/components/drawer-footer";

type Props = {
  // Sửa sản phẩm có sẵn: nút Xóa
  productName?: string;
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
export function ProductDrawerFooter({ productName, onRemove, drafting, changed, onDiscard, onClose, onSubmit, saving, submitLabel }: Props) {
  return (
    <DrawerFooter
      status={changed && <DrawerStatus saved={drafting}>{drafting ? "Đã lưu nháp" : "Có thay đổi chưa lưu"}</DrawerStatus>}
      start={
        <>
          {productName !== undefined && (
            <Popconfirm
              title={`Xóa “${productName}”?`}
              description="Không thể hoàn tác. Đơn hàng cũ vẫn giữ thông tin sản phẩm."
              okText="Xóa"
              okButtonProps={{ danger: true }}
              cancelText="Hủy"
              onConfirm={onRemove}
            >
              <Button danger type="text" icon={<DeleteOutlined />}>
                Xóa
              </Button>
            </Popconfirm>
          )}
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
