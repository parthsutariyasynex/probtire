"use client";

import { useEffect, useState } from "react";
import { getAuthToken, getClientLocale } from "@/lib/api/api-client";
import { getClientStoreCode } from "@/lib/store/client-store";

// Magento's account menu links for the selected website + language: { [Magento item code]: url },
// e.g. my_orders → "/en/sales/order/history". The URLs come from Magento (kleverAccountSidebar via
// /api/kleverapi/account-sidebar) — no URL is written in the app. One request per store view.

type Links = Record<string, string>;
const cache = new Map<string, Promise<Links>>();

function load(): Promise<Links> {
    const key = `${getClientLocale()}|${getClientStoreCode()}`;
    let p = cache.get(key);
    if (!p) {
        p = (async () => {
            const token = await getAuthToken();
            const res = await fetch("/api/kleverapi/account-sidebar", {
                headers: { ...(token ? { Authorization: `Bearer ${token}` } : {}), "x-locale": getClientLocale() },
                cache: "no-store",
            });
            const data = res.ok ? await res.json() : null;
            const links: Links = {};
            for (const item of Array.isArray(data?.items) ? data.items : []) {
                if (item?.code && typeof item.url === "string" && item.url && item.url !== "#") links[item.code] = item.url;
            }
            return links;
        })().catch(() => ({}));
        p.then((l) => { if (Object.keys(l).length === 0) cache.delete(key); });
        cache.set(key, p);
    }
    return p;
}

/** Magento's account links (empty until loaded). */
export function useMagentoAccountLinks(): Links {
    const [links, setLinks] = useState<Links>({});
    useEffect(() => {
        let alive = true;
        load().then((l) => { if (alive) setLinks(l); });
        return () => { alive = false; };
    }, []);
    return links;
}
