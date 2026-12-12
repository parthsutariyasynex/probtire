import { NextRequest, NextResponse } from "next/server";
import { getRequestToken } from "@/lib/api/auth-helper";
import { getLocaleFromRequest } from "@/lib/api/magento-url";
import { toStoreCode } from "@/lib/store/website";
import * as Q from "@/src/graphql/quotation";

// POST /api/kleverapi/quotation/<op> — proxy for Klever_Quotation. Body: the operation's variables.
// Magento runs the website's own rules; its { success, messages } / GraphQL errors are passed on.
const MAGENTO_GRAPHQL = (process.env.NEXT_PUBLIC_MAGENTO_BASE_URL || "") + "/graphql";

const OPS: Record<string, { query: string; field: string; noVars?: boolean }> = {
    "can-request": { query: Q.QUOTE_CAN_REQUEST_QUERY, field: "kleverCanRequestQuotation", noVars: true },
    "cart": { query: Q.QUOTE_CART_QUERY, field: "kleverQuoteCart", noVars: true },
    "add": { query: Q.QUOTE_ADD_MUTATION, field: "kleverAddToQuote" },
    "update-items": { query: Q.QUOTE_UPDATE_ITEMS_MUTATION, field: "kleverUpdateQuoteItems" },
    "remove-item": { query: Q.QUOTE_REMOVE_ITEM_MUTATION, field: "kleverRemoveQuoteItem" },
    "clear": { query: Q.QUOTE_CLEAR_MUTATION, field: "kleverClearQuote", noVars: true },
    "submit": { query: Q.QUOTE_SUBMIT_MUTATION, field: "kleverSubmitQuote" },
    "list": { query: Q.QUOTATIONS_QUERY, field: "kleverQuotations" },
    "view": { query: Q.QUOTATION_QUERY, field: "kleverQuotation" },
    "add-remark": { query: Q.QUOTE_ADD_REMARK_MUTATION, field: "kleverAddQuoteRemark" },
};

export async function POST(req: NextRequest, { params }: { params: Promise<{ op: string }> }) {
    const { op } = await params;
    const def = OPS[op];
    if (!def) return NextResponse.json({ message: "Unknown operation" }, { status: 404 });
    const token = await getRequestToken(req);
    if (!token) return NextResponse.json({ message: "Unauthorized" }, { status: 401 });

    let body: Record<string, unknown> = {};
    try { body = await req.json(); } catch { /* no body */ }

    try {
        const res = await fetch(MAGENTO_GRAPHQL, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                Store: toStoreCode(getLocaleFromRequest(req), req),
                Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify({ query: def.query, variables: def.noVars ? undefined : body }),
            cache: "no-store",
        });
        const json = await res.json();
        const err = Array.isArray(json?.errors) && json.errors.length ? json.errors[0] : null;
        if (err) {
            // Quotation off for this website / wrong role: the page just hides itself.
            return NextResponse.json({ message: String(err.message || "Error"), category: err.extensions?.category }, { status: 403 });
        }
        return NextResponse.json(json?.data?.[def.field] ?? null);
    } catch (e) {
        console.error("[quotation]", op, e);
        return NextResponse.json({ message: "Internal server error" }, { status: 500 });
    }
}
