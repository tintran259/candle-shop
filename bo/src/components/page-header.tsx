import { Flex, Grid, Typography } from "antd";
import type { ReactNode } from "react";

// Đầu trang chung: tiêu đề + mô tả (ẩn trên điện thoại cho gọn) + nút bên phải.
// Điện thoại: nút chính cả hàng, nút phụ chia đôi hàng dưới (.page-actions, styles/mobile.css) — docs/pages/common.md#mẫu-dùng-chung-trên-điện-thoại
// main: nút xác nhận (Thêm…, Lưu…) — điện thoại gắn cố định đáy màn hình (.mobile-dock, styles/mobile.css)
export function PageHeader({ title, description, actions, main }: { title: ReactNode; description?: ReactNode; actions?: ReactNode; main?: ReactNode }) {
  const phone = Grid.useBreakpoint().sm === false;
  return (
    <Flex justify="space-between" align="flex-end" wrap gap={phone ? 12 : 16}>
      <div>
        <Typography.Title level={3} style={{ marginBottom: phone || !description ? 0 : 4 }}>
          {title}
        </Typography.Title>
        {!phone && description && <Typography.Text type="secondary">{description}</Typography.Text>}
      </div>
      {(actions || main) && (
        <Flex gap={8} wrap align="center" className="page-actions">
          {actions}
          {main && <div className="mobile-dock">{main}</div>}
        </Flex>
      )}
    </Flex>
  );
}
