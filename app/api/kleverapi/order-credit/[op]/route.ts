import { NextRequest, NextResponse } from "next/server";
import { getRequestToken } from "@/lib/api/auth-helper";
import { getLocaleFromRequest } from "@/lib/api/magento-url";
import { toStoreCode } from "@/lib/store/website";
import * as C from "@/src/graphql/orderCredit";

// POST /api/kleverapi/order-credit/<view|decide|remark> — Credit Manager order view (Credit Approval panel).
// Magento applies the rules; its { success, messages } and GraphQL errors are passed on.
const MAGENTO_GRAPHQL = (process.env.NEXT_PUBLIC_MAGENTO_BASE_URL || "") + "/graphql";

const OPS: Record<string, { query: string; field: string }> = {
    view: { query: C.ORDER_CREDIT_QUERY, field: "kleverOrderCredit" },
    decide: { query: C.ORDER_CREDIT_DECISION_MUTATION, field: "kleverCreditDecision" },
    remark: { query: C.ORDER_ADD_REMARK_MUTATION, field: "kleverAddOrderRemark" },
};

export async function POST(req: NextRequest, { params }: { params: Promise<{ op: string }> }) {
    const { op } = await params;
    const def = OPS[op];
    if (!def) return NextResponse.json({ message: "Unknown operation" }, { status: 404 });
    const token = await getRequestToken(req);
    if (!token) return NextResponse.json({ message: "Unauthorized" }, { status: 401 });

    let body: any = {};
    try { body = await req.json(); } catch { /* no body */ }
    const order_id = Number(body?.order_id);
    if (!Number.isInteger(order_id) || order_id <= 0) return NextResponse.json({ message: "Invalid order" }, { status: 400 });

    const variables: Record<string, unknown> = { order_id };
    if (op === "decide") {
        if (body.decision !== "APPROVE" && body.decision !== "REJECT") return NextResponse.json({ message: "Invalid decision" }, { status: 400 });
        variables.decision = body.decision;
    }
    if (op !== "view") {
        const files = Array.isArray(body.files) ? body.files.slice(0, 5) : [];
        variables.files = files
            .filter((f: any) => f && typeof f.name === "string" && typeof f.base64_content === "string" && /^[A-Za-z0-9+/=]*$/.test(f.base64_content))
            .map((f: any) => ({ name: f.name, base64_content: f.base64_content }));
        if (op === "decide") variables.comment = typeof body.comment === "string" ? body.comment : "";
        else variables.text = typeof body.text === "string" ? body.text : "";
    }

    try {
        const res = await fetch(MAGENTO_GRAPHQL, {
            method: "POST",
            headers: { "Content-Type": "application/json", Store: toStoreCode(getLocaleFromRequest(req), req), Authorization: `Bearer ${token}` },
            body: JSON.stringify({ query: def.query, variables }),
            cache: "no-store",
        });
        const json = await res.json();
        if (Array.isArray(json?.errors) && json.errors.length > 0) {
            return NextResponse.json({ message: json.errors[0]?.message || "Request failed", category: json.errors[0]?.extensions?.category }, { status: 403 });
        }
        return NextResponse.json(json?.data?.[def.field] ?? null);
    } catch (e: any) {
        return NextResponse.json({ message: e?.message || "Server error" }, { status: 500 });
    }
}
