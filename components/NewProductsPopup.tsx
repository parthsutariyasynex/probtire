"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import Price from "@/app/components/Price";
import { useTranslation } from "@/hooks/useTranslation";
import { getAuthToken } from "@/lib/api/api-client";
import { getClientLang, getClientStoreCode } from "@/lib/store/client-store";
import { magentoUrlToAppPath } from "@/lib/store/website";

// "New Products" popup shown once after login (Magento: kleverNewProducts) — on the first product listing
// the customer opens: the category's new products (one at a time) and a "View New Products" button that opens
// the category filtered to its new products (Magento's own view_all_url). Shown once per login and website;
// a different token (new login, "Login as") shows it again. Nothing is shown when there are no new products.

type NewProduct = {
    product_id: number;
    sku: string;
    name: string;
    product_url: string | null;
    image_url: string | null;
    final_price: number | null;
};
type NewProducts = { total_count: number; view_all_url: string | null; products: NewProduct[] };

const SEEN_KEY = "new-products-popup-seen";
const FALLBACK_IMAGE = "/logo/btire-logo-horizontal.svg";

export default function NewProductsPopup({ categoryId }: { categoryId: string | number | null }) {
    const { t, isRtl } = useTranslation();
    const [data, setData] = useState<NewProducts | null>(null);
    const [index, setIndex] = useState(0);
    const [open, setOpen] = useState(false);
    const askedRef = useRef<string | null>(null);

    useEffect(() => {
        const id = Number(categoryId);
        if (!id || askedRef.current === String(id)) return;
        askedRef.current = String(id);
        let cancelled = false;

        (async () => {
            const token = await getAuthToken();
            if (!token || cancelled) return;
            const store = getClientStoreCode();
            // One popup per login (token) and website.
            const seenValue = `${store}:${token.slice(-12)}`;
            try { if (sessionStorage.getItem(SEEN_KEY) === seenValue) return; } catch { /* storage unavailable */ }

            try {
                const res = await fetch(`/api/kleverapi/new-products?categoryId=${id}&pageSize=20`, {
                    headers: { Authorization: `Bearer ${token}`, "x-locale": getClientLang() },
                    cache: "no-store",
                });
                if (!res.ok || cancelled) return;
                const json: NewProducts = await res.json();
                if (cancelled || !Array.isArray(json?.products) || json.products.length === 0) return;
                try { sessionStorage.setItem(SEEN_KEY, seenValue); } catch { /* ignore */ }
                setData(json);
                setIndex(0);
                setOpen(true);
            } catch { /* no popup */ }
        })();

        return () => { cancelled = true; askedRef.current = null; };
    }, [categoryId]);

    const close = () => setOpen(false);

    // Esc closes, and the page behind does not scroll while the popup is open.
    useEffect(() => {
        if (!open) return;
        const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") close(); };
        document.addEventListener("keydown", onKey);
        const body = document.body;
        const prev = { overflow: body.style.overflow, paddingRight: body.style.paddingRight };
        const scrollbar = window.innerWidth - document.documentElement.clientWidth;
        body.style.overflow = "hidden";
        if (scrollbar > 0) body.style.paddingRight = `${scrollbar}px`;
        return () => {
            document.removeEventListener("keydown", onKey);
            body.style.overflow = prev.overflow;
            body.style.paddingRight = prev.paddingRight;
        };
    }, [open]);

    if (!open || !data) return null;

    const products = data.products;
    const p = products[Math.min(index, products.length - 1)];
    const store = getClientStoreCode();
    const locale = getClientLang();
    const productHref = p.product_url ? magentoUrlToAppPath(p.product_url, store, locale) : null;
    const viewAllHref = data.view_all_url ? magentoUrlToAppPath(data.view_all_url, store, locale) : null;
    const PrevIcon = isRtl ? ChevronRight : ChevronLeft;
    const NextIcon = isRtl ? ChevronLeft : ChevronRight;

    const image = (
        <img
            src={p.image_url || FALLBACK_IMAGE}
            alt={p.name}
            className="mx-auto max-h-[300px] w-auto max-w-full object-contain"
        />
    );

    return (
        <div
            className="fixed inset-0 z-[320] flex items-center justify-center overflow-y-auto overscroll-contain bg-black/50 p-4"
            onMouseDown={(e) => { if (e.target === e.currentTarget) close(); }}
            dir={isRtl ? "rtl" : "ltr"}
        >
            <div role="dialog" aria-modal="true" aria-label={t("newProducts.title")} className="relative w-full max-w-[625px] bg-white shadow-2xl font-rubik">
                <div className="relative flex min-h-[56px] items-center justify-center bg-brand-yellow px-14 py-3">
                    <h2 className="text-body-lg md:text-h4 font-semibold text-black text-center">{t("newProducts.title")}</h2>
                    <button
                        type="button"
                        onClick={close}
                        aria-label={t("newProducts.close")}
                        className="absolute top-1/2 -translate-y-1/2 ltr:right-3 rtl:left-3 h-8 w-8 rounded-full bg-white text-black flex items-center justify-center cursor-pointer hover:bg-black hover:text-white transition-colors"
                    >
                        <X size={18} />
                    </button>
                </div>

                <div className="relative px-6 pt-8 pb-6 text-center">
                    {products.length > 1 && (
                        <>
                            <button type="button" onClick={() => setIndex((i) => (i - 1 + products.length) % products.length)} aria-label={t("newProducts.previous")} className="absolute top-[150px] ltr:left-3 rtl:right-3 h-9 w-9 rounded-full border border-gray-300 bg-white flex items-center justify-center cursor-pointer hover:bg-brand-yellow hover:border-brand-yellow transition-colors">
                                <PrevIcon size={18} />
                            </button>
                            <button type="button" onClick={() => setIndex((i) => (i + 1) % products.length)} aria-label={t("newProducts.next")} className="absolute top-[150px] ltr:right-3 rtl:left-3 h-9 w-9 rounded-full border border-gray-300 bg-white flex items-center justify-center cursor-pointer hover:bg-brand-yellow hover:border-brand-yellow transition-colors">
                                <NextIcon size={18} />
                            </button>
                        </>
                    )}

                    {productHref ? <Link href={productHref} onClick={close} className="block">{image}</Link> : image}

                    <h3 className="mt-6 text-body-lg md:text-h4 font-normal text-black leading-snug break-words">
                        {productHref ? <Link href={productHref} onClick={close} className="hover:underline underline-offset-4">{p.name}</Link> : p.name}
                    </h3>
                    {p.final_price != null && (
                        <p className="mt-2 text-body-lg font-bold text-black"><Price amount={Number(p.final_price)} /></p>
                    )}

                    {products.length > 1 && (
                        <div className="mt-4 flex items-center justify-center gap-2" aria-hidden="true">
                            {products.map((_, i) => (
                                <span key={i} className={`h-2 w-2 rounded-full ${i === index ? "bg-black" : "bg-gray-300"}`} />
                            ))}
                        </div>
                    )}
                </div>

                {viewAllHref && (
                    <div className="border-t border-gray-200 px-6 py-5 text-center">
                        <Link
                            href={viewAllHref}
                            onClick={close}
                            className="inline-block h-[48px] px-8 leading-[48px] bg-brand-yellow text-black font-semibold uppercase tracking-wide transition-colors hover:bg-black hover:text-white"
                        >
                            {t("newProducts.viewAll")}
                        </Link>
                    </div>
                )}
            </div>
        </div>
    );
}
