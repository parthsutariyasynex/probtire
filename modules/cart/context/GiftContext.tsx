"use client";

import React, {
    createContext,
    useContext,
    useState,
    useEffect,
    useCallback,
    useRef,
    ReactNode,
} from "react";
import { usePathname } from "next/navigation";
import toast from "react-hot-toast";
import GiftModal from "@/components/GiftModal";
import { useCart } from "@/modules/cart/hooks/useCart";
import { getAuthToken } from "@/lib/api/api-client";
import { useTranslation } from "@/hooks/useTranslation";
import { getClientLang } from "@/lib/store/client-store";

// Free-gift popup (Magento's Klever free-gift module: kleverDiscountPopup / kleverAddPromoItems).
// Magento decides who qualifies (e.g. 4 / 5 products in the cart) and says so with
// `auto_open_popup`; the popup then opens on the cart page, and can be reopened by the button.

export interface GiftItem {
    id: string;             // `${rule_id}_${sku}`
    sku: string;
    name: string;
    image: string;
    qty_available: number;
    group_name: string;     // `${ruleName} (${maxQty})` — the modal reads the limit from "(N)"
    rule_id: number;
}

interface GiftContextType {
    isGiftModalOpen: boolean;
    setIsGiftModalOpen: (open: boolean) => void;
    openGiftModal: () => Promise<void>;
    availableGifts: GiftItem[];
    hasGifts: boolean;
    remainingGifts: number;   // free units still open to select (same number the popup header counts down)
    isAllGiftsSelected: boolean;
    fetchDiscountPopup: () => Promise<void>;
    promoRuleName: string;
}

const GiftContext = createContext<GiftContextType | undefined>(undefined);

const FALLBACK_IMAGE = "/logo/btire-logo-horizontal.svg";

// /cart, /en/cart, /autoono_en/checkout/cart … and the checkout page (/checkout, /autoono_en/checkout).
// Not /cart/something, not /checkout/success.
function isGiftPathname(pathname: string | null): boolean {
    if (!pathname) return false;
    const p = pathname.replace(/\/+$/, "");
    return p === "/cart" || p.endsWith("/cart") || p === "/checkout" || p.endsWith("/checkout");
}

function parsePromoRules(promoRules: any[], topLevelCommonQty: number | null) {
    const gifts: GiftItem[] = [];
    let maxQty = 0;
    let firstRuleName = "";

    for (const rule of promoRules) {
        const ruleId: number = rule.rule_id ?? rule.id ?? 0;
        const apiName: string | undefined = rule.name ?? rule.label ?? rule.title;
        const ruleName = apiName ?? `Rule ${ruleId}`;
        if (!firstRuleName && apiName) firstRuleName = apiName;

        // How many free units this rule allows
        const ruleMaxQty: number = rule.max_qty ?? rule.qty ?? rule.common_qty ?? topLevelCommonQty ?? 1;
        maxQty += ruleMaxQty;

        const items: any[] = rule.items ?? rule.products ?? [];
        for (const item of items) {
            gifts.push({
                id: `${ruleId}_${item.sku}`,
                sku: item.sku,
                name: item.name ?? item.sku,
                image: item.image_url ?? FALLBACK_IMAGE,
                qty_available: item.available_qty ?? ruleMaxQty,
                group_name: `${ruleName} (${ruleMaxQty})`,
                rule_id: ruleId,
            });
        }
    }

    return { gifts, maxQty: maxQty || 3, firstRuleName };
}

function loadSavedSelections(): Record<string, number> {
    if (typeof window === "undefined") return {};
    try {
        return JSON.parse(localStorage.getItem("free_gift_selections") || "{}");
    } catch {
        return {};
    }
}

export function GiftProvider({ children }: { children: ReactNode }) {
    const { cart, refetchCart } = useCart();
    const pathname = usePathname();
    const { t } = useTranslation();

    const [isGiftModalOpen, setIsGiftModalOpen] = useState(false);
    const [availableGifts, setAvailableGifts] = useState<GiftItem[]>([]);
    const [maxGifts, setMaxGifts] = useState(3);
    const [promoRuleName, setPromoRuleName] = useState("");
    const [autoOpenPopup, setAutoOpenPopup] = useState(false);
    const [savedSelections, setSavedSelections] = useState<Record<string, number>>(loadSavedSelections);

    const hasSeenRef = useRef<string | null>(null); // page where the popup was shown (stops it reopening again and again)
    const prevMaxGiftsRef = useRef(maxGifts);
    const prevAvailableCountRef = useRef(0);

    // keep the selections in localStorage
    useEffect(() => {
        try {
            localStorage.setItem("free_gift_selections", JSON.stringify(savedSelections));
        } catch { /* storage unavailable */ }
    }, [savedSelections]);

    // ── Fetch the popup data ───────────────────────────────────────────
    const fetchDiscountPopupAndReturn = useCallback(async (): Promise<GiftItem[] | null> => {
        const token = await getAuthToken();
        if (!token) return null;

        try {
            const res = await fetch("/api/kleverapi/cart/discount-popup", {
                headers: { Authorization: `Bearer ${token}`, "x-locale": getClientLang() },
                cache: "no-store",
            });
            if (!res.ok) return null;

            const data = await res.json();
            setAutoOpenPopup(Boolean(data.auto_open_popup));

            const promoRules: any[] = Array.isArray(data.promo_rules) ? data.promo_rules : [];
            if (promoRules.length === 0) {
                setAvailableGifts([]);
                return null;
            }

            const topCommonQty = typeof data.common_qty === "number" ? data.common_qty : null;
            const { gifts, maxQty, firstRuleName } = parsePromoRules(promoRules, topCommonQty);

            setAvailableGifts(gifts);
            setMaxGifts(maxQty);
            if (firstRuleName) setPromoRuleName(firstRuleName);
            return gifts;
        } catch (err) {
            console.error("[GiftContext] fetch error:", err);
            return null;
        }
    }, []);

    const fetchDiscountPopup = useCallback(async () => {
        await fetchDiscountPopupAndReturn();
    }, [fetchDiscountPopupAndReturn]);

    // ── Derived state ──────────────────────────────────────────────────
    // A cart line counts as a gift only when it is free (price 0) AND its SKU is a gift SKU.
    const isFreeGiftItem = (item: { sku: string; price?: number }) =>
        Number(item.price || 0) === 0 && availableGifts.some((g) => g.sku === item.sku);

    const hasGifts = availableGifts.length > 0 && (cart?.items?.some(isFreeGiftItem) || false);

    const totalSelectedGifts = (cart?.items || [])
        .filter(isFreeGiftItem)
        .reduce((sum, item) => sum + Number(item.qty || 0), 0);

    const isAllGiftsSelected =
        availableGifts.length > 0 && maxGifts > 0 && totalSelectedGifts >= maxGifts;

    // ── When to re-fetch ───────────────────────────────────────────────
    // 1) the cart count or the page changes
    useEffect(() => {
        if ((cart?.items_count || 0) > 0) {
            fetchDiscountPopup();
        } else {
            setAvailableGifts((prev) => (prev.length > 0 ? [] : prev));
        }
    }, [cart?.items_count, pathname, fetchDiscountPopup]);

    // 2) after every cart change (CartContext dispatches "cart-updated")
    useEffect(() => {
        const onCartUpdated = () => {
            if ((cart?.items_count ?? 0) > 0) fetchDiscountPopup();
        };
        window.addEventListener("cart-updated", onCartUpdated);
        return () => window.removeEventListener("cart-updated", onCartUpdated);
    }, [cart?.items_count, fetchDiscountPopup]);

    // ── Reset "already seen" ───────────────────────────────────────────
    useEffect(() => {
        if (!cart?.items_count) hasSeenRef.current = null;            // cart emptied
    }, [cart?.items_count]);

    useEffect(() => {
        if (!isGiftPathname(pathname)) hasSeenRef.current = null;     // left the cart / checkout pages
    }, [pathname]);

    useEffect(() => {
        // qualified for MORE gifts (e.g. 4 → 5 items): allow the popup again
        if (maxGifts > prevMaxGiftsRef.current || availableGifts.length > prevAvailableCountRef.current) {
            hasSeenRef.current = null;
        }
        prevMaxGiftsRef.current = maxGifts;
        prevAvailableCountRef.current = availableGifts.length;
    }, [maxGifts, availableGifts.length]);

    // ── Auto-open on the cart page and again on the checkout page ──────
    // (a customer who skipped the gifts in the cart is offered them once more at checkout)
    useEffect(() => {
        if (
            isGiftPathname(pathname) &&
            (cart?.items_count || 0) > 0 &&
            availableGifts.length > 0 &&
            autoOpenPopup &&          // Magento says the cart qualifies
            !isAllGiftsSelected &&    // the customer hasn't taken all the free units yet
            hasSeenRef.current !== pathname &&  // not already shown on this page
            !isGiftModalOpen
        ) {
            const timer = setTimeout(() => {
                setIsGiftModalOpen(true);
                hasSeenRef.current = pathname;
            }, 300);
            return () => clearTimeout(timer);
        }
    }, [pathname, cart?.items_count, availableGifts, autoOpenPopup, isAllGiftsSelected, isGiftModalOpen]);

    // ── Manual open (button) ───────────────────────────────────────────
    const openGiftModal = useCallback(async () => {
        await fetchDiscountPopupAndReturn();
        setIsGiftModalOpen(true);
    }, [fetchDiscountPopupAndReturn]);

    // ── Add the selected gifts to the cart ─────────────────────────────
    const handleSelectGifts = async (selections: Record<string, number>) => {
        const selected = Object.entries(selections).filter(([, qty]) => qty > 0);
        if (selected.length === 0) {
            setIsGiftModalOpen(false);
            return;
        }

        const token = await getAuthToken();
        if (!token) {
            toast.error(t("gift.loginRequired"));
            return;
        }

        const items = selected
            .map(([id, qty]) => {
                const gift = availableGifts.find((g) => g.id === id);
                return gift ? { sku: gift.sku, rule_id: gift.rule_id, qty } : null;
            })
            .filter(Boolean);

        const toastId = toast.loading(t("gift.adding"));
        try {
            const res = await fetch("/api/kleverapi/cart/promo-items/add", {
                method: "POST",
                headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json", "x-locale": getClientLang() },
                body: JSON.stringify({ items }),
            });
            const data = await res.json().catch(() => ({}));

            if (!res.ok) {
                toast.error(data.message || t("gift.failed"), { id: toastId });
                return;
            }

            const names = selected
                .map(([id]) => availableGifts.find((g) => g.id === id)?.name)
                .filter(Boolean) as string[];
            toast.success(
                names.length > 1
                    ? t("gift.addedMany").replace("{names}", names.join(", "))
                    : t("gift.addedOne").replace("{name}", names[0] || ""),
                { id: toastId },
            );

            setSavedSelections({});
            setIsGiftModalOpen(false);
            await refetchCart();
            window.dispatchEvent(new Event("cart-updated"));
        } catch {
            toast.error(t("gift.failed"), { id: toastId });
        }
    };

    const remaining = Math.max(0, maxGifts - totalSelectedGifts);

    return (
        <GiftContext.Provider
            value={{
                isGiftModalOpen,
                setIsGiftModalOpen,
                openGiftModal,
                availableGifts,
                hasGifts,
                isAllGiftsSelected,
                remainingGifts: remaining,
                fetchDiscountPopup,
                promoRuleName,
            }}
        >
            {children}

            {isGiftModalOpen && availableGifts.length > 0 && (
                <GiftModal
                    isOpen={isGiftModalOpen}
                    onClose={() => setIsGiftModalOpen(false)}
                    onSelectGifts={handleSelectGifts}
                    maxGifts={maxGifts}
                    availableGifts={availableGifts}
                    initialSelections={savedSelections}
                    onSelectionsChange={setSavedSelections}
                    ruleName={promoRuleName}
                    remaining={remaining}
                />
            )}
        </GiftContext.Provider>
    );
}

export function useGift() {
    const ctx = useContext(GiftContext);
    if (!ctx) throw new Error("useGift must be used within a GiftProvider");
    return ctx;
}
