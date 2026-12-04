import { NextRequest, NextResponse } from "next/server";
import { callKleverGraphQL } from "@/lib/api/klever-customer-graphql";
import { KLEVER_SOURCE_PERMISSION_CHECK_QUERY } from "@/src/graphql/queries";

// GET — may this customer use the warehouse (store view) with this id? (kleverSourcePermissionCheck)
// Safe default: when Magento can't answer, access is denied.
export async function GET(request: NextRequest, { params }: { params: Promise<{ storeId: string }> }) {
    const { storeId } = await params;
    const id = Number(storeId);
    if (!Number.isInteger(id) || id <= 0) {
        return NextResponse.json({ error: "Invalid store id" }, { status: 400 });
    }

    const r = await callKleverGraphQL<any>(request, KLEVER_SOURCE_PERMISSION_CHECK_QUERY, { storeId: id });
    if (!r.ok) {
        return r.response.status === 401 ? r.response : NextResponse.json({ allowed: false }, { status: 200 });
    }
    return NextResponse.json(r.data.kleverSourcePermissionCheck ?? { allowed: false }, {
        headers: { "Cache-Control": "no-store, no-cache, must-revalidate" },
    });
}
