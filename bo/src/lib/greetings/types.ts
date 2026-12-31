// Thiệp lời chúc (docs/pages/greetings.md): khách tạo trên web (/loi-chuc) hoặc shop tạo hộ; gắn đơn nến thì thiệp mở, người nhận quét QR đọc ở /thiep/<mã>
import { SITE_URL } from "@/lib/posts/types";

export type GreetingStatus = "draft" | "active" | "hidden";
export type Greeting = {
  id: string;
  code: string;
  template: TemplateId;
  to: string;
  from: string;
  message: string;
  photos: string[];
  status: GreetingStatus;
  // web: khách tạo trên web; shop: tạo hộ ở BO
  source: "web" | "shop";
  orderId: string | null;
  orderCode: string | null;
  views: number;
  createdAt: string;
  updatedAt: string;
};
export type GreetingInput = Pick<Greeting, "template" | "to" | "from" | "message" | "photos">;
export type GreetingPatch = Partial<GreetingInput & { status: GreetingStatus; orderCode: string | null }>;

// Cùng danh sách với BE (be/src/greetings/code.ts) và web (fe/src/components/greetings/templates/)
export const TEMPLATES = [
  { id: "thu-tay", name: "Thư tay", hint: "Sinh nhật, người thương" },
  { id: "buu-thiep", name: "Bưu thiếp", hint: "Kỷ niệm, bạn bè" },
  { id: "kraft", name: "Nhãn kraft", hint: "Cảm ơn, đồng nghiệp" },
  { id: "in-noi", name: "In nổi", hint: "Trang trọng, đối tác" },
  { id: "valentine", name: "Valentine", hint: "14/2, ngày yêu" },
  { id: "tet", name: "Tết", hint: "Tết Nguyên đán" },
] as const;
export type TemplateId = (typeof TEMPLATES)[number]["id"];
export const templateName = (id: string) => TEMPLATES.find((t) => t.id === id)?.name ?? id;

export const LIMITS = { to: 40, from: 40, message: 300, photos: 3 };
export const DRAFT_DAYS = 7;

export const statusMeta: Record<GreetingStatus, { label: string; color: string }> = {
  draft: { label: "Chờ gắn đơn", color: "gold" },
  active: { label: "Đã mở", color: "green" },
  hidden: { label: "Đã ẩn", color: "default" },
};

export const formatCode = (c: string) => (c.length === 8 ? `${c.slice(0, 4)}-${c.slice(4)}` : c);
export const normalizeCode = (s: string) => s.toUpperCase().replace(/[^A-Z0-9]/g, "");
// Link người nhận mở (nội dung mã QR)
export const greetingUrl = (code: string) => `${SITE_URL}/thiep/${code}`;
// Tên miền in trên mặt sau thẻ: "2510candle.shop"
export const siteHost = () => SITE_URL.replace(/^https?:\/\/(www\.)?/, "");

// Số ngày còn lại trước khi nháp chưa gắn đơn bị xóa (0 = sắp xóa)
export const draftDaysLeft = (g: Pick<Greeting, "createdAt">, now = Date.now()) => Math.max(0, DRAFT_DAYS - Math.floor((now - new Date(g.createdAt).getTime()) / 86_400_000));

// Mã mới khi chạy dữ liệu trên trình duyệt (BE tự tạo khi chạy thật): 8 ký tự không có I O 0 1
const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
export const localCode = () => Array.from({ length: 8 }, () => ALPHABET[Math.floor(Math.random() * ALPHABET.length)]).join("");

// Dữ liệu mẫu cho chế độ dữ liệu trên trình duyệt (bộ e2e)
export const mockGreetings: Greeting[] = [
  {
    id: "g-mau-1",
    code: "K7QM2X9P",
    template: "thu-tay",
    to: "Lan",
    from: "Minh",
    message: "Tuổi mới chúc em luôn bình yên như ánh nến này — ấm áp, dịu dàng và đủ sáng cho những ngày mệt mỏi.",
    photos: [],
    status: "draft",
    source: "web",
    orderId: null,
    orderCode: null,
    views: 0,
    createdAt: "2026-12-30T08:00:00.000Z",
    updatedAt: "2026-12-30T08:00:00.000Z",
  },
  {
    id: "g-mau-2",
    code: "Q3HV8TRN",
    template: "tet",
    to: "Bố mẹ",
    from: "Con Minh",
    message: "Một năm mới an lành, nhà mình luôn ấm như ánh nến đêm giao thừa. Thương cả nhà!",
    photos: [],
    status: "active",
    source: "shop",
    orderId: null,
    orderCode: "SC261220001",
    views: 6,
    createdAt: "2026-12-20T08:00:00.000Z",
    updatedAt: "2026-12-21T08:00:00.000Z",
  },
];

// Gắn thiệp theo mã khách gửi vào đơn mới (form Tạo đơn): lỗi, hoặc null nếu gắn được
export function greetingProblem(g: Greeting | undefined, raw: string) {
  if (!g) return `Không tìm thấy thiệp ${raw.trim()} — kiểm tra lại mã khách gửi.`;
  if (g.orderCode) return `Thiệp ${formatCode(g.code)} đang gắn đơn ${g.orderCode}.`;
  if (g.status === "hidden") return `Thiệp ${formatCode(g.code)} đang ẩn — mở lại ở trang Thiệp lời chúc trước.`;
  return null;
}
