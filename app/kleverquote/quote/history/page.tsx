"use client";

// My Quotations — Magento's own address /kleverquote/quote/history (Klever_Quotation).
// Filters (status, search, dates) + table + paging. Data: kleverQuotations.
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useSession } from "next-auth/react";
import useSWR from "swr";
import Sidebar from "@/components/Sidebar";
import PortalDropdown from "@/components/PortalDropdown";
import Pagination, { PAGINATION_MIN_RECORDS } from "@/components/Pagination";
import Price from "@/app/components/Price";
import { OrdersTableSkeleton } from "@/components/skeletons";
import { QuoteStatusBadge } from "@/components/quote/QuoteUi";
import { quoteCall } from "@/hooks/useQuote";
import { useTranslation } from "@/hooks/useTranslation";
import { useLocalePath } from "@/hooks/useLocalePath";
import { redirectToLogin } from "@/utils/helpers";

type Row = {
    quote_id: number; quote_number: string; customer_name?: string; customer_code?: string; company_name?: string;
    status: string; status_label: string; grand_total: number; order_number?: string; date?: string; created_at?: string;
    number_of_items?: number; approved_item_count?: number; pm_item_count?: number; pm_pending_count?: number;
};
type ListData = { role: string; total_count: number; page_size: number; current_page: number; total_pages: number; items: Row[]; status_options: { value: string; label: string }[] };
type Filter = { status: string; search: string; date_from: string; date_to: string };
const EMPTY: Filter = { status: "", search: "", date_from: "", date_to: "" };

export default function QuoteHistoryPage() {
    const { t, isRtl } = useTranslation() as any;
    const router = useRouter();
    const lp = useLocalePath();
    const { status } = useSession();
    const [draft, setDraft] = useState<Filter>(EMPTY);
    const [applied, setApplied] = useState<Filter>(EMPTY);
    const [page, setPage] = useState(1);

    useEffect(() => { if (status === "unauthenticated") redirectToLogin(router); }, [status, router]);

    const { data, error, isLoading } = useSWR<ListData>(
        status === "authenticated" ? ["quote:list", applied, page] : null,
        () => quoteCall<ListData>("list", {
            currentPage: page,
            filter: Object.fromEntries(Object.entries(applied).filter(([, v]) => v !== "")),
        }),
        { revalidateOnFocus: false, keepPreviousData: true },
    );

    const search = () => { setApplied(draft); setPage(1); };
    const reset = () => { setDraft(EMPTY); setApplied(EMPTY); setPage(1); };

    const label = "block text-xs font-bold text-black mb-1.5 uppercase tracking-wide";
    const field = "w-full h-[38px] px-3 bg-white border border-gray-300 text-xs text-black focus:outline-none focus:border-brand-yellow transition-colors rounded-md placeholder:text-gray-400";
    const statusOptions = [{ value: "", label: t("quote.all") }, ...(data?.status_options ?? []).map((o) => ({ value: o.value, label: o.label }))];
    const rows = data?.items ?? [];
    const viewHref = (r: Row) => lp(`/kleverquote/quote/view/id/${r.quote_id}`);
    const dateOf = (r: Row) => (r.created_at || r.date || "").slice(0, 10);
    const cell = "px-2 xl:px-4 py-1.5 border-r border-gray-200 text-black text-body text-center";
    const statusChip = (r: Row) => <QuoteStatusBadge status={r.status} label={r.status_label} large />;

    return (
        <div className="min-h-screen flex flex-col w-full bg-surface font-rubik" dir={isRtl ? "rtl" : "ltr"}>
            <div className="flex flex-col md:flex-row flex-1 w-full">
                <Sidebar />
                <main className="flex-1 min-w-0 w-full px-4 md:px-6 lg:px-8 py-4 md:py-6 lg:py-5 bg-white">
                    <div className="flex items-center gap-4 mb-5">
                        <h1 className="text-h3 md:text-[26px] font-bold text-black uppercase tracking-wide whitespace-nowrap">{t("quote.myQuotations")}</h1>
                    </div>

                    {/* Filters */}
                    <div className="bg-white p-3 md:p-4 rounded-md border border-gray-200 mb-4 overflow-visible w-full md:w-fit md:max-w-full">
                        <div className="flex flex-col md:flex-row gap-3 md:gap-4 md:items-end flex-wrap">
                            <div className="flex flex-col gap-1.5 w-full md:w-[200px] flex-shrink-0">
                                <label className="text-xs font-bold text-black uppercase tracking-wide">{t("quote.filterByStatus")}</label>
                                <PortalDropdown
                                    value={draft.status}
                                    onChange={(v) => setDraft({ ...draft, status: v })}
                                    options={statusOptions}
                                    compact
                                    yellow
                                    className="[&>button]:!h-[38px]"
                                />
                            </div>
                            <div className="w-full md:w-[300px] flex-shrink-0">
                                <label className={label}>{t("quote.filterBy")}</label>
                                <input
                                    type="text"
                                    value={draft.search}
                                    onChange={(e) => setDraft({ ...draft, search: e.target.value })}
                                    onKeyDown={(e) => { if (e.key === "Enter") search(); }}
                                    placeholder={t("quote.searchPlaceholder")}
                                    className={field}
                                />
                            </div>
                            <div className="w-full md:w-[160px] flex-shrink-0">
                                <label className={label}>{t("quote.dateFrom")}</label>
                                <input type="date" value={draft.date_from} onChange={(e) => setDraft({ ...draft, date_from: e.target.value })} className={field} />
                            </div>
                            <div className="w-full md:w-[160px] flex-shrink-0">
                                <label className={label}>{t("quote.dateTo")}</label>
                                <input type="date" value={draft.date_to} onChange={(e) => setDraft({ ...draft, date_to: e.target.value })} className={field} />
                            </div>
                            <div className="flex gap-2 w-full md:w-auto flex-shrink-0">
                                <button onClick={search} className="flex-1 md:flex-none h-[38px] px-6 bg-black hover:bg-brand-yellow text-white hover:text-on-brand text-xs font-bold uppercase tracking-wider transition-all rounded-md shadow-sm active:scale-95 cursor-pointer">{t("quote.search")}</button>
                                <button onClick={reset} className="flex-1 md:flex-none h-[38px] px-6 bg-black hover:bg-brand-yellow text-white hover:text-on-brand text-xs font-bold uppercase tracking-wider transition-all rounded-md shadow-sm active:scale-95 border border-black hover:border-brand-yellow cursor-pointer">{t("quote.reset")}</button>
                            </div>
                        </div>
                    </div>

                    {data?.role === "product_manager" && (
                        <p className="mb-4 text-body text-black">{t("quote.pmListNote")}</p>
                    )}

                    {status === "loading" || (isLoading && !data) ? (
                        <OrdersTableSkeleton rows={8} />
                    ) : error ? (
                        <div className="py-12 bg-white border border-gray-100 rounded-lg shadow-sm px-4 md:px-10">
                            <div className="bg-red-50 border border-red-100 p-4 rounded-md text-red-700 text-body-lg font-medium">{t("quote.failed")}</div>
                        </div>
                    ) : rows.length === 0 ? (
                        <div className="py-12 bg-white border border-gray-100 rounded-lg shadow-sm px-4 md:px-10">
                            <div className="flex items-center gap-3 bg-[#fef9c3] border border-[#fef08a] p-4 rounded-md text-[#854d0e]">
                                <span className="text-body-lg font-medium">{t("quote.noQuotes")}</span>
                            </div>
                        </div>
                    ) : (
                        <div className={isLoading ? "opacity-60 transition-opacity duration-200" : "transition-opacity duration-200"}>
                            {/* Desktop table */}
                            <div className="hidden 2xl:block overflow-x-auto">
                                <table className="w-full text-body text-left border-collapse min-w-[1000px] border border-[#ddd]">
                                    <thead>
                                        <tr className="bg-brand-yellow text-on-brand text-label uppercase font-bold tracking-widest">
                                            {[
                                                ["quote.colQuote", ""], ["quote.colCustomer", "text-center"], ["quote.colCompany", "text-center"],
                                                ["quote.colQuoteItems", "text-center"], ["quote.colApprovedItems", "text-center"],
                                                ["quote.colCreated", "text-center whitespace-nowrap"], ["quote.colGrandTotal", "text-center whitespace-nowrap"],
                                                ["quote.colStatus", "text-center"], ["quote.colAction", "text-center"],
                                            ].map(([k, c]) => (
                                                <th key={k} className={`px-2 xl:px-4 py-2 border border-[#ddd] ${c}`}>{t(k)}</th>
                                            ))}
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {rows.map((r) => (
                                            <tr key={r.quote_id} className={`border-b border-gray-200 transition-colors ${(r.pm_pending_count ?? 0) > 0 ? "bg-brand-yellow/10 hover:bg-brand-yellow/20" : "hover:bg-gray-50/50"}`}>
                                                <td className="px-2 xl:px-4 py-1.5 border-r border-gray-200 text-black text-body-lg font-medium whitespace-nowrap">
                                                    <Link href={viewHref(r)} className="text-black hover:text-brand-yellow hover:underline underline-offset-2 transition-colors" dir="ltr">{r.quote_number}</Link>
                                                </td>
                                                <td className={cell}>
                                                    <div dir="ltr">{r.customer_code || "—"}</div>
                                                    {r.customer_name && <div className="text-caption text-gray-500">{r.customer_name}</div>}
                                                </td>
                                                <td className={cell}>{r.company_name || "—"}</td>
                                                <td className={cell}>{data?.role === "product_manager" ? (r.pm_item_count ?? 0) : (r.number_of_items ?? 0)}</td>
                                                <td className={cell}>{r.approved_item_count ?? 0}</td>
                                                <td className={`${cell} whitespace-nowrap`} dir="ltr">{dateOf(r)}</td>
                                                <td className={`${cell} whitespace-nowrap`}><Price amount={r.grand_total} /></td>
                                                <td className="px-2 xl:px-4 py-1.5 border-r border-gray-200 text-center">{statusChip(r)}</td>
                                                <td className="px-2 xl:px-4 py-1.5 text-center">
                                                    <Link href={viewHref(r)} className="text-body-sm font-medium uppercase tracking-wide text-black hover:text-brand-yellow hover:underline underline-offset-2 transition-colors">{t("quote.view")}</Link>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>

                            {/* Mobile cards */}
                            <div className="2xl:hidden grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-3 items-start">
                                {rows.map((r) => (
                                    <div key={r.quote_id} className="border border-gray-200 rounded-lg bg-white p-4 space-y-3">
                                        <div className="flex items-center justify-between">
                                            <Link href={viewHref(r)} className="text-body font-medium text-gray-800 hover:text-brand-yellow hover:underline underline-offset-2" dir="ltr">#{r.quote_number}</Link>
                                            <span className="text-body-sm text-gray-800" dir="ltr">{dateOf(r)}</span>
                                        </div>
                                        <div>
                                            {statusChip(r)}
                                        </div>
                                        {[
                                            [t("quote.colCustomer"), r.customer_code || r.customer_name || ""],
                                            [t("quote.colCompany"), r.company_name || ""],
                                            [t("quote.colQuoteItems"), String(r.number_of_items ?? 0)],
                                            [t("quote.colApprovedItems"), String(r.approved_item_count ?? 0)],
                                        ].filter(([, v]) => v).map(([k, v]) => (
                                            <div key={k} className="flex justify-between text-body-sm"><span className="text-gray-700">{k}</span><span className="text-black">{v}</span></div>
                                        ))}
                                        <div className="flex justify-between text-body-sm"><span className="text-gray-700">{t("quote.colGrandTotal")}</span><span className="text-gray-800 font-medium price currency-riyal"><Price amount={r.grand_total} /></span></div>
                                        <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-gray-100 text-body-sm">
                                            <Link href={viewHref(r)} className="text-brand-yellow font-medium hover:underline underline-offset-2 transition-colors">{t("quote.view")}</Link>
                                        </div>
                                    </div>
                                ))}
                            </div>

                            {data && data.total_count > 0 && (
                                <Pagination
                                    currentPage={data.current_page}
                                    totalPages={data.total_pages}
                                    totalItems={data.total_count}
                                    pageSize={data.page_size}
                                    onPageChange={setPage}
                                    hidePageButtons={data.total_count <= PAGINATION_MIN_RECORDS}
                                />
                            )}
                        </div>
                    )}
                </main>
            </div>
        </div>
    );
}
