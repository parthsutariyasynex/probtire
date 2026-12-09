"use client";

import React from "react";
import { CheckCircle2 } from "lucide-react";
import { useGift } from "@/modules/cart/context/GiftContext";
import { useCart } from "@/modules/cart/hooks/useCart";
import { useTranslation } from "@/hooks/useTranslation";

// "Select your FREE GIFT" button (Magento's free-gift module) — cart and checkout pages.
// Yellow = no gift picked yet; white = gifts already in the cart (click to change them).
export default function FreeGiftButton({ hideWhenComplete = false }: { hideWhenComplete?: boolean }) {
    const { t } = useTranslation();
    const { cart } = useCart();
    const { openGiftModal, availableGifts, hasGifts, remainingGifts, giftLines } = useGift();
    const canPick = availableGifts.length > 0;

    const giftNames = giftLines.map((g) => g.name);
    // Nothing to pick and nothing picked → no button. Magento sends no gifts once all free units are taken,
    // but the banner for the gifts already in the cart stays.
    if (availableGifts.length === 0 && giftLines.length === 0) return null;

    // Checkout: once every free gift is picked there is nothing left to say.
    if (hideWhenComplete && hasGifts && remainingGifts === 0) return null;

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
                    {giftNames.map((n, i) => (
                        <React.Fragment key={`${n}-${i}`}>
                            {i > 0 && <span> {t("cart.freeGiftAnd")} </span>}
                            <strong className="font-extrabold">{n}</strong>
                        </React.Fragment>
                    ))}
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

    // Green full-width bar: "Select your <u>FREE GIFT</u>!"
    const label = t("cart.selectYourFreeGift");
    const parts = label.split(/(FREE GIFT)/i);
    return (
        <button
            type="button"
            onClick={openGiftModal}
            className="mb-4 w-full block px-4 py-2.5 bg-[#008000] text-white text-center text-[15px] leading-snug cursor-pointer hover:bg-[#006e00] transition-colors"
        >
            {parts.map((part, i) =>
                i % 2 === 1
                    ? <span key={i} className="border-b border-dashed border-white">{part}</span>
                    : <React.Fragment key={i}>{part}</React.Fragment>
            )}
        </button>
    );
}
