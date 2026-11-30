"use client";
import { useTranslation } from "@/hooks/useTranslation";

import React, { useEffect, useRef, useState } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import { useLocalePath } from "@/hooks/useLocalePath";
import { redirectToLogin } from "@/utils/helpers";
import { rememberWebsite } from "@/lib/site-login/client";
import { pauseAuthGuard, resumeAuthGuard } from "@/lib/auth/session-guard";
import { STORE_HEADER, storeCodeFromPath } from "@/lib/store/website";
import type { SiteLoginAccount } from "@/lib/site-login/types";
import WebsiteChooser from "@/components/WebsiteChooser";

// Post-login website switcher (Klever_SiteLogin).
//   list   → GET /api/kleverapi/site-login/accounts (kleverSiteLoginAccounts)
//   switch → useSession().update({ switchAccountId }) → jwt callback → kleverSiteLoginSwitch
// The switch runs server-side with the current Bearer token; the new token lands in the session.
// The chosen website opens at its own store-code URL (/roya_en/…).
// ?next=/afaq_en/… — middleware sends a link of another website here: the customer's
// account on that website is opened automatically (if they have one).

const TEXT = {
    en: { single: "Your account is available on one website only.", back: "Continue", failed: "Could not switch website. Please try again." },
    ar: { single: "حسابك متاح على موقع واحد فقط.", back: "متابعة", failed: "تعذر تبديل الموقع. حاول مرة أخرى." },
} as const;

export default function SelectWebsitePage() {
    const { data: session, status: authStatus, update } = useSession();
    const router = useRouter();
    const { locale } = useTranslation();
    const lp = useLocalePath();
    const lang: "en" | "ar" = locale === "ar" ? "ar" : "en";
    const text = TEXT[lang];

    const [accounts, setAccounts] = useState<SiteLoginAccount[]>([]);
    const [loading, setLoading] = useState(true);
    const [switchingId, setSwitchingId] = useState<number | null>(null);

    useEffect(() => {
        if (authStatus === "unauthenticated") redirectToLogin(router);
    }, [authStatus, router]);

    const accessToken = (session as any)?.accessToken as string | undefined;
    // Store view of the account the session is signed in to (may be another website than the URL's).
    const sessionStore = (session as any)?.storeCode as string | undefined;

    // Link of another website that sent the customer here (same-origin path only).
    const [nextPath] = useState<string | null>(() => {
        if (typeof window === "undefined") return null;
        const next = new URLSearchParams(window.location.search).get("next");
        return next && next.startsWith("/") && !next.startsWith("//") ? next : null;
    });
    const autoTriedRef = useRef(false);

    useEffect(() => {
        if (authStatus !== "authenticated") return;
        let cancelled = false;
        setLoading(true);
        // Pass the UI language so Magento returns the website labels in that language.
        fetch(`/api/kleverapi/site-login/accounts?lang=${lang}`, {
            headers: {
                "x-locale": lang,
                ...(sessionStore ? { [STORE_HEADER]: sessionStore } : {}),
                ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
            },
            cache: "no-store",
        })
            .then((r) => r.json())
            .then((d) => { if (!cancelled) setAccounts(Array.isArray(d?.accounts) ? d.accounts : []); })
            .catch(() => { if (!cancelled) setAccounts([]); })
            .finally(() => { if (!cancelled) setLoading(false); });
        return () => { cancelled = true; };
        // Re-fetch only on login state / language change, not on every token refresh.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [authStatus, lang]);

    const goHome = () => { window.location.href = lp("/"); };

    // Full navigation to the chosen website's URL so middleware + session match it.
    const openStore = (store: string, next?: string | null) => {
        window.location.href = next || `/${store}/`;
    };

    const handleSelect = async (account: SiteLoginAccount, next?: string | null) => {
        if (account.current) {
            openStore(await rememberWebsite(account.website_id, account.store_code, lang), next);
            return;
        }
        setSwitchingId(account.account_id);
        try {
            // The session gets the new website's token while this page is still the old one: Magento
            // refuses background calls in that gap — the session guard must not log out for it.
            pauseAuthGuard();
            const updated: any = await update({ switchAccountId: account.account_id });
            if (updated?.accessToken && updated.accessToken !== accessToken) {
                localStorage.setItem("token", updated.accessToken);
                openStore(await rememberWebsite(account.website_id, updated.storeCode || account.store_code, lang), next);
                return;
            }
        } catch { /* fall through */ }
        resumeAuthGuard();
        toast.error(text.failed);
        setSwitchingId(null);
    };

    // Opened from a link of another website: switch to the customer's account on it.
    useEffect(() => {
        if (!nextPath || loading || autoTriedRef.current || accounts.length === 0) return;
        autoTriedRef.current = true;
        const targetStore = storeCodeFromPath(nextPath);
        if (!targetStore) return;
        fetch(`/api/kleverapi/site-login/websites?lang=${lang}`, { cache: "no-store" })
            .then((r) => r.json())
            .then((d) => {
                const site = (Array.isArray(d?.websites) ? d.websites : [])
                    .find((w: any) => w?.store_codes && Object.values(w.store_codes).includes(targetStore));
                const account = site && accounts.find((a) => a.website_id === site.website_id);
                if (account) handleSelect(account, nextPath);
            })
            .catch(() => { /* customer picks a website */ });
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [nextPath, loading, accounts]);

    if (!loading && authStatus === "authenticated" && accounts.length === 0) {
        return (
            <div dir={lang === "ar" ? "rtl" : "ltr"} className="flex-1 flex flex-col items-center justify-center gap-4 bg-canvas px-4 py-16 font-rubik text-center">
                <p className="text-gray-700">{text.single}</p>
                <button type="button" onClick={goHome} className="btn-primary">{text.back}</button>
            </div>
        );
    }

    return (
        <WebsiteChooser
            accounts={accounts}
            lang={lang}
            loading={authStatus === "loading" || loading}
            busyAccountId={switchingId}
            onSelect={handleSelect}
        />
    );
}
