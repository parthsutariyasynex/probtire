"use client";

import React, { useEffect, useRef, useState } from "react";
import { Menu, UserCircle, X } from "lucide-react";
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
    const [open, setOpen] = useState(false);
    const wrap = useRef<HTMLElement>(null);

    // Websites drawer (tablet / phone): Escape closes it.
    useEffect(() => {
        if (!open) return;
        const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
        document.addEventListener("keydown", onKey);
        return () => { document.removeEventListener("keydown", onKey); };
    }, [open]);

    return (
        <header ref={wrap} className="w-full relative">
            <div className="bg-white w-full">
                <div className="mx-auto max-w-[1600px] h-[56px] sm:h-[64px] lg:h-[72px] px-4 sm:px-6 grid grid-cols-[1fr_auto_1fr] items-center">
                    <div className="justify-self-start">
                        <button
                            type="button"
                            onClick={() => setOpen((o) => !o)}
                            aria-label="Websites"
                            aria-expanded={open}
                            className="md:hidden w-10 h-10 flex items-center justify-center rounded-md bg-brand-yellow text-on-brand cursor-pointer"
                        >
                            <Menu size={22} />
                        </button>
                    </div>
                    <img src="/logo/btire-logo-horizontal.png" alt="BTire" className="h-10 sm:h-10 lg:h-12 w-auto" />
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
            {/* Phone: thin blue line under the header (the blue website bar takes over from md) */}
            <div className="md:hidden h-[2px] w-full bg-brand-yellow" aria-hidden="true" />

            {/* Desktop: bar listing the websites of this customer (opens the website) */}
            <nav className="hidden md:block bg-brand-yellow w-full min-h-[48px]" aria-label="Websites">
                <ul className="flex items-stretch justify-center gap-0 min-h-[48px] px-4">
                    {accounts.map((a) => (
                        <li key={a.account_id} className="flex">
                            <button
                                type="button"
                                disabled={disabled}
                                onClick={() => onOpenWebsite(a)}
                                className="px-6 text-sm font-semibold text-on-brand transition-colors hover:bg-nav-active hover:text-white focus-visible:bg-nav-active focus-visible:text-white focus:outline-none cursor-pointer disabled:cursor-wait disabled:opacity-60"
                            >
                                {a.label || a.name}
                            </button>
                        </li>
                    ))}
                </ul>
            </nav>

            {/* Tablet / phone: hamburger opens a drawer from its own side (left; right in Arabic), 65% of the screen with the websites */}
            <div className={`md:hidden fixed inset-0 z-50 ${open ? "" : "pointer-events-none"}`} aria-hidden={!open}>
                <div onClick={() => setOpen(false)} className={`absolute inset-0 bg-black/50 transition-opacity duration-300 ${open ? "opacity-100" : "opacity-0"}`} />
                <aside
                    role="dialog"
                    aria-label="Websites"
                    className={`absolute inset-y-0 ltr:left-0 rtl:right-0 w-[65%] max-w-[420px] bg-white shadow-2xl flex flex-col transition-transform duration-300 ease-out ${open ? "translate-x-0" : "ltr:-translate-x-full rtl:translate-x-full"}`}
                >
                    <div className="flex items-center justify-between gap-2 bg-brand-yellow px-4 h-14 flex-shrink-0">
                        <h2 className="text-base font-bold text-on-brand truncate">{locale === "ar" ? "المواقع" : "Websites"}</h2>
                        <button type="button" onClick={() => setOpen(false)} aria-label="Close" className="w-9 h-9 flex items-center justify-center rounded-md text-on-brand cursor-pointer">
                            <X size={22} />
                        </button>
                    </div>
                    <ul className="flex-1 overflow-y-auto py-1" dir={locale === "ar" ? "rtl" : "ltr"}>
                        {accounts.map((a) => (
                            <li key={a.account_id}>
                                <button
                                    type="button"
                                    disabled={disabled}
                                    onClick={() => { setOpen(false); onOpenWebsite(a); }}
                                    className="w-full px-5 py-4 text-start text-body font-semibold text-black hover:bg-brand-yellow-light cursor-pointer disabled:cursor-wait disabled:opacity-60 border-b border-gray-100"
                                >
                                    {a.label || a.name}
                                </button>
                            </li>
                        ))}
                    </ul>
                </aside>
            </div>
        </header>
    );
}
