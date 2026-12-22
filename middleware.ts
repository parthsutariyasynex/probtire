import { NextRequest, NextResponse } from "next/server";
import { getToken } from "next-auth/jwt";
import { KLEVER_MENU_ITEMS_QUERY } from "@/src/graphql/queries";
import { magentoUrlToAppPath, STORE_HEADER, SELECTED_WEBSITE_COOKIE } from "@/lib/store/website";
import { resolveStore, type StoreEntry } from "@/lib/store/store-registry";
import { defaultLocale, isValidLocale } from "@/lib/i18n/config";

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
// Magento's cross-website account page: its address has NO store code (https://pro.btire.com/btaccount).
const BTACCOUNT = "btaccount";

// ─── Route config ───────────────────────────────────────────────────────────
// Internal Next.js routes (app routes that should be served as-is, not rewritten).
const APP_ROUTES = new Set([
    "login", "register", "forgot-password", "change-password",
    "products", "cart", "checkout", "favorites", "quick-order",
    "my-account", "my-orders", "customer", "subaccount",
    "multi-location-delivery", "multishipping", "popup-demo",
    // Post-login website picker (protected — intentionally NOT in PUBLIC_ROUTES)
    "select-website",
    // "Choose your website" after the login check (public: the visitor is not signed in yet)
    "btaccount",
    // Magento-native system URLs that have re-export pages in app/
    "sales", "wishlist", "salesvisit", "customerstock",
    // Magento's account-menu addresses (each has a re-export page in app/)
    "mystatement", "subaccounts", "orderupload", "customertarget", "usernotifications", "kleverquote",
    // CMS-page Next.js implementations (visible browser URLs may use Magento slugs)
    "about", "locations", "guides", "catalogue",
    "privacy-policy", "return-exchange-policy", "terms-conditions",
    // Magento's Contact module page (/contact — not a CMS page)
    "contact",
]);

// Routes that don't require auth.
const PUBLIC_ROUTES = [
    "/login", "/btaccount", "/register", "/forgot-password",
    // Magento's own login / forgot-password / logout URLs
    "/customer/account/login", "/customer/account/forgotpassword", "/customer/account/logout",
    "/about", "/locations", "/guides", "/catalogue", "/contact",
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

// CMS pages: resolved by Magento's urlResolver (type CMS_PAGE → the page identifier for the
// selected store view) and served by the app page whose folder is that identifier:
// app/cms/<identifier>. An identifier without an app page falls through to Next's 404.
const CMS_ROUTE_PREFIX = "/cms";
const CMS_IDENTIFIER_RE = /^[a-z0-9][a-z0-9_-]*$/i;

async function resolveMagentoUrl(slugPath: string, store: string): Promise<ResolvedUrl> {
    // Cache per store view — each website can have its own category tree.
    const cacheKey = `${store}|${slugPath}`;
    const cached = urlResolutionCache.get(cacheKey);
    if (cached) return cached;

    // GraphQL urlResolver for this store view — category and CMS URLs (no hardcoding).
    // The slug is tried as it is first (CMS pages: "about-us"), then with ".html" (categories).
    const domain = process.env.NEXT_PUBLIC_MAGENTO_BASE_URL;
    const candidates = slugPath.endsWith(".html") ? [slugPath] : [slugPath, `${slugPath}.html`];
    for (const queryUrl of candidates) {
    try {
        const res = await fetch(`${domain}/graphql`, {
            method: "POST",
            headers: { "Content-Type": "application/json", Store: store },
            body: JSON.stringify({
                query: `{ urlResolver(url: "${queryUrl.replace(/"/g, '\\"')}") { type entity_uid relative_url } }`,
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
        if (r?.type === "CMS_PAGE") {
            // Magento's CMS page identifier for this store view (its URL key, e.g. "about-us").
            const identifier = String(r.relative_url || "").replace(/^\/+|\/+$/g, "");
            const result: ResolvedUrl = CMS_IDENTIFIER_RE.test(identifier)
                ? { kind: "cms", nextjsPath: `${CMS_ROUTE_PREFIX}/${identifier}` }
                : { kind: "unknown" };
            urlResolutionCache.set(cacheKey, result);
            return result;
        }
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

        // Resolver answered cleanly but found no match for this form → try the next one.
        continue;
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

    // Resolver answered cleanly for every form but found no category / CMS page → genuine 404.
    // Safe to cache.
    const fallback: ResolvedUrl = { kind: "unknown" };
    urlResolutionCache.set(cacheKey, fallback);
    return fallback;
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

    // ── 1b. /btaccount — no store code in its address, like Magento ──────
    // It belongs to no single website (it lists all of them), so it is served as is and never
    // gets the /{store}/ prefix. Language: ?lang=ar|en, else the language cookie, else default.
    if (firstSegment === BTACCOUNT && segments.length === 1) {
        const lang = languageOf(request);
        const headers = new Headers(request.headers);
        headers.set("x-locale", lang);
        headers.set(STORE_HEADER, lang); // a plain language code — not a website
        const response = NextResponse.next({ request: { headers } });
        response.cookies.set(LOCALE_COOKIE, lang, { path: "/", maxAge: COOKIE_MAX_AGE, sameSite: "lax" });
        return response;
    }

    // ── 1c. "/" — the login page has NO slug and no store code (https://pro.btire.com/) ──
    // A signed-out visitor sees the login page right there; the language is ?lang=ar|en (or the
    // cookie). A signed-in visitor falls through to the normal landing redirect below.
    if (pathname === "/" && !(await getSessionToken(request))) {
        const lang = languageOf(request);
        const headers = new Headers(request.headers);
        headers.set("x-locale", lang);
        headers.set(STORE_HEADER, lang); // a plain language code — not a website
        const url = request.nextUrl.clone();
        url.pathname = "/login";
        const response = NextResponse.rewrite(url, { request: { headers } });
        response.cookies.set(LOCALE_COOKIE, lang, { path: "/", maxAge: COOKIE_MAX_AGE, sameSite: "lax" });
        return response;
    }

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

    // /en/btaccount, /roya_ar/btaccount … → /btaccount (the language moves to ?lang=)
    if (restSegments[0] === BTACCOUNT && restSegments.length === 1) {
        const to = request.nextUrl.clone();
        to.pathname = "/" + BTACCOUNT;
        if (!to.searchParams.has("lang") && locale !== DEFAULT_LOCALE) to.searchParams.set("lang", locale);
        return NextResponse.redirect(to);
    }

    const requestHeaders = new Headers(request.headers);
    requestHeaders.set("x-locale", locale);
    requestHeaders.set(STORE_HEADER, store);
    // Colour theme: Al-Talayi (the plain "en" / "ar" store views) is yellow, every other website is blue.
    // The login page is always the blue one, even when opened as /en/login.
    if ((store === "en" || store === "ar") && restSegments[0] !== "login") requestHeaders.set("x-site", "altalayi");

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
    // The login page has no slug: it lives at "/" (language: ?lang=ar). Every way to it ends there.
    const loginAddress = (callbackUrl?: string) => {
        const loginUrl = request.nextUrl.clone();
        loginUrl.pathname = "/";
        loginUrl.search = "";
        if (callbackUrl) loginUrl.searchParams.set("callbackUrl", callbackUrl);
        if (locale !== DEFAULT_LOCALE) loginUrl.searchParams.set("lang", locale);
        return loginUrl;
    };
    const redirectToLogin = () => NextResponse.redirect(loginAddress(`${pathname}${request.nextUrl.search}`));

    const token = await getSessionToken(request);
    const isAuthenticated = !!token;

    // /en/customer/account/login, /roya_ar/login … (old links, redirects) → "/", keeping ?mode / ?callbackUrl
    if (!isAuthenticated && (pathnameWithoutStore === "/login" || pathnameWithoutStore === "/customer/account/login")) {
        const to = request.nextUrl.clone();
        to.pathname = "/";
        if (locale !== DEFAULT_LOCALE && !to.searchParams.has("lang")) to.searchParams.set("lang", locale);
        return NextResponse.redirect(to);
    }

    // ── 3a. Root /{store} → redirect to login or first Magento category ──
    if (pathnameWithoutStore === "/") {
        const redirectUrl = request.nextUrl.clone();
        redirectUrl.search = "";
        if (!isAuthenticated) {
            return NextResponse.redirect(loginAddress());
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
    // Autoono warehouses (V101_en, …) are store views of the customer's own Autoono account (Magento
    // source permission), so opening one is NOT a website switch — the link goes straight there.
    const isAutoonoWarehouseNav = String(token?.storeCode || "").toLowerCase().startsWith("autoono") && /^v\d+_(en|ar)$/i.test(store);
    if (isAuthenticated && !isPublic && !isAutoonoWarehouseNav && firstAfterStore !== "select-website") {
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
/** Language of an address without a store code: ?lang=ar|en, else the language cookie, else default. */
function languageOf(request: NextRequest) {
    const q = request.nextUrl.searchParams.get("lang");
    const c = request.cookies.get(LOCALE_COOKIE)?.value;
    return q && isValidLocale(q) ? q : c && isValidLocale(c) ? c : DEFAULT_LOCALE;
}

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
