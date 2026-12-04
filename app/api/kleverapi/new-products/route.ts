import { NextRequest, NextResponse } from "next/server";
import { callKleverGraphQL } from "@/lib/api/klever-customer-graphql";
import { KLEVER_NEW_PRODUCTS_QUERY } from "@/src/graphql/queries";

const EMPTY = { total_count: 0, page_size: 0, current_page: 1, total_pages: 0, category_id: null, view_all_url: null, products: [] };

// GET ?categoryId=5&pageSize=20&currentPage=1 → the category's new products (kleverNewProducts) for the
// popup shown after login. Any Magento error just means "nothing to show" (empty list).
export async function GET(request: NextRequest) {
    const sp = new URL(request.url).searchParams;
    const categoryId = Number(sp.get("categoryId"));
    if (!Number.isInteger(categoryId) || categoryId <= 0) {
        return NextResponse.json(EMPTY, { headers: { "Cache-Control": "no-store" } });
    }

    const r = await callKleverGraphQL<any>(request, KLEVER_NEW_PRODUCTS_QUERY, {
        categoryId,
        pageSize: Number(sp.get("pageSize") || "20"),
        currentPage: Number(sp.get("currentPage") || "1"),
    });
    if (!r.ok) return r.response.status === 401 ? r.response : NextResponse.json(EMPTY, { headers: { "Cache-Control": "no-store" } });
    return NextResponse.json(r.data.kleverNewProducts ?? EMPTY, { headers: { "Cache-Control": "no-store" } });
}
