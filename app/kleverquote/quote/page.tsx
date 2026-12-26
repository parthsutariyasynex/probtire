"use client";

// My Quote — Magento's own address /kleverquote/quote (Klever_Quotation). The customer's draft
// quote: change qty / price, remove a line, clear, then submit with an optional remark.
// Al-Talayi and Roya only; elsewhere (or for other roles) the page redirects home.
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import Link from "next/link";
import ConfirmDialog from "@/components/quote/ConfirmDialog";
import { X, Minus, Plus, FileText, ArrowRight } from "lucide-react";
import { toast } from "react-hot-toast";
import useSWR from "swr";
import Price from "@/app/components/Price";
import { QuoteSkeleton } from "@/components/skeletons";
import { quoteCall, refreshQuote, useCanRequestQuote, type QuoteMessage } from "@/hooks/useQuote";
import { useTranslation } from "@/hooks/useTranslation";
import { useLocalePath } from "@/hooks/useLocalePath";
import { redirectToLogin } from "@/utils/helpers";

type Item = { item_id: number; sku: string; name: string; qty: number; quote_price: number; row_total: number; image_url?: string; product_url?: string };
type Cart = {
    items_count: number; quote_id?: number; quote_number?: string; total_qty: number; quote_price_locked: boolean;
    totals?: { sub_total: number; vat_amount: number; grand_total: number };
    items: Item[];
};
type Result = { success: boolean; messages?: QuoteMessage[]; cart?: Cart; quote_number?: string };

export default function MyQuotePage() {
    const { t, isRtl } = useTranslation() as any;
    const router = useRouter();
    const lp = useLocalePath();
    const { status } = useSession();
    const can = useCanRequestQuote();
    const { data: cart, mutate, isLoading } = useSWR<Cart>(
        status === "authenticated" ? "quote:cart" : null, () => quoteCall<Cart>("cart"), { revalidateOnFocus: false });

    const [qty, setQty] = useState<Record<number, string>>({});
    const [price, setPrice] = useState<Record<number, string>>({});
    const [notes, setNotes] = useState("");
    const [busy, setBusy] = useState(false);

    useEffect(() => { if (status === "unauthenticated") redirectToLogin(router); }, [status, router]);
    // Reset the editable fields whenever the server cart changes.
    useEffect(() => { setQty({}); setPrice({}); }, [cart]);

    const items = cart?.items ?? [];
    const locked = !!cart?.quote_price_locked;

    const run = async (fn: () => Promise<Result>, okText?: string) => {
        if (busy) return;
        setBusy(true);
        try {
            const r = await fn();
            const msgs = r?.messages ?? [];
            if (r?.success) {
                if (r.cart) await mutate(r.cart, { revalidate: false });
                refreshQuote();
                const m = msgs.find((x) => x.type === "success")?.text || okText;
                if (m) toast.success(m);
            } else {
                toast.error(msgs.find((x) => x.type === "error")?.text || msgs[0]?.text || t("quote.failed"));
            }
            return r;
        } catch (e: any) {
            toast.error(e?.message || t("quote.failed"));
        } finally {
            setBusy(false);
        }
    };

    const update = () => run(() => quoteCall<Result>("update-items", {
        items: items.map((i) => ({
            item_id: i.item_id,
            qty: Number(qty[i.item_id] ?? i.qty),
            ...(locked ? {} : { quote_price: Number(price[i.item_id] ?? i.quote_price) }),
        })),
    }));
    const remove = (id: number) => run(() => quoteCall<Result>("remove-item", { item_id: id }));
    const clear = () => run(() => quoteCall<Result>("clear"));
    const [confirming, setConfirming] = useState(false);
    const submit = async () => {
        const r = await run(() => quoteCall<Result>("submit", { notes: notes.trim() || undefined }));
        setConfirming(false);
        if (r?.success) {
            try { sessionStorage.setItem("quote:last", r.quote_number || ""); } catch { /* private mode */ }
            router.push(lp("/kleverquote/quote/success"));
        }
    };

    if (status === "loading" || isLoading) return <QuoteSkeleton />;
    if (status === "authenticated" && !can) {
        return <div className="min-h-screen bg-white py-16 text-center text-body-lg text-black">{t("quote.unavailable")}</div>;
    }

    const totals = cart?.totals;
    const head = "text-caption font-bold text-black uppercase tracking-widest";
    const setQ = (i: Item, n: number) => { if (n >= 1) setQty({ ...qty, [i.item_id]: String(n) }); };

    if (items.length === 0) {
        return (
            <div className="bg-white min-h-screen" dir={isRtl ? "rtl" : "ltr"}>
                <div className="max-w-7xl mx-auto py-12 md:py-24 px-4 md:px-6 text-center">
                    <FileText size={64} className="mx-auto text-gray-200 mb-6" />
                    <h1 className="text-xl md:text-2xl font-bold text-gray-900 uppercase tracking-widest mb-4">{t("quote.empty")}</h1>
                    <Link href={lp("/products")} className="inline-flex items-center gap-2 text-brand-yellow-dark font-bold hover:underline">
                        {t("quote.continueShopping")} <ArrowRight size={16} />
                    </Link>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-[#FDFDFD] pb-4 lg:pb-10" dir={isRtl ? "rtl" : "ltr"}>
            <div className="w-full px-3 lg:px-12 pt-4 md:pt-8">
                <div className="mb-4 md:mb-8 text-center">
                    <h1 className="text-xl md:text-2xl font-bold text-gray-900 uppercase tracking-tight mb-2">{t("quote.myQuote")}</h1>
                    <div className="h-1 w-12 bg-brand-yellow mx-auto"></div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 xl:gap-16 items-start">
                    <div className="lg:col-span-8 xl:col-span-9 flex flex-col min-w-0">
                        {/* Table header */}
                        <div className="hidden lg:flex sticky top-0 z-20 bg-white border border-[#ddd] rounded-sm items-center py-4 px-10 mb-3 shadow-sm">
                            <div className={`w-[34%] ${head}`}>{t("quote.item")}</div>
                            <div className={`w-[14%] text-center ${head}`}>{t("quote.price")}</div>
                            <div className={`w-[20%] text-center ${head}`}>{t("quote.qty")}</div>
                            <div className={`w-[16%] text-center ${head}`}>{t("quote.quotePrice")}</div>
                            <div className={`w-[16%] ltr:text-right rtl:text-left ${head}`}>{t("quote.itemsTotal")}</div>
                        </div>

                        <div className={`space-y-3 pb-4 ${busy ? "opacity-70 pointer-events-none" : ""}`}>
                            {items.map((i) => {
                                const q = Number(qty[i.item_id] ?? i.qty);
                                return (
                                    <div key={i.item_id} className="relative bg-white border border-[#ddd] rounded-sm p-2 hover:shadow-xl hover:shadow-gray-100/50 transition-all duration-500 group/item">
                                        <button
                                            onClick={() => remove(i.item_id)}
                                            className="absolute top-2 ltr:right-2 rtl:left-2 w-6 h-6 flex items-center justify-center bg-gray-50 text-gray-400 rounded-full transition-all z-10 cursor-pointer hover:bg-[#FF4444] hover:text-white hover:scale-110 active:scale-95 lg:opacity-0 group-hover/item:opacity-100 shadow-sm border border-gray-100"
                                            title={t("quote.remove")}
                                            aria-label={t("quote.remove")}
                                        >
                                            <X size={10} strokeWidth={4} />
                                        </button>

                                        <div className="flex flex-col lg:flex-row lg:items-center gap-3 lg:px-8">
                                            <div className="lg:w-[34%] flex items-center gap-4 min-w-0">
                                                <div className="w-12 h-12 bg-white flex items-center justify-center flex-shrink-0">
                                                    {i.image_url && <img src={i.image_url} alt={i.name} className="max-w-full max-h-full object-contain" />}
                                                </div>
                                                <div className="min-w-0">
                                                    <h3 className="text-xs xl:text-sm font-bold text-black uppercase tracking-wide overflow-hidden text-ellipsis whitespace-nowrap" dir="ltr" style={{ unicodeBidi: "isolate" }}>{i.name}</h3>
                                                    <span className="inline-block mt-1 text-[10px] font-semibold text-gray-500 bg-gray-50 border border-gray-200 px-1.5 py-0.5 rounded-sm uppercase">
                                                        {t("quote.sku")}: <span dir="ltr" style={{ unicodeBidi: "isolate" }}>{i.sku}</span>
                                                    </span>
                                                </div>
                                            </div>

                                            <div className="lg:w-[14%] flex lg:justify-center justify-between items-center">
                                                <span className="lg:hidden text-caption font-bold text-gray-500 uppercase">{t("quote.price")}</span>
                                                <span className="text-xs xl:text-sm font-bold text-black"><Price amount={i.quote_price} /></span>
                                            </div>

                                            <div className="lg:w-[20%] flex lg:justify-center justify-between items-center">
                                                <span className="lg:hidden text-caption font-bold text-gray-500 uppercase">{t("quote.qty")}</span>
                                                <div className="flex items-center border border-gray-200 bg-white rounded-sm shadow-sm overflow-hidden focus-within:ring-2 focus-within:ring-brand-yellow transition-all">
                                                    <button onClick={() => setQ(i, q - 1)} disabled={q <= 1} className="w-7 h-7 flex items-center justify-center hover:bg-brand-yellow text-black transition-all disabled:opacity-20 active:scale-95"><Minus size={11} strokeWidth={3} /></button>
                                                    <input
                                                        inputMode="numeric"
                                                        value={qty[i.item_id] ?? String(i.qty)}
                                                        onChange={(e) => setQty({ ...qty, [i.item_id]: e.target.value.replace(/\D/g, "") })}
                                                        className="w-10 h-7 border-x border-gray-50 text-center text-xs font-bold text-gray-900 outline-none"
                                                    />
                                                    <button onClick={() => setQ(i, q + 1)} className="w-7 h-7 flex items-center justify-center hover:bg-brand-yellow text-black transition-all active:scale-95"><Plus size={11} strokeWidth={3} /></button>
                                                </div>
                                            </div>

                                            <div className="lg:w-[16%] flex lg:justify-center justify-between items-center">
                                                <span className="lg:hidden text-caption font-bold text-gray-500 uppercase">{t("quote.quotePrice")}</span>
                                                <input
                                                    inputMode="decimal"
                                                    disabled={locked}
                                                    value={price[i.item_id] ?? Number(i.quote_price).toFixed(2)}
                                                    onChange={(e) => setPrice({ ...price, [i.item_id]: e.target.value.replace(/[^\d.]/g, "") })}
                                                    className="w-24 h-7 border border-gray-200 rounded-sm shadow-sm text-center text-xs font-bold text-gray-900 bg-white outline-none focus:ring-2 focus:ring-brand-yellow transition-all disabled:bg-gray-50 disabled:text-gray-400"
                                                />
                                            </div>

                                            <div className="lg:w-[16%] flex lg:justify-end justify-between items-center lg:pr-4">
                                                <span className="lg:hidden text-caption font-bold text-gray-500 uppercase">{t("quote.itemsTotal")}</span>
                                                <span className="text-sm xl:text-base font-bold text-black"><Price amount={i.row_total} /></span>
                                            </div>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>

                        {/* Actions bar */}
                        <div className="mt-6 flex flex-col md:flex-row justify-between items-center bg-white border border-[#ddd] px-5 py-3 rounded-sm gap-5">
                            <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-3 w-full md:w-auto">
                                <Link href={lp("/products")} className="w-full sm:w-auto sm:flex-1 md:flex-none min-h-[44px] flex items-center justify-center px-4 sm:px-6 py-3 leading-tight bg-black text-white text-xs font-bold uppercase tracking-[0.2em] hover:bg-gray-800 transition-all cursor-pointer rounded-sm text-center active:scale-95 shadow-sm">{t("quote.continueShopping")}</Link>
                                <button onClick={clear} disabled={busy} className="w-full sm:w-auto sm:flex-1 md:flex-none min-h-[44px] flex items-center justify-center px-4 sm:px-6 py-3 leading-tight bg-white text-black text-xs font-bold uppercase tracking-[0.2em] hover:bg-gray-50 transition-all border border-gray-200 cursor-pointer rounded-sm active:scale-95 shadow-sm disabled:opacity-60">{t("quote.clearQuote")}</button>
                                <button onClick={update} disabled={busy} className="w-full sm:w-auto sm:flex-1 md:flex-none min-h-[44px] flex items-center justify-center px-4 sm:px-6 py-3 leading-tight bg-brand-yellow text-on-brand text-xs font-bold uppercase tracking-[0.2em] hover:bg-brand-yellow-dark transition-all cursor-pointer rounded-sm active:scale-95 shadow-md shadow-black/5 disabled:opacity-60">{t("quote.updateQuote")}</button>
                            </div>
                            <div className="flex items-center gap-4">
                                <span className="text-micro font-bold text-black uppercase tracking-widest">{t("quote.totalQty")}</span>
                                <div className="w-8 h-8 bg-white border border-[#ddd] rounded-sm flex items-center justify-center shadow-sm">
                                    <span className="text-sm font-bold text-black">{cart?.total_qty ?? 0}</span>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Summary */}
                    <div className="lg:col-span-4 xl:col-span-3 z-10 w-full">
                        <div className="sm:sticky sm:top-28 self-start bg-white border border-[#ddd] rounded-sm shadow-sm overflow-hidden">
                            <div className="bg-[#e9e9eb] px-6 py-4 border-b border-[#ddd] text-center">
                                <h2 className="text-[14px] font-[800] text-black uppercase tracking-widest">{t("quote.summary")}</h2>
                            </div>
                            <div className="px-5 pt-2 pb-5 flex flex-col">
                                <div className="flex justify-between items-center py-3">
                                    <span className="text-[13px] font-[800] text-black uppercase">{t("quote.itemsTotal")}</span>
                                    <span className="text-[14px] font-[800] text-black"><Price amount={totals?.sub_total ?? 0} /></span>
                                </div>
                                <div className="flex justify-between items-center py-3">
                                    <span className="text-[13px] font-[800] text-black">{t("quote.vat")}</span>
                                    <span className="text-[14px] font-[800] text-black"><Price amount={totals?.vat_amount ?? 0} /></span>
                                </div>
                                <div className="flex justify-between items-center py-3 border-y border-[#ddd] my-2">
                                    <span className="text-[13px] font-[800] text-black">{t("quote.grandTotal")}</span>
                                    <Price amount={totals?.grand_total ?? 0} symbolClassName="text-[14px] mr-1 font-[800] text-black" className="font-[800] text-black text-[16px] tracking-tight" />
                                </div>
                                <div className="mt-3 flex flex-col gap-2">
                                    <label className="text-[11px] font-[800] text-black uppercase tracking-wider">{t("quote.remarksOptional")}</label>
                                    <textarea
                                        value={notes}
                                        onChange={(e) => setNotes(e.target.value)}
                                        rows={4}
                                        className="w-full px-4 py-3 text-xs font-semibold text-black bg-white border border-gray-300 rounded-sm focus:border-black focus:outline-none transition-all resize-none"
                                    />
                                </div>
                                <div className="mt-4">
                                    <button
                                        onClick={() => setConfirming(true)}
                                        disabled={busy}
                                        className="w-full py-3.5 bg-brand-yellow text-on-brand text-[13px] font-[800] uppercase tracking-[0.1em] hover:bg-black hover:text-white active:scale-[0.98] transition-all duration-300 shadow-md rounded-sm flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                                    >
                                        {t("quote.submitQuote")} »
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
            <ConfirmDialog open={confirming} busy={busy} title={t("quote.confirmSubmitTitle")} message={t("quote.confirmSubmit")} onOk={submit} onCancel={() => setConfirming(false)} />
        </div>
    );
}
