"use client";

import React, { useState, useEffect } from "react";
import { X } from "lucide-react";
import { useTranslation } from "@/hooks/useTranslation";
import type { GiftItem } from "@/modules/cart/context/GiftContext";

// Free-gift picker: gifts grouped by rule, a limit per rule, qty per gift capped by stock.

interface GiftModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSelectGifts: (selections: Record<string, number>) => void;
    maxGifts: number;
    availableGifts: GiftItem[];
    initialSelections?: Record<string, number>;
    onSelectionsChange?: (selections: Record<string, number>) => void;
    ruleName?: string;
    remaining?: number;
}

const FALLBACK_IMAGE = "/logo/btire-logo-horizontal.png";

const GiftModal: React.FC<GiftModalProps> = ({
    isOpen, onClose, onSelectGifts, maxGifts, availableGifts,
    initialSelections = {}, onSelectionsChange, ruleName, remaining,
}) => {
    const { t } = useTranslation();
    const [selections, setSelections] = useState<Record<string, number>>(initialSelections);

    // When the modal opens, restore the saved selections (capped by stock)
    useEffect(() => {
        if (!isOpen) return;
        const sanitized: Record<string, number> = {};
        Object.entries(initialSelections).forEach(([id, qty]) => {
            const gift = availableGifts.find((g) => g.id === id);
            if (gift) sanitized[id] = Math.min(qty, gift.qty_available);
        });
        setSelections(sanitized);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [isOpen]);

    useEffect(() => {
        onSelectionsChange?.(selections);
    }, [selections, onSelectionsChange]);

    if (!isOpen) return null;

    // Group the gifts by rule
    const groups = availableGifts.reduce((acc, gift) => {
        (acc[gift.group_name] ||= []).push(gift);
        return acc;
    }, {} as Record<string, GiftItem[]>);

    // The group limit comes from "(N)" at the end of group_name
    const getGroupLimit = (groupName: string) => {
        const m = groupName.match(/\((\d+)\)\s*$/);
        return m ? parseInt(m[1], 10) : maxGifts;
    };

    const getGroupSelectedCount = (groupName: string) =>
        (groups[groupName] || []).reduce((sum, it) => sum + (selections[it.id] || 0), 0);

    const totalSelected = Object.values(selections).reduce((a, b) => a + b, 0);

    const toggleCheckbox = (id: string, groupName: string) => {
        if ((selections[id] || 0) > 0) {
            setSelections({ ...selections, [id]: 0 });
        } else {
            if (getGroupSelectedCount(groupName) >= getGroupLimit(groupName)) return;
            setSelections({ ...selections, [id]: 1 });
        }
    };

    const handleQtyInput = (id: string, value: string, groupName: string) => {
        const num = Math.max(0, parseInt(value.replace(/\D/g, "") || "0", 10));
        const others = getGroupSelectedCount(groupName) - (selections[id] || 0);
        const stock = availableGifts.find((g) => g.id === id)?.qty_available || 0;
        const allowed = Math.min(num, getGroupLimit(groupName) - others, stock);
        setSelections({ ...selections, [id]: allowed });
    };

    const handleConfirm = () => {
        if (totalSelected > 0) onSelectGifts(selections);
    };

    const th = "py-3 text-xs font-bold text-gray-500 uppercase tracking-wider";

    return (
        <div className="fixed inset-0 z-[200] flex items-end sm:items-center justify-center sm:p-4 bg-black/60 backdrop-blur-sm">
            <div className="bg-white w-full sm:max-w-2xl sm:rounded-sm shadow-2xl overflow-hidden flex flex-col max-h-[92vh]">
                {/* Header */}
                <div className="bg-brand-yellow px-4 sm:px-6 py-4 flex items-center justify-between relative">
                    <h2 className="flex-1 text-center text-base sm:text-lg font-bold text-on-brand uppercase tracking-wider">
                        {ruleName || t("gift.chooseTitle")}
                        {remaining !== undefined && (
                            // `remaining` = free units still open in the cart; what is ticked here counts down live
                            <span className="ms-2 text-sm font-semibold normal-case opacity-70">({Math.max(0, remaining - totalSelected)} {t("gift.left")})</span>
                        )}
                    </h2>
                    <button
                        onClick={onClose}
                        aria-label="Close"
                        className="absolute ltr:right-3 rtl:left-3 top-1/2 -translate-y-1/2 w-7 h-7 bg-black rounded-full flex items-center justify-center text-white hover:opacity-80 cursor-pointer"
                    >
                        <X size={18} />
                    </button>
                </div>

                {/* Table */}
                <div className="flex-1 overflow-y-auto">
                    <table className="w-full border-collapse text-sm">
                        <thead className="sticky top-0 z-10 bg-white">
                            <tr className="border-b border-gray-200">
                                <th className={`px-3 sm:px-4 ltr:text-left rtl:text-right w-14 ${th}`}>{t("gift.select")}</th>
                                <th className={`px-2 sm:px-3 ltr:text-left rtl:text-right w-20 ${th}`}>{t("gift.image")}</th>
                                <th className={`px-2 sm:px-3 ltr:text-left rtl:text-right ${th}`}>{t("gift.name")}</th>
                                <th className={`px-3 sm:px-4 text-center w-28 ${th}`}>{t("gift.qty")}</th>
                            </tr>
                        </thead>
                        <tbody>
                            {Object.entries(groups).map(([groupName, items]) => {
                                const groupLimit = getGroupLimit(groupName);
                                const groupCount = getGroupSelectedCount(groupName);
                                const isGroupFull = groupCount >= groupLimit;

                                return (
                                    <React.Fragment key={groupName}>
                                        <tr className="bg-gray-100 border-t border-gray-200">
                                            <td colSpan={4} className="px-3 sm:px-4 py-2 text-xs font-bold text-gray-700 uppercase tracking-widest">
                                                {t("gift.freeItems")} ({groupLimit - groupCount})
                                            </td>
                                        </tr>

                                        {items.map((item) => {
                                            if (item.qty_available === 0) return null; // out of stock → hidden
                                            const qty = selections[item.id] || 0;
                                            const isSelected = qty > 0;
                                            const isDisabled = isGroupFull && !isSelected;
                                            // How many more of this gift can still be added: limited by its stock and by the free
                                            // units left in the group — it counts down as gifts are ticked.
                                            const canAddMore = Math.max(0, Math.min(item.qty_available - qty, groupLimit - groupCount));

                                            return (
                                                <tr
                                                    key={item.id}
                                                    onClick={() => !isDisabled && toggleCheckbox(item.id, groupName)}
                                                    className={`border-b border-gray-100 ${
                                                        isSelected ? "bg-brand-yellow/10 cursor-pointer"
                                                        : isDisabled ? "bg-gray-50/70 cursor-not-allowed"
                                                        : "hover:bg-gray-50 cursor-pointer"}`}
                                                >
                                                    <td className="px-3 sm:px-4 py-3 text-center" onClick={(e) => e.stopPropagation()}>
                                                        <input
                                                            type="checkbox"
                                                            checked={isSelected}
                                                            disabled={isDisabled}
                                                            onChange={() => toggleCheckbox(item.id, groupName)}
                                                            className="w-4 h-4 accent-black cursor-pointer disabled:cursor-not-allowed"
                                                        />
                                                    </td>
                                                    <td className="px-2 sm:px-3 py-3" onClick={(e) => e.stopPropagation()}>
                                                        <div className={`w-12 h-12 flex items-center justify-center overflow-hidden rounded-sm bg-white border ${
                                                            isSelected ? "border-black" : "border-gray-100"} ${isDisabled ? "opacity-40" : ""}`}>
                                                            <img
                                                                src={item.image}
                                                                alt={item.name}
                                                                className="max-w-full max-h-full object-contain"
                                                                onError={(e) => { (e.target as HTMLImageElement).src = FALLBACK_IMAGE; }}
                                                            />
                                                        </div>
                                                    </td>
                                                    <td className="px-2 sm:px-3 py-3">
                                                        <p className={`text-[13px] font-bold uppercase ${isDisabled ? "text-gray-400" : "text-black"}`}>{item.name}</p>
                                                        {item.sku && <p className="text-[10px] mt-1 uppercase tracking-widest text-gray-400">{item.sku}</p>}
                                                    </td>
                                                    <td className="px-3 sm:px-4 py-3" onClick={(e) => e.stopPropagation()}>
                                                        <div className="flex items-center justify-center gap-2">
                                                            <input
                                                                type="text"
                                                                inputMode="numeric"
                                                                value={qty}
                                                                disabled={isDisabled}
                                                                onChange={(e) => handleQtyInput(item.id, e.target.value, groupName)}
                                                                className="w-10 h-8 border border-gray-300 rounded-sm text-center text-sm font-bold outline-none focus:border-black disabled:bg-gray-100"
                                                            />
                                                            <span className="text-[10px] font-bold text-black/40 hidden sm:inline" title={t("gift.left")}>{canAddMore}</span>
                                                        </div>
                                                    </td>
                                                </tr>
                                            );
                                        })}
                                    </React.Fragment>
                                );
                            })}
                        </tbody>
                    </table>
                </div>

                {/* Footer */}
                <div className="bg-black p-4 flex justify-center">
                    <button
                        onClick={handleConfirm}
                        disabled={totalSelected === 0}
                        className="bg-brand-yellow text-on-brand px-10 sm:px-16 py-3 rounded-sm font-bold uppercase tracking-wider hover:bg-white transition-colors disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                    >
                        {t("gift.addToCart")}
                    </button>
                </div>
            </div>
        </div>
    );
};

export default GiftModal;
