import { NextRequest, NextResponse } from "next/server";
import { callKleverGraphQL } from "@/lib/api/klever-customer-graphql";
import { KLEVER_SOURCE_PERMISSIONS_QUERY } from "@/src/graphql/queries";

const EMPTY = { has_restrictions: null, total_count: 0, permitted_store_ids: [], permitted_stores: [] };
const NO_CACHE = { "Cache-Control": "no-store, no-cache, must-revalidate" };

// GET — the Autoono warehouses (store views) this customer may use (kleverSourcePermissions).
// Magento answers an error on every other website ("only available on the Autoono websites"),
// which is returned as an empty list so callers simply show nothing.
export async function GET(request: NextRequest) {
    const r = await callKleverGraphQL<any>(request, KLEVER_SOURCE_PERMISSIONS_QUERY);
    if (!r.ok) {
        return r.response.status === 401 ? r.response : NextResponse.json(EMPTY, { headers: NO_CACHE });
    }
    return NextResponse.json(r.data.kleverSourcePermissions ?? EMPTY, { headers: NO_CACHE });
}
