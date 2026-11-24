import { NextRequest, NextResponse } from "next/server";
import { getRequestToken } from "@/lib/api/auth-helper";
import { getLocaleFromRequest } from "@/lib/api/magento-url";
import { toStoreCode } from "@/lib/store/website";

const MAGENTO_GRAPHQL = (process.env.NEXT_PUBLIC_MAGENTO_BASE_URL || "") + "/graphql";

type MagentoResult<T> =
    | { ok: true; data: T; storeCode: string }
    | { ok: false; response: NextResponse };

/**
 * Call a Klever customer GraphQL operation (Sales Visit, Customer Stocks, …) as the logged-in
 * customer, with the Store
 * header of the selected website + UI language. Returns either the `data` or a ready error
 * response:
 *   - no session token / invalid token → 401
 *   - Magento authorization error      → 403 (e.g. not a sales person) — NOT 401, so the client
 *                                        doesn't retry/log out a valid customer
 *   - any other GraphQL error          → 400 with Magento's message
 */
export async function callKleverGraphQL<T>(
    request: NextRequest,
    query: string,
    variables?: Record<string, unknown>,
): Promise<MagentoResult<T>> {
    const token = await getRequestToken(request);
    if (!token) {
        return { ok: false, response: NextResponse.json({ message: "Unauthorized" }, { status: 401 }) };
    }

    const storeCode = toStoreCode(getLocaleFromRequest(request), request);

    try {
        const res = await fetch(MAGENTO_GRAPHQL, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                Accept: "application/json",
                Store: storeCode,
                Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify({ query, variables }),
            cache: "no-store",
        });

        let json: any = null;
        try {
            json = await res.json();
        } catch {
            return {
                ok: false,
                response: NextResponse.json({ message: `Magento returned ${res.status}` }, { status: 502 }),
            };
        }

        const errors: any[] = Array.isArray(json?.errors) ? json.errors : [];
        if (errors.length > 0) {
            const first = errors[0];
            const category = first?.extensions?.category;
            // Invalid/expired token → 401; valid customer but not a sales person → 403.
            const status = category === "graphql-authentication" ? 401 : category === "graphql-authorization" ? 403 : 400;
            return {
                ok: false,
                response: NextResponse.json(
                    { message: first?.message || "Request failed", category: first?.extensions?.category ?? null },
                    { status },
                ),
            };
        }

        if (!res.ok || !json?.data) {
            return {
                ok: false,
                response: NextResponse.json({ message: `Magento returned ${res.status}` }, { status: 502 }),
            };
        }

        return { ok: true, data: json.data as T, storeCode };
    } catch (error: any) {
        console.error("[klever-graphql] Magento request failed:", error?.message);
        return { ok: false, response: NextResponse.json({ message: "Internal Server Error" }, { status: 500 }) };
    }
}
