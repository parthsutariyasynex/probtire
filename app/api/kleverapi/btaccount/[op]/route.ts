import { NextRequest, NextResponse } from "next/server";
import { getToken } from "next-auth/jwt";
import { siteLoginGraphql, SiteLoginError } from "@/lib/site-login/server";
import { getRequestToken } from "@/lib/api/auth-helper";
import { getLocaleFromRequest } from "@/lib/api/magento-url";
import { toStoreCode } from "@/lib/store/website";
import {
    BT_ACCOUNTS_QUERY,
    BT_ATTACHMENTS_QUERY,
    BT_CHOICES_QUERY,
    BT_FILTER_OPTIONS_QUERY,
    BT_NOTIFICATIONS_QUERY,
    BT_NOTIFICATION_MARK_READ_MUTATION,
    BT_NOTIFICATION_REMOVE_MUTATION,
    BT_ORDERS_QUERY,
    BT_STATEMENT_MUTATION,
} from "@/src/graphql/btaccount";

// POST /api/kleverapi/btaccount/<op> — proxy for the /btaccount page (Klever_AccountWebsiteSwitch).
// Body: { login_key?, lang, ...args }. Two ways to authenticate (same data either way):
//   • login_key — straight after login on /login (the browser holds it in sessionStorage);
//   • no login_key — the logged-in customer's token (NextAuth session), used after a website was
//     opened (e.g. "Back To BTire Account" from an order). Magento then returns the token's
//     customer + its accounts with the same e-mail on the other websites.
// Requests carry the browser's cookies (Cloudflare); nothing is stored on the server.
// Success: the resolver's result as JSON. Failure: { message, category } with a matching status
// (401 = key expired / used up → the page goes back to /login).

type Op = {
    query: string;
    field: string;
    /** Variables taken from the request body. */
    build: (b: any) => Record<string, unknown>;
    /** The query declares no variables (login_key / lang are not sent). */
    noVars?: boolean;
    /** Always ask for English data, whatever the page language (as the live site does). */
    english?: boolean;
};

const int = (v: unknown): number | undefined => {
    const n = Number(v);
    return Number.isInteger(n) ? n : undefined;
};
const str = (v: unknown, max = 100): string | undefined =>
    typeof v === "string" && v.trim() !== "" ? v.trim().slice(0, max) : undefined;

/** Table filter: only the documented keys, with the documented types. */
function filterOf(raw: any): Record<string, unknown> {
    const f: Record<string, unknown> = {};
    if (!raw || typeof raw !== "object") return f;
    for (const k of ["account_id", "company_id"] as const) { const n = int(raw[k]); if (n !== undefined && n > 0) f[k] = n; }
    for (const k of ["status", "order_number", "company_code", "document_type", "invoice_due"] as const) {
        const s = str(raw[k], 50);
        if (s !== undefined) f[k] = s;
    }
    for (const k of ["date_from", "date_to"] as const) {
        const s = str(raw[k], 10);
        if (s !== undefined && /^\d{4}-\d{2}-\d{2}$/.test(s)) f[k] = s;
    }
    return f;
}

const table = (b: any) => ({ currentPage: int(b.currentPage) ?? 1, filter: filterOf(b.filter) });

const OPS: Record<string, Op> = {
    "accounts": { query: BT_ACCOUNTS_QUERY, field: "kleverSiteLoginAccounts", build: () => ({}), noVars: true },
    "choices": { query: BT_CHOICES_QUERY, field: "kleverSiteLoginChoices", build: () => ({}) },
    "filter-options": { query: BT_FILTER_OPTIONS_QUERY, field: "kleverAccountFilterOptions", build: (b) => ({ account_id: int(b.account_id) }) },
    "orders": { query: BT_ORDERS_QUERY, field: "kleverAccountOrders", build: table, english: true },
    "attachments": { query: BT_ATTACHMENTS_QUERY, field: "kleverAccountAttachments", build: table },
    "notifications": { query: BT_NOTIFICATIONS_QUERY, field: "kleverAccountNotifications", build: table },
    "notification-mark-read": { query: BT_NOTIFICATION_MARK_READ_MUTATION, field: "kleverAccountNotificationMarkAsRead", build: (b) => ({ account_id: int(b.account_id), id: int(b.id) }) },
    "notification-remove": { query: BT_NOTIFICATION_REMOVE_MUTATION, field: "kleverAccountNotificationRemove", build: (b) => ({ account_id: int(b.account_id), id: int(b.id) }) },
    "statement": {
        query: BT_STATEMENT_MUTATION,
        field: "kleverAccountStatement",
        build: (b) => ({
            account_id: int(b.account_id),
            master_account_id: int(b.master_account_id),
            start_date: str(b.start_date, 10),
            end_date: str(b.end_date, 10),
            statement_type: str(b.statement_type, 20),
        }),
    },
};

/**
 * Store view of the logged-in customer's own website (kept in the NextAuth session at login).
 * /btaccount has no store code in its address, and a customer token only works with the store
 * view of its own website — so the session, not the page URL, tells which one.
 */
async function sessionStoreCode(request: NextRequest): Promise<string | null> {
    try {
        const jwt: any = await getToken({ req: request as any, secret: process.env.NEXTAUTH_SECRET });
        const code = jwt?.storeCode;
        return typeof code === "string" && /^[a-z0-9_]+$/i.test(code) ? code : null;
    } catch {
        return null;
    }
}

/** Same website, Same website, store view in the given language (en/ar → lang, roya_ar → roya_en). */
const withLang = (code: string, lang: "en" | "ar"): string =>
    /^(en|ar)$/i.test(code) ? lang : code.replace(/_(en|ar)$/i, `_${lang}`);

const statusOf = (category?: string): number =>
    category === "graphql-authentication" ? 401
        : category === "graphql-authorization" ? 403
            : category === "graphql-input" ? 400
                : 502;

export async function POST(request: NextRequest, { params }: { params: Promise<{ op: string }> }) {
    const { op: opName } = await params;
    const op = OPS[opName];
    if (!op) return NextResponse.json({ message: "Unknown operation" }, { status: 404 });

    const body = await request.json().catch(() => ({}));
    const lang = body?.lang === "ar" ? "ar" : "en";
    const loginKey = str(body?.login_key, 200);
    if (loginKey && !/^[A-Za-z0-9_-]+$/.test(loginKey)) {
        return NextResponse.json({ message: "Please log in again.", category: "graphql-authentication" }, { status: 401 });
    }

    // No login_key → the logged-in customer's token (Authorization header or NextAuth cookie).
    const token = loginKey ? null : await getRequestToken(request);
    if (!loginKey && !token) {
        return NextResponse.json({ message: "Please log in again.", category: "graphql-authentication" }, { status: 401 });
    }

    try {
        const data = await siteLoginGraphql(
            op.query,
            op.noVars ? {} : { ...op.build(body), ...(loginKey ? { login_key: loginKey } : {}), lang: op.english ? "en" : lang },
            {
                // A customer token only works with the store view of its own website (the one the
                // login chose, kept in the selected_store cookie); a login_key works with any.
                store: token ? withLang((await sessionStoreCode(request)) ?? toStoreCode(getLocaleFromRequest(request), request), "en") : op.english ? "en" : lang,
                token,
                cookies: request.headers.get("cookie"),
            },
        );
        return NextResponse.json(data?.[op.field] ?? null, { headers: { "Cache-Control": "no-store" } });
    } catch (error: any) {
        if (error instanceof SiteLoginError) {
            return NextResponse.json({ message: error.message, category: error.category ?? null }, { status: statusOf(error.category) });
        }
        return NextResponse.json({ message: error?.message || "Request failed" }, { status: 500 });
    }
}
