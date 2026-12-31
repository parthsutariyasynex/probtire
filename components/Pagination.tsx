"use client";

import React, { useState, useRef, useEffect, useCallback } from "react";
import { createPortal } from "react-dom";
import { ChevronDown, ChevronLeft, ChevronRight } from "lucide-react";
import { useTranslation } from "@/hooks/useTranslation";
import PortalDropdown from "@/components/PortalDropdown";

// Lists show their page buttons (numbers + arrows) only when they hold MORE than this many records —
// the smallest page size. The page-size selector and the "Items x - y of N total" text always stay.
export const PAGINATION_MIN_RECORDS = 10;

interface PaginationProps {
    currentPage: number;
    totalPages: number;
    totalItems: number;
    pageSize: number;
    onPageChange: (page: number) => void;
    onPageSizeChange?: (pageSize: number) => void;
    /** Hide the page numbers and arrows (the page-size selector and the item count stay). */
    hidePageButtons?: boolean;
}

export function PageSizeSelect({ value, onChange }: { value: number; onChange: (v: number) => void }) {
    const { t } = useTranslation();
    const sizes = [10, 20, 50, 100];
    return (
        <div className="flex items-center gap-2 md:gap-3">
            <span className="text-caption md:text-label text-gray-500 font-bold uppercase tracking-wider">{t("favorites.show")}</span>
            <PortalDropdown
                value={String(value)}
                onChange={(v) => onChange(Number(v))}
                options={sizes.map((x) => ({ value: String(x), label: String(x) }))}
                className="w-[84px]"
                minWidth={70}
                compact
            />
            <span className="text-caption md:text-label text-gray-500 font-bold uppercase tracking-wider whitespace-nowrap">{t("common.perPage")}</span>
        </div>
    );
}

const Pagination: React.FC<PaginationProps> = ({
    currentPage,
    totalPages,
    totalItems,
    pageSize,
    onPageChange,
    onPageSizeChange,
    hidePageButtons = false,
}) => {
    const { t, isRtl } = useTranslation();
    // Below 1280px the page row has little room next to the sidebar: show fewer numbers so it stays on one line.
    const [narrow, setNarrow] = useState(false);
    useEffect(() => {
        const mq = window.matchMedia("(max-width: 1279px)");
        const update = () => setNarrow(mq.matches);
        update();
        mq.addEventListener("change", update);
        return () => mq.removeEventListener("change", update);
    }, []);
    const startItem = (currentPage - 1) * pageSize + 1;
    const endItem = Math.min(currentPage * pageSize, totalItems);

    const getVisiblePages = () => {
        const delta = narrow ? 1 : 2; // How many pages to show around the current page (fewer on narrow screens, so the row never wraps)
        const range = [];
        const rangeWithDots = [];
        let l;

        for (let i = 1; i <= totalPages; i++) {
            if (i === 1 || i === totalPages || (i >= currentPage - delta && i <= currentPage + delta)) {
                range.push(i);
            }
        }

        for (const i of range) {
            if (l) {
                if (i - l === 2) {
                    rangeWithDots.push(l + 1);
                } else if (i - l !== 1) {
                    rangeWithDots.push('...');
                }
            }
            rangeWithDots.push(i);
            l = i;
        }

        return rangeWithDots;
    };

    const visiblePages = getVisiblePages();

    return (
        <div className="flex flex-col lg:flex-row items-center justify-between py-3 md:py-4 px-1 gap-4 lg:gap-6 mt-4 border-t border-gray-100">
            {/* 1. Page Size Selector (Left on desktop, Top on mobile) */}
            {onPageSizeChange ? (
                <div className="order-1 lg:w-[180px] flex lg:justify-start">
                    <PageSizeSelect value={pageSize} onChange={onPageSizeChange} />
                </div>
            ) : (
                <div className="order-1 lg:w-[180px]" />
            )}

            {/* 2. Pagination Controls (Center) */}
            {hidePageButtons ? <div className="order-2" /> : (
            <div className="flex items-center gap-1.5 md:gap-2 flex-nowrap justify-center order-2">
                {currentPage > 1 && (
                    <button
                        onClick={() => onPageChange(currentPage - 1)}
                        className="h-9 md:h-10 w-9 md:w-10 flex items-center justify-center bg-white border border-gray-200 text-black font-extrabold rounded-full hover:bg-gray-50 hover:border-brand-yellow hover:text-brand-yellow transition-all duration-200 cursor-pointer shadow-sm"
                    >
                        {isRtl ? <ChevronRight size={18} /> : <ChevronLeft size={18} />}
                    </button>
                )}

                {visiblePages.map((p, index) => (
                    p === '...' ? (
                        <span key={`dots-${index}`} className="px-2 text-gray-400 font-bold">...</span>
                    ) : (
                        <button
                            key={p}
                            onClick={() => onPageChange(p as number)}
                            className={`w-9 h-9 md:w-10 md:h-10 flex items-center justify-center text-body md:text-body-lg rounded-full border transition-all duration-200 cursor-pointer ${currentPage === p
                                ? "bg-brand-yellow border-brand-yellow text-on-brand font-extrabold shadow-md transform scale-105"
                                : "bg-white border-gray-200 text-gray-600 font-bold hover:bg-gray-50 hover:border-brand-yellow hover:text-brand-yellow"
                                }`}
                        >
                            {p}
                        </button>
                    )
                ))}

                {currentPage < totalPages && (
                    <button
                        onClick={() => onPageChange(currentPage + 1)}
                        className="h-9 md:h-10 w-9 md:w-10 flex items-center justify-center bg-white border border-gray-200 text-black font-extrabold rounded-full hover:bg-gray-50 hover:border-brand-yellow hover:text-brand-yellow transition-all duration-200 cursor-pointer shadow-sm"
                    >
                        {isRtl ? <ChevronLeft size={18} /> : <ChevronRight size={18} />}
                    </button>
                )}
            </div>
            )}
            {/* 3. Item count (Right on desktop, Bottom on mobile) */}
            <div className="text-label md:text-body text-gray-500 font-medium order-3 lg:w-[220px] text-center lg:text-end">
                {t("favorites.show")} <span className="text-black font-bold">{t("favorites.items")} {startItem} - {endItem}</span> {t("favorites.of")} <span className="text-black font-bold">{totalItems}</span> {t("favorites.total")}
            </div>
        </div>
    );
};

export default Pagination;
