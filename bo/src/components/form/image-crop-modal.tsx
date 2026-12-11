import { RotateLeftOutlined, RotateRightOutlined, UndoOutlined } from "@ant-design/icons";
import { App, Button, Flex, Modal, Segmented, Spin, Typography } from "antd";
import { useEffect, useState } from "react";
import ReactCrop, { centerCrop, makeAspectCrop, type PercentCrop } from "react-image-crop";
import "react-image-crop/dist/ReactCrop.css";
import { cropImage, editOf, rotatedView, type CropAspect, type CropBox } from "@/lib/craft/crop";

type Props = {
  // Ảnh đang chỉnh; null = đóng
  src: string | null;
  // Tỉ lệ khung cho chọn — cái đầu là tỉ lệ web đang dùng cho ô này (hoặc Tự do)
  aspects: CropAspect[];
  // Cạnh dài tối đa của ảnh sau khi cắt (như khi chọn ảnh)
  maxSide: number;
  onDone: (url: string) => void;
  onCancel: () => void;
  // Câu dưới tiêu đề: ảnh hiện ở đâu trên web
  hint?: string;
};

// Khung lớn nhất theo tỉ lệ, đặt giữa ảnh; Tự do = cả ảnh
function fullBox(ratio: number | undefined, w: number, h: number): PercentCrop {
  if (!ratio) return { unit: "%", x: 0, y: 0, width: 100, height: 100 };
  return centerCrop(makeAspectCrop({ unit: "%", ...(w / h > ratio ? { height: 100 } : { width: 100 }) }, ratio, w, h), w, h);
}

// Cỡ ảnh sau khi cắt (px) — để biết ảnh còn đủ nét không
function outputSize(box: CropBox, size: { w: number; h: number }, maxSide: number) {
  const w = (box.width / 100) * size.w;
  const h = (box.height / 100) * size.h;
  const k = Math.min(1, maxSide / Math.max(w, h));
  return `${Math.round(w * k)} × ${Math.round(h * k)} px`;
}

const HANDLE_LABELS = {
  cropArea: "Khung cắt — dùng phím mũi tên để di chuyển",
  nwDragHandle: "Kéo góc trên trái",
  nDragHandle: "Kéo cạnh trên",
  neDragHandle: "Kéo góc trên phải",
  eDragHandle: "Kéo cạnh phải",
  seDragHandle: "Kéo góc dưới phải",
  sDragHandle: "Kéo cạnh dưới",
  swDragHandle: "Kéo góc dưới trái",
  wDragHandle: "Kéo cạnh trái",
};

// Khung chỉnh ảnh: kéo 8 nút ở cạnh / góc để đổi cỡ khung, kéo giữa khung để di chuyển, xoay 90°, đổi tỉ lệ khung (hoặc Tự do).
// Phần trong khung là phần hiện trên web. Bấm Áp dụng thì cắt thẳng vào ảnh (chưa tải lên — vẫn chờ bấm Lưu form)
export function ImageCropModal({ src, ...rest }: Props) {
  // Mỗi ảnh một phiên chỉnh riêng (key) — mở ảnh khác thì bắt đầu lại từ khung lần trước của ảnh đó
  return src ? <CropDialog key={src} src={src} {...rest} /> : null;
}

function CropDialog({ src, aspects, maxSide, onDone, onCancel, hint }: Props & { src: string }) {
  const { message } = App.useApp();
  const edit = editOf(src);
  const found = aspects.findIndex((a) => a.label === edit.aspect);
  const [aspectIdx, setAspectIdx] = useState(Math.max(0, found));
  const [rotation, setRotation] = useState(edit.rotation ?? 0);
  const [view, setView] = useState<string>();
  const [size, setSize] = useState<{ w: number; h: number }>();
  const [box, setBox] = useState<PercentCrop>();
  // Khung lần trước: chỉ dùng lần mở đầu (đúng tỉ lệ cũ); xoay / đổi tỉ lệ / đặt lại thì bỏ
  const [initial, setInitial] = useState<CropBox | undefined>(found >= 0 ? edit.box : undefined);
  const [busy, setBusy] = useState(false);
  const ratio = aspects[aspectIdx]?.ratio;

  // Ảnh hiện trong khung theo góc xoay
  useEffect(() => {
    let alive = true;
    let made: string | undefined;
    rotatedView(edit.source, rotation)
      .then((url) => {
        made = url === edit.source ? undefined : url;
        if (alive) setView(url);
      })
      .catch(() => alive && message.error("Không mở được ảnh để chỉnh."));
    return () => {
      alive = false;
      if (made) URL.revokeObjectURL(made);
    };
  }, [edit.source, rotation, message]);

  const onLoad = (e: React.SyntheticEvent<HTMLImageElement>) => {
    const { naturalWidth: w, naturalHeight: h } = e.currentTarget;
    setSize({ w, h });
    setBox(initial ? { unit: "%", ...initial } : fullBox(ratio, w, h));
    setInitial(undefined);
  };
  const pickAspect = (i: number) => {
    setAspectIdx(i);
    if (size) setBox(fullBox(aspects[i]?.ratio, size.w, size.h));
  };
  // Xoay: bỏ khung cũ (tính theo ảnh chưa xoay) — Áp dụng khóa tới khi ảnh xoay xong và có khung mới
  const turn = (deg: number) => {
    setInitial(undefined);
    setBox(undefined);
    setSize(undefined);
    setRotation((r) => (r + deg + 360) % 360);
  };
  const reset = () => {
    setAspectIdx(0);
    if (rotation) turn(-rotation);
    else if (size) setBox(fullBox(aspects[0]?.ratio, size.w, size.h));
  };

  const apply = async () => {
    if (!box) return;
    setBusy(true);
    try {
      onDone(await cropImage(edit.source, box, rotation, maxSide, aspects[aspectIdx]?.label));
    } catch {
      message.error("Không chỉnh được ảnh này. Thử chọn lại ảnh từ máy.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal
      open
      title="Chỉnh ảnh"
      width={720}
      onCancel={onCancel}
      maskClosable={false}
      footer={
        <Flex justify="space-between" wrap gap={8}>
          <Button icon={<UndoOutlined />} onClick={reset}>
            Đặt lại
          </Button>
          <Flex gap={8}>
            <Button onClick={onCancel}>Hủy</Button>
            <Button type="primary" loading={busy} disabled={!box?.width || !box?.height} onClick={apply}>
              Áp dụng
            </Button>
          </Flex>
        </Flex>
      }
    >
      <Typography.Paragraph type="secondary" style={{ marginBottom: 12 }}>
        Kéo các nút ở cạnh / góc khung để đổi cỡ, kéo giữa khung để di chuyển. Phần trong khung là phần hiện{hint ? ` ${hint}` : " trên web"}.
      </Typography.Paragraph>
      <div className="image-crop-stage">
        {view ? (
          <ReactCrop crop={box} onChange={(_, pct) => setBox(pct)} aspect={ratio} keepSelection ruleOfThirds minWidth={24} minHeight={24} ariaLabels={HANDLE_LABELS}>
            <img src={view} alt="Ảnh đang chỉnh" crossOrigin="anonymous" onLoad={onLoad} />
          </ReactCrop>
        ) : (
          <Spin />
        )}
      </div>

      <Flex vertical gap={12} style={{ marginTop: 16 }}>
        {aspects.length > 1 && (
          <Flex align="center" gap={12} wrap>
            <Typography.Text style={{ width: 56 }}>Tỉ lệ</Typography.Text>
            <Segmented
              aria-label="Tỉ lệ khung"
              value={aspectIdx}
              onChange={pickAspect}
              options={aspects.map((a, i) => ({ value: i, title: `${a.title}${i === 0 && a.ratio ? " — tỉ lệ web đang dùng" : ""}`, label: i === 0 && a.ratio ? `${a.label} · web` : a.label }))}
            />
          </Flex>
        )}
        <Flex align="center" gap={12} wrap>
          <Typography.Text style={{ width: 56 }}>Xoay</Typography.Text>
          <Button icon={<RotateLeftOutlined />} onClick={() => turn(-90)} aria-label="Xoay trái">
            Trái
          </Button>
          <Button icon={<RotateRightOutlined />} onClick={() => turn(90)} aria-label="Xoay phải">
            Phải
          </Button>
          {box && size && (
            <Typography.Text type="secondary" style={{ marginLeft: "auto" }} aria-live="polite">
              Ảnh sau khi cắt: {outputSize(box, size, maxSide)}
            </Typography.Text>
          )}
        </Flex>
      </Flex>
    </Modal>
  );
}
