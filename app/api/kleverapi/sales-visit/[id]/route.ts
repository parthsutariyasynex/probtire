import { NextRequest, NextResponse } from "next/server";
import { callKleverGraphQL } from "@/lib/api/klever-customer-graphql";
import { KLEVER_SALES_VISIT_QUERY } from "@/src/graphql/queries";
import type { SalesVisit } from "@/modules/sales-visit/types";

// GET — one visit with its review block (GraphQL: kleverSalesVisit). Magento decides who may see it
// (sales person: own visits, supervisor: supervised sales persons') and answers
// "This sales visit is not available." otherwise.
export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    const { id } = await params;
    const visitId = Number(id);
    if (!Number.isInteger(visitId) || visitId < 1) {
        return NextResponse.json({ message: "Invalid visit id." }, { status: 400 });
    }

    const result = await callKleverGraphQL<{ kleverSalesVisit: SalesVisit | null }>(
        request,
        KLEVER_SALES_VISIT_QUERY,
        { id: visitId },
    );
    if (!result.ok) return result.response;

    const visit = result.data.kleverSalesVisit;
    if (!visit) return NextResponse.json({ message: "This sales visit is not available." }, { status: 404 });
    return NextResponse.json({ visit });
}
