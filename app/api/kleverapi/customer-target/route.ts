import { NextRequest, NextResponse } from "next/server";
import { getLocaleFromRequest } from "@/lib/api/magento-url";
import { getRequestToken } from "@/lib/api/auth-helper";
import { KLEVER_CUSTOMER_TARGET_LIST_QUERY } from "@/src/graphql/queries";
import { toStoreCode } from "@/lib/store/website";

const MAGENTO_GRAPHQL = (process.env.NEXT_PUBLIC_MAGENTO_BASE_URL || "") + "/graphql";

// GET — Target page (GraphQL: kleverCustomerTargetList).
//   ?searchBy=category|sub_category (the "View by" dropdown)   ?pageSize=   ?currentPage=
// Returns Magento's object as is: { is_visible, user_type, customer_type, customer_name, search_by,
// page_size, current_page, targets, annual_vs_category, quarter_vs_category }.
export async function GET(request: NextRequest) {
    try {
        const token = await getRequestToken(request);
        if (!token) return NextResponse.json({ message: "Authentication required." }, { status: 401 });

        const { searchParams } = new URL(request.url);
        const searchBy = searchParams.get("searchBy") === "sub_category" ? "sub_category" : "category";
        const pageSize = parseInt(searchParams.get("pageSize") || "", 10);
        const currentPage = parseInt(searchParams.get("currentPage") || "", 10);

        const variables: Record<string, string | number> = { searchBy };
        if (pageSize > 0) variables.pageSize = pageSize;
        if (currentPage > 0) variables.currentPage = currentPage;

        const res = await fetch(MAGENTO_GRAPHQL, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                Store: toStoreCode(getLocaleFromRequest(request), request),
                Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify({ query: KLEVER_CUSTOMER_TARGET_LIST_QUERY, variables }),
            cache: "no-store",
        });

        const json = await res.json();
        if (Array.isArray(json?.errors) && json.errors.length > 0) {
            console.error("[customer-target] GraphQL error:", JSON.stringify(json.errors).slice(0, 300));
            return NextResponse.json({ message: "Magento GraphQL error", details: json.errors }, { status: 502 });
        }
        return NextResponse.json(json?.data?.kleverCustomerTargetList ?? {});
    } catch (error: any) {
        console.error("[customer-target] Error:", error.message);
        return NextResponse.json({ message: "Internal Server Error", error: error.message }, { status: 500 });
    }
}
