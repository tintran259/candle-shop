// Trang Sản phẩm: danh sách mẫu nến Đang bán từ BE (GET /api/shop/products), lọc theo dịp / danh mục, sắp xếp, phân trang.
// Bộ lọc nằm trên URL (?q=&concept=&category=&sort=&page=, đọc ở client bằng useSearchParams). Dựng ở máy chủ mỗi lượt xem (connection())
// để HTML có sẵn danh sách đúng bộ lọc; dữ liệu BE lưu đệm 60 giây. BE lỗi / đang khởi động thì hiện thông báo thử lại.
// Ảnh data URL (chưa cấu hình Cloudinary) bỏ khỏi danh sách — nặng HTML (listable trong lib/shop.ts)
import type { Metadata } from "next";
import { SiteShell } from "@/components/site-shell";
import { Container } from "@/components/ui/primitives";
import { ProductBrowser } from "@/components/products/product-browser";
import { productsPage } from "@/content/home";
import { connection } from "next/server";
import { getShopContact, getShopProducts, listable, zaloUrl } from "@/lib/shop";
import { OG_BASE, OG_IMAGE } from "@/lib/site";

const description = "Các mẫu nến thơm thủ công đổ tay theo đơn của 2510 Candle — chọn theo mùi hương, danh mục và giá, làm quà tặng hoặc dùng trong nhà.";
// Cụm khách hay tìm ("nến thơm thủ công") đứng trước tên thương hiệu
const title = "Nến thơm thủ công — Sản phẩm | 2510 Candle";
// openGraph riêng thay hẳn phần chung của layout → trải lại OG_BASE + ảnh mặc định
export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: "/products" },
  openGraph: { ...OG_BASE, title, description, url: "/products", images: [OG_IMAGE] },
  twitter: { card: "summary_large_image", title, description, images: [OG_IMAGE.url] },
};

export default async function ProductsPage() {
  await connection();
  const [data, contact] = await Promise.all([getShopProducts(), getShopContact()]);
  return (
    <SiteShell>
      <section aria-labelledby="products-title" className="pt-[132px] pb-20 md:pt-[172px] md:pb-28">
        <Container>
          {/* H1 = dòng nhỏ có từ khóa (hiện trên trang, không giấu chữ); chữ lớn "Sản phẩm" chỉ trang trí, trình đọc màn hình bỏ qua */}
          <h1 id="products-title" data-reveal="fade" className="eyebrow">
            {productsPage.eyebrow}
          </h1>
          <div className="mt-4 flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
            <p aria-hidden data-reveal="chars" className="display text-[clamp(52px,6.25vw,90px)] leading-none tracking-[0.1em] text-wine uppercase">
              {productsPage.title}
            </p>
            <p data-reveal="fade" className="max-w-[420px] text-[14px] leading-6 text-muted md:pb-2 md:text-right">
              {productsPage.text}
            </p>
          </div>
          <ProductBrowser data={data && listable(data)} contactUrl={zaloUrl(contact?.phone)} />
          {/* Giới thiệu ngắn cuối trang: nội dung cho khách và công cụ tìm kiếm (nến thơm thủ công, nguyên liệu, quà tặng) */}
          <section aria-labelledby="products-about" data-reveal="fade" className="mt-20 max-w-[720px] border-t-[0.7px] border-rule pt-10 md:mt-28">
            <h2 id="products-about" className="display text-[28px] leading-tight text-wine md:text-[32px]">
              {productsPage.about.title}
            </h2>
            {productsPage.about.text.map((t) => (
              <p key={t} className="mt-4 text-[14px] leading-6 text-muted">
                {t}
              </p>
            ))}
          </section>
        </Container>
      </section>
    </SiteShell>
  );
}
