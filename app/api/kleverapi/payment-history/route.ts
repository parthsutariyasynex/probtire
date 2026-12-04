import { NextRequest, NextResponse } from "next/server";
import { callKleverGraphQL } from "@/lib/api/klever-customer-graphql";
import { KLEVER_PAYMENT_HISTORY_QUERY } from "@/src/graphql/queries";
import { KLEVER_PAYMENT_HISTORY_SAVE_MUTATION } from "@/src/graphql/mutations";

// Magento order ids reach us either as a number ("123") or as the base64 GraphQL id — only a
// plain positive integer can be sent to the Klever payment operations (they take Int).
function toOrderId(raw: unknown): number | null {
    const n = Number(raw);
    return Number.isInteger(n) && n > 0 ? n : null;
}

// GET → payment history list (optionally of one order). The Klever payment module answers
// "only available on the Autoono websites" (400) on every other website.
export async function GET(request: NextRequest) {
    const sp = new URL(request.url).searchParams;
    const orderId = toOrderId(sp.get("orderId") ?? sp.get("order_id"));

    const r = await callKleverGraphQL<any>(request, KLEVER_PAYMENT_HISTORY_QUERY, {
        orderId,
        paymentStatus: sp.get("paymentStatus"),
        paymentMethod: sp.get("paymentMethod"),
        pageSize: Number(sp.get("pageSize") || "20"),
        currentPage: Number(sp.get("currentPage") || "1"),
    });
    if (!r.ok) return r.response;
    return NextResponse.json(r.data.kleverPaymentHistory ?? { items: [], total_count: 0 });
}

// POST → save the payment (Make Payment submit).
export async function POST(request: NextRequest) {
    const body = await request.json().catch(() => ({}));
    const orderId = toOrderId(body.orderId ?? body.order_id);
    const paidPayment = Number(body.paidPayment ?? body.paid_payment ?? body.amount);

    if (!orderId || !Number.isFinite(paidPayment) || paidPayment <= 0) {
        return NextResponse.json({ message: "orderId and paidPayment are required" }, { status: 400 });
    }

    const r = await callKleverGraphQL<any>(request, KLEVER_PAYMENT_HISTORY_SAVE_MUTATION, {
        orderId,
        paidPayment,
        paymentDate: body.paymentDate ?? body.payment_date ?? null,
        paymentMethod: body.paymentMethod ?? body.payment_method ?? null,
        sapInvoiceNo: body.sapInvoiceNo ?? body.sap_invoice_no ?? null,
        remarks: body.remarks ?? null,
        comment1: body.comment1 ?? null,
        comment2: body.comment2 ?? null,
        signedDocBase64: body.signedDocBase64 ?? null,
        signedDocName: body.signedDocName ?? null,
    });
    if (!r.ok) return r.response;

    const result = r.data.kleverPaymentHistorySave;
    if (!result?.success) {
        return NextResponse.json({ message: result?.message || "Payment failed" }, { status: 400 });
    }
    return NextResponse.json(result);
}
