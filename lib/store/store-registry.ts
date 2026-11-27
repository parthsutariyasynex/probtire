// ─── Store view codes of all websites (from the Klever_SiteLogin API) ───────
// Maps every Magento store view code that can start a URL (e.g. "roya_en") to its UI
// language, its website and the website's code for every other language — so a URL
// such as /roya_ar/cart is understood without any website being hardcoded.
//
// Source: kleverSiteLoginWebsites, asked once per UI language (each answer gives the
// store view of every website for that language). Cached for 10 minutes.
//
// The plain language codes ("en", "ar") stay valid store codes too: they are Magento's
// default store view for that language (same behaviour as before this change).
//
// Edge-safe (plain fetch): used by middleware, API routes and server components.

import { locales, isValidLocale, type Locale } from "@/lib/i18n/config";
import { KLEVER_SITE_LOGIN_WEBSITES_QUERY } from "@/src/graphql/mutations";
import { STORE_CODE_RE, type StoreCodes } from "@/lib/store/website";

export type StoreEntry = {
    /** Magento store view code, e.g. "roya_en". */
    code: string;
    /** UI language of this store view. */
    lang: Locale;
    /** Magento website id (null for a plain language code Magento does not list). */
    websiteId: number | null;
    /** Store view code of the same website for every UI language. */
    codes: StoreCodes;
};

type Registry = { map: Map<string, StoreEntry>; ok: boolean; expires: number };

const TTL_MS = 10 * 60 * 1000;
const RETRY_MS = 30 * 1000;
let cached: Registry | null = null;
let inflight: Promise<Registry> | null = null;

async function load(cookies?: string | null): Promise<Registry> {
    const domain = process.env.NEXT_PUBLIC_MAGENTO_BASE_URL || "";
    try {
        const perLang = await Promise.all(locales.map(async (lang) => {
            const res = await fetch(`${domain}/graphql`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Store: lang,
                    // Forward the browser's cookies (cf_clearance) like the other server calls.
                    ...(cookies ? { Cookie: cookies } : {}),
                },
                body: JSON.stringify({ query: KLEVER_SITE_LOGIN_WEBSITES_QUERY, variables: { lang } }),
                cache: "no-store",
            });
            if (!res.ok) throw new Error(`HTTP ${res.status}`);
            const json = await res.json();
            if (Array.isArray(json?.errors) && json.errors.length > 0) {
                throw new Error(json.errors[0]?.message || "GraphQL error");
            }
            const list: any[] = Array.isArray(json?.data?.kleverSiteLoginWebsites) ? json.data.kleverSiteLoginWebsites : [];
            return { lang, list };
        }));

        // website_id → store code per language
        const byWebsite = new Map<number, StoreCodes>();
        for (const { lang, list } of perLang) {
            for (const w of list) {
                const id = Number(w?.website_id);
                const code = String(w?.store_code || "");
                if (!Number.isFinite(id) || !STORE_CODE_RE.test(code)) continue;
                const codes = byWebsite.get(id) || {};
                codes[lang] = code;
                byWebsite.set(id, codes);
            }
        }

        const map = new Map<string, StoreEntry>();
        for (const [websiteId, codes] of byWebsite) {
            for (const lang of locales) {
                const code = codes[lang];
                if (code) map.set(code, { code, lang, websiteId, codes });
            }
        }
        return { map, ok: true, expires: Date.now() + TTL_MS };
    } catch (err: any) {
        console.error("[store-registry] kleverSiteLoginWebsites failed:", err?.message || err);
        return { map: new Map(), ok: false, expires: Date.now() + RETRY_MS };
    }
}

async function getRegistry(cookies?: string | null): Promise<Registry> {
    if (cached && cached.expires > Date.now()) return cached;
    if (!inflight) {
        inflight = load(cookies).then((r) => {
            // Keep the last good list when Magento is briefly unreachable.
            cached = r.ok || !cached?.ok ? r : { ...cached, expires: r.expires };
            return cached;
        }).finally(() => { inflight = null; });
    }
    return inflight;
}

/**
 * Look up the store view code from a URL's first segment.
 *   entry       → a known store view (or a plain language code)
 *   null        → not a store code (e.g. "/cart" without a prefix)
 *   "unavailable" → unknown, and the website list could not be loaded from Magento
 */
export async function resolveStore(
    code: string | null | undefined,
    cookies?: string | null,
): Promise<StoreEntry | null | "unavailable"> {
    if (!code || !STORE_CODE_RE.test(code)) return null;
    const registry = await getRegistry(cookies);
    const hit = registry.map.get(code);
    if (hit) return hit;
    if (isValidLocale(code)) return { code, lang: code, websiteId: null, codes: { [code]: code } };
    return registry.ok ? null : "unavailable";
}

/** Store view code of the same website in another UI language ("roya_en", "ar" → "roya_ar"). */
export async function siblingStoreCode(code: string, lang: Locale, cookies?: string | null): Promise<string> {
    const entry = await resolveStore(code, cookies);
    if (entry && entry !== "unavailable" && entry.codes[lang]) return entry.codes[lang]!;
    return lang;
}
