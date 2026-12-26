import { useCategories } from "@/hooks/use-categories";
import { useConcepts } from "@/hooks/use-concepts";
import { useProducts } from "@/hooks/use-products";
import { PreviewHero } from "@/components/site-theme/preview-hero";
import { PreviewLogo } from "@/components/site-theme/preview-logo";
import { PreviewBlocks } from "@/components/site-theme/preview-blocks";
import { imageUrl } from "@/lib/image";
import { blockDefaults } from "@/lib/site-theme/blocks";
import { formatMoney } from "@/lib/format";
import { outOfSeason } from "@/lib/products/concepts";
import { C, PAGE, previewCards, sans, serif, type Device } from "@/lib/site-theme/preview";
import { webDefaults, type BaseTheme } from "@/lib/site-theme/types";

// Trang chủ web thu nhỏ để xem trước (kích thước px như web ở bề ngang PAGE.w, khung ngoài thu phóng bằng CSS zoom).
// Thanh thông báo + điều hướng, hero, Xưởng nến theo giao diện đang sửa (mẫu chọn như BE; chưa có mẫu nào thì lời mời liên hệ như web); phần còn lại là minh họa

const MARQUEE_CSS = "@keyframes preview-marquee { to { transform: translateX(-50%) } } .preview-marquee:hover > div { animation-play-state: paused }";

// Chưa có mẫu nào đang bán trên web (Đang bán, danh mục hiện, đúng mùa): web báo sắp lên kệ + nút liên hệ (fe/src/components/products/shop-empty.tsx,
// chữ ở fe/src/content/home.ts shopEmpty). Chưa có SĐT ở Cài đặt thì nút trên web là "Gửi lời nhắn"
function ShopEmpty({ mobile }: { mobile: boolean }) {
  return (
    <div style={{ maxWidth: 672, margin: `${mobile ? 48 : 64}px auto 0`, padding: `${mobile ? 56 : 80}px 0`, borderTop: `1px solid ${C.rule}`, textAlign: "center" }}>
      <div style={{ fontSize: 11, letterSpacing: "0.16em", textTransform: "uppercase" }}>Sắp lên kệ</div>
      <div style={{ marginTop: 16, fontFamily: serif, fontSize: mobile ? 30 : 44, lineHeight: 1.1, color: C.wine }}>Mẫu nến mới đang được cập nhật</div>
      <div style={{ maxWidth: 448, margin: "20px auto 0", fontSize: 14, lineHeight: "24px" }}>
        Các mẫu nến đang được đưa lên web. Cần nến cho dịp nào, bạn nhắn shop để được tư vấn mùi hương và đổ nến theo ý bạn.
      </div>
      <div style={{ maxWidth: 384, margin: "40px auto 0" }}>
        <div
          style={{
            minHeight: 56,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            gap: 8,
            background: C.wine,
            color: C.cream,
            fontSize: 12,
            letterSpacing: "0.14em",
            textTransform: "uppercase",
          }}
        >
          Liên hệ đặt nến <span>↗</span>
        </div>
        <div style={{ marginTop: 12, fontSize: 12 }}>Đổ tay theo đơn · Hoàn thành trong 2–3 ngày</div>
      </div>
      <div style={{ marginTop: 24, fontSize: 11, fontStyle: "italic" }}>Chưa có mẫu nào đang bán trên web — khách thấy lời mời nhắn shop này.</div>
    </div>
  );
}

type Card = { key: string; name: string; category: string; price: string; image?: string };
function PreviewCard({ c }: { c: Card }) {
  return (
    <div>
      {c.image ? (
        <img src={c.image} alt="" style={{ width: "100%", aspectRatio: "416 / 420", objectFit: "cover", display: "block" }} />
      ) : (
        <div style={{ width: "100%", aspectRatio: "416 / 420", background: C.mist }} />
      )}
      <div style={{ marginTop: 26, fontSize: 9, letterSpacing: "0.11em", textTransform: "uppercase" }}>{c.category}</div>
      <div style={{ marginTop: 10, display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 12 }}>
        <span style={{ fontFamily: serif, fontSize: 27, color: C.wine }}>{c.name}</span>
        <span style={{ fontSize: 13, flexShrink: 0 }}>{c.price}</span>
      </div>
    </div>
  );
}

export function PreviewPage({ theme, device }: { theme: BaseTheme; device: Device }) {
  const mobile = device === "mobile";
  const p = PAGE[device];
  const pad = mobile ? 20 : 64;
  const coll = { ...webDefaults.collection, ...Object.fromEntries(Object.entries(theme.collection ?? {}).filter(([, v]) => v)) };
  const { products = [] } = useProducts();
  const { categories = [] } = useCategories();
  const concepts = useConcepts();
  const cards: Card[] = previewCards(theme.collection?.productIds, products, categories, (p) => !outOfSeason(p.conceptIds, concepts.byId)).map((c) => ({
    key: c.id,
    name: c.name,
    category: c.category,
    price: formatMoney(c.price),
    image: c.image && imageUrl(c.image, 420, false),
  }));

  return (
    <div style={{ width: p.w, background: C.cream, color: C.muted, fontFamily: sans }}>
      <PreviewHero theme={theme} device={device} />

      {/* Cam kết */}
      <div style={{ display: "grid", gridTemplateColumns: mobile ? "1fr 1fr" : "repeat(4, 1fr)", gap: mobile ? 24 : 0, padding: `40px ${pad}px` }}>
        {["Nguyên liệu chọn lọc", "Đổ tay tỉ mỉ", "Hương thơm dịu nhẹ", "Cho những phút chậm lại"].map((x) => (
          <div key={x} style={{ textAlign: "center", fontSize: 10, letterSpacing: "0.14em", textTransform: "uppercase" }}>
            {x}
          </div>
        ))}
      </div>

      {/* Xưởng nến */}
      <section style={{ padding: `40px ${pad}px 60px` }}>
        <div style={{ display: "flex", flexDirection: mobile ? "column" : "row", justifyContent: "space-between", gap: 24 }}>
          <div style={{ fontFamily: serif, fontSize: mobile ? 56 : 90, lineHeight: 1, letterSpacing: "0.1em", color: C.wine, textTransform: "uppercase" }}>{coll.title}</div>
          <div style={{ textAlign: mobile ? "left" : "right", paddingTop: mobile ? 0 : 52 }}>
            <div style={{ fontFamily: serif, fontSize: mobile ? 24 : 32, color: C.ink }}>{coll.heading}</div>
            <div style={{ marginTop: 16, fontSize: 11, letterSpacing: "0.11em", textTransform: "uppercase" }}>{coll.note}</div>
          </div>
        </div>
        {cards.length > 0 && <div style={{ marginTop: 37, fontSize: 11, letterSpacing: "0.16em", textTransform: "uppercase" }}>{coll.eyebrow}</div>}
        {cards.length > 3 ? (
          // Hơn 3 mẫu: băng chuyền tự cuộn vô hạn như web (nhân đôi danh sách, trượt nửa chiều dài), rê chuột thì dừng
          <div className="preview-marquee" style={{ margin: `32px -${pad}px 0`, overflow: "hidden" }} aria-label="Băng chuyền Xưởng nến">
            <style>{MARQUEE_CSS}</style>
            <div style={{ display: "flex", width: "max-content", animation: `preview-marquee ${cards.length * 7}s linear infinite` }}>
              {[...cards, ...cards].map((c, i) => (
                <div key={`${c.key}-${i}`} style={{ width: mobile ? p.w * 0.78 : (p.w - 2 * pad - 64) / 3, paddingLeft: mobile ? 20 : 32, flexShrink: 0, boxSizing: "content-box" }}>
                  <PreviewCard c={c} />
                </div>
              ))}
            </div>
          </div>
        ) : cards.length ? (
          // 1–3 mẫu: mỗi thẻ rộng một cột (1–2 mẫu thì canh giữa, như web)
          <div style={{ display: mobile ? "grid" : "flex", justifyContent: "center", gap: mobile ? 48 : 32, marginTop: 32 }}>
            {cards.map((c) => (
              <div key={c.key} style={mobile ? undefined : { width: (p.w - 2 * pad - 64) / 3 }}>
                <PreviewCard c={c} />
              </div>
            ))}
          </div>
        ) : (
          <ShopEmpty mobile={mobile} />
        )}
      </section>

      {/* Câu chuyện, Nghệ thuật đốt nến, Gửi lời nhắn */}
      <PreviewBlocks theme={theme} device={device} />

      {/* Chân trang: logo, khẩu hiệu, ảnh (theo giao diện, trống thì có sẵn) */}
      <footer style={{ padding: `48px ${pad}px 32px`, borderTop: `1px solid ${C.rule}` }}>
        <div style={{ display: "grid", gridTemplateColumns: mobile ? "1fr" : "800fr 512fr", gap: 40, alignItems: "start" }}>
          <div>
            <PreviewLogo src={theme.logo?.dark} color={C.copper} width={mobile ? 200 : 290} />
            <div style={{ marginTop: 20, fontSize: 12 }}>{theme.footer?.tagline || blockDefaults.footer.tagline}</div>
          </div>
          <img
            src={theme.footer?.image ? imageUrl(theme.footer.image, 900, false) : blockDefaults.footer.image}
            alt=""
            style={{ width: "100%", aspectRatio: "512 / 338", objectFit: "cover", display: "block" }}
          />
        </div>
        <div style={{ marginTop: 48, paddingTop: 16, borderTop: `1px solid ${C.rule}`, fontSize: 10 }}>© 2026 2510 Candle</div>
      </footer>
    </div>
  );
}
