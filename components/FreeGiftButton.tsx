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
    const { openGiftModal, availableGifts, hasGifts, remainingGifts } = useGift();

    if (availableGifts.length === 0) return null;

    const giftNames = (cart?.items || [])
        .filter((item) => Number(item.price || 0) === 0 && availableGifts.some((g) => g.sku === item.sku))
        .map((item) => availableGifts.find((g) => g.sku === item.sku)?.name)
        .filter(Boolean) as string[];
    // "Free gift <b>NAME</b> was added to your shopping cart" — the name(s) in bold.
    const template = giftNames.length > 1 ? t("cart.freeGiftAddedMany") : t("cart.freeGiftAddedOne");
    const [before, after = ""] = template.split("{0}");

    if (hasGifts && giftNames.length > 0) {
        return (
            <button
                type="button"
                onClick={openGiftModal}
                title={t("cart.selectYourFreeGift")}
                className="mb-4 w-full flex items-center gap-3 px-5 py-3.5 rounded-[3px] bg-[#e5efe5] text-[#006400] text-start text-[15px] leading-snug transition-colors cursor-pointer hover:bg-[#d9e8d9]"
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
