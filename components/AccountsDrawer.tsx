"use client";

import React from "react";
import Drawer from "@/app/components/Drawer";
import type { SiteLoginAccount } from "@/lib/site-login/types";

// Right-side drawer listing the customer's websites/companies (Klever_SiteLogin accounts).
// Used by the navbar's "Switch accounts" and by the "Choose your website" link on /btaccount.
// Presentational only: the caller loads the accounts and decides what picking one does.

const TEXT = {
    en: { title: "Switch accounts", current: "Current", opening: "Opening…", empty: "Your account is available on one website only." },
    ar: { title: "تبديل الحساب", current: "الحالي", opening: "جارٍ الفتح…", empty: "حسابك متاح على موقع واحد فقط." },
} as const;

type Props = {
    isOpen: boolean;
    onClose: () => void;
    accounts: SiteLoginAccount[];
    lang: "en" | "ar";
    onSelect: (account: SiteLoginAccount) => void;
    loading?: boolean;
    /** account_id being opened — shows a spinner and disables the list. */
    busyAccountId?: number | null;
    title?: string;
};

export default function AccountsDrawer({ isOpen, onClose, accounts, lang, onSelect, loading = false, busyAccountId = null, title }: Props) {
    const text = TEXT[lang];
    const busy = busyAccountId !== null;

    return (
        <Drawer
            isOpen={isOpen}
            onClose={() => { if (!busy) onClose(); }}
            title={title || text.title}
            widthClassName="h-screen w-full md:w-[400px] overflow-x-hidden"
        >
            <div dir={lang === "ar" ? "rtl" : "ltr"} className="p-4 bg-white font-rubik min-h-full">
                {loading ? (
                    <ul className="flex flex-col gap-3">
                        {/* Same box as a real site card: border-2, p-3, 96x56 logo, name + company lines */}
                        {[0, 1, 2, 3, 4, 5].map((i) => (
                            <li key={i} className="flex items-center gap-4 rounded-[3px] border-2 border-gray-200 bg-white p-3">
                                <div className="h-[56px] w-[96px] flex-shrink-0 rounded-[3px] bg-gray-200 animate-pulse" />
                                <div className="min-w-0 flex-1 space-y-2">
                                    <div className="h-4 w-2/3 rounded bg-gray-200 animate-pulse" />
                                    <div className="h-3 w-1/2 rounded bg-gray-100 animate-pulse" />
                                </div>
                            </li>
                        ))}
                    </ul>
                ) : accounts.length === 0 ? (
                    <p className="py-12 text-center text-gray-700">{text.empty}</p>
                ) : (
                    <ul className="flex flex-col gap-3">
                        {accounts.map((account) => {
                            const isCurrent = !!account.current;
                            const isBusy = account.account_id === busyAccountId;
                            return (
                                <li key={account.account_id}>
                                    <button
                                        type="button"
                                        disabled={busy}
                                        onClick={() => onSelect(account)}
                                        className={`relative w-full flex items-center gap-4 rounded-[3px] border-2 bg-white p-3 ltr:text-left rtl:text-right transition-all cursor-pointer
                                            focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-yellow disabled:cursor-wait
                                            ${isCurrent || isBusy ? "border-brand-yellow shadow-[0_6px_20px_rgba(245,178,27,0.2)]" : "border-gray-200 hover:border-brand-yellow"}
                                            ${busy && !isBusy ? "opacity-50" : ""}`}
                                    >
                                        <div className="flex h-[56px] w-[96px] flex-shrink-0 items-center justify-center rounded-[3px] border border-gray-100 bg-white p-1.5">
                                            {account.logo ? (
                                                <img src={account.logo} alt={account.label || ""} className="max-h-full max-w-full object-contain" />
                                            ) : (
                                                <span className="text-lg font-bold text-gray-400">{(account.label || "?").slice(0, 2).toUpperCase()}</span>
                                            )}
                                        </div>
                                        <div className="min-w-0 flex-1">
                                            <p className="text-base font-bold text-gray-900 truncate">{account.label || account.website_code}</p>
                                            {isBusy ? (
                                                <span className="inline-flex items-center gap-2 text-xs font-semibold text-gray-700">
                                                    <span className="h-3.5 w-3.5 rounded-full border-2 border-brand-yellow border-t-transparent animate-spin" />
                                                    {text.opening}
                                                </span>
                                            ) : (
                                                account.name && <p className="text-xs text-gray-500 truncate">{account.name}</p>
                                            )}
                                        </div>
                                        {isCurrent && (
                                            <span className="rounded-sm bg-brand-yellow px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-on-brand">{text.current}</span>
                                        )}
                                    </button>
                                </li>
                            );
                        })}
                    </ul>
                )}
            </div>
        </Drawer>
    );
}
