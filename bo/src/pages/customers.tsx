import { DownloadOutlined, ReloadOutlined } from "@ant-design/icons";
import { Button, Card, Empty, Flex, Grid, Popconfirm, Spin, Typography } from "antd";
import { useMemo, useState } from "react";
import { CustomerDrawer } from "@/components/customers/customer-drawer";
import { CustomerTable } from "@/components/customers/customer-table";
import { CustomerToolbar } from "@/components/customers/customer-toolbar";
import { CustomersSkeleton } from "@/components/skeletons";
import { StatStrip, type PageStat } from "@/components/stat-strip";
import { useCustomers, useCustomersWrites } from "@/hooks/use-customers";
import { useOrders } from "@/hooks/use-orders";
import { useOrderList, useOrdersVersion } from "@/hooks/orders-store";
import { defaultCustomerFilters, exportCustomersXlsx, localCustomerPage, type CustomerFilters, type CustomerPage } from "@/lib/customers/filters";
import { customerStats, groupOrdersByPhone, phoneKey } from "@/lib/customers/stats";
import { api as api_ } from "@/lib/api";
import { REMOTE } from "@/lib/data-mode";
import { useDebounced, useServerPage } from "@/lib/use-server-page";
import { useSearchParams } from "react-router";
import { formatMoneyShort, formatNumber } from "@/lib/format";
import { useDrawerTarget, useOpenParam } from "@/lib/use-open-param";
import { usePageQuery } from "@/lib/use-page-query";
import { useTitle } from "@/lib/use-title";

// Danh sách khách: hồ sơ (tài khoản hoặc khách vãng lai) + số liệu mua hàng tính từ đơn
export function CustomersPage() {
  useTitle("Khách hàng");
  const api = useCustomers();
  const { orders, loading: ordersLoading } = useOrders();
  const version = useOrdersVersion();
  const loading = api.loading || ordersLoading;
  const phone = Grid.useBreakpoint().sm === false;
  const [filters, setFiltersState] = useState<CustomerFilters>(defaultCustomerFilters);

  // Lọc / tìm / sắp xếp / phân trang ở BE (GET /admin/customers/page — số liệu tính từ đơn ở BE); tìm kiếm đợi ngừng gõ.
  // Sửa hồ sơ / có đơn mới (kho trong máy đổi) thì tải lại trang ở nền
  const q = useDebounced(filters.q);
  const [params] = useSearchParams();
  const rawPage = Math.max(1, Number(params.get("page")) || 1);
  const limit = Number(params.get("limit")) || 10;
  const query = new URLSearchParams(Object.entries({ ...filters, q, page: String(rawPage), limit: String(limit) }).filter((e): e is [string, string] => !!e[1])).toString();
  const byPhone = useMemo(() => (REMOTE ? undefined : groupOrdersByPhone(orders)), [orders]);
  const customerWrites = useCustomersWrites();
  const { data, loading: pageLoading } = useServerPage<CustomerPage>(
    `customers?${query}`,
    () => api_<CustomerPage>("GET", `/admin/customers/page?${query}`),
    () =>
      localCustomerPage(
        api.customers.map((customer) => ({ customer, stats: customerStats(customer, byPhone!) })),
        { ...filters, q },
        rawPage,
        limit,
      ),
    REMOTE ? [customerWrites, version] : [api.customers, orders],
  );
  const total = data?.total ?? 0;
  const pager = usePageQuery(loading || !data ? undefined : total);
  const { paginationProps, resetPage } = pager;
  const pagination = useMemo(() => paginationProps(total, "khách"), [paginationProps, total]);
  const setFilters = (f: CustomerFilters) => {
    setFiltersState(f);
    resetPage();
  };

  // Hồ sơ đang mở nằm trên URL (?customer=id) — tìm kiếm, drawer đơn hàng link thẳng tới
  const [openId, setOpenId] = useOpenParam("customer");
  const { shown } = useDrawerTarget(openId);
  // Drawer hồ sơ: số liệu + danh sách đơn của riêng khách đang mở (BE lọc theo SĐT), tính trong máy
  const openCustomer = api.customers.find((c) => c.id === shown);
  const { orders: own, loading: ownLoading } = useOrderList(openCustomer ? { phone: openCustomer.phone } : null, (all) =>
    all.filter((o) => phoneKey(o.customer.phone) === phoneKey(openCustomer!.phone)),
  );
  const row = useMemo(() => (openCustomer ? { customer: openCustomer, stats: customerStats(openCustomer, groupOrdersByPhone(own)) } : undefined), [openCustomer, own]);
  const drawer = <CustomerDrawer open={!!openId} row={row} api={api} loading={loading || ownLoading} onClose={() => setOpenId(null)} />;

  // Khung chờ và trang đã tải cùng đặt drawer ở vị trí thứ hai của Fragment → React giữ nguyên drawer khi danh sách tải xong (không trượt ra hai lần)
  if (loading || !data)
    return (
      <>
        <CustomersSkeleton />
        {drawer}
      </>
    );

  const { counts, summary, tags, items } = data;
  const count = (seg: CustomerFilters["segment"]) => counts[seg] ?? 0;
  // Xuất Excel: mọi khách khớp bộ lọc (không chỉ trang đang xem); dùng chữ tìm vừa gõ, không đợi độ trễ
  const exportAll = async () => {
    const all = REMOTE
      ? (await api_<CustomerPage>("GET", `/admin/customers/page?${new URLSearchParams(Object.entries({ ...filters, page: "1", limit: "5000" }).filter((e): e is [string, string] => !!e[1]))}`)).items
      : localCustomerPage(
          api.customers.map((customer) => ({ customer, stats: customerStats(customer, byPhone!) })),
          filters,
          1,
          1e9,
        ).items;
    exportCustomersXlsx(all);
  };
  const stats: PageStat[] = [
    { label: "Khách hàng", value: formatNumber(summary.customers), note: `${summary.newIn30} khách mới trong 30 ngày`, tone: "secondary" },
    {
      label: "Tỷ lệ quay lại",
      value: summary.buyers ? `${Math.round((summary.returning / summary.buyers) * 100)}%` : "—",
      note: `${summary.returning}/${summary.buyers} khách mua lại`,
      tone: "secondary",
    },
    { label: "Chi tiêu TB / khách", value: summary.buyers ? formatMoneyShort(summary.spentTotal / summary.buyers) : "—", note: "Khách đã mua hàng", tone: "secondary" },
    { label: "Lâu chưa mua", value: formatNumber(count("at-risk")), note: "Nên gửi ưu đãi", tone: count("at-risk") > 0 ? "warning" : "secondary" },
  ];

  return (
    <>
      <Flex vertical gap={phone ? 12 : 16}>
        <Flex justify="space-between" align="flex-end" wrap gap={phone ? 12 : 16}>
          <div>
            <Typography.Title level={3} style={{ marginBottom: phone ? 0 : 4 }}>
              Khách hàng
            </Typography.Title>
            {!phone && <Typography.Text type="secondary">Khách có tài khoản và khách đặt không đăng nhập, gộp theo số điện thoại.</Typography.Text>}
          </div>
          <Flex gap={8} wrap className="page-actions">
            {!REMOTE && (
              <Popconfirm title="Khôi phục dữ liệu mẫu?" description="Nhãn, ghi chú và trạng thái chặn trên trình duyệt này sẽ mất." okText="Khôi phục" cancelText="Hủy" onConfirm={api.reset}>
                <Button icon={<ReloadOutlined />}>Dữ liệu mẫu</Button>
              </Popconfirm>
            )}
            <Button icon={<DownloadOutlined />} disabled={!total} onClick={exportAll}>
              Xuất Excel
            </Button>
          </Flex>
        </Flex>

        <StatStrip stats={stats} label="Tổng quan khách hàng" />

        <Card styles={{ body: { padding: phone ? 12 : 16 } }}>
          <CustomerToolbar filters={filters} onChange={setFilters} count={count} tags={tags} total={total} />
        </Card>

        {/* Đổi nhóm / bộ lọc / trang: giữ danh sách cũ, phủ vòng quay đang tải */}
        <Card styles={{ body: { padding: 12 } }} aria-busy={pageLoading}>
          <Spin spinning={pageLoading} delay={120}>
            {items.length ? (
              <CustomerTable items={items} onOpen={setOpenId} pagination={pagination} />
            ) : (
              <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="Không có khách khớp bộ lọc.">
                <Button onClick={() => setFilters(defaultCustomerFilters)}>Xóa bộ lọc</Button>
              </Empty>
            )}
          </Spin>
        </Card>
      </Flex>
      {drawer}
    </>
  );
}
