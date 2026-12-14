import { getToken } from "next-auth/jwt";
import { NextRequest } from "next/server";
import { getLocaleFromRequest } from "@/lib/api/magento-url";
import { KLEVER_CATEGORY_PRODUCTS_ONLY_QUERY, LAYERED_NAV_PRODUCTS_QUERY } from "@/src/graphql/queries";
import { toStoreCode } from "@/lib/store/website";
import { getAttributeOptionLabels } from "@/src/lib/magentoAttributeOptions";

// ── Category products + sidebar = Magento's layered navigation ───────────────────────────────
// Same behaviour as the Magento storefront (verified against its pages and requests):
//  • Filters use Magento's attribute codes and option values, exactly as the storefront URL
//    (manufacturer[0]=Japan&manufacturer[1]=India — OR within a group, AND between groups).
//  • Products, total, paging and sort come from Magento's catalog search (`products`), the search
//    the storefront's layered navigation runs; default order = Magento's position, price sort =
//    the storefront's "Price - Low/High".
//  • Sidebar = that search's aggregations (Magento GraphQL only): Magento's groups, labels for the
//    store view, options, counts and order. Like the storefront, an option is listed only when it
//    narrows the result (count < total) unless its group is filtered.
//  • Row data (customer price, stock, offer, …) for the products of the page from kleverCategoryProducts.
// Store header = the selected website's store view. Nothing is hardcoded or invented.

const MAGENTO = process.env.NEXT_PUBLIC_MAGENTO_BASE_URL;

// URL params that are not filters (paging, sort, app params).
// URL params that are not filters: the storefront's paging / toolbar params and the app's request params.
const NON_FILTER_PARAMS = new Set(["categoryId", "pageSize", "lang", "productsOnly", "is_ajax",
    "p", "product_list_order", "product_list_dir", "product_list_limit", "product_list_mode"]);
// Filtered in the browser on the page's rows (the offer column), as before.
const CLIENT_SIDE_FILTERS = new Set(["offers"]);
// The text search of the header search box → Magento's search (the storefront's ?q=).
const SEARCH_PARAM = "search";
// kleverCategoryProducts looks rows up by item code: the Magento attribute holding it.
const ITEM_CODE_ATTRIBUTE = "item_code";

/** code[0]=a&code[1]=b → { code: [a, b] } — Magento's own filter codes and values. */
function parseFilters(searchParams: URLSearchParams): { filters: Record<string, string[]>; search: string } {
    const filters: Record<string, string[]> = {};
    let search = "";
    for (const [key, value] of searchParams.entries()) {
        const code = key.replace(/\[\d*\]$/, "");
        if (NON_FILTER_PARAMS.has(code) || CLIENT_SIDE_FILTERS.has(code) || value === "") continue;
        if (code === SEARCH_PARAM) { search = value; continue; }
        (filters[code] ||= []);
        if (!filters[code].includes(value)) filters[code].push(value);
    }
    return { filters, search };
}

async function magentoGraphql(query: string, variables: Record<string, any>, store: string, token: string | null) {
    const res = await fetch(`${MAGENTO}/graphql`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Store: store, ...(token && { Authorization: `Bearer ${token}` }) },
        body: JSON.stringify({ query, variables }),
        cache: "no-store",
    });
    return res.json();
}

/** Filter codes Magento's search does not accept ("Field "x" is not defined by type …"). */
function unsupportedFilterCodes(errors: any[]): string[] {
    return errors
        .map((e) => String(e?.message || "").match(/Field "([^"]+)" is not defined by type "?ProductAttributeFilterInput/)?.[1])
        .filter((c): c is string => !!c);
}

// ── Short-lived response cache ───────────────────────────────────────────────
const CACHE_TTL_MS = 2 * 60 * 1000;
const responseCache = new Map<string, { body: string; expires: number }>();

export async function GET(request: NextRequest) {
    try {
        // Step 1: Get token - try multiple methods
        let token: string | null = null;

        const authHeader = request.headers.get("authorization");
        if (authHeader && authHeader.startsWith("Bearer ")) {
            token = authHeader.substring(7).replace(/['"]/g, "").trim();
        }

        if (!token) {
            try {
                const jwtToken = await getToken({
                    req: request,
                    secret: process.env.NEXTAUTH_SECRET,
                });
                token = (jwtToken as any)?.accessToken || null;
            } catch (e) {
                console.error("[category-products] JWT token error:", e);
            }
        }

        if (!token) {
            token = request.cookies.get("auth-token")?.value || null;
            if (token) token = token.replace(/['"]/g, "").trim();
        }

        if (token === "null" || token === "undefined" || !token) {
            token = null;
        }

        if (!token) {
            console.warn("[category-products] No token found. Proceeding as guest if allowed by Magento.");
        }

        // Step 2: Request params
        const { searchParams } = new URL(request.url);
        const categoryId = searchParams.get("categoryId");
        if (!categoryId) {
            return new Response(JSON.stringify({ error: "categoryId is required" }), { status: 400 });
        }
        const page = parseInt(searchParams.get("p") || "1", 10) || 1;
        const pageSize = parseInt(searchParams.get("pageSize") || "20", 10) || 20;
        const store = toStoreCode(getLocaleFromRequest(request), request);

        const { filters, search } = parseFilters(searchParams);
        // The storefront's sorter (product_list_order): "Price - Low To High" / "Price - High To Low";
        // without it Magento's position order.
        const sortByParam = searchParams.get("product_list_order") || "";
        const sort = sortByParam === "low_to_high" ? { price: "ASC" } : sortByParam === "high_to_low" ? { price: "DESC" } : undefined;

        // ── Cache lookup ─────────────────────────────────────────────────
        const now = Date.now();
        const cacheKey = `v5|${store}|${token || "guest"}|${categoryId}|${page}|${pageSize}|${JSON.stringify(filters)}|${search}|${sortByParam}`;
        const cached = responseCache.get(cacheKey);
        if (cached && cached.expires > now) {
            return new Response(cached.body, {
                headers: { "Content-Type": "application/json", "Cache-Control": "no-store", "X-Cache": "HIT" },
            });
        }

        // Step 3: Magento's layered navigation search — same filter the storefront applies.
        // The category itself is a filter like the others: a selected sub-category replaces it.
        const filter: Record<string, any> = { category_id: filters.category_id ? { in: filters.category_id } : { eq: categoryId } };
        for (const [code, values] of Object.entries(filters)) {
            if (code !== "category_id") filter[code] = { in: values };
        }
        console.log(`[category-products] ${store} layered-nav filter:`, JSON.stringify(filter), search ? `search="${search}"` : "", sort ? `sort=${JSON.stringify(sort)}` : "");

        const authBearer = token ? `Bearer ${token}` : "";
        const json = await magentoGraphql(LAYERED_NAV_PRODUCTS_QUERY, {
            filter, pageSize, currentPage: page,
            ...(sort && { sort }),
            ...(search && { search }),
        }, store, token);

        if (Array.isArray(json?.errors) && json.errors.length > 0) {
            const unsupported = unsupportedFilterCodes(json.errors);
            if (unsupported.length > 0) {
                // Never ignore a filter silently: Magento does not know it — say so.
                console.error(`[category-products] ${store}: Magento has no filter for: ${unsupported.join(", ")}`);
                return Response.json(
                    { error: "Unsupported filter", unsupported_filters: unsupported, message: json.errors[0]?.message },
                    { status: 422 },
                );
            }
            console.error("[category-products] Magento error:", JSON.stringify(json.errors).slice(0, 500));
            return Response.json({ error: "Magento GraphQL error", details: json.errors }, { status: 502 });
        }

        const result = json?.data?.products;
        if (!result) {
            return Response.json({ error: "Magento GraphQL error", message: "Empty products response" }, { status: 502 });
        }

        const total: number = result.total_count ?? 0;
        const items: { sku: string; item_code: string | number | null; klever_can_add_to_quote?: boolean; hide_buy_now?: number | boolean | string | null }[] = Array.isArray(result.items) ? result.items : [];

        // Step 4: Row data for the page's products (kleverCategoryProducts), in Magento's order.
        const products: any[] = [];
        if (items.length > 0) {
            const itemCodeLabels = await getAttributeOptionLabels(store, ITEM_CODE_ATTRIBUTE, authBearer);
            const codes = [...new Set(items.map((i) => (i.item_code == null ? "" : itemCodeLabels?.get(String(i.item_code)) ?? String(i.item_code))).filter(Boolean))];
            const rowsJson = await magentoGraphql(KLEVER_CATEGORY_PRODUCTS_ONLY_QUERY, {
                categoryId: parseInt(categoryId, 10),
                itemCode: codes.join(","),
                currentPage: 1,
                pageSize: Math.max(200, codes.length * 10),
            }, store, token);
            if (Array.isArray(rowsJson?.errors) && rowsJson.errors.length > 0) {
                console.error("[category-products] product rows error:", JSON.stringify(rowsJson.errors).slice(0, 500));
                return Response.json({ error: "Magento GraphQL error", details: rowsJson.errors }, { status: 502 });
            }
            const bySku = new Map<string, any>();
            for (const p of rowsJson?.data?.kleverCategoryProducts?.products || []) bySku.set(p.sku, p);
            const missing: string[] = [];
            for (const it of items) {
                const p = bySku.get(it.sku);
                if (!p) { missing.push(it.sku); continue; }
                products.push({
                    ...p,
                    is_action: String(p.is_action || "").toLowerCase() === "yes" ? "Yes" : "No",
                    stock_status: p.stock_label || (p.is_in_stock ? "Available" : "Not Available"),
                    can_add_to_quote: it.klever_can_add_to_quote === true,
                    // "Hide Buy Now" (same on every website): no Add to Cart; qty box, stock and Add to Quote stay.
                    hide_buy_now: Number(it.hide_buy_now) === 1 || it.hide_buy_now === true,
                });
            }
            if (missing.length) console.warn(`[category-products] ${store}: no row data from kleverCategoryProducts for ${missing.join(", ")}`);
        }

        // Step 5: Sidebar — Magento's aggregations, as the storefront's layered navigation lists them.
        const seen = new Set<string>();
        const sidebar = (Array.isArray(result.aggregations) ? result.aggregations : [])
            .map((a: any) => {
                const code: string = a.attribute_code;
                const selected = !!filters[code]?.length;
                const options = (a.options || [])
                    // Magento lists an option only when it narrows the result, unless its group is filtered.
                    .filter((o: any) => selected || Number(o.count) < total)
                    .map((o: any) => ({ value: String(o.value), label: o.label, count: o.count }));
                return { code, label: a.label, record_count: a.count ?? 0, options };
            })
            .filter((g: any) => {
                if (g.options.length === 0) return false;
                // Same group reported twice (e.g. category id / uid): keep the first.
                const sig = `${g.label}|${g.options.map((o: any) => `${o.label}:${o.count}`).join(",")}`;
                if (seen.has(sig)) return false;
                seen.add(sig);
                return true;
            });

        const responseBody = JSON.stringify({
            products,
            filters: sidebar,
            total_count: total,
            page_size: result.page_info?.page_size ?? pageSize,
            current_page: result.page_info?.current_page ?? page,
            total_pages: result.page_info?.total_pages ?? Math.max(1, Math.ceil(total / pageSize)),
        });

        responseCache.set(cacheKey, { body: responseBody, expires: now + CACHE_TTL_MS });
        if (responseCache.size > 200) {
            for (const [k, v] of responseCache) if (v.expires <= now) responseCache.delete(k);
        }

        return new Response(responseBody, {
            headers: { "Content-Type": "application/json", "Cache-Control": "no-store, no-cache, must-revalidate", "X-Cache": "MISS" },
        });
    } catch (error: any) {
        console.error("category-products route error:", error.message);
        return Response.json({ error: "Failed to fetch products", message: error.message }, { status: 500 });
    }
}
