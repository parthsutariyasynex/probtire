"use client";

import React, { useState, useRef, useEffect, useCallback } from "react";
import { createPortal } from "react-dom";
import { ChevronDown } from "lucide-react";

// THE dropdown look of the whole site (the "Website" dropdown on /btaccount?p=statement): white box,
// grey border, light shadow, medium grey text, grey chevron, yellow border on focus / open.
// Every dropdown uses this; `compact` is the same design in a smaller box for toolbars and tables.
export const DROPDOWN_BUTTON_CLASS =
    "w-full h-[45px] px-4 border border-gray-300 text-body-lg text-gray-700 focus:outline-none focus:border-brand-yellow transition-colors bg-white font-medium shadow-sm flex items-center justify-between cursor-pointer";
export const DROPDOWN_BUTTON_COMPACT_CLASS =
    "w-full h-10 px-3 border border-gray-300 text-body text-gray-700 focus:outline-none focus:border-brand-yellow transition-colors bg-white font-medium shadow-sm flex items-center justify-between gap-2 cursor-pointer";

interface PortalDropdownProps {
    value: string | number;
    onChange: (value: string) => void;
    options: { label: string; value: string }[];
    placeholder?: string;
    className?: string;
    buttonClassName?: string;
    minWidth?: number;
    ltrLabels?: boolean;
    /** Show a search box above the options that filters them as you type (like Magento's select2). */
    searchable?: boolean;
    /** Always open downwards (default: flips up when there is little room below). */
    alwaysDown?: boolean;
    /** Same design, smaller box (toolbars, per-page pickers). */
    compact?: boolean;
    /** Id of the button, so a <label htmlFor> works. */
    id?: string;
    /** Red border (form validation error). */
    invalid?: boolean;
    disabled?: boolean;
    /** Yellow box with the value centred (Dashboard, Filter By Status, attachments filters). */
    yellow?: boolean;
    /** Show every option without a scroll bar (short lists only — default: scrolls after 250px). */
    noScroll?: boolean;
}

export default function PortalDropdown({
    value,
    onChange,
    options,
    placeholder = "Select",
    className = "",
    buttonClassName = "",
    minWidth = 70,
    ltrLabels = false,
    searchable = false,
    alwaysDown = false,
    compact = false,
    id,
    invalid = false,
    disabled = false,
    yellow = false,
    noScroll = false,
}: PortalDropdownProps) {
    const [isOpen, setIsOpen] = useState(false);
    const [query, setQuery] = useState("");
    const [mounted, setMounted] = useState(false);
    const triggerRef = useRef<HTMLButtonElement>(null);
    const dropdownRef = useRef<HTMLDivElement>(null);
    const [pos, setPos] = useState({ top: 0, left: 0, width: 0, openUp: false });

    useEffect(() => { setMounted(true); }, []);

    const updatePos = useCallback(() => {
        if (!triggerRef.current) return;
        const rect = triggerRef.current.getBoundingClientRect();
        const spaceBelow = window.innerHeight - rect.bottom;
        const openUp = !alwaysDown && spaceBelow < 200 && rect.top > 200;
        setPos({
            top: openUp ? 0 : rect.bottom + 4,
            left: rect.left,
            width: Math.max(rect.width, minWidth),
            openUp,
        });
    }, [minWidth, alwaysDown]);

    // Auto-close on scroll or resize to prevent "floating" dropdowns
    useEffect(() => {
        const handleClose = () => setIsOpen(false);
        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === "Escape") setIsOpen(false);
        };

        if (isOpen) {
            window.addEventListener("keydown", handleKeyDown);
            window.addEventListener('scroll', handleClose, { passive: true });
            // a search box opens the phone keyboard, which resizes the window — keep the list open then
            if (!searchable) window.addEventListener('resize', handleClose);
            return () => {
                window.removeEventListener("keydown", handleKeyDown);
                window.removeEventListener('scroll', handleClose);
                window.removeEventListener('resize', handleClose);
            };
        }
    }, [isOpen, searchable]);

    // a fresh search each time the list opens
    useEffect(() => { if (!isOpen) setQuery(""); }, [isOpen]);

    const handleToggle = useCallback(() => {
        if (!isOpen) updatePos();
        setIsOpen(prev => !prev);
    }, [isOpen, updatePos]);

    const selected = options.find(o => String(o.value) === String(value));
    const q = query.trim().toLowerCase();
    const shown = searchable && q ? options.filter(o => o.label.toLowerCase().includes(q)) : options;

    return (
        <div className={`relative ${className}`}>
            <button
                ref={triggerRef}
                id={id}
                type="button"
                disabled={disabled}
                aria-invalid={invalid || undefined}
                aria-haspopup="listbox"
                aria-expanded={isOpen}
                onClick={handleToggle}
                className={`${buttonClassName || (compact ? DROPDOWN_BUTTON_COMPACT_CLASS : DROPDOWN_BUTTON_CLASS)} ltr:text-left rtl:text-right disabled:opacity-60 disabled:cursor-not-allowed ${yellow ? "!bg-brand-yellow !border-brand-yellow !text-on-brand hover:!bg-brand-yellow-dark" : ""} ${invalid ? "!border-red-500" : ""} ${isOpen ? "!border-brand-yellow z-[9999]" : ""}`}
                style={{ minWidth }}
            >
                <span className={`truncate ${yellow ? "flex-1 text-center" : ""}`} {...(ltrLabels ? { dir: "ltr", style: { unicodeBidi: "isolate" } } : {})}>{selected ? selected.label : placeholder}</span>
                <ChevronDown size={compact ? 13 : 14} className={`${yellow ? "text-black" : "text-gray-400"} transition-transform flex-shrink-0 ${isOpen ? "rotate-180" : ""}`} />
            </button>

            {isOpen && mounted && createPortal(
                <>
                    <div className="fixed inset-0" style={{ zIndex: 9998 }} onClick={() => setIsOpen(false)} />
                    <div
                        ref={dropdownRef}
                        style={{
                            position: "fixed",
                            ...(pos.openUp
                                ? { bottom: window.innerHeight - (triggerRef.current?.getBoundingClientRect().top ?? 0) + 4 }
                                : { top: pos.top }),
                            left: pos.left,
                            width: pos.width,
                            zIndex: 9999,
                        }}
                        className={`bg-white border border-gray-200 rounded-md shadow-xl overflow-hidden ${noScroll ? "" : "max-h-[250px] overflow-y-auto"}`}
                    >
                        {searchable && (
                            <div className="sticky top-0 bg-white p-2 border-b border-gray-100">
                                <input
                                    type="text"
                                    autoFocus
                                    value={query}
                                    onChange={(e) => setQuery(e.target.value)}
                                    className="w-full h-9 border border-gray-300 rounded-sm px-2 text-body text-black outline-none focus:border-brand-yellow"
                                    {...(ltrLabels ? { dir: "ltr" } : {})}
                                />
                            </div>
                        )}
                        {shown.map((opt) => (
                            <button
                                key={opt.value}
                                type="button"
                                onClick={() => { onChange(opt.value); setIsOpen(false); }}
                                className={`w-full ltr:text-left rtl:text-right px-3 py-2.5 text-body font-bold cursor-pointer transition-colors border-b last:border-0 border-gray-50 whitespace-nowrap ${String(opt.value) === String(value) ? "bg-brand-yellow text-on-brand" : "text-gray-700 hover:bg-gray-50 hover:text-brand-yellow"}`}
                                {...(ltrLabels ? { dir: "ltr", style: { unicodeBidi: "isolate" as const } } : {})}
                            >
                                {opt.label}
                            </button>
                        ))}
                    </div>
                </>,
                document.body
            )}
        </div>
    );
}
