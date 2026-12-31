import { PreviewEffect } from "@/components/site-theme/preview-effect";
import { PreviewLogo } from "@/components/site-theme/preview-logo";
import { ANNOUNCE_H, BAR_H, C, heroSans, heroSerif, JAR_OUTLINE, PAGE, type Device } from "@/lib/site-theme/preview";
import { webAssets, webDefaults, type BaseTheme } from "@/lib/site-theme/types";

// Tàn đỏ trên bấc: --glow của hero (fe/src/components/sections/hero.module.css)
const EMBER = "radial-gradient(closest-side, oklch(66% 0.17 42 / 0.9), oklch(66% 0.17 42 / 0.3) 45%, transparent)";

// Thanh điều hướng + hero ly nến trong khung xem trước, lúc nến chưa thắp như khách vừa vào trang
// (web: fe/src/components/site-header.tsx, sections/hero.tsx, sections/hero-scene.tsx — đổi ở web thì đổi ở đây). Rê chuột vào bấc chỉ có trên web

const FONTS = "https://fonts.googleapis.com/css2?family=Hanken+Grotesk:wght@400;500&family=Noto+Serif+Display&display=swap";

// Thanh trên cùng (dính khi cuộn). solid: đã cuộn → dải thông báo thu lại, nền trắng, chữ và logo đỏ bằm
export function PreviewHeader({ theme, device, solid }: { theme: BaseTheme; device: Device; solid: boolean }) {
  const mobile = device === "mobile";
  const color = solid ? C.red : C.dim;
  return (
    <div style={{ fontFamily: heroSans, fontSize: 16, fontWeight: 500 }}>
      {theme.announcementOn !== false && (
        <div style={{ height: solid ? 0 : ANNOUNCE_H, overflow: "hidden", background: C.wine, color: "#f8f5ee", transition: "height .4s" }}>
          <div style={{ padding: "0 16px", fontSize: 12, fontWeight: 400, lineHeight: `${ANNOUNCE_H}px`, textAlign: "center", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
            {theme.announcement || webDefaults.announcement}
          </div>
        </div>
      )}
      <div
        style={{
          height: BAR_H,
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          padding: mobile ? "0 20px" : "0 64px",
          color,
          background: solid ? C.paper : "transparent",
          borderBottom: `1px solid ${solid ? "#d9d3d2" : "transparent"}`,
          transition: "background .3s",
        }}
      >
        <PreviewLogo src={solid ? theme.logo?.dark : theme.logo?.light} color={color} width={mobile ? 124 : 160} />
        {mobile ? (
          <span style={{ display: "grid", gap: 7, justifyItems: "end" }}>
            <i style={{ width: 28, height: 1.5, background: color }} />
            <i style={{ width: 18, height: 1.5, background: color }} />
          </span>
        ) : (
          <div style={{ display: "flex", gap: 32 }}>
            {["Sản phẩm", "Mùi hương", "Cẩm nang", "Liên hệ", "Tìm kiếm"].map((x) => (
              <span key={x}>{x}</span>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export function PreviewHero({ theme, device }: { theme: BaseTheme; device: Device }) {
  const mobile = device === "mobile";
  const p = PAGE[device];
  const hero = theme.hero ?? {};
  const title = (hero.title || webDefaults.title).split("\n").filter((l) => l.trim());
  // Cỡ cảnh và cỡ chữ tính như hero-scene.module.css; câu dài hơn chuẩn thì thu lại (fit() ở hero-scene.tsx)
  const stage = p.hero - ANNOUNCE_H - BAR_H - (mobile ? p.text : 0);
  const size = Math.min(stage * 1.42, p.w * (mobile ? 1.7 : 1.2));
  const fontSize = mobile
    ? Math.min(p.w * 0.12, size * 0.08) * Math.min(1, 14 / Math.max(...title.map((l) => l.length)), 2 / title.length)
    : Math.min(p.w * 0.072, stage * 0.19, 104) * Math.min(1, 26 / title.join(" ").length);
  const line = (
    <div
      style={{
        position: "absolute",
        left: "50%",
        top: "60.5%",
        width: "max-content",
        transform: "translate(-50%, -50%)",
        fontFamily: heroSerif,
        fontSize,
        lineHeight: 1.08,
        letterSpacing: "-0.02em",
        textAlign: "center",
        whiteSpace: "nowrap",
      }}
    >
      {mobile ? title.map((l, i) => <div key={i}>{l}</div>) : title.join(" ")}
    </div>
  );
  const layer = { position: "absolute", inset: 0, width: "100%", height: "100%" } as const;

  return (
    <section style={{ position: "relative", height: p.hero, overflow: "hidden", background: C.redDim, color: C.dim, fontFamily: heroSans, fontSize: 16 }}>
      <link rel="stylesheet" href={FONTS} />
      <div style={{ position: "absolute", left: "50%", top: ANNOUNCE_H + BAR_H + stage / 2, width: size, height: size, transform: "translate(-50%, -55.8%)" }}>
        <img
          src={webAssets.silk}
          alt=""
          style={{
            ...layer,
            filter: "brightness(0.62)",
            maskImage: "linear-gradient(90deg, transparent, #000 26%, #000 74%, transparent), linear-gradient(#000 70%, transparent 92%)",
            maskComposite: "intersect",
          }}
        />
        <img src={webAssets.jar} alt="" style={{ ...layer, filter: "brightness(0.72)" }} />
        {line}
        {/* Cùng câu chữ, màu đỏ sậm, chỉ hiện trong đường viền ly */}
        <div aria-hidden style={{ ...layer, color: C.redDim, clipPath: JAR_OUTLINE }}>
          {line}
        </div>
        {/* Tàn đỏ le lói trên bấc (.wick::after) */}
        <div style={{ position: "absolute", top: "41.6%", left: "45.2%", width: "9.4%", height: "4.2%", borderRadius: "50%", background: EMBER, opacity: 0.55, mixBlendMode: "screen" }} />
        {/* Lời mời thắp + nét mảnh chỉ xuống bấc, sậm lại khi đi vào lòng ly (.hint) */}
        <div
          style={{
            position: "absolute",
            left: "50%",
            top: "24.8%",
            height: "17.6%",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: 8,
            transform: "translateX(-50%)",
            color: C.soft,
            fontWeight: 500,
            whiteSpace: "nowrap",
          }}
        >
          {mobile ? "Chạm vào bấc nến để thắp" : "Rê chuột vào bấc nến để thắp"}
          <i style={{ flex: 1, width: 1, background: `linear-gradient(to top, ${C.redDim} ${size * 0.07}px, ${C.soft} 0)` }} />
        </div>
      </div>
      {theme.effect?.enabled && theme.effect.kind && <PreviewEffect key={theme.effect.kind} kind={theme.effect.kind} mobile={mobile} />}
      <div
        style={{
          position: "absolute",
          inset: "auto 0 0",
          display: "flex",
          flexDirection: mobile ? "column" : "row",
          alignItems: mobile ? "stretch" : "flex-end",
          justifyContent: "space-between",
          gap: 24,
          padding: mobile ? "0 20px 84px" : "0 64px 104px",
          textAlign: mobile ? "center" : "left",
        }}
      >
        <div style={{ maxWidth: mobile ? 290 : 320, margin: mobile ? "0 auto" : 0, fontSize: mobile ? 18 : 20, lineHeight: 1.45 }}>{hero.text || webDefaults.text}</div>
        <div style={{ display: "flex", gap: mobile ? 12 : 40, alignItems: "center", fontWeight: 500, whiteSpace: "nowrap" }}>
          <span style={{ flex: mobile ? 1 : undefined, padding: mobile ? "14px 4px" : "14px 24px", background: C.dim, color: C.redDim, textAlign: "center" }}>{hero.cta || webDefaults.cta}</span>
          <span style={mobile ? { flex: 1, padding: "13px 4px", border: `1px solid ${C.dim}` } : { textDecoration: "underline", textUnderlineOffset: "0.4em" }}>Soạn lời nhắn đặt</span>
        </div>
      </div>
    </section>
  );
}
