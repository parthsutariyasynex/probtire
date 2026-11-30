"use client";
// Helpers for the "Website" dropdown on the website's own account pages (My Orders, My Statement,
// My Order Attachments, Notifications) and the "Back to <website>" button on the order page.
import { getSession } from "next-auth/react";
import { pauseAuthGuard, resumeAuthGuard } from "@/lib/auth/session-guard";
import { rememberWebsite } from "@/lib/site-login/client";
import type { Locale } from "@/lib/i18n/config";
import type { SiteLoginAccount } from "@/lib/site-login/types";

export type WebsitePageKind = "orders" | "attachments" | "notifications" | "statement";

/** Magento's address of each page (without the store code). */
export const WEBSITE_PAGE_PATH: Record<WebsitePageKind, string> = {
    orders: "/sales/order/history",
    attachments: "/orderupload/upload/view",
    notifications: "/usernotifications/customer/index",
    statement: "/mystatement",
};

export const isWebsitePageKind = (v: unknown): v is WebsitePageKind =>
    typeof v === "string" && Object.prototype.hasOwnProperty.call(WEBSITE_PAGE_PATH, v);

/**
 * Switch the logged-in session to the customer's account on another website
 * (kleverSiteLoginSwitch, done server-side by the NextAuth jwt callback).
 * Returns the store code to open (/roya_en/…), or null when the switch failed.
 * `update` is useSession().update.
 */
export async function switchSessionTo(
    update: (data?: any) => Promise<any>,
    account: SiteLoginAccount,
    lang: Locale,
): Promise<string | null> {
    try {
        if (account.current) return await rememberWebsite(account.website_id, account.store_code, lang);
        const before: any = await getSession();
        // From here the session holds the new website's token while the page is still the old one.
        pauseAuthGuard();
        const next: any = await update({ switchAccountId: account.account_id });
        if (!next?.accessToken || next.accessToken === before?.accessToken) { resumeAuthGuard(); return null; }
        localStorage.setItem("token", next.accessToken);
        return await rememberWebsite(account.website_id, next.storeCode || account.store_code, lang);
    } catch {
        resumeAuthGuard();
        return null;
    }
}
