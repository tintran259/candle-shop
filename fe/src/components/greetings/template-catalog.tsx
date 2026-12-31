"use client";
// Catalog chọn mẫu thiệp (modal): lọc theo nhóm, lưới bìa thu nhỏ, xem trước Bìa / Bên trong với lời chúc đang viết, nút Dùng mẫu này ở chân.
// Máy tính: lưới bên trái + xem trước bên phải. Điện thoại: lưới → bấm mẫu → xem trước (nút quay lại danh sách).
// Esc / bấm nền / nút × để đóng; Tab chỉ chạy trong modal; đóng thì trả focus về nút mở
import { useCallback, useEffect, useRef, useState } from "react";
import { greetingPage } from "@/content/greetings";
import type { GreetingCard, TemplateId } from "@/lib/greetings";
import { lockScroll } from "@/lib/scroll-lock";
import { cx } from "@/components/ui/primitives";
import { CardPreview } from "./form-parts";
import { Stage } from "./stage";
import { TEMPLATES, templateOf, type TemplateGroup } from "./templates";

const t = greetingPage.catalog;
const GROUPS: ("all" | TemplateGroup)[] = ["all", "everyday", "holiday"];
const wide = () => window.matchMedia("(min-width: 1024px)").matches;

// Mục 01 của form: bìa thu nhỏ + tên mẫu đang chọn, bấm để mở catalog
export function TemplateField({ value, card, onChange }: { value: TemplateId; card: GreetingCard; onChange: (id: TemplateId) => void }) {
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);
  const tpl = templateOf(value);
  return (
    <div className="flex items-center gap-5 sm:gap-7">
      <button
        type="button"
        aria-label={`${greetingPage.change}: ${tpl.name}`}
        onClick={() => setOpen(true)}
        className="w-[108px] flex-none overflow-hidden rounded-[4px] ring-1 ring-rule transition hover:ring-wine sm:w-[132px]"
      >
        <Stage max={1}>
          <tpl.Cover card={card} />
        </Stage>
      </button>
      <div className="min-w-0">
        <p className="eyebrow text-muted">{greetingPage.picked}</p>
        <p className="display mt-1 text-[28px] text-ink">{tpl.name}</p>
        <p className="text-[13px] text-muted">{tpl.hint}</p>
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="mt-4 inline-flex min-h-11 items-center border border-wine px-5 text-[12px] tracking-[0.14em] text-wine uppercase transition-colors hover:bg-wine hover:text-cream"
        >
          {greetingPage.change}
        </button>
      </div>
      {open && <TemplateCatalog value={value} card={card} onPick={onChange} onClose={close} />}
    </div>
  );
}

export function TemplateCatalog({ value, card, onPick, onClose }: { value: TemplateId; card: GreetingCard; onPick: (id: TemplateId) => void; onClose: () => void }) {
  const [group, setGroup] = useState<(typeof GROUPS)[number]>("all");
  const [focus, setFocus] = useState<TemplateId>(value);
  const [view, setView] = useState<"grid" | "preview">("grid");
  const [inside, setInside] = useState(false);
  const dialog = useRef<HTMLDivElement>(null);
  const closeBtn = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const back = document.activeElement as HTMLElement | null;
    const unlock = lockScroll();
    closeBtn.current?.focus();
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") return onClose();
      if (e.key !== "Tab" || !dialog.current) return;
      const items = [...dialog.current.querySelectorAll<HTMLElement>("button:not([disabled])")].filter((el) => el.offsetParent);
      const [first, last] = [items[0], items[items.length - 1]];
      const edge = e.shiftKey ? first : last;
      if (document.activeElement !== edge) return;
      e.preventDefault();
      (e.shiftKey ? last : first).focus();
    };
    document.addEventListener("keydown", key);
    return () => {
      document.removeEventListener("keydown", key);
      unlock();
      back?.focus();
    };
  }, [onClose]);

  const list = TEMPLATES.filter((tpl) => group === "all" || tpl.group === group);
  const picked = templateOf(focus);
  const choose = (id: TemplateId) => {
    setFocus(id);
    setInside(false);
    if (!wide()) setView("preview");
  };

  return (
    <div className="fixed inset-0 z-[70] flex items-end justify-center bg-night/75 sm:items-center sm:p-6" onClick={onClose}>
      <div
        ref={dialog}
        role="dialog"
        aria-modal
        aria-labelledby="catalog-title"
        onClick={(e) => e.stopPropagation()}
        className="flex h-[94dvh] w-full max-w-[1120px] flex-col overflow-hidden rounded-t-[18px] bg-cream shadow-[0_30px_80px_rgb(20_10_8/0.35)] sm:h-[min(90dvh,880px)] sm:rounded-[6px]"
      >
        <header className="flex items-start gap-4 border-b border-rule px-5 pt-5 pb-4 sm:px-8">
          <div>
            <h2 id="catalog-title" className="display text-[26px] text-ink sm:text-[30px]">
              {t.title}
            </h2>
            <p className="mt-1 text-[13px] text-muted">{t.lead}</p>
          </div>
          <button
            ref={closeBtn}
            type="button"
            aria-label={greetingPage.close}
            onClick={onClose}
            className="-mr-2 ml-auto grid size-11 flex-none place-items-center text-[26px] text-ink transition-colors hover:text-wine"
          >
            ×
          </button>
        </header>

        <div role="tablist" aria-label={t.title} className={cx("flex gap-2 overflow-x-auto border-b border-rule px-5 py-3 sm:px-8", view === "preview" && "max-lg:hidden")}>
          {GROUPS.map((g) => {
            const on = g === group;
            const n = TEMPLATES.filter((tpl) => g === "all" || tpl.group === g).length;
            return (
              <button
                key={g}
                type="button"
                role="tab"
                aria-selected={on}
                onClick={() => setGroup(g)}
                className={cx(
                  "min-h-10 flex-none rounded-full border px-4 text-[13px] transition-colors",
                  on ? "border-wine bg-wine text-cream" : "border-rule text-ink hover:border-wine hover:text-wine",
                )}
              >
                {t.groups[g]} <span className={on ? "text-cream/70" : "text-muted"}>{n}</span>
              </button>
            );
          })}
        </div>

        <div className="grid min-h-0 flex-1 lg:grid-cols-[minmax(0,1fr)_400px]">
          <div className={cx("overflow-y-auto px-5 py-6 sm:px-8", view === "preview" && "max-lg:hidden")}>
            <ul className="grid grid-cols-2 gap-x-4 gap-y-7 sm:grid-cols-3 sm:gap-x-6">
              {list.map((tpl) => {
                const on = tpl.id === focus;
                return (
                  <li key={tpl.id}>
                    <button type="button" aria-pressed={on} onClick={() => choose(tpl.id)} className="group block w-full text-left">
                      <span
                        className={cx(
                          "relative block overflow-hidden rounded-[4px] ring-offset-2 ring-offset-cream transition",
                          on ? "ring-2 ring-wine" : "ring-1 ring-rule group-hover:ring-wine/60 group-focus-visible:ring-2 group-focus-visible:ring-wine",
                        )}
                      >
                        <Stage max={1}>
                          <tpl.Cover card={{ ...card, template: tpl.id }} />
                        </Stage>
                        {tpl.id === value && <span className="absolute top-2 left-2 rounded-full bg-cream/95 px-2.5 py-1 text-[11px] tracking-[0.08em] text-wine uppercase">{t.using}</span>}
                      </span>
                      <span className={cx("mt-2.5 block text-[15px]", on ? "text-wine" : "text-ink")}>{tpl.name}</span>
                      <span className="block text-[12px] text-muted">{tpl.hint}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>

          <div className={cx("overflow-y-auto border-rule bg-linen/60 px-5 py-6 sm:px-8 lg:block lg:border-l lg:px-7", view === "grid" && "max-lg:hidden")}>
            <button type="button" onClick={() => setView("grid")} className="mb-4 min-h-10 text-[12px] tracking-[0.14em] text-wine uppercase lg:hidden">
              ← {t.back}
            </button>
            <div className="mx-auto max-w-[360px]">
              <CardPreview card={{ ...card, template: focus }} inside={inside} onSide={setInside} />
            </div>
          </div>
        </div>

        <footer className="flex items-center gap-4 border-t border-rule bg-cream px-5 py-4 sm:px-8">
          <div className="min-w-0">
            <p className="truncate text-[15px] text-ink">{picked.name}</p>
            <p className="truncate text-[12px] text-muted">{picked.hint}</p>
          </div>
          {view === "grid" && (
            <button
              type="button"
              onClick={() => setView("preview")}
              className="ml-auto inline-flex min-h-12 flex-none items-center border border-wine px-4 text-[12px] tracking-[0.14em] text-wine uppercase lg:hidden"
            >
              {t.view}
            </button>
          )}
          <button
            type="button"
            onClick={() => (onPick(focus), onClose())}
            className={cx(
              "inline-flex min-h-12 flex-none items-center bg-wine px-6 text-[12px] tracking-[0.14em] text-cream uppercase transition-colors hover:bg-wine-dark",
              view === "preview" ? "ml-auto" : "lg:ml-auto",
            )}
          >
            {t.use}
          </button>
        </footer>
      </div>
    </div>
  );
}
