// Tạo và tải file PDF thẻ sản phẩm (docs/pages/product-cards.md). Thư viện PDF + mẫu chỉ tải khi bấm xuất (tách bundle)
import { saveBlob, toJpeg } from "@/components/pdf/pdf-image";
import { CARD_BIG as BIG, CARD_SMALL as SMALL, productCardsFileName, type ProductCard } from "@/lib/product-cards";

// Ảnh xuất gấp đôi cỡ khung (pt) cho nét khi in
const SCALE = 2;

export async function downloadProductCards(cards: ProductCard[], shop: string, tagline: string) {
  const [{ pdf }, { ProductCardsPdf }] = await Promise.all([import("@react-pdf/renderer"), import("./product-cards-pdf")]);
  const ready = await Promise.all(
    cards.map(async (c) => {
      const [big, small] = await Promise.all([toJpeg(c.images[0], BIG.w * SCALE, BIG.h * SCALE), toJpeg(c.images[1], SMALL.w * SCALE, SMALL.h * SCALE)]);
      return { ...c, images: [big, small].filter((x): x is string => !!x) };
    }),
  );
  const blob = await pdf(<ProductCardsPdf cards={ready} shop={shop} tagline={tagline} logo={`${window.location.origin}/logo-2510-light.png`} />).toBlob();
  saveBlob(blob, productCardsFileName());
  return blob.size;
}
