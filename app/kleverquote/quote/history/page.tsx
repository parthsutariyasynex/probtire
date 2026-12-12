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
import Pagination from "@/components/Pagination";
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
    number_of_items?: number; approved_item_count?: number;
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

    const label = "text-body-lg font-bold text-black uppercase tracking-tight";
    const field = "w-full h-[42px] px-3 bg-surface-muted border border-gray-200 text-body text-gray-700 focus:outline-none focus:border-brand-yellow transition-colors rounded-xs";
    const th = "px-4 py-4 text-label font-black text-black uppercase tracking-widest";
    const statusOptions = [{ value: "", label: t("quote.all") }, ...(data?.status_options ?? []).map((o) => ({ value: o.value, label: o.label }))];
    const rows = data?.items ?? [];

    return (
        <div className="min-h-screen bg-white font-['Rubik'] pb-20" dir={isRtl ? "rtl" : "ltr"}>
            <div className="flex flex-1 min-h-0 w-full px-4 md:px-8 py-6 md:py-10">
                <div className="flex flex-1 flex-col lg:flex-row gap-6 md:gap-10 items-start w-full">
                    <Sidebar />
                    <main className="flex-1 w-full min-w-0">
                        <div className="flex items-center gap-4 mb-8">
                            <h1 className="text-xl font-bold text-black uppercase tracking-tight">{t("quote.myQuotations")}</h1>
                            <div className="h-[2px] flex-1 bg-gradient-to-r from-yellow-400 to-transparent" />
                        </div>

                        {/* Filters */}
                        <div className="mb-6 flex flex-wrap gap-x-5 gap-y-4 items-end">
                            <div className="flex flex-col gap-1.5 w-full sm:w-[200px]">
                                <label className={label}>{t("quote.filterByStatus")}</label>
                                <PortalDropdown yellow value={draft.status} onChange={(v) => setDraft({ ...draft, status: v })} options={statusOptions} />
                            </div>
                            <div className="flex-1 min-w-[220px]">
                                <label className={`block mb-1.5 ${label}`}>{t("quote.filterBy")}</label>
                                <input
                                    value={draft.search}
                                    onChange={(e) => setDraft({ ...draft, search: e.target.value })}
                                    onKeyDown={(e) => { if (e.key === "Enter") search(); }}
                                    placeholder={t("quote.searchPlaceholder")}
                                    className={field}
                                />
                            </div>
                            <div className="w-full sm:w-[170px]">
                                <label className={`block mb-1.5 ${label}`}>{t("quote.dateFrom")}</label>
                                <input type="date" value={draft.date_from} onChange={(e) => setDraft({ ...draft, date_from: e.target.value })} className={field} />
                            </div>
                            <div className="w-full sm:w-[170px]">
                                <label className={`block mb-1.5 ${label}`}>{t("quote.dateTo")}</label>
                                <input type="date" value={draft.date_to} onChange={(e) => setDraft({ ...draft, date_to: e.target.value })} className={field} />
                            </div>
                            <div className="flex gap-2.5">
                                <button onClick={search} className="h-[42px] px-8 bg-black text-white text-body font-bold uppercase tracking-widest hover:bg-gray-800 transition-colors rounded-xs cursor-pointer">{t("quote.search")}</button>
                                <button onClick={reset} className="h-[42px] px-8 bg-black text-white text-body font-bold uppercase tracking-widest hover:bg-gray-800 transition-colors rounded-xs cursor-pointer">{t("quote.reset")}</button>
                            </div>
                        </div>

                        {status === "loading" || (isLoading && !data) ? (
                            <OrdersTableSkeleton rows={8} />
                        ) : error ? (
                            <p className="text-center py-16 text-red-500 text-body-lg font-medium">{t("quote.failed")}</p>
                        ) : rows.length === 0 ? (
                            <p className="text-center py-16 text-gray-500 text-body-lg">{t("quote.noQuotes")}</p>
                        ) : (
                            <>
                                <div className="overflow-x-auto border border-subtle bg-white">
                                    <table className="w-full text-body border-collapse min-w-[1000px]">
                                        <thead>
                                            <tr className="bg-gray-50/80 border-b border-subtle h-[56px]">
                                                <th className={`${th} ltr:text-left rtl:text-right`}>{t("quote.colQuote")}</th>
                                                <th className={`${th} text-center`}>{t("quote.colCustomer")}</th>
                                                <th className={`${th} text-center`}>{t("quote.colCompany")}</th>
                                                <th className={`${th} text-center`}>{t("quote.colQuoteItems")}</th>
                                                <th className={`${th} text-center`}>{t("quote.colApprovedItems")}</th>
                                                <th className={`${th} text-center whitespace-nowrap`}>{t("quote.colCreated")}</th>
                                                <th className={`${th} ltr:text-right rtl:text-left whitespace-nowrap`}>{t("quote.colGrandTotal")}</th>
                                                <th className={`${th} text-center`}>{t("quote.colStatus")}</th>
                                                <th className={`${th} text-center`}>{t("quote.colAction")}</th>
                                            </tr>
                                        </thead>
                                        <tbody className={isLoading ? "opacity-60" : ""}>
                                            {rows.map((r) => (
                                                <tr key={r.quote_id} className="border-t border-gray-100 hover:bg-gray-50/60 transition-colors">
                                                    <td className="px-4 py-3 font-semibold text-black whitespace-nowrap" dir="ltr">{r.quote_number}</td>
                                                    <td className="px-4 py-3 text-center text-black">
                                                        <div className="font-semibold" dir="ltr">{r.customer_code || "—"}</div>
                                                        {r.customer_name && <div className="text-caption text-gray-500">{r.customer_name}</div>}
                                                    </td>
                                                    <td className="px-4 py-3 text-center text-black">{r.company_name || "—"}</td>
                                                    <td className="px-4 py-3 text-center text-black">{r.number_of_items ?? 0}</td>
                                                    <td className="px-4 py-3 text-center text-black">{r.approved_item_count ?? 0}</td>
                                                    <td className="px-4 py-3 text-center text-black whitespace-nowrap" dir="ltr">{(r.created_at || r.date || "").slice(0, 10)}</td>
                                                    <td className="px-4 py-3 ltr:text-right rtl:text-left font-semibold text-black whitespace-nowrap"><Price amount={r.grand_total} /></td>
                                                    <td className="px-4 py-3 text-center"><QuoteStatusBadge status={r.status} label={r.status_label} /></td>
                                                    <td className="px-4 py-3 text-center">
                                                        <Link href={lp(`/kleverquote/quote/view/id/${r.quote_id}`)} className="font-bold text-black underline-offset-4 hover:underline hover:text-brand-yellow-dark transition-colors">{t("quote.view")}</Link>
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                                {data && data.total_pages > 1 && (
                                    <Pagination currentPage={data.current_page} totalPages={data.total_pages} totalItems={data.total_count} pageSize={data.page_size} onPageChange={setPage} />
                                )}
                            </>
                        )}
                    </main>
                </div>
            </div>
        </div>
    );
}
