// Mã thiệp, mã sửa, giới hạn của thiệp lời chúc (docs/pages/greetings.md)
import { createHash, randomBytes, randomInt, timingSafeEqual } from 'node:crypto';

// Mẫu thiệp (giao diện ở web: fe/src/components/greetings/templates/): Thư tay, Bưu thiếp, Nhãn kraft, In nổi, Valentine, Tết
export const TEMPLATES = ['thu-tay', 'buu-thiep', 'kraft', 'in-noi', 'valentine', 'tet'] as const;
export type Template = (typeof TEMPLATES)[number];
export const STATUSES = ['draft', 'active', 'hidden'] as const;
export type Status = (typeof STATUSES)[number];
export const LIMITS = { to: 40, from: 40, message: 300, photos: 3 };
// Thiệp nháp chưa gắn đơn quá số ngày này thì tự xóa (dọn lúc có thiệp mới)
export const DRAFT_DAYS = 7;

// Không có I / O / 0 / 1 — đọc / gõ tay không nhầm. 32^8 ≈ 1,1 nghìn tỉ mã: đoán mò gần như không trúng
const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export const newCode = () => Array.from({ length: 8 }, () => ALPHABET[randomInt(ALPHABET.length)]).join('');
// Khách gõ "k7qm 2x9p" / "K7QM-2X9P" → "K7QM2X9P"
export const normalizeCode = (s: string) => s.toUpperCase().replace(/[^A-Z0-9]/g, '');
export const formatCode = (c: string) => `${c.slice(0, 4)}-${c.slice(4)}`;

// Mã sửa: chỉ trả cho người tạo một lần, DB giữ bản băm
export const newToken = () => randomBytes(18).toString('base64url');
export const hashToken = (t: string) => createHash('sha256').update(t).digest('hex');
export function tokenMatches(token: string | undefined, hash: string | null) {
  if (!token || !hash) return false;
  const a = Buffer.from(hashToken(token), 'hex');
  const b = Buffer.from(hash, 'hex');
  return a.length === b.length && timingSafeEqual(a, b);
}

// Đếm lượt theo IP trong cửa sổ thời gian (bộ nhớ). hit() trả true khi vượt giới hạn
export class IpLimiter {
  private readonly hits = new Map<string, { count: number; start: number }>();
  constructor(
    private readonly limit: number,
    private readonly windowMs: number,
  ) {}

  hit(ip: string, now = Date.now()) {
    if (this.hits.size > 5000) for (const [k, h] of this.hits) if (now - h.start >= this.windowMs) this.hits.delete(k);
    const h = this.hits.get(ip);
    if (!h || now - h.start >= this.windowMs) {
      this.hits.set(ip, { count: 1, start: now });
      return false;
    }
    h.count += 1;
    return h.count > this.limit;
  }
}
