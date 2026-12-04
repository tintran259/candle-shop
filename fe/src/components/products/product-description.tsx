// Mô tả sản phẩm (chữ thường từ BO, không Markdown): dòng trống = đoạn mới, xuống dòng một lần giữ nguyên dòng,
// dòng bắt đầu bằng "•", "-", "*" hoặc "–" = danh sách sát nhau; "Nhãn: nội dung" trong danh sách thì nhãn đậm hơn (docs/frontend.md)
type Block = { kind: "text"; lines: string[] } | { kind: "list"; items: string[] };

const BULLET = /^\s*[•\-*–]\s+/;

// Mỗi đoạn (cách nhau dòng trống) gồm các khối chữ / danh sách liền nhau — vd "Đặc điểm:" rồi danh sách ngay dưới
function paragraphs(text: string): Block[][] {
  return text
    .trim()
    .split(/\n\s*\n/)
    .map((para) => {
      const out: Block[] = [];
      let last: Block | undefined;
      for (const raw of para.split("\n")) {
        const line = raw.trim();
        if (!line) continue;
        const bullet = BULLET.test(line);
        if (bullet && last?.kind === "list") last.items.push(line.replace(BULLET, ""));
        else if (!bullet && last?.kind === "text") last.lines.push(line);
        else out.push((last = bullet ? { kind: "list", items: [line.replace(BULLET, "")] } : { kind: "text", lines: [line] }));
      }
      return out;
    })
    .filter((para) => para.length);
}

// "Nốt đầu: Nho đen, lá chanh" → nhãn + nội dung; câu dài có dấu hai chấm ở giữa thì để nguyên
function Item({ text }: { text: string }) {
  const m = /^([^:]{1,30}):\s*(.+)$/.exec(text);
  if (!m) return <>{text}</>;
  return (
    <>
      <span className="text-ink">{m[1]}:</span> {m[2]}
    </>
  );
}

function BlockView({ block }: { block: Block }) {
  if (block.kind === "text")
    return (
      <p>
        {block.lines.map((l, j) => (
          <span key={j}>
            {j > 0 && <br />}
            {l}
          </span>
        ))}
      </p>
    );
  return (
    <ul className="space-y-1">
      {block.items.map((it, j) => (
        <li key={j} className="relative pl-4 before:absolute before:top-[0.85em] before:left-0 before:h-1 before:w-1 before:rounded-full before:bg-wine/70">
          <Item text={it} />
        </li>
      ))}
    </ul>
  );
}

export function ProductDescription({ text }: { text: string }) {
  return (
    <div className="space-y-4 text-[14px] leading-7 text-muted">
      {paragraphs(text).map((para, k) => (
        <div key={k} className="space-y-1">
          {para.map((b, i) => (
            <BlockView key={i} block={b} />
          ))}
        </div>
      ))}
    </div>
  );
}
