import { NextRequest, NextResponse } from "next/server";
import { callKleverGraphQL } from "@/lib/api/klever-customer-graphql";
import { KLEVER_CUSTOMER_STOCK_QUERY } from "@/src/graphql/queries";
import type { CustomerStockReport } from "@/modules/customer-stock/types";

// GET ?customer_id=&year=&month= — the customer's stock grid for that month (GraphQL: kleverCustomerStock).
export async function GET(request: NextRequest) {
    const params = request.nextUrl.searchParams;
    const customerId = Number(params.get("customer_id"));
    const year = Number(params.get("year"));
    const month = Number(params.get("month"));
    if (!Number.isInteger(customerId) || customerId <= 0 || !Number.isInteger(year) || !Number.isInteger(month) || month < 1 || month > 12) {
        return NextResponse.json({ message: "Please select a valid customer." }, { status: 400 });
    }

    const result = await callKleverGraphQL<{ kleverCustomerStock: CustomerStockReport | null }>(
        request,
        KLEVER_CUSTOMER_STOCK_QUERY,
        { customerId, year, month },
    );
    if (!result.ok) return result.response;
    return NextResponse.json(result.data.kleverCustomerStock);
}
