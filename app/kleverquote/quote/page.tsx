"use client";

// My Quote — Magento's own address /kleverquote/quote (Klever_Quotation). The customer's draft
// quote: change qty / price, remove a line, clear, then submit with an optional remark.
// Al-Talayi and Roya only; elsewhere (or for other roles) the page redirects home.
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { X } from "lucide-react";
import { toast } from "react-hot-toast";
import useSWR from "swr";
import Price from "@/app/components/Price";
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

const th = "px-3 py-4 text-label md:text-body font-bold text-black";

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
    const submit = async () => {
        const r = await run(() => quoteCall<Result>("submit", { notes: notes.trim() || undefined }), t("quote.submitted"));
        if (r?.success) { setNotes(""); await mutate(undefined, { revalidate: true }); }
    };

    if (status === "loading" || isLoading) {
        return <div className="flex-1 bg-surface py-10"><div className="max-w-[1300px] mx-auto px-4 animate-pulse space-y-4">
            <div className="h-10 w-48 bg-gray-200 mx-auto" /><div className="h-64 bg-gray-200" /></div></div>;
    }
    if (status === "authenticated" && !can) {
        return <div className="flex-1 bg-surface py-16 text-center text-body-lg text-black">{t("quote.unavailable")}</div>;
    }

    const totals = cart?.totals;
    return (
        <div className="flex-1 bg-surface font-rubik py-8 md:py-10" dir={isRtl ? "rtl" : "ltr"}>
            <div className="max-w-[1300px] mx-auto px-4 md:px-6">
                <h1 className="text-h2 md:text-h1-sm font-black text-black uppercase text-center mb-8">{t("quote.myQuote")}</h1>

                {items.length === 0 ? (
                    <div className="bg-white border border-[#ddd] p-10 text-center space-y-5">
                        <p className="text-body-lg text-black">{t("quote.empty")}</p>
                        <button onClick={() => router.push(lp("/"))} className="px-6 py-3 bg-black text-white text-label font-bold uppercase cursor-pointer">{t("quote.continueShopping")}</button>
                    </div>
                ) : (
                    <>
                        <div className="bg-white border border-[#ddd] overflow-x-auto">
                            <table className="w-full min-w-[720px]">
                                <thead className="bg-[#e0e0e0]">
                                    <tr>
                                        <th className={`${th} ltr:text-left rtl:text-right px-8`}>{t("quote.item")}</th>
                                        <th className={`${th} text-center`}>{t("quote.price")}</th>
                                        <th className={`${th} text-center`}>{t("quote.qty")}</th>
                                        <th className={`${th} text-center`}>{t("quote.quotePrice")}</th>
                                        <th className={`${th} text-center`}>{t("quote.itemsTotal")}</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {items.map((i) => (
                                        <tr key={i.item_id} className="border-t border-[#eee] relative">
                                            <td className="px-8 py-5">
                                                <div className="flex items-center gap-4">
                                                    {i.image_url && <img src={i.image_url} alt="" className="w-[52px] h-[64px] object-contain" />}
                                                    <div>
                                                        <p className="text-body font-bold text-black">{i.name}</p>
                                                        <p className="text-body text-black mt-3">{t("quote.sku")}: {i.sku}</p>
                                                    </div>
                                                </div>
                                            </td>
                                            <td className="text-center text-body text-black"><Price amount={i.quote_price} /></td>
                                            <td className="text-center">
                                                <input
                                                    inputMode="numeric"
                                                    value={qty[i.item_id] ?? String(i.qty)}
                                                    onChange={(e) => setQty({ ...qty, [i.item_id]: e.target.value.replace(/\D/g, "") })}
                                                    className="w-[100px] h-10 border border-[#ccc] text-center text-body text-black outline-none focus:border-brand-yellow"
                                                />
                                            </td>
                                            <td className="text-center">
                                                <input
                                                    inputMode="decimal"
                                                    disabled={locked}
                                                    value={price[i.item_id] ?? Number(i.quote_price).toFixed(2)}
                                                    onChange={(e) => setPrice({ ...price, [i.item_id]: e.target.value.replace(/[^\d.]/g, "") })}
                                                    className="w-[100px] h-10 border border-[#ccc] text-center text-body text-black outline-none focus:border-brand-yellow disabled:bg-[#eee] disabled:text-gray-500"
                                                />
                                            </td>
                                            <td className="text-center text-body font-medium text-black"><Price amount={i.row_total} /></td>
                                            <td className="w-0 p-0 relative">
                                                <button onClick={() => remove(i.item_id)} disabled={busy} aria-label={t("quote.remove")}
                                                    className="absolute top-0 ltr:right-0 rtl:left-0 w-8 h-8 flex items-center justify-center text-black hover:bg-[#eee] cursor-pointer"><X size={16} /></button>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                            <div className="border-t border-[#eee] py-5 flex flex-wrap items-center justify-center gap-4 px-4">
                                <button onClick={() => router.push(lp("/"))} className="px-5 py-3 bg-black text-white text-label font-bold uppercase cursor-pointer">{t("quote.continueShopping")}</button>
                                <button onClick={clear} disabled={busy} className="px-5 py-3 bg-[#eee] border border-[#ccc] text-black text-label font-bold uppercase cursor-pointer">{t("quote.clearQuote")}</button>
                                <button onClick={update} disabled={busy} className="px-5 py-3 bg-brand-yellow text-black text-label font-bold uppercase cursor-pointer">{t("quote.updateQuote")}</button>
                                <span className="text-label font-bold text-black uppercase ltr:ml-10 rtl:mr-10">{t("quote.totalQty")} {cart?.total_qty ?? 0}</span>
                            </div>
                        </div>

                        <div className="mt-8 flex ltr:justify-end rtl:justify-start">
                            <div className="w-full md:w-[389px]">
                                <div className="bg-[#e0e0e0] text-center py-4 text-body font-bold text-black uppercase">{t("quote.summary")}</div>
                                <div className="bg-[#f5f5f5] px-4 py-4 space-y-3 text-body font-bold text-black">
                                    <div className="flex justify-between"><span>{t("quote.itemsTotal")}</span><Price amount={totals?.sub_total ?? 0} /></div>
                                    <div className="flex justify-between"><span>{t("quote.vat")}</span><Price amount={totals?.vat_amount ?? 0} /></div>
                                    <div className="flex justify-between"><span>{t("quote.grandTotal")}</span><Price amount={totals?.grand_total ?? 0} /></div>
                                </div>
                                <label className="block mt-6 mb-1 text-body text-black">{t("quote.remarksOptional")}</label>
                                <textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={4}
                                    className="w-full border border-[#ccc] p-2 text-body text-black outline-none focus:border-brand-yellow" />
                                <button onClick={submit} disabled={busy} className="mt-4 w-full py-4 bg-brand-yellow text-black text-body font-black uppercase cursor-pointer disabled:opacity-60">{t("quote.submitQuote")}</button>
                            </div>
                        </div>
                    </>
                )}
            </div>
        </div>
    );
}
