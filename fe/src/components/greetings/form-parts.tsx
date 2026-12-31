"use client";
// Mảnh của form tạo thiệp (chọn mẫu ở template-catalog.tsx): ô chọn ảnh (nén trên máy, tối đa 3), xem trước (Bìa / Bên trong)
import { useRef, useState } from "react";
import { greetingPage as t } from "@/content/greetings";
import { compressImage } from "@/lib/compress-image";
import { LIMITS, type GreetingCard } from "@/lib/greetings";
import { cx } from "@/components/ui/primitives";
import { Stage } from "./stage";
import { templateOf } from "./templates";
import { s as paper } from "./templates/parts";

export function SectionTitle({ n, title, note }: { n: string; title: string; note?: string }) {
  return (
    <div className="mb-6 flex items-baseline gap-4 border-b border-rule pb-3">
      <span className="display text-[26px] text-copper">{n}</span>
      <h2 className="display text-[26px] text-ink">{title}</h2>
      {note && <span className="ml-auto text-[12px] text-muted">{note}</span>}
    </div>
  );
}

export function PhotoField({ photos, onChange }: { photos: string[]; onChange: (p: string[]) => void }) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const add = async (files: FileList | null) => {
    if (!files?.length) return;
    setBusy(true);
    setError("");
    const next = [...photos];
    for (const f of [...files].slice(0, LIMITS.photos - photos.length)) {
      try {
        next.push(await compressImage(f));
      } catch {
        setError(t.photoError);
      }
    }
    onChange(next);
    setBusy(false);
    if (input.current) input.current.value = "";
  };
  return (
    <div>
      <div className="flex flex-wrap gap-3">
        {photos.map((p, i) => (
          <div key={i} className={cx("relative size-[104px]", paper.photo)} style={{ backgroundImage: `url("${p}")` }}>
            <button
              type="button"
              aria-label={t.removePhoto(i + 1)}
              onClick={() => onChange(photos.filter((_, j) => j !== i))}
              className="absolute -top-2 -right-2 grid size-7 place-items-center rounded-full bg-night text-[15px] text-linen"
            >
              ×
            </button>
          </div>
        ))}
        {photos.length < LIMITS.photos && (
          <button
            type="button"
            disabled={busy}
            onClick={() => input.current?.click()}
            className="grid size-[104px] place-items-center border border-dashed border-field text-[12px] text-muted transition-colors hover:border-wine hover:text-wine"
          >
            <span>
              <span aria-hidden className="block text-[26px] leading-none">
                +
              </span>
              {busy ? "…" : t.addPhoto}
            </span>
          </button>
        )}
      </div>
      <input ref={input} type="file" accept="image/*" multiple hidden onChange={(e) => void add(e.target.files)} />
      <p className={cx("mt-3 text-[12px]", error ? "text-wine" : "text-muted")}>{error || t.photosHint}</p>
    </div>
  );
}

// Xem trước: Bìa / Bên trong; inside: đang xem bên trong
export function CardPreview({ card, inside, onSide }: { card: GreetingCard; inside: boolean; onSide: (inside: boolean) => void }) {
  const tpl = templateOf(card.template);
  const Part = inside ? tpl.Inside : tpl.Cover;
  return (
    <div>
      <div className="mb-3 flex items-center justify-between">
        <span className="eyebrow text-muted">{t.preview}</span>
        <div className="flex border border-rule text-[12px]">
          {[false, true].map((v) => (
            <button key={String(v)} type="button" aria-pressed={inside === v} onClick={() => onSide(v)} className={cx("px-4 py-1.5", inside === v ? "bg-wine text-cream" : "text-ink")}>
              {v ? t.inside : t.cover}
            </button>
          ))}
        </div>
      </div>
      <div className="overflow-hidden rounded-[18px] shadow-[0_20px_50px_rgb(40_39_32/0.18)]" style={{ background: tpl.backdrop }}>
        <Stage max={1}>
          <Part card={card} />
        </Stage>
      </div>
      <p className="mt-3 text-[12px] text-muted">{t.previewHint}</p>
    </div>
  );
}
