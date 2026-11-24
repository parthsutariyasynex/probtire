import { NextRequest, NextResponse } from "next/server";
import { callKleverGraphQL } from "@/lib/api/klever-customer-graphql";
import { KLEVER_CUSTOMER_STOCK_FILTERS_QUERY } from "@/src/graphql/queries";
import { KLEVER_SAVE_CUSTOMER_STOCK_MUTATION } from "@/src/graphql/mutations";
import type { CustomerStockFilters, CustomerStockSaveInput, CustomerStockSaveResult } from "@/modules/customer-stock/types";

// GET — Customer Stocks dropdowns (GraphQL: kleverCustomerStockFilters).
export async function GET(request: NextRequest) {
    const result = await callKleverGraphQL<{ kleverCustomerStockFilters: CustomerStockFilters | null }>(
        request,
        KLEVER_CUSTOMER_STOCK_FILTERS_QUERY,
    );
    if (!result.ok) return result.response;
    const filters = result.data.kleverCustomerStockFilters;
    if (!filters) return NextResponse.json({ message: "Customer stocks are not available." }, { status: 404 });
    return NextResponse.json(filters);
}

// POST — save available qty (GraphQL: kleverSaveCustomerStock). Body: { input: KleverCustomerStockSaveInput }.
export async function POST(request: NextRequest) {
    let body: { input?: CustomerStockSaveInput } | null = null;
    try {
        body = await request.json();
    } catch {
        return NextResponse.json({ message: "Invalid request body." }, { status: 400 });
    }
    const input = body?.input;
    if (!input || !Number.isInteger(input.customer_id) || !Number.isInteger(input.year) || !Number.isInteger(input.month) || !Array.isArray(input.items) || input.items.length === 0) {
        return NextResponse.json({ message: "Missing input." }, { status: 400 });
    }

    const result = await callKleverGraphQL<{ kleverSaveCustomerStock: CustomerStockSaveResult | null }>(
        request,
        KLEVER_SAVE_CUSTOMER_STOCK_MUTATION,
        { input },
    );
    if (!result.ok) return result.response;

    const saved = result.data.kleverSaveCustomerStock;
    if (!saved?.success) {
        return NextResponse.json({ message: saved?.message || "The stock could not be saved." }, { status: 400 });
    }
    return NextResponse.json(saved);
}
