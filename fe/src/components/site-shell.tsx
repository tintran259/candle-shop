// Khung chung mọi trang: liên kết bỏ qua (Tab đầu tiên), thanh điều hướng, nội dung, chân trang, nút Liên hệ nổi + nút về đầu trang ở góc; bọc bộ điều phối hiệu ứng cuộn.
// overHero: trang có hero tối ở đầu (trang chủ) — thanh điều hướng trong suốt tới hết hero
import { BackToTop } from "@/components/back-to-top";
import { ContactFab } from "@/components/contact-fab";
import { MotionRoot } from "@/components/motion-root";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { getChrome } from "@/lib/home";
import { getShopContact, getShopProducts, isUpcoming, messengerUrl, zaloUrl, type ShopData } from "@/lib/shop";

// Mục menu theo mùa: concept có thời gian bán (dịp lễ: Noel, Tết…) đang mở bán và có mẫu, theo thứ tự ở BO. Concept không giới hạn ngày (vd Quà tặng) không tính
function seasonLink(data: ShopData | null) {
  const c = data?.concepts.find((c) => (c.startsOn || c.endsOn) && !isUpcoming(c) && data.products.some((p) => p.conceptIds.includes(c.id)));
  return c ? { label: c.name, href: `/products?concept=${encodeURIComponent(c.id)}` } : null;
}

export async function SiteShell({ children, overHero = false }: { children: React.ReactNode; overHero?: boolean }) {
  // Thanh thông báo + logo từ BO › Giao diện web (lỗi BE thì nội dung có sẵn)
  // Mạng xã hội cho chân trang từ BO › Cài đặt (lỗi BE thì ẩn cột)
  const [chrome, contact, data] = await Promise.all([getChrome(), getShopContact(), getShopProducts()]);
  // Nút Liên hệ nổi: Messenger (Facebook ở Cài đặt › Mạng xã hội), Zalo (SĐT ở Cài đặt) — không có kênh nào thì ẩn
  const messenger = messengerUrl(contact?.socials);
  const zalo = zaloUrl(contact?.phone);
  return (
    <MotionRoot>
      <a href="#main" className="sr-only z-[60] bg-night px-4 py-3 text-[12px] text-linen focus:not-sr-only focus:fixed focus:top-2 focus:left-2">
        Bỏ qua tới nội dung chính
      </a>
      <SiteHeader overHero={overHero} chrome={chrome} season={seasonLink(data)} />
      <main id="main" tabIndex={-1} className="outline-none">
        {children}
      </main>
      <SiteFooter logo={chrome.logo.dark} socials={contact?.socials ?? []} content={chrome.footer} />
      <BackToTop raised={!!(messenger || zalo)} />
      <ContactFab messenger={messenger} zalo={zalo} />
    </MotionRoot>
  );
}
