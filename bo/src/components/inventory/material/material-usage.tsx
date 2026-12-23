import { RightOutlined } from "@ant-design/icons";
import { Button, Empty, Flex, Typography } from "antd";
import { useState } from "react";
import { Link } from "react-router";
import { FormSection } from "@/components/form/form-section";
import { MovementList } from "@/components/inventory/movement-list";
import type { Usage } from "@/lib/inventory/stock";
import type { Material, StockMovement } from "@/lib/inventory/types";

type Props = { materialId: string; usage: Usage[]; history: StockMovement[]; materials: Material[] };

// Hiện tối đa bấy nhiêu dòng — drawer nguyên liệu không bị quá dài
const USAGE_SHOWN = 5;
const HISTORY_SHOWN = 5;

// Nguyên liệu đã có: sản phẩm có công thức dùng nó (khách đặt thì giữ / trừ Kho, xóa / đổi giá thì ảnh hưởng mẫu nào),
// 5 phiếu kho gần nhất — xem hết ở trang Phiếu kho đã lọc sẵn nguyên liệu này
export function MaterialUsage({ materialId, usage, history, materials }: Props) {
  const [allUsage, setAllUsage] = useState(false);
  const shown = allUsage ? usage : usage.slice(0, USAGE_SHOWN);
  return (
    <>
      <FormSection title={`Dùng trong sản phẩm (${usage.length})`} description="Khách đặt thì giữ và trừ Kho; đổi giá nhập thì giá vốn các mẫu này đổi theo.">
        {usage.length ? (
          <Flex vertical gap={4}>
            {shown.map((u, i) => (
              <Link key={i} to={u.to} className="list-row-button" style={{ color: "inherit" }}>
                <Typography.Text strong style={{ flex: 1, minWidth: 0 }} ellipsis>
                  {u.label}
                </Typography.Text>
                <RightOutlined aria-hidden style={{ fontSize: 11, color: "#6b6b6b" }} />
              </Link>
            ))}
            {usage.length > USAGE_SHOWN && (
              <Button type="link" size="small" onClick={() => setAllUsage(!allUsage)} style={{ alignSelf: "flex-start", paddingInline: 0 }}>
                {allUsage ? "Thu gọn" : `Xem thêm ${usage.length - USAGE_SHOWN}`}
              </Button>
            )}
          </Flex>
        ) : (
          <Typography.Text type="secondary">Chưa có sản phẩm nào dùng — chọn nguyên liệu trong phần Công thức của sản phẩm.</Typography.Text>
        )}
      </FormSection>

      <FormSection title="Lịch sử kho" description={history.length > HISTORY_SHOWN ? `${HISTORY_SHOWN} phiếu gần nhất / ${history.length} phiếu.` : undefined}>
        {history.length ? (
          <Flex vertical gap={8}>
            <MovementList items={history.slice(0, HISTORY_SHOWN)} materials={materials} />
            <Link to={`/inventory/movements?material=${encodeURIComponent(materialId)}`} className="more-link" style={{ alignSelf: "flex-start", fontSize: 13 }}>
              {history.length > HISTORY_SHOWN ? `Xem tất cả ${history.length} phiếu` : "Mở ở trang Phiếu kho"} →
            </Link>
          </Flex>
        ) : (
          <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="Chưa có phiếu nào." />
        )}
      </FormSection>
    </>
  );
}
