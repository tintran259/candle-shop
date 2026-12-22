// OpenStreetMap (giả lập fetch, không gọi mạng): cách hỏi Nominatim từ đầy đủ tới gần đúng, giãn cách 1 lượt / giây,
// ma trận OSRM một lượt gọi (thứ tự lng,lat), cặp không có đường = null, lỗi mạng / quá tải → thông báo tiếng Việt
import { Osm, queries } from './osm.js';

const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });

describe('queries', () => {
  it('bỏ số nhà, rồi tên đường + tỉnh, rồi phường + tỉnh', () => {
    expect(queries('45/2 Tân Lập, Phường Đông Hòa, Thành phố Hồ Chí Minh')).toEqual([
      '45/2 Tân Lập, Phường Đông Hòa, Thành phố Hồ Chí Minh',
      'Tân Lập, Phường Đông Hòa, Thành phố Hồ Chí Minh',
      'Tân Lập, Thành phố Hồ Chí Minh',
      'Phường Đông Hòa, Thành phố Hồ Chí Minh',
    ]);
    expect(queries('Số 12A Lê Lợi, Quận 1')).toEqual(['Số 12A Lê Lợi, Quận 1', 'Lê Lợi, Quận 1']);
    expect(queries('Chợ Bến Thành')).toEqual(['Chợ Bến Thành']);
    expect(queries(' , ')).toEqual([]);
  });
});

describe('Osm', () => {
  const fetchMock = vi.fn<typeof fetch>();
  beforeEach(() => {
    fetchMock.mockReset();
    vi.stubGlobal('fetch', fetchMock);
  });
  afterEach(() => vi.unstubAllGlobals());

  it('geocode: kết quả lần hỏi đầu = đúng; phải bỏ bớt mới thấy = gần đúng; không thấy → undefined; giãn cách ≥ 1 giây', async () => {
    const osm = new Osm();
    fetchMock.mockResolvedValueOnce(json([{ lat: '10.77', lon: '106.70', display_name: '12 Lê Lợi', category: 'building' }]));
    expect(await osm.geocode('12 Lê Lợi, Quận 1')).toEqual({ lat: 10.77, lng: 106.7, formatted: '12 Lê Lợi', approx: false });
    const url = new URL(fetchMock.mock.calls[0][0] as string);
    expect(url.pathname).toBe('/search');
    expect(url.searchParams.get('countrycodes')).toBe('vn');
    const init = fetchMock.mock.calls[0][1] as RequestInit;
    expect((init.headers as Record<string, string>)['User-Agent']).toBeTruthy();

    fetchMock.mockResolvedValueOnce(json([])).mockResolvedValueOnce(json([{ lat: '10.8', lon: '106.7' }]));
    const started = Date.now();
    expect(await osm.geocode('45 Tân Lập, Phường Đông Hòa')).toMatchObject({ lat: 10.8, approx: true });
    expect(Date.now() - started).toBeGreaterThanOrEqual(2000);

    // Lần đầu đã thấy nhưng chỉ là con đường → vẫn gần đúng
    fetchMock.mockResolvedValueOnce(json([{ lat: '10.85', lon: '106.76', category: 'highway', addresstype: 'tertiary' }]));
    expect(await osm.geocode('33/5 Hoàng Diệu 2, Phường Linh Xuân')).toMatchObject({ approx: true });

    fetchMock.mockResolvedValue(json([]));
    expect(await osm.geocode('Không có')).toBeUndefined();
  }, 15_000);

  it('matrix: một lượt OSRM, tọa độ lng,lat, làm tròn, null giữ nguyên', async () => {
    const osm = new Osm();
    fetchMock.mockResolvedValueOnce(
      json({
        code: 'Ok',
        distances: [
          [0, 1234.6],
          [null, 0],
        ],
        durations: [
          [0, 300.4],
          [null, 0],
        ],
      }),
    );
    const m = await osm.matrix([
      { lat: 10.77, lng: 106.7 },
      { lat: 10.84, lng: 106.72 },
    ]);
    expect(fetchMock.mock.calls[0][0] as string).toContain('/table/v1/driving/106.7,10.77;106.72,10.84?annotations=distance,duration');
    expect(m).toEqual({
      distance: [
        [0, 1235],
        [null, 0],
      ],
      duration: [
        [0, 300],
        [null, 0],
      ],
    });
    fetchMock.mockResolvedValueOnce(json({ code: 'InvalidQuery' }, 400));
    await expect(
      osm.matrix([
        { lat: 1, lng: 1 },
        { lat: 2, lng: 2 },
      ]),
    ).rejects.toMatchObject({ status: 503 });
  });

  it('lỗi: 429 → quá tải, mạng lỗi → 503', async () => {
    const osm = new Osm();
    fetchMock.mockResolvedValueOnce(json({}, 429));
    await expect(
      osm.matrix([
        { lat: 1, lng: 1 },
        { lat: 2, lng: 2 },
      ]),
    ).rejects.toMatchObject({ status: 429 });
    fetchMock.mockRejectedValueOnce(new Error('ECONNRESET'));
    await expect(
      osm.matrix([
        { lat: 1, lng: 1 },
        { lat: 2, lng: 2 },
      ]),
    ).rejects.toMatchObject({ status: 503 });
  });
});
