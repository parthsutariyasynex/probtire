"use client";

import { useContext } from "react";
import { LocaleContext, StoreContext } from "./LocaleProvider";
import { getClientLang, getClientStoreCode } from "@/lib/store/client-store";
import {
    locales,
    defaultLocale,
    isValidLocale,
    LOCALE_COOKIE,
    type Locale,
} from "./config";

/**
 * React hook: returns the current locale from context.
 */
export function useLocale(): Locale {
    return useContext(LocaleContext);
}

/**
 * React hook: Magento store view code of the current URL (e.g. "roya_ar").
 */
export function useStoreCode(): string {
    return useContext(StoreContext);
}

/**
 * UI language of the current page (client-only helper; from the URL's store code).
 */
export function getBrowserLocale(): Locale {
    return getClientLang();
}

/**
 * Get the path without the store-code prefix ("/roya_en/cart" → "/cart").
 * Only the current page's store code or a plain language code is stripped, so a
 * middleware-rewritten path such as "/products" is left as it is.
 */
export function stripLocaleFromPath(pathname: string, store?: string | null): string {
    const segments = pathname.split("/").filter(Boolean);
    const first = segments[0];
    const current = store || (typeof window !== "undefined" ? getClientStoreCode() : null);
    if (first && (isValidLocale(first) || first === current)) {
        return "/" + segments.slice(1).join("/") || "/";
    }
    return pathname;
}

/**
 * Set the locale cookie (for client-side use).
 */
export function setLocaleCookie(locale: Locale): void {
    document.cookie = `${LOCALE_COOKIE}=${locale};path=/;max-age=${60 * 60 * 24 * 365};samesite=lax`;
}

export { locales, defaultLocale, type Locale };
