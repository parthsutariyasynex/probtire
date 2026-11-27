import { NextRequest, NextResponse } from "next/server";
import { getToken } from "next-auth/jwt";
import { KLEVER_MENU_ITEMS_QUERY } from "@/src/graphql/queries";
import { magentoUrlToAppPath, STORE_HEADER, SELECTED_WEBSITE_COOKIE } from "@/lib/store/website";
import { resolveStore, type StoreEntry } from "@/lib/store/store-registry";
import { defaultLocale } from "@/lib/i18n/config";

// ─── i18n / store config ────────────────────────────────────────────────────
// Every page URL starts with Magento's store view code (/roya_en/…, /roya_ar/…, /en/…).
// The code decides the website + language; the list of codes comes from the
// Klever_SiteLogin API (lib/store/store-registry). Nothing about websites is hardcoded.
const DEFAULT_LOCALE = defaultLocale;
const LOCALE_COOKIE = "NEXT_LOCALE";
// Last store code opened in this browser — ONLY used to add a prefix to a URL that has
// none (e.g. a typed "/cart"). Every prefixed URL is served from its own store code.
const LAST_STORE_COOKIE = "last_store";
const COOKIE_MAX_AGE = 60 * 60 * 24 * 365;

// ─── Route config ───────────────────────────────────────────────────────────
// Internal Next.js routes (app routes that should be served as-is, not rewritten).
const APP_ROUTES = new Set([
    "login", "register", "forgot-password", "change-password",
    "products", "cart", "checkout", "favorites", "quick-order",
    "my-account", "my-orders", "customer", "subaccount",
    "multi-location-delivery", "popup-demo",
    // Post-login website picker (protected — intentionally NOT in PUBLIC_ROUTES)
    "select-website",
    // Magento-native system URLs that have re-export pages in app/
    "sales", "wishlist",
    // CMS-page Next.js implementations (visible browser URLs may use Magento slugs)
    "about", "locations", "guides", "catalogue",
    "privacy-policy", "return-exchange-policy", "terms-conditions",
]);

// Routes that don't require auth.
const PUBLIC_ROUTES = [
    "/login", "/register", "/forgot-password",
    "/about", "/locations", "/guides", "/catalogue",
    "/privacy-policy", "/return-exchange-policy", "/terms-conditions",
];

const SKIP_PATHS = ["/api", "/_next", "/favicon.ico", "/logo", "/images", "/locales", "/brand-guidelines.html"];

// ─── Magento URL resolution ────────────────────────────────────────────────
// Magento exposes SEO URLs like /roya_en/all-tyres/car-tyres.html and /en/about-us.
// We mirror that exact structure in the browser by resolving each URL to the
// underlying Next.js page via Magento's GraphQL urlResolver (cached).
type ResolvedUrl =
    | { kind: "category"; categoryId: string }
    | { kind: "cms"; nextjsPath: string }
    | { kind: "unknown" }
    // Backend/transport/schema failure — the resolver could not be reached or
    // answered with an error. Distinct from "unknown" (resolver answered: no match).
    | { kind: "error"; reason: string };

const urlResolutionCache = new Map<string, ResolvedUrl>();

// Cache of the dynamic "first category URL" used as the default landing path.
const defaultLandingCache = new Map<string, { path: string; expires: number }>();
const LANDING_CACHE_TTL_MS = 60 * 60 * 1000;

async function getDefaultLandingPath(store: string, locale: string): Promise<string | null> {
    // "v3|": paths now keep Magento's store code (/roya_en/…).
    const landingKey = `v3|${store}`;
    const cached = defaultLandingCache.get(landingKey);
    if (cached && cached.expires > Date.now()) return cached.path;

    try {
        const domain = process.env.NEXT_PUBLIC_MAGENTO_BASE_URL;
        const res = await fetch(`${domain}/graphql`, {
            method: "POST",
            headers: { "Content-Type": "application/json", Store: store },
            body: JSON.stringify({ query: KLEVER_MENU_ITEMS_QUERY }),
            cache: "no-store",
        });
        if (!res.ok) return null;

        const json = await res.json();
        if (Array.isArray(json?.errors) && json.errors.length > 0) return null;

        const items: any[] = Array.isArray(json?.data?.kleverMenuItems) ? json.data.kleverMenuItems : [];

        // Pick the first visible menu item whose URL is a category page (ends with .html).
        for (const item of items) {
            if (item?.is_visible === false) continue;
            const url = item?.url || "";
            if (typeof url === "string" && url.endsWith(".html")) {
                try {
                    // Keep Magento's store code: /roya_en/all-tyres/x.html
                    const path = magentoUrlToAppPath(new URL(url).pathname, store, locale);
                    defaultLandingCache.set(landingKey, { path, expires: Date.now() + LANDING_CACHE_TTL_MS });
                    return path;
                } catch { /* ignore */ }
            }
        }
    } catch { /* fall through */ }

    return null;
}

// CMS slug → Next.js page mapping. CMS pages have hand-written Next.js
// implementations, so we map Magento slugs to those routes.
const CMS_SLUG_TO_ROUTE: Record<string, string> = {
    "about": "/about",
    "about-us": "/about",
    "locations": "/locations",
    "branch-locations": "/locations",
    "branches": "/locations",
    "our-branches": "/locations",
    "contact": "/locations",
    "contact-us": "/locations",
    "guides": "/guides",
    "user-guides": "/guides",
    "tyre-guides": "/guides",
    "catalogue": "/catalogue",
    "catalog": "/catalogue",
    "product-catalogue": "/catalogue",
    "product-catalog": "/catalogue",
    "privacy-policy": "/privacy-policy",
    "privacy": "/privacy-policy",
    "return-exchange-policy": "/return-exchange-policy",
    "returns-exchange": "/return-exchange-policy",
    "terms-conditions": "/terms-conditions",
    "terms": "/terms-conditions",
    "terms-of-service": "/terms-conditions",
    // Account pages (Magento SEO slugs -> Next.js paths)
    "mystatement": "/customer/statement",
    "my-statement": "/customer/statement",
    "customer-account": "/my-account",
    "manage-accounts": "/customer/subaccounts/manage",
    "order-attachments": "/customer/order-attachments",
    "my-order-attachments": "/customer/order-attachments",
    "notifications": "/customer/notifications",
    "my-notifications": "/customer/notifications",
    "address-book": "/customer/address-book",
    "favourite-products": "/favorites",
    "favorite-products": "/favorites",
    "wishlist": "/favorites",
    "my-forecast": "/customer/forecast",
    "business-overview": "/customer/dashboard",
    "dashboard": "/customer/dashboard",
    "customertarget": "/customer/dashboard",
    "statement": "/customer/statement",
    "orders": "/my-orders",
    "sales": "/my-orders",
    "history": "/my-orders",
    "account": "/my-account",
    "usernotifications": "/customer/notifications",
    "orderupload": "/customer/order-attachments",
    "viewforcast": "/customer/forecast",
    "subaccounts": "/customer/subaccounts/manage",
    "manage": "/customer/subaccounts/manage",
};

async function resolveMagentoUrl(slugPath: string, store: string): Promise<ResolvedUrl> {
    // Cache per store view — each website can have its own category tree.
    const cacheKey = `${store}|${slugPath}`;
    const cached = urlResolutionCache.get(cacheKey);
    if (cached) return cached;

    // 1. Quick CMS slug lookup — no network needed.
    const bare = slugPath.replace(/\.html$/, "");
    const segs = bare.split("/").filter(Boolean);

    // Check segments from most specific (right) to least specific (left)
    for (let i = segs.length - 1; i >= 0; i--) {
        const seg = segs[i];
        if (CMS_SLUG_TO_ROUTE[seg]) {
            const result: ResolvedUrl = { kind: "cms", nextjsPath: CMS_SLUG_TO_ROUTE[seg] };
            urlResolutionCache.set(cacheKey, result);
            return result;
        }
    }

    // 2. GraphQL urlResolver — handles category URLs dynamically (no hardcoding).
    const domain = process.env.NEXT_PUBLIC_MAGENTO_BASE_URL;
    // urlResolver expects `.html` for category URLs; CMS pages may resolve without.
    const queryUrl = slugPath.endsWith(".html") ? slugPath : `${slugPath}.html`;
    try {
        const res = await fetch(`${domain}/graphql`, {
            method: "POST",
            headers: { "Content-Type": "application/json", Store: store },
            body: JSON.stringify({
                query: `{ urlResolver(url: "${queryUrl.replace(/"/g, '\\"')}") { type entity_uid } }`,
            }),
            cache: "no-store",
        });

        // HTTP-level failure (500 schema build error, 502/503, etc.). The backend
        // is unhealthy — this is NOT a missing URL. Don't cache; let it retry.
        if (!res.ok) {
            const body = await res.text().catch(() => "");
            console.error(
                `[middleware] Magento GraphQL urlResolver HTTP ${res.status} for "${queryUrl}": ${body.slice(0, 500)}`
            );
            return { kind: "error", reason: `http_${res.status}` };
        }

        // Magento emits PHP exception dumps (non-JSON) on schema build failures.
        const text = await res.text();
        let data: any;
        try {
            data = JSON.parse(text);
        } catch {
            console.error(
                `[middleware] Magento GraphQL urlResolver returned non-JSON for "${queryUrl}": ${text.slice(0, 500)}`
            );
            return { kind: "error", reason: "invalid_json" };
        }

        // GraphQL-level errors (e.g. schema "Unexpected Name INPUT") mean the
        // backend is broken, not that the URL doesn't exist. Don't cache.
        if (Array.isArray(data?.errors) && data.errors.length > 0) {
            console.error(
                `[middleware] Magento GraphQL urlResolver errors for "${queryUrl}": ${JSON.stringify(data.errors).slice(0, 500)}`
            );
            return { kind: "error", reason: "graphql_errors" };
        }

        const r = data?.data?.urlResolver;
        if (r?.entity_uid && r.type === "CATEGORY") {
            let id = String(r.entity_uid);
            if (!/^\d+$/.test(id)) {
                try {
                    id = Buffer.from(id, "base64").toString("utf-8");
                } catch { }
            }
            if (/^\d+$/.test(id)) {
                const result: ResolvedUrl = { kind: "category", categoryId: id };
                urlResolutionCache.set(cacheKey, result);
                return result;
            }
        }

        // Resolver answered cleanly but found no matching category → genuine 404.
        // Safe to cache.
        const fallback: ResolvedUrl = { kind: "unknown" };
        urlResolutionCache.set(cacheKey, fallback);
        return fallback;
    } catch (err) {
        // Network/transport failure (DNS, timeout, connection refused). Backend
        // unreachable — not a missing URL. Don't cache; let it retry.
        console.error(
            `[middleware] Magento GraphQL urlResolver request failed for "${queryUrl}":`,
            err
        );
        return { kind: "error", reason: "fetch_failed" };
    }
}

// True if the first path segment is a known internal Next.js app route.
// These render as-is — we don't call urlResolver for them.
function isInternalAppRoute(firstSeg: string): boolean {
    return APP_ROUTES.has(firstSeg);
}

export async function middleware(request: NextRequest) {
    const { pathname } = request.nextUrl;

    // ── 1. Skip static assets & API routes ──────────────────────────────
    // (API routes read the store code from the `x-store` header / Referer themselves.)
    if (SKIP_PATHS.some((p) => pathname.startsWith(p))) {
        return NextResponse.next();
    }

    const segments = pathname.split("/").filter(Boolean);
    const firstSegment = segments[0];
    const cookieHeader = request.headers.get("cookie");

    const resolved = await resolveStore(firstSegment, cookieHeader);

    // Magento's website list could not be loaded and the segment is not a plain
    // language — we cannot tell a store code from a page path. Show maintenance.
    if (resolved === "unavailable") {
        return maintenance(request, new Headers(request.headers));
    }

    // ── 2. No store code → redirect to /{store}/... ─────────────────────
    if (!resolved) {
        const url = request.nextUrl.clone();
        url.pathname = `/${await fallbackStore(request)}${pathname === "/" ? "" : pathname}`;
        return NextResponse.redirect(url);
    }

    // ── 3. Store-prefixed URL ───────────────────────────────────────────
    const entry: StoreEntry = resolved;
    const store = entry.code;
    const locale = entry.lang;
    const restSegments = segments.slice(1);
    const pathnameWithoutStore = "/" + restSegments.join("/");

    const requestHeaders = new Headers(request.headers);
    requestHeaders.set("x-locale", locale);
    requestHeaders.set(STORE_HEADER, store);

    const withCookies = (response: NextResponse) => {
        response.cookies.set(LOCALE_COOKIE, locale, { path: "/", maxAge: COOKIE_MAX_AGE, sameSite: "lax" });
        response.cookies.set(LAST_STORE_COOKIE, store, { path: "/", maxAge: COOKIE_MAX_AGE, sameSite: "lax" });
        // The website used to be kept in this cookie — the URL decides now.
        if (request.cookies.get(SELECTED_WEBSITE_COOKIE)) response.cookies.delete(SELECTED_WEBSITE_COOKIE);
        return response;
    };
    const rewriteTo = (path: string, query?: Record<string, string>) => {
        const url = request.nextUrl.clone();
        url.pathname = path;
        if (query) for (const [k, v] of Object.entries(query)) url.searchParams.set(k, v);
        return withCookies(NextResponse.rewrite(url, { request: { headers: requestHeaders } }));
    };
    const redirectToLogin = () => {
        const loginUrl = request.nextUrl.clone();
        loginUrl.pathname = `/${store}/login`;
        loginUrl.search = "";
        loginUrl.searchParams.set("callbackUrl", `${pathname}${request.nextUrl.search}`);
        return NextResponse.redirect(loginUrl);
    };

    const token = await getSessionToken(request);
    const isAuthenticated = !!token;

    // ── 3a. Root /{store} → redirect to login or first Magento category ──
    if (pathnameWithoutStore === "/") {
        const redirectUrl = request.nextUrl.clone();
        redirectUrl.search = "";
        if (!isAuthenticated) {
            redirectUrl.pathname = `/${store}/login`;
        } else {
            const landing = await getDefaultLandingPath(store, locale);
            redirectUrl.pathname = landing ?? `/${store}/products`;
        }
        return withCookies(NextResponse.redirect(redirectUrl));
    }

    const firstAfterStore = restSegments[0];
    const isPublic = PUBLIC_ROUTES.some((r) => pathnameWithoutStore.startsWith(r));

    // Signed in to an account of another website than the URL's (e.g. a shared link):
    // let the customer switch account first (/select-website picks the matching account).
    if (isAuthenticated && !isPublic && firstAfterStore !== "select-website") {
        const sessionEntry = await resolveStore(String(token.storeCode || ""), cookieHeader);
        if (sessionEntry && sessionEntry !== "unavailable"
            && sessionEntry.websiteId != null && entry.websiteId != null
            && sessionEntry.websiteId !== entry.websiteId) {
            const switchUrl = request.nextUrl.clone();
            switchUrl.pathname = `/${store}/select-website`;
            switchUrl.search = "";
            switchUrl.searchParams.set("next", `${pathname}${request.nextUrl.search}`);
            return withCookies(NextResponse.redirect(switchUrl));
        }
    }

    // ── 3b. Internal app routes (e.g. /login, /products, /cart) ─────────
    // These render directly without any URL resolution.
    if (firstAfterStore && isInternalAppRoute(firstAfterStore)) {
        if (!isPublic && !isAuthenticated) return redirectToLogin();
        return rewriteTo(pathnameWithoutStore);
    }

    // ── 3c. Magento SEO URL — resolve to category or CMS page ───────────
    const slugPath = pathnameWithoutStore.replace(/^\//, "");
    const resolvedUrl = await resolveMagentoUrl(slugPath, store);

    if (resolvedUrl.kind === "category") {
        // Category pages are publicly accessible — no auth required.
        return rewriteTo("/products", { categoryId: resolvedUrl.categoryId });
    }

    if (resolvedUrl.kind === "cms") {
        return rewriteTo(resolvedUrl.nextjsPath);
    }

    // ── 3d. Backend error — resolver unreachable/broken (NOT a missing URL) ──
    // Show a maintenance page with a 503 instead of a misleading 404, so this
    // genuine SEO URL isn't penalised when Magento recovers.
    if (resolvedUrl.kind === "error") {
        return withCookies(maintenance(request, requestHeaders));
    }

    // ── 3e. Unknown — fall through to default Next.js routing (real 404) ─
    return rewriteTo(pathnameWithoutStore);
}

/** Maintenance page (503) for a Magento outage. */
function maintenance(request: NextRequest, requestHeaders: Headers): NextResponse {
    const url = request.nextUrl.clone();
    url.pathname = "/maintenance";
    url.search = "";
    // Signal to RootLayout (server component) that this render is the
    // maintenance fallback, so it bypasses the auth-gated ProtectedLayout —
    // otherwise the client-side guard would redirect unauthenticated users
    // to /login (the rewrite preserves the original, non-public URL).
    requestHeaders.set("x-maintenance", "1");
    return NextResponse.rewrite(url, {
        request: { headers: requestHeaders },
        status: 503,
        headers: { "Retry-After": "120" },
    });
}

/** Store code to prefix a URL without one: last store opened, else the language default. */
async function fallbackStore(request: NextRequest): Promise<string> {
    const cookieHeader = request.headers.get("cookie");
    const last = request.cookies.get(LAST_STORE_COOKIE)?.value;
    const lastEntry = await resolveStore(last, cookieHeader);
    if (lastEntry && lastEntry !== "unavailable") return lastEntry.code;
    const lang = request.cookies.get(LOCALE_COOKIE)?.value;
    const langEntry = await resolveStore(lang, cookieHeader);
    if (langEntry && langEntry !== "unavailable") return langEntry.code;
    return DEFAULT_LOCALE;
}

// async function checkAuth(request: NextRequest): Promise<boolean> {
//     try {
//         const cookieNames = Array.from(request.cookies.getAll()).map(c => c.name);
//         console.log("[checkAuth]", request.nextUrl.pathname, "cookies:", cookieNames.join(", "));

//         const token = await getToken({
//             req: request,
//             secret: process.env.NEXTAUTH_SECRET || "yoursecret",
//             secureCookie: process.env.NODE_ENV === "production",
//         });

//         console.log("[checkAuth] token exists:", !!token, "accessToken:", !!token?.accessToken, "error:", token?.error, "exp:", token?.magentoTokenExp);

//         if (!token?.accessToken || token?.error === "MagentoTokenExpired") return false;
//         if (token.magentoTokenExp) {
//             const now = Math.floor(Date.now() / 1000);
//             if (now >= (token.magentoTokenExp as number)) {
//                 console.log("[checkAuth] Magento token expired. now:", now, "exp:", token.magentoTokenExp);
//                 return false;
//             }
//         }
//         return true;
//     } catch (err) {
//         console.error("[checkAuth] error:", err);
//     }
//     return false;
// }

// Previous verbose checkAuth (replaced with labeled debug version below):
// async function checkAuth_verbose(request: NextRequest): Promise<boolean> {
//     console.log("========== MIDDLEWARE ==========");
//     console.log("Path:", request.nextUrl.pathname);
//     console.log("URL :", request.nextUrl.href);
//     const cookieNames = request.cookies.getAll();
//     console.log("Cookies:", cookieNames.map(c => `${c.name}=${c.value.substring(0, 20)}...`));
//     const token = await getToken({ req: request, secret: process.env.NEXTAUTH_SECRET, secureCookie: process.env.NODE_ENV === "production" });
//     console.log("Decoded Token:", token);
//     if (!token?.accessToken) return false;
//     if (token.error === "MagentoTokenExpired") return false;
//     if (token.magentoTokenExp) { const now = Math.floor(Date.now() / 1000); if (now >= Number(token.magentoTokenExp)) return false; }
//     return true;
// }

/** The signed-in session's JWT (Magento token still valid), or null. */
async function getSessionToken(request: NextRequest): Promise<Record<string, any> | null> {
    try {
        const cookieNames = request.cookies.getAll().map(c => c.name);

        // NextAuth uses __Secure- prefix when NEXTAUTH_URL is https or NODE_ENV=production.
        // When NEXTAUTH_URL is not set the server may fall back to the plain cookie name.
        // Accept either variant so the check never incorrectly blocks a logged-in user.
        const SECURE_COOKIE = "__Secure-next-auth.session-token";
        const PLAIN_COOKIE  = "next-auth.session-token";
        const hasSecureCookie = cookieNames.includes(SECURE_COOKIE);
        const hasPlainCookie  = cookieNames.includes(PLAIN_COOKIE);
        const hasSessionCookie = hasSecureCookie || hasPlainCookie;

        if (!hasSessionCookie) {
            return null;
        }

        // Pass secureCookie that matches which cookie the browser actually sent.
        // If both exist (possible during cookie-name migration) prefer the secure one.
        const token = await getToken({
            req: request,
            secret: process.env.NEXTAUTH_SECRET,
            secureCookie: hasSecureCookie,
        });

        if (!token?.accessToken) return null;
        if (token.error === "MagentoTokenExpired") return null;

        if (token.magentoTokenExp) {
            const now = Math.floor(Date.now() / 1000);
            if (now >= Number(token.magentoTokenExp)) return null;
        }

        return token as Record<string, any>;

    } catch (err) {
        console.error("[getSessionToken] EXCEPTION:", err);
        return null;
    }
}

export const config = {
    matcher: [
        "/((?!api|_next/static|_next/image|favicon.ico|logo|images).*)",
    ],
};
