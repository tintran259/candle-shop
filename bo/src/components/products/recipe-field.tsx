import { DeleteOutlined, PlusOutlined } from "@ant-design/icons";
import { Button, Flex, Form, InputNumber, Typography } from "antd";
import { MaterialSelect } from "@/components/inventory/material-select";
import { useInventory } from "@/hooks/use-inventory";
import { qtyMin, qtyPrecision, unitLabel } from "@/lib/units";
import type { Material } from "@/lib/inventory/types";

function RecipeRow({ name, materials, onRemove }: { name: number; materials: Material[]; onRemove: () => void }) {
  const materialId = Form.useWatch(["recipe", name, "materialId"]) as string | undefined;
  const unit = materials.find((m) => m.id === materialId)?.unit;
  return (
    // Chỗ hẹp (điện thoại): ô chọn chiếm cả hàng, Lượng + Xóa xuống hàng dưới
    <Flex gap={8} align="flex-start" wrap>
      <Form.Item
        name={[name, "materialId"]}
        rules={[
          { required: true, message: "Chọn nguyên liệu." },
          ({ getFieldValue }) => ({
            validator: (_, v?: string) =>
              ((getFieldValue("recipe") ?? []) as { materialId?: string }[]).filter((r) => r?.materialId === v).length > 1
                ? Promise.reject(new Error("Nguyên liệu này đã có trong công thức."))
                : Promise.resolve(),
          }),
        ]}
        style={{ flex: "1 1 220px", minWidth: 0, marginBottom: 12 }}
      >
        <MaterialSelect materials={materials} ariaLabel={`Nguyên liệu dòng ${name + 1}`} placeholder="Chọn nguyên liệu trong Kho" style={{ width: "100%" }} />
      </Form.Item>
      <Form.Item name={[name, "quantity"]} rules={[{ required: true, type: "number", min: qtyMin(unit), message: "Nhập lượng." }]} style={{ flex: "0 1 120px", minWidth: 100, marginBottom: 12 }}>
        <InputNumber min={qtyMin(unit)} precision={qtyPrecision(unit)} suffix={unit && unitLabel[unit]} placeholder="Lượng" aria-label={`Lượng dòng ${name + 1}`} style={{ width: "100%" }} />
      </Form.Item>
      <Button type="text" icon={<DeleteOutlined />} aria-label={`Xóa dòng ${name + 1}`} onClick={onRemove} />
    </Flex>
  );
}

// Công thức cho 1 cây (hoặc 1 đơn vị bán thành phẩm ở Kho). required: bắt buộc có ít nhất một nguyên liệu.
// exclude: nguyên liệu không được chọn (chính nó, thứ đang làm từ nó)
export function RecipeField({ required, exclude }: { required: boolean; exclude?: string[] }) {
  const materials = useInventory().materials.filter((m) => m.tracked && !exclude?.includes(m.id));
  return (
    <Form.List name="recipe" rules={[{ validator: (_, lines?: unknown[]) => (required && !lines?.length ? Promise.reject(new Error("Thêm ít nhất một nguyên liệu.")) : Promise.resolve()) }]}>
      {(fields, { add, remove }, { errors }) => (
        <>
          {fields.map((field) => (
            <RecipeRow key={field.key} name={field.name} materials={materials} onRemove={() => remove(field.name)} />
          ))}
          <Button icon={<PlusOutlined />} onClick={() => add()}>
            Thêm nguyên liệu
          </Button>
          {errors.length > 0 && (
            <Typography.Text type="danger" style={{ display: "block", marginTop: 8 }}>
              {errors}
            </Typography.Text>
          )}
        </>
      )}
    </Form.List>
  );
}
