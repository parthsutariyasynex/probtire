"use client";
// Browser helper + types for the /btaccount page (see app/api/kleverapi/btaccount/[op]/route.ts).

export class BtError extends Error {
    constructor(message: string, public status: number, public category?: string | null) {
        super(message);
    }
    /** The login_key is expired / used up → the page goes back to /login. */
    get isAuth(): boolean {
        return this.status === 401 || this.category === "graphql-authentication";
    }
    /** "This page is not available for your account." (Credit / Product Manager asked for a page outside their menu) → open the Dashboard. */
    get isNotAllowed(): boolean {
        return /not available for your account/i.test(this.message);
    }
}

/** POST one /btaccount operation (login_key, or the logged-in session when it is null); throws BtError with Magento's message on failure. */
export async function btCall<T = any>(
    op: "accounts" | "choices" | "filter-options" | "orders" | "attachments" | "notifications" | "notification-mark-read" | "notification-remove" | "statement",
    body: { login_key?: string | null; lang: string } & Record<string, unknown>,
): Promise<T> {
    const res = await fetch(`/api/kleverapi/btaccount/${op}`, {
        method: "POST",
        // /btaccount has no store code in its address; in session mode the server takes the
        // website from the session itself.
        headers: { "Content-Type": "application/json", "x-locale": body.lang },
        body: JSON.stringify(body),
        cache: "no-store",
    });
    const data = await res.json().catch(() => null);
    if (!res.ok) throw new BtError(data?.message || `Error ${res.status}`, res.status, data?.category);
    return data as T;
}

/** Address of /btaccount (no store code, like Magento): ?p=<menu item> and ?lang=ar for Arabic. */
export function btAccountUrl(lang: string, p?: string | null): string {
    const q = new URLSearchParams();
    if (p && p !== "dashboard") q.set("p", p);
    if (lang === "ar") q.set("lang", "ar");
    const s = q.toString();
    return `/btaccount${s ? `?${s}` : ""}`;
}

export type BtMenuItem = { key: string; label: string; path: string | null; has_table: boolean };

export type BtChoices = {
    expires_in: number;
    choose_path: string | null;
    accounts: { account_id: number; name: string | null; label: string | null; logo: string | null; store_code: string | null; store_url: string | null; website_code: string | null }[];
    menu: BtMenuItem[];
};

export type BtStatementType = { value: string; label: string; selected?: boolean | null };

export type BtFilterOptions = {
    websites: { account_id: number; label: string; store_code: string }[];
    statuses: { value: string; label: string }[];
    companies: { value: string; label: string; company_name: string | null; account_id: number | null; website: string | null }[];
    document_types: { value: string; label: string }[];
    invoice_due: { value: string; label: string }[];
    /** Types of the website of the `account_id` asked for (Al-Talayi's when none). */
    statement_types: BtStatementType[];
    /** Statement types are per website, as on each live website. */
    statement_types_by_website?: {
        account_id: number;
        website: string;
        /** "-- Select Type --": show it as the first, empty option (Roya, Afaq, Arkan). null = none. */
        placeholder: string | null;
        types: BtStatementType[];
    }[];
    /** Sales Person: the master accounts (customers) of each website. Empty masters = no field. */
    statement_masters_by_website?: {
        account_id: number;
        website: string;
        own_allowed: boolean;
        own_label: string | null;
        masters: { value: string; label: string; company_name: string | null; customer_code: string | null }[];
    }[];
};

export type BtFilter = {
    account_id?: number;
    status?: string;
    company_id?: number;
    order_number?: string;
    company_code?: string;
    document_type?: string;
    invoice_due?: string;
    /** YYYY-MM-DD (Saudi date) — orders from / up to and including this day. */
    date_from?: string;
    date_to?: string;
};

export type BtTable<Row> = {
    total_count: number;
    total_pages: number;
    current_page: number;
    page_size: number;
    show_company?: boolean;
    items: Row[];
};

type RowBase = { account_id: number; website: string; store_code: string; order_path: string | null };

export type BtOrderRow = RowBase & {
    order_id: number; order_number: string; sap_order_number: string; date: string; order_total: string;
    ordered_by: string; company: string; company_code: string; status: string;
};

export type BtAttachmentRow = RowBase & {
    id: number; order_id: number; order_number: string; file_name: string; file_url: string;
    company: string; company_code: string; document_type: string; created_on: string;
    invoice_due: string; invoice_due_status: string; payment_status: string;
};

export type BtNotificationRow = RowBase & {
    id: number; date: string; title: string; message: string; is_read: boolean; order_id: number;
};

export type BtStatement = { account: { account_id: number; label: string }; file_name: string; content_type: string; pdf_base64: string };
