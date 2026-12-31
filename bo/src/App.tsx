import { App as AntdApp, ConfigProvider, Grid } from "antd";
import { useMemo } from "react";
import { NotifyBridge } from "@/lib/notify";
import viVN from "antd/locale/vi_VN";
import { createBrowserRouter, redirect, RouterProvider } from "react-router";
import { RouteError } from "@/components/route-error";
import { AppShellSkeleton } from "@/components/skeletons";
import { AppLayout } from "@/layouts/app-layout";
import { getSession } from "@/lib/auth";
import { NotFoundPage, PlaceholderPage } from "@/pages/placeholder";
import { brand, theme } from "@/theme";

// Chưa đăng nhập (hoặc hết phiên) thì về trang đăng nhập, nhớ trang đang mở để quay lại
const requireSession = ({ request }: { request: Request }) => {
  if (getSession()) return null;
  const { pathname, search } = new URL(request.url);
  return redirect(pathname === "/" ? "/login" : `/login?next=${encodeURIComponent(pathname + search)}`);
};

const router = createBrowserRouter([
  {
    path: "login",
    lazy: async () => ({ Component: (await import("@/pages/login")).LoginPage }),
    // Nền trống cùng màu trong lúc tải code trang đăng nhập
    hydrateFallbackElement: <div style={{ minHeight: "100vh", background: brand.page }} />,
    errorElement: <RouteError />,
  },
  {
    element: <AppLayout />,
    loader: requireSession,
    // Hiện khi trang đầu tiên đang tải code (route lazy)
    hydrateFallbackElement: <AppShellSkeleton />,
    // Lỗi ở chính layout (hiếm) — vẫn có trang báo lỗi thay màn hình mặc định
    errorElement: <RouteError />,
    children: [
      {
        // Lỗi trong trang (kể cả không tải được code trang) hiện bên trong layout — sidebar vẫn còn để chuyển trang khác
        errorElement: <RouteError />,
        children: [
          // Tải code từng trang khi mở tới (tách bundle)
          { index: true, lazy: async () => ({ Component: (await import("@/pages/dashboard")).DashboardPage }) },
          { path: "color-mix", lazy: async () => ({ Component: (await import("@/pages/color-mix")).ColorMixPage }) },
          { path: "inventory", lazy: async () => ({ Component: (await import("@/pages/inventory")).InventoryPage }) },
          { path: "inventory/movements", lazy: async () => ({ Component: (await import("@/pages/stock-movements")).StockMovementsPage }) },
          { path: "orders", lazy: async () => ({ Component: (await import("@/pages/orders")).OrdersPage }) },
          { path: "discounts", lazy: async () => ({ Component: (await import("@/pages/discounts")).DiscountsPage }) },
          { path: "products", lazy: async () => ({ Component: (await import("@/pages/products")).ProductsPage }) },
          { path: "categories", lazy: async () => ({ Component: (await import("@/pages/categories")).CategoriesPage }) },
          { path: "messages", lazy: async () => ({ Component: (await import("@/pages/messages")).MessagesPage }) },
          { path: "posts", lazy: async () => ({ Component: (await import("@/pages/posts")).PostsPage }) },
          { path: "posts/:id", lazy: async () => ({ Component: (await import("@/pages/post")).PostPage }) },
          { path: "deliveries", lazy: async () => ({ Component: (await import("@/pages/deliveries")).DeliveriesPage }) },
          { path: "suppliers", lazy: async () => ({ Component: (await import("@/pages/suppliers")).SuppliersPage }) },
          { path: "greetings", lazy: async () => ({ Component: (await import("@/pages/greetings")).GreetingsPage }) },
          { path: "concepts", lazy: async () => ({ Component: (await import("@/pages/concepts")).ConceptsPage }) },
          { path: "scents", lazy: async () => ({ Component: (await import("@/pages/scents")).ScentsPage }) },
          { path: "cancelled-products", lazy: async () => ({ Component: (await import("@/pages/cancelled-products")).CancelledProductsPage }) },
          { path: "settings", lazy: async () => ({ Component: (await import("@/pages/settings")).SettingsPage }) },
          { path: "settings/site-theme", lazy: async () => ({ Component: (await import("@/pages/site-themes")).SiteThemesPage }) },
          { path: "settings/site-theme/:id", lazy: async () => ({ Component: (await import("@/pages/site-theme")).SiteThemePage }) },
          { path: "settings/media", lazy: async () => ({ Component: (await import("@/pages/media")).MediaPage }) },
          { path: "customers", lazy: async () => ({ Component: (await import("@/pages/customers")).CustomersPage }) },
          { path: ":section", element: <PlaceholderPage /> },
          { path: "*", element: <NotFoundPage /> },
        ],
      },
    ],
  },
]);

export function App() {
  // Ô nhập / nút cao 36px trên máy tính, 40px trên điện thoại (dễ chạm) — nút cùng chiều cao ở styles/controls.css
  const mobile = Grid.useBreakpoint().md === false;
  // Thông báo (message) trên điện thoại: chữ nhỏ, đệm mỏng — một dòng gọn, không che nửa màn hình
  const themed = useMemo(
    () => (mobile ? { ...theme, token: { ...theme.token, controlHeight: 40 }, components: { ...theme.components, Message: { contentPadding: "6px 12px", fontSize: 13, fontSizeLG: 14 } } } : theme),
    [mobile],
  );
  return (
    <ConfigProvider theme={themed} locale={viVN}>
      {/* Thông báo nằm dưới vạch header của drawer (~57px) — không che nút đóng và tiêu đề */}
      <AntdApp message={{ top: mobile ? 64 : 72, maxCount: 2 }}>
        <NotifyBridge />
        <RouterProvider router={router} />
      </AntdApp>
    </ConfigProvider>
  );
}
