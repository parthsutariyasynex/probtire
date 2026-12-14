import { NextRequest, NextResponse } from "next/server";
import { getLocaleFromRequest } from "@/lib/api/magento-url";
import { getRequestToken } from "@/lib/api/auth-helper";
import { KLEVER_QUICK_ORDER_SEARCH_QUERY, PRODUCTS_SEARCH_QUERY } from "@/src/graphql/queries";
import { toStoreCode } from "@/lib/store/website";
import { getMagentoTyreSizeSearch } from "@/src/lib/magentoOrderView";

const MAGENTO_GRAPHQL = (process.env.NEXT_PUBLIC_MAGENTO_BASE_URL || "") + "/graphql";

// Tyre sizes from the products "Tyre Size" filter (attribute `color`) when Magento's account page has no size list.
async function tyreSizesFromFilter(store: string, token: string, locale: string) {
    try {
        const res = await fetch(MAGENTO_GRAPHQL, {
            method: "POST",
            headers: { "Content-Type": "application/json", Store: store, Authorization: `Bearer ${token}` },
            body: JSON.stringify({ query: `{ products(search: "", pageSize: 1) { aggregations { attribute_code options { label } } } }` }),
            cache: "no-store",
        });
        const json = await res.json();
        const agg = (json?.data?.products?.aggregations ?? []).find((a: any) => a?.attribute_code === "color");
        const sizes = (agg?.options ?? [])
            .map((o: any) => String(o?.label ?? "").trim())
            .filter(Boolean)
            .map((label: string) => {
                const m = label.match(/^(\d+)(?:[\/-](\d+))?\s*(?:Z?R|-)?\s*(\d+(?:\.\d+)?)/i);
                const w = m?.[1] ?? "", h = m?.[2] ?? "None", r = m?.[3] ?? "";
                const hh = h === "None" ? "" : h;
                const lookup = [`${w}${hh}R${r}`, `${w}/${hh}R${r}`, `${w}${hh}${r}`, `${w}/${hh}/${r}`, `${w} ${hh} ${r}`, label].filter(Boolean).join(" ");
                return { label, lookup, width: w, height: h, rim: r };
            });
        if (sizes.length === 0) return null;
        const ar = /^ar/i.test(locale);
        return {
            sizes,
            placeholder: ar ? "ابحث عن مقاس الإطار مثال 1956515 أو 195/65 R15" : "Search Tyre Size e.g 1956515 or 195/65 R15",
            minCharsText: ar ? "الرجاء إدخال 3 أحرف أو أكثر" : "Please enter 3 or more characters",
            noResultText: ar ? "لا توجد نتائج" : "No results found",
        };
    } catch {
        return null;
    }
}

// GET — quick-order product search route.
// Tries kleverQuickOrderSearch if user token is provided, falling back to standard Magento products search.
export async function GET(request: NextRequest) {
    try {
        const { searchParams } = new URL(request.url);

        // ?view=tyre-sizes — Magento's own header tyre-size search for the selected website + language:
        // its size list (each with the lookup text Magento matches typed input against) and its texts.
        if (searchParams.get("view") === "tyre-sizes") {
            const token = await getRequestToken(request);
            if (!token) return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
            const store = toStoreCode(getLocaleFromRequest(request), request);
            // Some logins (e.g. Credit Manager) have no size list on their Magento account page: use the
            // website's own "Tyre Size" filter values instead.
            const data = (await getMagentoTyreSizeSearch(store, `Bearer ${token}`)) ?? (await tyreSizesFromFilter(store, token, getLocaleFromRequest(request)));
            if (!data) return NextResponse.json({ message: "Magento's tyre-size search could not be read." }, { status: 502 });
            return NextResponse.json(data);
        }

        const query = searchParams.get("query") || "";
        const pageSize = parseInt(searchParams.get("pageSize") || "20", 10) || 20;

        if (!query || query.length < 2) {
            return NextResponse.json({ items: [], total_count: 0 });
        }

        const token = await getRequestToken(request);
        const locale = getLocaleFromRequest(request);

        // 1. Try kleverQuickOrderSearch if token exists
        if (token && token !== "null") {
            try {
                const res = await fetch(MAGENTO_GRAPHQL, {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                        Store: toStoreCode(locale, request),
                        Authorization: `Bearer ${token}`,
                    },
                    body: JSON.stringify({
                        query: KLEVER_QUICK_ORDER_SEARCH_QUERY,
                        variables: { query, pageSize },
                    }),
                    cache: "no-store",
                });

                if (res.ok) {
                    const json = await res.json();
                    if (!json.errors || json.errors.length === 0) {
                        const r = json?.data?.kleverQuickOrderSearch;
                        if (r && Array.isArray(r.items) && r.items.length > 0) {
                            return NextResponse.json({
                                items: r.items,
                                total_count: r.total_count ?? r.items.length,
                            });
                        }
                    }
                }
            } catch (err: any) {
                console.warn("[quick-order/search] kleverQuickOrderSearch failed, falling back to products query:", err.message);
            }
        }

        // 2. Fallback to standard Magento products search query (works for guest & authenticated users)
        const fallbackRes = await fetch(MAGENTO_GRAPHQL, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                Store: toStoreCode(locale, request),
                ...(token && token !== "null" ? { Authorization: `Bearer ${token}` } : {}),
            },
            body: JSON.stringify({
                query: PRODUCTS_SEARCH_QUERY,
                variables: { search: query, pageSize, currentPage: 1 },
            }),
            cache: "no-store",
        });

        if (fallbackRes.ok) {
            const json = await fallbackRes.json();
            const productsData = json?.data?.products;
            const rawItems = Array.isArray(productsData?.items) ? productsData.items : [];
            const mappedItems = rawItems.map((item: any) => ({
                product_id: item.id,
                sku: item.sku,
                name: item.name,
                image_url: item.small_image?.url || "",
                is_in_stock: true,
            }));

            return NextResponse.json({
                items: mappedItems,
                total_count: productsData?.total_count ?? mappedItems.length,
            });
        }

        return NextResponse.json({ items: [], total_count: 0 });
    } catch (error: any) {
        console.error("[quick-order/search] Error:", error.message);
        return NextResponse.json({ error: "Search failed", items: [], total_count: 0 }, { status: 500 });
    }
}
