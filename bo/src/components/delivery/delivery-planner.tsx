import { CarOutlined, NodeIndexOutlined, SaveOutlined } from "@ant-design/icons";
import { Alert, App, Button, Card, Col, Flex, Grid, Radio, Row, Statistic, Switch, theme, Typography } from "antd";
import { useEffect, useMemo, useRef, useState } from "react";
import { OrderPicker } from "@/components/delivery/order-picker";
import { StopActions } from "@/components/delivery/stop-actions";
import { StopList } from "@/components/delivery/stop-list";
import { startTrip, useDeliveryTrips } from "@/hooks/use-delivery";
import { useLocate } from "@/hooks/use-locate";
import { useOrders } from "@/hooks/use-orders";
import { useSettings } from "@/hooks/use-settings";
import { formatDistance, formatDuration } from "@/lib/delivery/distance";
import { loadDraft, saveDraft } from "@/lib/delivery/draft";
import { currentPosition, geocode } from "@/lib/delivery/geo";
import { newTripId, planTrip, type Plan } from "@/lib/delivery/plan";
import { geoFresh, isSelfDelivery, MAX_STOPS, type Point, type Trip, type TripStart } from "@/lib/delivery/types";
import { afterSave } from "@/lib/local-store";

// Lập chuyến mới (docs/pages/delivery.md): chọn đơn → điểm xuất phát → quay về hay không → Lập lộ trình (thứ tự ngắn nhất) → Lưu / Bắt đầu giao.
// Lựa chọn + lộ trình vừa lập giữ trong bản nháp trên máy (lib/delivery/draft.ts) tới khi Bắt đầu giao / Lưu chuyến.
// Điện thoại (dưới lg): không cuộn lồng trong danh sách đơn, nút Lập lộ trình / Bắt đầu giao / Lưu chuyến nằm ở thanh dính đáy màn hình (chỉ khi đã chọn đơn / có lộ trình), lập xong tự cuộn tới lộ trình
export function DeliveryPlanner({ carrier }: { carrier: string }) {
  const { message } = App.useApp();
  const stacked = Grid.useBreakpoint().lg === false;
  const { token } = theme.useToken();
  const result = useRef<HTMLDivElement>(null);
  const { orders, ship, redeliver } = useOrders();
  const { trips, save } = useDeliveryTrips();
  const { settings, save: saveSettings } = useSettings();
  // Đơn Đang giao trong chuyến đang chạy thì không lập lại
  const running = useMemo(() => new Set(trips.filter((t) => t.status === "active").flatMap((t) => t.stops.map((s) => s.orderId))), [trips]);
  const candidates = useMemo(() => orders.filter((o) => isSelfDelivery(o) && !(o.status === "shipping" && running.has(o.id))), [orders, running]);
  const byId = useMemo(() => new Map(orders.map((o) => [o.id, o])), [orders]);
  const planned = useMemo(() => {
    const m = new Map<string, string>();
    trips
      .filter((t) => t.status === "planned")
      .forEach((t) => t.stops.forEach((s) => m.set(s.orderId, new Date(t.createdAt).toLocaleString("vi-VN", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" }))));
    return m;
  }, [trips]);

  const [draft] = useState(() => loadDraft((id) => byId.has(id)));
  const [day, setDay] = useState<string | undefined>(draft.day);
  const [selected, setSelected] = useState<Set<string>>(() => new Set(draft.selected));
  const { locating, missing, failed, locate, tryLocate } = useLocate(candidates);
  const [mode, setMode] = useState(draft.mode);
  const [here, setHere] = useState<Point | undefined>(draft.here);
  const [roundTrip, setRoundTrip] = useState(draft.roundTrip);
  const [plan, setPlan] = useState<Plan | undefined>(draft.plan);
  useEffect(() => saveDraft({ selected: [...selected], day, mode, here, roundTrip, plan }), [selected, day, mode, here, roundTrip, plan]);
  const [busy, setBusy] = useState(false);
  const reset =
    <T,>(set: (v: T) => void) =>
    (v: T) => (set(v), setPlan(undefined));

  const sender = settings.sender;
  const senderGeo = geoFresh(sender.geo, sender.address) ? sender.geo : undefined;
  const chosen = candidates.filter((o) => selected.has(o.id) && (!day || o.readyDate === day));
  const start: TripStart | undefined = mode === "sender" ? senderGeo && { lat: senderGeo.lat, lng: senderGeo.lng, label: "Địa chỉ lấy hàng" } : here && { ...here, label: "Vị trí hiện tại" };

  const resolveStart = async (): Promise<TripStart> => {
    if (start && mode === "sender") return start;
    if (mode === "here") {
      const p = await currentPosition();
      setHere(p);
      return { ...p, label: "Vị trí hiện tại" };
    }
    if (!sender.address.trim()) throw new Error("Chưa có địa chỉ lấy hàng — nhập ở Cài đặt › Người gửi hoặc chọn Vị trí hiện tại.");
    const found = await geocode(sender.address);
    if (!found) throw new Error("Không tìm thấy địa chỉ lấy hàng — sửa ở Cài đặt › Người gửi hoặc chọn Vị trí hiện tại.");
    const { lat, lng, approx } = found;
    if (approx) message.info("Địa chỉ lấy hàng chỉ tìm được vị trí gần đúng — thứ tự giao có thể lệch một chút.");
    void saveSettings({ ...settings, sender: { ...sender, geo: { lat, lng, source: "auto", address: sender.address, ...(approx ? { approx } : {}) } } });
    return { lat, lng, label: "Địa chỉ lấy hàng" };
  };

  const make = async () => {
    setBusy(true);
    try {
      const from = await resolveStart();
      const located: (Point & { orderId: string })[] = [];
      for (const o of chosen) {
        const geo = geoFresh(o.shippingGeo, o.shippingAddress) ? o.shippingGeo : await locate(o);
        if (geo) located.push({ orderId: o.id, lat: geo.lat, lng: geo.lng });
      }
      if (!located.length) return void message.warning("Chưa đơn nào tìm được vị trí — kiểm tra lại địa chỉ đơn hoặc bấm Nhập vị trí.");
      if (located.length < chosen.length) message.warning(`${chosen.length - located.length} đơn chưa có vị trí nên chưa xếp vào chuyến.`);
      setPlan(await planTrip(from, located, roundTrip));
      if (stacked) requestAnimationFrame(() => result.current?.scrollIntoView({ behavior: "smooth", block: "start" }));
    } catch (e) {
      message.error(e instanceof Error ? e.message : "Không lập được lộ trình, thử lại.");
    } finally {
      setBusy(false);
    }
  };

  const keep = (status: Trip["status"]) => {
    if (!plan) return;
    const at = new Date().toISOString();
    const trip: Trip = {
      id: newTripId(),
      status: "planned",
      start: plan.start,
      roundTrip: plan.roundTrip,
      stops: plan.stops,
      distance: plan.distance,
      duration: plan.duration,
      createdAt: at,
      updatedAt: at,
    };
    if (status === "active") {
      const n = startTrip(trip, orders, { ship, redeliver }, carrier);
      afterSave(() => message.success(`Bắt đầu giao ${n} đơn — các đơn chuyển sang Đang giao.`));
    } else {
      void save(trip);
      afterSave(() => message.success("Đã lưu chuyến giao."));
    }
    setPlan(undefined);
    setSelected(new Set());
  };

  const size = stacked ? "small" : "default";
  const canPlan = !!chosen.length && chosen.length <= MAX_STOPS;
  const planButton = (
    <Button type="primary" icon={<NodeIndexOutlined />} loading={busy} disabled={!canPlan} onClick={() => void make()} block={stacked}>
      Lập lộ trình{stacked && chosen.length ? ` · ${chosen.length} đơn` : ""}
    </Button>
  );
  const tripButtons = (
    <>
      <Button type="primary" icon={<CarOutlined />} onClick={() => keep("active")} style={stacked ? { flex: 2 } : undefined}>
        Bắt đầu giao
      </Button>
      <Button icon={<SaveOutlined />} onClick={() => keep("planned")} style={stacked ? { flex: 1 } : undefined}>
        Lưu chuyến
      </Button>
    </>
  );
  const stat = { value: { fontSize: stacked ? 17 : 22 } };

  // Mọi màn hình cùng thứ tự: 1. Điểm xuất phát (chọn một lần) → 2. Chọn đơn → 3. Lộ trình. Máy tính: bước 1, 2 cột trái, lộ trình cột phải
  const pickerCard = (
    <Card size={size} title={`2. Chọn đơn (${chosen.length})`} extra={!stacked && planButton} styles={stacked ? undefined : { body: { maxHeight: 560, overflow: "auto" } }}>
      <OrderPicker
        orders={candidates}
        day={day}
        onDay={reset(setDay)}
        selected={selected}
        onSelect={reset(setSelected)}
        planned={planned}
        locating={locating}
        missing={missing}
        maxAttempts={settings.maxDeliveryAttempts}
        failed={failed}
        onLocate={(o) => void tryLocate(o)}
      />
    </Card>
  );
  const startCard = (
    <Card size={size} title="1. Điểm xuất phát">
      <Flex vertical gap={12}>
        <Radio.Group
          value={mode}
          onChange={(e) => reset(setMode)(e.target.value)}
          options={[
            { value: "sender", label: "Địa chỉ lấy hàng" },
            { value: "here", label: "Vị trí hiện tại" },
          ]}
        />
        <Typography.Text type="secondary" style={{ fontSize: 13 }}>
          {mode === "sender" ? sender.address || "Chưa có địa chỉ lấy hàng (Cài đặt › Người gửi)." : here ? "Đã lấy vị trí hiện tại." : "Lấy vị trí của máy khi bấm Lập lộ trình."}
        </Typography.Text>
        <Flex gap={8} align="center">
          <Switch checked={roundTrip} onChange={reset(setRoundTrip)} aria-label="Quay về điểm xuất phát" />
          <Typography.Text>Quay về điểm xuất phát</Typography.Text>
        </Flex>
        {chosen.length > MAX_STOPS && <Alert type="warning" showIcon title={`Mỗi chuyến tối đa ${MAX_STOPS} đơn — bỏ bớt ${chosen.length - MAX_STOPS} đơn.`} />}
      </Flex>
    </Card>
  );
  const resultCard = plan && (
    <div ref={result} style={{ scrollMarginTop: 72 }}>
      <Card size={size} title="3. Lộ trình ngắn nhất">
        <Flex gap={stacked ? 20 : 32} style={{ marginBottom: 16 }} wrap>
          <Statistic title="Quãng đường" value={formatDistance(plan.distance)} styles={stat} />
          <Statistic title="Chạy xe" value={formatDuration(plan.duration)} styles={stat} />
          <Statistic title="Số đơn" value={plan.stops.length} styles={stat} />
        </Flex>
        <StopList stops={plan.stops} orders={byId} startLabel={plan.start.label ?? "Điểm xuất phát"} back={plan.back} extra={(o) => <StopActions order={o} carrier={carrier} />} />
        {!stacked && (
          <Flex gap={8} wrap style={{ marginTop: 16 }}>
            {tripButtons}
          </Flex>
        )}
      </Card>
    </div>
  );

  return (
    <>
      {stacked ? (
        <Flex vertical gap={16}>
          {startCard}
          {pickerCard}
          {resultCard}
        </Flex>
      ) : (
        <Row gutter={[16, 16]}>
          <Col xs={24} lg={11}>
            <Flex vertical gap={16}>
              {startCard}
              {pickerCard}
            </Flex>
          </Col>
          <Col xs={24} lg={13}>
            {resultCard ?? (
              <Card title="3. Lộ trình ngắn nhất">
                <Typography.Text type="secondary">Chọn đơn rồi bấm Lập lộ trình — thứ tự giao hiện ở đây.</Typography.Text>
              </Card>
            )}
          </Col>
        </Row>
      )}
      {stacked && (plan || chosen.length > 0) && (
        <Flex
          gap={8}
          style={{
            position: "sticky",
            bottom: 0,
            zIndex: 10,
            margin: "16px -16px 0",
            padding: "12px 16px calc(12px + env(safe-area-inset-bottom))",
            background: token.colorBgLayout,
            boxShadow: "0 -4px 12px rgba(0, 0, 0, 0.06)",
          }}
        >
          {plan ? tripButtons : planButton}
        </Flex>
      )}
    </>
  );
}
