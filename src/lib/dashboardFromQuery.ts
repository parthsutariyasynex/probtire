// Dashboard (/customertarget/customer/dashboard) data from the GraphQL query kleverCustomerTargetDashboard,
// shaped as the page expects it (MagentoDashboardCompare) — so the page itself does not change.
// Texts that Magento's own page used to supply (box titles, tab names …) are the same English texts.

import type { MagentoDashboardCompare, MagentoDashboardCompareTab, MagentoTickList } from "@/src/lib/magentoOrderView";

type Row = { year: number; period: number; qty: number; amount: number };

export interface TargetDashboardData {
    is_visible?: boolean | null;
    customer_name?: string | null;
    current_year?: number | null;
    available_years?: number[] | null;
    yearly_summary?: Row[] | null;
    quarterly_summary?: Row[] | null;
    monthly_summary?: Row[] | null;
    product_groups?: { product_group: string; qty: number }[] | null;
    tyre_sizes?: { size_pattern: string; qty: number }[] | null;
    compare_quarterly?: Row[] | null;
    compare_monthly?: Row[] | null;
}

const num = (v: unknown) => Number(v) || 0;

/** Tick list: the first entry starts ticked, like Magento's page. */
function tickList(title: string, items: { key: string; label: string; value: number }[]): MagentoTickList | null {
    return items.length ? { title, items: items.map((it, i) => ({ ...it, checked: i === 0 })) } : null;
}

function periodList(rows: Row[], year: number, count: number, labelOf: (n: number) => string, pick: "qty" | "amount", title: string) {
    const byPeriod = new Map(rows.filter((r) => r.year === year).map((r) => [r.period, num(r[pick])]));
    return tickList(title, Array.from({ length: count }, (_, i) => ({ key: String(i + 1), label: labelOf(i + 1), value: byPeriod.get(i + 1) ?? 0 })));
}

function compareTab(key: string, label: string, periodHeader: string, count: number, labelOf: (n: number) => string, rows: Row[], years: number[]): MagentoDashboardCompareTab {
    return {
        key, label, periodHeader,
        years: years.map((y) => ({ year: String(y), qtyHeader: "Qty" })),
        rows: Array.from({ length: count }, (_, i) => ({
            label: labelOf(i + 1),
            values: years.map((y) => num(rows.find((r) => r.year === y && r.period === i + 1)?.qty)),
        })),
    };
}

/**
 * @param requestedSearch / requestedCompare — the years the page asked for (none = Magento's defaults)
 */
export function dashboardFromQuery(d: TargetDashboardData, requestedSearch?: number, requestedCompare?: number): MagentoDashboardCompare {
    const available = (d.available_years ?? []).map(Number);
    const search = requestedSearch && available.includes(requestedSearch) ? requestedSearch : num(d.current_year) || available[0] || new Date().getFullYear();
    const others = available.filter((y) => y !== search);
    const compare = requestedCompare && others.includes(requestedCompare) ? requestedCompare : others[0] ?? null;
    const compareMode = !!requestedCompare && compare !== null;

    const base: MagentoDashboardCompare = {
        compareLabel: "Compare?",
        vsText: "vs.",
        searchYears: available.map(String),
        searchYear: String(search),
        compareYears: others.map(String),
        compareYear: compare === null ? null : String(compare),
        title: null,
        tabs: [],
        cards: null,
        isVisible: d.is_visible !== false,
    };

    if (compareMode && compare !== null) {
        const years = [search, compare];
        return {
            ...base,
            title: `Compare ${search} with ${compare}`,
            tabs: [
                compareTab("Quarterly", "Quarterly Sales Data", "Quarter", 4, (n) => `Q${n}`, d.compare_quarterly ?? [], years),
                compareTab("Monthly", "Monthly Sales Data", "Month", 12, (n) => String(n), d.compare_monthly ?? [], years),
            ],
        };
    }

    const yearly = (d.yearly_summary ?? []).find((r) => r.year === search);
    if (!yearly || (num(yearly.qty) === 0 && num(yearly.amount) === 0)) {
        return { ...base, cards: { noRecords: "No record found!.", qty: null, amount: null, productGroup: null, tyreSize: null } };
    }

    const quarterly = d.quarterly_summary ?? [];
    const monthly = d.monthly_summary ?? [];
    const yearBox = (title: string, pick: "qty" | "amount") => ({
        title,
        years: [{ year: String(search), label: `Year - ${search}`, value: num(yearly[pick]) }],
        quarter: periodList(quarterly, search, 4, (n) => `Quarter - ${n}`, pick, "Quarter"),
        month: periodList(monthly, search, 12, (n) => `Month - ${n}`, pick, "Months"),
    });
    const groups = (d.product_groups ?? []).map((g) => ({ key: g.product_group, label: g.product_group, value: num(g.qty) }));
    const sizes = (d.tyre_sizes ?? []).filter((s) => s.size_pattern).map((s) => ({ label: s.size_pattern, value: num(s.qty) }));

    return {
        ...base,
        cards: {
            noRecords: null,
            qty: yearBox("Total Order Qty", "qty"),
            amount: yearBox("Total Order Value", "amount"),
            // No groups / sizes from the API (e.g. Autoono, which sells lubricants) → no box at all, like Magento's page.
            productGroup: groups.length ? { title: "Product Group", list: tickList("Cars", groups) } : null,
            tyreSize: sizes.length ? { title: "Tyre Size", items: sizes } : null,
        },
    };
}
