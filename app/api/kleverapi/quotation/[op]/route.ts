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
    "pdf": { query: Q.QUOTE_PDF_QUERY, field: "kleverQuotePdf" },
    "to-order-form": { query: Q.QUOTE_TO_ORDER_FORM_QUERY, field: "kleverQuoteToOrderForm" },
    "place-order": { query: Q.QUOTE_PLACE_ORDER_MUTATION, field: "kleverPlaceOrderFromQuote" },
    "update-item-status": { query: Q.QUOTE_ITEM_STATUS_MUTATION, field: "kleverUpdateQuoteItemStatus" },
};

export async function POST(req: NextRequest, { params }: { params: Promise<{ op: string }> }) {
    const { op } = await params;
    const def = OPS[op];
    if (!def) return NextResponse.json({ message: "Unknown operation" }, { status: 404 });
    const token = await getRequestToken(req);
    if (!token) return NextResponse.json({ message: "Unauthorized" }, { status: 401 });

    let body: Record<string, unknown> = {};
    try { body = await req.json(); } catch { /* no body */ }

    // The items input type's name is not known to us (Magento hides its schema), so the list is written
    // into the query as a literal from validated numbers — no variable type is needed.
    let query = def.query;
    let variables: Record<string, unknown> | undefined = def.noVars ? undefined : body;
    if (op === "add-remark") {
        // Same reason as above: the files input type name is unknown, so the arguments are written as a literal.
        const id = Number(body.quote_id);
        const text = typeof body.text === "string" ? body.text.trim().slice(0, 5000) : "";
        const files = Array.isArray(body.files) ? body.files.slice(0, 5) : [];
        if (!Number.isInteger(id) || id <= 0 || (!text && files.length === 0)) return NextResponse.json({ message: "Invalid remark" }, { status: 400 });
        const fl: string[] = [];
        for (const f of files as any[]) {
            const name = typeof f?.name === "string" ? f.name.slice(0, 200) : "";
            const b64 = typeof f?.base64_content === "string" ? f.base64_content : "";
            if (!name || !/^[A-Za-z0-9+/=]+$/.test(b64)) return NextResponse.json({ message: "Invalid file" }, { status: 400 });
            fl.push(`{name:${JSON.stringify(name)},base64_content:"${b64}"}`);
        }
        query = Q.QUOTE_ADD_REMARK_MUTATION.replace("__ARGS__", `quote_id:${id},text:${JSON.stringify(text)}${fl.length ? `,files:[${fl.join(",")}]` : ""}`);
        variables = undefined;
    }
    if (op === "update-item-status") {
        // Product Manager approve / reject — written as a literal (input type names are not known to us).
        const id = Number(body.quote_id);
        const decision = body.decision === "APPROVE" ? "APPROVE" : body.decision === "REJECT" ? "REJECT" : "";
        const remarks = typeof body.remarks === "string" ? body.remarks.trim().slice(0, 5000) : "";
        const rows = Array.isArray(body.items) ? body.items : [];
        const files = Array.isArray(body.files) ? body.files.slice(0, 5) : [];
        if (!Number.isInteger(id) || id <= 0 || !decision) return NextResponse.json({ message: "Invalid request" }, { status: 400 });
        const il: string[] = [];
        for (const r of rows as any[]) {
            const iid = Number(r?.item_id), fq = Number(r?.final_qty), fp = r?.final_price === undefined || r?.final_price === null ? null : Number(r.final_price);
            if (!Number.isInteger(iid) || iid <= 0 || !Number.isFinite(fq) || fq < 0 || (fp !== null && (!Number.isFinite(fp) || fp < 0))) return NextResponse.json({ message: "Invalid items" }, { status: 400 });
            il.push(`{item_id:${iid},final_qty:${fq}${fp !== null ? `,final_price:${fp}` : ""}}`);
        }
        const fl: string[] = [];
        for (const f of files as any[]) {
            const name = typeof f?.name === "string" ? f.name.slice(0, 200) : "";
            const b64 = typeof f?.base64_content === "string" ? f.base64_content : "";
            if (!name || !/^[A-Za-z0-9+/=]+$/.test(b64)) return NextResponse.json({ message: "Invalid file" }, { status: 400 });
            fl.push(`{name:${JSON.stringify(name)},base64_content:"${b64}"}`);
        }
        const parts = [`quote_id:${id}`, `decision:${decision}`];
        if (remarks) parts.push(`remarks:${JSON.stringify(remarks)}`);
        if (il.length) parts.push(`items:[${il.join(",")}]`);
        if (fl.length) parts.push(`files:[${fl.join(",")}]`);
        query = Q.QUOTE_ITEM_STATUS_MUTATION.replace("__INPUT__", parts.join(","));
        variables = undefined;
    }
    if (op === "pdf") {
        const id = Number(body.quote_id);
        const type = body.type === "INVOICE" ? "INVOICE" : body.type === "PROFORMA" ? "PROFORMA" : "";
        if (!Number.isInteger(id) || id <= 0 || !type) return NextResponse.json({ message: "Invalid request" }, { status: 400 });
        query = Q.QUOTE_PDF_QUERY.replace("__ARGS__", `quote_id:${id},type:${type}`);
        variables = undefined;
    }
    if (op === "place-order") {
        // Quote to Order: a real order. Written as a literal from validated values (input type names are not known).
        const id = Number(body.quote_id);
        const clean = (v: unknown, max = 300) => (typeof v === "string" ? v.trim().slice(0, max) : "");
        const shipping = clean(body.shipping_method, 60), payment = clean(body.payment_method, 60);
        if (!Number.isInteger(id) || id <= 0 || !/^[a-z0-9_]+$/i.test(shipping) || !/^[a-z0-9_]+$/i.test(payment)) {
            return NextResponse.json({ message: "Invalid request" }, { status: 400 });
        }
        const parts = [`quote_id:${id}`, `shipping_method:${JSON.stringify(shipping)}`, `payment_method:${JSON.stringify(payment)}`];
        const addr = Number(body.address_id);
        if (Number.isInteger(addr) && addr > 0) parts.push(`address_id:${addr}`);
        for (const k of ["po_number", "pickup_person_name", "pickup_person_id", "pickup_mobile", "pickup_date", "pickup_time", "order_comment", "pickup_store_id"] as const) {
            const v = clean(body[k], k === "order_comment" ? 5000 : 200);
            if (v) parts.push(`${k}:${JSON.stringify(v)}`);
        }
        for (const key of ["po_files", "payment_files"] as const) {
            const list = Array.isArray(body[key]) ? (body[key] as any[]).slice(0, 5) : [];
            const out: string[] = [];
            for (const f of list) {
                const name = typeof f?.name === "string" ? f.name.slice(0, 200) : "";
                const b64 = typeof f?.base64_content === "string" ? f.base64_content : "";
                if (!name || !/^[A-Za-z0-9+/=]+$/.test(b64)) return NextResponse.json({ message: "Invalid file" }, { status: 400 });
                out.push(`{name:${JSON.stringify(name)},base64_content:"${b64}"}`);
            }
            if (out.length) parts.push(`${key}:[${out.join(",")}]`);
        }
        query = Q.QUOTE_PLACE_ORDER_MUTATION.replace("__INPUT__", parts.join(","));
        variables = undefined;
    }
    if (op === "update-items") {
        const rows = Array.isArray(body.items) ? body.items : [];
        const lit = rows.map((r: any) => {
            const id = Number(r?.item_id), qty = Number(r?.qty), price = r?.quote_price;
            if (!Number.isInteger(id) || id <= 0 || !Number.isFinite(qty) || qty < 0) return null;
            const p = price === undefined || price === null || price === "" ? null : Number(price);
            return `{item_id:${id},qty:${qty}${p !== null && Number.isFinite(p) && p >= 0 ? `,quote_price:${p}` : ""}}`;
        });
        if (lit.length === 0 || lit.includes(null)) return NextResponse.json({ message: "Invalid items" }, { status: 400 });
        query = Q.QUOTE_UPDATE_ITEMS_MUTATION.replace("__ITEMS__", lit.join(","));
        variables = undefined;
    }

    try {
        const res = await fetch(MAGENTO_GRAPHQL, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                Store: toStoreCode(getLocaleFromRequest(req), req),
                Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify({ query, variables }),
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
