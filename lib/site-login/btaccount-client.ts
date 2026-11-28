"use client";
import { STORE_HEADER, storeCodeFromPath } from "@/lib/store/website";
// Browser helper + types for the /btaccount page (see app/api/kleverapi/btaccount/[op]/route.ts).

export class BtError extends Error {
    constructor(message: string, public status: number, public category?: string | null) {
        super(message);
    }
    /** The login_key is expired / used up → the page goes back to /login. */
    get isAuth(): boolean {
        return this.status === 401 || this.category === "graphql-authentication";
    }
}

/** POST one /btaccount operation (login_key, or the logged-in session when it is null); throws BtError with Magento's message on failure. */
export async function btCall<T = any>(
    op: "choices" | "filter-options" | "orders" | "attachments" | "notifications" | "notification-mark-read" | "notification-remove" | "statement",
    body: { login_key?: string | null; lang: string } & Record<string, unknown>,
): Promise<T> {
    const res = await fetch(`/api/kleverapi/btaccount/${op}`, {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
            "x-locale": body.lang,
            // Website of this page (/roya_en/btaccount → roya_en): a session token only works there.
            ...(storeCodeFromPath(window.location.pathname) ? { [STORE_HEADER]: storeCodeFromPath(window.location.pathname)! } : {}),
        },
        body: JSON.stringify(body),
        cache: "no-store",
    });
    const data = await res.json().catch(() => null);
    if (!res.ok) throw new BtError(data?.message || `Error ${res.status}`, res.status, data?.category);
    return data as T;
}

export type BtMenuItem = { key: string; label: string; path: string | null; has_table: boolean };

export type BtChoices = {
    expires_in: number;
    choose_path: string | null;
    accounts: { account_id: number; name: string | null; label: string | null; logo: string | null; store_code: string | null; store_url: string | null; website_code: string | null }[];
    menu: BtMenuItem[];
};

export type BtFilterOptions = {
    websites: { account_id: number; label: string; store_code: string }[];
    statuses: { value: string; label: string }[];
    companies: { value: string; label: string; company_name: string | null; account_id: number | null; website: string | null }[];
    document_types: { value: string; label: string }[];
    invoice_due: { value: string; label: string }[];
    statement_types: { value: string; label: string }[];
};

export type BtFilter = {
    account_id?: number;
    status?: string;
    company_id?: number;
    order_number?: string;
    company_code?: string;
    document_type?: string;
    invoice_due?: string;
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
