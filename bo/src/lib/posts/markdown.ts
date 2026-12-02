// Nội dung bài Cẩm nang (docs/pages/blog.md#cú-pháp-bài-viết): Markdown rút gọn → danh sách khối để vẽ bằng React (không chèn HTML thô — an toàn).
// Bản sao của fe/src/lib/markdown.ts (web) cho khung xem trước — sửa thì sửa cả hai.
// Khối cách nhau bằng dòng trống: "## " / "### " tiêu đề, "- " danh sách, "1. " danh sách số, "> " trích dẫn,
// "![chú thích](link ảnh)" ảnh, "[[san-pham:<id>]]" thẻ mẫu nến; còn lại là đoạn văn. Trong dòng: **đậm**, *nghiêng*, [chữ](link)
export type Inline = { t: "text"; v: string } | { t: "b"; c: Inline[] } | { t: "i"; c: Inline[] } | { t: "a"; href: string; c: Inline[] };
export type Block =
  { t: "h2" | "h3"; text: string; id: string } | { t: "p" | "quote"; c: Inline[] } | { t: "ul" | "ol"; items: Inline[][] } | { t: "img"; src: string; alt: string } | { t: "product"; id: string };

// Tiêu đề → id neo cho mục lục ("Vì sao nến bị lõm?" → "vi-sao-nen-bi-lom")
export const anchor = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/đ/gi, "d")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

// Link được phép: http(s), mailto, tel, đường dẫn trong web (/…, #…). Khác thì bỏ link, giữ chữ
const safeHref = (h: string) => (/^(https?:\/\/|mailto:|tel:|\/|#)/i.test(h.trim()) ? h.trim() : null);
const safeImage = (s: string) => /^(https:\/\/|data:image\/)/.test(s.trim());

export function inline(s: string): Inline[] {
  const out: Inline[] = [];
  let text = "";
  const flush = () => {
    if (text) out.push({ t: "text", v: text });
    text = "";
  };
  for (let i = 0; i < s.length;) {
    const rest = s.slice(i);
    const bold = rest.match(/^\*\*(.+?)\*\*/);
    const ital = !bold && rest.match(/^\*([^*\s][^*]*?)\*/);
    const link = rest.match(/^\[([^\]]+)\]\(([^)\s]+)\)/);
    const m = bold ?? ital ?? link;
    if (!m) {
      text += s[i++];
      continue;
    }
    flush();
    if (m === link) {
      const href = safeHref(link[2]);
      out.push(href ? { t: "a", href, c: inline(link[1]) } : { t: "text", v: link[1] });
    } else out.push({ t: m === bold ? "b" : "i", c: inline(m[1]) });
    i += m[0].length;
  }
  flush();
  return out;
}

export function parseMarkdown(md: string): Block[] {
  const blocks: Block[] = [];
  const ids = new Map<string, number>();
  const heading = (t: "h2" | "h3", text: string) => {
    const base = anchor(text) || "muc";
    const n = (ids.get(base) ?? 0) + 1;
    ids.set(base, n);
    blocks.push({ t, text, id: n > 1 ? `${base}-${n}` : base });
  };
  for (const chunk of md.replace(/\r\n?/g, "\n").split(/\n\s*\n/)) {
    const lines = chunk
      .split("\n")
      .map((l) => l.trim())
      .filter(Boolean);
    if (!lines.length) continue;
    // Dòng tiêu đề / ảnh / thẻ mẫu nằm chung khối với đoạn văn (quên dòng trống) vẫn tách riêng
    let para: string[] = [];
    let list: { t: "ul" | "ol"; items: Inline[][] } | null = null;
    let quote: string[] = [];
    const end = () => {
      if (para.length) blocks.push({ t: "p", c: inline(para.join(" ")) });
      if (list) blocks.push(list);
      if (quote.length) blocks.push({ t: "quote", c: inline(quote.join(" ")) });
      para = [];
      list = null;
      quote = [];
    };
    for (const line of lines) {
      const h = line.match(/^(#{2,3})\s+(.+)$/);
      const img = line.match(/^!\[([^\]]*)\]\(([^)\s]+)\)$/);
      const product = line.match(/^\[\[san-pham:([\w-]+)\]\]$/);
      const ul = line.match(/^[-*]\s+(.+)$/);
      const ol = line.match(/^\d+[.)]\s+(.+)$/);
      const q = line.match(/^>\s?(.*)$/);
      if (h || img || product) {
        end();
        if (h) heading(h[1].length === 2 ? "h2" : "h3", h[2].replace(/#+$/, "").trim());
        else if (img && safeImage(img[2])) blocks.push({ t: "img", src: img[2], alt: img[1].trim() });
        else if (product) blocks.push({ t: "product", id: product[1] });
      } else if (ul || ol) {
        const t = ul ? "ul" : "ol";
        if (list && list.t !== t) end();
        if (para.length || quote.length) end();
        list ??= { t, items: [] };
        list.items.push(inline((ul ?? ol)![1]));
      } else if (q) {
        if (para.length || list) end();
        quote.push(q[1]);
      } else if (list) {
        // Dòng nối tiếp mục danh sách
        list.items[list.items.length - 1].push({ t: "text", v: ` ${line}` });
      } else {
        if (quote.length) end();
        para.push(line);
      }
    }
    end();
  }
  return blocks;
}

// Mục lục: các tiêu đề cấp 2
export const tableOfContents = (blocks: Block[]) => blocks.flatMap((b) => (b.t === "h2" ? [{ id: b.id, text: b.text }] : []));
