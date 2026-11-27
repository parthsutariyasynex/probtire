"use client";
// Client helper: the store view code to open for a chosen website.
// The website lives in the URL (/roya_en/…) — nothing is saved in a cookie.
import { SELECTED_WEBSITE_COOKIE, STORE_CODE_RE } from "@/lib/store/website";
import type { Locale } from "@/lib/i18n/config";

/**
 * Store view code of `websiteId` for `lang`, looked up from kleverSiteLoginWebsites.
 * If that lookup fails, `knownStoreCode` (from the account the API just returned) is
 * used, then the plain language code. Also drops the previous website's browser caches.
 */
export async function rememberWebsite(
    websiteId: number | null | undefined,
    knownStoreCode: string | null | undefined,
    lang: Locale,
): Promise<string> {
    let code = "";
    if (websiteId != null) {
        try {
            const res = await fetch(`/api/kleverapi/site-login/websites?lang=${lang}`, { cache: "no-store" });
            const data = await res.json();
            const site = (data?.websites || []).find((w: any) => w.website_id === websiteId);
            code = site?.store_codes?.[lang] || "";
        } catch { /* use knownStoreCode */ }
    }
    if (!STORE_CODE_RE.test(code)) code = knownStoreCode && STORE_CODE_RE.test(knownStoreCode) ? knownStoreCode : lang;

    forgetWebsiteCaches();
    // The website used to be kept in this cookie — the URL decides now.
    document.cookie = `${SELECTED_WEBSITE_COOKIE}=; path=/; max-age=0; samesite=lax`;
    if (typeof window !== "undefined") {
        window.dispatchEvent(new Event("website-changed"));
    }
    return code;
}

/**
 * Drop browser caches that belong to the previously selected website: the Navbar
 * menu (navmenu_*), the menu-derived default category and the checkout state of
 * that website's cart. They are rebuilt for the new website on the next page load.
 */
export function forgetWebsiteCaches(): void {
    try {
        for (let i = localStorage.length - 1; i >= 0; i--) {
            const key = localStorage.key(i);
            if (key && key.startsWith("navmenu_")) localStorage.removeItem(key);
        }
    } catch { /* storage unavailable */ }
    try {
        sessionStorage.removeItem("defaultCategoryId");
    } catch { /* storage unavailable */ }
    // Checkout state of the previous website's cart (multi-address steps, chosen methods) —
    // each website has its own Magento cart.
    // Kept on purpose: "payment_commitment_file_names" / "po_file_names" (which uploaded file is a
    // payment / PO file). The files stay in the customer's Magento cart across logout/login, and
    // Magento's file list carries no type — wiping these made payment files show under PO after
    // logging in again. Checkout drops any name Magento's current cart no longer has.
    try {
        for (const key of [
            "multi_shipping_assignments",
            "multi_shipping_items",
            "multi_shipping_methods",
            "multi_shipping_billing_address_id",
            "multi_shipping_payment_method",
        ]) localStorage.removeItem(key);
    } catch { /* storage unavailable */ }
}
