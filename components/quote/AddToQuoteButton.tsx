"use client";
import { useState } from "react";
import { FileText, Check } from "lucide-react";
import { toast } from "react-hot-toast";
import { quoteCall, refreshQuote, type QuoteMessage } from "@/hooks/useQuote";
import { useTranslation } from "@/hooks/useTranslation";

// "Add to Quote" icon in product lists. The parent shows it only when the product's
// klever_can_add_to_quote is true (Al-Talayi / Roya customer + stock); Magento checks again.
export default function AddToQuoteButton({ sku, qty, size = "md" }: { sku: string; qty: number; size?: "md" | "sm" }) {
    const { t } = useTranslation();
    const [busy, setBusy] = useState(false);
    const [done, setDone] = useState(false);

    const add = async () => {
        if (busy) return;
        setBusy(true);
        try {
            const r = await quoteCall<{ success: boolean; messages?: QuoteMessage[] }>("add", { sku, qty: qty > 0 ? qty : 1 });
            const msgs = r?.messages ?? [];
            if (r?.success) {
                toast.success(msgs.find((m) => m.type === "success")?.text || t("quote.added"));
                setDone(true);
                setTimeout(() => setDone(false), 2000);
                refreshQuote();
            } else {
                toast.error(msgs.find((m) => m.type === "error")?.text || msgs[0]?.text || t("quote.addFailed"));
            }
        } catch (e: any) {
            toast.error(e?.message || t("quote.addFailed"));
        } finally {
            setBusy(false);
        }
    };

    const cls = size === "sm" ? "w-9 h-8 rounded-sm shadow-md" : "w-9 h-9 rounded-none";
    return (
        <button
            type="button"
            onClick={add}
            disabled={busy}
            title={t("quote.addToQuote")}
            aria-label={t("quote.addToQuote")}
            className={`${cls} flex-shrink-0 flex items-center justify-center cursor-pointer active:scale-95 transition-colors disabled:opacity-60 ${done ? "bg-green-500 text-white" : "bg-black text-white hover:bg-gray-800"}`}
        >
            {done ? <Check size={15} strokeWidth={3} /> : <FileText size={15} strokeWidth={2.5} />}
        </button>
    );
}
