"use client";

import { useState, useEffect } from "react";
import {
    setLocaleCookie,
    locales,
    type Locale,
} from "@/lib/i18n/client";
import { defaultLocale, localeNames } from "@/lib/i18n/config";
import { getClientLang, getClientStoreCode } from "@/lib/store/client-store";
import { withStoreCode } from "@/lib/store/website";

/**
 * Same website, other UI language: the store view code Magento lists for it
 * (Site Login API), e.g. "roya_en" → "roya_ar". A plain language code maps to itself.
 */
async function storeCodeForLocale(currentStore: string, newLocale: Locale): Promise<string> {
    try {
        const res = await fetch(`/api/kleverapi/site-login/websites?lang=${newLocale}`, { cache: "no-store" });
        const data = await res.json();
        const site = (Array.isArray(data?.websites) ? data.websites : [])
            .find((w: any) => w?.store_codes && Object.values(w.store_codes).includes(currentStore));
        const code = site?.store_codes?.[newLocale];
        if (typeof code === "string" && code) return code;
    } catch { /* fall back to the language's default store view */ }
    return newLocale;
}

/**
 * Switch the UI language (shared by the navbar switcher and the login page link):
 * same website in the other language → full navigation to that store code's URL
 * (/roya_en/cart → /roya_ar/cart), so middleware resolves it fresh.
 */
export async function switchLocale(newLocale: Locale): Promise<void> {
    const currentStore = getClientStoreCode();
    const target = await storeCodeForLocale(currentStore, newLocale);

    // Remember the language for URLs typed without a store code.
    setLocaleCookie(newLocale);

    // Notify DirectionSync + data-fetching components instantly
    window.dispatchEvent(new CustomEvent("locale-changed", { detail: newLocale }));

    const current = `${window.location.pathname}${window.location.search}${window.location.hash}`;
    window.location.href = withStoreCode(current, target, currentStore);
}

/**
 * Language Switcher Component
 *
 * Uses useState + useEffect to avoid hydration mismatch:
 * - Server render: defaults to "en" (matches SSR)
 * - Client mount: reads actual locale from window.location.pathname
 */
export default function LanguageSwitcher() {
    // Start with default locale to match server render (prevents hydration mismatch)
    const [currentLocale, setCurrentLocale] = useState<Locale>(defaultLocale);

    // After hydration, read the real locale from the browser URL
    useEffect(() => {
        const locale = getClientLang();
        setCurrentLocale(locale);
    }, []);

    const handleSwitch = (newLocale: Locale) => {
        if (newLocale === currentLocale) return;
        switchLocale(newLocale);
    };

    return (
        <div className="lang-switch flex items-center gap-1 bg-gray-100 rounded-full p-0.5">
            {locales.map((locale) => (
                <button
                    key={locale}
                    onClick={() => handleSwitch(locale)}
                    className={`
            px-2 sm:px-3 py-1 sm:py-1.5 text-[11px] sm:text-xs font-semibold rounded-full transition-all duration-200
            ${currentLocale === locale
                            ? "bg-brand-yellow text-white shadow-sm"
                            : "text-gray-600 hover:text-gray-900 hover:bg-gray-200"
                        }
          `}
                    aria-label={`Switch to ${localeNames[locale]}`}
                    title={localeNames[locale]}
                >
                    {/* {locale === "en" ? "EN" : "عر"} */}
                    {locale === "en" ? "EN" : "AR"}

                </button>
            ))}
        </div>
    );
}
