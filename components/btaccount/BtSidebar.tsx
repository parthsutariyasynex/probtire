"use client";

import React from "react";
import { Bell, FileText, LayoutDashboard, LogOut, Paperclip, ShoppingBag } from "lucide-react";
import { useTranslation } from "@/hooks/useTranslation";
import type { BtMenuItem } from "@/lib/site-login/btaccount-client";

// Left menu of /btaccount. The items and their (translated) labels come from Magento
// (kleverSiteLoginChoices.menu) in Magento's order; "Sign Out" is added here.

const ICONS: Record<string, React.ComponentType<{ size?: number; strokeWidth?: number; className?: string }>> = {
    dashboard: LayoutDashboard,
    statement: FileText,
    orders: ShoppingBag,
    attachments: Paperclip,
    notifications: Bell,
};

type Props = {
    items: BtMenuItem[];
    activeKey: string;
    onOpen: (key: string) => void;
    onSignOut: () => void;
    /** Disables the menu while a website is being opened. */
    disabled?: boolean;
};

// Desktop: a left bar marks the active item. Mobile: a scrolling tab strip, a bottom bar marks it.
const row =
    "group relative flex w-full items-center gap-3 whitespace-nowrap px-4 py-3 text-body-sm font-semibold uppercase tracking-wide " +
    "ltr:text-left rtl:text-right transition-all duration-200 cursor-pointer disabled:cursor-wait disabled:opacity-60 " +
    "lg:rounded-md focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-yellow";

export default function BtSidebar({ items, activeKey, onOpen, onSignOut, disabled = false }: Props) {
    const { t } = useTranslation();

    return (
        <aside
            aria-label={t("sidebar.allCompanies")}
            className="w-full lg:w-60 xl:w-64 flex-shrink-0 lg:px-4 lg:py-10 bg-white lg:bg-transparent border-b lg:border-b-0 border-gray-200 shadow-sm lg:shadow-none"
        >
            <div className="lg:sticky lg:top-6 lg:overflow-hidden lg:rounded-lg lg:border lg:border-gray-200 lg:bg-white lg:shadow-[0_4px_20px_rgba(0,0,0,0.06)]">
                <div className="hidden lg:block border-b border-gray-100 bg-gray-900 px-5 py-4">
                    <p className="text-caption font-bold uppercase tracking-[0.2em] text-brand-yellow">{t("sidebar.myAccount")}</p>
                    <p className="mt-0.5 text-body-lg font-bold text-white">{t("sidebar.allCompanies")}</p>
                </div>

                <nav className="lg:p-2">
                    <ul className="flex flex-row lg:flex-col gap-0 lg:gap-1 overflow-x-auto lg:overflow-visible">
                        {items.map((item) => {
                            const active = activeKey === item.key;
                            const Icon = ICONS[item.key] ?? FileText;
                            return (
                                <li key={item.key} className="flex-shrink-0 lg:flex-shrink">
                                    <button
                                        type="button"
                                        disabled={disabled}
                                        onClick={() => onOpen(item.key)}
                                        aria-current={active ? "page" : undefined}
                                        className={`${row} border-b-[3px] lg:border-b-0 ${active
                                            ? "border-brand-yellow bg-brand-yellow-light/60 lg:bg-brand-yellow text-black"
                                            : "border-transparent text-gray-600 hover:bg-gray-100 hover:text-black"}`}
                                    >
                                        <Icon size={17} strokeWidth={2.2} className={`flex-shrink-0 ${active ? "text-black" : "text-gray-400 group-hover:text-black"}`} />
                                        <span className="flex-1">{item.label}</span>
                                    </button>
                                </li>
                            );
                        })}

                        {/* Sign out — set apart from the pages */}
                        <li className="flex-shrink-0 lg:flex-shrink lg:mt-2 lg:border-t lg:border-gray-100 lg:pt-2">
                            <button
                                type="button"
                                disabled={disabled}
                                onClick={onSignOut}
                                className={`${row} border-b-[3px] lg:border-b-0 border-transparent text-gray-600 hover:bg-red-50 hover:text-red-600`}
                            >
                                <LogOut size={17} strokeWidth={2.2} className="flex-shrink-0 text-gray-400 group-hover:text-red-600 rtl:-scale-x-100" />
                                <span className="flex-1">{t("nav.signOut")}</span>
                            </button>
                        </li>
                    </ul>
                </nav>
            </div>
        </aside>
    );
}
