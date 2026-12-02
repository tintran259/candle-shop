import { PlayCircleFilled } from "@ant-design/icons";
import { Modal } from "antd";
import { useState } from "react";
import { videoPoster, videoUrl } from "@/lib/site-theme/video";
import type { MediaImage } from "@/lib/media";

// Ô video trong Kho ảnh: ảnh khung đầu + nút Play; bấm mở hộp xem video (có nút điều khiển, không tự bật tiếng)
export function MediaVideo({ img }: { img: MediaImage }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" className="media-video-thumb" onClick={() => setOpen(true)} aria-label={`Xem video ${img.name}`}>
        <img src={videoPoster(img.url, 400)} alt="" loading="lazy" />
        <PlayCircleFilled aria-hidden className="media-video-play" />
      </button>
      <Modal open={open} onCancel={() => setOpen(false)} footer={null} title={img.name} width={880} destroyOnHidden centered>
        <video
          src={videoUrl(img.url, 1280)}
          poster={videoPoster(img.url, 1280)}
          controls
          autoPlay
          muted
          loop
          playsInline
          style={{ width: "100%", display: "block", borderRadius: 8, background: "#000" }}
        />
      </Modal>
    </>
  );
}
