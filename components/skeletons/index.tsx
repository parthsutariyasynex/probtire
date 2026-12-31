

"use client";

import { useLayoutEffect } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { useLocale, useStoreCode } from "@/lib/i18n/client";
import { isAutoonoStore, storeCodeFromPath } from "@/lib/store/website";
import { StoreContext } from "@/lib/i18n/LocaleProvider";
import { getClientStoreCode } from "@/lib/store/client-store";
import { baseFromHref, skeletonKeyFor, type SkeletonKey } from "./route-map";

// ─── Skeleton primitives ──────────────────────────────────────────────────────
const Pulse = ({ className = "" }: { className?: string }) => (
  <div className={`animate-pulse bg-gray-200 rounded ${className}`} />
);

// /customertarget/customer/index (Target): title, "View by" + year dropdowns, a row of gauge cards
// and a table, a divider, then the same again for Quarter v/s Category.
export function TargetSkeleton() {
  const gauges = (n: number, cols = "") => (
    <div className={`grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-5 ${cols} gap-3`}>
      {Array.from({ length: n }).map((_, i) => (
        <div key={i} className="bg-white border border-subtle flex flex-col w-full">
          <div className="h-[132px] flex items-end justify-center pb-4"><Pulse className="h-[88px] w-[160px] rounded-t-full" /></div>
          <Pulse className="h-11 w-full rounded-none" />
        </div>
      ))}
    </div>
  );
  const table = (cols: number, rows: number) => (
    <div className="border border-subtle bg-white">
      <div className="flex gap-4 px-3 py-3 border-b border-subtle">
        {Array.from({ length: cols }).map((_, i) => <Pulse key={i} className="h-3.5 flex-1" />)}
      </div>
      {Array.from({ length: rows }).map((_, r) => (
        <div key={r} className="flex gap-4 px-3 py-3 border-t border-[#eee]">
          {Array.from({ length: cols }).map((_, i) => <Pulse key={i} className="h-3.5 flex-1" />)}
        </div>
      ))}
    </div>
  );
  return (
    <div className="flex-1 px-4 md:px-6 lg:px-8 py-4 md:py-6 lg:py-5 bg-surface min-h-0 font-rubik">
      <div className="w-full space-y-8">
        <Pulse className="h-7 w-32" />
        <section className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-[repeat(2,minmax(0,410px))] gap-4 md:gap-8">
            {[0, 1].map((i) => (
              <div key={i} className="space-y-3">
                <Pulse className="h-7 w-44" />
                <Pulse className="h-[45px] w-full rounded-none" />
              </div>
            ))}
          </div>
          {gauges(4)}
          {table(4, 3)}
        </section>
        <hr className="border-[#ddd]" />
        <section className="space-y-4">
          <Pulse className="h-7 w-56" />
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-[repeat(2,minmax(0,410px))] gap-4 md:gap-8">
            <Pulse className="h-[45px] w-full rounded-none" />
            <Pulse className="h-[45px] w-full rounded-none" />
          </div>
          {gauges(8, "")}
          {table(5, 6)}
        </section>
      </div>
    </div>
  );
}

// ─── Navbar Skeleton ──────────────────────────────────────────────────────────
export function NavbarSkeleton() {
  // Autoono: centred partner logo, EN/AR toggle + user pill + 3 icons on the right, 3 menu items.
  const isAutoono = isAutoonoStore(useStoreCode());
  return (
    <div className="main-header w-full relative top-0 left-0 right-0 z-[60] flex flex-col">
      <header className="bg-white border-b border-gray-100 shadow-[0_1px_4px_rgba(0,0,0,0.06)]">
        {/* Main bar — real navbar h-[64px] sm:h-[72px] lg:h-[72px] */}
        <div className="relative flex items-center justify-between h-[64px] sm:h-[72px] lg:h-[72px] px-3 sm:px-5 lg:px-8 xl:px-14">
          {/* Logo */}
          <div className="flex items-center gap-6 xl:gap-12">
            <Pulse className="h-9 w-9 md:h-10 md:w-36 lg:w-40 rounded" />
            {/* the selected website's logo sits next to it on lg+ */}
            <div className="site-logo-left"><Pulse className="h-8 sm:h-10 w-24 sm:w-36" /></div>
          </div>
          {/* Right side: search + icons */}
          <div className="flex items-center gap-3 sm:gap-4 lg:gap-6">
            {/* Switch-website button (before the EN/AR switch) — desktop, logged-in */}
            <Pulse className="hidden lg:block h-9 w-9 rounded-full" />
            {isAutoono ? (
              <>
                <Pulse className="hidden md:block h-8 w-24 rounded-full" />
                <Pulse className="hidden md:block h-10 w-40 rounded-full" />
              </>
            ) : (
              <Pulse className="hidden md:block h-8 w-48 lg:w-64" />
            )}
            <Pulse className="h-7 w-7 sm:h-8 sm:w-8 rounded-full" />
            <Pulse className="h-7 w-7 sm:h-8 sm:w-8 rounded-full" />
            <Pulse className="h-7 w-7 sm:h-8 sm:w-8 rounded-full" />
          </div>
        </div>
      </header>
      {/* Secondary nav bar — lg only. Height matches real Navbar's min-h-[48px]
          (py-3 + text-h3-sm link button) so there's no shift on hand-off. */}
      <nav className="bg-brand-yellow w-full hidden lg:block min-h-[48px]">
        <div className="flex items-center justify-center max-w-[1280px] mx-auto px-2 lg:px-4 min-h-[48px]">
          <div className="flex items-center gap-6">
            {Array.from({ length: isAutoono ? 3 : 5 }).map((_, i) => (
              <div key={i} className={`h-3 bg-on-brand/30 rounded animate-pulse ${isAutoono ? "w-24" : "w-20"}`} />
            ))}
          </div>
        </div>
      </nav>
    </div>
  );
}

// ─── Sidebar Skeleton ─────────────────────────────────────────────────────────
export function SidebarSkeleton() {
  // Mirrors the real account Sidebar's <aside>/<nav>/<ul>/<li> exactly (components/Sidebar.tsx):
  // same width, sticky offsets, height, border-subtle, overflow/shadow, and per-item box —
  // each item reproduces the real <Link>'s box (py-3 px-6 lg:px-4 + border-b-[3px] lg:border-b-0
  // ltr:lg:border-l-4 border-transparent) so the active-indicator space is reserved and the menu
  // text placeholder sits exactly where the real label lands → no shift when the real menu loads.
  return (
    <aside className="w-full md:w-56 xl:w-64 flex-shrink-0 bg-surface-muted border-b md:border-b-0 ltr:md:border-r rtl:md:border-l border-gray-200 z-30 md:sticky md:top-[72px] lg:top-[108px] h-auto md:h-[calc(100vh-72px)] lg:h-[calc(100vh-108px)] md:overflow-x-hidden md:overflow-y-auto custom-scrollbar">
      {/* below lg: one dropdown bar (as the real menu) */}
      <div className="md:hidden p-3"><Pulse className="h-[46px] w-full rounded-md" /></div>
      <nav className="hidden md:block md:p-4">
        <ul className="flex flex-col space-y-1 bg-[#f5f5f5]">
          {/* ~10 items = the real account menu (SIDEBAR_ROUTES) so the skeleton column height
              matches the real sidebar and doesn't grow when the menu loads. */}
          {Array.from({ length: 10 }).map((_, i) => (
            <li key={i} className="flex-shrink-0">
              <div className="block py-3 px-4 ltr:border-l-4 rtl:border-r-4 border-transparent whitespace-nowrap">
                <Pulse className="h-3.5 w-full max-w-[150px] rounded" />
              </div>
            </li>
          ))}
        </ul>
      </nav>
    </aside>
  );
}

// ─── Product Card Skeleton ────────────────────────────────────────────────────
export function ProductCardSkeleton() {
  return (
    <div className="bg-white rounded-lg border border-gray-100 overflow-hidden animate-pulse">
      <Pulse className="w-full aspect-square" />
      <div className="p-3 space-y-2">
        <Pulse className="h-4 w-3/4 rounded" />
        <Pulse className="h-3 w-1/2 rounded" />
        <div className="flex items-center justify-between pt-1">
          <Pulse className="h-5 w-16 rounded" />
          <Pulse className="h-8 w-8 rounded-full" />
        </div>
      </div>
    </div>
  );
}

// ─── Product Listing Skeleton ─────────────────────────────────────────────────
// Mirrors /products real layout exactly:
//   xl+:  Sidebar filter (w-[300px]) + content area with desktop header strip,
//         10-column table (brand, size, pattern, year, origin, image, offer,
//         stock, price, action), and fixed bottom HorizontalFilter bar.
//   <xl:  4-button mobile controls (favourites, search, sort, filter) +
//         mobile card grid + pagination.
export function ProductListingSkeleton({ count }: { count?: number }) {
  const pathname = usePathname();
  const isRtl = useLocale() === "ar";
  // Autoono (lubricants) has its own columns: Brand, Name, Image, Stock, Price, Action.
  const isAutoono = isAutoonoStore(useStoreCode());
  // The real listing shows 20 products per page (PAGE_SIZE) — same number of rows, so nothing below jumps when the data arrives.
  const rowCount = count ?? (isAutoono ? 20 : 10);
  // Real desktop header column widths (BASE + ACTION).
  const COL_WIDTHS = isAutoono
    ? ["12%", "34%", "10%", "14%", "14%", "180px"]
    : ["8%", "13%", "13%", "6%", "7%", "7%", "9%", "9%", "10%", "110px"];

  return (
    <div className="flex">
      {/* Desktop sidebar filter (xl+) — matches real SidebarFilter w-[300px] */}
      <div className="hidden xl:flex flex-col flex-shrink-0 self-stretch bg-white border-r border-gray-200">
        <aside className="flex-shrink-0 flex flex-col sticky top-[108px] h-fit z-30 bg-white overflow-hidden w-[300px] border-r border-gray-200">
          {/* Filter header strip — h-[60px] */}
          <div className="flex items-center w-full h-[60px] border-b border-gray-200 bg-white shadow-sm flex-shrink-0">
            <div className="flex-1 px-6"><Pulse className="h-4 w-32" /></div>
            <div className="w-[50px] min-w-[50px] h-full bg-gray-50 flex items-center justify-center">
              <Pulse className="h-4 w-4 rounded" />
            </div>
          </div>
          {/* Filter groups — Autoono: collapsed accordion rows (title + chevron) */}
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className={`border-b border-gray-100 last:border-b-0 ${isAutoono ? "px-6 py-[19.25px]" : "px-6 py-4 space-y-3"}`}>
              <div className="flex items-center justify-between">
                <Pulse className="h-4 w-24" />
                <Pulse className="h-4 w-4 rounded-full" />
              </div>
              {!isAutoono && Array.from({ length: 3 }).map((_, j) => (
                <div key={j} className="flex items-center gap-3">
                  <Pulse className="h-4 w-4 rounded-sm" />
                  <Pulse className="h-3 w-32" />
                </div>
              ))}
            </div>
          ))}
        </aside>
      </div>

      {/* Right content area */}
      <div className={`flex-1 flex flex-col w-full relative ${isAutoono ? "" : "xl:pb-[90px]"} px-3 sm:px-4 lg:px-6 xl:px-0 pt-3 sm:pt-4 lg:pt-5 xl:pt-0`}>

        {/* ── MOBILE CONTROLS (xl:hidden) — 4 buttons: favs, search, sort, filter ── */}
        <div className="xl:hidden flex flex-col gap-2 mb-3">
          <div className={`grid grid-cols-2 gap-2 ${isAutoono ? "sm:grid-cols-3" : "sm:grid-cols-4"}`}>
            <Pulse className="h-[44px] rounded-sm border border-gray-200" />
            {!isAutoono && <Pulse className="h-[44px] rounded-sm bg-brand-yellow/30 border border-brand-yellow/40" />}
            <Pulse className="h-[44px] rounded-sm border border-gray-200" />
            <Pulse className="h-[44px] rounded-sm border border-gray-200" />
          </div>
          {/* Reserved chip area (stable height to avoid layout shift) */}
          <div className="min-h-[38px]" />
        </div>

        {/* ── MOBILE/TABLET CARD GRID (xl:hidden) — matches MobileCardShimmer ── */}
        <div className="lg:hidden flex-1 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5 overflow-y-auto">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="bg-white rounded-lg border border-gray-100 p-3 animate-pulse">
              <div className="flex gap-2.5">
                <div className="flex-1 space-y-1.5">
                  <div className="h-2 bg-gray-200 rounded w-14" />
                  <div className="h-3 bg-gray-200 rounded w-full max-w-[140px]" />
                  <div className="h-2.5 bg-gray-200 rounded w-24" />
                  <div className="h-2 bg-gray-200 rounded w-16" />
                </div>
                <div className="w-12 h-12 bg-gray-200 rounded-lg flex-shrink-0" />
              </div>
              <div className="flex justify-between items-center mt-2 pt-2 border-t border-gray-100">
                <div className="h-3.5 bg-gray-200 rounded w-20" />
                <div className="flex gap-1">
                  <div className="h-8 w-16 bg-gray-200 rounded-lg" />
                  <div className="h-8 w-8 bg-gray-200 rounded-lg" />
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Mobile pagination strip */}
        <div className="lg:hidden flex items-center justify-between py-3 px-1">
          <Pulse className="h-2.5 w-24" />
          <div className="flex items-center gap-1.5">
            {Array.from({ length: 5 }).map((_, i) => (
              <Pulse key={i} className="h-8 w-8 rounded-lg" />
            ))}
          </div>
        </div>

        {/* ── DESKTOP CONTROLS + TABLE (xl+) ── */}
        <div className="hidden lg:flex flex-col bg-white rounded-lg xl:rounded-l-none shadow-sm border border-gray-200 xl:border-l-0 overflow-hidden">
          {/* Desktop header strip — px-6 py-4, min-h-[60px], favourites btn + sort dropdown */}
          <div className="hidden xl:flex px-6 py-4 border-b border-gray-100 justify-between items-center gap-4 min-h-[60px]">
            <div className="flex items-center gap-4">
              <Pulse className="h-[40px] w-40 rounded-sm border border-gray-200" />
              {!isAutoono && (
                <div className="flex flex-1 items-center gap-2 max-w-[800px]">
                  <Pulse className="h-7 w-24 rounded-full" />
                  <Pulse className="h-7 w-28 rounded-full" />
                </div>
              )}
            </div>
            <Pulse className="h-[36px] w-[180px] rounded-md border border-gray-200" />
          </div>

          {/* Desktop table — 10 columns matching the real table */}
          <div className="flex-1 overflow-x-auto">
            <table className="w-full border-collapse table-fixed min-w-[900px]">
              <colgroup>
                {COL_WIDTHS.map((w, i) => <col key={i} style={{ width: w }} />)}
              </colgroup>
              <thead className="sticky top-0 z-20">
                <tr className="bg-gray-50 border-b-2 border-gray-200">
                  {Array.from({ length: COL_WIDTHS.length }).map((_, i) => (
                    <th key={i} className="px-2 md:px-4 py-2 md:py-3">
                      <Pulse className={`${isAutoono ? "h-3.5" : "h-3"} w-12 mx-auto`} />
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {Array.from({ length: rowCount }).map((_, i) => (
                  <tr key={i} className="h-auto md:h-[52px] animate-pulse">
                    {Array.from({ length: COL_WIDTHS.length }).map((_, j) => {
                      // Autoono: image (col 3) is a thumbnail, stock (col 4) dot + label, action (col 6) qty + 2 buttons.
                      if (isAutoono && j === 2) return <td key={j} className="px-4"><div className="w-10 h-10 mx-auto bg-gray-100 rounded border border-gray-100" /></td>;
                      if (isAutoono && j === 3) return <td key={j} className="px-4"><div className="flex flex-col items-center gap-1.5"><div className="w-4 h-4 rounded-full bg-gray-100" /><div className="h-2.5 w-12 bg-gray-100 rounded" /></div></td>;
                      if (isAutoono && j === 5) return <td key={j} className="px-4"><div className="flex items-center justify-center gap-1.5"><div className="w-10 h-8 bg-gray-100 rounded-sm" /><div className="w-9 h-8 bg-gray-100 rounded-sm" /><div className="w-9 h-8 bg-gray-100 rounded-sm" /></div></td>;
                      return (
                        <td key={j} className="px-4">
                          {/* Autoono: the real text is centred in its column (brand, name, price), so are the bars */}
                          <div className={`${isAutoono ? "h-3.5" : "h-3"} bg-gray-100 rounded ${isAutoono ? (j === 1 ? "w-3/4 mx-auto" : j === 0 ? "w-10 mx-auto" : "w-14 mx-auto") : "w-full"}`} />
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Desktop pagination bar */}
          <div className="flex items-center justify-between px-6 h-[52px] border-t border-gray-100 bg-gray-50/30">
            <Pulse className="h-2.5 w-28" />
            <div className="flex items-center gap-1.5">
              {Array.from({ length: 5 }).map((_, i) => (
                <Pulse key={i} className="h-9 w-9 rounded-xl" />
              ))}
            </div>
          </div>
        </div>

        {/* Search-by-size bar: tyres only, not on Autoono */}
        {!isAutoono && <div className={`hidden xl:flex fixed bottom-0 z-[40] bg-white border-t-[4px] border-brand-yellow shadow-[0_-10px_30px_rgba(0,0,0,0.12)] h-[90px] items-center ${isRtl ? "left-0 right-[300px]" : "left-[300px] right-0"}`}>
          <div className="w-full">
            <div className="w-full max-w-[1400px] mx-auto px-4 flex items-center justify-center gap-2 sm:gap-4 flex-nowrap">
              <Pulse className="w-32 h-[44px] rounded bg-brand-yellow/30 flex-shrink-0" />
              <Pulse className="w-[200px] h-[44px] rounded-sm border border-gray-200 flex-shrink-0" />
              <Pulse className="w-[200px] h-[44px] rounded-sm border border-gray-200 flex-shrink-0" />
              <Pulse className="w-[200px] h-[44px] rounded-sm border border-gray-200 flex-shrink-0" />
              <Pulse className="h-[44px] w-28 rounded bg-brand-yellow/30 border-none flex-shrink-0" />
            </div>
          </div>
        </div>}
      </div>
    </div>
  );
}

// ─── Product Detail Skeleton ──────────────────────────────────────────────────
export function ProductDetailSkeleton() {
  return (
    <div className="max-w-6xl mx-auto px-4 py-6">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        {/* Image */}
        <Pulse className="w-full aspect-square rounded-sm" />
        {/* Info */}
        <div className="space-y-4">
          <Pulse className="h-7 w-3/4 rounded" />
          <Pulse className="h-5 w-1/3 rounded" />
          <Pulse className="h-6 w-1/4 rounded" />
          <div className="space-y-2 pt-2">
            <Pulse className="h-4 w-full rounded" />
            <Pulse className="h-4 w-5/6 rounded" />
            <Pulse className="h-4 w-4/6 rounded" />
          </div>
          <div className="flex gap-3 pt-4">
            <Pulse className="h-11 flex-1 rounded" />
            <Pulse className="h-11 w-11 rounded" />
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Cart Item Skeleton ───────────────────────────────────────────────────────
export function CartItemSkeleton() {
  return (
    <div className="flex items-start gap-4 p-4 border-b border-gray-100">
      <Pulse className="h-20 w-20 flex-shrink-0 rounded-sm" />
      <div className="flex-1 space-y-2">
        <Pulse className="h-4 w-3/4 rounded" />
        <Pulse className="h-3 w-1/2 rounded" />
        <div className="flex items-center justify-between pt-2">
          <Pulse className="h-8 w-24 rounded" />
          <Pulse className="h-5 w-16 rounded" />
        </div>
      </div>
    </div>
  );
}

// /kleverquote/quote (My Quote): same shape as the page — title, 5-column header bar, item rows,
// actions bar, and the summary card with remarks + submit.
export function QuoteSkeleton({ items = 2 }: { items?: number }) {
  // Both layouts are rendered; CSS (html[data-quote-empty], set before first paint) shows only the right one:
  // the empty-state shape (icon, message, link) after an empty quote, else the table layout.
  return (
    <>
      <div className="quote-sk-empty bg-white min-h-screen">
        <div className="max-w-7xl mx-auto py-12 md:py-24 px-4 md:px-6 flex flex-col items-center">
          <Pulse className="h-16 w-16 rounded-full mb-6" />
          <Pulse className="h-5 md:h-6 w-64 max-w-full mb-4" />
          <Pulse className="h-4 w-40" />
        </div>
      </div>
      <div className="quote-sk-items">
    <div className="min-h-screen bg-[#FDFDFD] pb-4 lg:pb-10">
      <div className="w-full px-3 lg:px-12 pt-4 md:pt-8">
        <div className="mb-4 md:mb-8 text-center">
          <div className="flex justify-center mb-2"><Pulse className="h-5 md:h-6 w-28" /></div>
          <div className="h-1 w-12 bg-brand-yellow mx-auto" />
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 xl:gap-16 items-start">
          <div className="lg:col-span-8 xl:col-span-9 flex flex-col min-w-0">
            <div className="hidden lg:flex bg-white border border-[#ddd] rounded-sm items-center py-4 px-10 mb-3 shadow-sm">
              <div className="w-[34%]"><Pulse className="h-2.5 w-16" /></div>
              <div className="w-[14%] flex justify-center"><Pulse className="h-2.5 w-10" /></div>
              <div className="w-[20%] flex justify-center"><Pulse className="h-2.5 w-8" /></div>
              <div className="w-[16%] flex justify-center"><Pulse className="h-2.5 w-16" /></div>
              <div className="w-[16%] flex justify-end"><Pulse className="h-2.5 w-14" /></div>
            </div>
            <div className="space-y-3 pb-4">
              {Array.from({ length: items }).map((_, i) => (
                <div key={i} className="bg-white border border-[#ddd] rounded-sm p-2">
                  <div className="flex flex-col lg:flex-row lg:items-center gap-3 lg:px-8">
                    <div className="lg:w-[34%] flex items-center gap-4 min-w-0">
                      <Pulse className="w-12 h-12 flex-shrink-0" />
                      <div className="flex-1 space-y-2"><Pulse className="h-3.5 w-3/4" /><Pulse className="h-4 w-24 rounded-sm" /></div>
                    </div>
                    <div className="lg:w-[14%] flex lg:justify-center"><Pulse className="h-3.5 w-16" /></div>
                    <div className="lg:w-[20%] flex lg:justify-center"><Pulse className="h-7 w-[76px] rounded-sm" /></div>
                    <div className="lg:w-[16%] flex lg:justify-center"><Pulse className="h-7 w-24 rounded-sm" /></div>
                    <div className="lg:w-[16%] flex lg:justify-end lg:pr-4"><Pulse className="h-3.5 w-20" /></div>
                  </div>
                </div>
              ))}
            </div>
            <div className="mt-6 flex flex-col md:flex-row justify-between items-center bg-white border border-[#ddd] px-5 py-3 rounded-sm gap-5">
              <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
                <Pulse className="h-[42px] w-full md:w-40 rounded-sm" />
                <Pulse className="h-[42px] w-full md:w-32 rounded-sm" />
                <Pulse className="h-[42px] w-full md:w-36 rounded-sm" />
              </div>
              <div className="flex items-center gap-4">
                <Pulse className="h-2.5 w-16" />
                <Pulse className="h-8 w-8 rounded-sm" />
              </div>
            </div>
          </div>
          <div className="lg:col-span-4 xl:col-span-3 z-10 w-full">
            <div className="bg-white border border-[#ddd] rounded-sm shadow-sm overflow-hidden">
              <div className="bg-[#e9e9eb] px-6 py-4 border-b border-[#ddd] flex justify-center"><Pulse className="h-3 w-28" /></div>
              <div className="px-5 pt-2 pb-5 flex flex-col">
                <div className="space-y-6 mt-2">
                  {Array.from({ length: 2 }).map((_, i) => (
                    <div key={i} className="flex justify-between items-center py-0.5"><Pulse className="h-2.5 w-20" /><Pulse className="h-3.5 w-14" /></div>
                  ))}
                </div>
                <div className="flex justify-between items-center py-3 border-y border-[#ddd] my-2"><Pulse className="h-3.5 w-24" /><Pulse className="h-4 w-20" /></div>
                <div className="mt-3 flex flex-col gap-2"><Pulse className="h-2.5 w-24" /><Pulse className="h-[98px] w-full rounded-sm" /></div>
                <Pulse className="mt-4 h-[46px] w-full rounded-sm" />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
      </div>
    </>
  );
}


// ─── Cart Page Skeleton ───────────────────────────────────────────────────────
// Mirrors /cart real layout 1:1 (see components/CartPage.tsx, CartItem.tsx,
// CartActions.tsx, CartSummary.tsx):
//   • bg-[#FDFDFD], max-w-[1440px] mx-auto px-4 md:px-12 pt-8 md:pt-14
//   • centered title + h-1 w-12 yellow underline, mb-10 md:mb-14
//   • 12-col grid (lg:col-span-8 xl:col-span-9 left / lg:col-span-4 xl:col-span-3 right)
//   • sticky table header (lg+) with 45/15/20/20 column widths
//   • rounded-3xl CartItem cards with image (w-16 xl:w-20 rounded-xl) on desktop
//   • CartActions bar (bg-gray-50/50, rounded-2xl, 3 buttons + items count)
//   • Multi-Address Shipping bar (yellow border, label + yellow button)
//   • CartSummary card (sticky lg:top-28, bg-surface header, h-[46px] coupon row)
export function CartPageSkeleton({ items = 3 }: { items?: number }) {
  // No multi-address shipping on Autoono — no placeholder for that bar either.
  const hasMultiShipping = !isAutoonoStore(useStoreCode());
  // Reused qty-stepper placeholder — matches real CartItem's 3-segment look
  const QtyStepper = ({ small = false }: { small?: boolean }) => (
    <div className={`flex items-center bg-white border border-gray-200 shadow-sm overflow-hidden ${small ? "h-8 rounded-lg" : "h-7 rounded-sm"}`}>
      <div className={`${small ? "w-8 h-8" : "w-7 h-7"} flex items-center justify-center`}>
        <Pulse className="h-3 w-2" />
      </div>
      <div className={`${small ? "w-10 h-8" : "w-8 h-7"} flex items-center justify-center border-x border-gray-50`}>
        <Pulse className="h-3 w-4" />
      </div>
      <div className={`${small ? "w-8 h-8" : "w-7 h-7"} flex items-center justify-center`}>
        <Pulse className="h-3 w-2" />
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#FDFDFD] pb-4 lg:pb-10">
      <div className="w-full px-3 lg:px-12 pt-4 md:pt-8
">

        {/* Breadcrumbs & Title */}
        <div className="mb-10 md:mb-14 text-center">
          <div className="flex justify-center mb-2">
            <Pulse className="h-5 md:h-6 w-28" />
          </div>
          <div className="h-1 w-12 bg-brand-yellow mx-auto" />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 xl:gap-16 items-start">

          {/* ── Left column ── */}
          <div className="lg:col-span-8 xl:col-span-9 flex flex-col min-w-0">
            <div className="flex flex-col h-full">

              {/* Sticky table header (lg+) */}
              <div className="hidden lg:flex sticky top-0 z-20 bg-white border border-[#ddd] rounded-sm items-center py-4 px-10 mb-3 shadow-sm">
                <div className="w-[45%]"><Pulse className="h-2.5 w-28" /></div>
                <div className="w-[15%] flex justify-center"><Pulse className="h-2.5 w-10" /></div>
                <div className="w-[20%] flex justify-center"><Pulse className="h-2.5 w-8" /></div>
                <div className="w-[20%] flex justify-end"><Pulse className="h-2.5 w-10" /></div>
              </div>

              {/* CartItem rows */}
              <div className="flex-1 pr-2 space-y-3 pb-4">
                {Array.from({ length: items }).map((_, i) => (
                  <div key={i} className="relative bg-white border border-[#ddd] rounded-sm p-2 hover:shadow-xl hover:shadow-gray-100/50 transition-all duration-500">

                    {/* Mobile layout (< lg) */}
                    <div className="lg:hidden">
                      <div className="flex gap-4">
                        <div className="w-20 h-20 bg-white border border-[#ddd] p-2 flex items-center justify-center rounded-lg shadow-sm flex-shrink-0">
                          <Pulse className="w-full h-full" />
                        </div>
                        <div className="flex-1 min-w-0 pt-1 space-y-2">
                          <Pulse className="h-2 w-20" />
                          <Pulse className="h-3.5 w-3/4" />
                          <div className="flex flex-wrap gap-2 pt-1">
                            <Pulse className="h-5 w-16 rounded-md border border-gray-100" />
                            <Pulse className="h-5 w-16 rounded-md border border-gray-100" />
                          </div>
                          <div className="flex items-center justify-between pt-1">
                            <Pulse className="h-3.5 w-16" />
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center justify-between mt-4 bg-gray-50/50 p-2 rounded-lg border border-gray-100">
                        <QtyStepper small />
                        <Pulse className="h-3.5 w-16" />
                      </div>
                    </div>

                    {/* Desktop layout (lg+) */}
                    <div className="hidden lg:flex items-center">
                      <div className="w-[45%] flex items-center gap-4">
                        <div className="w-12 h-12 bg-white flex items-center justify-center flex-shrink-0">
                          <Pulse className="w-full h-full" />
                        </div>
                        <div className="min-w-0 flex-1 space-y-2">
                          <Pulse className="h-2 w-20" />
                          <Pulse className="h-3.5 w-3/4" />
                          <div className="flex gap-1.5 pt-1">
                            <Pulse className="h-5 w-16 rounded-sm border border-gray-200" />
                            <Pulse className="h-5 w-16 rounded-sm border border-gray-200" />
                          </div>
                        </div>
                      </div>
                      <div className="w-[15%] flex justify-center">
                        <Pulse className="h-3.5 w-16" />
                      </div>
                      <div className="w-[20%] flex justify-center">
                        <QtyStepper />
                      </div>
                      <div className="w-[20%] flex justify-end pr-4">
                        <Pulse className="h-3.5 w-20" />
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Actions bar + Multi-Address bar */}
              <div className="mt-6 space-y-4">
                <div className="flex flex-col md:flex-row justify-between items-center bg-white border border-[#ddd] px-5 py-3 rounded-sm gap-5">
                  <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
                    <Pulse className="flex-1 md:flex-none h-[42px] w-full md:w-32 rounded-sm" />
                    <Pulse className="flex-1 md:flex-none h-[42px] w-full md:w-32 rounded-sm border border-gray-200" />
                    <Pulse className="flex-1 md:flex-none h-[42px] w-full md:w-32 rounded-sm" />
                  </div>
                  <div className="flex items-center gap-4">
                    <div className="text-right space-y-1">
                      <Pulse className="h-2 w-16 ml-auto" />
                      <Pulse className="h-2 w-12 ml-auto" />
                    </div>
                    <div className="w-8 h-8 bg-white border border-[#ddd] rounded-sm flex items-center justify-center shadow-sm">
                      <Pulse className="h-3 w-3" />
                    </div>
                  </div>
                </div>

                {/* Multi-Address Shipping bar */}
                {hasMultiShipping && (
                <div className="border border-brand-yellow bg-white rounded-sm flex flex-col md:flex-row items-stretch justify-between overflow-hidden shadow-xl shadow-brand-yellow/5">
                  <div className="px-6 py-4 flex items-center bg-gray-50/50 flex-1">
                    <Pulse className="h-3 w-44" />
                  </div>
                  <Pulse className="h-[52px] md:w-56 rounded-none" />
                </div>
                )}
              </div>
            </div>
          </div>

          {/* ── Right column: sticky CartSummary ── */}
          <div className="lg:col-span-4 xl:col-span-3 z-10 w-full">
            <div className="sm:sticky sm:top-28 self-start bg-white border border-[#ddd] rounded-sm shadow-sm overflow-hidden">

              {/* Summary header */}
              <div className="bg-[#e9e9eb] px-6 py-4 border-b border-[#ddd] flex justify-center">
                <Pulse className="h-3 w-28" />
              </div>

              {/* Summary body */}
              <div className="px-5 pt-2 pb-5 flex flex-col">

                {/* Price rows (subtotal + VAT; shipping only appears once Magento has an amount) */}
                <div className="space-y-6 mt-2">
                  {Array.from({ length: 2 }).map((_, i) => (
                    <div key={i} className="flex justify-between items-center py-0.5">
                      <Pulse className="h-2.5 w-16" />
                      <Pulse className="h-3.5 w-14" />
                    </div>
                  ))}
                </div>

                {/* Grand total */}
                <div className="flex justify-between items-center py-3 border-y border-[#ddd] my-2">
                  <Pulse className="h-3.5 w-24" />
                  <Pulse className="h-4 w-20" />
                </div>

                {/* Coupon code section */}
                <div className="mt-3 flex flex-col gap-2">
                  <Pulse className="h-2.5 w-20" />
                  <div className="flex items-stretch h-[40px]">
                    <Pulse className="flex-1 rounded-l-sm border border-gray-300" />
                    <Pulse className="w-20 rounded-r-sm" />
                  </div>
                </div>

                {/* Checkout button */}
                <div className="mt-4">
                  <Pulse className="w-full h-[46px] rounded-sm" />
                </div>
              </div>
            </div>
          </div>

        </div>
      </div>
    </div>
  );
}

// ─── Checkout Skeleton ────────────────────────────────────────────────────────
// Matches /checkout real layout: back-link + centered title + gradient line ·
// 12-col grid (lg:col-span-8 left / 4 right) · 4 numbered section cards
// (Shipping Address, PO Number, Shipping Method, Payment Method) · sticky
// Order Summary card on the right.
export function CheckoutSkeleton() {
  // One section card with a SectionHeader-style strip (50px) and body
  const SectionCard = ({ children }: { children: React.ReactNode }) => (
    <div className="bg-white border border-subtle shadow-sm rounded-sm overflow-hidden">
      <div className="bg-gray-50/80 px-4 py-3 border-b border-subtle flex items-center justify-between h-[50px]">
        <div className="flex items-center gap-2.5">
          <div className="w-6 h-6 rounded-full bg-black text-white text-[10px] font-black flex items-center justify-center shadow-sm leading-none" />
          <Pulse className="h-3.5 w-32" />
        </div>
        <div className="h-px flex-1 bg-gradient-to-r from-transparent via-gray-200 to-transparent mx-4 hidden sm:block" />
      </div>
      <div className="p-4">{children}</div>
    </div>
  );

  return (
    <div className="min-h-screen flex flex-col w-full bg-surface text-xs italic-none">
      <main className="flex-1 w-full max-w-[1920px] mx-auto px-4 md:px-6 lg:px-8 py-4 md:py-6 lg:py-10 pt-2 md:pt-4">
        {/* Header: back link + centered title + gradient line */}
        <div className="flex flex-col items-center justify-center text-center gap-4 mb-12 relative">
          {/* <div className="lg:absolute left-0 top-1/2 lg:-translate-y-1/2 flex items-center gap-2 mb-4 lg:mb-0">
            <Pulse className="w-8 h-8 rounded-full border border-black !bg-transparent" />
            <Pulse className="hidden sm:block h-3 w-32" />
          </div> */}
          <div className="flex flex-col items-center gap-4">
            <Pulse className="h-7 md:h-8 w-44" />
            <div className="h-[2px] w-full max-w-[400px] bg-gradient-to-r from-transparent via-brand-yellow to-transparent" />
          </div>
        </div>

        {/* 12-col grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 md:gap-6 lg:gap-8 items-start">
          {/* Left column — 4 section cards */}
          <div className="lg:col-span-8 xl:col-span-9 space-y-6">
            {/* 1. Shipping Address — list of address cards */}
            <SectionCard>
              <div className="space-y-4">
                <Pulse className="h-11 w-full rounded-sm border border-subtle" />
                <div className="space-y-3 max-h-[460px] overflow-hidden">
                  {Array.from({ length: 3 }).map((_, i) => (
                    <div key={i} className="flex items-start gap-4 p-4 border border-subtle bg-white rounded-sm">
                      <Pulse className="w-5 h-5 rounded-full mt-1 flex-shrink-0" />
                      <div className="flex-1 min-w-0 space-y-2">
                        <Pulse className="h-4 w-48" />
                        <Pulse className="h-3 w-3/4" />
                        <Pulse className="h-3 w-1/2" />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </SectionCard>

            {/* 2. PO Number — two columns */}
            <SectionCard>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-start">
                <div className="space-y-1.5 w-full">
                  <Pulse className="h-11 w-full rounded-sm border border-subtle" />
                </div>
                <div className="space-y-1.5 w-full">
                  <Pulse className="h-11 w-full rounded-sm border border-subtle" />
                </div>
              </div>
            </SectionCard>

            {/* 3. Shipping Method — radio rows */}
            <SectionCard>
              <div className="space-y-3">
                {Array.from({ length: 2 }).map((_, i) => (
                  <div key={i} className="flex items-center gap-3 p-3 border border-subtle rounded-sm">
                    <Pulse className="h-4 w-4 rounded-full" />
                    <Pulse className="h-3 flex-1" />
                    <Pulse className="h-3 w-16" />
                  </div>
                ))}
              </div>
            </SectionCard>

            {/* 4. Payment Method — radio rows */}
            <SectionCard>
              <div className="space-y-3">
                {Array.from({ length: 2 }).map((_, i) => (
                  <div key={i} className="flex items-center gap-3 p-3 border border-subtle rounded-sm">
                    <Pulse className="h-4 w-4 rounded-full" />
                    <Pulse className="h-3 w-36" />
                  </div>
                ))}
              </div>
            </SectionCard>
          </div>

          {/* Right column — sticky Order Summary */}
          <div className="lg:col-span-4 space-y-6 lg:sticky lg:top-24 self-start">
            <div className="bg-white border border-subtle shadow-lg rounded-sm overflow-hidden">
              {/* Header: black check circle + title */}
              <div className="bg-gray-50 px-4 sm:px-6 py-3 sm:py-4 flex items-center gap-2 sm:gap-3 border-b border-subtle">
                <div className="w-5 h-5 rounded-full bg-black animate-pulse" />
                <Pulse className="h-3.5 w-32" />
              </div>
              {/* Item count + chevron row */}
              <div className="px-5 py-3 flex items-center justify-between border-b border-gray-100">
                <Pulse className="h-4 w-24" />
                <Pulse className="h-5 w-5 rounded" />
              </div>
              {/* Totals area (subtotal + VAT, as Magento's checkout summary) */}
              <div className="p-5 space-y-3">
                {Array.from({ length: 2 }).map((_, i) => (
                  <div key={i} className="flex justify-between items-center">
                    <Pulse className="h-3.5 w-24" />
                    <Pulse className="h-3.5 w-16" />
                  </div>
                ))}
                <div className="h-px bg-gray-100" />
                <div className="flex justify-between items-center">
                  <Pulse className="h-5 w-20" />
                  <Pulse className="h-5 w-24" />
                </div>
              </div>
            </div>
            {/* Comment box (separate, as Magento) */}
            <div className="bg-[#f2f2f2] p-5 rounded-sm">
              <Pulse className="h-[95px] w-full rounded-sm" />
            </div>
            {/* Place Order button */}
            <Pulse className="h-12 w-full rounded-sm" />
          </div>
        </div>
      </main>
    </div>
  );
}

// ─── Table Row Skeleton ───────────────────────────────────────────────────────
export function TableRowSkeleton({ cols = 5 }: { cols?: number }) {
  return (
    <tr className="border-b border-gray-100">
      {Array.from({ length: cols }).map((_, i) => (
        <td key={i} className="px-4 py-3">
          <Pulse className={`h-4 rounded ${i === 0 ? "w-24" : i === cols - 1 ? "w-16" : "w-full"}`} />
        </td>
      ))}
    </tr>
  );
}

// ─── Orders Table Skeleton ────────────────────────────────────────────────────
export function OrdersTableSkeleton({ rows = 8 }: { rows?: number }) {
  // Mirrors the real OrdersTable exactly: a 7-column desktop table (hidden on mobile, full amber
  // header, min-w-[900px]) PLUS a stacked card layout on mobile (md:hidden). Without the mobile
  // cards, small screens showed a wide scrolling table skeleton while the loaded page shows cards.
  return (
    <>
      {/* Desktop table (md+) */}
      <div className="hidden md:block overflow-x-auto">
        <table className="w-full text-body text-left border-collapse min-w-[900px] border border-[#ddd]">
          <thead>
            <tr className="text-black text-label uppercase font-bold tracking-widest">
              {Array.from({ length: 7 }).map((_, i) => (
                <th key={i} className="px-2 xl:px-4 py-2 border border-[#ddd]">
                  <Pulse className="h-3 w-16 rounded bg-black/10" />
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {Array.from({ length: rows }).map((_, r) => (
              <tr key={r} className="border-b border-gray-200">
                {Array.from({ length: 7 }).map((_, c) => (
                  <td
                    key={c}
                    className={`px-2 xl:px-4 py-1.5 ${c < 6 ? "border-r border-gray-200" : "text-center"}`}
                  >
                    <Pulse className={`h-3 w-full max-w-[90px] rounded ${c === 6 ? "mx-auto" : ""}`} />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Mobile cards (<md) */}
      <div className="md:hidden space-y-3">
        {Array.from({ length: Math.min(rows, 5) }).map((_, i) => (
          <div key={i} className="border border-gray-200 rounded-lg bg-white p-4 space-y-3">
            <div className="flex items-center justify-between">
              <Pulse className="h-3.5 w-20 rounded" />
              <Pulse className="h-3 w-16 rounded" />
            </div>
            <Pulse className="h-5 w-24 rounded-full" />
            <div className="flex justify-between"><Pulse className="h-3 w-16 rounded" /><Pulse className="h-3 w-20 rounded" /></div>
            <div className="flex justify-between"><Pulse className="h-3 w-16 rounded" /><Pulse className="h-3 w-24 rounded" /></div>
            <div className="flex items-center gap-3 pt-2 border-t border-gray-100">
              <Pulse className="h-3 w-20 rounded" />
              <Pulse className="h-3 w-16 rounded" />
            </div>
          </div>
        ))}
      </div>
    </>
  );
}

// ─── My Orders Skeleton ───────────────────────────────────────────────────────
export function MyOrdersSkeleton({ rows = 8 }: { rows?: number }) {
  return (
    <div className="flex-1 w-full px-4 md:px-6 lg:px-8 py-4 md:py-6 lg:py-5 bg-white">
      {/* Title row + export button */}
      <div className="flex flex-col sm:flex-row sm:items-center gap-4 mb-5">
        <Pulse className="h-7 md:h-8 w-40 md:w-48" />
        <Pulse className="w-full sm:w-36 h-9 rounded-sm border-2 border-brand-yellow" />
      </div>
      <FiltersBarSkeleton />
      {/* Orders table */}
      <OrdersTableSkeleton rows={rows} />
    </div>
  );
}

// ─── Filters bar skeleton (components/Filters.tsx) ──────────────────────────────
// Same box + fixed widths as the real bar: STATUS 200px, ORDER # 240px, Search/Reset.
export function FiltersBarSkeleton() {
  // Status, Order, Date From, Date To, Search/Reset — one row on wide screens, like components/Filters.tsx.
  const field = (w: string) => (
    <div className={`flex flex-col gap-1.5 w-full ${w} flex-shrink-0 2xl:w-auto 2xl:flex-1 2xl:min-w-0 2xl:flex-shrink`}>
      <Pulse className="h-3 w-28 rounded" />
      <Pulse className="h-[38px] w-full rounded-md" />
    </div>
  );
  return (
    <div className="bg-white p-3 md:p-4 rounded-md border border-gray-200 mb-4 w-full md:w-fit md:max-w-full 2xl:w-full">
      <div className="flex flex-col md:flex-row gap-3 md:gap-4 md:items-end flex-wrap 2xl:flex-nowrap">
        {field("md:w-[200px]")}
        {field("md:w-[240px]")}
        {field("md:w-[170px]")}
        {field("md:w-[170px]")}
        <div className="flex gap-2 w-full md:w-auto flex-shrink-0">
          <Pulse className="h-[38px] flex-1 md:flex-none md:w-[92px] rounded-md" />
          <Pulse className="h-[38px] flex-1 md:flex-none md:w-[84px] rounded-md" />
        </div>
      </div>
    </div>
  );
}

// ─── Quote Submitted Skeleton ────────────────────────────────
// /kleverquote/quote/success: title + underline, a centred card (tick, message, quote number, note, two buttons).
export function QuoteSuccessSkeleton() {
  return (
    <div className="min-h-[70vh] bg-[#FDFDFD] px-4 py-10 md:py-14">
      <div className="max-w-2xl mx-auto">
        <div className="mb-8 text-center">
          <div className="flex justify-center mb-2"><Pulse className="h-5 md:h-6 w-44" /></div>
          <div className="h-1 w-12 bg-brand-yellow mx-auto" />
        </div>
        <div className="bg-white border border-[#ddd] rounded-sm shadow-sm px-6 py-10 flex flex-col items-center">
          <Pulse className="h-11 w-11 rounded-full mb-5" />
          <Pulse className="h-5 w-72 max-w-full mb-4" />
          <Pulse className="h-4 w-56 mb-2" />
          <Pulse className="h-3 w-80 max-w-full mb-8" />
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 w-full">
            <Pulse className="h-[42px] w-full sm:w-48 rounded-sm" />
            <Pulse className="h-[42px] w-full sm:w-44 rounded-sm" />
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Quote Details Skeleton ──────────────────────────────────
// /kleverquote/quote/view/id/<id>, in the page's order: heading (title + badge + date), Remarks card,
// "Quote Information" (grey-header box), Items Quoted card (table + summary), Back button.
// Content only — the page / route wrapper supplies the sidebar and the side padding.
export function QuoteViewSkeleton() {
  return (
    <div>
      {/* Heading */}
      <div className="flex flex-col mb-8">
        <div className="flex flex-wrap items-center gap-3 md:gap-8">
          <Pulse className="h-7 md:h-8 w-72 max-w-full" />
          <Pulse className="h-7 w-44 rounded-full" />
        </div>
        <Pulse className="h-3.5 w-56 mt-2" />
      </div>

      {/* Remarks card */}
      <div className="bg-white rounded-md border border-subtle overflow-hidden mb-10 shadow-sm">
        <div className="border-b border-subtle px-3 md:px-6 bg-gray-50 flex">
          <div className="py-3 md:py-4 border-b-2 border-brand-yellow/50 -mb-px"><Pulse className="h-3.5 w-20" /></div>
        </div>
        <div className="p-4 md:p-6 space-y-4">
          <Pulse className="h-[84px] w-full rounded-md" />
          <Pulse className="h-3.5 w-64" />
          <Pulse className="h-8 w-[140px] rounded-sm" />
          <Pulse className="h-3 w-80 max-w-full" />
          <Pulse className="h-[42px] w-[190px] rounded-sm" />
        </div>
      </div>

      {/* Quote Information */}
      <div className="mb-10">
        <div className="border-b border-gray-300 pb-3 mb-6"><Pulse className="h-5 w-52" /></div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-8">
          <div className="bg-white border border-gray-300">
            <div className="bg-[#f2f2f2] px-5 py-3"><Pulse className="h-3.5 w-36" /></div>
            <div className="px-5 py-6 space-y-2 min-h-[120px]"><Pulse className="h-3 w-24" /><Pulse className="h-3 w-24" /><Pulse className="h-3 w-12" /></div>
          </div>
        </div>
      </div>

      {/* Items Quoted card */}
      <div className="bg-white rounded-md border border-subtle overflow-hidden mb-10 shadow-sm">
        <div className="border-b border-subtle px-3 md:px-6 bg-gray-50 flex">
          <div className="py-3 md:py-4 border-b-2 border-brand-yellow/50 -mb-px"><Pulse className="h-3.5 w-28" /></div>
        </div>
        <div className="hidden 2xl:flex bg-gray-50/50 border-b border-subtle px-3 py-4 gap-6 items-center">
          <Pulse className="h-3 w-40 flex-1" /><Pulse className="h-3 w-16" /><Pulse className="h-3 w-12" /><Pulse className="h-3 w-10" />
          <Pulse className="h-3 w-20" /><Pulse className="h-3 w-24" /><Pulse className="h-3 w-24" /><Pulse className="h-3 w-16" /><Pulse className="h-3 w-16" />
        </div>
        {Array.from({ length: 2 }).map((_, i) => (
          <div key={i} className={`px-3 py-5 flex flex-wrap 2xl:flex-nowrap gap-6 items-center border-b border-subtle ${i % 2 ? "bg-gray-50" : "bg-white"}`}>
            <Pulse className="h-3.5 w-48 2xl:flex-1" /><Pulse className="h-3.5 w-24" /><Pulse className="h-3.5 w-16" /><Pulse className="h-3.5 w-6" />
            <Pulse className="h-3.5 w-16" /><Pulse className="h-3.5 w-8" /><Pulse className="h-3.5 w-16" /><Pulse className="h-3.5 w-28" /><Pulse className="h-3.5 w-16" />
          </div>
        ))}
        <div className="flex justify-end p-4 md:p-8 bg-gray-50/30">
          <div className="w-full max-w-[340px] space-y-3">
            {Array.from({ length: 2 }).map((_, i) => (
              <div key={i} className="flex justify-end items-center gap-10"><Pulse className="h-2.5 w-24" /><Pulse className="h-3 w-[90px]" /></div>
            ))}
            <div className="flex justify-end items-center gap-10 pt-4 border-t border-gray-200"><Pulse className="h-4 w-24" /><Pulse className="h-4 w-[90px]" /></div>
          </div>
        </div>
      </div>

      <Pulse className="h-10 w-52 rounded-sm" />
    </div>
  );
}

// ─── Order Detail Skeleton ────────────────────────────────────────────────────
// Mirrors app/my-orders/[orderId]/page.tsx in its real order: the "Items Ordered" card (tab header,
// table, totals), then the order heading + status + date + the three action buttons, then
// "Order Information" (4 cards, 2 x 2), then "Order Attachments" (table).
export function OrderDetailSkeleton() {
  return (
    <div className="flex-1 w-full px-4 md:px-6 lg:px-8 py-4 md:py-6 lg:py-5 min-w-0 text-xs">
      {/* Items Ordered card */}
      <div className="bg-white rounded-md border border-subtle overflow-hidden mb-10 shadow-sm">
        <div className="border-b border-subtle px-3 md:px-6 bg-gray-50 flex">
          <div className="py-3 md:py-4 border-b-2 border-brand-yellow/50 -mb-px"><Pulse className="h-3.5 w-28 rounded" /></div>
        </div>
        {/* Desktop table */}
        <div className="hidden lg:block overflow-x-auto">
          <table className="w-full text-left min-w-[500px]">
            <thead className="bg-gray-50/50 border-b border-subtle">
              <tr>
                <th className="px-3 md:px-6 py-3 md:py-4"><Pulse className="h-3 w-28 rounded" /></th>
                <th className="px-3 md:px-6 py-3 md:py-4 text-center"><Pulse className="h-3 w-10 mx-auto rounded" /></th>
                <th className="px-3 md:px-6 py-3 md:py-4 text-center"><Pulse className="h-3 w-12 mx-auto rounded" /></th>
                <th className="px-3 md:px-6 py-3 md:py-4 text-center"><Pulse className="h-3 w-8 mx-auto rounded" /></th>
                <th className="px-3 md:px-6 py-3 md:py-4 text-right"><Pulse className="h-3 w-24 ml-auto rounded" /></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-subtle">
              {Array.from({ length: 3 }).map((_, idx) => (
                <tr key={idx} className={idx % 2 !== 0 ? "bg-gray-50" : "bg-white"}>
                  <td className="px-3 md:px-6 py-3 md:py-5"><Pulse className="h-3 w-56 rounded" /></td>
                  <td className="px-3 md:px-6 py-3 md:py-5 text-center"><Pulse className="h-3 w-24 mx-auto rounded" /></td>
                  <td className="px-3 md:px-6 py-3 md:py-5 text-center"><Pulse className="h-3 w-16 mx-auto rounded" /></td>
                  <td className="px-3 md:px-6 py-3 md:py-5 text-center"><Pulse className="h-3 w-14 mx-auto rounded" /></td>
                  <td className="px-3 md:px-6 py-3 md:py-5 text-right"><Pulse className="h-3 w-20 ml-auto rounded" /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {/* Mobile cards */}
        <div className="lg:hidden divide-y divide-subtle">
          {Array.from({ length: 3 }).map((_, idx) => (
            <div key={idx} className={`p-4 space-y-3 ${idx % 2 !== 0 ? "bg-gray-50" : "bg-white"}`}>
              <Pulse className="h-4 w-3/4 rounded" />
              <Pulse className="h-3 w-1/3 rounded" />
              <div className="flex justify-between items-center"><Pulse className="h-3 w-16 rounded" /><Pulse className="h-3 w-12 rounded" /></div>
              <div className="flex justify-between items-center pt-2 border-t border-gray-100"><Pulse className="h-3.5 w-16 rounded" /><Pulse className="h-3.5 w-20 rounded" /></div>
            </div>
          ))}
        </div>
        {/* Totals: item(s) total, VAT, grand total, total qty */}
        <div className="flex justify-end p-4 md:p-8 bg-gray-50/30 border-t border-subtle">
          <div className="w-full max-w-[340px] space-y-3">
            {Array.from({ length: 2 }).map((_, i) => (
              <div key={i} className="flex justify-between items-center"><Pulse className="h-3.5 w-24 rounded" /><Pulse className="h-3.5 w-20 rounded" /></div>
            ))}
            <div className="h-px bg-gray-200 my-2" />
            <div className="flex justify-between items-center"><Pulse className="h-4 w-28 rounded" /><Pulse className="h-4 w-24 rounded" /></div>
            <div className="flex justify-between items-center pt-2"><Pulse className="h-3.5 w-20 rounded" /><Pulse className="h-3.5 w-6 rounded" /></div>
          </div>
        </div>
      </div>

      {/* Order heading, status, date + Reorder / Cancel / Print */}
      <div className="flex flex-col mb-10">
        <div className="flex flex-col mb-6">
          <div className="flex flex-wrap items-center gap-3 md:gap-8">
            <Pulse className="h-8 w-64 rounded bg-black/10" />
            <Pulse className="h-8 w-24 rounded-sm" />
          </div>
          <Pulse className="mt-2 h-3.5 w-28 rounded" />
        </div>
        <div className="flex flex-col sm:flex-row justify-between items-stretch sm:items-center gap-3 w-full">
          <Pulse className="h-10 w-full sm:w-32 rounded-sm" />
          <Pulse className="h-10 w-full sm:w-40 rounded-sm" />
          <Pulse className="h-10 w-full sm:w-36 rounded-sm" />
        </div>
      </div>

      {/* Order Information: 4 cards */}
      <div className="mb-10">
        <div className="border-b border-gray-300 pb-3 mb-6"><Pulse className="h-6 w-48 rounded" /></div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-8">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="bg-white border border-subtle overflow-hidden">
              <div className="bg-[#f5f5f5] px-5 py-3.5"><Pulse className="h-3.5 w-36 rounded" /></div>
              <div className="p-4 md:p-6 space-y-2 min-h-[160px]">
                <Pulse className="h-3.5 w-40 rounded" />
                <Pulse className="h-3 w-24 rounded" />
                <Pulse className="h-3 w-32 rounded" />
                <Pulse className="h-3 w-28 rounded" />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Order Attachments */}
      <div className="mb-12">
        <div className="border-b border-gray-300 pb-3 mb-6"><Pulse className="h-6 w-52 rounded" /></div>
        <div className="lg:hidden bg-white border border-gray-200 rounded-lg p-4 space-y-3">
          {[0,1,2,3,4].map((i) => (<div key={i} className="flex justify-between gap-4"><Pulse className="h-3 w-24 rounded" /><Pulse className="h-3 w-20 rounded" /></div>))}
        </div>
        <div className="hidden lg:block bg-white overflow-x-auto">
          <table className="w-full text-xs border-collapse">
            <thead>
              <tr className="h-[50px]">
                {["w-16", "w-20", "w-16", "w-16", "w-12"].map((w, i) => (
                  <th key={i} className="border border-gray-200 px-3 md:px-6 py-3 text-center"><Pulse className={`h-3.5 mx-auto rounded ${w}`} /></th>
                ))}
              </tr>
            </thead>
          </table>
        </div>
      </div>
    </div>
  );
}


export function DashboardSkeleton() {
  // Mirror the real /customer/dashboard default (non-compare) view: full-width compare bar,
  // two full-width 3-card stat grids, and a full-width 2-col bottom-filter grid. Cards use
  // gray-50 headers + #ddd borders.
  return (
    <div className="flex-1 px-4 md:px-6 lg:px-8 py-4 md:py-6 lg:py-5 bg-surface min-h-0 font-rubik">
      <div className="w-full space-y-12">
        {/* Title */}
        <div className="flex items-center gap-4 mb-5">
          <Pulse className="h-7 w-40" />
        </div>

        {/* Compare section — full width */}
        <section className="bg-white w-full xl:w-[475px] border border-subtle rounded-sm mb-6 overflow-hidden">
          <div className="bg-gray-50/80 px-4 py-3 border-b border-subtle flex items-center gap-4">
            <div className="flex items-center gap-3">
              <Pulse className="h-[18px] w-[18px] rounded-sm" />
              <Pulse className="h-3.5 w-24" />
            </div>
          </div>
          <div className="p-3 md:p-4 flex flex-col md:flex-row items-center justify-between gap-3 md:gap-12">
            <Pulse className="flex-1 h-11 w-full rounded-sm" />
            <Pulse className="h-5 w-10 shrink-0" />
            <Pulse className="flex-1 h-11 w-full rounded-sm" />
          </div>
        </section>

        {/* Summary Sections wrapper */}
        <div className="space-y-3">
          {/* TOTAL ORDER QTY (text-4xl) + TOTAL ORDER VALUE (text-2xl) — each a full-width 3-card grid */}
          {Array.from({ length: 2 }).map((_, sectionIdx) => {
            const valueHeight = "h-5 w-16";
            return (
              <section key={sectionIdx}>
                <Pulse className="h-5 w-48 mb-1.5 md:mb-3" />
                <hr className="border-[#ddd] mb-3 md:mb-6" />
                <div className="w-full xl:w-3/4 grid grid-cols-1 md:grid-cols-3 gap-3 md:gap-6">
                  {Array.from({ length: 3 }).map((_, i) => (
                    <div key={i} className="bg-white border border-[#ddd] rounded-sm overflow-hidden group">
                      <div className="bg-gray-50 p-3 border-b border-[#ddd]">
                        <Pulse className="h-10 w-full rounded-sm" />
                      </div>
                      <div className="py-3 px-4 flex justify-center">
                        <Pulse className={valueHeight} />
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            );
          })}

          {/* Bottom boxes (Product Group, Tyre Size) — same 3-column grid and box size as the rows above */}
          <section className="w-full xl:w-3/4 grid grid-cols-1 md:grid-cols-3 gap-3 md:gap-6 pt-4">
            {Array.from({ length: 2 }).map((_, i) => (
              <div key={i} className="flex flex-col gap-4 min-w-0">
                <Pulse className="h-3.5 w-32" />
                <div className="bg-white border border-[#ddd] rounded-sm overflow-hidden group">
                  <div className="bg-gray-50 p-3 border-b border-[#ddd]">
                    <Pulse className="h-10 w-full rounded-sm" />
                  </div>
                  <div className="py-3 px-4 flex justify-center">
                    <Pulse className="h-5 w-16" />
                  </div>
                </div>
              </div>
            ))}
          </section>
        </div>
      </div>
    </div>
  );
}

// ─── Search Results Skeleton ──────────────────────────────────────────────────
export function SearchResultsSkeleton({ count = 4 }: { count?: number }) {
  return (
    <div className="space-y-1">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="flex items-center gap-3 px-3 py-2">
          <Pulse className="h-10 w-10 flex-shrink-0 rounded-md" />
          <div className="flex-1 space-y-1.5">
            <Pulse className="h-3.5 w-3/4 rounded" />
            <Pulse className="h-3 w-1/3 rounded" />
          </div>
          <Pulse className="h-4 w-14 rounded" />
        </div>
      ))}
    </div>
  );
}

// ─── Wishlist / Favorites Skeleton ────────────────────────────────────────────
export function WishlistSkeleton({ count = 6 }: { count?: number }) {
  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
      {Array.from({ length: count }).map((_, i) => (
        <ProductCardSkeleton key={i} />
      ))}
    </div>
  );
}

// ─── Favourite Products Skeleton ──────────────────────────────────────────────
/** Favourite Products with no items — title + Magento's warning box, same size as the real one. */
export function FavouriteProductsEmptySkeleton({ withTitle = true }: { withTitle?: boolean }) {
  return (
    <div className={withTitle ? "flex-1 w-full px-4 md:px-6 lg:px-8 py-4 md:py-6 lg:py-5 bg-white min-w-0 font-rubik" : ""}>
      {withTitle && (
        <div className="mb-5">
          <Pulse className="h-6 md:h-7 w-56" />
        </div>
      )}
      <div className="flex items-center gap-3 bg-gray-100 px-4 py-3 rounded-sm animate-pulse">
        <Pulse className="w-5 h-5 shrink-0" />
        <Pulse className="h-4 w-full max-w-[22rem]" />
      </div>
    </div>
  );
}

export function FavouriteProductsSkeleton({ count = 10 }: { count?: number }) {
  // Autoono (lubricants): Brand, Name, Image, Stock, Price, Action.
  const isAutoono = isAutoonoStore(useStoreCode());
  const widths = isAutoono
    ? ["12%", "38%", "10%", "14%", "16%", "110px"]
    : ["8%", "13%", "13%", "6%", "7%", "7%", "9%", "9%", "10%", "110px"];
  return (
    <div className="flex-1 w-full px-4 md:px-6 lg:px-8 py-4 md:py-6 lg:py-5 bg-white min-w-0 font-rubik">
      {/* Title */}
      <div className="mb-5">
        <Pulse className="h-6 md:h-7 w-56" />
      </div>

      {/* Mobile card grid (md:hidden) */}
      <div className="md:hidden grid grid-cols-1 sm:grid-cols-2 gap-3">
        {Array.from({ length: count }).map((_, i) => (
          <div key={i} className="bg-white rounded-xl border border-gray-200 shadow-sm p-3 flex flex-col gap-2">
            <div className="flex gap-3">
              <div className="flex-1 min-w-0 space-y-1.5">
                <Pulse className="h-2.5 w-16" />
                <Pulse className="h-3 w-32" />
                <div className="flex items-center gap-1.5">
                  <Pulse className="h-3 w-20" />
                  <Pulse className="h-4 w-4 rounded-full" />
                  <Pulse className="h-2.5 w-12" />
                </div>
                <div className="flex items-center gap-1.5">
                  <Pulse className="h-2 w-2 rounded-full" />
                  <Pulse className="h-2.5 w-16" />
                </div>
              </div>
              <Pulse className="w-14 h-14 flex-shrink-0 rounded-lg" />
            </div>
            <div className="flex items-center justify-between border-t border-gray-100 pt-2.5 mt-1 gap-2">
              <Pulse className="h-3.5 w-16" />
              <div className="flex items-center gap-1 flex-shrink-0">
                <Pulse className="h-9 w-12 rounded-lg" />
                <Pulse className="h-9 w-9 rounded-lg" />
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Table (md+) — 10 columns: Brand, Size, Pattern, Year, Origin, Image, Offer, Stock, Price, Action */}
      <div className="hidden md:flex flex-col bg-white rounded-sm shadow-sm border border-subtle overflow-hidden">
        <div className="flex-1 overflow-x-auto">
          <table className="w-full border-collapse table-fixed min-w-[900px]">
            <colgroup>
              {widths.map((w, i) => (
                <col key={i} style={{ width: w }} />
              ))}
            </colgroup>
            <thead>
              <tr className="bg-gray-50/80 h-[48px] border-b border-[#ddd]">
                {Array.from({ length: widths.length }).map((_, i) => (
                  <th key={i} className="px-2 md:px-3 text-center">
                    <Pulse className="h-3 w-10 mx-auto" />
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {Array.from({ length: count }).map((_, i) => (
                <tr key={i} className="h-[52px]">
                  {/* 1. BRAND */}
                  <td className="px-2 md:px-3 text-center">
                    <Pulse className="h-3.5 w-12 mx-auto" />
                  </td>
                  {isAutoono ? (
                    /* 2. NAME */
                    <td className="px-2 md:px-3 text-center">
                      <Pulse className="h-3.5 w-3/4 mx-auto" />
                    </td>
                  ) : (<>
                  {/* 2. SIZE */}
                  <td className="px-2 md:px-3 text-center">
                    <Pulse className="h-3 w-16 mx-auto" />
                  </td>
                  {/* 3. PATTERN */}
                  <td className="px-2 md:px-3 text-center">
                    <Pulse className="h-3.5 w-20 mx-auto" />
                  </td>
                  {/* 4. YEAR */}
                  <td className="px-2 md:px-3 text-center">
                    <Pulse className="h-3 w-8 mx-auto" />
                  </td>
                  {/* 5. ORIGIN */}
                  <td className="px-2 md:px-3 text-center">
                    <Pulse className="h-3 w-10 mx-auto" />
                  </td>
                  </>)}
                  {/* 6. IMAGE */}
                  <td className="px-2 md:px-3 text-center">
                    <Pulse className="w-12 h-12 mx-auto rounded border border-gray-100 shadow-sm" />
                  </td>
                  {/* 7. OFFER */}
                  {!isAutoono && <td className="px-2 md:px-3 text-center">
                    <Pulse className="h-3 w-10 mx-auto" />
                  </td>}
                  {/* 8. STOCK */}
                  <td className="px-2 md:px-3 text-center">
                    <div className="flex flex-col items-center justify-center gap-1.5">
                      <Pulse className="w-3.5 h-3.5 rounded-full" />
                      <Pulse className="h-2.5 w-10" />
                    </div>
                  </td>
                  {/* 9. PRICE */}
                  <td className="px-2 md:px-3 text-center">
                    <Pulse className="h-3.5 w-14 mx-auto" />
                  </td>
                  {/* 10. ACTION */}
                  <td className="px-2 md:px-3 text-center">
                    <div className="flex items-center justify-center gap-1.5">
                      <Pulse className="w-10 h-9 rounded-sm" />
                      <Pulse className="w-8 h-8 rounded-sm" />
                      <Pulse className="w-8 h-8 rounded-sm" />
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Pagination — mirrors <Pagination/>: page-size selector (left) · "Show Items X - Y of Z" (right).
          The round page buttons (center) only appear with more than 10 records, so they are not drawn here. */}
      <div className="mt-0 w-full">
        <div className="w-full flex flex-col md:flex-row items-center justify-between py-3 md:py-4 px-1 gap-6 mt-4 border-t border-gray-100">
          <div className="md:w-[180px] flex justify-center md:justify-start order-1">
            <Pulse className="h-9 w-[120px] rounded" />
          </div>
          <div className="order-2" />
          <div className="md:w-[220px] flex justify-center md:justify-end order-3">
            <Pulse className="h-3.5 w-40 rounded" />
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Notifications Skeleton ───────────────────────────────────────────────────
export function NotificationsSkeleton({ count = 15 }: { count?: number }) {
  // Content-only (heading + bordered container with the 4-col table / mobile cards / gray
  // pagination panel). NO outer padding — the single caller wraps it in the real page's
  // <main px-4 md:px-6 lg:px-8> inside <div md:py-7>, so the route-level fallback, the
  // page's initial-load skeleton, and the loaded page all share one identical wrapper.
  // Default count = the page's default pageSize (15) so the skeleton fills the full page and
  // the row count matches the first page of data → no vertical jump when data arrives.
  return (
    <div className="w-full">
      {/* Title */}
      <Pulse className="h-7 md:h-8 w-48 rounded mb-5" />

      <div className="border border-[#ddd] rounded-sm overflow-hidden bg-white">
        {/* Desktop table */}
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-left border-collapse table-fixed min-w-[700px]">
            <thead>
              <tr className="bg-brand-yellow text-on-brand text-label uppercase font-bold tracking-widest h-10">
                <th className="px-3 sm:px-4 py-2 border border-[#ddd] text-center w-[15%] min-w-[105px]"><Pulse className="h-3 w-16 mx-auto rounded" /></th>
                <th className="px-3 sm:px-4 py-2 border border-[#ddd] text-center w-[20%] min-w-[130px]"><Pulse className="h-3 w-16 mx-auto rounded" /></th>
                <th className="px-3 sm:px-4 py-2 border border-[#ddd] text-center w-[41%] min-w-[200px]"><Pulse className="h-3 w-24 mx-auto rounded" /></th>
                <th className="px-2 sm:px-3 py-2 border border-[#ddd] text-center w-[24%] min-w-[160px]"><Pulse className="h-3 w-16 mx-auto rounded" /></th>
              </tr>
            </thead>
            <tbody className="bg-white">
              {Array.from({ length: count }).map((_, i) => (
                <tr key={i} className="border-b border-[#ddd] last:border-0">
                  <td className="px-3 sm:px-4 py-1.5 border-r border-[#ddd]"><Pulse className="h-3 w-28 mx-auto rounded" /></td>
                  <td className="px-3 sm:px-4 py-1.5 border-r border-[#ddd]"><Pulse className="h-3 w-32 mx-auto rounded" /></td>
                  <td className="px-3 sm:px-4 py-1.5 border-r border-[#ddd]"><Pulse className="h-3 w-full rounded" /></td>
                  <td className="px-2 sm:px-3 py-1.5"><Pulse className="h-3 w-20 mx-auto rounded" /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Mobile cards */}
        <div className="md:hidden">
          {Array.from({ length: Math.min(count, 4) }).map((_, i) => (
            <div key={i} className="py-2.5 px-3.5 border-b border-[#ddd] last:border-0 bg-white">
              <div className="flex items-start justify-between gap-2 mb-1">
                <Pulse className="h-3.5 w-32 rounded" />
                <Pulse className="h-3 w-16 rounded flex-shrink-0" />
              </div>
              <Pulse className="h-3 w-full rounded mb-1" />
              <Pulse className="h-3 w-2/3 rounded mb-1.5" />
              <div className="flex items-center gap-3">
                <Pulse className="h-3 w-20 rounded" />
                <Pulse className="h-3 w-14 rounded" />
              </div>
            </div>
          ))}
        </div>

        {/* Pagination panel — matches the real footer: "SHOW [15] PER PAGE" (left) · item count (right).
            The page buttons only exist with more than 10 notifications, so they are not drawn here. */}
        <div className="bg-white py-2 px-4 flex flex-col md:flex-row items-center justify-between gap-4 text-black border-t border-[#ddd]">
          <div className="flex items-center gap-2 md:gap-3 order-1 md:w-[220px]">
            <Pulse className="h-3 w-9 rounded-sm" />
            <Pulse className="h-10 w-[84px] rounded-sm" />
            <Pulse className="h-3 w-16 rounded-sm" />
          </div>
          <div className="order-2" />
          <div className="order-3 md:w-[220px] flex justify-center md:justify-end">
            <Pulse className="h-4 w-44 rounded-sm" />
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Form Skeleton ────────────────────────────────────────────────────────────
export function FormSkeleton({ fields = 5 }: { fields?: number }) {
  return (
    <div className="space-y-4">
      {Array.from({ length: fields }).map((_, i) => (
        <div key={i} className="space-y-1.5">
          <Pulse className="h-4 w-28 rounded" />
          <Pulse className="h-10 w-full rounded-sm" />
        </div>
      ))}
      <Pulse className="h-11 w-36 rounded-sm mt-2" />
    </div>
  );
}

// ─── Credit Limit Skeleton ────────────────────────────────────────────────────
export function CreditLimitSkeleton() {
  return (
    <div className="space-y-3 p-4">
      <Pulse className="h-4 w-32 rounded" />
      <Pulse className="h-2 w-full rounded-full" />
      <div className="flex justify-between">
        <Pulse className="h-3 w-20 rounded" />
        <Pulse className="h-3 w-20 rounded" />
      </div>
    </div>
  );
}

// ─── Forecast Skeleton ────────────────────────────────────────────────────────
export function ForecastSkeleton({ rows = 6 }: { rows?: number }) {
  return (
    <div className="flex-1 w-full px-4 md:px-6 lg:px-8 py-4 md:py-6 lg:py-5 bg-surface min-h-screen">
      {/* Header: title + refresh button */}
      <div className="flex justify-between items-center mb-5">
        <Pulse className="h-7 md:h-8 w-40" />
        <Pulse className="h-9 w-28 rounded-sm border border-[#ddd]" />
      </div>

      {/* "Upload Forecast" section h2 */}
      <Pulse className="h-4 md:h-5 w-44 mb-1.5 md:mb-3" />

      {/* Upload card */}
      <div className="bg-white border border-[#ddd] rounded-sm mb-6 overflow-hidden">
        {/* Dashed drop zone */}
        <div className="p-3 md:p-4">
          <div className="border border-dashed border-[#ccc] rounded-sm bg-[#fcfcfc] px-4 py-4 md:py-6 flex flex-col items-center gap-3 md:gap-4">
            <div className="flex flex-col sm:flex-row items-center gap-3">
              <Pulse className="h-4 md:h-5 w-36" />
              <Pulse className="h-8 w-28 rounded-sm border border-[#ddd]" />
            </div>
            <Pulse className="h-3 md:h-4 w-72" />
          </div>
        </div>
        {/* Submit button row */}
        <div className="bg-white px-3 md:px-4 pb-3 md:pb-4 flex justify-center md:justify-end">
          <Pulse className="w-full sm:w-44 h-10 rounded-sm" />
        </div>
      </div>

      {/* Desktop and Mobile Table Header & List Skeleton */}
      <div className="overflow-x-auto border border-[#ddd] rounded-sm">
        <table className="w-full text-body text-left border-collapse">
          <thead>
            <tr className="bg-brand-yellow/30 h-10">
              <th className="px-4 py-2 border border-[#ddd]"><Pulse className="h-3.5 w-24" /></th>
              <th className="px-4 py-2 border border-[#ddd] w-[150px] sm:w-[200px]"><Pulse className="h-3.5 w-28 mx-auto" /></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200 bg-white">
            {Array.from({ length: rows }).map((_, i) => (
              <tr key={i}>
                <td className="px-4 py-1.5 border-r border-gray-200">
                  <Pulse className="h-4 w-48 sm:w-56" />
                </td>
                <td className="px-4 py-1.5 flex justify-center">
                  <Pulse className="h-4 w-28" />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Pagination Skeleton */}
      <div className="bg-surface-muted mt-5 py-3 px-4 flex flex-col sm:flex-row justify-between items-center gap-3 border border-[#ddd] rounded-sm">
        <Pulse className="h-4 w-48" />
        <Pulse className="h-8 w-60 rounded-sm" />
      </div>
    </div>
  );
}

// ─── Statement Skeleton ───────────────────────────────────────────────────────
export function StatementSkeleton() {
  return (
    <div className="flex-1 w-full px-4 md:px-6 lg:px-8 py-4 md:py-6 lg:py-5">
      {/* Title */}
      <Pulse className="h-7 md:h-8 w-40 mb-6 md:mb-10" />

      {/* Form card */}
      <div className="max-w-[700px] bg-white border border-gray-200 rounded-sm shadow-sm overflow-hidden">
        {/* Card header strip */}
        <div className="bg-surface-muted px-6 py-3 border-b border-gray-200">
          <Pulse className="h-5 w-44" />
        </div>
        {/* Card body */}
        <div className="p-4 md:p-8">
          {/* Date inputs (2 columns) */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-8 mb-4 md:mb-8">
            <div className="space-y-2">
              <Pulse className="h-4 w-24" />
              <Pulse className="w-full h-[45px] border border-gray-200 rounded-sm" />
            </div>
            <div className="space-y-2">
              <Pulse className="h-4 w-24" />
              <Pulse className="w-full h-[45px] border border-gray-200 rounded-sm" />
            </div>
          </div>
          {/* Statement type dropdown */}
          <div className="mb-6 md:mb-10 space-y-2">
            <Pulse className="h-4 w-16" />
            <Pulse className="w-full h-[45px] border border-gray-200 rounded-sm" />
          </div>
          {/* Download button */}
          <Pulse className="w-full sm:w-48 h-12 rounded-sm" />
        </div>
      </div>
    </div>
  );
}

// ─── Quick Order Skeleton ─────────────────────────────────────────────────────
// Mirrors /quick-order 1:1 — bg-white pb-32, max-w-[1400px] px-4 lg:px-14,
// top header (title + 2 black buttons), instant-search bar, order table with
// sticky thead + 5 columns (items 45% / SKU / qty / total / action) + summary
// bar with grand-total + 2 buttons, then yellow-bordered "Add Multiple" h2 +
// 2-col boxes (SKU textarea + CSV upload) and a Clear-All button.
export function QuickOrderSkeleton() {
  return (
    <div className="min-h-screen bg-white pb-32">
      <div className="max-w-[1400px] mx-auto px-4 lg:px-14">

        {/* Top header — title + 2 buttons */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-6 md:mb-10 gap-4 md:gap-6">
          <Pulse className="h-7 sm:h-8 md:h-10 w-44 md:w-56" />
          <div className="flex gap-3 md:gap-4 w-full sm:w-auto">
            <Pulse className="flex-1 sm:flex-none h-[38px] md:h-[40px] w-full sm:w-32 rounded-sm" />
            <Pulse className="flex-1 sm:flex-none h-[38px] md:h-[40px] w-full sm:w-32 rounded-sm" />
          </div>
        </div>

        {/* Instant search bar */}
        <div className="mb-8 md:mb-14">
          <Pulse className="w-full h-12 md:h-14 rounded-sm border border-gray-100 shadow-[0_2px_12px_rgba(0,0,0,0.04)]" />
        </div>

        {/* Order Table */}
        <div className="bg-white border border-gray-100 rounded-sm shadow-[0_2px_15px_rgba(0,0,0,0.03)] overflow-hidden mb-20 flex flex-col">
          {/* Desktop table — 5 cols: items (45%) · skus · qty · total · action */}
          <div className="hidden md:block max-h-[600px] overflow-y-auto border-b border-gray-50">
            <table className="w-full border-collapse">
              <colgroup>
                <col style={{ width: "45%" }} />
                <col /><col /><col /><col />
              </colgroup>
              <thead className="sticky top-0 z-20 bg-white">
                <tr className="border-b-2 border-gray-50 bg-white">
                  <th className="px-6 lg:px-8 py-4 ltr:text-left rtl:text-right"><Pulse className="h-3 w-16" /></th>
                  <th className="px-4 lg:px-6 py-4 text-center"><Pulse className="h-3 w-12 mx-auto" /></th>
                  <th className="px-4 lg:px-6 py-4 text-center"><Pulse className="h-3 w-10 mx-auto" /></th>
                  <th className="px-6 lg:px-8 py-4 ltr:text-right rtl:text-left"><Pulse className="h-3 w-20 ml-auto" /></th>
                  <th className="px-4 lg:px-6 py-4 text-center"><Pulse className="h-3 w-14 mx-auto" /></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {Array.from({ length: 4 }).map((_, i) => (
                  <tr key={i}>
                    <td className="px-6 lg:px-8 py-4">
                      <div className="flex items-center gap-4">
                        <div className="w-10 h-10 bg-white border border-gray-50 rounded flex items-center justify-center flex-shrink-0">
                          <Pulse className="w-7 h-7" />
                        </div>
                        <div className="space-y-1.5 flex-1 min-w-0">
                          <Pulse className="h-3.5 w-32" />
                          <Pulse className="h-2.5 w-48 max-w-full" />
                        </div>
                      </div>
                    </td>
                    <td className="px-4 lg:px-6 py-4"><Pulse className="h-3 w-20 mx-auto" /></td>
                    <td className="px-4 lg:px-6 py-4"><Pulse className="w-14 h-10 mx-auto rounded-sm border border-gray-100" /></td>
                    <td className="px-6 lg:px-8 py-4"><Pulse className="h-3.5 w-20 ml-auto" /></td>
                    <td className="px-4 lg:px-6 py-4"><Pulse className="w-10 h-10 mx-auto rounded-full" /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile cards */}
          <div className="md:hidden">
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="border-b border-gray-50 p-4">
                <div className="flex items-start gap-3">
                  <div className="w-12 h-12 bg-white border border-gray-50 rounded flex items-center justify-center flex-shrink-0">
                    <Pulse className="w-9 h-9" />
                  </div>
                  <div className="flex-1 space-y-1.5 min-w-0">
                    <Pulse className="h-3 w-24" />
                    <Pulse className="h-3 w-40 max-w-full" />
                    <div className="flex items-center justify-between mt-3">
                      <Pulse className="w-14 h-8 rounded-sm" />
                      <Pulse className="h-3.5 w-16" />
                    </div>
                  </div>
                  <Pulse className="w-10 h-10 rounded-full flex-shrink-0" />
                </div>
              </div>
            ))}
          </div>

          {/* Summary bar — grand total + 2 buttons */}
          <div className="px-4 md:px-8 py-4 md:py-6 bg-white border-t border-gray-100 flex flex-col md:flex-row justify-between items-center gap-4 md:gap-6">
            <div className="flex items-center gap-3 md:gap-4 w-full md:w-auto justify-between md:justify-start">
              <Pulse className="h-2.5 w-24" />
              <Pulse className="h-6 md:h-7 w-28 md:w-32" />
            </div>
            <div className="flex items-center gap-3 md:gap-4 w-full md:w-auto">
              <Pulse className="flex-1 md:flex-none h-[44px] md:h-[48px] w-full md:w-40 rounded-sm border-2 border-gray-200" />
              <Pulse className="flex-1 md:flex-none h-[44px] md:h-[48px] w-full md:w-40 rounded-sm" />
            </div>
          </div>
        </div>

        {/* "Add Multiple Products" section h2 — yellow-400 left border */}
        <div className="mb-6 md:mb-10 border-l-[6px] border-brand-yellow pl-4 md:pl-6">
          <Pulse className="h-6 md:h-8 w-64 md:w-80" />
        </div>

        {/* 2-col boxes: SKU textarea + file upload */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 md:gap-10 mb-12 md:mb-20">
          {/* SKU textarea box */}
          <div className="bg-white border border-gray-100 rounded-sm shadow-[0_4px_25px_rgba(0,0,0,0.03)] p-5 md:p-10 flex flex-col">
            <div className="flex items-center gap-3 mb-6">
              <Pulse className="h-[18px] w-[18px]" />
              <Pulse className="h-4 w-36" />
            </div>
            <Pulse className="w-full h-48 mb-6 rounded-sm border border-gray-100 bg-gray-50/30" />
            <div className="flex flex-col sm:flex-row justify-between items-center gap-6 mt-auto">
              <Pulse className="h-7 w-44 rounded-full" />
              <Pulse className="w-full sm:w-40 h-[40px] rounded-sm" />
            </div>
          </div>

          {/* CSV upload box */}
          <div className="bg-white border border-gray-100 rounded-sm shadow-[0_4px_25px_rgba(0,0,0,0.03)] p-5 md:p-10 flex flex-col">
            <div className="flex items-center gap-3 mb-6">
              <Pulse className="h-[18px] w-[18px]" />
              <Pulse className="h-4 w-36" />
            </div>
            <div className="flex-1 mb-8">
              <Pulse className="w-full h-[132px] rounded-sm border-2 border-dashed border-gray-100 bg-gray-50/30" />
            </div>
            <div className="flex flex-col sm:flex-row justify-between items-center gap-6">
              <Pulse className="h-3.5 w-40" />
              <Pulse className="w-full sm:w-40 h-[40px] rounded-sm" />
            </div>
          </div>
        </div>

        {/* Clear all button — circle X icon + label */}
        <div className="flex justify-center md:justify-end mb-12 md:mb-20">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 border-2 border-black rounded-full flex items-center justify-center">
              <Pulse className="w-5 h-5 rounded" />
            </div>
            <Pulse className="h-3.5 w-20" />
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Order Attachments Skeleton ───────────────────────────────────────────────
// Table-only attachments skeleton (desktop 6-col table + mobile cards). Used both inside the
// full-page OrderAttachmentsSkeleton AND directly in the page's table slot (where the real
// heading/search/filters already render) — so the two never duplicate that chrome.
// Matches the real table: 6 cols, gray-50 header (NOT amber), #ebebeb borders, h-[50px]
// header row, px-6 py-4 cells, alternating row bg, overflow-x-auto, full width.
export function OrderAttachmentsTableSkeleton({ rows = 6 }: { rows?: number }) {
  return (
    <>
      {/* Desktop table */}
      <div className="hidden lg:block overflow-x-auto w-full">
        <table className="w-full border-collapse min-w-[640px] border border-[#ddd] bg-white">
          <thead>
            <tr className="bg-brand-yellow text-label uppercase font-bold tracking-widest text-on-brand">
              {["w-16", "w-32", "w-20", "w-24", "w-20", "w-20"].map((w, i) => (
                <th key={i} className={`px-3 py-2 border border-[#ddd] ${i === 1 ? "ltr:text-left rtl:text-right" : "text-center whitespace-nowrap"}`}>
                  <Pulse className={`h-3 ${w} ${i === 0 || i === 2 ? "mx-auto" : ""}`} />
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {Array.from({ length: rows }).map((_, r) => (
              <tr key={r} className={`${r % 2 === 0 ? "bg-white" : "bg-gray-50"} border-b border-gray-200`}>
                {["w-16", "w-40", "w-20", "w-24", "w-20", "w-16"].map((w, c) => (
                  <td
                    key={c}
                    className={`px-3 py-2 border-r border-gray-200 ${c === 1 ? "" : "text-center"}`}
                  >
                    <Pulse className={`${c === 5 ? "h-6 rounded-sm" : "h-3"} ${w} ${c === 1 ? "" : "mx-auto"}`} />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Mobile cards */}
      <div className="lg:hidden space-y-3">
        {Array.from({ length: rows }).map((_, i) => (
          <div key={i} className="bg-white border border-subtle rounded-md p-4 shadow-sm space-y-2">
            <div className="flex justify-between">
              <Pulse className="h-3 w-24" />
              <Pulse className="h-3 w-16" />
            </div>
            <Pulse className="h-3 w-48" />
            <Pulse className="h-3 w-32" />
          </div>
        ))}
      </div>

      {/* Pagination — mirrors the real <Pagination/>: page-size selector (left) · "Show Items X - Y of Z"
          (right), with the same mt-8 + border-t. Page buttons only appear with more than 10 records. */}
      <div className="mt-8 flex justify-center">
        <div className="w-full flex flex-col md:flex-row items-center justify-between py-3 md:py-4 px-1 gap-6 mt-4 border-t border-gray-100">
          <div className="md:w-[180px] flex justify-center md:justify-start order-1">
            <Pulse className="h-9 w-[120px] rounded" />
          </div>
          <div className="order-2" />
          <div className="md:w-[220px] flex justify-center md:justify-end order-3">
            <Pulse className="h-3.5 w-40 rounded" />
          </div>
        </div>
      </div>
    </>
  );
}

export function OrderAttachmentsSkeleton({ rows = 6, inPage = false }: { rows?: number; inPage?: boolean }) {
  // Root padding mirrors the real <main>: px-4 md:px-6 lg:px-8 py-10. `inPage`: rendered INSIDE the page's
  // own <main> (which already has its padding) while the page loads its layout — the same title +
  // filters + table + pager as the route-level skeleton, so the loading screen never changes shape.
  return (
    <div className={inPage ? "w-full" : "flex-1 w-full px-4 md:px-6 lg:px-8 py-10"}>
      {/* Title */}
      <Pulse className="h-7 md:h-8 w-48 mb-6 md:mb-10" />

      {/* Filter bar (matches the real form): everything on ONE row on wide screens —
          search box, 2 labelled dropdowns (192px), Search and Reset; stacked on mobile */}
      <div className="mb-5 flex flex-col sm:flex-row sm:flex-wrap gap-2 items-end">
        <Pulse className="w-full sm:flex-1 sm:min-w-[180px] sm:max-w-[260px] h-9 rounded-none" />
        {Array.from({ length: 2 }).map((_, i) => (
          <div key={i} className="w-full sm:w-48 space-y-1.5">
            <Pulse className="h-3 w-24" />
            <Pulse className="w-full h-9 rounded-none" />
          </div>
        ))}
        {Array.from({ length: 2 }).map((_, i) => (
          <div key={`d${i}`} className="w-full sm:w-44 space-y-1.5">
            <Pulse className="h-3 w-20" />
            <Pulse className="w-full h-9 rounded-none" />
          </div>
        ))}
        <Pulse className="w-full sm:w-[104px] h-9 rounded-none" />
        <Pulse className="w-full sm:w-[92px] h-9 rounded-none" />
      </div>

      <OrderAttachmentsTableSkeleton rows={rows} />
    </div>
  );
}

// ─── Multi-Location Delivery (selection page) Skeleton ───────────────────────
// Matches /multi-location-delivery layout: centered title + bordered table with
// product rows × address columns (qty inputs) + gray footer actions bar.
export function MultiLocationDeliverySkeleton({ rows = 3, addresses = 1 }: { rows?: number; addresses?: number }) {
  return (
    <div className="bg-white min-h-screen font-sans pb-16 md:pb-32">
      <div className="max-w-[1920px] mx-auto py-6 sm:py-8 md:py-12 px-3 sm:px-6 lg:px-10">
        {/* Heading + note */}
        <div className="text-center mb-6 md:mb-10 space-y-2">
          <Pulse className="h-6 md:h-7 w-72 md:w-96 mx-auto" />
          <Pulse className="h-3.5 md:h-4 w-64 md:w-[420px] max-w-full mx-auto" />
        </div>

        {/* Main box: cards below 640px, fluid table from 640px (like the page) */}
        <div className="relative border border-gray-300 overflow-hidden bg-white">
          {/* Phones: heading bar + one centred card per product */}
          <div className="sm:hidden divide-y divide-gray-300">
            <div className="px-3 py-3 bg-surface-muted flex justify-center">
              <Pulse className="h-3 w-56" />
            </div>
            {Array.from({ length: rows }).map((_, i) => (
              <div key={i} className="p-3 space-y-3">
                <Pulse className="h-4 w-56 max-w-full mx-auto" />
                <div className="flex flex-wrap items-start justify-center gap-x-4 gap-y-3">
                  {Array.from({ length: addresses + 1 }).map((_, j) => (
                    <div key={j} className="flex flex-col items-center gap-1">
                      <Pulse className="h-2.5 w-10" />
                      <Pulse className="w-[50px] h-[38px] rounded-none" />
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>

          <div className="hidden sm:block overflow-x-auto">
            <table className="w-full border-collapse border-spacing-0">
              <thead>
                <tr>
                  <th className="py-3 md:py-4 px-3 md:px-5 border-r border-b border-gray-300 w-[40%] bg-white">
                    <Pulse className="h-3 w-20" />
                  </th>
                  <th className="py-3 md:py-4 px-2 md:px-4 border-r border-b border-gray-300 w-[12%] bg-white">
                    <Pulse className="h-3 w-16 mx-auto" />
                  </th>
                  <th className="py-3 md:py-4 px-2 md:px-4 border-b border-gray-300 bg-white" colSpan={addresses}>
                    <Pulse className="h-3 w-48 max-w-full mx-auto" />
                  </th>
                </tr>
              </thead>
              <tbody>
                {Array.from({ length: rows }).map((_, i) => (
                  <tr key={i} className="group">
                    <td className="py-3 md:py-6 px-3 md:px-5 border-r border-b group-last:border-b-0 border-gray-300 align-middle">
                      <Pulse className="h-4 w-full max-w-[360px]" />
                    </td>
                    <td className="py-3 md:py-6 px-2 md:px-4 border-r border-b group-last:border-b-0 border-gray-300 align-middle">
                      <div className="flex flex-col items-center gap-1.5 md:gap-2">
                        <Pulse className="h-2.5 w-8" />
                        <Pulse className="w-[40px] md:w-[50px] h-[34px] md:h-[38px] rounded-none" />
                      </div>
                    </td>
                    {Array.from({ length: addresses }).map((_, j) => (
                      <td key={j} className={`py-3 md:py-6 px-2 md:px-4 border-b group-last:border-b-0 border-gray-300 ${j < addresses - 1 ? "border-r" : ""} align-middle`}>
                        <div className="flex flex-col items-center gap-1.5 md:gap-2">
                          <Pulse className="h-2.5 w-12" />
                          <Pulse className="w-[40px] md:w-[50px] h-[34px] md:h-[38px] rounded-none" />
                        </div>
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Footer actions bar */}
        <div className="mt-6 md:mt-8 bg-surface-muted p-4 sm:p-6 flex flex-col sm:flex-row items-center justify-between gap-3 sm:gap-6 border border-gray-100">
          <Pulse className="w-full sm:w-56 h-12 rounded-none" />
          <Pulse className="w-full sm:w-72 h-12 rounded-none" />
        </div>
      </div>
    </div>
  );
}

// ─── Multi-Location Delivery / Billing Skeleton ──────────────────────────────
// Matches /multi-location-delivery/billing: max-w-[1240px] pt-8 md:pt-16,
// title with large bottom margin, 2-column grid (billing address +
// payment method) with bg-[#e9e9e9] header strips on white cards.
export function MultiLocationBillingSkeleton() {
  return (
    <div className="bg-white min-h-screen font-sans pb-10 md:pb-20">
      <div className="max-w-[1440px] mx-auto pt-8 md:pt-16 px-3 sm:px-4">
        {/* Centered title */}
        <div className="flex justify-center mb-8 md:mb-16">
          <Pulse className="h-7 md:h-8 w-56 md:w-72" />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-8 mb-8 md:mb-12">
          {/* Billing Address card */}
          <div className="flex flex-col bg-white border border-[#f0f0f0] shadow-sm">
            <div className="bg-[#e9e9e9] py-3 px-4 md:px-6 text-center">
              <Pulse className="h-3 w-32 mx-auto" />
            </div>
            <div className="p-5 md:p-10 flex-grow min-h-[200px] md:min-h-[300px] space-y-2">
              <Pulse className="h-4 w-3/4" />
              <Pulse className="h-3.5 w-2/3" />
              <Pulse className="h-3.5 w-1/2" />
              <Pulse className="h-3.5 w-2/3" />
              <Pulse className="h-3.5 w-1/3" />
              <Pulse className="h-3.5 w-1/2 mt-4" />
            </div>
          </div>

          {/* Payment Method card */}
          <div className="flex flex-col bg-white border border-[#f0f0f0] shadow-sm">
            <div className="bg-[#e9e9e9] py-3 px-4 md:px-6 text-center">
              <Pulse className="h-3 w-32 mx-auto" />
            </div>
            <div className="p-5 md:p-10 flex-grow min-h-[200px] md:min-h-[300px] space-y-4">
              {Array.from({ length: 3 }).map((_, i) => (
                <div key={i} className="flex items-center gap-3">
                  <Pulse className="h-4 w-4 rounded-full" />
                  <Pulse className="h-3.5 w-36" />
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Footer actions */}
        <div className="bg-surface-muted p-4 sm:p-6 md:p-8 flex flex-col sm:flex-row justify-between items-center gap-3 sm:gap-4">
          <Pulse className="w-full sm:w-44 h-12 rounded-none" />
          <Pulse className="w-full sm:w-48 h-12 rounded-none" />
        </div>
      </div>
    </div>
  );
}

// ─── Multi-Location Delivery / Shipping Skeleton ─────────────────────────────
// Matches /multi-location-delivery/shipping: max-w-[1200px] pt-6 md:pt-10,
// title tight, repeated address groups each with "Address X of Y" sub-header
// and 2-column grid (shipping address + items table) using bg-subtle
// header strips on bg-surface-muted cards.
export function MultiLocationShippingSkeleton({ groups = 1 }: { groups?: number }) {
  return (
    <div className="bg-white min-h-screen font-sans pb-10 md:pb-20">
      <div className="max-w-[1440px] mx-auto pt-6 md:pt-10 px-3 sm:px-4">
        {/* Centered title */}
        <div className="flex justify-center mb-2 md:mb-3">
          <Pulse className="h-6 md:h-7 w-48 md:w-64" />
        </div>

        <div className="space-y-4 md:space-y-6">
          {Array.from({ length: groups }).map((_, g) => (
            <div key={g} className="space-y-4">
              {/* "Address X of Y" sub-header */}
              <div className="flex justify-center">
                <Pulse className="h-3 w-40" />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 md:gap-4">
                {/* Shipping To card */}
                <div className="bg-surface-muted min-h-[200px] md:min-h-[250px] flex flex-col">
                  <div className="bg-subtle py-2.5 px-4 md:px-6 text-center">
                    <Pulse className="h-3 w-28 mx-auto" />
                  </div>
                  <div className="p-5 md:p-10 space-y-1.5 flex-grow">
                    <Pulse className="h-3.5 w-2/3" />
                    <Pulse className="h-3.5 w-1/2" />
                    <Pulse className="h-3.5 w-3/4" />
                    <Pulse className="h-3.5 w-1/2" />
                    <Pulse className="h-3.5 w-1/3" />
                    <Pulse className="h-3.5 w-1/2 mt-4" />
                  </div>
                </div>

                {/* Items card (mini table) */}
                <div className="bg-surface-muted min-h-[200px] md:min-h-[250px] flex flex-col">
                  <div className="bg-subtle py-2.5 px-4 md:px-6 text-center">
                    <Pulse className="h-3 w-16 mx-auto" />
                  </div>
                  <div className="p-4 md:p-6 space-y-3 flex-grow">
                    {Array.from({ length: 3 }).map((_, i) => (
                      <div key={i} className="flex items-center justify-between gap-2 border-b border-[#e0e0e0] pb-2 last:border-b-0">
                        <Pulse className="h-3.5 flex-1 max-w-[180px]" />
                        <Pulse className="h-3.5 w-10" />
                      </div>
                    ))}
                  </div>
                </div>
              </div>

            </div>
          ))}
        </div>

        {/* Footer actions */}
        <div className="mt-4 md:mt-6 bg-surface-muted p-4 sm:p-6 flex flex-col sm:flex-row justify-between items-center gap-3 sm:gap-4">
          <Pulse className="w-full sm:w-44 h-12 rounded-none" />
          <Pulse className="w-full sm:w-48 h-12 rounded-none" />
        </div>
      </div>
    </div>
  );
}

// ─── Multi-Location Delivery / Review Skeleton ───────────────────────────────
// Matches /multi-location-delivery/review: max-w-[1440px] pt-6 md:pt-10,
// Billing Information section (2-col cards bg-surface-muted with bg-[#e2e2e2]
// header strips) + Shipping Information section with N 3-column groups
// (shipping addr + customer PO + items table with per-address totals) using
// bg-subtle strips, then a single Grand Total box above the actions.
export function MultiLocationReviewSkeleton({ groups = 1 }: { groups?: number }) {
  return (
    <div className="bg-white min-h-screen font-sans pb-10 md:pb-20">
      <div className="max-w-[1440px] mx-auto pt-6 md:pt-10 px-3 sm:px-4">
        {/* Centered title + "Billing Information" sub-heading */}
        <div className="flex justify-center mb-3 md:mb-4">
          <Pulse className="h-7 md:h-8 w-56 md:w-72" />
        </div>
        <div className="flex justify-center mb-6 md:mb-8">
          <Pulse className="h-5 w-44" />
        </div>

        {/* Billing + Payment 2-col block */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-8 mb-8 md:mb-12">
          {Array.from({ length: 2 }).map((_, i) => (
            <div key={i} className="flex flex-col bg-surface-muted border border-gray-100">
              <div className="bg-[#e2e2e2] py-3 md:py-3.5 px-4 md:px-6 text-center">
                <Pulse className="h-3 w-32 mx-auto" />
              </div>
              <div className="p-5 md:p-8 space-y-2">
                <Pulse className="h-4 w-3/4" />
                <Pulse className="h-3.5 w-1/2" />
                <Pulse className="h-3.5 w-2/3" />
                <Pulse className="h-3.5 w-1/2" />
                <Pulse className="h-3.5 w-1/3" />
              </div>
            </div>
          ))}
        </div>

        <hr className="border-transparent my-2 md:my-4" />

        {/* Shipping Information sub-header */}
        <div className="flex justify-center mb-4">
          <Pulse className="h-6 w-56 md:w-64" />
        </div>

        {/* Per-group 3-column blocks */}
        {Array.from({ length: groups }).map((_, g) => (
          <div key={g} className="mb-12 md:mb-24 last:mb-0">
            <div className="flex justify-center mb-6 md:mb-10">
              <Pulse className="h-3 w-40" />
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-3 md:gap-4">
              {/* Col 1: Shipping To */}
              <div className="flex flex-col bg-surface-muted">
                <div className="bg-subtle py-2.5 px-4 md:px-6 text-center">
                  <Pulse className="h-3 w-24 mx-auto" />
                </div>
                {/* Magento address lines: name, street, city, country, T: phone */}
                <div className="p-4 md:p-5 space-y-2.5 flex-grow">
                  <Pulse className="h-3.5 w-2/5" />
                  <Pulse className="h-3.5 w-1/5" />
                  <Pulse className="h-3.5 w-1/6" />
                  <Pulse className="h-3.5 w-1/4" />
                  <Pulse className="h-3.5 w-1/3" />
                </div>
              </div>

              {/* Col 2: Customer PO */}
              <div className="flex flex-col bg-surface-muted">
                <div className="bg-subtle py-2.5 px-4 md:px-6 text-center">
                  <Pulse className="h-3 w-28 mx-auto" />
                </div>
                <div className="p-5 md:p-8 space-y-4 md:space-y-6 flex-grow">
                  <div className="space-y-2">
                    <Pulse className="h-3 w-24" />
                    <Pulse className="w-full h-[42px] border border-gray-300" />
                  </div>
                  <div className="space-y-2">
                    <Pulse className="h-3 w-24" />
                    <Pulse className="w-full h-[100px] border-2 border-dashed border-gray-300" />
                  </div>
                  <div className="space-y-2">
                    <Pulse className="h-3 w-24" />
                    <Pulse className="w-full h-[80px] border border-gray-300" />
                  </div>
                </div>
              </div>

              {/* Col 3: Items table */}
              <div className="flex flex-col bg-surface-muted">
                <div className="p-3 flex-grow">
                  <div className="flex justify-between border-b border-gray-300 pb-2 mb-2">
                    <Pulse className="h-3 w-12" />
                    <Pulse className="h-3 w-10" />
                    <Pulse className="h-3 w-8" />
                    <Pulse className="h-3 w-10" />
                  </div>
                  {Array.from({ length: 1 }).map((_, i) => (
                    <div key={i} className="flex justify-between gap-3 py-3">
                      <div className="flex-1 max-w-[120px] space-y-1.5">
                        <Pulse className="h-3 w-full" />
                        <Pulse className="h-3 w-4/5" />
                        <Pulse className="h-3 w-3/5" />
                      </div>
                      <Pulse className="h-3 w-14" />
                      <Pulse className="h-3 w-5" />
                      <Pulse className="h-3 w-14" />
                    </div>
                  ))}
                  {/* Per-address totals: items total, VAT, total for this address */}
                  <div className="space-y-3 mt-3 pt-4 border-t border-gray-200">
                    <div className="flex justify-end gap-4"><Pulse className="h-3 w-24" /><Pulse className="h-3 w-16" /></div>
                    <div className="flex justify-end gap-4"><Pulse className="h-3 w-16" /><Pulse className="h-3 w-14" /></div>
                    <div className="flex justify-end gap-4"><Pulse className="h-3.5 w-36" /><Pulse className="h-3.5 w-16" /></div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        ))}

        {/* Grand total — one line, right-aligned, bordered box */}
        <div className="mt-6 md:mt-8 border border-gray-200 border-b-0 bg-white px-4 md:px-6 py-4 md:py-5 flex justify-end items-center gap-2">
          <Pulse className="h-5 w-28" />
          <Pulse className="h-6 w-24" />
        </div>

        {/* Footer actions */}
        <div className="bg-surface-muted p-4 sm:p-6 md:p-8 flex flex-col sm:flex-row justify-between items-center gap-3 sm:gap-4">
          <Pulse className="w-full sm:w-44 h-12 rounded-none" />
          <Pulse className="w-full sm:w-56 h-12 rounded-none" />
        </div>
      </div>
    </div>
  );
}

// ─── Multi-Location Delivery / Success Skeleton ──────────────────────────────
// Matches /multi-location-delivery/success: max-w-[1200px] pt-10 md:pt-20,
// big centered title + intro paragraph, "Successfully ordered" h2,
// bordered table with order rows (Order ID + Ship To columns), each row
// with a yellow left-border marker.
export function MultiLocationSuccessSkeleton({ orders = 3 }: { orders?: number }) {
  return (
    <div className="bg-white min-h-screen font-sans pb-20">
      <div className="max-w-[1200px] mx-auto pt-10 md:pt-20 px-4">
        {/* Title + intro */}
        <div className="text-center mb-10 md:mb-16 space-y-4">
          <div className="flex justify-center">
            <Pulse className="h-7 md:h-9 w-56 md:w-80" />
          </div>
          <div className="max-w-4xl mx-auto space-y-2">
            <Pulse className="h-3.5 w-full" />
            <Pulse className="h-3.5 w-5/6 mx-auto" />
          </div>
        </div>

        {/* "Successfully ordered" sub-header */}
        <div className="mb-6 flex justify-center">
          <Pulse className="h-4 w-48" />
        </div>

        {/* Orders table */}
        <div className="border border-gray-200 shadow-sm overflow-hidden">
          <div className="flex bg-surface-muted border-b border-gray-200 py-3 px-6">
            <div className="w-[180px] md:w-[220px] flex-shrink-0"><Pulse className="h-3 w-20" /></div>
            <div className="flex-1"><Pulse className="h-3 w-24" /></div>
          </div>
          <div className="bg-white">
            {Array.from({ length: orders }).map((_, i) => (
              <div key={i} className="flex border-b border-gray-100 last:border-b-0 border-l-4 border-l-brand-yellow py-5 px-6 items-start bg-[#fafafa]">
                <div className="w-[180px] md:w-[220px] flex-shrink-0">
                  <Pulse className="h-4 w-32" />
                </div>
                <div className="flex-1 space-y-1.5">
                  <Pulse className="h-3.5 w-1/2" />
                  <Pulse className="h-3 w-1/3" />
                  <Pulse className="h-3 w-1/4" />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Page-level loading wrappers (for loading.tsx files) ──────────────────────

/** Full-width centered skeleton wrapper — used as Suspense fallbacks */
export function PageSkeleton({ children }: { children: React.ReactNode }) {
  return <div className="min-h-[60vh]">{children}</div>;
}

// ─── Login Skeleton ──────────────────────────────────────────────────────────
export function LoginSkeleton() {
  // Mirrors the new login page: header (logo | language pill), slider panel on the left (large screens),
  // login card on the right, dark footer bar.
  return (
    <div data-skeleton="login" className="flex-1 w-full min-h-screen bg-white flex flex-col font-rubik">
      <div className="w-full bg-white border-b border-gray-200">
        <div className="h-[72px] sm:h-[84px] px-4 sm:px-8 flex items-center justify-between">
          <Pulse className="h-10 sm:h-12 w-32 rounded" />
          <Pulse className="h-8 w-[88px] rounded-full" />
        </div>
      </div>
      <main className="flex-1 grid grid-cols-1 lg:grid-cols-[1.2fr_1fr] xl:grid-cols-[1fr_minmax(0,620px)]">
        <section className="flex flex-col justify-center bg-[#eef3fa] px-5 sm:px-8 xl:px-14 py-8 lg:py-12 min-h-[420px] lg:min-h-0">
          <Pulse className="h-4 w-40 rounded" />
          <Pulse className="mt-4 h-9 w-[92%] rounded" />
          <Pulse className="mt-3 h-9 w-[85%] rounded" />
          <Pulse className="mt-3 h-9 w-[60%] rounded" />
          <Pulse className="mt-8 h-4 w-[90%] rounded" />
          <Pulse className="mt-2 h-4 w-[80%] rounded" />
          <Pulse className="mt-2 h-4 w-[70%] rounded" />
          <Pulse className="mt-6 h-4 w-[85%] rounded" />
          <Pulse className="mt-2 h-4 w-[75%] rounded" />
          <Pulse className="mt-8 h-4 w-72 rounded" />
        </section>
        <section className="flex items-center justify-center bg-[#f6f7f9] px-4 py-10">
          <div className="w-full max-w-[520px] bg-white rounded-2xl border border-gray-200 shadow-[0_10px_40px_rgba(0,0,0,0.06)] p-6 sm:p-9">
            <div className="flex flex-col items-center">
              <Pulse className="h-14 w-40 rounded" />
              <Pulse className="mt-5 h-7 w-56 rounded" />
              <Pulse className="mt-3 h-4 w-64 max-w-full rounded" />
            </div>
            <div className="mt-7 flex gap-2">
              <Pulse className="h-11 flex-1 rounded-lg" />
              <Pulse className="h-11 flex-1 rounded-lg" />
            </div>
            <div className="mt-5 space-y-1.5">
              <Pulse className="h-3 w-16 rounded" />
              <Pulse className="h-12 w-full rounded-lg" />
            </div>
            <div className="mt-4 space-y-1.5">
              <Pulse className="h-3 w-20 rounded" />
              <Pulse className="h-12 w-full rounded-lg" />
            </div>
            <Pulse className="mt-5 h-12 w-full rounded-lg" />
            <div className="mt-5 flex justify-center"><Pulse className="h-3 w-56 rounded" /></div>
          </div>
        </section>
      </main>
      <div className="bg-gray-900 flex items-center justify-center px-4 sm:px-8 py-5">
        <div className="h-3 w-64 max-w-full rounded bg-white/20 animate-pulse" />
      </div>
    </div>
  );
}

// /btaccount (BTire Account): its own screen — language link + the account menu card on the left and
// the page on the right. Which page is on the right depends on the address (?p=…):
//   (none) / dashboard → "Choose your website" (logo, title, website cards)
//   statement          → title + the statement form
//   orders | attachments | notifications → title + filters + table
export function BtAccountSkeleton({ view }: { view?: string | null }) {
  const kind = !view || view === "dashboard" ? "dashboard" : view === "statement" ? "form" : "table";
  return (
    <div data-skeleton="btaccount" data-view={kind} className="flex-1 w-full min-h-screen bg-canvas flex flex-col font-rubik">
      <div className="bg-white w-full">
        <div className="mx-auto max-w-[1600px] h-[64px] sm:h-[64px] lg:h-[72px] px-4 sm:px-6 grid grid-cols-[1fr_auto_1fr] items-center">
          <div className="justify-self-start"><Pulse className="md:hidden h-9 w-9 rounded-md" /></div>
          <Pulse className="h-8 sm:h-10 lg:h-12 w-28 rounded" />
          <div className="justify-self-end flex items-center gap-3">
            <Pulse className="h-8 w-[88px] rounded-full" />
            <Pulse className="hidden md:block h-9 w-36 rounded-full" />
          </div>
        </div>
      </div>
      {/* yellow bar: the websites of the customer (6 labels) */}
      <div className="hidden md:flex bg-brand-yellow w-full min-h-[48px] items-center justify-center gap-8 px-4 overflow-hidden">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="h-3 w-16 rounded bg-on-brand/30 animate-pulse flex-shrink-0" />
        ))}
      </div>
      <div className="flex flex-col md:flex-row flex-1 w-full">
        <aside className="w-full md:w-56 xl:w-64 flex-shrink-0 bg-surface-muted md:border-r border-gray-200">
          <div className="md:hidden p-3"><Pulse className="h-11 w-full rounded-md" /></div>
          <div className="hidden md:flex flex-col gap-2 p-4 bg-[#f5f5f5]">
            {Array.from({ length: 6 }).map((_, i) => (
              <Pulse key={i} className="h-9 w-full flex-shrink-0 rounded-sm" />
            ))}
          </div>
        </aside>

        {kind === "dashboard" && (
          <div className="flex-1 min-w-0">
            <WebsiteCardsSkeleton noLogo />
          </div>
        )}

        {kind !== "dashboard" && (
          <div className="flex-1 min-w-0 px-4 md:px-6 lg:px-8 py-6 lg:py-10">
            <Pulse className="h-7 w-56 rounded" />
            <span className="mt-2 mb-6 block h-1 w-12 rounded-full bg-brand-yellow/40" aria-hidden="true" />
            {kind === "form" ? (
              <div className="max-w-[700px] border border-gray-200 bg-white overflow-hidden shadow-sm">
                <div className="bg-surface-muted px-4 py-3 border-b border-gray-200"><Pulse className="h-4 w-40 rounded" /></div>
                <div className="p-3 md:p-5">
                  <div className="mb-4 space-y-2"><Pulse className="h-3 w-16 rounded" /><Pulse className="h-[45px] w-full rounded-none" /></div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-8 mb-4">
                    <div className="space-y-2"><Pulse className="h-3 w-20 rounded" /><Pulse className="h-[45px] w-full rounded-none" /></div>
                    <div className="space-y-2"><Pulse className="h-3 w-20 rounded" /><Pulse className="h-[45px] w-full rounded-none" /></div>
                  </div>
                  <div className="mb-6 md:mb-10 space-y-2"><Pulse className="h-3 w-24 rounded" /><Pulse className="h-[45px] w-full rounded-none" /></div>
                  <Pulse className="h-[49px] w-full rounded-sm" />
                </div>
              </div>
            ) : (
              <>
                {/* Filters + Search/Reset on ONE row (wide screens), like the real page */}
                <div className="mb-4 rounded-md border border-gray-200 bg-white p-4">
                  <div className="xl:flex xl:items-end xl:gap-3">
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:flex-1 xl:min-w-0 xl:grid-cols-[repeat(auto-fit,minmax(112px,1fr))]">
                      {Array.from({ length: view === "attachments" ? 4 : view === "notifications" ? 1 : view === "orders" ? 5 : 4 }).map((_, i) => (
                        <div key={i} className="space-y-1.5">
                          <Pulse className="h-3 w-16 rounded" />
                          <Pulse className="h-10 w-full rounded-sm" />
                        </div>
                      ))}
                    </div>
                    <div className="mt-4 xl:mt-0 flex gap-2 xl:flex-shrink-0">
                      <Pulse className="h-10 w-24 rounded-sm" />
                      <Pulse className="h-10 w-24 rounded-sm" />
                    </div>
                  </div>
                </div>
                {/* Row cards below xl (as the real tables), structured table from xl */}
                {(

                  <div className="xl:hidden space-y-3">
                    {Array.from({ length: 4 }).map((_, r) => (
                      <div key={r} className="rounded-lg border border-gray-200 bg-white px-3 py-1">
                        {Array.from({ length: view === "attachments" ? 7 : view === "notifications" ? 5 : 8 }).map((__, c) => (
                          <div key={c} className="flex items-center justify-between gap-4 py-2.5 border-b border-gray-100 last:border-b-0">
                            <Pulse className="h-3 w-24 rounded" />
                            <Pulse className="h-3.5 w-28 rounded" />
                          </div>
                        ))}
                      </div>
                    ))}
                  </div>
                )}
                {/* Structured table: yellow header, bordered cells */}
                <div className={`rounded-md border border-gray-200 bg-white overflow-hidden hidden xl:block`}>
                  <div className="overflow-x-auto">
                    <div className={`border border-[#ddd]`}>
                      <div className="flex divide-x divide-[#ddd] bg-brand-yellow/70 border-b border-[#ddd]">
                        {Array.from({ length: view === "attachments" ? 7 : view === "notifications" ? 5 : 8 }).map((_, c) => (
                          <div key={c} className="flex-1 px-3 py-3"><Pulse className="h-3.5 w-3/4 rounded bg-on-brand/50" /></div>
                        ))}
                      </div>
                      {Array.from({ length: 8 }).map((_, r) => (
                        <div key={r} className={`flex divide-x divide-[#ddd] border-b border-gray-200 last:border-b-0 ${r % 2 ? "bg-gray-50/60" : ""}`}>
                          {Array.from({ length: view === "attachments" ? 7 : view === "notifications" ? 5 : 8 }).map((__, c) => (
                            <div key={c} className="flex-1 px-3 py-3.5"><Pulse className="h-3.5 w-4/5 rounded" /></div>
                          ))}
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </>
            )}
          </div>
        )}
      </div>
      <div className="bg-gray-900 py-5 flex justify-center px-4">
        <div className="h-3 w-64 max-w-full rounded bg-white/20 animate-pulse" />
      </div>
    </div>
  );
}

// "Choose your website": logo, title, subtitle and the website cards (the /btaccount Dashboard and
// /select-website share this).
function WebsiteCardsSkeleton({ noLogo = false }: { noLogo?: boolean }) {
  return (
    <div className={`mx-auto w-full ${noLogo ? "max-w-[1180px]" : "max-w-[760px]"} px-4 pt-10 sm:pt-14 pb-12 flex flex-col items-center`}>
      {!noLogo && <Pulse className="h-12 sm:h-14 w-40 rounded" />}
      <Pulse className={`${noLogo ? "mt-2" : "mt-6"} h-7 w-56 rounded`} />
      <span className="mt-3 block h-1 w-14 rounded-full bg-brand-yellow/40" aria-hidden="true" />
      <Pulse className="mt-4 h-4 w-full max-w-[420px] rounded" />
      <div className={`mt-8 w-full ${noLogo ? "grid grid-cols-1 xl:grid-cols-2 gap-4" : "grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4"}`}>
        {Array.from({ length: noLogo ? 6 : 3 }).map((_, i) => (
          noLogo ? (
            // mirrors the /btaccount dashboard row card: logo | website + account | button
            <div key={i} className="w-full rounded-xl border border-gray-200 bg-white shadow-sm px-3 sm:px-6 py-3 sm:py-4 grid grid-cols-[84px_minmax(0,1fr)] items-center gap-x-3 gap-y-3 sm:flex sm:flex-row sm:gap-0">
              <Pulse className="h-[48px] w-[84px] sm:h-[64px] sm:w-[110px] lg:w-[170px] xl:w-[120px] 2xl:w-[150px] shrink-0 rounded" />
              <span className="hidden sm:block self-stretch w-px bg-gray-200 mx-3 lg:mx-5" aria-hidden="true" />
              <div className="flex-1 w-full flex flex-col items-start gap-1.5">
                <Pulse className="h-2.5 w-14 rounded" />
                <Pulse className="h-4 w-24 rounded" />
                <Pulse className="mt-1.5 h-2.5 w-14 rounded" />
                <Pulse className="h-3.5 w-32 rounded" />
              </div>
              <span className="hidden sm:block self-stretch w-px bg-gray-200 mx-3 lg:mx-5" aria-hidden="true" />
              <Pulse className="col-span-2 h-9 sm:h-10 w-full sm:w-[150px] shrink-0 rounded-md" />
            </div>
          ) : (
            <div key={i} className="h-[184px] border border-gray-200 bg-white p-4 flex flex-col items-center gap-3 rounded-[3px]">
              <Pulse className="h-[72px] w-[150px] rounded-[3px]" />
              <Pulse className="h-4 w-24 rounded" />
              <Pulse className="h-3 w-32 rounded" />
            </div>
          )
        ))}
      </div>
    </div>
  );
}

// /select-website: "Choose your website" after login — logo, title, website cards.
export function SelectWebsiteSkeleton() {
  return (
    <div data-skeleton="select-website" className="flex-1 w-full bg-canvas font-rubik">
      <WebsiteCardsSkeleton />
    </div>
  );
}

// Card-form skeleton for /forgot-password and /change-password (they keep the app navbar).
export function AuthFormSkeleton() {
  return (
    <div className="flex-1 w-full h-full bg-canvas flex flex-col font-rubik">
      <main className="flex-1 w-full flex justify-center items-start pt-6 sm:pt-8 md:pt-16 pb-8 sm:pb-12 px-4 md:px-0">
        <div className="w-full max-w-[440px] bg-white rounded-sm shadow-[0_10px_40px_rgba(0,0,0,0.08)] border border-gray-100 overflow-hidden">
          <div className="px-4 sm:px-6 md:px-8 pt-5 sm:pt-7 pb-4 sm:pb-5">
            <Pulse className="h-6 w-24 rounded" />
          </div>
          <div className="px-4 sm:px-6 md:px-8">
            <div className="flex w-full rounded-sm overflow-hidden border border-gray-200">
              <Pulse className="h-[48px] flex-1 rounded-none border-r border-gray-100" />
              <Pulse className="h-[48px] flex-1 rounded-none" />
            </div>
          </div>
          <div className="px-4 sm:px-6 md:px-8 pt-4 sm:pt-5 pb-6 sm:pb-8 space-y-5">
            <Pulse className="h-4 w-3/4 rounded" />
            <div className="space-y-2">
              <Pulse className="h-4 w-28 rounded" />
              <Pulse className="h-12 w-full rounded" />
            </div>
            <div className="space-y-2">
              <Pulse className="h-4 w-24 rounded" />
              <Pulse className="h-12 w-full rounded" />
            </div>
            <div className="pt-2 space-y-3">
              <Pulse className="h-10 sm:h-[46px] w-full rounded" />
              <div className="flex justify-end">
                <Pulse className="h-4 w-28 rounded" />
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}

// ─── Account Skeleton ─────────────────────────────────────────────────────────
export function AccountSkeleton() {
  // Mirror the real my-account cards: cardBase = "border border-gray-300 bg-white
  // shadow-sm rounded-none"; sectionHeader = "bg-[#f5f5f5] px-4 py-3 border-b border-gray-300".
  const card = "border border-gray-300 bg-white shadow-sm rounded-none";
  const sectionHeader = "bg-[#f5f5f5] px-4 py-3 border-b border-gray-300";
  // A labelled 2-card row (Business+Sales, then Targets+Behavior on the real page).
  const InfoCard = ({ lines = 3, className = "" }: { lines?: number; className?: string }) => (
    <div className={`${card} ${className}`}>
      <div className={sectionHeader}>
        <Pulse className="h-4 w-36 rounded" />
      </div>
      <div className="p-3 md:p-5 space-y-2.5">
        {Array.from({ length: lines }).map((_, j) => (
          <Pulse key={j} className={`h-3.5 rounded ${["w-3/4", "w-2/3", "w-1/2"][j % 3]}`} />
        ))}
      </div>
    </div>
  );
  return (
    <div className="flex-1 w-full px-4 md:px-6 lg:px-8 py-4 md:py-6 lg:py-10 bg-surface">
      {/* Title */}
      <Pulse className="h-7 w-48 rounded mb-6 md:mb-10" />

      <div className="space-y-8">
        {/* ACCOUNT INFORMATION — 3 cards in a 3-col grid (lg) */}
        <div>
          <Pulse className="h-5 w-44 rounded mb-3" />
          <hr className="border-gray-200 mb-6" />
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-6 gap-4 md:gap-6">
            {/* Contact Information */}
            <div className={`${card} md:col-span-1 lg:col-span-2`}>
              <div className={sectionHeader}>
                <Pulse className="h-4 w-36 rounded" />
              </div>
              <div className="p-3 md:p-5 space-y-3">
                {Array.from({ length: 8 }).map((_, i) => (
                  <Pulse key={i} className="h-3.5 w-full rounded" />
                ))}
                <div className="flex flex-col md:flex-row gap-3 pt-4">
                  <Pulse className="h-9 w-full md:w-24 rounded-sm" />
                  <Pulse className="h-9 w-full md:w-44 rounded-sm" />
                </div>
              </div>
            </div>

            {/* Business Overview */}
            <InfoCard lines={3} className="md:col-span-1 lg:col-span-2" />

            {/* Sales Data (QTY) */}
            <div className={`${card} md:col-span-1 lg:col-span-2`}>
              <div className={sectionHeader}>
                <Pulse className="h-4 w-36 rounded" />
              </div>
              <div className="p-3 md:p-5 space-y-2.5">
                {Array.from({ length: 2 }).map((_, j) => (
                  <Pulse key={j} className={`h-3.5 rounded ${["w-3/4", "w-2/3"][j % 2]}`} />
                ))}
              </div>
            </div>

            {/* Targets & Achievements */}
            <InfoCard lines={3} className="md:col-span-1 lg:col-span-3" />

            {/* Customer Behavior */}
            <div className={`${card} md:col-span-2 lg:col-span-3`}>
              <div className={sectionHeader}>
                <Pulse className="h-4 w-36 rounded" />
              </div>
              <div className="p-3 md:p-5 space-y-2.5">
                {Array.from({ length: 3 }).map((_, j) => (
                  <Pulse key={j} className={`h-3.5 rounded ${["w-3/4", "w-2/3", "w-1/2"][j % 3]}`} />
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* CREDIT LIMIT INFORMATION — h2 + hr + 3-card stat grid (CreditLimit component) */}
        <div>
          <Pulse className="h-5 w-52 rounded mb-3" />
          <hr className="border-gray-200 mb-6" />
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 md:gap-6 mb-8">
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="flex items-stretch shadow-sm rounded-none overflow-hidden">
                <Pulse className="w-16 md:w-20 shrink-0 rounded-none" />
                <div className="flex-1 bg-white border border-l-0 border-gray-200 p-3 md:p-4 space-y-2">
                  <Pulse className="h-2.5 w-2/3 rounded" />
                  <Pulse className="h-5 w-1/2 rounded" />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* ADDRESS BOOK — default billing + shipping cards */}
        <div>
          <Pulse className="h-5 w-44 rounded mb-3" />
          <hr className="border-gray-200 mb-6" />
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 md:gap-6">
            {Array.from({ length: 2 }).map((_, i) => (
              <div key={i} className={card}>
                <div className={sectionHeader}>
                  <Pulse className="h-4 w-48 rounded" />
                </div>
                <div className="p-3 md:p-5 space-y-2">
                  {Array.from({ length: 6 }).map((_, j) => (
                    <Pulse key={j} className="h-3.5 w-full rounded" />
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Address Book Skeleton ────────────────────────────────────────────────────
// Content-only (no outer padding/max-w) — mirrors the real <Addresses> component, which
// renders as <div w-full space-y-12>. The page wraps it in <main p-…><div max-w-[1200px]>,
// so the route-level fallback, the page's loading state, and Addresses' own loading state
// (which returns this directly, already inside that wrapper) must all share that padding.
export function AddressBookSkeleton() {
  const card = "border border-[#ddd] shadow-sm flex flex-col h-full bg-white";
  const cardHeader = "bg-surfaceHover px-4 py-3 border-b border-[#ddd]";
  return (
    <div className="w-full font-rubik space-y-8">
      {/* Section 1: Default Addresses */}
      <div className="mb-8">
        <div className="flex items-center gap-4 mb-4">
          <Pulse className="h-6 w-48 rounded" />
          <div className="h-[1px] flex-1 bg-gray-300" />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {Array.from({ length: 2 }).map((_, i) => (
            <div key={i} className={card}>
              <div className={cardHeader}>
                <Pulse className="h-3 w-48 rounded" />
              </div>
              <div className="p-4 flex flex-col gap-4 flex-grow">
                <div className="space-y-1">
                  <Pulse className="h-4 w-40 rounded mb-2" />
                  <Pulse className="h-3 w-32 rounded" />
                  <Pulse className="h-3 w-48 rounded" />
                  <Pulse className="h-3 w-36 rounded" />
                  <Pulse className="h-3 w-28 rounded" />
                  <Pulse className="h-3 w-32 rounded" />
                </div>
                {/* Edit button only on the shipping (2nd) card, matching the real layout */}
                {i === 1 && (
                  <div className="pt-4 mt-auto">
                    <Pulse className="h-8 w-28 rounded" />
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Section 2: Additional Addresses */}
      <div>
        <div className="flex items-center gap-4 mb-4">
          <Pulse className="h-6 w-56 rounded" />
          <div className="h-[1px] flex-1 bg-gray-300" />
        </div>
        <div className="hidden lg:block overflow-x-auto w-full">
          <table className="w-full border-collapse min-w-[640px] border border-[#ddd] bg-white">
            <thead>
              <tr className="bg-brand-yellow text-on-brand">
                {Array.from({ length: 6 }).map((_, i) => (
                  <th key={i} className="px-3 py-2 border border-[#ddd] ltr:text-left rtl:text-right">
                    <Pulse className="h-3 w-20 rounded" />
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {Array.from({ length: 5 }).map((_, i) => (
                <tr key={i} className="border-b border-gray-200">
                  <td className="px-3 py-2 border-r border-gray-200"><Pulse className="h-3 w-20 rounded" /></td>
                  <td className="px-3 py-2 border-r border-gray-200"><Pulse className="h-3 w-20 rounded" /></td>
                  <td className="px-3 py-2 border-r border-gray-200"><Pulse className="h-3 w-40 rounded" /></td>
                  <td className="px-3 py-2 border-r border-gray-200"><Pulse className="h-3 w-16 rounded" /></td>
                  <td className="px-3 py-2 border-r border-gray-200"><Pulse className="h-3 w-16 rounded" /></td>
                  <td className="px-3 py-2 border-r border-gray-200"><Pulse className="h-3 w-24 rounded" /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="lg:hidden space-y-3">
{Array.from({ length: 3 }).map((_, c) => (
<div key={c} className="border border-[#ddd] bg-white p-4 space-y-2"><Pulse className="h-4 w-40 rounded" /><Pulse className="h-3 w-full rounded" /><Pulse className="h-3 w-3/4 rounded" /><Pulse className="h-3 w-1/2 rounded" /></div>
))}
</div>

        {/* Pagination footer (outside the table wrapper) */}
        <div className="mt-6">
          <div className="w-full flex flex-col md:flex-row items-center justify-between py-3 md:py-4 px-1 gap-6 border-t border-gray-100">
            <div className="md:w-[180px] flex justify-center md:justify-start order-1">
              <Pulse className="h-9 w-[120px] rounded" />
            </div>
            <div className="flex items-center gap-1.5 md:gap-2 order-2">
              {Array.from({ length: 5 }).map((_, i) => (
                <Pulse key={i} className="h-9 w-9 md:h-10 md:w-10 rounded-full" />
              ))}
            </div>
            <div className="md:w-[220px] flex justify-center md:justify-end order-3">
              <Pulse className="h-3.5 w-40 rounded" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Edit Address Skeleton ───────────────────────────────────────────────────
export function EditAddressSkeleton() {
  return (
    <main className="flex-1 w-full min-w-0 px-4 md:px-6 lg:px-8 py-4 md:py-6 lg:py-5 bg-white">
      <Pulse className="h-8 md:h-10 w-48 mb-3" />

      <div className="bg-white border border-[#ddd] shadow-sm overflow-hidden max-w-4xl">
        {/* Section Header Skeleton */}
        <div className="bg-surfaceHover px-4 py-3.5 border-b border-[#ddd]">
          <Pulse className="h-5 w-40" />
        </div>

        <div className="p-4 md:p-3 space-y-2">
          {/* First Name Field Skeleton */}
          <div className="space-y-2">
            <Pulse className="h-4 w-24" />
            <Pulse className="h-10 w-full rounded-sm border border-gray-200 !bg-gray-100" />
          </div>

          {/* Last Name Field Skeleton */}
          <div className="space-y-2">
            <Pulse className="h-4 w-24" />
            <Pulse className="h-10 w-full rounded-sm border border-gray-200 !bg-gray-100" />
          </div>

          {/* Phone Field Skeleton */}
          <div className="space-y-2">
            <Pulse className="h-4 w-24" />
            <Pulse className="h-10 w-full rounded-sm border border-gray-200 !bg-gray-100" />
          </div>

          {/* Button Skeleton */}
          <div className="pt-2 ltr:text-left rtl:text-right">
            <Pulse className="h-10 w-36 rounded-sm inline-block" />
          </div>
        </div>
      </div>
    </main>
  );
}

// ─── Checkout Success Skeleton ────────────────────────────────────────────────

export function CheckoutSuccessSkeleton() {
  return (
    <div className="bg-surface min-h-screen font-sans py-8 sm:py-12 md:py-16">
      <main className="max-w-4xl mx-auto px-4">
        {/* Confirmation card */}
        <div className="bg-white rounded-md border border-gray-200 shadow-sm p-6 sm:p-8 md:p-10 mb-8 text-center space-y-4 sm:space-y-6">
          <Pulse className="h-9 sm:h-12 md:h-14 lg:h-16 w-1/2 mx-auto" />
          <div className="space-y-2">
            <Pulse className="h-5 w-2/5 mx-auto" />
            <Pulse className="h-4 w-3/4 max-w-lg mx-auto" />
          </div>
        </div>

        {/* Continue Shopping button */}
        <div className="text-center pt-2">
          <Pulse className="inline-block w-full sm:w-72 h-12 rounded-sm" />
        </div>
      </main>
    </div>
  );
}

// ─── Manage Accounts Skeleton ─────────────────────────────────────────────────
export function ManageAccountsSkeleton({ rows = 5 }: { rows?: number }) {
  return (
    <div className="flex-1 w-full px-4 md:px-6 lg:px-8 py-10 bg-white">
      {/* Header action bar */}
      <div className="flex justify-between items-center mb-6 md:mb-10">
        <Pulse className="h-7 md:h-8 w-64" />
      </div>

      {/* Mobile cards */}
      <div className="xl:hidden space-y-3">
        {Array.from({ length: rows }).map((_, i) => (
          <div key={i} className="bg-white border border-subtle rounded-md p-4 shadow-sm">
            <div className="flex items-start justify-between gap-3 mb-3">
              <div className="min-w-0 flex-1 space-y-2">
                <Pulse className="h-3 w-32" />
                <Pulse className="h-3 w-48" />
              </div>
              <Pulse className="h-6 w-16 rounded-md flex-shrink-0" />
            </div>
            <Pulse className="w-full h-10 rounded-md" />
          </div>
        ))}
      </div>

      {/* Desktop table */}
      <div className="hidden xl:block border border-subtle rounded-md shadow-sm overflow-x-auto">
        <table className="w-full border-collapse bg-white">
          <thead className="bg-gray-50 border-b border-subtle">
            <tr className="h-[50px]">
              <th className="px-6 py-3"><Pulse className="h-3 w-16" /></th>
              <th className="px-6 py-3"><Pulse className="h-3 w-16" /></th>
              <th className="px-6 py-3"><Pulse className="h-3 w-16" /></th>
              <th className="px-6 py-3"><Pulse className="h-3 w-16 mx-auto" /></th>
            </tr>
          </thead>
          <tbody>
            {Array.from({ length: rows }).map((_, i) => (
              <tr key={i} className={`${i % 2 === 0 ? "bg-white" : "bg-gray-50"} border-b border-subtle`}>
                <td className="px-6 py-4"><Pulse className="h-3 w-32" /></td>
                <td className="px-6 py-4"><Pulse className="h-3 w-48" /></td>
                <td className="px-6 py-4"><Pulse className="h-6 w-16 rounded-md" /></td>
                <td className="px-6 py-4"><Pulse className="h-8 w-20 mx-auto rounded-md" /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// ─── CMS Page Skeleton ────────────────────────────────────────────────────────
export function CmsPageSkeleton({ sections = 5 }: { sections?: number }) {
  return (
    <div className="min-h-screen bg-white">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 md:px-10 lg:px-16 py-8 sm:py-12 md:py-16 lg:py-20">
        {/* Centered title */}
        <div className="flex justify-center mb-8 sm:mb-10 md:mb-12">
          <Pulse className="h-7 sm:h-9 md:h-11 lg:h-12 w-64 sm:w-72 md:w-80 lg:w-96" />
        </div>

        {/* Intro paragraph */}
        <div className="space-y-3 mb-8">
          <Pulse className="h-4 w-full" />
          <Pulse className="h-4 w-[95%]" />
          <Pulse className="h-4 w-[88%]" />
          <Pulse className="h-4 w-[70%]" />
        </div>

        {/* Sections */}
        {Array.from({ length: sections }).map((_, i) => (
          <div key={i} className="mt-10 mb-4">
            <Pulse
              className={`h-6 sm:h-7 md:h-8 mb-4 ${i % 3 === 0 ? "w-1/3" : i % 3 === 1 ? "w-2/5" : "w-1/4"
                }`}
            />
            <div className="space-y-3">
              <Pulse className="h-4 w-full" />
              <Pulse className="h-4 w-[94%]" />
              <Pulse className="h-4 w-[88%]" />
              <Pulse className="h-4 w-[75%]" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── About Skeleton ───────────────────────────────────────────────────────────
// Matches /about: full-width banner image (1520.8 x 269.18 on desktop)
// + centered uppercase title (mb-10) + 3 paragraph blocks (gap-7).
export function AboutSkeleton() {
  return (
    <div className="bg-white">
      {/* Banner */}
      <div className="w-full h-[300px] md:h-auto md:aspect-[1520.8/269.18]">
        <Pulse className="w-full h-full rounded-none" />
      </div>
      {/* Content */}
      <div className="max-w-[1200px] mx-auto px-6 mt-8 sm:mt-12 md:mt-20 pb-20">
        {/* Title — text-[22px] sm:text-[26px] md:text-h1, mb-10 */}
        <div className="flex justify-center mb-10">
          <Pulse className="h-6 sm:h-7 md:h-9 w-64 md:w-96" />
        </div>
        {/* 3 paragraph blocks (gap-7 = 28px, max-w-[1000px], leading-[1.5]: 16px text lines 8px apart) */}
        <div className="flex flex-col gap-7 max-w-[1000px] mx-auto">
          {[["w-full", "w-[45%]"], ["w-full", "w-[30%]"], ["w-full", "w-full", "w-[12%]"]].map((lines, i) => (
            <div key={i} className="space-y-2">
              {lines.map((w, j) => <Pulse key={j} className={`h-4 ${w}`} />)}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// ─── Locations Skeleton ──────────────────────────────────────────────────────
// Matches /locations: Google-map block (h-[200px] sm:h-[280px] md:h-[350px])
// + max-w-[1280px] main area with title + 3-col region grid (RegionCard) +
// contact form (2-col input grid + textarea + submit button).
export function LocationsSkeleton({ regions = 3 }: { regions?: number }) {
  return (
    <div className="min-h-screen bg-white font-sans">
      {/* Map section */}
      <Pulse className="w-full h-[200px] sm:h-[280px] md:h-[350px] rounded-none" />

      <main className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 md:py-12">
        {/* Title — same size as About / Guides / Catalogue, mb-10, centered */}
        <div className="text-center mb-10">
          <Pulse className="h-6 sm:h-7 md:h-9 w-64 mx-auto" />
        </div>

        {/* Region grid — 1 col / 2 col / 3 col (square bordered cards, min-height 260) */}
        <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 lg:gap-6">
          {Array.from({ length: regions }).map((_, i) => (
            <div key={i} className="bg-white border border-gray-200 p-6 sm:p-7 flex flex-col justify-between min-h-[260px]">
              <div className="space-y-3">
                <Pulse className="h-5 w-32" />
                <Pulse className="h-3.5 w-full" />
                <Pulse className="h-3.5 w-3/4" />
                <Pulse className="h-3.5 w-1/2" />
              </div>
              <div className="flex items-center gap-3 mt-6">
                <Pulse className="h-8 w-8 rounded-full" />
                <Pulse className="h-3.5 w-32" />
              </div>
            </div>
          ))}
        </section>

        {/* Contact form — full width, starts/ends at the card edges */}
        <section className="w-full mt-6 md:mt-10 pb-16 space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <Pulse className="h-[56px] rounded-none border border-gray-200" />
            <Pulse className="h-[56px] rounded-none border border-gray-200" />
          </div>
          <Pulse className="w-full h-[56px] rounded-none border border-gray-200" />
          <Pulse className="w-full h-[170px] rounded-none border border-gray-200" />
          <Pulse className="w-full sm:w-[240px] h-[56px] rounded-none" />
        </section>
      </main>
    </div>
  );
}

// ─── Guides Skeleton ─────────────────────────────────────────────────────────
// Matches /guides: full-width banner (max-h-[500px]) + max-w-[1200px] content
// with centered title + 2-col grid of video cards (aspect-[16/9] thumbnail +
// title bar with bottom border).
export function GuidesSkeleton({ count = 4 }: { count?: number }) {
  return (
    <div className="bg-white">
      {/* Banner */}
      <div className="w-full">
        <Pulse className="w-full h-[280px] md:h-auto md:aspect-[1520.8/269.18] rounded-none" />
      </div>

      {/* Content */}
      <div className="max-w-[1200px] mx-auto px-6 mt-16 md:mt-20 pb-10 sm:pb-16 md:pb-20">
        {/* Title — same as About / Catalogue (text-[22px] sm:text-[26px] md:text-h1, bold), mb-10, centered */}
        <div className="flex justify-center mb-10">
          <Pulse className="h-6 sm:h-7 md:h-9 w-56 md:w-72" />
        </div>

        {/* 2-col video card grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6 md:gap-8 w-full max-w-[1000px] mx-auto">
          {Array.from({ length: count }).map((_, i) => (
            <div key={i} className="w-full border-[2px] border-gray-200 bg-white shadow-sm flex flex-col">
              {/* Thumbnail with play button overlay */}
              <div className="relative w-full aspect-[16/9] bg-[#1a1a1e] flex items-center justify-center">
                <Pulse className="w-full h-full rounded-none" />
                <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                  <div className="w-14 h-14 bg-brand-yellow rounded-full flex items-center justify-center shadow-md">
                    <div className="w-0 h-0 border-t-[8px] border-t-transparent border-l-[14px] border-l-white border-b-[8px] border-b-transparent ml-1" />
                  </div>
                </div>
              </div>
              {/* Title bar */}
              <div className="w-full border-t-[2px] border-gray-200 py-4 flex justify-center bg-white">
                <Pulse className="h-3.5 w-40" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// ─── Catalogue Skeleton ──────────────────────────────────────────────────────
// Matches /catalogue: full-width banner + centered title + a single catalog
// card (sm:max-w-[280px] md:max-w-[300px]) with cover image + title strip.
export function CatalogueSkeleton({ items = 1 }: { items?: number }) {
  return (
    <div className="bg-white">
      {/* Banner */}
      <div className="w-full h-[300px] md:h-auto md:aspect-[1520.8/269.18]">
        <Pulse className="w-full h-full rounded-none" />
      </div>

      {/* Content */}
      <div className="max-w-[1200px] mx-auto px-6 mt-8 sm:mt-12 md:mt-20 pb-10 sm:pb-16 md:pb-20 flex flex-col items-center">
        {/* Title (mb-10, the cards follow directly) */}
        <div className="flex justify-center mb-10">
          <Pulse className="h-6 sm:h-7 md:h-9 w-72 md:w-[28rem]" />
        </div>

        {/* Catalog card(s) */}
        <div className="w-full flex flex-wrap justify-center gap-6">
          {Array.from({ length: items }).map((_, i) => (
            <div key={i} className="flex flex-col items-center border-[2px] border-gray-200 bg-white w-full sm:max-w-[280px] md:max-w-[300px]">
              {/* Cover image — keeps aspect close to the real PDF cover (portrait-ish) */}
              <div className="w-full p-1 bg-white">
                <Pulse className="w-full aspect-[3/4] rounded-none" />
              </div>
              {/* Title bar */}
              <div className="w-full border-t-[2px] border-gray-200 py-3 flex justify-center bg-white">
                <Pulse className="h-3.5 w-32" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// ─── Footer Skeleton ──────────────────────────────────────────────────────────
export function FooterSkeleton() {
  return (
    <footer className="bg-black text-white py-12 md:py-20">
      <div className="w-full max-w-[1200px] mx-auto px-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-12 md:gap-0 items-start">
          {Array.from({ length: 2 }).map((_, i) => (
            <div key={i} className="flex flex-col items-center">
              <div className="w-10 h-10 mb-4 bg-white/10 rounded-full animate-pulse" />
              <div className="h-5 w-20 mb-3 bg-white/10 rounded animate-pulse" />
              <div className="h-4 w-32 bg-white/10 rounded animate-pulse" />
            </div>
          ))}
        </div>
        <div className="mt-16 md:mt-24 pt-8 border-t border-white/10">
          <div className="flex flex-wrap items-center justify-center gap-x-10 gap-y-4">
            <div className="h-3 w-28 bg-white/10 rounded animate-pulse" />
            <div className="h-3 w-44 bg-white/10 rounded animate-pulse" />
            <div className="h-3 w-32 bg-white/10 rounded animate-pulse" />
          </div>
        </div>
      </div>
    </footer>
  );
}

// Helper to extract base path from pathname, removing locale and store code prefixes
function getBasePath(pathname: string, store?: string): string {
  if (!pathname) return "/";
  const segments = pathname.split("/").filter(Boolean);
  if (segments.length === 0) return "/";

  const first = segments[0];
  // First segment = the page's store code (/roya_en/…) or a plain language code.
  if (first === "ar" || first === "en" || first === (store || (typeof window !== "undefined" ? getClientStoreCode() : ""))) {
    segments.shift();
  }

  if (segments.length > 0) {
    const second = segments[0];
    if (second === "ar" || second === "en") {
      segments.shift();
    }
  }

  return "/" + segments.join("/");
}

// The skeleton of ONE page — picked by skeletonKeyFor (./route-map.ts), the single place that maps an
// address to its skeleton. Content only: no NavbarSkeleton / FooterSkeleton.
function renderSkeletonByKey(key: SkeletonKey, view?: string | null): React.ReactNode {
  switch (key) {
    case "login": return <LoginSkeleton />;
    case "btaccount": return <BtAccountSkeleton view={view} />;
    case "select-website": return <SelectWebsiteSkeleton />;
    case "auth-form": return <AuthFormSkeleton />;

    case "cart": return <CartPageSkeleton />;
    case "quote": return <QuoteSkeleton />;
    case "quote-success": return <QuoteSuccessSkeleton />;
    case "checkout-success": return <CheckoutSuccessSkeleton />;
    case "checkout": return <CheckoutSkeleton />;
    case "quick-order": return <QuickOrderSkeleton />;

    case "ml-success": return <MultiLocationSuccessSkeleton />;
    case "ml-billing": return <MultiLocationBillingSkeleton />;
    case "ml-shipping": return <MultiLocationShippingSkeleton groups={2} />;
    case "ml-review": return <MultiLocationReviewSkeleton groups={1} />;
    case "ml-delivery": return <MultiLocationDeliverySkeleton />;

    case "favourites":
      // Mirror the real favourites page wrapper exactly (app/favorites/page.tsx): outer flex
      // row + Sidebar + w-full bg-white. FavouriteProductsSkeleton already has its own
      // internal padding (px-4 md:px-6 lg:px-8 py-4), so the wrapper stays bare.
      return (
        <div className="flex-1 flex flex-col lg:flex-row min-h-0 bg-white font-rubik">
          <SidebarSkeleton />
          <div className="w-full bg-white">
            <FavouriteProductsSkeleton count={10} />
          </div>
        </div>
      );

    case "notifications":
      // Mirror the real wrapper EXACTLY (app/customer/notifications/page.tsx): Sidebar + <main flex-1
      // min-w-0 px-4 md:px-6 lg:px-8>. The page's own loading skeleton uses this identical wrapper, so
      // the route-level skeleton, the data-loading skeleton and the loaded page are one continuous layout.
      return (
        <div className="flex flex-col lg:flex-row flex-1 min-h-0 w-full bg-white font-rubik">
          <SidebarSkeleton />
          <main className="flex-1 w-full min-w-0 px-4 md:px-6 lg:px-8 py-4 md:py-6 lg:py-5 bg-white">
            <WebsiteBarSkeleton className="mb-5" />
            <NotificationsSkeleton />
          </main>
        </div>
      );

    case "about": return <AboutSkeleton />;
    case "locations": return <LocationsSkeleton />;
    case "guides": return <GuidesSkeleton />;
    case "catalogue": return <CatalogueSkeleton />;
    case "cms-text": return <CmsPageSkeleton sections={6} />;
    case "product-listing": return <ProductListingSkeleton />;
  }

  // The account area: sidebar + the page's own skeleton.
  let pageSkeleton: React.ReactNode = <DashboardSkeleton />;
  switch (key) {
    case "account-order-detail": pageSkeleton = <OrderDetailSkeleton />; break;
    case "quote-view": pageSkeleton = <div className="px-4 md:px-6 lg:px-8 py-4 md:py-6 lg:py-5 bg-white"><QuoteViewSkeleton /></div>; break;
    case "account-forecast": pageSkeleton = <ForecastSkeleton />; break;
    case "account-attachments": pageSkeleton = <OrderAttachmentsSkeleton />; break;
    case "account-orders": pageSkeleton = <MyOrdersSkeleton />; break;
    case "account-orders-table": pageSkeleton = <OrdersTableSkeleton />; break;
    case "account-customer-stocks":
      pageSkeleton = (
        <main className="flex-1 w-full min-w-0 px-4 md:px-6 lg:px-8 py-4 md:py-6 lg:py-5 bg-white">
          <OrdersTableSkeleton />
        </main>
      );
      break;
    case "account-sales-visit":
      pageSkeleton = (
        <main className="flex-1 w-full min-w-0 px-4 md:px-6 lg:px-8 py-4 md:py-6 lg:py-5 bg-white">
          <div className="max-w-[780px]"><FormSkeleton fields={8} /></div>
        </main>
      );
      break;
    case "account-statement": pageSkeleton = <StatementSkeleton />; break;
    case "account-favourite-products": pageSkeleton = <FavouriteProductsSkeleton />; break;
    case "account-wishlist": pageSkeleton = <WishlistSkeleton />; break;
    case "account-address-edit": pageSkeleton = <EditAddressSkeleton />; break;
    case "account-address-book":
      // Wrap in the real page's <main p-…><div max-w-[1200px]> so the content-only
      // AddressBookSkeleton gets the same padding/width as the loaded Address Book page.
      pageSkeleton = (
        <main className="flex-1 p-4 md:p-6 lg:p-8 bg-surface min-h-0">
          <div className="max-w-[1200px]">
            <AddressBookSkeleton />
          </div>
        </main>
      );
      break;
    case "account-manage-accounts": pageSkeleton = <ManageAccountsSkeleton />; break;
    case "account-account": pageSkeleton = <AccountSkeleton />; break;
    case "account-dashboard": pageSkeleton = <DashboardSkeleton />; break;
    case "account-target": pageSkeleton = <TargetSkeleton />; break;
  }

  return (
    // Full width (w-full, NO max-w/mx-auto) to match the real account pages — they render
    // full-bleed (sidebar + w-full main). A centered max-w here caused a centered→full-width
    // shift between the route-level skeleton and the loaded page.
    <div className="flex flex-col lg:flex-row flex-1 w-full">
      <SidebarSkeleton />
      <div className="flex-1 min-w-0">
        {WEBSITE_BAR_KEYS.has(key) && (
          <div className="px-4 md:px-6 lg:px-8 pt-4 md:pt-6 lg:pt-5">
            <WebsiteBarSkeleton />
          </div>
        )}
        {pageSkeleton}
      </div>
    </div>
  );
}

// My Orders, My Statement, My Order Attachments and Notifications start with the "Website" dropdown
// (components/websites/WebsiteSwitchGate). Their first loading screen keeps its place — a bar of the same
// size — so the page does not jump down when the real dropdown appears.
const WEBSITE_BAR_KEYS: ReadonlySet<SkeletonKey> = new Set<SkeletonKey>(["account-orders", "account-statement", "account-attachments"]);
function WebsiteBarSkeleton({ className = "" }: { className?: string }) {
  return <div className={`h-10 w-[290px] max-w-full animate-pulse rounded bg-gray-200 ${className}`} aria-hidden="true" />;
}

/** Screens that stand alone (no navbar around them): the login page and /btaccount. */
const STANDALONE: ReadonlySet<SkeletonKey> = new Set<SkeletonKey>(["login", "btaccount"]);
/** Pages without a footer. */
const NO_FOOTER: ReadonlySet<SkeletonKey> = new Set<SkeletonKey>(["login", "btaccount", "auth-form"]);

// Dev builds mark the skeleton with data-skeleton="<key>" (display: contents — no layout effect) so
// a test can tell WHICH skeleton is on screen.
function mark(key: SkeletonKey, node: React.ReactNode): React.ReactNode {
  if (process.env.NODE_ENV === "production") return node;
  return <div className="contents" data-skeleton={key}>{node}</div>;
}

// Renders the path-appropriate skeleton WITHOUT a NavbarSkeleton or FooterSkeleton wrapper.
// Use this inside ProtectedLayout (or any layout that already renders the real Navbar/Footer)
// to avoid showing two navbars during auth check.
export function RouteAwareContent() {
  const pathname = usePathname();
  const base = getBasePath(pathname, useStoreCode());
  const key = skeletonKeyFor(base);
  const view = useSearchParams()?.get("p"); // /btaccount?p=orders → the orders screen
  return <>{mark(key, renderSkeletonByKey(key, key === "btaccount" ? view : null))}</>;
}

// The full page: NavbarSkeleton + content + FooterSkeleton.
function SkeletonFrame({ keyOf, view }: { keyOf: SkeletonKey; view?: string | null }) {
  return (
    <div className="flex flex-col min-h-screen bg-white max-w-[1920px] mx-auto w-full">
      {/* The login page and /btaccount are standalone (no navbar) — match ProtectedLayout. */}
      {!STANDALONE.has(keyOf) && <NavbarSkeleton />}
      <main className="flex-1 flex flex-col w-full relative">
        {mark(keyOf, renderSkeletonByKey(keyOf, view))}
      </main>
      {!NO_FOOTER.has(keyOf) && <FooterSkeleton />}
    </div>
  );
}

// Full-page route-aware skeleton: NavbarSkeleton + content + FooterSkeleton.
// Use this where no parent layout is providing the real Navbar.
export function RouteAwareSkeleton() {
  const pathname = usePathname();
  const key = skeletonKeyFor(getBasePath(pathname, useStoreCode()));
  const view = useSearchParams()?.get("p"); // /btaccount?p=orders → the orders screen
  return <SkeletonFrame keyOf={key} view={key === "btaccount" ? view : null} />;
}

// What to show while the browser is leaving for `href` (after login, after opening a website, …):
// the skeleton of THAT page — not a fixed one. The store root ("/roya_en/") opens the first
// category, i.e. the product listing.
export function RedirectSkeleton({ href }: { href?: string | null }) {
  // The page we are leaving may be scrolled (clicking a card further down on /btaccount scrolls it).
  // The skeleton is drawn in that same document, so without this its header would sit cut off above
  // the screen and then jump when the next page loads. Always show it from the top.
  useLayoutEffect(() => { window.scrollTo({ top: 0, left: 0, behavior: "instant" }); }, []);
  const base = baseFromHref(href || "");
  // /btaccount?p=orders → the orders screen of /btaccount, plain /btaccount → its Dashboard
  const view = base.startsWith("/btaccount") ? new URLSearchParams((href || "").split("?")[1]?.split("#")[0] || "").get("p") : null;
  const frame = <SkeletonFrame keyOf={base === "/" ? "product-listing" : skeletonKeyFor(base)} view={view} />;
  // The skeletons pick their layout from the page's store code (Autoono shows lubricant columns, not tyre ones).
  // While leaving /btaccount the current page has no store, so use the one in the TARGET address.
  const targetStore = storeCodeFromPath(href || "");
  return targetStore && isAutoonoStore(targetStore)
    ? <StoreContext.Provider value={targetStore}>{frame}</StoreContext.Provider>
    : frame;
}
