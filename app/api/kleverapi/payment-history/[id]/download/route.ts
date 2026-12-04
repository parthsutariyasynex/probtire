import { NextRequest, NextResponse } from "next/server";
import { callKleverGraphQL } from "@/lib/api/klever-customer-graphql";
import { KLEVER_PAYMENT_HISTORY_RECEIPT_QUERY } from "@/src/graphql/queries";

// GET → the payment receipt as a PDF download (Magento returns it base64-encoded).
export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    const id = Number((await params).id);
    if (!Number.isInteger(id) || id <= 0) return NextResponse.json({ message: "Invalid payment id" }, { status: 400 });

    const r = await callKleverGraphQL<any>(request, KLEVER_PAYMENT_HISTORY_RECEIPT_QUERY, { paymentId: id });
    if (!r.ok) return r.response;

    const receipt = r.data.kleverPaymentHistoryReceipt;
    if (!receipt?.success || !receipt?.base64) return NextResponse.json({ message: "Receipt not available" }, { status: 404 });

    const filename = String(receipt.filename || `payment-receipt-${id}.pdf`).replace(/[^\w.\-]/g, "_");
    return new NextResponse(Buffer.from(receipt.base64, "base64"), {
        status: 200,
        headers: {
            "Content-Type": receipt.mime_type || "application/pdf",
            "Content-Disposition": `attachment; filename="${filename}"`,
            "Cache-Control": "private, no-store",
        },
    });
}
