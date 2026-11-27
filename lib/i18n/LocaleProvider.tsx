"use client";

import { createContext, useEffect } from "react";
import { usePathname } from "next/navigation";
import { Locale, defaultLocale } from "./config";
import { setClientStore } from "@/lib/store/client-store";
import { storeCodeFromPath } from "@/lib/store/website";

export const LocaleContext = createContext<Locale>(defaultLocale);
/** Magento store view code of the current URL (e.g. "roya_ar"). */
export const StoreContext = createContext<string>(defaultLocale);

/**
 * Locale + store code of the page, as the server resolved them from the URL's first
 * segment (middleware → x-locale / x-store → RootLayout). Both are fixed for the page:
 * switching website or language is a full page load.
 */
export function LocaleProvider({
    children,
    initialLocale,
    initialStore,
}: {
    children: React.ReactNode;
    initialLocale: Locale;
    initialStore?: string;
}) {
    const store = initialStore || initialLocale;
    // Record for plain helpers (api-client, utils) before any child effect runs.
    setClientStore(store, initialLocale);

    const pathname = usePathname();

    // A client-side navigation to another store code (e.g. a hard-coded link) needs the
    // server to resolve the new website/language — reload that URL once.
    useEffect(() => {
        const urlStore = storeCodeFromPath(window.location.pathname);
        if (urlStore && urlStore !== store) {
            // Guard against a reload loop if the server cannot resolve that code.
            const key = `store-reload:${window.location.pathname}`;
            try {
                if (Date.now() - Number(sessionStorage.getItem(key) || 0) < 10_000) return;
                sessionStorage.setItem(key, String(Date.now()));
            } catch { /* storage unavailable */ }
            window.location.reload();
        }
    }, [pathname, store]);

    return (
        <LocaleContext.Provider value={initialLocale}>
            <StoreContext.Provider value={store}>
                {children}
            </StoreContext.Provider>
        </LocaleContext.Provider>
    );
}
