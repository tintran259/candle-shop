// Bản đồ miễn phí OpenStreetMap (docs/pages/delivery.md): đổi địa chỉ ra tọa độ bằng Nominatim, đo quãng đường / thời gian bằng OSRM.
// Không cần key. Máy chủ công cộng có giới hạn → BE gọi thay trình duyệt: Nominatim tối đa 1 lượt / giây (xếp hàng), có User-Agent riêng.
// Đổi máy chủ (tự dựng) bằng NOMINATIM_URL / OSRM_URL; GEO_USER_AGENT để ghi tên ứng dụng + liên hệ theo chính sách của Nominatim
import { HttpException, HttpStatus, Injectable, ServiceUnavailableException } from '@nestjs/common';

export type Point = { lat: number; lng: number };
export type Matrix = { distance: (number | null)[][]; duration: (number | null)[][] };
// approx: không tìm được đúng số nhà, lấy vị trí của đường / phường — thứ tự giao có thể lệch một chút
export type Found = Point & { formatted?: string; approx: boolean };

const NOMINATIM_GAP_MS = 1100;
// Kết quả là con đường / ranh giới hành chính / khu vực (không phải một nhà / địa điểm cụ thể) → gần đúng, kể cả khi tìm được ngay ở lần hỏi đầu.
// Nominatim: category "highway" = đường (addresstype là cấp đường: primary, tertiary, residential…), "boundary" / "place" / "landuse" = khu vực
const AREA_CATEGORIES = new Set(['highway', 'boundary', 'place', 'landuse']);

// Các cách hỏi lần lượt, từ đầy đủ tới gần đúng: "45/2 Tân Lập, Phường Đông Hòa, TP HCM" → bỏ số nhà → tên đường + tỉnh → phường + tỉnh
export function queries(address: string): string[] {
  const parts = address
    .split(',')
    .map((p) => p.trim())
    .filter(Boolean);
  if (!parts.length) return [];
  const street = parts[0].replace(/^(số\s*)?[\d/\-a-zA-Z]*\d[\d/\-a-zA-Z]*\s+/i, '').trim();
  const out = [parts.join(', ')];
  if (street && street !== parts[0]) out.push([street, ...parts.slice(1)].join(', '));
  if (parts.length > 2 && street) out.push([street, parts[parts.length - 1]].join(', '));
  if (parts.length >= 3) out.push(parts.slice(-2).join(', '));
  return [...new Set(out)];
}

@Injectable()
export class Osm {
  private queue: Promise<unknown> = Promise.resolve();
  private last = 0;

  private get nominatim() {
    return (process.env.NOMINATIM_URL || 'https://nominatim.openstreetmap.org').replace(/\/+$/, '');
  }
  private get osrm() {
    return (process.env.OSRM_URL || 'https://router.project-osrm.org').replace(/\/+$/, '');
  }

  private async get<T>(url: string, name: string): Promise<T> {
    let res: Response;
    try {
      res = await fetch(url, { headers: { 'User-Agent': process.env.GEO_USER_AGENT || 'shop-delivery-planner/1.0', 'Accept-Language': 'vi' }, signal: AbortSignal.timeout(15_000) });
    } catch {
      throw new ServiceUnavailableException(`Không gọi được ${name} (mạng hoặc máy chủ bản đồ lỗi), thử lại.`);
    }
    if (res.status === 429) throw new HttpException(`${name} đang quá tải lượt gọi — đợi một chút rồi thử lại.`, HttpStatus.TOO_MANY_REQUESTS);
    if (!res.ok && res.status !== 400) throw new ServiceUnavailableException(`${name} lỗi ${res.status}, thử lại.`);
    return (await res.json()) as T;
  }

  // Nominatim: lần lượt từng lượt, cách nhau ≥ 1,1 giây
  private search(q: string) {
    const run = this.queue.then(async () => {
      const wait = this.last + NOMINATIM_GAP_MS - Date.now();
      if (wait > 0) await new Promise((r) => setTimeout(r, wait));
      try {
        const params = new URLSearchParams({ q, format: 'jsonv2', limit: '1', countrycodes: 'vn' });
        return await this.get<{ lat?: string; lon?: string; display_name?: string; category?: string }[]>(`${this.nominatim}/search?${params}`, 'Nominatim');
      } finally {
        this.last = Date.now();
      }
    });
    this.queue = run.catch(() => undefined);
    return run;
  }

  // Địa chỉ → tọa độ; thử từ đầy đủ tới gần đúng, không thấy thì undefined
  async geocode(address: string): Promise<Found | undefined> {
    const tries = queries(address);
    for (const [i, q] of tries.entries()) {
      const r = (await this.search(q))[0];
      const lat = Number(r?.lat);
      const lng = Number(r?.lon);
      if (r && Number.isFinite(lat) && Number.isFinite(lng)) return { lat, lng, formatted: r.display_name, approx: i > 0 || AREA_CATEGORIES.has(r.category ?? '') };
    }
    return undefined;
  }

  // Ma trận quãng đường (mét) / thời gian (giây) theo đường phố, một lượt gọi OSRM; cặp không có đường thì null
  async matrix(points: Point[]): Promise<Matrix> {
    const coords = points.map((p) => `${p.lng},${p.lat}`).join(';');
    const body = await this.get<{ code?: string; distances?: (number | null)[][]; durations?: (number | null)[][] }>(`${this.osrm}/table/v1/driving/${coords}?annotations=distance,duration`, 'OSRM');
    if (body.code !== 'Ok' || !body.distances || !body.durations) throw new ServiceUnavailableException('OSRM không đo được quãng đường giữa các điểm, thử lại.');
    const round = (m: (number | null)[][]) => m.map((row) => row.map((v) => (typeof v === 'number' ? Math.round(v) : null)));
    return { distance: round(body.distances), duration: round(body.durations) };
  }
}
