import { DownloadOutlined, PlusOutlined } from "@ant-design/icons";
import { Button, Card, Empty, Flex, Grid, Spin, Tabs, Typography } from "antd";
import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router";
import { BulkSteps } from "@/components/orders/bulk-steps";
import { OrderCreateDrawer } from "@/components/orders/order-create-drawer";
import { OrderDrawer } from "@/components/orders/order-drawer";
import { OrderPageActions } from "@/components/orders/order-page-actions";
import { StatStrip } from "@/components/stat-strip";
import { PrintHost, PrintMenu } from "@/components/orders/order-print";
import { OrderTable } from "@/components/orders/order-table";
import { OrderToolbar } from "@/components/orders/order-toolbar";
import { OrdersSkeleton } from "@/components/skeletons";
import { useOrderDraft } from "@/hooks/use-order-draft";
import { useOrderExport } from "@/hooks/use-order-export";
import { useOrders } from "@/hooks/use-orders";
import { rememberOrders, useOrder, useOrdersVersion } from "@/hooks/orders-store";
import { formatMoneyShort } from "@/lib/format";
import { defaultOrderFilters, SORTS, localOrderPage, orderPageQuery, type OrderFilters, type OrderPage } from "@/lib/orders/filters";
import { api as api_ } from "@/lib/api";
import { REMOTE } from "@/lib/data-mode";
import { useDebounced, useServerPage } from "@/lib/use-server-page";
import { needsAttention, paymentStateMeta, statusMeta, type PaymentState } from "@/lib/orders/labels";
import { deliveryIssues, orderFlow, type OrderStatus } from "@/lib/orders/types";
import { useDrawerTarget, useOpenParam } from "@/lib/use-open-param";
import { usePageQuery } from "@/lib/use-page-query";
import { useTitle } from "@/lib/use-title";

const tabs: (OrderStatus | "all")[] = ["all", ...orderFlow, ...deliveryIssues, "cancelled"];

// Quản lý đơn hàng làm theo đơn: thanh toán → làm → giao
export function OrdersPage() {
  useTitle("Đơn hàng");
  const mobile = Grid.useBreakpoint().sm === false;
  const api = useOrders();
  // Đơn đang tạo dở: nút Tạo đơn hàng thành Tiếp tục đơn nháp
  const { draft } = useOrderDraft();
  const { orders } = api;
  const { exportXlsx, exportTemplate } = useOrderExport();
  // Dashboard link thẳng tới danh sách đã lọc: ?status=, ?payment=, ?sort=, ?late=1, ?wholesale=1
  const [params] = useSearchParams();
  // Ba bộ lọc này nằm trên URL: tải lại trang, gửi link, mở lại từ lịch sử vẫn đúng tab
  const [typed, setTyped] = useState<Pick<OrderFilters, "q" | "range">>({ q: "" });
  const [urlStatus, urlPayment, urlSort] = [params.get("status"), params.get("payment"), params.get("sort")];
  const filters: OrderFilters = {
    ...typed,
    status: tabs.find((t) => t === urlStatus) ?? "all",
    payment: urlPayment && urlPayment in paymentStateMeta ? (urlPayment as PaymentState) : undefined,
    sort: SORTS.find((s) => s.value === urlSort)?.value ?? defaultOrderFilters.sort,
    late: params.get("late") === "1" || undefined,
    wholesale: params.get("wholesale") === "1" || undefined,
  };
  // Lọc / tìm / sắp xếp / phân trang ở BE (GET /admin/orders/page), tìm kiếm đợi ngừng gõ.
  // Thao tác ghi đơn tới BE xong (sửa, chuyển bước, đơn mới) thì tải lại trang ở nền
  const q = useDebounced(filters.q);
  const version = useOrdersVersion();
  const rawPage = Math.max(1, Number(params.get("page")) || 1);
  const limit = Number(params.get("limit")) || 10;
  const query = orderPageQuery({ ...filters, q }, rawPage, limit);
  const { data, loading: pageLoading } = useServerPage<OrderPage>(
    `orders?${query}`,
    () => api_<OrderPage>("GET", `/admin/orders/page?${query}`),
    () => localOrderPage(orders, { ...filters, q }, rawPage, limit),
    [REMOTE ? version : orders],
  );
  // Đơn của trang vào kho trong máy: mở chi tiết, chọn nhiều đơn, thao tác ngay không cần tải thêm
  useEffect(() => rememberOrders(data?.items ?? []), [data]);
  const total = data?.total ?? 0;
  const pager = usePageQuery(api.loading || !data ? undefined : total);
  const { paginationProps } = pager;
  const pagination = useMemo(() => paginationProps(total, "đơn"), [paginationProps, total]);
  // Đơn của trang lấy bản trong máy nếu có — vừa sửa / chuyển bước là bảng đổi ngay, không đợi tải lại
  // Memo để bảng (memo) chỉ render lại khi dữ liệu/trang đổi — không phải khi mở drawer
  const items = useMemo(() => {
    const byId = new Map(orders.map((o) => [o.id, o]));
    return (data?.items ?? []).map((o) => byId.get(o.id) ?? o);
  }, [data, orders]);
  // Đơn đã chọn để in / chuyển bước hàng loạt (có thể ở nhiều trang); đổi bộ lọc thì bỏ chọn
  const [selected, setSelected] = useState<string[]>([]);
  const chosen = useMemo(() => orders.filter((o) => selected.includes(o.id)), [orders, selected]);
  // Đổi bộ lọc thì quay về trang 1
  const setFilters = (f: OrderFilters) => {
    setTyped({ q: f.q, range: f.range });
    setSelected([]);
    pager.go(1, undefined, {
      status: f.status === "all" ? null : f.status,
      payment: f.payment ?? null,
      late: f.late ? "1" : null,
      wholesale: f.wholesale ? "1" : null,
      sort: f.sort === defaultOrderFilters.sort ? null : f.sort,
    });
  };
  // Đơn đang mở nằm trên URL (?order=id; ?order=new = tạo đơn, ?order=new-wholesale = tạo đơn sỉ) — Dashboard, tìm kiếm, thông báo link thẳng tới
  const [openId, setOpenId] = useOpenParam("order");
  const creating = openId === "new" || openId === "new-wholesale";
  // Đóng drawer thì URL bỏ ?order= ngay — giữ đơn vừa xem để drawer trượt ra vẫn đúng nội dung
  const { shown: shownId } = useDrawerTarget(creating ? null : openId);
  // Mỗi lần mở "Tạo đơn" là form mới; ?customer=id (từ hồ sơ khách) điền sẵn khách
  const { key: createKey } = useDrawerTarget(creating ? openId : null);
  // Sửa đơn: ?edit=id, mở đè lên chi tiết đơn
  const [editId, setEditId] = useOpenParam("edit");
  const { shown: editShown, key: editKey } = useDrawerTarget(editId);
  const editing = useOrder(editShown);
  const shown = useOrder(creating ? null : shownId);

  const drawer = (
    <>
      <OrderDrawer open={!!openId && !creating} order={shown} api={api} onClose={() => setOpenId(null)} onEdit={setEditId} />
      <OrderCreateDrawer
        key={`create:${createKey}`}
        open={creating}
        wholesale={createKey.startsWith("new-wholesale")}
        customerId={params.get("customer") ?? undefined}
        onClose={() => setOpenId(null)}
        onCreated={(id) => setOpenId(id, true)}
      />
      {editing && <OrderCreateDrawer key={`edit:${editKey}`} open={!!editId} order={editing} onClose={() => setEditId(null)} />}
      <PrintHost />
    </>
  );

  // Khung chờ và trang đã tải cùng đặt drawer ở vị trí thứ hai của Fragment → React giữ nguyên drawer khi danh sách tải xong (không trượt ra hai lần)
  if (api.loading || !data)
    return (
      <>
        <OrdersSkeleton />
        {drawer}
      </>
    );

  const count = (s: OrderStatus | "all") => data.counts[s] ?? 0;
  const { late, toCollect } = data.summary;
  // Xuất Excel: mọi đơn khớp bộ lọc (không chỉ trang đang xem); dùng chữ tìm vừa gõ, không đợi độ trễ
  const exportAll = async () => exportXlsx(REMOTE ? (await api_<OrderPage>("GET", `/admin/orders/page?${orderPageQuery(filters, 1, 5000)}`)).items : localOrderPage(orders, filters, 1, 1e9).items);
  const stats = [
    { label: "Chờ thanh toán", value: count("pending") },
    { label: "Cần làm", value: count("paid") + count("producing"), note: late ? `${late} đơn trễ hạn` : undefined },
    { label: "Chờ giao", value: count("ready") },
    { label: "Giao lỗi cần xử lý", value: deliveryIssues.reduce((n, s) => n + count(s), 0) },
    { label: "Còn phải thu", value: formatMoneyShort(toCollect) },
  ];

  return (
    <>
      <Flex vertical gap={mobile ? 12 : 16}>
        <Flex justify="space-between" align="flex-end" wrap gap={mobile ? 12 : 16}>
          <div>
            <Typography.Title level={3} style={{ marginBottom: mobile ? 0 : 4 }}>
              Đơn hàng
            </Typography.Title>
            {!mobile && <Typography.Text type="secondary">Theo dõi từ lúc khách thanh toán, xưởng làm (2–3 ngày) tới khi giao xong.</Typography.Text>}
          </div>
          <OrderPageActions canExport={!!total} onExport={exportAll} onTemplate={exportTemplate} draft={!!draft} onCreate={(wholesale) => setOpenId(wholesale ? "new-wholesale" : "new")} />
        </Flex>

        <StatStrip stats={stats} label="Tổng quan đơn hàng" />

        <Card styles={{ body: { padding: mobile ? "0 12px 12px" : "4px 16px 16px" } }}>
          <Tabs
            activeKey={filters.status}
            onChange={(k) => setFilters({ ...filters, status: k as OrderFilters["status"] })}
            items={tabs.map((s) => {
              const n = count(s);
              // Trạng thái chờ shop xử lý còn đơn: chấm màu nhấn trước tên (khớp số trên menu Đơn hàng)
              const alert = s !== "all" && n > 0 && needsAttention(s);
              return {
                key: s,
                label: (
                  <span className={alert ? "tab-attention" : undefined}>
                    {alert && <span className="tab-dot" aria-hidden />}
                    {s === "all" ? "Tất cả" : statusMeta[s].label} · {n}
                    {alert && <span className="sr-only"> (cần xử lý)</span>}
                  </span>
                ),
              };
            })}
          />
          <OrderToolbar filters={filters} onChange={setFilters} count={total} />
        </Card>

        {/* Đổi trạng thái / bộ lọc / trang: giữ danh sách cũ, phủ vòng quay đang tải — không nháy khung trống */}
        <Card styles={{ body: { padding: 12 } }} aria-busy={pageLoading}>
          <Spin spinning={pageLoading} delay={120}>
            {chosen.length > 0 && (
              <Flex className="bulk-bar" align="center" gap={8} wrap role="region" aria-label="Đơn đã chọn">
                <Typography.Text strong>Đã chọn {chosen.length} đơn</Typography.Text>
                <BulkSteps orders={chosen} onDone={() => setSelected([])} />
                <PrintMenu orders={chosen} label={`In ${chosen.length} đơn`} />
                <Button onClick={() => exportXlsx(chosen)} icon={<DownloadOutlined />}>
                  Xuất Excel
                </Button>
                <Button type="link" onClick={() => setSelected([])}>
                  Bỏ chọn
                </Button>
              </Flex>
            )}
            {total ? (
              <OrderTable items={items} onOpen={setOpenId} pagination={pagination} selected={selected} onSelect={setSelected} />
            ) : count("all") ? (
              <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="Không có đơn hàng khớp bộ lọc.">
                <Button onClick={() => setFilters(defaultOrderFilters)}>Xóa bộ lọc</Button>
              </Empty>
            ) : (
              <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="Chưa có đơn hàng nào.">
                <Button type="primary" icon={<PlusOutlined />} onClick={() => setOpenId("new")}>
                  Tạo đơn hàng đầu tiên
                </Button>
              </Empty>
            )}
          </Spin>
        </Card>
      </Flex>
      {drawer}
    </>
  );
}
