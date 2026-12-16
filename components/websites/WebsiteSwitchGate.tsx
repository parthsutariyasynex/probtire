"use client";

import React, { useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import toast from "react-hot-toast";
import { useTranslation } from "@/hooks/useTranslation";
import PortalDropdown from "@/components/PortalDropdown";
import { useLocale, useStoreCode } from "@/lib/i18n/client";
import { withStoreCode } from "@/lib/store/website";
import { btCall, type BtError, type BtFilterOptions } from "@/lib/site-login/btaccount-client";
import type { SiteLoginAccount } from "@/lib/site-login/types";
import { switchSessionTo, type WebsitePageKind } from "@/lib/site-login/website-switch";
import { AttachmentsView, NotificationsView, OrdersView, StatementView, type BtViewProps } from "@/components/btaccount/BtViews";

// "Website" dropdown on the website's own account pages (My Orders, My Statement, My Order
// Attachments, Notifications), like the live site:
//   • it starts on the website the customer is logged in to → the page is exactly as before
//     (all its buttons: Reorder, Export, upload …);
//   • choosing another website shows THAT website's data instead (the all-websites calls of
//     /btaccount, pinned to it) with "View Order" only;
//   • "View Order" there first switches the session to that website, then opens the order, which
//     shows "Back to <this website>" (see the order page).
// A customer with one website sees no dropdown and the page as before.

const TITLE_KEY: Record<WebsitePageKind, string> = {
    orders: "orders.title",
    statement: "statement.title",
    attachments: "orderAttachments.title",
    notifications: "notifications.title",
};

export default function WebsiteSwitchGate({ kind, children }: { kind: WebsitePageKind; children: React.ReactNode }) {
    const { t } = useTranslation();
    const locale = useLocale();
    const pageStore = useStoreCode();
    const { status, update } = useSession();

    const [accounts, setAccounts] = useState<SiteLoginAccount[]>([]);
    const [selected, setSelected] = useState<number | null>(null); // null = the website logged in to
    const [options, setOptions] = useState<BtFilterOptions | null>(null);
    const [busy, setBusy] = useState(false);
    // The websites are still being loaded: keep the dropdown's place (a skeleton bar) so the page does not
    // jump down when it appears. A customer known (in this tab) to have ONE website gets no bar.
    const [loaded, setLoaded] = useState(false);
    const [reserveBar, setReserveBar] = useState(true);
    useEffect(() => {
        try { if (sessionStorage.getItem("bt_single_website") === "1") setReserveBar(false); } catch { /* storage unavailable */ }
    }, []);

    // The customer's websites (own first).
    useEffect(() => {
        if (status !== "authenticated") return;
        let cancelled = false;
        btCall<SiteLoginAccount[]>("accounts", { lang: locale })
            .then((d) => {
                if (cancelled) return;
                const list = Array.isArray(d) ? d : [];
                setAccounts(list);
                setLoaded(true);
                try { sessionStorage.setItem("bt_single_website", list.length < 2 ? "1" : "0"); } catch { /* storage unavailable */ }
            })
            .catch(() => { if (!cancelled) { setAccounts([]); setLoaded(true); } }); // no dropdown; the page works as before
        return () => { cancelled = true; };
    }, [status, locale]);

    const current = accounts.find((a) => a.current) ?? null;
    const selectedId = selected ?? current?.account_id ?? null;
    const other = current && selectedId && selectedId !== current.account_id
        ? accounts.find((a) => a.account_id === selectedId) ?? null
        : null;

    // Filter dropdown data (statuses, documents, statement types …) — only needed for another website.
    useEffect(() => {
        if (!other || options) return;
        let cancelled = false;
        btCall<BtFilterOptions>("filter-options", { lang: locale })
            .then((o) => { if (!cancelled) setOptions(o); })
            .catch(() => { /* the table still works without them */ });
        return () => { cancelled = true; };
    }, [other, options, locale]);

    // "View Order" of another website: switch the session to it, then open the order there.
    const viewOrder = async (accountId: number, orderId: number, orderPath?: string | null) => {
        const target = accounts.find((a) => a.account_id === accountId);
        if (!target || !current || busy) return;
        setBusy(true);
        const store = await switchSessionTo(update, target, locale);
        if (!store) {
            toast.error(t("btaccount.actionFailed"));
            setBusy(false);
            return;
        }
        const slug = (orderPath || "").replace(/^\/+/, "");
        const path = /^sales\/order\/view\/order_id\/\d+$/.test(slug) ? `/${slug}` : `/my-orders/${orderId}`;
        // from / fromPage → the order page's "Back to <this website>" button
        window.location.href = `${withStoreCode(path, store, pageStore)}?from=${current.account_id}&fromPage=${kind}`;
    };

    if (accounts.length < 2 || !current) {
        return (
            <>
                {!loaded && reserveBar && status !== "unauthenticated" && (
                    <div className="mb-5 h-10 w-[290px] animate-pulse rounded bg-gray-200" aria-hidden="true" />
                )}
                {children}
            </>
        );
    }

    const viewProps: BtViewProps = {
        loginKey: null, // the logged-in session, no login_key
        lang: locale === "ar" ? "ar" : "en",
        options,
        onAuthError: () => { /* an ended session is handled by the app's global guard */ },
        onViewOrder: viewOrder,
        fixedWebsite: other?.account_id ?? null,
    };

    return (
        <>
            {/* Website dropdown */}
            <div className="mb-5 flex flex-wrap items-center gap-3">
                <label htmlFor="website-switch" className="text-body font-bold text-gray-800">{t("btaccount.website")}</label>
                <PortalDropdown
                    id="website-switch"
                    value={selectedId != null ? String(selectedId) : ""}
                    disabled={busy}
                    onChange={(v) => {
                        setSelected(Number(v));
                        // The filters belong to the website they were set on: drop them from the URL
                        // (the other website starts with no filters, and so does this one when chosen again).
                        const q = new URLSearchParams(window.location.search);
                        ["dateFrom", "dateTo", "orderNumber", "status", "companyCode", "page", "pageSize"].forEach((k) => q.delete(k));
                        const qs = q.toString();
                        window.history.replaceState(null, "", window.location.pathname + (qs ? `?${qs}` : ""));
                    }}
                    options={accounts.map((a) => ({ value: String(a.account_id), label: String(a.label || a.website_code || "") }))}
                    className="min-w-[200px]"
                    minWidth={200}
                    compact
                />
                {busy && <span className="text-body-sm text-gray-500">{t("btaccount.openingOrder")}</span>}
            </div>

            {other ? (
                <div key={`${kind}-${other.account_id}`}>
                    <h1 className="text-h3 md:text-[26px] font-bold text-black uppercase tracking-wide mb-5">{t(TITLE_KEY[kind])}</h1>
                    {kind === "orders" && <OrdersView {...viewProps} />}
                    {kind === "attachments" && <AttachmentsView {...viewProps} />}
                    {kind === "notifications" && <NotificationsView {...viewProps} />}
                    {kind === "statement" && <StatementView {...viewProps} />}
                </div>
            ) : (
                children
            )}
        </>
    );
}
