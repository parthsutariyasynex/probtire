"use client";

import React from "react";
import { useTranslation } from "@/hooks/useTranslation";
import type { BtMenuItem } from "@/lib/site-login/btaccount-client";

// Left menu of /btaccount. The items and their (translated) labels come from Magento
// (kleverSiteLoginChoices.menu) in Magento's order; "Sign Out" is added here.
// Same look as the "My Account" sidebar: plain uppercase list, a yellow bar on the active item.

type Props = {
    items: BtMenuItem[];
    activeKey: string;
    onOpen: (key: string) => void;
    onSignOut: () => void;
    /** Disables the menu while a website is being opened. */
    disabled?: boolean;
    /** The menu has not arrived from Magento yet: show placeholders instead of a partial menu. */
    loading?: boolean;
};

const base =
    "block w-full py-3 px-6 lg:px-4 transition-all duration-200 whitespace-nowrap ltr:text-left rtl:text-right font-semibold uppercase text-body-sm " +
    "border-b-[3px] lg:border-b-0 ltr:lg:border-l-4 rtl:lg:border-r-4 cursor-pointer disabled:cursor-wait disabled:opacity-60";

export default function BtSidebar({ items, activeKey, onOpen, onSignOut, disabled = false, loading = false }: Props) {
    const { t } = useTranslation();

    return (
        <aside
            aria-label={t("sidebar.allCompanies")}
            className="w-full lg:w-56 xl:w-64 flex-shrink-0 bg-surface-muted border-b lg:border-b-0 ltr:lg:border-r rtl:lg:border-l border-gray-200 overflow-x-auto lg:overflow-x-hidden"
        >
            <nav className="p-0 lg:p-4">
                {loading ? (
                    <ul className="flex flex-row lg:flex-col gap-2 p-2 lg:p-0 bg-[#f5f5f5]" aria-busy="true">
                        {Array.from({ length: 6 }).map((_, i) => (
                            <li key={i} className="flex-shrink-0"><div className="h-9 w-32 lg:w-full rounded-sm bg-gray-200/70 animate-pulse" /></li>
                        ))}
                    </ul>
                ) : (
                <ul className="flex flex-row lg:flex-col space-y-0 lg:space-y-1 bg-[#f5f5f5]">
                    {items.map((item) => {
                        const active = activeKey === item.key;
                        return (
                            <li key={item.key} className="flex-shrink-0">
                                <button
                                    type="button"
                                    disabled={disabled}
                                    onClick={() => onOpen(item.key)}
                                    aria-current={active ? "page" : undefined}
                                    className={`${base} ${active
                                        ? "text-black border-brand-yellow"
                                        : "text-black/70 hover:text-black hover:bg-gray-100 border-transparent"}`}
                                >
                                    {item.label}
                                </button>
                            </li>
                        );
                    })}
                    <li className="flex-shrink-0">
                        <button
                            type="button"
                            disabled={disabled}
                            onClick={onSignOut}
                            className={`${base} text-black/70 hover:text-black hover:bg-gray-100 border-transparent`}
                        >
                            {t("nav.signOut")}
                        </button>
                    </li>
                </ul>
                )}
            </nav>
        </aside>
    );
}
