import { FilterOutlined } from "@ant-design/icons";
import { Badge, Button, Drawer, Flex, Typography } from "antd";
import type { ReactNode } from "react";

type Props = {
  open: boolean;
  onClose: () => void;
  title: string;
  // Nút cuối: "Xem {result}" — vd "12 đơn"
  result: string;
  // Số bộ lọc đang bật; 0 thì khóa nút Xóa bộ lọc
  active: number;
  onClear: () => void;
  children: ReactNode;
};

// Điện thoại: bảng lọc trượt từ dưới lên (Đơn hàng, Sản phẩm…). Đổi là lọc ngay, nút cuối báo số kết quả
export function FilterSheet({ open, onClose, title, result, active, onClear, children }: Props) {
  return (
    <Drawer
      open={open}
      onClose={onClose}
      placement="bottom"
      size="auto"
      title={title}
      styles={{ body: { paddingBlock: 16 }, wrapper: { maxHeight: "85dvh" } }}
      footer={
        <Flex gap={8}>
          <Button onClick={onClear} disabled={!active} style={{ flex: 1 }}>
            Xóa bộ lọc
          </Button>
          <Button type="primary" onClick={onClose} style={{ flex: 2 }}>
            Xem {result}
          </Button>
        </Flex>
      }
    >
      <Flex vertical gap={18}>
        {children}
      </Flex>
    </Drawer>
  );
}

// Một ô trong bảng lọc: nhãn đậm + ô chọn
export function FilterField({ label, children }: { label: string; children: ReactNode }) {
  return (
    <Flex vertical gap={6}>
      <Typography.Text strong>{label}</Typography.Text>
      {children}
    </Flex>
  );
}

// Nút "Lọc" cạnh ô tìm, huy hiệu số bộ lọc đang bật
export function FilterButton({ active, onClick }: { active: number; onClick: () => void }) {
  return (
    <Badge count={active} size="small" color="#b5652e">
      <Button icon={<FilterOutlined />} onClick={onClick} aria-label={active ? `Lọc (${active} đang bật)` : "Lọc"}>
        Lọc
      </Button>
    </Badge>
  );
}
