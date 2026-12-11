import { BoldOutlined, ItalicOutlined, LinkOutlined, LoadingOutlined, OrderedListOutlined, PictureOutlined, ShoppingOutlined, UnorderedListOutlined } from "@ant-design/icons";
import { App, Button, Divider, Flex, Input, Upload } from "antd";
import { Tooltip } from "@/components/tooltip";
import type { TextAreaRef } from "antd/es/input/TextArea";
import { useRef, useState } from "react";
import { ProductPicker } from "@/components/posts/product-picker";
import { ImageCropModal } from "@/components/form/image-crop-modal";
import { FREE_FIRST, rememberOriginal } from "@/lib/craft/crop";
import { MAX_FILE_MB, prepareImage, uploadError, uploadImages } from "@/lib/craft/image";

// Ô soạn bài Cẩm nang: Markdown rút gọn (lib/posts/markdown.ts) + thanh công cụ chèn cú pháp tại vị trí con trỏ / bọc chữ đang chọn.
// Ảnh trong bài: chọn ảnh → khung Chỉnh ảnh (cắt / xoay, mặc định giữ tỉ lệ gốc) → tải lên Cloudinary (thư mục blog) ngay khi Áp dụng — link ảnh nằm trong nội dung. Nút 🕯 chèn thẻ mẫu nến [[san-pham:id]]
type Props = { value: string; onChange: (v: string) => void; title: string };
const IMAGE_SIDE = 1600;

type Tool = "h2" | "h3" | "b" | "i" | "ul" | "ol" | "q" | "a";
const TOOLS: { key: Tool; label: string; icon: React.ReactNode }[] = [
  { key: "h2", label: "Tiêu đề mục (H2) — hiện trong mục lục", icon: <b>H2</b> },
  { key: "h3", label: "Tiêu đề nhỏ (H3)", icon: <b>H3</b> },
  { key: "b", label: "In đậm", icon: <BoldOutlined /> },
  { key: "i", label: "In nghiêng", icon: <ItalicOutlined /> },
  { key: "ul", label: "Danh sách", icon: <UnorderedListOutlined /> },
  { key: "ol", label: "Danh sách số", icon: <OrderedListOutlined /> },
  { key: "q", label: "Trích dẫn / mẹo nổi bật", icon: <b>❝</b> },
  { key: "a", label: "Chèn link (vd /products hoặc https://…)", icon: <LinkOutlined /> },
];

export function MarkdownEditor({ value, onChange, title }: Props) {
  const { message } = App.useApp();
  const ref = useRef<TextAreaRef>(null);
  const [busy, setBusy] = useState(false);
  const [picking, setPicking] = useState(false);
  const [cropping, setCropping] = useState<string | null>(null);

  // Thay đoạn [start, end) bằng text, đặt con trỏ sau đoạn mới
  const insert = (start: number, end: number, text: string) => {
    const el = ref.current?.resizableTextArea?.textArea;
    onChange(value.slice(0, start) + text + value.slice(end));
    requestAnimationFrame(() => {
      el?.focus();
      el?.setSelectionRange(start + text.length, start + text.length);
    });
  };
  const selection = () => {
    const el = ref.current?.resizableTextArea?.textArea;
    return [el?.selectionStart ?? value.length, el?.selectionEnd ?? value.length] as const;
  };
  // Trong dòng (đậm, nghiêng, link): bọc chữ đang chọn, chưa chọn thì chèn chữ mẫu
  const apply = (make: (sel: string) => string, fallback: string) => {
    const [start, end] = selection();
    insert(start, end, make(value.slice(start, end) || fallback));
  };
  // Khối riêng (tiêu đề, danh sách, ảnh, thẻ mẫu): chưa chọn chữ thì chèn sau hết dòng đang đứng (không tách đôi câu); luôn cách dòng trống trước / sau
  const block = (make: (sel: string) => string, fallback: string) => {
    let [start, end] = selection();
    if (start === end) {
      const nl = value.indexOf("\n", start);
      start = end = nl < 0 ? value.length : nl;
    }
    const before = value.slice(0, start);
    const after = value.slice(end);
    const lead = !before || before.endsWith("\n\n") ? "" : before.endsWith("\n") ? "\n" : "\n\n";
    const tail = after.startsWith("\n\n") ? "" : after.startsWith("\n") ? "\n" : "\n\n";
    insert(start, end, `${lead}${make(value.slice(start, end) || fallback)}${tail}`);
  };
  const lines = (prefix: (i: number) => string) =>
    block(
      (sel) =>
        sel
          .split("\n")
          .map((l, i) => prefix(i) + l.replace(/^([-*]|\d+[.)]|>)\s+/, ""))
          .join("\n"),
      "Nội dung",
    );

  const pickImage = async (file: File) => {
    if (!file.type.startsWith("image/")) return (message.error("Chỉ chọn file ảnh."), false);
    if (file.size > MAX_FILE_MB * 1024 * 1024) return (message.error(`Ảnh lớn hơn ${MAX_FILE_MB} MB.`), false);
    try {
      const url = await prepareImage(file, IMAGE_SIDE);
      rememberOriginal(url, file);
      setCropping(url);
    } catch {
      message.error("Không đọc được ảnh này.");
    }
    return false;
  };
  const insertImage = async (dataUrl: string) => {
    setCropping(null);
    setBusy(true);
    try {
      const [url] = await uploadImages([dataUrl], "blog", `Cẩm nang ${title || "bài viết"}`);
      block((sel) => `![${sel || "Mô tả ảnh"}](${url})`, "");
    } catch (e) {
      message.error(uploadError(e));
    } finally {
      setBusy(false);
    }
  };

  // Chạy công cụ theo mã (trong sự kiện bấm — đọc vị trí con trỏ qua ref)
  const run = (key: Tool) => {
    if (key === "h2") block((s) => `## ${s}`, "Tiêu đề mục");
    else if (key === "h3") block((s) => `### ${s}`, "Tiêu đề nhỏ");
    else if (key === "b") apply((s) => `**${s}**`, "chữ đậm");
    else if (key === "i") apply((s) => `*${s}*`, "chữ nghiêng");
    else if (key === "ul") lines(() => "- ");
    else if (key === "ol") lines((i) => `${i + 1}. `);
    else if (key === "q") lines(() => "> ");
    else apply((s) => `[${s}](https://)`, "chữ có link");
  };

  return (
    <Flex vertical gap={8}>
      <Flex gap={2} wrap align="center" role="toolbar" aria-label="Định dạng bài viết" className="post-toolbar">
        {TOOLS.map((t) => (
          <Tooltip key={t.key} title={t.label}>
            <Button type="text" size="small" icon={t.icon} onClick={() => run(t.key)} aria-label={t.label} />
          </Tooltip>
        ))}
        <Divider type="vertical" />
        <Upload accept="image/*" showUploadList={false} beforeUpload={pickImage} disabled={busy}>
          <Tooltip title="Chèn ảnh (chỉnh khung rồi tải lên kho ảnh)">
            <Button type="text" size="small" icon={busy ? <LoadingOutlined /> : <PictureOutlined />} aria-label="Chèn ảnh" disabled={busy} />
          </Tooltip>
        </Upload>
        <Tooltip title="Chèn thẻ mẫu nến vào giữa bài">
          <Button type="text" size="small" icon={<ShoppingOutlined />} onClick={() => setPicking(true)} aria-label="Chèn mẫu nến" />
        </Tooltip>
      </Flex>
      <Input.TextArea
        ref={ref}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        autoSize={{ minRows: 18, maxRows: 40 }}
        placeholder={"Viết bài ở đây. Dòng trống để sang đoạn mới.\n\n## Tiêu đề mục\nĐoạn văn với **chữ đậm** và [link](/products).\n\n- Mục danh sách"}
        aria-label="Nội dung bài"
        className="post-textarea"
      />
      <ImageCropModal src={cropping} aspects={FREE_FIRST} maxSide={IMAGE_SIDE} hint="trong bài viết (Hủy = không chèn ảnh)" onCancel={() => setCropping(null)} onDone={insertImage} />
      <ProductPicker
        open={picking}
        onClose={() => setPicking(false)}
        onPick={(id) => {
          setPicking(false);
          block(() => `[[san-pham:${id}]]`, "");
        }}
      />
    </Flex>
  );
}
