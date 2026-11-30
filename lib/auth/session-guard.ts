"use client";
// ─── Global guard for Magento authentication failures ───────────────────────
// When Magento rejects the customer token (expired, revoked or invalid), every API
// route of this app answers with an error that carries Magento's own error. Like the
// Magento storefront, the customer is then logged out and sent to the Login page —
// no "Could not load …" message, no stuck loader.
//
// One fetch wrapper (installed by ProtectedLayout) checks every same-origin /api/*
// response. It never changes a successful response.

/** Magento error categories / messages that mean "this customer token is not valid". */
const AUTH_CATEGORY_RE = /"category"\s*:\s*"graphql-authentication"/i;
const AUTH_MESSAGE_RE = new RegExp(
    [
        "current customer isn'?t authori[sz]ed",
        "request is allowed for logged in customer",
        "consumer isn'?t authori[sz]ed",
        "could not read a token",
        "token (?:has )?(?:expired|been revoked)",
        "(?:customer|user|access) token is (?:invalid|expired|revoked)",
        "invalid (?:customer |access )?token",
    ].join("|"),
    "i",
);

// Endpoints whose 401 means wrong credentials / OTP, not an expired session.
const EXCLUDED_API = [
    "/api/auth/",
    "/api/kleverapi/site-login",
    "/api/kleverapi/login",
    "/api/login-otp",
    "/api/send-otp",
    "/api/forgot-password",
    "/api/kleverapi/forget-password-mobile",
    "/api/kleverapi/change-password",
];
const EXCLUDED_API_RE = /^\/api\/kleverapi\/subaccounts\/[^/]+\/login/;

// Pages where an auth error is expected and must not redirect (the user is logging in).
const AUTH_PAGES_RE = /^\/[^/]+\/(?:login|forgot-password)(?:\/|$)/;

let installed = false;
let sessionActive = false;
let guestOnPublicPage = false;
let handlingFailure = false;
let onFailure: (() => void) | null = null;
// While the customer switches to another website the session already holds the NEW website's token,
// but the page (its address / store code) is still the OLD one until the navigation lands: background
// calls in that gap are refused by Magento (token and store of different websites) and must not log
// the customer out.
let pausedUntil = 0;

/** Ignore Magento auth errors for `ms` — call right before switching the session to another website. */
export function pauseAuthGuard(ms = 20000): void {
    pausedUntil = Date.now() + ms;
}

/** End the pause (the switch failed: a real auth error must log out again). */
export function resumeAuthGuard(): void {
    pausedUntil = 0;
}

/**
 * ProtectedLayout keeps this in sync with the NextAuth session:
 *   active           — signed in with a Magento token
 *   guestOnPublic    — definitely signed out, on a page guests may see (About, Locations…);
 *                      a background auth error there must not push the visitor to Login
 */
export function setSessionActive(active: boolean, guestOnPublic = false): void {
    sessionActive = active;
    guestOnPublicPage = !active && guestOnPublic;
    if (active) handlingFailure = false;
}

/** True when an error body is Magento rejecting the customer token. */
export function isMagentoAuthError(body: string): boolean {
    return AUTH_CATEGORY_RE.test(body) || AUTH_MESSAGE_RE.test(body);
}

function apiPath(input: RequestInfo | URL): string | null {
    try {
        const raw = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
        const url = new URL(raw, window.location.href);
        if (url.origin !== window.location.origin || !url.pathname.startsWith("/api/")) return null;
        return url.pathname;
    } catch {
        return null;
    }
}

function isExcluded(path: string): boolean {
    return EXCLUDED_API.some((p) => path.startsWith(p)) || EXCLUDED_API_RE.test(path);
}

/** A request that never settles: the page keeps its loading state while it redirects. */
function pending<T>(): Promise<T> {
    return new Promise<T>(() => { /* navigation replaces the page */ });
}

/**
 * Wrap window.fetch once. `handler` clears the session and opens the Login page;
 * it runs at most once per failure.
 */
export function installAuthFetchGuard(handler: () => void): void {
    onFailure = handler;
    if (installed || typeof window === "undefined") return;
    installed = true;

    const originalFetch = window.fetch.bind(window);

    window.fetch = async (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
        const path = apiPath(input);
        if (!path || isExcluded(path)) return originalFetch(input, init);

        // Already logging out — hold every further API call so nothing shows an error.
        if (handlingFailure) return pending();

        const response = await originalFetch(input, init);
        if (response.ok || guestOnPublicPage || Date.now() < pausedUntil || AUTH_PAGES_RE.test(window.location.pathname)) return response;

        let authFailure = response.status === 401 && sessionActive;
        if (!authFailure && response.status >= 400) {
            try {
                authFailure = isMagentoAuthError(await response.clone().text());
            } catch { /* unreadable body — not ours to judge */ }
        }
        if (!authFailure) return response;

        if (!handlingFailure) {
            handlingFailure = true;
            console.warn(`[session-guard] Magento rejected the customer token (${response.status} ${path}) — logging out.`);
            try { onFailure?.(); } catch (err) { console.error("[session-guard] logout failed:", err); }
        }
        return pending();
    };
}
