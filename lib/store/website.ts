// ─── Store view code from the URL (fully dynamic) ───────────────────────────
// The first path segment of every page URL is Magento's own store view code, exactly
// as Magento puts it in its storefront URLs ("Add Store Code to URLs"):
//     /roya_en/all-tyres/car-tyres.html   /roya_ar/cart   /en/login
// Websites and their store codes come from the Klever_SiteLogin API (see
// store-registry.ts) — nothing about the websites is hardcoded here.
//
// Pages: middleware reads the code from the URL and passes it on as the `x-store`
// request header. API routes: the browser sends `x-store` (lib/api/api-client) and,
// for every same-origin fetch, the page URL as `Referer` — so the Store header always
// follows the URL of the tab that made the call. No cookie decides the website.
//
// Edge-safe: no `next/headers` import, so it can be used from middleware.

import { locales, type Locale } from "@/lib/i18n/config";

/** Header the middleware / browser use to pass the URL's store code to the server. */
export const STORE_HEADER = "x-store";

/** Legacy cookie that used to hold the chosen website (no longer read; cleared on login/switch). */
export const SELECTED_WEBSITE_COOKIE = "selected_store";

/** Store view code per UI language (one website). */
export type StoreCodes = Partial<Record<Locale, string>>;

export const STORE_CODE_RE = /^[a-z0-9_]+$/i;

function isLocale(value: unknown): value is Locale {
    return typeof value === "string" && (locales as readonly string[]).includes(value);
}

/** First path segment of a path or absolute URL, if it is a well-formed store code. */
export function storeCodeFromPath(pathOrUrl: string | null | undefined): string | null {
    if (!pathOrUrl) return null;
    let path = pathOrUrl;
    if (/^https?:\/\//i.test(path)) {
        try { path = new URL(path).pathname; } catch { return null; }
    }
    const first = path.split(/[?#]/)[0].split("/").filter(Boolean)[0] || "";
    return STORE_CODE_RE.test(first) ? first : null;
}

type HeaderSource = { headers?: Headers | Record<string, any> | null } | null | undefined;

function readHeader(source: HeaderSource, name: string): string | null {
    const h: any = source?.headers;
    if (!h) return null;
    const v = typeof h.get === "function" ? h.get(name) : (h[name] ?? h[name.toLowerCase()]);
    return Array.isArray(v) ? v[0] ?? null : v ?? null;
}

/**
 * Store view code of a request, taken from the URL of the page that made it:
 *   1. `x-store` header (set by middleware for pages, by the API client for fetches)
 *   2. `Referer` — the page URL, whose first segment is the store code
 * In the browser (no request), the current page URL.
 */
export function storeCodeFromSource(source: Request | HeaderSource | string | null | undefined): string | null {
    if (source == null || typeof source === "string") {
        return typeof window !== "undefined" ? storeCodeFromPath(window.location.pathname) : null;
    }
    const header = readHeader(source as HeaderSource, STORE_HEADER);
    const code = header && STORE_CODE_RE.test(header) ? header : storeCodeFromPath(readHeader(source as HeaderSource, "referer"));
    return code ? customerStoreForApi(code, source) : null;
}

/** Autoono warehouse store views (V101_en, V202_ar, …). */
export const WAREHOUSE_STORE_RE = /^v\d+_(en|ar)$/i;

// API routes that read the catalog — these keep the warehouse store view (its own stock / prices).
const CATALOG_API_RE = /^\/api\/(categories|category-products|category-filter-options)(\/|$)|^\/api\/kleverapi\/(menu|footer|branch-locations|magento-translations|cms-page-exists)(\/|$)/;

/**
 * An Autoono warehouse is a store view the customer browses, not a separate account: Magento only
 * accepts the customer's token on the account's own store ("The current customer isn't authorized"
 * on V101_en), and the cart lives there too. So on API routes, calls tied to the customer (cart,
 * account, orders, checkout …) go out as the base Autoono store of the same language, while catalog
 * routes keep the warehouse store. (Same split as the Autoono front-end: Store "en"/"ar" for the
 * cart and customer data, the warehouse code for catalog data.)
 */
function customerStoreForApi(code: string, source: Request | HeaderSource): string {
    if (!WAREHOUSE_STORE_RE.test(code)) return code;
    const url = (source as Request).url;
    if (typeof url !== "string") return code;
    let pathname = "";
    try { pathname = new URL(url, "http://x").pathname; } catch { return code; }
    if (!pathname.startsWith("/api/") || CATALOG_API_RE.test(pathname)) return code;
    return `autoono_${code.slice(code.lastIndexOf("_") + 1).toLowerCase()}`;
}

/**
 * Magento store view code for a request / the current page.
 *
 *   toStoreCode("en", request)   → "roya_en"  (page URL /roya_en/…)
 *   toStoreCode("ar", undefined) → in the browser: first segment of the page URL
 *   toStoreCode("en", null)      → "en"       (server, no URL to read)
 *
 * A value that is already a store code (not a UI language) is returned as-is,
 * so it is safe to wrap any existing `Store` value.
 */
export function toStoreCode(
    locale: string | null | undefined,
    source?: Request | HeaderSource | string | null,
): string {
    if (locale && !isLocale(locale) && STORE_CODE_RE.test(locale)) return locale;
    const lang: Locale = isLocale(locale) ? locale : locales[0];
    return storeCodeFromSource(source) || lang;
}

/** Shortcut: full store code for an incoming request + its language. */
export function getStoreCodeFromRequest(request: Request, locale: string): string {
    return toStoreCode(locale, request);
}

/** Replace (or add) the store code segment of an app path: ("/en/cart", "roya_ar") → "/roya_ar/cart". */
export function withStoreCode(path: string, store: string, currentStore?: string | null): string {
    const [pathname, ...rest] = (path || "/").split(/(?=[?#])/);
    const segs = pathname.split("/").filter(Boolean);
    const first = segs[0] || "";
    if (first && (first === currentStore || first === store || isLocale(first))) segs.shift();
    return `/${[store, ...segs].join("/")}${pathname.endsWith("/") && segs.length ? "/" : ""}${rest.join("")}`;
}

/**
 * Turn a Magento storefront URL into an app path, keeping Magento's store code.
 *
 * Magento puts the store view code in the URL path ("Add Store Code to URLs"), e.g.
 * https://pro.btire.com/roya_en/all-tyres/car-tyres.html. The app uses the very same
 * path, so only the host is dropped. A URL without the store code gets it added.
 *
 *   magentoUrlToAppPath("https://x/roya_en/all-tyres/a.html", "roya_en", "en") → "/roya_en/all-tyres/a.html"
 *   magentoUrlToAppPath("https://x/all-tyres/a.html",         "roya_en", "en") → "/roya_en/all-tyres/a.html"
 */
export function magentoUrlToAppPath(
    url: string | null | undefined,
    store: string | null | undefined,
    locale: string | null | undefined,
): string {
    if (!url) return "#";
    let pathname = url;
    let search = "";
    try {
        const parsed = new URL(url);
        pathname = parsed.pathname || "/";
        search = parsed.search;
    } catch { /* already a relative path */ }
    // Magento sends some links without the leading slash ("sales/order/view/order_id/1"): always an absolute app path,
    // otherwise the browser resolves it under the current page (…/usernotifications/customer/sales/…).
    if (!pathname.startsWith("/")) pathname = `/${pathname}`;

    const lang: Locale = isLocale(locale) ? locale : locales[0];
    const code = store && STORE_CODE_RE.test(store) ? store : lang;
    const segments = pathname.split("/");
    if (segments[1] !== code) segments.splice(1, 0, code);
    return (segments.join("/").replace(/\/{2,}/g, "/") || "#") + search;
}

/** True for the Autoono website's own store views (autoono_en …) and its warehouses (V101_en …). */
export function isAutoonoStore(code: string | null | undefined): boolean {
    const c = String(code || "").toLowerCase();
    return c.startsWith("autoono") || WAREHOUSE_STORE_RE.test(c);
}
