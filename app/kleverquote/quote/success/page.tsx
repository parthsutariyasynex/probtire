"use client";

// Quote submitted — Magento's own address /kleverquote/quote/success. Shows the number of the quote
// just submitted (kept in sessionStorage by My Quote), with links to My Quotations / shopping.
import { useEffect, useState } from "react";
import Link from "next/link";
import { CheckCircle2 } from "lucide-react";
import { useTranslation } from "@/hooks/useTranslation";
import { useLocalePath } from "@/hooks/useLocalePath";

export default function QuoteSuccessPage() {
    const { t, isRtl } = useTranslation() as any;
    const lp = useLocalePath();
    const [number, setNumber] = useState("");
    useEffect(() => { try { setNumber(sessionStorage.getItem("quote:last") || ""); } catch { /* ignore */ } }, []);

    return (
        <div className="min-h-[70vh] bg-[#FDFDFD] px-4 py-10 md:py-14 font-rubik" dir={isRtl ? "rtl" : "ltr"}>
            <div className="max-w-2xl mx-auto">
                <div className="mb-8 text-center">
                    <h1 className="text-xl md:text-2xl font-bold text-gray-900 uppercase tracking-tight mb-2">{t("quote.submittedTitle")}</h1>
                    <div className="h-1 w-12 bg-brand-yellow mx-auto" />
                </div>
                <div className="bg-white border border-[#ddd] rounded-sm shadow-sm px-6 py-10 text-center">
                    <CheckCircle2 size={44} className="mx-auto text-brand-yellow mb-5" strokeWidth={2} />
                    <p className="text-h4 md:text-h3-sm font-bold text-black mb-4">{t("quote.thankYou")}</p>
                    {number && (
                        <p className="text-body-lg text-black mb-2">
                            {t("quote.yourNumber")} <span className="font-black" dir="ltr">{number}</span>
                        </p>
                    )}
                    <p className="text-body text-gray-500 mb-8">{t("quote.teamReview")}</p>
                    <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
                        <Link href={lp("/kleverquote/quote/history")} className="w-full sm:w-auto px-6 py-3 bg-brand-yellow text-on-brand text-xs font-bold uppercase tracking-[0.2em] hover:bg-black hover:text-white transition-all rounded-sm active:scale-95 shadow-md shadow-black/5">{t("quote.viewMyQuotations")}</Link>
                        <Link href={lp("/products")} className="w-full sm:w-auto px-6 py-3 bg-black text-white text-xs font-bold uppercase tracking-[0.2em] hover:bg-brand-yellow hover:text-on-brand transition-all rounded-sm active:scale-95 shadow-sm">{t("quote.continueShopping")}</Link>
                    </div>
                </div>
            </div>
        </div>
    );
}
