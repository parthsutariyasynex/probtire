"use client";

import React, { useEffect, useRef, useState } from "react";
import { useSession } from "next-auth/react";
import toast from "react-hot-toast";
import AccountsDrawer from "@/components/AccountsDrawer";
import { useLocalePath } from "@/hooks/useLocalePath";
import { useLocale } from "@/lib/i18n/client";
import { btCall } from "@/lib/site-login/btaccount-client";
import { rememberWebsite } from "@/lib/site-login/client";
import { pauseAuthGuard, resumeAuthGuard } from "@/lib/auth/session-guard";
import { storeCodeFromPath } from "@/lib/store/website";
import type { SiteLoginAccount } from "@/lib/site-login/types";

// "Switch accounts" drawer (profile menu in the navbar): the customer's other companies, same
// cards as "Choose your website". Picking one switches the session to it (kleverSiteLoginSwitch,
// done server-side by the NextAuth jwt callback — same as /select-website) and opens its home page.

const TEXT = {
    en: { failed: "Could not switch website. Please try again." },
    ar: { failed: "تعذر تبديل الموقع. حاول مرة أخرى." },
} as const;

// Same page on the other website: "/autoono_en/contact" -> "/roya_en/contact". Pages tied to one site's
// catalog or to one record (.html category/product pages, order/ID pages) fall back to the home page.
// The query string is dropped.
function samePagePath(store: string): string {
    const pathname = window.location.pathname;
    const current = storeCodeFromPath(pathname);
    const segs = pathname.split("/").filter(Boolean);
    if (current) segs.shift();
    const specific = segs.some((s) => /\.html?$/i.test(s) || /^\d+$/.test(s) || /^(view|product|order_id)$/i.test(s));
    if (!segs.length || specific) return `/${store}/`;
    return `/${store}/${segs.join("/")}`;
}

export default function SwitchAccountDrawer({ isOpen, onClose }: { isOpen: boolean; onClose: () => void }) {
    const { data: session, update } = useSession();
    const locale = useLocale();
    const lp = useLocalePath();
    const lang: "en" | "ar" = locale === "ar" ? "ar" : "en";
    const text = TEXT[lang];

    const [accounts, setAccounts] = useState<SiteLoginAccount[]>([]);
    const [loading, setLoading] = useState(false);
    const [switchingId, setSwitchingId] = useState<number | null>(null);
    const switchingRef = useRef(false);   // once a switch starts the list is frozen (the session already belongs to the new site)
    const accessToken = (session as any)?.accessToken as string | undefined;

    // Load the customer's companies each time the popup opens.
    useEffect(() => {
        if (!isOpen || !accessToken || switchingRef.current) return;
        let cancelled = false;
        setLoading(true);
        // Same call as the /btaccount page (session store of the customer's own website), so the
        // list is the same: every website the customer has an account on.
        btCall<SiteLoginAccount[]>("accounts", { lang })
            .then((d) => { if (!cancelled && !switchingRef.current) setAccounts(Array.isArray(d) ? d : []); })
            .catch(() => { if (!cancelled && !switchingRef.current) setAccounts([]); })
            .finally(() => { if (!cancelled) setLoading(false); });
        return () => { cancelled = true; };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [isOpen, lang]);

    const goHome = () => { window.location.href = lp("/"); };

    const handleSelect = async (account: SiteLoginAccount) => {
        if (switchingId !== null) return;
        if (account.current) { onClose(); return; }
        setSwitchingId(account.account_id);
        switchingRef.current = true;
        try {
            // The session gets the new website's token while this page is still the old one: Magento
            // refuses background calls in that gap — the session guard must not log out for it.
            pauseAuthGuard();
            const next: any = await update({ switchAccountId: account.account_id });
            if (next?.accessToken && next.accessToken !== accessToken) {
                localStorage.setItem("token", next.accessToken);
                const store = await rememberWebsite(account.website_id, next.storeCode || account.store_code, lang);
                // Full navigation to the website's own address (/roya_en/…) so middleware + session match it.
                onClose();   // close the drawer, then go to the same page on the chosen site
                window.location.href = samePagePath(store);
                return;
            }
        } catch { /* fall through */ }
        switchingRef.current = false;
        resumeAuthGuard();
        toast.error(text.failed);
        setSwitchingId(null);
    };

    return (
        <AccountsDrawer
            isOpen={isOpen}
            onClose={onClose}
            accounts={accounts}
            lang={lang}
            loading={loading}
            busyAccountId={switchingId}
            onSelect={(account) => void handleSelect(account)}
        />
    );
}
