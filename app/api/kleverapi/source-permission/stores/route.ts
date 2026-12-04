import { NextRequest, NextResponse } from "next/server";
import { callKleverGraphQL } from "@/lib/api/klever-customer-graphql";
import { KLEVER_SOURCE_AVAILABLE_STORES_QUERY } from "@/src/graphql/queries";

const NO_CACHE = { "Cache-Control": "no-store, no-cache, must-revalidate" };

// GET — every Autoono warehouse store view (kleverSourceAvailableStores). [] on other websites.
export async function GET(request: NextRequest) {
    const r = await callKleverGraphQL<any>(request, KLEVER_SOURCE_AVAILABLE_STORES_QUERY);
    if (!r.ok) {
        return r.response.status === 401 ? r.response : NextResponse.json([], { headers: NO_CACHE });
    }
    return NextResponse.json(r.data.kleverSourceAvailableStores ?? [], { headers: NO_CACHE });
}
