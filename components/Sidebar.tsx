// "use client";

// import Link from "next/link";
// import { usePathname } from "next/navigation";
// import { signOut } from "next-auth/react";
// import { useState, useEffect } from "react";
// import { useTranslation } from "@/hooks/useTranslation";
// import { useLocalePath } from "@/hooks/useLocalePath";
// import { api } from "@/lib/api/api-client";
// import { Loader2 } from "lucide-react";

// /**
//  * Dynamic Sidebar component for the My Account section.
//  * Fetches and renders menu items directly from the Magento API via a proxy route.
//  */
// interface SidebarItem {
//     label: string;
//     url: string;
//     code: string;
//     is_visible: boolean;
//     sort_order: number;
// }

// interface SidebarResponse {
//     user_type: string;
//     items: SidebarItem[];
// }

// const Sidebar = () => {
//     const pathname = usePathname();
//     const { t } = useTranslation();
//     const lp = useLocalePath();
//     const [sidebarData, setSidebarData] = useState<SidebarResponse | null>(null);
//     const [loading, setLoading] = useState(true);
//     const [error, setError] = useState<string | null>(null);

//     useEffect(() => {
//         let isMounted = true;
//         const fetchSidebar = async () => {
//             try {
//                 setLoading(true);
//                 // Call our local API proxy route which interacts with Magento
//                 const data = await api.get("/kleverapi/account-sidebar");
//                 if (isMounted) {
//                     setSidebarData(data);
//                     setError(null);
//                 }
//             } catch (err: any) {
//                 console.error("[Sidebar] Fetch error:", err);
//                 if (isMounted) {
//                     setError(err.message || "Failed to load sidebar");
//                 }
//             } finally {
//                 if (isMounted) {
//                     setLoading(false);
//                 }
//             }
//         };

//         fetchSidebar();
//         return () => { isMounted = false; };
//     }, []);

//     // Graceful loading state
//     if (loading) {
//         return (
//             <aside className="w-full lg:w-64 flex-shrink-0 bg-surface-muted border-b lg:border-b-0 ltr:lg:border-r rtl:lg:border-l border-subtle z-30 sticky top-[64px] sm:top-[72px] lg:top-[108px] h-auto lg:h-[calc(100vh-108px)] flex flex-col items-center justify-center p-10">
//                 <Loader2 className="w-6 h-6 animate-spin text-brand-yellow mb-2" />
//                 <span className="text-caption text-gray-400 font-bold uppercase tracking-widest">{t("common.loading") || "Loading..."}</span>
//             </aside>
//         );
//     }

//     // Graceful error state/fallback
//     if (error || !sidebarData || !sidebarData.items || sidebarData.items.length === 0) {
//         return (
//             <aside className="w-full lg:w-64 flex-shrink-0 bg-surface-muted border-b lg:border-b-0 ltr:lg:border-r rtl:lg:border-l border-subtle z-30 sticky top-[64px] sm:top-[72px] lg:top-[108px] h-auto lg:h-[calc(100vh-108px)] p-4">
//                 <p className="text-body-sm text-gray-500 italic text-center py-10">
//                     {t("sidebar.error") || "Account menu currently unavailable."}
//                 </p>
//             </aside>
//         );
//     }

//     // Process and sort items based on API response
//     const visibleItems = sidebarData.items
//         .filter(item => item.is_visible)
//         .sort((a, b) => (a.sort_order || 0) - (b.sort_order || 0));

//     return (
//         <aside className="w-full lg:w-64 flex-shrink-0 bg-surface-muted border-b lg:border-b-0 ltr:lg:border-r rtl:lg:border-l border-subtle z-30 sticky top-[64px] sm:top-[72px] lg:top-[108px] h-auto lg:h-[calc(100vh-108px)] overflow-x-auto lg:overflow-x-hidden lg:overflow-y-auto custom-scrollbar shadow-sm lg:shadow-none">
//             <nav className="p-0 lg:p-4">
//                 <ul className="flex flex-row lg:flex-col space-y-0 lg:space-y-1">
//                     {visibleItems.map((item) => {
//                         // Handle absolute URLs from Magento: convert to relative paths
//                         let href = item.url || "#";
//                         try {
//                             if (href.startsWith("http")) {
//                                 const urlObj = new URL(href);
//                                 href = urlObj.pathname + urlObj.search;
//                             }
//                         } catch (e) {
//                             console.error("[Sidebar] URL parsing error:", e);
//                         }

//                         // Logout logic is triggered by identifying the code (no hardcoded links)
//                         const isSignOut = item.code === "sign_out" || item.code === "logout" || item.code === "customer_logout";

//                         // Dynamic active state detection
//                         const isActive = !isSignOut && (pathname === href || (href !== "/" && pathname.startsWith(href)));

//                         if (isSignOut) {
//                             return (
//                                 <li key={item.code} className="flex-shrink-0">
//                                     <button
//                                         onClick={() => signOut({ callbackUrl: `${window.location.origin}${lp("/customer/account/login")}` })}
//                                         className="block w-full ltr:text-left rtl:text-right py-3 px-6 md:px-4 text-gray-600 hover:text-black hover:bg-gray-100 transition-all duration-200 border-b-[3px] md:border-b-0 ltr:md:border-l-4 rtl:md:border-r-4 border-transparent whitespace-nowrap font-medium text-body md:text-body-lg"
//                                     >
//                                         {item.label}
//                                     </button>
//                                 </li>
//                             );
//                         }

//                         return (
//                             <li key={item.code} className="flex-shrink-0">
//                                 <Link
//                                     href={href}
//                                     className={`block py-3 px-6 md:px-4 transition-all duration-200 whitespace-nowrap ltr:text-left rtl:text-right text-body md:text-body-lg ${isActive
//                                         ? "font-bold text-black border-b-[3px] md:border-b-0 ltr:md:border-l-4 rtl:md:border-r-4 border-brand-yellow bg-white shadow-sm"
//                                         : "text-gray-600 hover:text-black hover:bg-gray-100 border-b-[3px] md:border-b-0 ltr:md:border-l-4 rtl:md:border-r-4 border-transparent"
//                                         }`}
//                                 >
//                                     {item.label}
//                                 </Link>
//                             </li>
//                         );
//                     })}
//                 </ul>
//             </nav>
//         </aside>
//     );
// };

// export default Sidebar;
"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut } from "next-auth/react";
import { useState, useEffect, useRef } from "react";
import { ChevronDown } from "lucide-react";
import { useTranslation } from "@/hooks/useTranslation";
import { useLocalePath } from "@/hooks/useLocalePath";
import { useQuotationAccess } from "@/hooks/useQuote";
import { stripLocaleFromPath, useStoreCode } from "@/lib/i18n/client";
import { api } from "@/lib/api/api-client";
import { SidebarSkeleton } from "@/components/skeletons";

/**
 * Dynamic Sidebar component for the My Account section.
 * Fetches and renders menu items directly from the Magento API via a proxy route.
 */
interface SidebarItem {
    label: string;
    url: string;
    code: string;
    is_visible: boolean;
    sort_order: number;
}

interface SidebarResponse {
    user_type: string;
    items: SidebarItem[];
}

// Maps each account-sidebar item (by stable `code`) to its real Next.js route. The backend
// `url` is a Magento path that doesn't match the Next routes, and there's no backend source for
// this mapping (the Next routes are frontend-defined) — so it lives here.
//   href  = the friendly route the sidebar link should point to
//   match = every path (incl. Magento-style aliases + sub-pages) that should highlight the item
// Paths that mark an item active (locale-less). Links themselves are Magento's own URLs from its account menu.
const SIDEBAR_ROUTES: Record<string, { match: string[] }> = {
    my_account: { match: ["/customer/account"] },
    my_quotations: { match: ["/kleverquote/quote/history", "/kleverquote/quote/view"] },
    my_statement: { match: ["/customer/statement", "/mystatement"] },
    manage_subaccounts: { match: ["/customer/subaccounts/manage", "/subaccounts/manage", "/subaccount/my-account"] },
    my_orders: { match: ["/my-orders", "/sales/order/history", "/sales/order/view"] },
    my_order_attachments: { match: ["/customer/order-attachments", "/orderupload/upload/view"] },
    favourite_products: { match: ["/wishlist"] },
    address_book: { match: ["/customer/address-book", "/customer/address", "/address-book"] },
    dashboard: { match: ["/customer/dashboard", "/customertarget/customer/dashboard"] },
    customer_target: { match: ["/customertarget/customer/index"] },
    my_forecast: { match: ["/customer/forecast", "/orderupload/upload/viewforcast"] },
    notifications: { match: ["/customer/notifications", "/usernotifications"] },
};

// Sales person pages that Magento's account menu has but the sidebar API doesn't return —
// in Magento's order, right after "My Account":
//   Sales Visit      (Klever_SalesManagement, /salesvisit/visit/index/)
//   Customer Stocks  (Klever_CustomerReport,  /customerstock/stock/index/)
// Items are matched by code/url pattern, so if Magento ever returns them they map to the
// Next routes instead of being added twice.
const SALES_PERSON_PAGES = [
    {
        code: "sales_visit",
        label: "Sales Visit",
        route: { href: "/salesvisit/visit/index", match: ["/salesvisit", "/customer/sales-visit"] },
        test: /sales[\s_-]?management|sales[\s_/-]?visit/,
    },
    {
        code: "customer_stocks",
        label: "Customer Stocks",
        route: { href: "/customer/customer-stocks", match: ["/customer/customer-stocks", "/customerstock"] },
        test: /customer[\s_/-]?stock|customer[\s_-]?report/,
    },
];
function salesPersonPage(item: { code?: string; url?: string }) {
    const key = `${item.code || ""} ${item.url || ""}`.toLowerCase();
    return SALES_PERSON_PAGES.find((p) => p.test.test(key)) ?? null;
}
const routeFor = (item: { code: string; url?: string }) => SIDEBAR_ROUTES[item.code] ?? salesPersonPage(item)?.route ?? null;

// Strip the leading store-code segment (/roya_en, /en …) + trailing slash for route comparison.
const stripLocale = (p: string, store?: string): string => (stripLocaleFromPath(p, store).replace(/\/$/, "") || "/");

// Maps API item code → local translation key so labels render in the active locale
// regardless of whether Magento has store-view translations configured.
const SIDEBAR_LABEL_KEYS: Record<string, string> = {
    my_account: "sidebar.myAccount",
    my_quotations: "sidebar.myQuotations",
    my_statement: "sidebar.myStatement",
    manage_subaccounts: "sidebar.manageAccounts",
    my_orders: "sidebar.myOrders",
    my_order_attachments: "sidebar.myOrderAttachments",
    favourite_products: "sidebar.favoriteProducts",
    address_book: "sidebar.addressBook",
    dashboard: "sidebar.dashboard",
    customer_target: "sidebar.target",
    my_forecast: "sidebar.myForecast",
    notifications: "sidebar.notifications",
    sign_out: "nav.signOut",
    logout: "nav.signOut",
    customer_logout: "nav.signOut",
};

type MenuEntry = { key: string; label: string; href?: string; active: boolean; signOut?: boolean };

// Below lg: the account menu is one dropdown (current page shown) instead of a sideways-scrolling strip.
function MobileAccountMenu({ entries, onSignOut }: { entries: MenuEntry[]; onSignOut: () => void }) {
    const [open, setOpen] = useState(false);
    const wrap = useRef<HTMLDivElement>(null);
    useEffect(() => {
        if (!open) return;
        const onDown = (e: MouseEvent) => { if (wrap.current && !wrap.current.contains(e.target as Node)) setOpen(false); };
        const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
        document.addEventListener("mousedown", onDown);
        document.addEventListener("keydown", onKey);
        return () => { document.removeEventListener("mousedown", onDown); document.removeEventListener("keydown", onKey); };
    }, [open]);
    const current = entries.find((e) => e.active) ?? entries[0];
    return (
        <div ref={wrap} className="md:hidden relative p-3 bg-surface-muted">
            <button
                type="button"
                aria-haspopup="listbox"
                aria-expanded={open}
                onClick={() => setOpen((o) => !o)}
                className="w-full flex items-center justify-between gap-3 bg-white border border-gray-200 rounded-md px-4 py-3 text-body-sm font-semibold uppercase text-black cursor-pointer"
            >
                <span className="truncate">{current?.label}</span>
                <ChevronDown size={18} className={`flex-shrink-0 transition-transform ${open ? "rotate-180" : ""}`} />
            </button>
            {open && (
                <ul role="listbox" className="absolute z-40 left-3 right-3 top-full -mt-1 bg-white border border-gray-200 rounded-md shadow-lg max-h-[70vh] overflow-y-auto py-1">
                    {entries.map((e) => (
                        <li key={e.key} role="option" aria-selected={e.active}>
                            {e.signOut ? (
                                <button
                                    type="button"
                                    onClick={() => { setOpen(false); onSignOut(); }}
                                    className="block w-full ltr:text-left rtl:text-right px-4 py-3 text-body-sm font-semibold uppercase text-black/70 hover:bg-gray-50 cursor-pointer border-t border-gray-100"
                                >
                                    {e.label}
                                </button>
                            ) : (
                                <Link
                                    href={e.href || "#"}
                                    onClick={() => setOpen(false)}
                                    className={`block px-4 py-3 text-body-sm font-semibold uppercase ltr:text-left rtl:text-right ltr:border-l-4 rtl:border-r-4 ${e.active ? "text-black border-brand-yellow bg-gray-50" : "text-black/70 border-transparent hover:bg-gray-50 hover:text-black"}`}
                                >
                                    {e.label}
                                </Link>
                            )}
                        </li>
                    ))}
                </ul>
            )}
        </div>
    );
}

const Sidebar = ({ token, hideCodes }: { token?: string; hideCodes?: string[] } = {}) => {
    const pathname = usePathname();
    const { t, locale } = useTranslation();
    const lp = useLocalePath();
    const storeCode = useStoreCode();
    const canQuote = useQuotationAccess();
    const [sidebarData, setSidebarData] = useState<SidebarResponse | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        let isMounted = true;
        const fetchSidebar = async () => {
            try {
                setLoading(true);
                // Call our local API proxy route which interacts with Magento
                // `token`: the menu of the account the Sales Person is "logged in as" (not the Sales Person's own)
                const data = token
                    ? await (await fetch("/api/kleverapi/account-sidebar", { headers: { Authorization: `Bearer ${token}`, "x-locale": locale }, cache: "no-store" })).json()
                    : await api.get("/kleverapi/account-sidebar");
                if (hideCodes?.length && Array.isArray(data?.items)) data.items = data.items.filter((i: any) => !hideCodes.includes(i.code));
                if (isMounted) {
                    setSidebarData(data);
                    setError(null);
                }
            } catch (err: any) {
                console.error("[Sidebar] Fetch error:", err);
                if (isMounted) {
                    setError(err.message || "Failed to load sidebar");
                }
            } finally {
                if (isMounted) {
                    setLoading(false);
                }
            }
        };

        fetchSidebar();
        return () => { isMounted = false; };
    }, [locale, token, hideCodes?.join(",")]);

    // Graceful loading state
    if (loading) {
        return <SidebarSkeleton />;
    }

    // Graceful error state/fallback
    if (error || !sidebarData || !sidebarData.items || sidebarData.items.length === 0) {
        return (
            <aside className="w-full lg:w-64 flex-shrink-0 bg-surface-muted border-b lg:border-b-0 ltr:lg:border-r rtl:lg:border-l border-subtle z-30 sticky top-[64px] sm:top-[72px] lg:top-[108px] h-auto lg:h-[calc(100vh-108px)] p-4">
                <p className="text-body-sm text-gray-500 italic text-center py-10">
                    {t("sidebar.error") || "Account menu currently unavailable."}
                </p>
            </aside>
        );
    }

    // Multi Company and Company Sub Account must not see Manage Accounts.
    // All other roles (including Sales Person) trust the backend is_visible flag.
    const isSubAccount = sidebarData.user_type === "Company Sub Account";
    const isMultiCompany = sidebarData.user_type === "Multiple Company User";
    const restrictedRole = isSubAccount || isMultiCompany;
    // Sales Person: Manage Accounts follows Magento's is_visible flag, exactly like Magento's menu.
    const isSalesPerson = sidebarData.user_type === "Sales Person";

    // Sales Person: add Magento's "Sales Visit" + "Customer Stocks" right after "My Account"
    // when the sidebar API doesn't return them.
    // Supervisor (customer User Type): sees the Sales Visit list of the supervised sales persons only.
    const isSupervisor = /supervisor/i.test(String(sidebarData.user_type || ""));
    let menuItems = sidebarData.items;
    if (isSalesPerson || isSupervisor) {
        const myAccount = menuItems.find((item) => item.code === "my_account");
        const base = myAccount ? Number(myAccount.sort_order) || 0 : -1;
        const missing = SALES_PERSON_PAGES
            .filter((p) => isSalesPerson || p.code === "sales_visit")
            .filter((p) => !menuItems.some((item) => salesPersonPage(item)?.code === p.code));
        menuItems = [
            ...menuItems,
            ...missing.map((p) => ({
                code: p.code,
                label: p.label,
                url: p.route.href,
                is_visible: true,
                sort_order: base + 0.1 * (SALES_PERSON_PAGES.indexOf(p) + 1),
            })),
        ];
    }

    // Sales Person order on Magento: My Account, My Quotations, Sales Visit, Customer Stocks, Manage Accounts …
    // (the quotations item is placed right after My Account, before the sales pages).
    if (isSalesPerson) {
        const myAccount = menuItems.find((item) => item.code === "my_account");
        const base = myAccount ? Number(myAccount.sort_order) || 0 : -1;
        menuItems = menuItems.map((item) => (item.code === "my_quotations" ? { ...item, sort_order: base + 0.05 } : item));
    }

    // Quotation websites (Al-Talayi / Roya), customers only: "My Quotations" right after "My Account".
    if (canQuote && !menuItems.some((i) => i.code === "my_quotations")) {
        const myAccount = menuItems.find((item) => item.code === "my_account");
        menuItems = [...menuItems, {
            code: "my_quotations",
            label: t("sidebar.myQuotations"),
            url: lp("/kleverquote/quote/history"),
            is_visible: true,
            sort_order: (myAccount ? Number(myAccount.sort_order) || 0 : -1) + 0.05,
        }];
    }

    const visibleItems = menuItems
        .filter(item => {
            // Product Manager: only My Account, My Quotations and Sign Out (as on Magento).
            if (sidebarData.user_type === "Product Manager") return ["my_account", "my_quotations", "sign_out", "logout", "customer_logout"].includes(item.code);
            if (item.code === "manage_subaccounts") return (isSalesPerson || isSupervisor || sidebarData.user_type === "Credit Manager") ? item.is_visible : !restrictedRole;
            return item.is_visible;
        })
        .sort((a, b) => (a.sort_order || 0) - (b.sort_order || 0));

    // Determine the active item by matching the current (locale-stripped) path against each
    // item's mapped route list — exact match wins, else the longest prefix match (so overlapping
    // paths like /customer/address vs /customer/address-book don't both light up).
    const normalizedPathname = stripLocale(pathname, storeCode);
    let activeCode = "";
    let bestMatchLength = -1;

    visibleItems.forEach((item) => {
        const isSignOut = item.code === "sign_out" || item.code === "logout" || item.code === "customer_logout";
        if (isSignOut) return;

        // Mapped routes for this item, falling back to the backend Magento path if unmapped.
        let routes = routeFor(item)?.match;
        if (!routes) {
            let pathOnly = item.url || "#";
            try { pathOnly = pathOnly.startsWith("http") ? new URL(pathOnly).pathname : pathOnly.split("?")[0].split("#")[0]; } catch { }
            routes = [stripLocale(pathOnly, storeCode)];
        }

        for (const r of routes) {
            const nr = r.replace(/\/$/, "");
            if (normalizedPathname === nr) {
                activeCode = item.code;
                bestMatchLength = 9999;
            } else if (nr && nr !== "/" && normalizedPathname.startsWith(nr + "/") && bestMatchLength < 9999) {
                if (nr.length > bestMatchLength) {
                    activeCode = item.code;
                    bestMatchLength = nr.length;
                }
            }
        }
    });

    const hrefOf = (url?: string): string => {
        let href: string = url || "#";
        try { if (href.startsWith("http")) { const u = new URL(href); href = u.pathname + u.search; } } catch { }
        return href;
    };
    const isSignOutCode = (c: string) => c === "sign_out" || c === "logout" || c === "customer_logout";
    const mobileEntries: MenuEntry[] = visibleItems.map((item) => ({
        key: item.code,
        label: t(SIDEBAR_LABEL_KEYS[item.code] ?? "") || item.label,
        href: hrefOf(item.url),
        active: item.code === activeCode,
        signOut: isSignOutCode(item.code),
    }));

    return (
        <aside className="w-full md:w-56 xl:w-64 flex-shrink-0 bg-surface-muted border-b md:border-b-0 ltr:md:border-r rtl:md:border-l border-gray-200 z-30 md:sticky md:top-[72px] lg:top-[108px] h-auto md:h-[calc(100vh-72px)] lg:h-[calc(100vh-108px)] md:overflow-x-hidden md:overflow-y-auto custom-scrollbar">
            <MobileAccountMenu entries={mobileEntries} onSignOut={() => signOut({ callbackUrl: `${window.location.origin}${lp("/customer/account/login")}` })} />
            <nav className="hidden md:block md:p-4">
                <ul className="flex flex-col space-y-1 bg-[#f5f5f5]">
                    {visibleItems.map((item) => {
                        // Magento's own URL for this account link (same as the Magento site, store code included).
                        let href: string = item.url || "#";
                        {
                            try {
                                if (href.startsWith("http")) {
                                    const urlObj = new URL(href);
                                    href = urlObj.pathname + urlObj.search;
                                }
                            } catch (e) {
                                console.error("[Sidebar] URL parsing error:", e);
                            }
                        }

                        // Logout logic is triggered by identifying the code (no hardcoded links)
                        const isSignOut = item.code === "sign_out" || item.code === "logout" || item.code === "customer_logout";

                        // Use pre-calculated active state
                        const isActive = item.code === activeCode;

                        if (isSignOut) {
                            return (
                                <li key={item.code} className="flex-shrink-0">
                                    <button
                                        onClick={() => signOut({ callbackUrl: `${window.location.origin}${lp("/customer/account/login")}` })}
                                        className="block w-full ltr:text-left rtl:text-right py-3 px-6 md:px-4 text-black/70 hover:text-black hover:bg-gray-100 transition-all duration-200 border-b-[3px] md:border-b-0 ltr:md:border-l-4 rtl:md:border-r-4 border-transparent whitespace-nowrap font-bold uppercase text-body-sm"
                                    >
                                        {t(SIDEBAR_LABEL_KEYS[item.code] ?? "") || item.label}
                                    </button>
                                </li>
                            );
                        }

                        return (
                            <li key={item.code} className="flex-shrink-0">
                                <Link
                                    href={href}
                                    className={`block py-3 px-6 md:px-4 transition-all duration-200 md:whitespace-normal md:break-words ltr:text-left rtl:text-right font-semibold uppercase text-body-sm ${isActive
                                        ? "text-black border-b-[3px] md:border-b-0 ltr:md:border-l-4 rtl:md:border-r-4 border-brand-yellow"
                                        : "text-black/70 hover:text-black hover:bg-gray-100 border-b-[3px] md:border-b-0 ltr:md:border-l-4 rtl:md:border-r-4 border-transparent"
                                        }`}
                                >
                                    {t(SIDEBAR_LABEL_KEYS[item.code] ?? "") || item.label}
                                </Link>
                            </li>
                        );
                    })}
                </ul>
            </nav>
        </aside>
    );
};

export default Sidebar;
