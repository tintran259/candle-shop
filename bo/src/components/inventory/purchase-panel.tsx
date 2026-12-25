import { ShoppingCartOutlined } from "@ant-design/icons";
import { Button, Card, Flex, Typography } from "antd";
import { useOrders } from "@/hooks/use-orders";
import { useStockHold } from "@/hooks/use-stock-hold";
import { formatNumber } from "@/lib/format";
import { purchaseList } from "@/lib/orders/materials";
import { unitLabel } from "@/lib/units";

// "Cần mua cho đơn đã nhận": nguyên liệu còn thiếu để làm hết các đơn đã xác nhận mà chưa làm. Không thiếu thì ẩn
export function PurchasePanel({ onOpen }: { onOpen: (materialId: string) => void }) {
  const { orders } = useOrders();
  const { source } = useStockHold();
  const list = purchaseList(orders, source);
  if (!list.length) return null;
  return (
    <Card styles={{ body: { padding: 16 } }}>
      <Typography.Text strong>
        <ShoppingCartOutlined /> Cần mua cho đơn đã nhận
      </Typography.Text>
      <Flex gap={8} wrap style={{ marginTop: 12 }} role="list" aria-label="Cần mua cho đơn đã nhận">
        {list.map(({ m, missing }) => (
          <span key={m.id} role="listitem" style={{ maxWidth: "100%" }}>
            <Button onClick={() => onOpen(m.id)} style={{ maxWidth: "100%", height: "auto", minHeight: 36, paddingBlock: 6, whiteSpace: "normal", textAlign: "left" }}>
              {m.name}: thiếu {formatNumber(missing)} {unitLabel[m.unit]}
            </Button>
          </span>
        ))}
      </Flex>
    </Card>
  );
}
