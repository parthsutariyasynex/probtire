"use client";
import { useEffect, useSyncExternalStore } from "react";
import useSWR, { mutate } from "swr";
import { useSession } from "next-auth/react";

// Klever_Quotation client helpers. The server route runs the call as the logged-in customer on
// the current website (Store header) — Magento refuses it on websites without Quotation.
export type QuoteMessage = { type: "success" | "error" | "warning" | "notice"; text: string };

export async function quoteCall<T = any>(op: string, body: Record<string, unknown> = {}): Promise<T> {
    const res = await fetch(`/api/kleverapi/quotation/${op}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
    });
    const json = await res.json().catch(() => null);
    if (!res.ok) throw Object.assign(new Error(json?.message || "Request failed"), { status: res.status });
    return json as T;
}

const CAN_KEY = "quote:can-request";
const CART_KEY = "quote:cart";

/** Re-read the header count after any quote change. */
export const refreshQuote = () => { mutate(CART_KEY); };

/** True only on Al-Talayi / Roya for a Master Company / Company Sub Account. */
export function useCanRequestQuote(): boolean {
    const { status } = useSession();
    const { data } = useSWR(status === "authenticated" ? CAN_KEY : null,
        () => quoteCall<boolean>("can-request").catch(() => false),
        { revalidateOnFocus: false, dedupingInterval: 60_000 });
    return data === true;
}

export function useQuoteCart() {
    const can = useCanRequestQuote();
    const { data, isLoading } = useSWR(can ? CART_KEY : null, () => quoteCall<any>("cart"), { revalidateOnFocus: false });
    // Remember whether the quote is empty, so a reload shows the matching skeleton (items / empty).
    useEffect(() => { if (data) setQuoteCountHint(data.items_count ?? 0); }, [data]);
    return { can, cart: data ?? null, isLoading, count: data?.items_count ?? 0 };
}

// ── Last known quote size (sessionStorage) — only used to pick the right skeleton while loading.
const HINT_KEY = "quote:count";
export function setQuoteCountHint(n: number) {
    try { sessionStorage.setItem(HINT_KEY, String(n)); } catch { /* private mode */ }
}
/** "empty" when the last loaded quote had no items, else "items" (also the server / first render value). */
export function useQuoteSkeletonKind(): "items" | "empty" {
    return useSyncExternalStore(
        () => () => {},
        () => { try { return sessionStorage.getItem(HINT_KEY) === "0" ? "empty" : "items"; } catch { return "items"; } },
        () => "items" as const,
    );
}
