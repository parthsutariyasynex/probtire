import { NextRequest, NextResponse } from "next/server";
import { getLocaleFromRequest } from "@/lib/api/magento-url";
import { getRequestToken } from "@/lib/api/auth-helper";
import { KLEVER_ACCOUNT_SIDEBAR_QUERY, KLEVER_CUSTOMER_TARGET_VISIBLE_QUERY } from "@/src/graphql/queries";
import { toStoreCode } from "@/lib/store/website";

const MAGENTO_GRAPHQL = (process.env.NEXT_PUBLIC_MAGENTO_BASE_URL || "") + "/graphql";

// Is Magento's Target page visible for this customer? (kleverCustomerTargetList.is_visible)
async function targetPageVisible(headers: Record<string, string>): Promise<boolean> {
    try {
        const res = await fetch(MAGENTO_GRAPHQL, {
            method: "POST",
            headers,
            body: JSON.stringify({ query: KLEVER_CUSTOMER_TARGET_VISIBLE_QUERY }),
            cache: "no-store",
        });
        const json = await res.json();
        return json?.data?.kleverCustomerTargetList?.is_visible === true;
    } catch {
        return false;
    }
}

// GET — account-section sidebar menu (GraphQL: kleverAccountSidebar). Replaces the
// WAF-blocked REST /account-sidebar. Returns { user_type, items: [{ code, label, url,
// is_visible, sort_order }] } — absolute Magento URLs normalized to paths, same as before.
// Graceful empty fallback so the account layout never errors.
export async function GET(request: NextRequest) {
    try {
        const token = await getRequestToken(request);
        if (!token) return NextResponse.json({ user_type: "Guest", items: [] }, { status: 401 });

        const headers = {
            "Content-Type": "application/json",
            Store: toStoreCode(getLocaleFromRequest(request), request),
            Authorization: `Bearer ${token}`,
        };
        const [res, showTarget] = await Promise.all([
            fetch(MAGENTO_GRAPHQL, {
                method: "POST",
                headers,
                body: JSON.stringify({ query: KLEVER_ACCOUNT_SIDEBAR_QUERY }),
                cache: "no-store",
            }),
            targetPageVisible(headers),
        ]);

        const json = await res.json();
        if (Array.isArray(json?.errors) && json.errors.length > 0) {
            console.warn("[account-sidebar] GraphQL error — empty fallback:", JSON.stringify(json.errors).slice(0, 200));
            return NextResponse.json({ user_type: "Guest", items: [] });
        }

        const sidebar = json?.data?.kleverAccountSidebar;
        const rawItems = Array.isArray(sidebar?.items) ? sidebar.items : [];

        // Normalize absolute Magento URLs → paths (same as the old REST route).
        const items = rawItems.map((item: any) => {
            let url = item?.url || "#";
            try {
                if (url.startsWith("http")) {
                    const parsed = new URL(url);
                    url = (parsed.pathname || "#") + parsed.search;
                }
            } catch { /* keep as-is */ }
            return {
                ...item,
                url,
                is_visible: item?.is_visible !== false,
                sort_order: Number(item?.sort_order) || 0,
            };
        });

        // The "Target" link (/customertarget/customer/index) sits right after Dashboard, as on Magento's
        // menu. The sidebar query does not return it, so it is added when Magento says the Target page
        // is visible for this customer (Master Company + Dealer + at least one target row).
        const dashboard = items.find((item: any) => item?.code === "dashboard");
        if (showTarget && dashboard && !items.some((item: any) => item?.code === "customer_target" || /customertarget\/customer\/index/.test(item?.url || ""))) {
            items.push({
                code: "customer_target",
                label: "Target",
                url: String(dashboard.url).replace(/customertarget\/customer\/dashboard\/?/, "customertarget/customer/index"),
                is_visible: true,
                sort_order: dashboard.sort_order + 1,
            });
        }

        return NextResponse.json({
            user_type: sidebar?.user_type || "Customer",
            items,
        });
    } catch (error: any) {
        console.error("[account-sidebar] error:", error.message);
        return NextResponse.json({ error: "Internal Server Error", items: [] }, { status: 500 });
    }
}
