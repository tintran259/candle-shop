"use client";
// Thanh thông báo + điều hướng, luôn đi theo khi cuộn. Chữ thông báo, logo sáng / tối từ BO › Giao diện web (chrome).
// overHero (trang chủ): đầu trang trong suốt trên hero; cứ cuộn là nền trắng, logo đỏ bằm, nội dung gom vào khung 1440px. Trang khác: luôn nền trắng.
// Nút Tìm kiếm (hoặc Ctrl / ⌘ + K) mở hộp tìm kiếm. Dưới 1024px: nút hamburger kéo bảng menu từ trên xuống. Giao diện ở site-header.module.css
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, type MouseEvent } from "react";
import { nav } from "@/content/home";
import type { Chrome } from "@/lib/home";
import { BrandLogo, cx } from "@/components/ui/primitives";
import { SearchDialog } from "@/components/search/search-dialog";
import { lockScroll } from "@/lib/scroll-lock";
import { scrollToTop } from "@/lib/scroll-top";
import s from "./site-header.module.css";

// season: concept đang mùa (site-shell.tsx) — chèn sau "Sản phẩm"
export function SiteHeader({ overHero = false, chrome, season }: { overHero?: boolean; chrome: Chrome; season?: { label: string; href: string } | null }) {
  const path = usePathname();
  const items = [nav.shop[0], ...(season ? [season] : []), ...nav.shop.slice(1)];
  // Mục đang xem: đúng đường dẫn hoặc trang con (vd /cam-nang/<bài>)
  const current = (href: string) => href === path || (href.startsWith("/") && href.length > 1 && !href.includes("?") && !href.includes("#") && path.startsWith(`${href}/`));

  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const [searching, setSearching] = useState(false);
  const burger = useRef<HTMLButtonElement>(null);
  const menu = useRef<HTMLElement>(null);
  const trigger = useRef<HTMLElement | null>(null);
  const gathered = !overHero || scrolled || open;

  const openSearch = (from: HTMLElement | null) => {
    trigger.current = from;
    setOpen(false);
    setSearching(true);
  };
  const closeSearch = () => {
    setSearching(false);
    trigger.current?.focus();
  };

  // Logo: đang ở trang chủ thì cuộn về đầu, thấy trọn hero (Link của Next không cuộn khi địa chỉ không đổi). Trang khác: về trang chủ như thường
  const onLogo = (e: MouseEvent) => {
    setOpen(false);
    if (path !== "/" || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    if (window.location.hash) window.history.replaceState(null, "", "/");
    scrollToTop();
  };

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Ctrl / ⌘ + K mở tìm kiếm ở mọi trang
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        openSearch(document.activeElement as HTMLElement);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  // Menu mở: khóa cuộn, phần còn lại của trang không nhận chuột / Tab; Esc đóng; kéo rộng cửa sổ thành máy tính thì đóng
  useEffect(() => {
    if (!open) return;
    const unlock = lockScroll();
    const rest = document.querySelectorAll<HTMLElement>("main, footer");
    rest.forEach((el) => (el.inert = true));
    menu.current?.querySelector("a")?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setOpen(false);
      burger.current?.focus();
    };
    const wide = window.matchMedia("(min-width: 64rem)");
    const close = () => setOpen(false);
    window.addEventListener("keydown", onKey);
    wide.addEventListener("change", close);
    return () => {
      unlock();
      rest.forEach((el) => (el.inert = false));
      window.removeEventListener("keydown", onKey);
      wide.removeEventListener("change", close);
    };
  }, [open]);

  return (
    <header className={s.top} data-gathered={gathered || undefined} data-scrolled={scrolled || undefined} data-open={open || undefined}>
      {chrome.announcement && (
        <div className={s.notice}>
          <p>
            <span>{chrome.announcement}</span>
          </p>
        </div>
      )}
      <div className={s.bar}>
        <div className={s.row}>
          <Link href="/" aria-label="2510 Candle — về trang chủ" onClick={onLogo} className={s.logo}>
            <BrandLogo src={gathered ? chrome.logo.dark : chrome.logo.light} className="w-[124px] lg:w-[160px]" />
          </Link>
          <nav ref={menu} id="menu" aria-label="Điều hướng chính" className={s.menu}>
            <ul>
              {items.map((n) => (
                <li key={n.label}>
                  <Link href={n.href} aria-current={current(n.href) ? "page" : undefined} onClick={() => setOpen(false)} className={s.item}>
                    {n.label}
                  </Link>
                </li>
              ))}
            </ul>
            <p className={s.place}>{nav.place}</p>
          </nav>
          <div className={s.tools}>
            <button type="button" aria-label={nav.search} aria-haspopup="dialog" aria-keyshortcuts="Control+K Meta+K" onClick={(e) => openSearch(e.currentTarget)} className={cx(s.item, s.search)}>
              <svg aria-hidden viewBox="0 0 24 24" className="size-5">
                <circle cx="10.5" cy="10.5" r="6.5" fill="none" stroke="currentColor" strokeWidth="1.5" />
                <path d="m15.5 15.5 5 5" stroke="currentColor" strokeWidth="1.5" />
              </svg>
              <span className={s.searchText}>{nav.search}</span>
            </button>
            <button ref={burger} type="button" aria-label={open ? "Đóng menu" : "Mở menu"} aria-expanded={open} aria-controls="menu" onClick={() => setOpen(!open)} className={s.burger} />
          </div>
        </div>
      </div>
      <div aria-hidden onClick={() => setOpen(false)} className={s.scrim} />
      {searching && <SearchDialog onClose={closeSearch} />}
    </header>
  );
}
