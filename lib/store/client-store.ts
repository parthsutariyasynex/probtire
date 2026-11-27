// Browser: store view code + UI language of the current page, from its URL.
//
// The page URL starts with Magento's store code (/roya_ar/…). Middleware knows which
// language that code is (Site Login API) and the root layout hands both values to
// LocaleProvider, which records them here — so plain (non-React) helpers can read them.
// A website or language switch is always a full page load, so they never go stale.

import { defaultLocale, isValidLocale, type Locale } from "@/lib/i18n/config";
import { storeCodeFromPath, withStoreCode } from "@/lib/store/website";

let current: { store: string; locale: Locale } | null = null;

/** Called by LocaleProvider with the values the server rendered for this URL. */
export function setClientStore(store: string, locale: Locale): void {
    // Browser only — on the server this module is shared by all requests.
    if (typeof window !== "undefined") current = { store, locale };
}

/** UI language of the current page. */
export function getClientLang(): Locale {
    if (current) return current.locale;
    if (typeof document !== "undefined") {
        const lang = document.documentElement.lang;
        if (isValidLocale(lang)) return lang;
    }
    return defaultLocale;
}

/** Magento store view code of the current page (first segment of its URL). */
export function getClientStoreCode(): string {
    if (typeof window !== "undefined") {
        const fromUrl = storeCodeFromPath(window.location.pathname);
        if (fromUrl && (!current || fromUrl === current.store)) return fromUrl;
    }
    return current?.store || getClientLang();
}

/** App path in the current store: "/cart" → "/roya_ar/cart". */
export function storePath(path: string): string {
    const store = getClientStoreCode();
    return withStoreCode(path, store, store);
}
