"use client";
// Hand-over between /login and /btaccount.
//
// After the email/password (or OTP) check, /login has a `login_key` (valid 15 minutes) and the
// list of companies. /btaccount needs them, so /login stores them here (sessionStorage: this
// tab only, gone when the tab closes) and opens /btaccount. They are removed when a website is
// opened (that uses the key up), on sign out, when the key expires, or when the login fails.
import type { SiteLoginAccount } from "./types";

export type PendingSiteLogin = {
    login_key: string;
    accounts: SiteLoginAccount[];
    /** Typed email (password login) — passed on to sign-in. */
    email: string;
    mode: "password" | "otp";
    /** callbackUrl of the login page, used when a website is opened without a specific target. */
    callbackUrl: string | null;
    /** When the login_key stops working (ms since epoch). */
    expiresAt: number;
    /** Sidebar item (menu key) that was open — restored after a reload. */
    view?: string | null;
};

/** Magento keeps a login_key for 15 minutes. */
export const LOGIN_KEY_TTL_MS = 15 * 60 * 1000;

const KEY = "bt_accounts_pending";

export function savePending(value: PendingSiteLogin): void {
    try { sessionStorage.setItem(KEY, JSON.stringify(value)); } catch { /* storage unavailable */ }
}

export function loadPending(): PendingSiteLogin | null {
    try {
        const raw = sessionStorage.getItem(KEY);
        if (!raw) return null;
        const v = JSON.parse(raw);
        if (!v || !v.login_key || !Array.isArray(v.accounts) || !v.accounts.length) return null;
        if (typeof v.expiresAt === "number" && v.expiresAt <= Date.now()) { clearPending(); return null; }
        return v as PendingSiteLogin;
    } catch {
        return null;
    }
}

export function updatePending(patch: Partial<PendingSiteLogin>): void {
    const current = loadPending();
    if (current) savePending({ ...current, ...patch });
}

export function clearPending(): void {
    try { sessionStorage.removeItem(KEY); } catch { /* storage unavailable */ }
}

// Validate callbackUrl after login. Falls back to /{locale}/ (root) which
// middleware redirects to the first Magento category page (e.g. /en/all-tyres/car-tyres.html).
export function safeRedirectUrl(url: string | null | undefined, locale: string): string {
    const fallback = `/${locale}/`;
    if (!url || url.trim() === "") return fallback;
    if (url.includes("/login") || url.includes("/btaccount") || url === `/${locale}` || url === `/${locale}/`) return fallback;
    return url;
}
