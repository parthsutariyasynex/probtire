"use client";

import React from "react";
import { Gift, CheckCircle2 } from "lucide-react";
import { useGift } from "@/modules/cart/context/GiftContext";
import { useCart } from "@/modules/cart/hooks/useCart";
import { useTranslation } from "@/hooks/useTranslation";

// "Select your FREE GIFT" button (Magento's free-gift module) — cart and checkout pages.
// Yellow = no gift picked yet; white = gifts already in the cart (click to change them).
export default function FreeGiftButton() {
    const { t } = useTranslation();
    const { cart } = useCart();
    const { openGiftModal, availableGifts, hasGifts, remainingGifts, giftLines } = useGift();
    const canPick = availableGifts.length > 0;

    const giftNames = giftLines.map((g) => g.name);
    // Nothing to pick and nothing picked → no button. Magento sends no gifts once all free units are taken,
    // but the banner for the gifts already in the cart stays.
    if (availableGifts.length === 0 && giftLines.length === 0) return null;

    // "Free gift <b>NAME</b> was added to your shopping cart" — the name(s) in bold.
    const template = giftNames.length > 1 ? t("cart.freeGiftAddedMany") : t("cart.freeGiftAddedOne");
    const [before, after = ""] = template.split("{0}");

    if (hasGifts) {
        return (
            <button
                type="button"
                onClick={canPick ? openGiftModal : undefined}
                title={canPick ? t("cart.selectYourFreeGift") : undefined}
                className={`mb-4 w-full flex items-center gap-3 px-5 py-3.5 rounded-[3px] bg-[#e5efe5] text-[#006400] text-start text-[15px] leading-snug transition-colors ${canPick ? "cursor-pointer hover:bg-[#d9e8d9]" : "cursor-default"}`}
            >
                <CheckCircle2 size={22} className="shrink-0 fill-[#006400] text-[#e5efe5]" strokeWidth={2} />
                <span>
                    {before}
                    <strong className="font-extrabold">{giftNames.join(", ")}</strong>
                    {after}
                    {remainingGifts > 0 && (
                        <>
                            {". "}
                            <span className="font-bold">
                                {(remainingGifts === 1 ? t("cart.freeGiftMoreOne") : t("cart.freeGiftMoreMany")).replace("{0}", String(remainingGifts))}
                            </span>
                        </>
                    )}
                </span>
            </button>
        );
    }

    return (
        <button
            type="button"
            onClick={openGiftModal}
            className={`mb-4 w-max max-w-full flex items-center justify-center gap-3 px-6 py-3 rounded-sm font-bold text-[15px] tracking-wide transition-colors cursor-pointer ${
                hasGifts
                    ? "bg-white border-2 border-black text-black hover:bg-brand-yellow hover:border-brand-yellow"
                    : "bg-brand-yellow text-black hover:bg-black hover:text-white"}`}
        >
            <Gift size={18} />
            <span>{hasGifts ? t("cart.freeGiftAdded") : t("cart.selectYourFreeGift")}</span>
        </button>
    );
}
