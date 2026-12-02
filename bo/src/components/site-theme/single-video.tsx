import { DeleteOutlined, UploadOutlined } from "@ant-design/icons";
import { App, Button, Flex, Typography, Upload } from "antd";
import { HEAVY_VIDEO_MB, MAX_VIDEO_MB, pickVideo, videoPoster, videoUrl } from "@/lib/site-theme/video";

type Props = {
  value?: string;
  onChange?: (v: string | undefined) => void;
  label: string;
  // Chữ khi trống (vd "Dùng ảnh hero")
  emptyText: string;
};

const ACCEPT = "video/mp4,video/webm,video/quicktime";

// Chọn MỘT video nền (hero): chỉ giữ tệp + xem trước trên máy, tải lên Cloudinary khi bấm Lưu (lib/site-theme/video.ts).
// Xem trước chạy lặp, không tiếng, không nút điều khiển — như trên web
export function SingleVideo({ value, onChange, label, emptyText }: Props) {
  const { message } = App.useApp();

  const pick = (file: File) => {
    if (!file.type.startsWith("video/")) return (message.error("Chỉ chọn file video (MP4, WebM, MOV)."), false);
    const mb = file.size / 1024 / 1024;
    if (mb > MAX_VIDEO_MB) return (message.error(`Video lớn hơn ${MAX_VIDEO_MB} MB — cắt ngắn hoặc nén bớt rồi chọn lại.`), false);
    if (mb > HEAVY_VIDEO_MB) message.warning(`Video ${Math.round(mb)} MB — nên dưới ${HEAVY_VIDEO_MB} MB (10–20 giây) để khách mở web trên điện thoại nhanh hơn.`);
    onChange?.(pickVideo(file));
    return false;
  };

  return (
    <Flex gap={12} align="flex-start" wrap>
      <div
        aria-label={label}
        role="img"
        style={{ width: 220, height: 140, borderRadius: 8, background: "#282720", border: "1px solid #e5e2da", overflow: "hidden", display: "grid", placeItems: "center", flexShrink: 0 }}
      >
        {value ? (
          <video
            key={value}
            src={videoUrl(value, 640)}
            poster={videoPoster(value, 440)}
            autoPlay
            muted
            loop
            playsInline
            disablePictureInPicture
            style={{ width: "100%", height: "100%", objectFit: "cover", pointerEvents: "none" }}
          />
        ) : (
          <Typography.Text style={{ color: "#c9c3b4", fontSize: 12, padding: 12, textAlign: "center" }}>{emptyText}</Typography.Text>
        )}
      </div>
      <Flex vertical gap={8}>
        <Upload accept={ACCEPT} showUploadList={false} beforeUpload={pick}>
          <Button icon={<UploadOutlined />} aria-label={`Chọn video: ${label}`}>
            {value ? "Đổi video" : "Chọn video"}
          </Button>
        </Upload>
        {value && (
          <Button type="text" danger icon={<DeleteOutlined />} onClick={() => onChange?.(undefined)} aria-label={`Bỏ video: ${label}`}>
            Bỏ video
          </Button>
        )}
      </Flex>
    </Flex>
  );
}
