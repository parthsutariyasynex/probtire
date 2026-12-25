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
        dashTitle: "Your authorized accounts",
        dashSubtitle: "Open a website to place orders, or use the menu to see your statements and orders from all websites.",
        open: "Visit Website",
        account: "Account",
        website: "Website",
    },
    ar: {
        title: "اختر الموقع",
        subtitle: "حسابك متاح على هذه المواقع. اضغط على موقع لفتحه.",
        current: "الحالي",
        another: "استخدام حساب آخر",
        opening: "جارٍ الفتح…",
        dashTitle: "حساباتك المعتمدة",
        dashSubtitle: "افتح موقعاً لتقديم الطلبات، أو استخدم القائمة لعرض كشوف الحساب والطلبات لجميع مواقعك.",
        open: "فتح الموقع",
        account: "الحساب",
        website: "الموقع",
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
            <div className={`mx-auto w-full ${dash ? "max-w-[1180px]" : "max-w-[760px]"} px-4 pt-10 sm:pt-14 pb-12 flex flex-col items-center text-center`}>
                {showLogo && <img src="/logo/btire-logo-horizontal.png" alt="BTire" className="h-12 sm:h-14 w-auto" />}

                <h1 className={`${showLogo ? "mt-6" : "mt-2"} text-2xl sm:text-[28px] font-bold text-gray-900`}>{dash ? text.dashTitle : text.title}</h1>
                <span className="mt-3 block h-1 w-14 rounded-full bg-brand-yellow" aria-hidden="true" />
                <p className="mt-4 max-w-[480px] text-sm sm:text-base text-gray-600 leading-relaxed">
                    {dash ? text.dashSubtitle : text.subtitle}
                </p>

                <ul className={`mt-8 w-full ${dash ? "grid grid-cols-1 xl:grid-cols-2 gap-4" : "grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4"}`}>
                    {loading
                        ? Array.from({ length: dash ? 3 : 3 }).map((_, i) => (
                            <li key={i} className={`border border-gray-200 bg-white animate-pulse ${dash ? "h-[108px] w-full rounded-xl" : "h-[184px] rounded-[3px]"}`} />
                        ))
                        : accounts.map((account) => {
                            const isCurrent = account.current || account.account_id === currentAccountId;
                            const isBusy = account.account_id === busyAccountId;
                            return (
                                <li key={account.account_id}>
                                    <button
                                        type="button"
                                        disabled={busy}
                                        onClick={() => onSelect(account)}
                                        className={`group relative w-full h-full bg-white transition-all cursor-pointer ${dash ? "grid grid-cols-[84px_minmax(0,1fr)] items-center gap-x-3 gap-y-3 sm:flex sm:flex-row sm:gap-0 rounded-xl border px-3 sm:px-6 py-3 sm:py-4 shadow-sm text-start" : "flex flex-col items-center rounded-[3px] border-2 px-4 pt-6 pb-5 gap-3"}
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
                                            <span className={`absolute top-2 end-2 rounded-sm bg-brand-yellow px-2 py-0.5 font-bold text-on-brand ${isAr ? "text-xs" : "text-[10px] uppercase tracking-wider"}`}>
                                                {text.current}
                                            </span>
                                        )}
                                        <div className={`flex items-center justify-center bg-white ${dash ? "h-[48px] w-[84px] sm:h-[64px] sm:w-[110px] lg:w-[170px] xl:w-[120px] 2xl:w-[150px] shrink-0" : "h-[72px] w-[150px] rounded-[3px] border border-gray-100 p-2"}`}>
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
                                        {dash ? (
                                            <>
                                                <span className="hidden sm:block self-stretch w-px bg-gray-200 mx-3 lg:mx-5 xl:mx-4" aria-hidden="true" />
                                                <div className={`flex-1 min-w-0 sm:w-auto text-start ${isCurrent ? "max-sm:pe-14" : ""}`}>
                                                    <p className="text-[11px] text-gray-500">{text.website}</p>
                                                    <p className="text-[15px] sm:text-base font-bold text-gray-900 break-words leading-snug">{account.label || account.website_code}</p>
                                                    {account.name && (
                                                        <>
                                                            <p className="mt-1.5 sm:mt-2 text-[11px] text-gray-500">{text.account}</p>
                                                            <p className="text-sm font-semibold text-gray-800 break-words" dir="auto" title={account.name}>{account.name}</p>
                                                        </>
                                                    )}
                                                </div>
                                                <span className="hidden sm:block self-stretch w-px bg-gray-200 mx-3 lg:mx-5 xl:mx-4" aria-hidden="true" />
                                                {isBusy ? (
                                                    <span className="col-span-2 inline-flex w-full sm:w-auto shrink-0 items-center justify-center gap-2 rounded-md bg-brand-yellow-dark px-5 xl:px-4 py-2 sm:py-2.5 text-sm font-semibold text-white">
                                                        <span className="h-3.5 w-3.5 rounded-full border-2 border-white border-t-transparent animate-spin" />
                                                        {text.opening}
                                                    </span>
                                                ) : (
                                                    <span className="col-span-2 inline-flex w-full sm:w-auto shrink-0 items-center justify-center gap-2 rounded-md bg-brand-yellow px-5 xl:px-4 py-2 sm:py-2.5 text-sm font-semibold text-white shadow-sm transition-colors group-hover:bg-brand-yellow-dark">
                                                        {text.open} <span aria-hidden="true" className="inline-block rtl:-scale-x-100">→</span>
                                                    </span>
                                                )}
                                            </>
                                        ) : (
                                            <>
                                                <p className="text-base font-bold text-gray-900">{account.label || account.website_code}</p>
                                                {isBusy ? (
                                                    <span className="inline-flex items-center gap-2 text-xs font-semibold text-gray-700">
                                                        <span className="h-3.5 w-3.5 rounded-full border-2 border-brand-yellow border-t-transparent animate-spin" />
                                                        {text.opening}
                                                    </span>
                                                ) : (
                                                    account.name && <p className="text-xs text-gray-500 -mt-1">{account.name}</p>
                                                )}
                                            </>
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
