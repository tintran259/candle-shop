import { Button, Col, Flex, Grid, Modal, Row, Typography } from "antd";
import { useDeferredValue, useState } from "react";
import { FormulaEditor } from "@/components/formula/formula-editor";
import { CustomCandleSummary } from "@/components/orders/custom-candle-summary";
import { useInventory } from "@/hooks/use-inventory";
import { describeFormula, formulaError, formulaOf, formulaRecipe, type Formula } from "@/lib/formula";
import { formatMoney } from "@/lib/format";
import type { MaterialMap } from "@/lib/inventory/stock";
import type { RecipeLine } from "@/lib/products/types";

export type CustomCandle = { description: string; price: number; recipe: RecipeLine[] };

type Props = {
  open: boolean;
  // Tồn dùng được (trừ phần đơn khác đang giữ)
  map: MaterialMap;
  initial?: Partial<CustomCandle>;
  onCancel: () => void;
  onApply: (candle: CustomCandle) => void;
};

// Nến làm theo yêu cầu của khách cho đơn tạo tại BO: công thức chọn thẳng từ Kho (như form sản phẩm), giá nhập tay có gợi ý theo giá vốn,
// mô tả gửi xưởng tự điền theo công thức (sửa được). Mở lại dòng cũ thì công thức dựng lại từ công thức đã lưu trên đơn
export function CustomCandleModal({ open, map, initial, onCancel, onApply }: Props) {
  const screens = Grid.useBreakpoint();
  const { materials } = useInventory();
  const [formula, setFormula] = useState<Formula>(() => formulaOf(initial?.recipe, map));
  // Tóm tắt (mô tả, giá vốn, số cây) tính ở mức ưu tiên thấp và nhớ riêng: gõ trong công thức chỉ vẽ lại phần công thức đang sửa
  const shown = useDeferredValue(formula);
  // Mô tả: đi theo công thức cho tới khi sửa tay
  const [note, setNote] = useState<string | undefined>(() => (initial?.description && initial.description !== describeFormula(formulaOf(initial.recipe, map), map) ? initial.description : undefined));
  const [price, setPrice] = useState<number | null>(initial?.price ?? null);
  const [tried, setTried] = useState(false);

  // Lưu theo công thức hiện tại (bản tóm tắt có thể chậm một nhịp); lỗi chỉ tính khi đã bấm Thêm
  const description = () => (note ?? describeFormula(formula, map)).trim();
  const errorOf = () => formulaError(formula, true) ?? (price === null ? "Nhập giá 1 cây." : !description() ? "Nhập mô tả gửi xưởng." : undefined);
  const error = tried ? errorOf() : undefined;
  const apply = () => {
    setTried(true);
    if (errorOf()) return;
    onApply({ description: description(), price: price ?? 0, recipe: formulaRecipe(formula) });
  };

  return (
    <Modal
      open={open}
      title="Nến theo yêu cầu"
      width={screens.md ? 980 : undefined}
      centered={screens.md}
      className="candle-modal"
      onCancel={onCancel}
      destroyOnHidden
      // Tiêu đề và chân luôn hiện, chỉ phần nội dung cuộn
      // Máy tính: tiêu đề và chân luôn hiện, chỉ phần nội dung cuộn. Điện thoại: tấm trượt gần full màn hình (styles/order-create.css)
      styles={{ body: { paddingBlock: 4, overflowX: "hidden", ...(screens.md && { maxHeight: "calc(100dvh - 168px)", overflowY: "auto", overscrollBehavior: "contain" }) } }}
      footer={
        <Flex justify="space-between" align="center" gap={screens.md ? 12 : 8} wrap>
          {/* Điện thoại: chỉ hiện dòng nhắc khi có lỗi, nhường chỗ cho nội dung */}
          {(screens.md || error) && (
            <Typography.Text type={error ? "danger" : "secondary"} style={{ fontSize: 13, textAlign: "start", width: screens.md ? undefined : "100%" }}>
              {error ?? "Nguyên liệu lấy từ Kho, giá do bạn đặt."}
            </Typography.Text>
          )}
          <Flex gap={8} style={screens.md ? undefined : { width: "100%" }}>
            <Button onClick={onCancel} style={screens.md ? undefined : { flex: 1 }}>
              Hủy
            </Button>
            <Button type="primary" onClick={apply} style={screens.md ? undefined : { flex: 2 }}>
              {initial ? "Cập nhật nến" : "Thêm vào đơn"}
              {price ? ` · ${formatMoney(price)}` : ""}
            </Button>
          </Flex>
        </Flex>
      }
    >
      <Row gutter={[24, 16]}>
        <Col xs={24} md={14}>
          <FormulaEditor value={formula} onChange={setFormula} materials={materials} />
        </Col>

        {/* Tóm tắt: mô tả gửi xưởng, giá 1 cây so với vốn, nguyên liệu trừ Kho */}
        <Col xs={24} md={10}>
          <CustomCandleSummary formula={shown} map={map} note={note} onNote={setNote} price={price} onPrice={setPrice} tried={tried} />
        </Col>
      </Row>
    </Modal>
  );
}
