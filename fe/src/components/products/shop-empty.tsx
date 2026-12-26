// Shop chưa có mẫu nào đang bán (mới mở, đang cập nhật): báo mẫu sắp lên kệ + nút Liên hệ đặt nến (Zalo theo SĐT ở BO › Cài đặt);
// chưa có SĐT thì nút tới form Gửi lời nhắn ở trang chủ. Dùng ở khối Xưởng nến (trang chủ) và trang Sản phẩm — web không có giỏ hàng, khách đặt qua liên hệ
import Link from "next/link";
import { shopEmpty as t } from "@/content/home";
import { ContactButton } from "@/components/products/contact-button";

export function ShopEmpty({ contactUrl, heading: Heading = "h2" }: { contactUrl: string | null; heading?: "h2" | "h3" }) {
  return (
    <div className="mx-auto mt-12 max-w-2xl border-t border-rule py-14 text-center md:mt-16 md:py-20">
      <p className="eyebrow">{t.eyebrow}</p>
      <Heading className="display mt-4 text-[clamp(30px,3.6vw,44px)] text-balance text-wine">{t.title}</Heading>
      <p className="mx-auto mt-5 max-w-md text-[14px] leading-6 text-muted">{t.text}</p>
      <div className="mx-auto mt-10 max-w-sm">
        {contactUrl ? (
          <ContactButton href={contactUrl} product={t.contactFor} variant="solid" />
        ) : (
          <Link
            href={t.message.href}
            className="flex min-h-14 items-center justify-center gap-2 bg-wine px-3 text-[12px] tracking-[0.14em] text-cream uppercase transition-colors duration-500 hover:bg-wine-dark"
          >
            {t.message.label}
            <span aria-hidden>↗</span>
          </Link>
        )}
        <p className="mt-3 text-[12px] text-muted">{t.hint}</p>
      </div>
    </div>
  );
}
