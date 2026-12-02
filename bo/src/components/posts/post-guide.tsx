import { BulbOutlined } from "@ant-design/icons";
import { Button, Collapse, Flex, Typography } from "antd";

// Hướng dẫn viết bài Cẩm nang ngay trên màn viết (docs/pages/blog.md): 4 bước + cách định dạng; bài còn trống thì mở sẵn
// và có nút "Dùng khung bài mẫu" điền sẵn bố cục (mở đầu, các mục ##, danh sách, mẹo, kết bài) để sửa chữ
export const TEMPLATE = `Viết 2–3 câu mở đầu: bài này giúp khách giải quyết chuyện gì? (vd: nến hay bị lõm sau vài lần đốt — đây là cách tránh).

## Mục 1: nêu vấn đề hoặc nguyên nhân

Giải thích ngắn gọn, dễ hiểu. Chữ quan trọng thì **in đậm**.

## Mục 2: cách làm từng bước

- Bước một
- Bước hai
- Bước ba

> Mẹo của xưởng: một câu mẹo nổi bật.

## Mục 3: gợi ý mẫu nến phù hợp

Giới thiệu mẫu nến hợp với chủ đề bài — bấm nút 🛍 trên thanh công cụ để chèn thẻ mẫu ngay dưới đoạn này.

## Kết bài

Tóm lại 1–2 câu và mời khách xem thêm [các mẫu nến](/products) hoặc nhắn xưởng để được tư vấn.`;

const steps = [
  ["Tiêu đề", "câu hỏi khách hay tìm trên Google, vd “Đốt nến lần đầu thế nào để không bị lõm?”."],
  ["Đoạn mở đầu", "1–2 câu tóm ý bài — hiện dưới tiêu đề và ở thẻ bài trên web."],
  ["Nội dung", "viết như soạn tin nhắn: hết đoạn thì xuống dòng 2 lần. Chia bài thành các mục bằng nút H2 (thành mục lục). Bôi đen chữ rồi bấm B để in đậm."],
  ["Cột phải", "chọn chủ đề, ảnh bìa, mẫu nến gắn kèm. Bấm Xem trước để xem bài như trên web, rồi Lưu nháp hoặc Đăng lên web."],
];

const syntax = [
  ["## Tiêu đề mục", "nút H2"],
  ["**chữ đậm**", "nút B"],
  ["- mục danh sách", "nút danh sách"],
  ["> mẹo nổi bật", "nút ❝"],
  ["[chữ](/products)", "nút link"],
  ["[[san-pham:…]]", "nút 🛍 chèn mẫu nến"],
];

export function PostGuide({ empty, onTemplate }: { empty: boolean; onTemplate: () => void }) {
  return (
    <Collapse
      size="small"
      defaultActiveKey={empty ? ["guide"] : []}
      items={[
        {
          key: "guide",
          label: (
            <span>
              <BulbOutlined style={{ color: "#876042", marginRight: 8 }} />
              Cách viết bài
            </span>
          ),
          children: (
            <Flex vertical gap={10}>
              <ol style={{ margin: 0, paddingLeft: 20 }}>
                {steps.map(([k, v]) => (
                  <li key={k} style={{ marginBottom: 4 }}>
                    <b>{k}:</b> {v}
                  </li>
                ))}
              </ol>
              <Typography.Text type="secondary" style={{ fontSize: 12 }}>
                Thanh công cụ tự gõ ký hiệu giúp bạn — không cần nhớ:{" "}
                {syntax.map(([code, how], i) => (
                  <span key={code}>
                    <Typography.Text code style={{ fontSize: 12 }}>
                      {code}
                    </Typography.Text>{" "}
                    = {how}
                    {i < syntax.length - 1 ? " · " : "."}
                  </span>
                ))}
              </Typography.Text>
              {empty && (
                <div>
                  <Button onClick={onTemplate}>Dùng khung bài mẫu</Button>
                  <Typography.Text type="secondary" style={{ marginLeft: 8, fontSize: 12 }}>
                    Điền sẵn bố cục một bài — bạn chỉ việc sửa chữ.
                  </Typography.Text>
                </div>
              )}
            </Flex>
          ),
        },
      ]}
    />
  );
}
