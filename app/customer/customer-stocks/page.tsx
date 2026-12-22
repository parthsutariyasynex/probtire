"use client";

// Customer Stocks — same page as Magento's Klever_CustomerReport /customerstock/stock/index/:
// Year + Month + Customer → Search → grid (Item Code, Year, Name, Purchase Qty, Available Qty)
// → enter Available Qty → Submit. Like Magento, the search is kept in the URL
// (?year=&month=&customer=) so a reload shows the same grid.
// Data: kleverCustomerStockFilters / kleverCustomerStock, save: kleverSaveCustomerStock.

import PortalDropdown from "@/components/PortalDropdown";
import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import toast from "react-hot-toast";
import { AlertTriangle, AlertCircle } from "lucide-react";
import Sidebar from "@/components/Sidebar";
import { SidebarSkeleton, OrdersTableSkeleton } from "@/components/skeletons";
import { api } from "@/lib/api/api-client";
import { redirectToLogin } from "@/utils/helpers";
import { useTranslation } from "@/hooks/useTranslation";
import type {
    CustomerStockFilters,
    CustomerStockItem,
    CustomerStockReport,
    CustomerStockSaveInput,
    CustomerStockSaveResult,
} from "@/modules/customer-stock/types";

type SearchParams = { year: number; month: number; customer: number };

function readUrlSearch(): SearchParams | null {
    if (typeof window === "undefined") return null;
    const p = new URLSearchParams(window.location.search);
    const year = Number(p.get("year"));
    const month = Number(p.get("month"));
    const customer = Number(p.get("customer"));
    if (!Number.isInteger(year) || !Number.isInteger(month) || !Number.isInteger(customer) || !year || !month || !customer) return null;
    return { year, month, customer };
}

function writeUrlSearch(s: SearchParams) {
    const url = new URL(window.location.href);
    url.searchParams.set("year", String(s.year));
    url.searchParams.set("month", String(s.month));
    url.searchParams.set("customer", String(s.customer));
    window.history.replaceState(window.history.state, "", url.toString());
}

const qtyString = (v: number | null | undefined) => (v === null || v === undefined ? "" : String(v));

export default function CustomerStocksPage() {
    const router = useRouter();
    const { status } = useSession();
    const { isRtl } = useTranslation();
    const tr = (en: string, ar: string) => (isRtl ? ar : en);

    const [filters, setFilters] = useState<CustomerStockFilters | null>(null);
    const [loading, setLoading] = useState(true);
    const [loadError, setLoadError] = useState<string | null>(null);

    // Filter form
    const [year, setYear] = useState("");
    const [month, setMonth] = useState("");
    const [customer, setCustomer] = useState("");
    const [filterErrors, setFilterErrors] = useState<Record<string, boolean>>({});

    // Result
    const [searching, setSearching] = useState(false);
    const [searched, setSearched] = useState<SearchParams | null>(null);
    const [report, setReport] = useState<CustomerStockReport | null>(null);
    const [searchError, setSearchError] = useState<string | null>(null);
    const [qty, setQty] = useState<Record<string, string>>({});
    const [qtyErrors, setQtyErrors] = useState<Record<string, boolean>>({});
    const [saving, setSaving] = useState(false);

    const runSearch = useCallback(async (s: SearchParams) => {
        setSearching(true);
        setSearchError(null);
        setQtyErrors({});
        try {
            const data: CustomerStockReport = await api.get(
                `/kleverapi/customer-stock/search?customer_id=${s.customer}&year=${s.year}&month=${s.month}`,
            );
            setReport(data);
            setSearched(s);
            const initial: Record<string, string> = {};
            for (const it of data?.items || []) initial[it.sku] = qtyString(it.available_qty);
            setQty(initial);
        } catch (err: any) {
            setReport(null);
            setSearched(s);
            setSearchError(typeof err === "string" ? err : err?.message || "Request failed");
        } finally {
            setSearching(false);
        }
    }, []);

    const loadFilters = useCallback(async () => {
        try {
            setLoadError(null);
            const data: CustomerStockFilters = await api.get("/kleverapi/customer-stock");
            setFilters(data);
            const fromUrl = readUrlSearch();
            if (fromUrl) {
                setYear(String(fromUrl.year));
                setMonth(String(fromUrl.month));
                setCustomer(String(fromUrl.customer));
                runSearch(fromUrl);
            } else {
                setYear(String(data.default_year ?? data.years?.[0] ?? ""));
                setMonth(String(data.default_month ?? ""));
            }
        } catch (err: any) {
            setLoadError(typeof err === "string" ? err : err?.message || "Failed to load.");
        } finally {
            setLoading(false);
        }
    }, [runSearch]);

    useEffect(() => {
        if (status === "unauthenticated") {
            redirectToLogin(router);
            return;
        }
        if (status === "authenticated") loadFilters();
    }, [status, router, loadFilters]);

    const handleSearch = (ev: React.FormEvent) => {
        ev.preventDefault();
        const errs = { year: !year, month: !month, customer: !customer };
        setFilterErrors(errs);
        if (errs.year || errs.month || errs.customer) return;
        const s = { year: Number(year), month: Number(month), customer: Number(customer) };
        writeUrlSearch(s);
        runSearch(s);
    };

    const handleSave = async (ev: React.FormEvent) => {
        ev.preventDefault();
        if (!report || !searched || saving) return;

        // Only the rows the user filled in; each must be a number ≥ 0.
        const rows: { sku: string; available_qty: number }[] = [];
        const bad: Record<string, boolean> = {};
        for (const it of report.items) {
            const raw = (qty[it.sku] ?? "").trim();
            if (raw === "") continue;
            const n = Number(raw);
            if (!Number.isFinite(n) || n < 0) bad[it.sku] = true;
            else rows.push({ sku: it.sku, available_qty: n });
        }
        setQtyErrors(bad);
        if (Object.keys(bad).length) {
            toast.error(tr("Available Qty must be 0 or more.", "يجب أن تكون الكمية المتوفرة 0 أو أكثر."));
            return;
        }
        if (rows.length === 0) {
            toast.error(tr("Please enter Available Qty.", "يرجى إدخال الكمية المتوفرة."));
            return;
        }

        setSaving(true);
        try {
            const input: CustomerStockSaveInput = {
                customer_id: searched.customer,
                year: searched.year,
                month: searched.month,
                items: rows,
            };
            const result: CustomerStockSaveResult = await api.post("/kleverapi/customer-stock", { input });
            toast.success(result.message || tr("Saved.", "تم الحفظ."));
            // Refresh the grid from the returned report.
            const fresh = new Map((result.report?.items || []).map((i) => [i.sku, i]));
            if (fresh.size) {
                setReport((prev) => prev && ({
                    ...prev,
                    items: prev.items.map((it): CustomerStockItem => {
                        const f = fresh.get(it.sku);
                        return f ? { ...it, available_qty: f.available_qty, updated_at: f.updated_at, updated_by_name: f.updated_by_name } : it;
                    }),
                }));
                setQty((prev) => {
                    const next = { ...prev };
                    fresh.forEach((f, sku) => { next[sku] = qtyString(f.available_qty); });
                    return next;
                });
            }
        } catch (err: any) {
            toast.error(typeof err === "string" ? err : err?.message || tr("The stock could not be saved.", "تعذر حفظ المخزون."));
        } finally {
            setSaving(false);
        }
    };

    // ── Magento .kcs-* styles ───────────────────────────────────────────────────
    const labelClass = "font-semibold mb-1.5 text-[14px] text-[#333]";
    const controlClass = "w-full h-[38px] border border-[#c2c2c2] rounded-[1px] px-2.5 text-[14px] text-[#333] bg-white outline-none focus:border-[#999] focus:shadow-[0_0_3px_1px_#68a8e0]";
    const Req = () => <span className="text-[#e02b27]"> *</span>;
    const errBorder = (bad: boolean | undefined) => (bad ? " !border-[#ed8380]" : "");
    const btnClass = "bg-brand-yellow text-on-brand enabled:hover:bg-black enabled:hover:text-white transition-colors text-[14px] px-[30px] py-3 uppercase font-bold rounded-[3px] leading-normal disabled:opacity-60 disabled:cursor-not-allowed";
    const cell = "border border-[#e3e3e3] px-2 py-1.5 align-middle";
    const placeholder = tr("-- Please Select --", "--الرجاء الاختيار-");

    if (status === "loading" || loading) {
        return (
            <div className="flex flex-col lg:flex-row flex-1 min-h-0 w-full bg-white font-rubik">
                <SidebarSkeleton />
                <main className="flex-1 w-full min-w-0 px-4 md:px-6 lg:px-8 py-4 md:py-6 lg:py-5 bg-white">
                    <OrdersTableSkeleton />
                </main>
            </div>
        );
    }

    const items = report?.items || [];

    return (
        <div className="min-h-screen flex flex-col lg:flex-row flex-1 min-h-0 w-full bg-surface font-rubik">
            <Sidebar />

            <main className="flex-1 w-full min-w-0 px-4 md:px-6 lg:px-8 py-4 md:py-6 lg:py-5 bg-white" dir={isRtl ? "rtl" : "ltr"}>
                <h1 className="text-h3 md:text-h1-sm font-semibold text-black mb-5 uppercase tracking-tight">Customer Stocks</h1>

                {loadError || !filters ? (
                    <div className="border border-[#e3e3e3] p-6 text-[14px] text-[#333]">
                        <p className="mb-4">{loadError || "Customer stocks are not available."}</p>
                        <button type="button" onClick={() => { setLoading(true); loadFilters(); }} className="px-5 py-2 border border-[#c2c2c2] font-semibold hover:border-black">
                            {tr("Try again", "حاول مرة أخرى")}
                        </button>
                    </div>
                ) : (
                    <>
                        {/* Filter: Year + Month + Customer → Search */}
                        <form onSubmit={handleSearch} noValidate className="flex flex-wrap gap-3 items-end mb-6">
                            <div className="flex flex-col min-w-[140px]">
                                <label className={labelClass} htmlFor="kcs-year">{tr("Year", "السنة")}<Req /></label>
                                <PortalDropdown
                                    id="kcs-year"
                                    value={String(year)}
                                    onChange={(v) => { setYear(v); setFilterErrors((p) => ({ ...p, year: false })); }}
                                    options={(filters.years || []).map((y) => ({ value: String(y), label: String(y) }))}
                                    invalid={!!filterErrors.year}
                                    compact
                                />
                            </div>
                            <div className="flex flex-col min-w-[140px]">
                                <label className={labelClass} htmlFor="kcs-month">{tr("Month", "الشهر")}<Req /></label>
                                <PortalDropdown
                                    id="kcs-month"
                                    value={String(month)}
                                    onChange={(v) => { setMonth(v); setFilterErrors((p) => ({ ...p, month: false })); }}
                                    options={(filters.months || []).map((m) => ({ value: String(m.value), label: String(m.label) }))}
                                    invalid={!!filterErrors.month}
                                    compact
                                />
                            </div>
                            <div className="flex flex-col flex-1 min-w-[240px]">
                                <label className={labelClass} htmlFor="kcs-customer">{tr("Customer", "زبون")}<Req /></label>
                                <PortalDropdown
                                    id="kcs-customer"
                                    value={String(customer)}
                                    onChange={(v) => { setCustomer(v); setFilterErrors((p) => ({ ...p, customer: false })); }}
                                    options={[{ value: "", label: placeholder }, ...(filters.customers || []).map((c) => ({ value: String(c.customer_id), label: String(c.label) }))]}
                                    placeholder={placeholder}
                                    invalid={!!filterErrors.customer}
                                    compact
                                    searchable
                                />
                            </div>
                            <div className="flex flex-col">
                                <button type="submit" disabled={searching} className={btnClass}>
                                    {searching ? tr("Searching…", "جارٍ البحث…") : tr("Search", "بحث")}
                                </button>
                            </div>
                        </form>

                        {/* Result */}
                        {searched && !searching && (
                            searchError ? (
                                <div role="alert" className="flex items-center gap-3 bg-[#fae5e5] text-[#e02b27] px-4 py-3 text-[13px]">
                                    <AlertCircle size={22} className="flex-shrink-0 text-[#b30000]" aria-hidden="true" />
                                    <span>{searchError}</span>
                                </div>
                            ) : items.length === 0 ? (
                                <div role="status" className="flex items-center gap-3 bg-[#fdf0d5] text-[#6f4400] px-4 py-3 text-[13px]">
                                    <AlertTriangle size={22} className="flex-shrink-0 text-[#c07600]" aria-hidden="true" />
                                    <span>No completed orders found for this customer in the selected month.</span>
                                </div>
                            ) : (
                                <form onSubmit={handleSave} noValidate>
                                    <div className="overflow-x-auto">
                                        <table className="w-full border-collapse text-[13px] text-[#333] min-w-[640px]">
                                            <thead>
                                                <tr className="bg-[#f5f5f5]">
                                                    <th className={`${cell} ltr:text-left rtl:text-right font-semibold`}>{tr("Item Code", "رمز الصنف")}</th>
                                                    <th className={`${cell} ltr:text-left rtl:text-right font-semibold`}>{tr("Year", "السنة")}</th>
                                                    <th className={`${cell} ltr:text-left rtl:text-right font-semibold`}>{tr("Name", "الاسم")}</th>
                                                    <th className={`${cell} ltr:text-right rtl:text-left font-semibold`}>{tr("Purchase Qty", "كمية الشراء")}</th>
                                                    <th className={`${cell} ltr:text-right rtl:text-left font-semibold`}>{tr("Available Qty", "الكمية المتوفرة")}</th>
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {items.map((it) => (
                                                    <tr key={it.sku}>
                                                        <td className={cell}>{it.item_code}</td>
                                                        <td className={cell}>{it.product_year}</td>
                                                        <td className={cell}>{it.name}</td>
                                                        <td className={`${cell} ltr:text-right rtl:text-left`} dir="ltr">{it.purchase_qty ?? ""}</td>
                                                        <td className={`${cell} ltr:text-right rtl:text-left`}>
                                                            <input
                                                                type="number"
                                                                min={0}
                                                                step="any"
                                                                inputMode="decimal"
                                                                aria-label={`${tr("Available Qty", "الكمية المتوفرة")} ${it.item_code || it.sku}`}
                                                                value={qty[it.sku] ?? ""}
                                                                onChange={(e) => {
                                                                    setQty((p) => ({ ...p, [it.sku]: e.target.value }));
                                                                    setQtyErrors((p) => (p[it.sku] ? { ...p, [it.sku]: false } : p));
                                                                }}
                                                                className={`w-[110px] h-[32px] border border-[#c2c2c2] rounded-[1px] px-2 text-right text-[13px] outline-none focus:border-[#999]${errBorder(qtyErrors[it.sku])}`}
                                                                dir="ltr"
                                                            />
                                                            {it.updated_at && (
                                                                <div className="text-[11px] text-[#777] mt-0.5">
                                                                    <span dir="ltr">{it.updated_at}</span>{it.updated_by_name ? ` — ${it.updated_by_name}` : ""}
                                                                </div>
                                                            )}
                                                        </td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </table>
                                    </div>
                                    <div className="mt-4">
                                        <button type="submit" disabled={saving} className={btnClass}>
                                            {saving ? tr("Submitting…", "جارٍ الإرسال…") : tr("Submit", "إرسال")}
                                        </button>
                                    </div>
                                </form>
                            )
                        )}
                    </>
                )}
            </main>
        </div>
    );
}
