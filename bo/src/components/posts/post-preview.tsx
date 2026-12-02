import { Fragment } from "react";
import { useProducts } from "@/hooks/use-products";
import { imageUrl } from "@/lib/craft/image";
import { formatMoney } from "@/lib/format";
import { parseMarkdown, type Inline } from "@/lib/posts/markdown";
import { C, sans, serif } from "@/lib/site-theme/preview";

// Xem trước bài Cẩm nang gần giống web (fe/src/components/blog/post-body.tsx): chữ, màu, thẻ mẫu nến giữa bài
function Text({ c }: { c: Inline[] }) {
  return c.map((n, i) => {
    if (n.t === "text") return <Fragment key={i}>{n.v}</Fragment>;
    if (n.t === "b")
      return (
        <strong key={i} style={{ color: C.ink }}>
          <Text c={n.c} />
        </strong>
      );
    if (n.t === "i")
      return (
        <em key={i}>
          <Text c={n.c} />
        </em>
      );
    return (
      <a key={i} href={n.href} target="_blank" rel="noopener noreferrer" style={{ color: C.wine, textDecoration: "underline" }}>
        <Text c={n.c} />
      </a>
    );
  });
}

export function PostPreview({ title, excerpt, content }: { title: string; excerpt?: string; content: string }) {
  const { products } = useProducts();
  const byId = new Map(products.map((p) => [p.id, p]));
  const blocks = parseMarkdown(content);
  return (
    <div className="post-preview" style={{ background: C.cream, color: C.muted, fontFamily: sans, padding: "32px 28px", borderRadius: 8, fontSize: 15, lineHeight: 1.85 }}>
      <h1 style={{ fontFamily: serif, color: C.wine, fontSize: 40, lineHeight: 1.08, fontWeight: 400, margin: 0 }}>{title || "Tiêu đề bài"}</h1>
      {excerpt && <p style={{ fontStyle: "italic", marginTop: 16 }}>{excerpt}</p>}
      {blocks.map((b, i) => {
        switch (b.t) {
          case "h2":
            return (
              <h2 key={i} style={{ fontFamily: serif, color: C.ink, fontSize: 30, fontWeight: 400, margin: "40px 0 12px" }}>
                {b.text}
              </h2>
            );
          case "h3":
            return (
              <h3 key={i} style={{ color: C.ink, fontSize: 17, margin: "28px 0 8px" }}>
                {b.text}
              </h3>
            );
          case "p":
            return (
              <p key={i} style={{ margin: "16px 0" }}>
                <Text c={b.c} />
              </p>
            );
          case "quote":
            return (
              <blockquote key={i} style={{ fontFamily: serif, color: C.wine, fontSize: 22, lineHeight: 1.35, borderLeft: `2px solid ${C.copper}`, paddingLeft: 20, margin: "24px 0" }}>
                <Text c={b.c} />
              </blockquote>
            );
          case "ul":
          case "ol": {
            const L = b.t;
            return (
              <L key={i} style={{ paddingLeft: 24, margin: "16px 0" }}>
                {b.items.map((it, j) => (
                  <li key={j}>
                    <Text c={it} />
                  </li>
                ))}
              </L>
            );
          }
          case "img":
            return (
              <figure key={i} style={{ margin: "28px 0" }}>
                <img src={imageUrl(b.src, 400, false)} alt={b.alt} style={{ width: "100%", display: "block" }} />
                {b.alt && <figcaption style={{ textAlign: "center", fontSize: 12, marginTop: 8 }}>{b.alt}</figcaption>}
              </figure>
            );
          case "product": {
            const p = byId.get(b.id);
            if (!p)
              return (
                <p key={i} style={{ color: "#b45309", fontSize: 13 }}>
                  Không tìm thấy mẫu nến “{b.id}” — web sẽ bỏ qua thẻ này.
                </p>
              );
            return (
              <div key={i} style={{ display: "flex", gap: 16, alignItems: "center", border: `1px solid ${C.rule}`, padding: 12, margin: "28px 0" }}>
                {p.images[0] ? <img src={imageUrl(p.images[0], 48)} alt="" style={{ width: 88, height: 88, objectFit: "cover" }} /> : <div style={{ width: 88, height: 88, background: C.mist }} />}
                <div>
                  <div style={{ fontSize: 10, letterSpacing: "0.12em", textTransform: "uppercase" }}>Mẫu nến trong bài{p.status !== "active" && " · đang ẩn — web bỏ qua"}</div>
                  <div style={{ fontFamily: serif, color: C.wine, fontSize: 24 }}>{p.name}</div>
                  <div style={{ color: C.ink, fontSize: 13 }}>{formatMoney(p.salePrice ?? p.price)}</div>
                </div>
              </div>
            );
          }
        }
      })}
    </div>
  );
}
