// "Dán & nhập tự động" (docs/pages/address.md#dán--nhập-tự-động): tách tên, SĐT, email, kênh đặt, địa chỉ từ tin nhắn khách dán vào
// (chép từ Zalo / Facebook, có nhãn "Tên:", "SĐT:", "Đ/c:" hoặc không). Nhận dạng theo quy tắc, không gọi dịch vụ ngoài
import { detect } from "@/lib/address/detect";
import type { Admin, AddressKind } from "@/lib/address/admin";
import { fold } from "@/lib/address/text";
import type { OrderChannel } from "@/lib/orders/create";

export type PastedCustomer = { name?: string; phone?: string; email?: string; channel?: OrderChannel; address?: string };

type Field = keyof PastedCustomer;
const LABELS: [Field, RegExp][] = [
  ["name", /^(?:ho\s*(?:va\s*)?ten|ten(?:\s*khach(?:\s*hang)?)?|nguoi\s*nhan|khach(?:\s*hang)?|name)$/],
  ["phone", /^(?:sdt|so\s*dien\s*thoai|so\s*dt|dien\s*thoai|dt|phone|tel|zalo)$/],
  ["email", /^(?:e-?mail|mail)$/],
  ["address", /^(?:dia\s*chi(?:\s*(?:giao|nhan)(?:\s*hang)?)?|d\s*\/\s*c|dc|address|giao\s*(?:toi|den|ve))$/],
  ["channel", /^(?:dat\s*qua|kenh|nguon)$/],
];

// Số Việt Nam: 0xxxxxxxxx / +84 / 84, cho phép dấu cách, chấm, gạch giữa các số
const PHONE = /(?:\+?84|0)(?:[\s.-]?\d){8,10}(?!\d)/;
const EMAIL = /[\w.+-]+@[\w-]+(?:\.[\w-]+)+/;
// Dấu hiệu địa chỉ (đã bỏ dấu): số nhà, đường, phường, quận… — tránh chữ trùng họ tên (Ngô, Tô, Kiệt…)
const ADDRESS_WORD = /\b(?:so|duong|pho|phuong|xa|quan|huyen|thi xa|thi tran|tp|thanh pho|ap|thon|khu pho|kp|hem|chung cu|toa|block|kdc|kcn)\b|\b[pqf]\.?\s*\d|\b[pq]\.\s*[a-z]/;

const CHANNELS: [OrderChannel, RegExp][] = [
  ["zalo", /\bzalo\b/],
  ["facebook", /\b(?:facebook|fb|messenger|mess|fanpage|inbox page)\b/],
  ["store", /\b(?:tai cua hang|tai shop|ghe shop|den shop|mua truc tiep)\b/],
  ["phone", /\b(?:goi dien|qua dien thoai|hotline)\b/],
  ["other", /\b(?:instagram|ig|tiktok|shopee)\b/],
];
const channelOf = (s: string) => CHANNELS.find(([, re]) => re.test(fold(s)))?.[0];

// "0944.889.900" / "+84 944 889 900" → "0944 889 900"
export function formatPhone(raw: string) {
  let d = raw.replace(/\D/g, "");
  if (d.startsWith("84") && d.length >= 11) d = `0${d.slice(2)}`;
  return d.length === 10 ? `${d.slice(0, 4)} ${d.slice(4, 7)} ${d.slice(7)}` : d;
}

const clean = (s: string) => s.replace(/^[\s,.;:–-]+|[\s,.;:–-]+$/g, "").replace(/\s+/g, " ");

type Admins = Partial<Record<AddressKind, Admin>>;
const looksAddress = (s: string, admins?: Admins) => /\d/.test(s) || ADDRESS_WORD.test(fold(s)) || !!(admins && detect(admins, s)?.province);
const looksName = (s: string) => /^[\p{L}][\p{L}\s.']*$/u.test(s) && s.split(" ").length <= 6 && s.length <= 50;

// Đoạn vừa có tên vừa có địa chỉ ("Ngô Thanh Vy 12 Lê Lợi…"): tách ở chữ số / từ địa chỉ đầu tiên
function splitNameAddress(s: string) {
  const f = fold(s);
  const at = [f.search(/\d/), f.search(ADDRESS_WORD)].filter((i) => i > 0).sort((a, b) => a - b)[0];
  if (!at) return undefined;
  const name = clean(s.slice(0, at));
  return looksName(name) && name.split(" ").length >= 2 ? { name, address: clean(s.slice(at)) } : undefined;
}

export function parseCustomer(text: string, admins?: Admins): PastedCustomer {
  const out: PastedCustomer = {};
  const rest: string[] = [];
  // 1. Dòng có nhãn "Tên: …", "SĐT - …", "Đ/c: …"
  for (const line of text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean)) {
    const m = line.match(/^([^:：]{1,30}?)\s*[:：]\s*(.+)$/);
    const field =
      m &&
      LABELS.find(([, re]) =>
        re.test(
          fold(m[1])
            .replace(/[^a-z/\s-]/g, "")
            .trim(),
        ),
      )?.[0];
    if (!m || !field) {
      rest.push(line);
      continue;
    }
    const v = clean(m[2]);
    if (field === "channel") out.channel = channelOf(v) ?? out.channel;
    else if (field === "phone" && PHONE.test(v)) out.phone ??= formatPhone(v.match(PHONE)![0]);
    else if (field !== "phone") out[field] ??= v;
  }
  // 2. Phần không nhãn: lấy SĐT, email ra (thành chỗ ngắt), rồi chia đoạn theo dòng, " - ", " | ", ";"
  let body = rest.join("\n");
  const phone = body.match(PHONE);
  if (phone) {
    out.phone ??= formatPhone(phone[0]);
    body = body.replace(phone[0], "\n");
  }
  const email = body.match(EMAIL);
  if (email) {
    out.email ??= email[0];
    body = body.replace(email[0], "\n");
  }
  out.channel ??= channelOf(text);
  const chunks = body
    .split(/\n|\s[-–|]\s|;/)
    .map(clean)
    .filter((c) => c && !CHANNELS.some(([, re]) => re.test(fold(c)) && c.split(" ").length <= 3));
  const addressParts: string[] = [];
  for (const c of chunks) {
    if (!out.name && looksName(c) && !looksAddress(c, admins)) out.name = c;
    else if (!out.name && !out.address && splitNameAddress(c)) {
      const both = splitNameAddress(c)!;
      out.name = both.name;
      addressParts.push(both.address);
    } else if (looksAddress(c, admins) || addressParts.length) addressParts.push(c);
  }
  if (!out.address && addressParts.length) out.address = addressParts.join(", ");
  return Object.fromEntries(Object.entries(out).filter(([, v]) => v)) as PastedCustomer;
}

// Đọc bộ nhớ tạm (trình duyệt hỏi quyền; Firefox / trang http không có) — không được thì trả chuỗi rỗng
export const readClipboard = () => (navigator.clipboard?.readText ? navigator.clipboard.readText().catch(() => "") : Promise.resolve(""));
