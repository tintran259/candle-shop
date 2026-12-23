import { Form } from "antd";
import { FormSection } from "@/components/form/form-section";
import { FormulaEditor } from "@/components/formula/formula-editor";
import { useInventory } from "@/hooks/use-inventory";
import { emptyFormula, formulaError, type Formula } from "@/lib/formula";

const EMPTY = emptyFormula();

// Không kiểm tra theo từng thay đổi (validateTrigger rỗng): mỗi lượt kiểm tra đổi context trạng thái của Form.Item làm mọi ô chọn bên trong vẽ lại.
// Kiểm tra khi bấm Lưu; đang báo lỗi thì sửa tới đâu kiểm tra lại tới đó để lỗi tự mất
function FormulaInput({ value, onChange }: { value?: Formula; onChange?: (f: Formula) => void }) {
  const { materials } = useInventory();
  const form = Form.useFormInstance();
  const { status } = Form.Item.useStatus();
  const change = (f: Formula) => {
    onChange?.(f);
    if (status === "error") void form.validateFields(["formula"]).catch(() => undefined);
  };
  return <FormulaEditor value={value ?? EMPTY} onChange={change} materials={materials} />;
}

// Công thức 1 cây chọn thẳng từ Kho: hũ → gram sáp theo hũ, tinh dầu theo tỉ lệ, nguyên liệu khác. Giữ và trừ Kho theo công thức này.
// required: sản phẩm mới phải có ít nhất một nguyên liệu
export function ProductFormulaFields({ required }: { required: boolean }) {
  return (
    <FormSection title="Công thức" description="Nguyên liệu cho 1 cây, chọn từ Kho. Lượng sáp theo hũ, tinh dầu theo tỉ lệ trên lượng sáp; khách đặt thì giữ và trừ Kho theo công thức này.">
      <Form.Item
        name="formula"
        validateTrigger={[]}
        style={{ marginBottom: 0 }}
        rules={[
          {
            validator: (_, f?: Formula) => {
              const error = formulaError(f, required);
              return error ? Promise.reject(new Error(error)) : Promise.resolve();
            },
          },
        ]}
      >
        <FormulaInput />
      </Form.Item>
    </FormSection>
  );
}
