import { NextRequest, NextResponse } from "next/server";
import { callKleverGraphQL } from "@/lib/api/klever-customer-graphql";
import { KLEVER_ADD_PROMO_ITEMS_MUTATION } from "@/src/graphql/mutations";

type PromoItem = { sku: string; ruleId: number; qty: number };

function toPromoItems(raw: unknown): PromoItem[] {
    if (!Array.isArray(raw)) return [];
    return raw
        .map((item) => {
            const r = (item ?? {}) as Record<string, unknown>;
            const sku = typeof r.sku === "string" ? r.sku : "";
            const ruleId = Number(r.ruleId ?? r.rule_id ?? 0);
            const qty = Number(r.qty ?? r.quantity ?? 1);
            if (!sku || !ruleId) return null;
            return { sku, ruleId, qty };
        })
        .filter((v): v is PromoItem => v !== null);
}

// POST — add the chosen free gifts to the cart (kleverAddPromoItems).
export async function POST(request: NextRequest) {
    const body = await request.json().catch(() => ({}));
    const items = toPromoItems(body.items);
    if (items.length === 0) {
        return NextResponse.json({ message: "items[] is required (sku + ruleId)" }, { status: 400 });
    }

    const r = await callKleverGraphQL<any>(request, KLEVER_ADD_PROMO_ITEMS_MUTATION, { items });
    if (!r.ok) return r.response;

    const result = r.data.kleverAddPromoItems;
    if (!result?.success) {
        return NextResponse.json({ message: result?.message || "Failed to add gifts" }, { status: 400 });
    }
    return NextResponse.json(result);
}
