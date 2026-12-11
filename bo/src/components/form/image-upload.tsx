import { DeleteOutlined, EyeOutlined, LoadingOutlined, PlusOutlined, ScissorOutlined, StarFilled, StarOutlined } from "@ant-design/icons";
import { App, Button, Flex, Image, Upload } from "antd";
import { Tooltip } from "@/components/tooltip";
import { useEffect, useRef, useState } from "react";
import { ImageCropModal } from "@/components/form/image-crop-modal";
import { ASPECT, rememberOriginal, type CropAspect } from "@/lib/craft/crop";
import { imageUrl, MAX_FILE_MB, MAX_IMAGES, MAX_SIDE, prepareImage } from "@/lib/craft/image";
import { brand } from "@/theme";

// Cạnh ô ảnh — ô "Thêm ảnh" dùng cùng kích thước (xem .image-upload-trigger trong index.css)
const TILE = 112;

// Mặc định: ô vuông như thẻ sản phẩm trên web
const SQUARE_FIRST: CropAspect[] = [ASPECT.square, ASPECT.landscape, ASPECT.portrait, ASPECT.free];

type Props = {
  value?: string[];
  onChange?: (images: string[]) => void;
  max?: number;
  // Tỉ lệ cho chọn khi Chỉnh ảnh — cái đầu là tỉ lệ web dùng cho ô này
  aspects?: CropAspect[];
  // Ảnh hiện ở đâu (câu gợi ý trong khung chỉnh ảnh)
  cropHint?: string;
};

// Upload nhiều ảnh (tối đa max, mặc định MAX_IMAGES); ảnh đầu tiên là ảnh chính. Dùng như một field của antd Form.
// Chọn ảnh chỉ nén + xem trước trên máy; form gọi uploadImages() khi bấm Lưu mới tải lên kho ảnh (Cloudinary).
// Nút Chỉnh ảnh (kéo cạnh / góc khung, xoay, tỉ lệ khung) — cắt thẳng vào ảnh để web hiện đúng khung đã chọn (form/image-crop-modal.tsx)
export function ImageUpload({ value = [], onChange, max = MAX_IMAGES, aspects = SQUARE_FIRST, cropHint }: Props) {
  const { message } = App.useApp();
  const [preview, setPreview] = useState<string | null>(null);
  const [editing, setEditing] = useState<number | null>(null);
  const [busy, setBusy] = useState(0);
  // Chọn nhiều file thì beforeUpload chạy cho từng file — giữ danh sách mới nhất + số ảnh đang nén ở ref
  const latest = useRef(value);
  const pending = useRef(0);
  useEffect(() => {
    latest.current = value;
  }, [value]);

  const beforeUpload = async (file: File) => {
    if (file.size > MAX_FILE_MB * 1024 * 1024) {
      message.warning(`${file.name} lớn hơn ${MAX_FILE_MB}MB, đã bỏ qua.`);
      return Upload.LIST_IGNORE;
    }
    if (latest.current.length + pending.current >= max) {
      message.warning(`Chỉ thêm được tối đa ${max} ảnh.`);
      return Upload.LIST_IGNORE;
    }
    pending.current += 1;
    setBusy(pending.current);
    try {
      const url = await prepareImage(file);
      rememberOriginal(url, file);
      latest.current = [...latest.current, url];
      onChange?.(latest.current);
    } catch {
      message.error(`Không đọc được ${file.name}.`);
    } finally {
      pending.current -= 1;
      setBusy(pending.current);
    }
    return Upload.LIST_IGNORE;
  };

  const makeMain = (i: number) => onChange?.([value[i], ...value.filter((_, j) => j !== i)]);
  const remove = (i: number) => onChange?.(value.filter((_, j) => j !== i));
  const replace = (i: number, url: string) => onChange?.(value.map((v, j) => (j === i ? url : v)));

  // Tự vẽ từng ô ảnh: thanh nút luôn hiện bên dưới (không phụ thuộc hover, bấm được trên cảm ứng)
  return (
    <>
      <Flex wrap gap={12}>
        {value.map((src, i) => (
          <Flex key={`${i}-${src.slice(-16)}`} vertical gap={6} style={{ width: TILE }}>
            <button
              type="button"
              onClick={() => setPreview(src)}
              aria-label={`Xem ảnh ${i + 1}`}
              className="image-tile"
              style={{ width: TILE, height: TILE, outlineColor: i === 0 ? brand.ember : undefined }}
            >
              <img src={imageUrl(src, 112)} alt="" style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }} />
              {i === 0 && (
                <span
                  style={{
                    position: "absolute",
                    left: 6,
                    top: 6,
                    padding: "1px 8px",
                    borderRadius: 999,
                    fontSize: 11,
                    fontWeight: 500,
                    color: "#fff",
                    background: brand.ember,
                  }}
                >
                  Ảnh chính
                </span>
              )}
            </button>
            <Flex justify="space-between" className="image-actions" style={{ background: "#f6f6f3", borderRadius: 10, padding: 2 }}>
              <Tooltip title={i === 0 ? "Đang là ảnh chính" : "Đặt làm ảnh chính"}>
                <Button
                  type="text"
                  size="small"
                  disabled={i === 0}
                  aria-label={i === 0 ? `Ảnh ${i + 1} đang là ảnh chính` : `Đặt ảnh ${i + 1} làm ảnh chính`}
                  icon={i === 0 ? <StarFilled style={{ color: brand.ember }} /> : <StarOutlined />}
                  onClick={() => makeMain(i)}
                />
              </Tooltip>
              <Tooltip title="Chỉnh ảnh (cắt, xoay)">
                <Button type="text" size="small" aria-label={`Chỉnh ảnh ${i + 1}`} icon={<ScissorOutlined />} onClick={() => setEditing(i)} />
              </Tooltip>
              <Tooltip title="Xem ảnh">
                <Button type="text" size="small" aria-label={`Xem ảnh ${i + 1}`} icon={<EyeOutlined />} onClick={() => setPreview(src)} />
              </Tooltip>
              <Tooltip title="Xóa ảnh">
                <Button type="text" size="small" danger aria-label={`Xóa ảnh ${i + 1}`} icon={<DeleteOutlined />} onClick={() => remove(i)} />
              </Tooltip>
            </Flex>
          </Flex>
        ))}

        {value.length + busy < max && (
          <Upload className="image-upload-trigger" listType="picture-card" accept="image/*" multiple showUploadList={false} beforeUpload={beforeUpload}>
            <button type="button" style={{ border: 0, background: "none", cursor: "pointer" }}>
              {busy ? <LoadingOutlined /> : <PlusOutlined />}
              <div style={{ marginTop: 8 }}>{busy ? "Đang xử lý ảnh…" : "Thêm ảnh"}</div>
            </button>
          </Upload>
        )}
      </Flex>
      <ImageCropModal
        src={editing === null ? null : (value[editing] ?? null)}
        aspects={aspects}
        maxSide={MAX_SIDE}
        hint={cropHint}
        onCancel={() => setEditing(null)}
        onDone={(url) => {
          if (editing !== null) replace(editing, url);
          setEditing(null);
        }}
      />
      {preview && <Image src={preview} alt="" style={{ display: "none" }} preview={{ open: true, src: preview, onOpenChange: (open) => !open && setPreview(null) }} />}
    </>
  );
}
