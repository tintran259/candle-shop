// Ô "Mã thiệp lời chúc" ở form Tạo đơn: khách gửi mã (vd K7QM-2X9P trong tin Zalo) → kiểm tra ngay (có thiệp không, đang gắn đơn khác không),
// hiện thiệp gửi ai / mẫu nào; tạo đơn xong use-submit gắn thiệp vào đơn (thiệp chờ thì mở). Sửa đơn: gắn ở mục Thiệp trong chi tiết đơn
import { Form, Input, Typography } from "antd";
import { useGreetings } from "@/hooks/use-greetings";
import { greetingProblem, normalizeCode, statusMeta, templateName } from "@/lib/greetings/types";

export function GreetingCodeField() {
  const { greetings, findByCode } = useGreetings();
  const raw = (Form.useWatch("greetingCode") as string | undefined) ?? "";
  const code = normalizeCode(raw);
  const hit = code.length === 8 ? greetings.find((g) => g.code === code) : undefined;
  const ok = hit && !greetingProblem(hit, raw);
  return (
    <Form.Item
      name="greetingCode"
      label="Mã thiệp lời chúc"
      validateDebounce={400}
      rules={[
        {
          validator: async (_, v?: string) => {
            if (!v?.trim()) return;
            if (normalizeCode(v).length !== 8) throw new Error("Mã thiệp có 8 ký tự, vd K7QM-2X9P.");
            const problem = greetingProblem(await findByCode(v), v);
            if (problem) throw new Error(problem);
          },
        },
      ]}
      extra={
        ok ? (
          <Typography.Text type="success" style={{ fontSize: 12 }}>
            Thiệp gửi <b>{hit.to}</b> · từ {hit.from} · {templateName(hit.template)} · {statusMeta[hit.status].label}
            {hit.status === "draft" && " → mở khi tạo đơn"}
          </Typography.Text>
        ) : (
          "Khách tạo thiệp ở web /loi-chuc rồi gửi mã. Tạo đơn xong thiệp tự gắn vào đơn."
        )
      }
      style={{ marginBottom: 0 }}
    >
      <Input allowClear placeholder="VD: K7QM-2X9P" maxLength={12} style={{ textTransform: "uppercase" }} />
    </Form.Item>
  );
}
