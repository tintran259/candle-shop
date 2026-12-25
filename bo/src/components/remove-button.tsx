import { DeleteOutlined } from "@ant-design/icons";
import { Button, Popconfirm, type ButtonProps } from "antd";
import type { ReactNode } from "react";

type Props = {
  title: string;
  description: ReactNode;
  // Lý do chưa xóa được (đang dùng ở nơi khác): chỉ báo, không có nút Xóa — BE cũng từ chối
  blocked?: ReactNode;
  onConfirm: () => void;
  button?: ButtonProps;
};

// Nút Xóa có hỏi lại, dùng ở chân drawer và thanh thao tác hàng loạt
export function RemoveButton({ title, description, blocked, onConfirm, button = { type: "text" } }: Props) {
  return (
    <Popconfirm
      title={blocked ? "Chưa xóa được" : title}
      description={<div style={{ maxWidth: 320 }}>{blocked || description}</div>}
      okText={blocked ? "Đã hiểu" : "Xóa"}
      okButtonProps={{ danger: !blocked }}
      showCancel={!blocked}
      cancelText="Hủy"
      onConfirm={() => !blocked && onConfirm()}
    >
      <Button danger icon={<DeleteOutlined />} {...button}>
        Xóa
      </Button>
    </Popconfirm>
  );
}
