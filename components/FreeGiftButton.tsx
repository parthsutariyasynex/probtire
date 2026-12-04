"use client";

import React from "react";
import { Gift } from "lucide-react";
import { useGift } from "@/modules/cart/context/GiftContext";
import { useCart } from "@/modules/cart/hooks/useCart";
import { useTranslation } from "@/hooks/useTranslation";

// "Select your FREE GIFT" button (Magento's free-gift module) — cart and checkout pages.
// Yellow = no gift picked yet; white = gifts already in the cart (click to change them).
export default function FreeGiftButton() {
    const { t } = useTranslation();
    const { cart } = useCart();
    const { openGiftModal, availableGifts, hasGifts } = useGift();

    if (availableGifts.length === 0) return null;

    const giftNames = (cart?.items || [])
        .filter((item) => Number(item.price || 0) === 0 && availableGifts.some((g) => g.sku === item.sku))
        .map((item) => availableGifts.find((g) => g.sku === item.sku)?.name)
        .filter(Boolean) as string[];
    const added = giftNames.length > 1
        ? t("cart.freeGiftAddedMany").replace("{0}", giftNames.join(", "))
        : giftNames.length === 1
            ? t("cart.freeGiftAddedOne").replace("{0}", giftNames[0])
            : t("cart.freeGiftAdded");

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
            <span>{hasGifts ? added : t("cart.selectYourFreeGift")}</span>
        </button>
    );
}
