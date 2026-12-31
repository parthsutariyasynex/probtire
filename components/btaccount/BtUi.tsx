"use client";

import React from "react";
import { ChevronLeft, ChevronRight, Inbox } from "lucide-react";
import { useTranslation } from "@/hooks/useTranslation";
import PortalDropdown from "@/components/PortalDropdown";

// Shared look of the /btaccount tables, filters and pager.

export const th = "px-4 py-3 ltr:text-left rtl:text-right whitespace-nowrap text-label font-bold uppercase tracking-wider";
export const td = "px-4 py-3 align-middle text-body text-gray-800";

// "Structured" table look of the site's own My Orders table (components/OrdersTable): yellow header,
// black bold uppercase labels, bordered cells, outlined status, text actions.
export const refTh = "px-2 xl:px-4 py-2 border border-[#ddd] whitespace-nowrap text-center first:ltr:text-left first:rtl:text-right";
/** Left-aligned variant (the attachments table). */
export const refThLeft = "px-3 py-2 border border-[#ddd] whitespace-nowrap ltr:text-left rtl:text-right text-body-sm";
export const refTdLeft = "px-3 py-2 border border-[#ddd] align-middle text-black text-body";
export const refTd = "px-2 xl:px-4 py-1.5 border border-[#ddd] align-middle text-black text-body";

/** White card with a soft shadow around a table / form. */
export function Card({ children }: { children: React.ReactNode }) {
    return <div className="bg-white rounded-md border border-gray-200 shadow-[0_2px_12px_rgba(0,0,0,0.05)] overflow-hidden">{children}</div>;
}

// Below md (mobile only) a `stack` table turns each row into a labelled card (td[data-label]) so nothing scrolls sideways.
const STACK = [
    "xl:[&_th]:!whitespace-normal xl:[&_th]:!px-2 xl:[&_td]:!px-2 max-md:block max-md:border-0",
    "max-md:[&_thead]:hidden max-md:[&_tbody]:block",
    "max-md:[&_tr]:block max-md:[&_tbody>tr]:mx-3 max-md:[&_tbody>tr]:my-3 max-md:[&_tbody>tr]:rounded-lg max-md:[&_tbody>tr]:border max-md:[&_tbody>tr]:border-gray-200 max-md:[&_tbody>tr]:bg-white max-md:[&_tbody>tr]:px-3 max-md:[&_tbody>tr]:py-1",
    "max-md:[&_td]:flex max-md:[&_td]:items-center max-md:[&_td]:justify-between max-md:[&_td]:gap-4 max-md:[&_td]:!border-0 max-md:[&_td]:border-b max-md:[&_td]:!px-0 max-md:[&_td]:!py-2 max-md:[&_td]:!text-end max-md:[&_td]:whitespace-normal max-md:[&_td]:break-words",
    "max-md:[&_td]:!max-w-none max-md:[&_td[data-block]]:!flex-col max-md:[&_td[data-block]]:!items-start max-md:[&_td[data-block]]:!gap-1 max-md:[&_td[data-block]]:!text-start",
    "max-md:[&_td:not(:last-child)]:!border-b max-md:[&_td:not(:last-child)]:!border-gray-100",
    "max-md:[&_td[data-label]]:before:content-[attr(data-label)] max-md:[&_td[data-label]]:before:shrink-0 max-md:[&_td[data-label]]:before:text-start max-md:[&_td[data-label]]:before:text-label max-md:[&_td[data-label]]:before:font-bold max-md:[&_td[data-label]]:before:uppercase max-md:[&_td[data-label]]:before:tracking-wider max-md:[&_td[data-label]]:before:text-gray-500",
].join(" ");

export function Table({ head, children, minWidth = 760, variant = "default", striped = false, stack = false }: { head: React.ReactNode; children: React.ReactNode; minWidth?: number; variant?: "default" | "ref"; /** Alternate row shading (ref variant). */ striped?: boolean; /** Card per row below xl instead of a sideways-scrolling table. */ stack?: boolean }) {
    const ref = variant === "ref";
    return (
        <div className={stack ? "md:overflow-x-auto" : "overflow-x-auto"}>
            <table className={`w-full border-collapse ${stack ? "md:min-w-(--bt-min-w)" : ""} ${ref ? "border border-[#ddd] text-left" : ""} ${stack ? STACK : ""}`} style={stack ? ({ "--bt-min-w": `${minWidth}px` } as React.CSSProperties) : { minWidth }}>
                <thead className={ref ? "" : "bg-gray-900 text-white"}>
                    <tr className={ref ? "bg-brand-yellow text-on-brand text-label uppercase font-bold tracking-widest" : undefined}>{head}</tr>
                </thead>
                <tbody className={ref
                    ? `[&>tr]:border-b [&>tr]:border-gray-200 [&>tr]:transition-colors [&>tr:hover]:bg-gray-50/50 ${striped ? "[&>tr:nth-child(even)]:bg-gray-50" : ""}`
                    : "divide-y divide-gray-100 [&>tr:nth-child(even)]:bg-gray-50/70 [&>tr]:transition-colors [&>tr:hover]:bg-brand-yellow-light/50"}>
                    {children}
                </tbody>
            </table>
        </div>
    );
}

export function SkeletonRows({ cols, rows = 8 }: { cols: number; rows?: number }) {
    return (
        <>
            {Array.from({ length: rows }).map((_, r) => (
                <tr key={r}>
                    {Array.from({ length: cols }).map((__, c) => (
                        <td key={c} className="px-4 py-4"><div className="h-3.5 rounded bg-gray-200 animate-pulse" style={{ width: `${55 + ((r * 7 + c * 13) % 40)}%` }} /></td>
                    ))}
                </tr>
            ))}
        </>
    );
}

export function Message({ error, empty, emptyText }: { error: string | null; empty: boolean; emptyText?: string }) {
    const { t } = useTranslation();
    if (!error && !empty) return null;
    return (
        <div className="flex flex-col items-center gap-2 py-14 text-center">
            <span className="flex h-12 w-12 items-center justify-center rounded-full bg-gray-100 text-gray-400"><Inbox size={22} /></span>
            <p className={`text-body-lg font-semibold ${error ? "text-red-600" : "text-gray-600"}`}>{error || emptyText || t("orders.noRecords")}</p>
        </div>
    );
}

/** Which website a row belongs to — kept on one line ("Al-Talayi"). */
export function WebsiteBadge({ name }: { name?: string | null }) {
    if (!name) return <span className="text-gray-400">—</span>;
    return (
        <span className="inline-flex items-center gap-2 whitespace-nowrap rounded-full bg-gray-100 py-1 ltr:pl-1 ltr:pr-3 rtl:pr-1 rtl:pl-3 text-body-sm font-semibold text-gray-800">
            <span className="flex h-5 w-5 flex-shrink-0 items-center justify-center rounded-full bg-brand-yellow text-[10px] font-bold text-on-brand">
                {name.trim().charAt(0).toUpperCase()}
            </span>
            {name}
        </span>
    );
}

/** Order / payment status as a coloured pill. */
export function StatusBadge({ value }: { value?: string | null }) {
    if (!value || value === "N/A") return <span className="text-gray-400">{value || "—"}</span>;
    const v = value.toLowerCase();
    const tone =
        /cancel|reject|declin|fail|overdue|unpaid|hold|block|void|return/.test(v) ? "bg-red-50 text-red-700 ring-red-200"
            : /complete|closed|deliver|paid|approved|success|shipped|confirmed/.test(v) ? "bg-green-50 text-green-700 ring-green-200"
                : /pend|process|new|open|partial|check|wait/.test(v) ? "bg-amber-50 text-amber-800 ring-amber-200"
                    : "bg-gray-100 text-gray-700 ring-gray-200";
    return <span className={`inline-block whitespace-nowrap rounded-full px-2.5 py-1 text-label font-bold ring-1 ring-inset ${tone}`}>{value}</span>;
}

/** Outlined status label of the site's own orders table (same text as the API sends). */
export function OutlineStatus({ value }: { value?: string | null }) {
    if (!value || value === "N/A") return <span className="text-gray-400">{value || "—"}</span>;
    return <span className="inline-flex px-2 py-1 border border-borderStrong rounded-sm bg-white text-caption font-medium uppercase tracking-wider text-center text-black">{value}</span>;
}

/** "Page 1 of 3 (53 records)" + previous / next. */
export function Pager({ current, total, records, onChange }: { current: number; total: number; records: number; onChange: (page: number) => void }) {
    const { t } = useTranslation();
    if (records <= 0) return null;
    const btn = "flex h-9 w-9 items-center justify-center rounded-sm border border-gray-300 bg-white text-gray-700 hover:border-brand-yellow hover:bg-brand-yellow-light disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:border-gray-300 disabled:hover:bg-white transition-colors cursor-pointer";
    return (
        <div className="flex items-center justify-between gap-3 border-t border-gray-100 bg-white px-4 py-3">
            <p className="text-body-sm font-semibold text-gray-600">
                {t("btaccount.page")} {current} {t("btaccount.of")} {Math.max(1, total)} ({records} {t("btaccount.records")})
            </p>
            <div className="flex items-center gap-2">
                <button type="button" className={btn} disabled={current <= 1} onClick={() => onChange(current - 1)} aria-label={t("common.previous")}>
                    <ChevronLeft size={16} className="rtl:rotate-180" />
                </button>
                <button type="button" className={btn} disabled={current >= total} onClick={() => onChange(current + 1)} aria-label={t("common.next")}>
                    <ChevronRight size={16} className="rtl:rotate-180" />
                </button>
            </div>
        </div>
    );
}

// ── Filters ─────────────────────────────────────────────────────────────────
const control = "w-full h-10 px-3 rounded-sm border border-gray-300 bg-white text-body text-gray-800 focus:outline-none focus:border-brand-yellow focus:ring-2 focus:ring-brand-yellow/30 transition-all";

export function SelectField({ label, value, onChange, options, allLabel, noScroll = false }: {
    label: string; value: string; onChange: (v: string) => void; options: { value: string; label: string }[]; allLabel: string;
    /** List all options without a scroll bar (the Website filter has only a handful). */
    noScroll?: boolean;
}) {
    return (
        <label className="flex flex-col gap-1.5 min-w-0">
            <span className="text-label font-bold uppercase tracking-wider text-gray-600">{label}</span>
            <PortalDropdown
                value={value}
                onChange={onChange}
                options={[{ value: "", label: allLabel }, ...options]}
                placeholder={allLabel}
                compact
                yellow
                noScroll={noScroll}
            />
        </label>
    );
}

export function TextField({ label, value, onChange, onEnter }: { label: string; value: string; onChange: (v: string) => void; onEnter: () => void }) {
    return (
        <label className="flex flex-col gap-1.5 min-w-0">
            <span className="text-label font-bold uppercase tracking-wider text-gray-600">{label}</span>
            <input
                value={value}
                maxLength={50}
                onChange={(e) => onChange(e.target.value.replace(/[^A-Za-z0-9_-]/g, ""))}
                onKeyDown={(e) => { if (e.key === "Enter") onEnter(); }}
                className={control}
            />
        </label>
    );
}

export function DateField({ label, value, onChange, onEnter, min, max }: { label: string; value: string; onChange: (v: string) => void; onEnter: () => void; min?: string; max?: string }) {
    return (
        <label className="flex flex-col gap-1.5 min-w-0">
            <span className="text-label font-bold uppercase tracking-wider text-gray-600">{label}</span>
            <input
                type="date"
                value={value}
                min={min || undefined}
                max={max || undefined}
                onChange={(e) => onChange(e.target.value)}
                onKeyDown={(e) => { if (e.key === "Enter") onEnter(); }}
                className={control}
            />
        </label>
    );
}

/** Filter bar: fields first, Search / Reset right after them (a short field keeps the buttons next to it). */
export function FilterBar({ children, onSearch, onReset, oneRow = false, shortField = false }: { children: React.ReactNode; onSearch: () => void; onReset: () => void; /** Fields + Search + Reset on one line (wide screens). */ oneRow?: boolean; /** One short field on the left, Search + Reset pushed to the right (wide screens). */ shortField?: boolean }) {
    const { t } = useTranslation();
    return (
        <div className="mb-4 rounded-md border border-gray-200 bg-white p-4 shadow-[0_2px_12px_rgba(0,0,0,0.04)]">
            <div className={oneRow ? "xl:flex xl:items-end xl:gap-3" : undefined}>
            <div className={shortField
                ? "grid grid-cols-1 gap-3 sm:grid-cols-2 xl:flex-none xl:w-[280px] xl:grid-cols-1"
                : oneRow
                ? "grid grid-cols-1 gap-3 sm:grid-cols-2 xl:flex-1 xl:min-w-0 xl:grid-cols-[repeat(auto-fit,minmax(112px,1fr))]"
                : "grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4"}>{children}</div>
            <div className={`${oneRow ? "mt-4 xl:mt-0 xl:flex-shrink-0" : "mt-4"} flex flex-wrap items-center gap-2`}>
                <button type="button" onClick={onSearch}
                    className={`rounded-sm border border-black bg-black px-6 py-2 ${oneRow ? "xl:h-[40px] xl:py-0 xl:px-4" : ""} text-body-sm font-bold uppercase tracking-widest text-white hover:bg-brand-yellow hover:border-brand-yellow hover:text-on-brand transition-colors cursor-pointer active:scale-95`}>
                    {t("btaccount.search")}
                </button>
                <button type="button" onClick={onReset}
                    className={`rounded-sm border border-black bg-black px-6 py-2 ${oneRow ? "xl:h-[40px] xl:py-0 xl:px-4" : ""} text-body-sm font-bold uppercase tracking-widest text-white hover:bg-brand-yellow hover:border-brand-yellow hover:text-on-brand transition-colors cursor-pointer active:scale-95`}>
                    {t("btaccount.reset")}
                </button>
            </div>
            </div>
        </div>
    );
}
