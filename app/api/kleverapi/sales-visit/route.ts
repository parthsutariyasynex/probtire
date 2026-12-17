import { NextRequest, NextResponse } from "next/server";
import { callKleverGraphQL } from "@/lib/api/klever-customer-graphql";
import { KLEVER_SALES_VISIT_FORM_OPTIONS_QUERY } from "@/src/graphql/queries";
import { KLEVER_SUBMIT_SALES_VISIT_MUTATION } from "@/src/graphql/mutations";
import type { SalesVisitFormOptions, SalesVisitInput, SalesVisitSubmitResult } from "@/modules/sales-visit/types";

// GET — Sales Visit form options (GraphQL: kleverSalesVisitFormOptions) + the store code used,
// so the page can apply the website's submit-button colour.
export async function GET(request: NextRequest) {
    const result = await callKleverGraphQL<{ kleverSalesVisitFormOptions: SalesVisitFormOptions | null }>(
        request,
        KLEVER_SALES_VISIT_FORM_OPTIONS_QUERY,
    );
    // Supervisors have no submit form: Magento answers 403 "available to sales persons only". That is not an error
    // for the page (it shows the visit list) — answer 200 with options: null so no request fails.
    if (!result.ok && result.response.status === 403) return NextResponse.json({ options: null, store_code: null });
    if (!result.ok) return result.response;

    const options = result.data.kleverSalesVisitFormOptions;
    if (!options) return NextResponse.json({ message: "Sales visit form is not available." }, { status: 404 });

    return NextResponse.json({ options, store_code: result.storeCode });
}

// POST — submit a Sales Visit (GraphQL: kleverSubmitSalesVisit). Body: { input: KleverSalesVisitInput }.
export async function POST(request: NextRequest) {
    let body: { input?: SalesVisitInput } | null = null;
    try {
        body = await request.json();
    } catch {
        return NextResponse.json({ message: "Invalid request body." }, { status: 400 });
    }
    if (!body?.input) return NextResponse.json({ message: "Missing input." }, { status: 400 });

    const result = await callKleverGraphQL<{ kleverSubmitSalesVisit: SalesVisitSubmitResult | null }>(
        request,
        KLEVER_SUBMIT_SALES_VISIT_MUTATION,
        { input: body.input },
    );
    if (!result.ok) return result.response;

    const submit = result.data.kleverSubmitSalesVisit;
    if (!submit?.success) {
        return NextResponse.json({ message: submit?.message || "The visit could not be saved." }, { status: 400 });
    }
    return NextResponse.json(submit);
}
