"use client";

import React, { useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import toast from "react-hot-toast";
import { ChevronLeft } from "lucide-react";
import { useTranslation } from "@/hooks/useTranslation";
import { useLocale, useStoreCode } from "@/lib/i18n/client";
import { withStoreCode } from "@/lib/store/website";
import { btCall } from "@/lib/site-login/btaccount-client";
import type { SiteLoginAccount } from "@/lib/site-login/types";
import { isWebsitePageKind, switchSessionTo, WEBSITE_PAGE_PATH, type WebsitePageKind } from "@/lib/site-login/website-switch";

// "Back to <website>" on the order page. The order was opened from the Website dropdown of one of
// the website's own pages (My Orders / Statement / Attachments / Notifications) after choosing
// ANOTHER website: the address carries ?from=<account id>&fromPage=<page>. The button switches
// the session back to that website and returns to the same page there.

export default function BackToWebsite() {
    const { t } = useTranslation();
    const locale = useLocale();
    const pageStore = useStoreCode();
    const { status, update } = useSession();

    const [from, setFrom] = useState<{ id: number; page: WebsitePageKind } | null>(null);
    const [origin, setOrigin] = useState<SiteLoginAccount | null>(null);
    const [busy, setBusy] = useState(false);

    useEffect(() => {
        const q = new URLSearchParams(window.location.search);
        const id = Number(q.get("from"));
        const page = q.get("fromPage");
        setFrom(Number.isInteger(id) && id > 0 && isWebsitePageKind(page) ? { id, page } : null);
    }, []);

    // Name of that website, from the customer's own list (an unknown id shows nothing).
    useEffect(() => {
        if (!from || status !== "authenticated") return;
        let cancelled = false;
        btCall<SiteLoginAccount[]>("accounts", { lang: locale })
            .then((list) => { if (!cancelled) setOrigin(Array.isArray(list) ? list.find((a) => a.account_id === from.id) ?? null : null); })
            .catch(() => { if (!cancelled) setOrigin(null); });
        return () => { cancelled = true; };
    }, [from, status, locale]);

    if (!from || !origin) return null;

    const goBack = async () => {
        if (busy) return;
        setBusy(true);
        const store = await switchSessionTo(update, origin, locale);
        if (!store) {
            toast.error(t("btaccount.actionFailed"));
            setBusy(false);
            return;
        }
        window.location.href = withStoreCode(WEBSITE_PAGE_PATH[from.page], store, pageStore);
    };

    return (
        <button
            type="button"
            onClick={goBack}
            disabled={busy}
            className="mb-5 inline-flex items-center gap-2 rounded-sm border border-gray-900 bg-white px-4 py-2 text-label font-bold uppercase tracking-widest text-gray-900 hover:bg-gray-900 hover:text-white transition-colors cursor-pointer disabled:opacity-60 disabled:cursor-wait"
        >
            <ChevronLeft size={14} strokeWidth={2.5} className="rtl:rotate-180" />
            {t("btaccount.backTo")} {origin.label}
        </button>
    );
}
