"use client";

import React from "react";
import { UserCircle } from "lucide-react";
import { useTranslation } from "@/hooks/useTranslation";
import LanguagePill from "@/components/LanguagePill";
import { type Locale } from "@/lib/i18n/config";
import type { SiteLoginAccount } from "@/lib/site-login/types";

// Header of /btaccount, matching the site's own header: BTire logo in the centre, the EN | AR pill and
// "Welcome back / name" on the right, then the yellow bar listing every website of the customer.

type Props = {
    name: string;
    accounts: SiteLoginAccount[];
    locale: Locale;
    onLocaleChange: (next: Locale) => void;
    onOpenWebsite: (account: SiteLoginAccount) => void;
    /** Disables the website links while one is being opened. */
    disabled?: boolean;
};

export default function BtHeader({ name, accounts, locale, onLocaleChange, onOpenWebsite, disabled = false }: Props) {
    const { t } = useTranslation();

    return (
        <header className="w-full">
            <div className="bg-white w-full">
                <div className="mx-auto max-w-[1600px] h-[56px] sm:h-[64px] lg:h-[72px] px-4 sm:px-6 grid grid-cols-[1fr_auto_1fr] items-center">
                    <span aria-hidden="true" />
                    <img src="/logo/btire-logo-horizontal.png" alt="BTire" className="h-8 sm:h-10 lg:h-12 w-auto" />
                    <div className="justify-self-end flex items-center gap-2 sm:gap-3">
                        <LanguagePill current={locale} onChange={onLocaleChange} />
                        {name && (
                            <div className="hidden md:flex items-center gap-2 bg-white border border-[#ddd] rounded-full ltr:pl-1 ltr:pr-3 rtl:pr-1 rtl:pl-3 py-1 shadow-[0_2px_8px_-3px_rgba(0,0,0,0.12)]">
                                <div className="w-7 h-7 bg-brand-yellow rounded-full flex items-center justify-center flex-shrink-0">
                                    <UserCircle size={16} strokeWidth={2.5} className="text-on-brand" />
                                </div>
                                <div className="flex flex-col min-w-0 pr-1 rtl:pr-0 rtl:pl-1">
                                    <span className="text-[8px] text-black/50 font-semibold uppercase tracking-widest leading-none">{t("nav.welcomeBack")}</span>
                                    <span className="text-body text-black font-semibold tracking-tighter leading-snug mt-0.5 truncate max-w-[140px]" dir="auto">{name}</span>
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            </div>

            {/* Yellow bar: the websites of this customer (opens the website) */}
            <nav className="bg-brand-yellow w-full min-h-[48px]" aria-label="Websites">
                <ul className="grid grid-cols-2 sm:grid-cols-3 lg:flex lg:items-stretch lg:justify-center gap-0 min-h-[48px] px-0 lg:px-4">
                    {accounts.map((a) => (
                        <li key={a.account_id} className="flex lg:block">
                            <button
                                type="button"
                                disabled={disabled}
                                onClick={() => onOpenWebsite(a)}
                                className="w-full min-h-[48px] px-3 lg:px-6 text-center text-sm font-semibold text-on-brand transition-colors hover:bg-nav-active hover:text-white focus-visible:bg-nav-active focus-visible:text-white focus:outline-none cursor-pointer disabled:cursor-wait disabled:opacity-60"
                            >
                                {a.label || a.name}
                            </button>
                        </li>
                    ))}
                </ul>
            </nav>
        </header>
    );
}
