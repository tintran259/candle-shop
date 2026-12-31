// Thiệp lời chúc (docs/pages/greetings.md): kiểu dữ liệu, mã thiệp, gọi BE.
// Tạo / sửa / xem bản nháp gọi thẳng từ trình duyệt (endpoint truyền từ trang máy chủ như form Liên hệ); trang /thiep/<mã> đọc ở máy chủ (không lưu đệm)
import { API_URL } from "@/lib/shop";

export const TEMPLATE_IDS = ["thu-tay", "buu-thiep", "kraft", "in-noi", "valentine", "tet"] as const;
export type TemplateId = (typeof TEMPLATE_IDS)[number];
export const LIMITS = { to: 40, from: 40, message: 300, photos: 3 };

// Nội dung thiệp (đủ để vẽ). code / createdAt: có khi đã tạo (bìa in Nº + ngày)
export type GreetingCard = { template: TemplateId; to: string; from: string; message: string; photos: string[]; code?: string; createdAt?: string };
export type Greeting = GreetingCard & { code: string; status: "draft" | "active" | "hidden"; createdAt: string; editable?: boolean };

export const normalizeCode = (s: string) => s.toUpperCase().replace(/[^A-Z0-9]/g, "");
export const formatCode = (c: string) => (c.length === 8 ? `${c.slice(0, 4)}-${c.slice(4)}` : c);
export const isTemplate = (t: string): t is TemplateId => (TEMPLATE_IDS as readonly string[]).includes(t);

// Ngày tạo theo giờ VN: "31.12.2026"
export function cardDate(iso?: string) {
  const d = new Date(new Date(iso ?? Date.now()).getTime() + 7 * 3_600_000).toISOString();
  return `${d.slice(8, 10)}.${d.slice(5, 7)}.${d.slice(0, 4)}`;
}

// Trang người nhận: thiệp đã mở → nội dung; nháp → { status: "draft" }; không có / ẩn → null; BE lỗi → "error"
export async function getGreeting(code: string): Promise<Greeting | { status: "draft" } | null | "error"> {
  try {
    const res = await fetch(`${API_URL}/shop/greetings/${encodeURIComponent(normalizeCode(code))}`, { cache: "no-store", signal: AbortSignal.timeout(30_000) });
    if (res.status === 404) return null;
    if (!res.ok) return "error";
    const g = (await res.json()) as Greeting;
    return g.status === "draft" ? { status: "draft" } : g;
  } catch {
    return "error";
  }
}

// Gọi BE từ trình duyệt; lỗi thì ném Error có lời nhắn của BE (hoặc lời chung). BE trên Render có thể đang khởi động → chờ tối đa 60 giây
export async function callGreetings<T>(url: string, init: { method: string; token?: string; body?: object }): Promise<T> {
  let res: Response;
  try {
    res = await fetch(url, {
      method: init.method,
      headers: { ...(init.body && { "Content-Type": "application/json" }), ...(init.token && { "X-Edit-Token": init.token }) },
      body: init.body && JSON.stringify(init.body),
      signal: AbortSignal.timeout(60_000),
    });
  } catch {
    throw new Error("Chưa kết nối được tới shop — kiểm tra mạng rồi thử lại.");
  }
  const data = (await res.json().catch(() => ({}))) as T & { message?: string | string[] };
  if (!res.ok) throw Object.assign(new Error([data.message].flat()[0] || "Có lỗi, thử lại sau ít phút."), { status: res.status });
  return data;
}

// Thiệp đã tạo trên máy này (mã + mã sửa) — trang /loi-chuc liệt kê để mở lại
export const MINE_KEY = "loi-chuc-cua-toi-v1";
export type Mine = { code: string; token: string; to: string; at: string };
export function readMine(): Mine[] {
  try {
    const v = JSON.parse(localStorage.getItem(MINE_KEY) ?? "[]") as Mine[];
    return Array.isArray(v) ? v : [];
  } catch {
    return [];
  }
}
export function rememberMine(m: Mine) {
  try {
    localStorage.setItem(MINE_KEY, JSON.stringify([m, ...readMine().filter((x) => x.code !== m.code)].slice(0, 20)));
    // Báo danh sách trên cùng tab (sự kiện storage thật chỉ tới tab khác)
    dispatchEvent(new Event("storage"));
  } catch {
    // trình duyệt chặn bộ nhớ: bỏ qua
  }
}
