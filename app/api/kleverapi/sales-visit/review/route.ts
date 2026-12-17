import { NextRequest, NextResponse } from "next/server";
import { callKleverGraphQL } from "@/lib/api/klever-customer-graphql";
import { KLEVER_REVIEW_SALES_VISIT_MUTATION } from "@/src/graphql/mutations";
import type { SalesVisitReviewInput, SalesVisitReviewResult } from "@/modules/sales-visit/types";

// POST — approve / reject / remark a sales visit (GraphQL: kleverReviewSalesVisit).
// Body: { input: { visit_id, action: "approve" | "reject" | "remark", text?, attachments? } }.
// Magento checks the role and the visit state; only the shape is checked here.
export async function POST(request: NextRequest) {
    let body: { input?: SalesVisitReviewInput } | null = null;
    try {
        body = await request.json();
    } catch {
        return NextResponse.json({ message: "Invalid request body." }, { status: 400 });
    }
    const input = body?.input;
    if (!input || !Number.isInteger(Number(input.visit_id)) || !["approve", "reject", "remark"].includes(input.action)) {
        return NextResponse.json({ message: "Missing or invalid input." }, { status: 400 });
    }

    const result = await callKleverGraphQL<{ kleverReviewSalesVisit: SalesVisitReviewResult | null }>(
        request,
        KLEVER_REVIEW_SALES_VISIT_MUTATION,
        { input: { ...input, visit_id: Number(input.visit_id) } },
    );
    if (!result.ok) return result.response;

    const review = result.data.kleverReviewSalesVisit;
    if (!review?.success) {
        return NextResponse.json({ message: review?.message || "The review could not be saved." }, { status: 400 });
    }
    return NextResponse.json(review);
}
