"use client";
// Lưới mùi hương có lọc nhóm hương (?nhom=) chạy ngay trên trình duyệt — như Cẩm nang (post-browser.tsx): bấm nhóm chỉ đổi URL tại chỗ, không gọi lại máy chủ.
// Thẻ hiện so le mỗi lần đổi nhóm
import { useSearchParams } from "next/navigation";
import { useRef } from "react";
import { ScentCard } from "@/components/scents/scent-card";
import { cx } from "@/components/ui/primitives";
import { scentsPage as t } from "@/content/scents";
import { gsap, MOTION_OK, useGSAP } from "@/lib/gsap";
import { familiesOf, familyUrl, type Scent } from "@/lib/scents";

const chip = "inline-flex min-h-9 items-center border px-4 text-[10px] tracking-[0.12em] uppercase transition-colors";

export function ScentBrowser({ scents }: { scents: Scent[] }) {
  const params = useSearchParams();
  const families = familiesOf(scents);
  const family = families.find((f) => f.id === params.get("nhom"));
  const shown = scents.filter((s) => !family || s.family === family.id);
  const list = useRef<HTMLUListElement>(null);

  const go = (e: React.MouseEvent<HTMLAnchorElement>, url: string) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
    e.preventDefault();
    window.history.replaceState(null, "", url);
  };

  useGSAP(
    () => {
      const cards = list.current?.querySelectorAll("[data-card]");
      if (!cards?.length) return;
      gsap.matchMedia().add(MOTION_OK, () => {
        gsap.fromTo(cards, { autoAlpha: 0, y: 28 }, { autoAlpha: 1, y: 0, duration: 0.8, stagger: 0.07, ease: "power3.out", overwrite: true });
      });
    },
    { dependencies: [family?.id], scope: list },
  );

  return (
    <>
      {families.length > 1 && (
        <nav aria-label={t.familiesLabel} className="mt-12 -mx-5 overflow-x-auto px-5 md:mx-0 md:px-0">
          <ul className="flex gap-2">
            {[undefined, ...families].map((f) => {
              const on = f?.id === family?.id;
              return (
                <li key={f?.id ?? "all"} className="shrink-0">
                  <a
                    href={familyUrl(f?.id)}
                    onClick={(e) => go(e, familyUrl(f?.id))}
                    aria-current={on ? "page" : undefined}
                    className={cx(chip, on ? "border-wine bg-wine text-cream" : "border-rule text-ink hover:border-wine hover:text-wine")}
                  >
                    {f?.name ?? t.all}
                  </a>
                </li>
              );
            })}
          </ul>
        </nav>
      )}

      {shown.length ? (
        <ul ref={list} className="mt-10 grid gap-x-6 gap-y-14 sm:grid-cols-2 lg:grid-cols-3 md:mt-12">
          {shown.map((s, i) => (
            <li key={s.slug} data-card className="flex">
              <ScentCard scent={s} priority={i < 3} />
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-12 text-[14px] text-ink">{t.empty}</p>
      )}
    </>
  );
}
