import { NextRequest, NextResponse } from "next/server";
import { callKleverGraphQL } from "@/lib/api/klever-customer-graphql";
import { KLEVER_SALES_VISITS_QUERY } from "@/src/graphql/queries";
import type { SalesVisitList } from "@/modules/sales-visit/types";

// GET ?pageSize=&currentPage= — the sales person's submitted visits (GraphQL: kleverSalesVisits),
// newest first. pageSize is capped at 100 like Magento.
export async function GET(request: NextRequest) {
    const params = request.nextUrl.searchParams;
    const pageSize = Math.min(100, Math.max(1, Number(params.get("pageSize")) || 20));
    const currentPage = Math.max(1, Number(params.get("currentPage")) || 1);

    const result = await callKleverGraphQL<{ kleverSalesVisits: SalesVisitList | null }>(
        request,
        KLEVER_SALES_VISITS_QUERY,
        { pageSize, currentPage },
    );
    if (!result.ok) return result.response;

    const list = result.data.kleverSalesVisits;
    return NextResponse.json(
        list ?? { total_count: 0, page_info: { current_page: 1, total_pages: 0, page_size: pageSize }, items: [] },
    );
}
