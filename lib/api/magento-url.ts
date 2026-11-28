// ─── Locale-Aware Magento URL Helper for API Route Handlers ─────────────────
// This module provides the `getBaseUrl(request)` function that all API route
// handlers should use instead of `process.env.NEXT_PUBLIC_BASE_URL`.
//
// The Magento store code (website + language) comes from the page URL: the `x-store`
// header or the Referer (see lib/store/website toStoreCode). The UI language comes
// from ?lang=, the `x-locale` header, then the `NEXT_LOCALE` cookie.
//
// Usage:
//   import { getBaseUrl } from "@/lib/api/magento-url";
//   const BASE_URL = getBaseUrl(request);

import { toStoreCode, storeCodeFromPath } from "@/lib/store/website";

const LOCALE_COOKIE = "NEXT_LOCALE";
const VALID_LOCALES = ["en", "ar"];
const DEFAULT_LOCALE = "en";

/**
 * Extract the locale from a request and return the correct Magento base URL.
 *
 * @param request - The incoming Request object (available in API route handlers)
 * @returns The Magento base URL with the correct store code, e.g.:
 *   - `https://altalayi-live.btire.com/rest/en/V1/kleverapi`
 *   - `https://altalayi-live.btire.com/rest/ar/V1/kleverapi`
 */
export function getBaseUrl(request: Request): string {
    const store = toStoreCode(getLocaleFromRequest(request), request);
    const domain = process.env.NEXT_PUBLIC_MAGENTO_BASE_URL || "";
    return `${domain}/rest/${store}/V1/kleverapi`;
}

/**
 * Extract locale from a Request object.
 */
export function getLocaleFromRequest(request: Request): string {
    // 1. Check ?lang= query parameter (most reliable — can't be stripped)
    try {
        const url = new URL(request.url);
        const langParam = url.searchParams.get("lang");
        if (langParam && VALID_LOCALES.includes(langParam)) {
            return langParam;
        }
    } catch {}

    // 2. Check custom x-locale header (sent by frontend fetch)
    const headerLocale = request.headers.get("x-locale");
    if (headerLocale && VALID_LOCALES.includes(headerLocale)) {
        return headerLocale;
    }

    // 3. Referer whose store code is a plain language code (/ar/…). Website store codes
    //    (/roya_ar/…) carry their language in x-locale, sent with every client call.
    const refererStore = storeCodeFromPath(request.headers.get("referer"));
    if (refererStore && VALID_LOCALES.includes(refererStore)) return refererStore;

    // 4. Check cookie (middleware sets it from the language of the last URL opened)
    const cookieHeader = request.headers.get("cookie") || "";
    const match = cookieHeader.match(new RegExp(`${LOCALE_COOKIE}=([^;]+)`));
    if (match && VALID_LOCALES.includes(match[1])) {
        return match[1];
    }

    // 5. Default
    return DEFAULT_LOCALE;
}

/**
 * Get the Magento auth token URL for the given locale.
 */
export function getAuthUrl(request: Request): string {
    const store = toStoreCode(getLocaleFromRequest(request), request);
    const domain = process.env.NEXT_PUBLIC_MAGENTO_BASE_URL || "";
    return `${domain}/rest/${store}/V1/integration/customer/token`;
}
