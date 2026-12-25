"use client";

import React, { useEffect, useRef, useState } from "react";
import { ChevronDown } from "lucide-react";
import { useTranslation } from "@/hooks/useTranslation";
import type { BtMenuItem } from "@/lib/site-login/btaccount-client";

// Left menu of /btaccount. The items and their (translated) labels come from Magento
// (kleverSiteLoginChoices.menu) in Magento's order; "Sign Out" is added here.
// Desktop (lg+): plain uppercase list, a yellow bar on the active item.
// Tablet / phone: a dropdown at the top showing the current page; tap it to see the list.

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
    "block w-full py-3 px-4 transition-all duration-200 ltr:text-left rtl:text-right font-semibold uppercase text-body-sm cursor-pointer disabled:cursor-wait disabled:opacity-60";

export default function BtSidebar({ items, activeKey, onOpen, onSignOut, disabled = false, loading = false }: Props) {
    const { t } = useTranslation();
    const [open, setOpen] = useState(false);
    const wrap = useRef<HTMLDivElement>(null);

    // Close the dropdown on an outside click or Escape.
    useEffect(() => {
        if (!open) return;
        const onDown = (e: MouseEvent | TouchEvent) => { if (wrap.current && !wrap.current.contains(e.target as Node)) setOpen(false); };
        const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
        document.addEventListener("mousedown", onDown);
        document.addEventListener("touchstart", onDown);
        document.addEventListener("keydown", onKey);
        return () => { document.removeEventListener("mousedown", onDown); document.removeEventListener("touchstart", onDown); document.removeEventListener("keydown", onKey); };
    }, [open]);

    const current = items.find((i) => i.key === activeKey)?.label ?? items[0]?.label ?? "";

    const pick = (fn: () => void) => { setOpen(false); fn(); };

    return (
        <aside
            aria-label={t("sidebar.allCompanies")}
            className="w-full md:w-56 xl:w-64 flex-shrink-0 bg-surface-muted border-b md:border-b-0 ltr:md:border-r rtl:md:border-l border-gray-200"
        >
            {loading ? (
                <div aria-busy="true">
                    <div className="md:hidden p-3"><div className="h-11 w-full rounded-md bg-gray-200/70 animate-pulse" /></div>
                    <ul className="hidden md:flex flex-col gap-2 p-4 bg-[#f5f5f5]">
                        {Array.from({ length: 6 }).map((_, i) => (
                            <li key={i}><div className="h-9 w-full rounded-sm bg-gray-200/70 animate-pulse" /></li>
                        ))}
                    </ul>
                </div>
            ) : (
                <>
                    {/* Tablet / phone: dropdown */}
                    <div ref={wrap} className="md:hidden relative p-3">
                        <button
                            type="button"
                            disabled={disabled}
                            onClick={() => setOpen((o) => !o)}
                            aria-haspopup="listbox"
                            aria-expanded={open}
                            className="w-full h-11 flex items-center justify-between gap-3 px-4 bg-white border border-gray-300 rounded-md text-body-sm font-semibold uppercase text-black cursor-pointer disabled:opacity-60"
                        >
                            <span className="truncate">{current}</span>
                            <ChevronDown size={18} className={`flex-shrink-0 transition-transform ${open ? "rotate-180" : ""}`} />
                        </button>
                        {open && (
                            <ul role="listbox" className="absolute z-30 left-3 right-3 top-[calc(100%-4px)] bg-white border border-gray-200 rounded-md shadow-lg py-1 max-h-[70vh] overflow-y-auto">
                                {items.map((item) => {
                                    const active = activeKey === item.key;
                                    return (
                                        <li key={item.key} role="option" aria-selected={active}>
                                            <button
                                                type="button"
                                                disabled={disabled}
                                                onClick={() => pick(() => onOpen(item.key))}
                                                className={`${base} ${active ? "text-black bg-brand-yellow-light ltr:border-l-4 rtl:border-r-4 border-brand-yellow" : "text-black/70 hover:text-black hover:bg-gray-100 border-transparent"}`}
                                            >
                                                {item.label}
                                            </button>
                                        </li>
                                    );
                                })}
                                <li className="border-t border-gray-100 mt-1 pt-1">
                                    <button type="button" disabled={disabled} onClick={() => pick(onSignOut)} className={`${base} text-black/70 hover:text-black hover:bg-gray-100`}>
                                        {t("nav.signOut")}
                                    </button>
                                </li>
                            </ul>
                        )}
                    </div>

                    {/* Desktop: sidebar list */}
                    <nav className="hidden md:block p-4">
                        <ul className="flex flex-col space-y-1 bg-[#f5f5f5]">
                            {items.map((item) => {
                                const active = activeKey === item.key;
                                return (
                                    <li key={item.key}>
                                        <button
                                            type="button"
                                            disabled={disabled}
                                            onClick={() => onOpen(item.key)}
                                            aria-current={active ? "page" : undefined}
                                            className={`${base} whitespace-nowrap ltr:border-l-4 rtl:border-r-4 ${active
                                                ? "text-black border-brand-yellow"
                                                : "text-black/70 hover:text-black hover:bg-gray-100 border-transparent"}`}
                                        >
                                            {item.label}
                                        </button>
                                    </li>
                                );
                            })}
                            <li>
                                <button
                                    type="button"
                                    disabled={disabled}
                                    onClick={onSignOut}
                                    className={`${base} whitespace-nowrap ltr:border-l-4 rtl:border-r-4 text-black/70 hover:text-black hover:bg-gray-100 border-transparent`}
                                >
                                    {t("nav.signOut")}
                                </button>
                            </li>
                        </ul>
                    </nav>
                </>
            )}
        </aside>
    );
}
