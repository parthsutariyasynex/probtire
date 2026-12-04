import { NextRequest, NextResponse } from "next/server";
import { callKleverGraphQL } from "@/lib/api/klever-customer-graphql";
import { KLEVER_PAYMENT_HISTORY_BY_ID_QUERY } from "@/src/graphql/queries";
import { KLEVER_PAYMENT_HISTORY_EDIT_MUTATION } from "@/src/graphql/mutations";

type Ctx = { params: Promise<{ id: string }> };

async function paymentIdOf(ctx: Ctx): Promise<number | null> {
    const n = Number((await ctx.params).id);
    return Number.isInteger(n) && n > 0 ? n : null;
}

// GET → one payment record (Edit Payment form).
export async function GET(request: NextRequest, ctx: Ctx) {
    const paymentId = await paymentIdOf(ctx);
    if (!paymentId) return NextResponse.json({ message: "Invalid payment id" }, { status: 400 });

    const r = await callKleverGraphQL<any>(request, KLEVER_PAYMENT_HISTORY_BY_ID_QUERY, { paymentId });
    if (!r.ok) return r.response;
    if (!r.data.kleverPaymentHistoryById) return NextResponse.json({ message: "Payment not found" }, { status: 404 });
    return NextResponse.json(r.data.kleverPaymentHistoryById);
}

// PUT / POST → save the edited payment.
async function edit(request: NextRequest, ctx: Ctx) {
    const paymentId = await paymentIdOf(ctx);
    if (!paymentId) return NextResponse.json({ message: "Invalid payment id" }, { status: 400 });
    const body = await request.json().catch(() => ({}));

    const paid = body.paidPayment ?? body.paid_payment;
    const paidPayment = paid === undefined || paid === null || paid === "" ? null : Number(paid);
    if (paidPayment !== null && (!Number.isFinite(paidPayment) || paidPayment <= 0)) {
        return NextResponse.json({ message: "Paid payment must be greater than 0" }, { status: 400 });
    }

    const r = await callKleverGraphQL<any>(request, KLEVER_PAYMENT_HISTORY_EDIT_MUTATION, {
        paymentId,
        paymentDate: body.paymentDate ?? body.payment_date ?? null,
        paymentMethod: body.paymentMethod ?? body.payment_method ?? null,
        sapInvoiceNo: body.sapInvoiceNo ?? body.sap_invoice_no ?? null,
        paidPayment,
        receiverName: body.receiverName ?? body.receiver_name ?? null,
        remarks: body.remarks ?? null,
        comment1: body.comment1 ?? null,
        comment2: body.comment2 ?? null,
        signedDocBase64: body.signedDocBase64 ?? null,
        signedDocName: body.signedDocName ?? null,
    });
    if (!r.ok) return r.response;

    const result = r.data.kleverPaymentHistoryEdit;
    if (!result?.success) return NextResponse.json({ message: result?.message || "Update failed" }, { status: 400 });
    return NextResponse.json(result);
}

export const PUT = edit;
export const POST = edit;
