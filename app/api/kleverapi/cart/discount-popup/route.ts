import { NextRequest, NextResponse } from "next/server";
import { callKleverGraphQL } from "@/lib/api/klever-customer-graphql";
import { KLEVER_DISCOUNT_POPUP_QUERY } from "@/src/graphql/queries";

// Returned whenever Magento fails, so the cart page never breaks.
const EMPTY_POPUP = {
    applied_coupons: [],
    promo_rules: [],
    common_qty: null,
    selection_method: null,
    gifts_counter_enabled: false,
    auto_open_popup: false,
    total_discount: 0,
    subtotal: 0,
    grand_total: 0,
    currency_code: null,
};

// GET — free-gift popup data for the customer's cart (Magento's Klever free-gift module).
// Magento decides eligibility (e.g. the "buy 4 / 5" rule) and returns auto_open_popup + promo_rules.
export async function GET(request: NextRequest) {
    const r = await callKleverGraphQL<any>(request, KLEVER_DISCOUNT_POPUP_QUERY);
    if (!r.ok) {
        // A missing login is still a 401; any other Magento problem must not break the cart page.
        return r.response.status === 401 ? r.response : NextResponse.json(EMPTY_POPUP);
    }
    return NextResponse.json(r.data.kleverDiscountPopup ?? EMPTY_POPUP);
}
