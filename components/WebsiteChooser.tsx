"use client";

import React from "react";
import type { SiteLoginAccount } from "@/lib/site-login/types";

// "Choose your website" box (Klever_SiteLogin) — used after login and on /select-website.
// Layout follows the Magento landing page; colours follow the BTire yellow theme.

const TEXT = {
    en: {
        title: "Choose your website",
        subtitle: "Your account is available on these websites. Click a website to open it.",
        current: "Current",
        another: "Use another account",
        opening: "Opening…",
        dashTitle: "Your websites",
        dashSubtitle: "Open a website to place orders, or use the menu to see your statements and orders from all websites.",
        open: "Open website",
        account: "Account",
    },
    ar: {
        title: "اختر الموقع",
        subtitle: "حسابك متاح على هذه المواقع. اضغط على موقع لفتحه.",
        current: "الحالي",
        another: "استخدام حساب آخر",
        opening: "جارٍ الفتح…",
        dashTitle: "مواقعك",
        dashSubtitle: "افتح موقعاً لتقديم الطلبات، أو استخدم القائمة لعرض كشوف الحساب والطلبات لجميع مواقعك.",
        open: "فتح الموقع",
        account: "الحساب",
    },
} as const;

type Props = {
    accounts: SiteLoginAccount[];
    lang: "en" | "ar";
    onSelect: (account: SiteLoginAccount) => void;
    /** account_id currently being opened — shows a spinner and disables the grid. */
    busyAccountId?: number | null;
    /** account_id to mark as "Current" (e.g. the website of the current URL). */
    currentAccountId?: number | null;
    onUseAnotherAccount?: () => void;
    loading?: boolean;
    /** BTire logo above the title (off on /btaccount, whose header already shows it). */
    showLogo?: boolean;
    /** "dashboard" = the /btaccount look: wider flat cards with an open button. */
    variant?: "page" | "dashboard";
};

export default function WebsiteChooser({
    accounts,
    lang,
    onSelect,
    busyAccountId = null,
    currentAccountId = null,
    onUseAnotherAccount,
    loading = false,
    showLogo = true,
    variant = "page",
}: Props) {
    const text = TEXT[lang];
    const isAr = lang === "ar";
    const busy = busyAccountId !== null;
    const dash = variant === "dashboard";

    return (
        <div dir={isAr ? "rtl" : "ltr"} lang={lang} className="flex-1 w-full bg-canvas font-rubik">
            <div className={`mx-auto w-full ${dash ? "max-w-[1100px]" : "max-w-[760px]"} px-4 pt-10 sm:pt-14 pb-12 flex flex-col items-center text-center`}>
                {showLogo && <img src="/logo/btire-logo-horizontal.svg" alt="BTire" className="h-12 sm:h-14 w-auto" />}

                <h1 className={`${showLogo ? "mt-6" : "mt-2"} text-2xl sm:text-[28px] font-bold text-gray-900`}>{dash ? text.dashTitle : text.title}</h1>
                <span className="mt-3 block h-1 w-14 rounded-full bg-brand-yellow" aria-hidden="true" />
                <p className="mt-4 max-w-[480px] text-sm sm:text-base text-gray-600 leading-relaxed">
                    {dash ? text.dashSubtitle : text.subtitle}
                </p>

                <ul className={`mt-8 w-full ${dash ? "flex flex-wrap justify-center gap-5" : "grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4"}`}>
                    {loading
                        ? Array.from({ length: dash ? 5 : 3 }).map((_, i) => (
                            <li key={i} className={`h-[184px] border border-gray-200 bg-white animate-pulse ${dash ? "w-[200px] rounded-none" : "rounded-[3px]"}`} />
                        ))
                        : accounts.map((account) => {
                            const isCurrent = account.current || account.account_id === currentAccountId;
                            const isBusy = account.account_id === busyAccountId;
                            return (
                                <li key={account.account_id} className={dash ? "w-full sm:w-[200px] lg:w-[196px]" : undefined}>
                                    <button
                                        type="button"
                                        disabled={busy}
                                        onClick={() => onSelect(account)}
                                        className={`group relative w-full h-full flex flex-col items-center bg-white transition-all cursor-pointer ${dash ? "rounded-none border px-5 pt-7 pb-5 gap-0" : "rounded-[3px] border-2 px-4 pt-6 pb-5 gap-3"}
                                            focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-yellow focus-visible:ring-offset-2
                                            disabled:cursor-wait
                                            ${dash
                                                ? (isCurrent || isBusy ? "border-brand-yellow" : "border-gray-200 hover:border-brand-yellow hover:shadow-md")
                                                : isCurrent || isBusy
                                                    ? "border-brand-yellow shadow-[0_6px_20px_rgba(245,178,27,0.25)]"
                                                    : "border-gray-200 hover:border-brand-yellow hover:shadow-[0_6px_20px_rgba(245,178,27,0.2)] hover:-translate-y-0.5"}
                                            ${busy && !isBusy ? "opacity-50" : ""}`}
                                    >
                                        {isCurrent && (
                                            <span className={`absolute top-2 end-2 rounded-sm bg-brand-yellow px-2 py-0.5 font-bold text-black ${isAr ? "text-xs" : "text-[10px] uppercase tracking-wider"}`}>
                                                {text.current}
                                            </span>
                                        )}
                                        <div className={`flex items-center justify-center bg-white ${dash ? "h-[64px] w-full" : "h-[72px] w-[150px] rounded-[3px] border border-gray-100 p-2"}`}>
                                            {account.logo ? (
                                                <img
                                                    src={account.logo}
                                                    alt={account.label || ""}
                                                    className="max-h-full max-w-full object-contain"
                                                />
                                            ) : (
                                                <span className="text-lg font-bold text-gray-400">
                                                    {(account.label || "?").slice(0, 2).toUpperCase()}
                                                </span>
                                            )}
                                        </div>
                                        <p className={dash ? "mt-5 text-base font-semibold text-gray-900" : "text-base font-bold text-gray-900"}>{account.label || account.website_code}</p>
                                        {isBusy && !dash ? (
                                            <span className="inline-flex items-center gap-2 text-xs font-semibold text-gray-700">
                                                <span className="h-3.5 w-3.5 rounded-full border-2 border-brand-yellow border-t-transparent animate-spin" />
                                                {text.opening}
                                            </span>
                                        ) : (
                                            account.name && (dash
                                                ? (
                                                    <div className="mt-4 mb-5 w-full border-t border-gray-100 pt-3 text-center">
                                                        <p className="text-[10px] font-medium uppercase tracking-widest text-gray-400">{text.account}</p>
                                                        <p className="mt-0.5 truncate text-sm text-gray-700" dir="auto" title={account.name}>{account.name}</p>
                                                    </div>
                                                )
                                                : <p className="text-xs text-gray-500 -mt-1">{account.name}</p>)
                                        )}
                                        {/* Dashboard: the button area itself turns into "Opening…", so the card keeps its layout */}
                                        {dash && (
                                            isBusy ? (
                                                <span className="mt-auto inline-flex w-full items-center justify-center gap-2 border border-brand-yellow bg-brand-yellow py-2.5 text-xs font-semibold uppercase tracking-wide text-black">
                                                    <span className="h-3.5 w-3.5 rounded-full border-2 border-black border-t-transparent animate-spin" />
                                                    {text.opening}
                                                </span>
                                            ) : (
                                                <span className="mt-auto w-full border border-black py-2.5 text-xs font-semibold uppercase tracking-wide text-black transition-colors group-hover:bg-brand-yellow group-hover:border-brand-yellow">
                                                    {text.open} <span aria-hidden="true" className="inline-block rtl:-scale-x-100">→</span>
                                                </span>
                                            )
                                        )}
                                    </button>
                                </li>
                            );
                        })}
                </ul>

                {onUseAnotherAccount && (
                    <button
                        type="button"
                        onClick={onUseAnotherAccount}
                        disabled={busy}
                        className="mt-6 text-sm font-semibold text-gray-900 underline decoration-brand-yellow decoration-2 underline-offset-4 hover:text-brand-yellow-dark cursor-pointer disabled:opacity-50"
                    >
                        {text.another}
                    </button>
                )}
            </div>
        </div>
    );
}
