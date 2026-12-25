// "use client";

// import Link from "next/link";
// import { useSession, signOut } from "next-auth/react";
// import { usePathname } from "next/navigation";
// import { useSelector, useDispatch } from "react-redux";
// import { RootState } from "@/store/store";
// import { useState, useRef, useEffect } from "react";
// import {
//   ShoppingCart,
//   UserCircle,
//   Bell,
//   Menu,
//   X,
//   LogOut,
//   Search,
// } from "lucide-react";

// import CartDrawer from "./CartDrawer";
// import NotificationDrawer from "./NotificationDrawer";
// import SearchPopup from "./SearchPopup";

// import { useCart } from "@/modules/cart/hooks/useCart";
// import { useNotifications } from "@/modules/notifications/hooks/useNotifications";
// import { fetchCustomerInfo } from "@/store/actions/customerActions";
// import LanguageSwitcher from "@/components/LanguageSwitcher";
// import { useTranslation } from "@/hooks/useTranslation";
// import { useLocale } from "@/lib/i18n/client";
// import { useLocalePath } from "@/hooks/useLocalePath";

// interface NavLink {
//   label: string;
//   href: string;
//   code?: string;
// }

// export default function Navbar() {
//   const { data: session, status } = useSession();
//   const pathname = usePathname();
//   const { t, isRtl } = useTranslation();
//   const locale = useLocale();
//   const lp = useLocalePath();
//   const isAuthenticated = status === "authenticated";
//   const { cart, refetchCart } = useCart();
//   const [navLinks, setNavLinks] = useState<NavLink[]>([]);
//   const [navLoading, setNavLoading] = useState(true);

//   const { data: customerData } = useSelector((state: RootState) => state.customer);
//   const dispatch = useDispatch();

//   const isLoadingName = isAuthenticated && !customerData;
//   const displayUser = isLoadingName
//     ? ""
//     : (customerData as any)?.firstname
//       ? `${(customerData as any).firstname} ${(customerData as any).lastname || ""}`.trim()
//       : session?.user?.name || session?.user?.email;


//   const [isProfileOpen, setIsProfileOpen] = useState(false);
//   const [isMenuOpen, setIsMenuOpen] = useState(false);
//   const [isCartOpen, setIsCartOpen] = useState(false);
//   const [isNotificationOpen, setIsNotificationOpen] = useState(false);
//   const [isSearchOpen, setIsSearchOpen] = useState(false);

//   const [subAccountName, setSubAccountName] = useState<string | null>(null);
//   const [isSubAccount, setIsSubAccount] = useState(false);
//   const [isScrolled, setIsScrolled] = useState(false);
//   const { unreadCount, fetchNotifications: pullNotifications } = useNotifications();
//   const dropdownRef = useRef<HTMLDivElement>(null);

//   const cartCount = cart?.items_count || 0;

//   const handleLogout = async () => {
//     localStorage.removeItem("token");
//     await signOut({ callbackUrl: `${window.location.origin}${lp("/customer/account/login")}` });
//   };

//   useEffect(() => {
//     if (typeof window !== "undefined") {
//       setSubAccountName(localStorage.getItem("subAccountName"));
//       setIsSubAccount(localStorage.getItem("isSubAccount") === "true");
//     }
//   }, [pathname]);

//   useEffect(() => {
//     if (isAuthenticated) {
//       pullNotifications();
//       if (!customerData) dispatch(fetchCustomerInfo() as any);
//     }
//   }, [isAuthenticated, pullNotifications, customerData, dispatch]);

//   // Refetch customer info when locale changes so name matches the language
//   useEffect(() => {
//     if (isAuthenticated && customerData) {
//       dispatch(fetchCustomerInfo() as any);
//     }
//   // eslint-disable-next-line react-hooks/exhaustive-deps
//   }, [locale]);

//   useEffect(() => {
//     const fn = () => pullNotifications();
//     window.addEventListener("notifications-updated", fn);
//     return () => window.removeEventListener("notifications-updated", fn);
//   }, [pullNotifications]);

//   useEffect(() => {
//     const fn = () => refetchCart();
//     window.addEventListener("cart-updated", fn);
//     return () => window.removeEventListener("cart-updated", fn);
//   }, [refetchCart]);

//   useEffect(() => {
//     const handleClickOutside = (e: MouseEvent) => {
//       if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node))
//         setIsProfileOpen(false);
//     };
//     document.addEventListener("mousedown", handleClickOutside);
//     return () => document.removeEventListener("mousedown", handleClickOutside);
//   }, []);

//   useEffect(() => {
//     const handleScroll = () => {
//       setIsScrolled(window.scrollY > 0);
//     };
//     window.addEventListener('scroll', handleScroll);
//     return () => window.removeEventListener('scroll', handleScroll);
//   }, []);

//   // Fetch dynamic menu from API (re-fetches when locale changes)
//   useEffect(() => {
//     const token = typeof window !== "undefined" ? localStorage.getItem("token") : null;
//     let cancelled = false;

//     const fetchMenu = async () => {
//       try {
//         setNavLoading(true);
//         const fetchLocale = window.location.pathname.startsWith("/ar") ? "ar" : "en";
//         const headers: Record<string, string> = {
//           "Content-Type": "application/json",
//           "x-locale": fetchLocale,
//         };

//         if (token) {
//           headers.Authorization = `Bearer ${token}`;
//         }

//         const res = await fetch("/api/kleverapi/menu", {
//           credentials: "same-origin",
//           headers,
//         });
//         if (cancelled) return;
//         if (!res.ok) throw new Error("Menu fetch failed");
//         const data = await res.json();
//         if (cancelled) return;

//         if (Array.isArray(data) && data.length > 0) {
//           setNavLinks(data.map((item: any) => ({
//             label: item.label,
//             href: item.href,
//             code: item.code,
//           })));
//         } else {
//           setNavLinks([]);
//         }
//       } catch {
//         setNavLinks([]);
//       } finally {
//         if (!cancelled) setNavLoading(false);
//       }
//     };

//     fetchMenu();
//     return () => { cancelled = true; };
//   }, [locale]);



"use client";

import Link from "next/link";
import { useSession } from "next-auth/react";
import { handleGlobalLogout } from "@/lib/auth/utils";
import LanguageSwitcher from "@/components/LanguageSwitcher";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useSelector, useDispatch } from "react-redux";
import { RootState } from "@/store/store";
import { useState, useRef, useEffect, useMemo } from "react";
import {
  ShoppingCart,
  UserCircle,
  Repeat,
  FileText,
  Bell,
  Menu,
  X,
  LogOut,
  Search,
  ChevronDown,
  ChevronRight,
} from "lucide-react";

import CartDrawer from "./CartDrawer";
import SwitchAccountDrawer from "@/components/SwitchAccountDrawer";
import NotificationDrawer from "./NotificationDrawer";
import SearchPopup from "./SearchPopup";
import { btAccountUrl } from "@/lib/site-login/btaccount-client";

import { useCart } from "@/modules/cart/hooks/useCart";
import { useNotifications } from "@/modules/notifications/hooks/useNotifications";
import { fetchCustomerInfo } from "@/store/actions/customerActions";

import { useTranslation } from "@/hooks/useTranslation";
import { useLocalePath } from "@/hooks/useLocalePath";
import { useQuoteCart } from "@/hooks/useQuote";
import { isValidLocale } from "@/lib/i18n/config";
import { toStoreCode, isAutoonoStore } from "@/lib/store/website";
import { getClientStoreConfig } from "@/lib/store/client-config";
import { setLocaleCookie, useStoreCode } from "@/lib/i18n/client";

interface NavLink {
  label: string;
  href: string;
  code?: string;
  magentoUrl?: string;
  categoryId?: string | null;
  children?: { label: string; href: string }[];
}

// Returns the menu item's href as-is — the middleware mirrors Magento's SEO URL
// structure in the browser and rewrites internally to the right Next.js page.
// Items already include Magento's store code (/roya_en/...) and `.html` for category URLs.
function resolveNavHref(item: NavLink): string {
  return item.href || "#";
}


export default function Navbar() {
  const { data: session, status } = useSession();
  const pathname = usePathname();
  const router = useRouter();
  const searchParams = useSearchParams();
  const { t, isRtl, locale } = useTranslation();
  const lp = useLocalePath();
  const { can: canQuote, count: quoteCount } = useQuoteCart();

  // Selected website's logo from Magento (kleverSiteLoginWebsites) — no logo when Magento has none.
  const [websiteLogo, setWebsiteLogo] = useState<{ src: string; alt: string } | null>(null);
  const [logoLoaded, setLogoLoaded] = useState(false);
  useEffect(() => {
    let cancelled = false;
    getClientStoreConfig(locale).then((cfg) => {
      if (cancelled) return;
      setWebsiteLogo(cfg?.website_logo ? { src: cfg.website_logo, alt: cfg.website_label || cfg.default_title || "" } : null);
      setLogoLoaded(true);
    });
    return () => { cancelled = true; };
  }, [locale]);

  // Store code = first segment of the URL (e.g. /roya_en/all-tyres), as resolved by the server.
  const currentStore = useStoreCode();

  // Strip the store-code prefix from a path for prefix-agnostic comparison.
  const stripPrefix = (path: string) => {
    const segs = (path || "").split("/").filter(Boolean);
    const first = segs[0] || "";
    if (isValidLocale(first) || first === currentStore) return "/" + segs.slice(1).join("/") || "/";
    return path || "/";
  };

  const isAuthenticated = status === "authenticated";
  const { cart, refetchCart } = useCart();
  const [navLinks, setNavLinks] = useState<NavLink[]>([]);
  const navLinksRef = useRef<NavLink[]>([]);
  const [navLoading, setNavLoading] = useState(true);
  const [storeDropOpen, setStoreDropOpen] = useState(false);
  const storeDropRef = useRef<HTMLDivElement>(null);

  // ── Autoono warehouses (Magento source permission) ──
  // On the Autoono website the "All Lubricants" menu item lists the warehouses (store views) the
  // customer may use: unrestricted customers see every warehouse, restricted ones only theirs.
  const [warehouses, setWarehouses] = useState<{ label: string; code: string }[]>([]);
  const isAutoonoSite = isAutoonoStore(currentStore);
  const authToken = (session as any)?.accessToken as string | undefined;
  useEffect(() => {
    if (!isAutoonoSite || !authToken) { setWarehouses([]); return; }
    let cancelled = false;
    const headers = { Authorization: `Bearer ${authToken}`, "x-locale": locale };
    (async () => {
      try {
        const [permRes, storesRes] = await Promise.all([
          fetch("/api/kleverapi/source-permission", { headers }),
          fetch("/api/kleverapi/source-permission/stores", { headers }),
        ]);
        const perm = permRes.ok ? await permRes.json() : null;
        const all: any[] = storesRes.ok ? await storesRes.json() : [];
        const permitted: any[] = Array.isArray(perm?.permitted_stores) ? perm.permitted_stores : [];
        const restricted = perm?.has_restrictions === true && permitted.length > 0;
        const source = restricted ? permitted : (all.length > 0 ? all : permitted);
        const lang = locale === "ar" ? "ar" : "en";
        const seen = new Set<string>();
        const list = source
          .filter((s) => (s?.is_active === true || s?.is_active === 1 || String(s?.is_active) === "1"))
          .filter((s) => { const c = String(s.store_code || ""); return c === lang || c.endsWith(`_${lang}`); })
          .filter((s) => { const c = String(s.store_code || ""); if (!c || seen.has(c)) return false; seen.add(c); return true; })
          .map((s) => ({ code: String(s.store_code), label: String(s.group_name || s.store_name || s.website_name || s.store_code) }));
        if (!cancelled) setWarehouses(list);
      } catch {
        if (!cancelled) setWarehouses([]);
      }
    })();
    return () => { cancelled = true; };
  }, [isAutoonoSite, authToken, locale]);

  // The menu as shown: on Autoono the lubricants item gets the warehouses as its dropdown.
  const navView: NavLink[] = useMemo(() => {
    if (!isAutoonoSite || warehouses.length === 0) return navLinks;
    return navLinks.map((item) => {
      const isLubricants = /lubricant/i.test(`${item.code || ""} ${item.label || ""} ${item.href || ""}`);
      if (!isLubricants || (item.children && item.children.length > 0)) return item;
      const category = stripPrefix(item.href || "/");
      return { ...item, children: warehouses.map((w) => ({ label: w.label, href: `/${w.code}${category === "/" ? "" : category}` })) };
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [navLinks, warehouses, isAutoonoSite, currentStore]);

  const cleanPath = stripPrefix(pathname);
  const activeNavItem = navLinks.find((item) => {
    const href = resolveNavHref(item);
    return pathname === href || pathname?.startsWith(href + "/");
  });
  const isTyresPage = activeNavItem?.code === "all_tyres" || activeNavItem?.code === "all-tyres" || activeNavItem?.label?.toLowerCase().includes("tyre");
  const isProductsListingPage = Boolean(
    (cleanPath === "/products" ||
     cleanPath === "/" ||
     (cleanPath.endsWith(".html") && !cleanPath.includes("about") && !cleanPath.includes("contact")) ||
     isTyresPage) &&
    !cleanPath.match(/^\/products\/.+/)
  );

  const { data: customerData } = useSelector((state: RootState) => state.customer);
  const dispatch = useDispatch();

  // Display name: prefer the loaded customer profile; otherwise fall back to the session
  // name/email, and finally a generic label. This must NOT depend on customerData being
  // present — /my-account can be WAF-blocked (customerData stays null), and the account
  // dropdown should still show for an authenticated user.
  const displayUser =
    (customerData as any)?.firstname
      ? `${(customerData as any).firstname} ${(customerData as any).lastname || ""}`.trim()
      : (session?.user?.name || session?.user?.email || "My Account");

  // utypid === 3 is shared by Sales Person AND Master Company — cannot use it alone for UI.
  // Kept only for the navbar menu cache key (both roles get the same Magento menu).
  const isSalesPerson = useMemo(() => {
    const token = (session as any)?.accessToken;
    if (!token) return false;
    try {
      const payload = JSON.parse(atob(token.split(".")[1]));
      return payload.utypid === 3;
    } catch { return false; }
  }, [(session as any)?.accessToken]);

  // Track website switching events to immediately refresh the menu
  const [storeVersion, setStoreVersion] = useState(0);
  useEffect(() => {
    const onWebsiteChange = () => setStoreVersion((v) => v + 1);
    window.addEventListener("website-changed", onWebsiteChange);
    return () => window.removeEventListener("website-changed", onWebsiteChange);
  }, []);

  // shouldHideCartActions: driven by account-sidebar user_type (the only reliable source).
  // "Sales Person" and "Multiple Company User" → hide Cart, Search, Notifications.
  // "Master Company" and "Sub Company" → always visible (even though utypid may also be 3).
  const [shouldHideCartActions, setShouldHideCartActions] = useState(false);
  // Product Manager / Credit Manager: no cart or notifications, but Search stays.
  const [isManagerRole, setIsManagerRole] = useState(false);
  useEffect(() => {
    const token = (session as any)?.accessToken as string | undefined;
    if (!token) { setShouldHideCartActions(false); setIsManagerRole(false); return; }
    if (typeof sessionStorage === "undefined") return;
    const ROLE_CACHE = "altalayi_user_type_v1";
    const TOKEN_CACHE = "altalayi_role_token_v1";
    if (sessionStorage.getItem(TOKEN_CACHE) === token) {
      const type = sessionStorage.getItem(ROLE_CACHE) || "Customer";
      setShouldHideCartActions(type === "Sales Person" || /supervisor/i.test(type) || type === "Multiple Company User" || type === "Product Manager" || type === "Credit Manager");
      setIsManagerRole(type === "Product Manager" || type === "Credit Manager");
      return;
    }
    fetch("/api/kleverapi/account-sidebar", {
      headers: { Authorization: `Bearer ${token}` },
    }).then(r => r.json()).then(data => {
      const type = data?.user_type || "Customer";
      if (type !== "Guest") {
        sessionStorage.setItem(ROLE_CACHE, type);
        sessionStorage.setItem(TOKEN_CACHE, token);
      }
      setShouldHideCartActions(type === "Sales Person" || /supervisor/i.test(type) || type === "Multiple Company User" || type === "Product Manager" || type === "Credit Manager");
      setIsManagerRole(type === "Product Manager" || type === "Credit Manager");
    }).catch(() => {});
  }, [(session as any)?.accessToken]);

  const showSearchIcon = Boolean(
    isAuthenticated && (!shouldHideCartActions || isManagerRole) && pathname !== "/login"
  );

  const [isProfileOpen, setIsProfileOpen] = useState(false);
  // "Switch accounts" opens the BTire Account page (/btaccount), where the website is chosen
  // (full navigation: /btaccount has no store code in its address).
  const goSwitchAccounts = () => { window.location.href = btAccountUrl(locale); };
  const [isSitesOpen, setIsSitesOpen] = useState(false);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  // Mobile menu: parent items that are expanded (by their href)
  const [openParents, setOpenParents] = useState<string[]>([]);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isNotificationOpen, setIsNotificationOpen] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);

  const [subAccountName, setSubAccountName] = useState<string | null>(null);
  const [isSubAccount, setIsSubAccount] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const { unreadCount, fetchNotifications: pullNotifications } = useNotifications();
  const dropdownRef = useRef<HTMLDivElement>(null);
  const logoutCalledRef = useRef(false);
  // Guards the one-time "on authenticated" initial fetch (notifications + customer info).
  // Without it, an unstable `pullNotifications` dep + a customer fetch that never resolves
  // (e.g. my-account blocked → customerData stays null) re-runs this effect every render,
  // hammering /my-account and /notifications. Reset on logout.
  const initialFetchRef = useRef(false);

  const cartCount = cart?.items_count || 0;

  const handleLogout = async () => {
    await handleGlobalLogout(lp("/customer/account/login"));
  };

  useEffect(() => {
    if (typeof window !== "undefined") {
      setSubAccountName(localStorage.getItem("subAccountName"));
      setIsSubAccount(localStorage.getItem("isSubAccount") === "true");
    }
  }, [pathname]);

  useEffect(() => {
    if (status === "authenticated") {
      const sess = session as any;
      if (sess?.error === "MagentoTokenExpired" && !logoutCalledRef.current) {
        logoutCalledRef.current = true;
        console.warn('[Navbar] MagentoTokenExpired detected — calling handleLogout');
        handleLogout();
      }
    }
    // Reset guard when session becomes valid again (fresh login)
    if (status !== "authenticated") {
      logoutCalledRef.current = false;
    }
  }, [status, session]);

  useEffect(() => {
    if (!isAuthenticated) {
      initialFetchRef.current = false; // reset so a fresh login fetches again
      return;
    }
    // Run the initial fetch ONCE per authenticated session. Prevents the render loop
    // where a failing customer fetch (my-account blocked) keeps `customerData` null and
    // re-triggers this effect → continuous /my-account + /notifications retries.
    if (initialFetchRef.current) return;
    initialFetchRef.current = true;
    pullNotifications();
    if (!customerData) dispatch(fetchCustomerInfo() as any);
  }, [isAuthenticated, pullNotifications, customerData, dispatch]);

  useEffect(() => {
    const fn = () => pullNotifications();
    window.addEventListener("notifications-updated", fn);
    return () => window.removeEventListener("notifications-updated", fn);
  }, [pullNotifications]);

  useEffect(() => {
    const fn = () => refetchCart();
    window.addEventListener("cart-updated", fn);
    return () => window.removeEventListener("cart-updated", fn);
  }, [refetchCart]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node))
        setIsProfileOpen(false);
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (storeDropRef.current && !storeDropRef.current.contains(e.target as Node))
        setStoreDropOpen(false);
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Mobile menu: Esc closes it, and the page behind does not scroll while it is open.
  useEffect(() => {
    if (!isMenuOpen) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setIsMenuOpen(false); };
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.removeEventListener("keydown", onKey); document.body.style.overflow = prev; };
  }, [isMenuOpen]);

  // Desktop width: no menu button, so close the panel.
  useEffect(() => {
    const mq = window.matchMedia("(min-width: 1024px)");
    const onChange = () => { if (mq.matches) setIsMenuOpen(false); };
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 0);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Fetch dynamic menu directly from Magento API (re-fetches when locale, website, or user type changes).
  useEffect(() => {
    let cancelled = false;

    // Keyed by store view: each website has its own menu
    const store = typeof document !== "undefined" ? toStoreCode(locale) : locale;
    // "Login as": the app then acts with the account's own token, and Magento builds the menu for THAT token
    // (a Sales Person acting as a customer gets Quick Order). Same token as every other API call uses.
    let actingToken: string | null = null;
    if (isSubAccount && typeof window !== "undefined") {
      try { actingToken = JSON.parse(localStorage.getItem("subAccountData") || "{}")?.token || null; } catch { /* ignore */ }
    }
    const CACHE_KEY = `navmenu_v11_${isSalesPerson ? "sp_" : ""}${actingToken ? `act${actingToken.slice(-8)}_` : ""}${locale}_${store}`;
    const CACHE_TTL = 5 * 60 * 1000; // 5 min max session cache

    const toLinks = (raw: any[]): NavLink[] =>
      raw
        // Every item Magento marks visible is shown — Quick Order included (only visible for Sales Persons acting as a customer).
        .map((item: any) => ({
          label: item.label,
          href: item.href,
          code: item.code,
          magentoUrl: item.magentoUrl,
          categoryId: item.categoryId ?? null,
          children: item.children && item.children.length > 0 ? item.children : undefined,
        }));

    const applyLinks = (links: NavLink[]) => {
      navLinksRef.current = links;
      setNavLinks(links);
    };

    const readLocalCache = (): NavLink[] | null => {
      try {
        const raw = typeof window !== "undefined" ? sessionStorage.getItem(CACHE_KEY) : null;
        if (!raw) return null;
        const parsed = JSON.parse(raw);
        if (parsed.expires > Date.now() && Array.isArray(parsed.items) && parsed.items.length > 0)
          return parsed.items;
      } catch { }
      return null;
    };

    const fetchMenu = async () => {
      const localCached = readLocalCache();
      if (localCached) {
        applyLinks(localCached);
        setNavLoading(false);
      } else if (navLinksRef.current.length === 0) {
        setNavLoading(true);
      }

      try {
        const token = actingToken || (typeof window !== "undefined" ? localStorage.getItem("token") : null);

        const res = await fetch("/api/kleverapi/menu", {
          headers: {
            "Content-Type": "application/json",
            ...(token && { "Authorization": `Bearer ${token}` }),
            "x-locale": locale,
            "x-store": store,
          },
          cache: "no-store",
        });

        if (cancelled) return;

        if (!res.ok) {
          console.warn(`[Navbar] Menu fetch HTTP ${res.status}; keeping cached menu if any`);
          if (!localCached) setNavLinks([]);
          return;
        }

        const data = await res.json();
        if (cancelled) return;

        if (Array.isArray(data) && data.length > 0) {
          const links = toLinks(data);
          applyLinks(links);
          try {
            sessionStorage.setItem(CACHE_KEY, JSON.stringify({ items: links, expires: Date.now() + CACHE_TTL }));
          } catch { }
        } else if (!localCached) {
          setNavLinks([]);
        }
      } catch (err) {
        console.warn("[Navbar] Menu fetch network error:", err instanceof Error ? err.message : err);
        if (!cancelled && !localCached) setNavLinks([]);
      } finally {
        if (!cancelled) setNavLoading(false);
      }
    };

    fetchMenu();
    return () => { cancelled = true; };
  }, [locale, isSalesPerson, isSubAccount, storeVersion]); // eslint-disable-line react-hooks/exhaustive-deps


  // Resolve the display label for a menu item in the following precedence:
  //   1. code → CODE_TO_TRANSLATION_KEY (most stable across locales)
  //   2. href → HREF_TO_TRANSLATION_KEY (fallback for APIs that don't return code)
  //   3. raw item.label from the API (may be stale-locale text)
  // This runs at render time, so toggling /en ↔ /ar re-renders labels instantly
  // without waiting for the menu re-fetch to complete.
  const resolveLabel = (item: { code?: string; href?: string; label?: string }): string => {
    return item.label || "";
  };






  return (
    <>
      <div className={`main-header w-full ${isScrolled ? 'fixed fadeInDown' : 'relative'} top-0 left-0 right-0 z-[60] flex flex-col transition-all duration-300 ease-in-out`}>

      {/* ── HEADER ── */}
      <header className="bg-white border-b border-gray-100 shadow-[0_1px_4px_rgba(0,0,0,0.06)]">
        <div className="relative flex items-center justify-between h-[64px] sm:h-[72px] lg:h-[72px] px-3 sm:px-5 lg:px-8 xl:px-14">

          {/* LEFT: BTIRE logo (+ the selected website's logo next to it on lg+, like the live site) */}
          <div className="flex items-center flex-shrink min-w-0 z-10 gap-3 sm:gap-6 xl:gap-12">
            <Link href={lp("/")} className="flex items-center flex-shrink-0">
              {/* below 768px the small "B" mark (as on the live site), from 768px the full logo */}
              <img
                src="/logo/btire-mobile-logo.webp"
                alt="BTIRE Logo"
                className="md:hidden h-9 w-auto"
              />
              <img
                src="/logo/btire-logo-horizontal.png"
                alt="BTIRE Logo"
                className="hidden md:block h-10 w-auto"
              />
            </Link>
            <div className="site-logo-left items-center min-w-0">
              {!logoLoaded && !websiteLogo && isAutoonoSite && (
                <div className="h-10 w-36 bg-gray-200 rounded animate-pulse" />
              )}
              {websiteLogo && (
                <Link href={lp("/")} className="min-w-0 flex-shrink">
                  <img
                    src={websiteLogo.src}
                    alt={websiteLogo.alt}
                    className="h-[32px] sm:h-[38px] lg:h-[42px] w-auto max-w-full object-contain"
                  />
                </Link>
              )}
            </div>
          </div>

          {/* CENTER (below lg only): selected website's logo (Magento kleverSiteLoginWebsites) */}
          <div className="site-logo-center flex-1 items-center justify-center min-w-0 px-2 overflow-hidden">
            {websiteLogo && (
              <Link href={lp("/")} className="flex-shrink-0">
                <img
                  src={websiteLogo.src}
                  alt={websiteLogo.alt}
                  className="h-[32px] sm:h-[40px] w-auto object-contain"
                />
              </Link>
            )}
          </div>

          {/* RIGHT: Actions */}
          <div className="flex items-center gap-2 sm:gap-3 md:gap-5 flex-shrink-0 z-10">

            {/* Switch website — right-side drawer; opens the same page on the chosen site */}
            {isAuthenticated && pathname !== "/login" && (
              <button
                type="button"
                onClick={() => setIsSitesOpen(true)}
                title={t("nav.switchWebsite")}
                aria-label={t("nav.switchWebsite")}
                className="hidden lg:flex items-center justify-center w-9 h-9 rounded-full border border-[#ddd] bg-white text-black hover:bg-brand-yellow hover:border-brand-yellow transition-colors cursor-pointer"
              >
                <Repeat size={16} />
              </button>
            )}

            {/* Language Switcher */}
            <div className="flex-shrink-0">
              <LanguageSwitcher />
            </div>

            {/* Welcome badge & Account Dropdown — md+ */}
            {isAuthenticated && pathname !== "/login" && (
              <div className="relative hidden lg:block" ref={dropdownRef}>
                <div
                  onClick={() => setIsProfileOpen(!isProfileOpen)}
                  className="flex items-center gap-1.5 lg:gap-2 bg-white border border-[#ddd] rounded-full ltr:pl-1 ltr:pr-3 rtl:pr-1 rtl:pl-3 py-1 shadow-[0_2px_8px_-3px_rgba(0,0,0,0.12)] hover:shadow-md transition-shadow group cursor-pointer"
                >
                  <div className="w-7 h-7 bg-brand-yellow rounded-full flex items-center justify-center flex-shrink-0 transition-transform">
                    <UserCircle size={16} strokeWidth={2.5} className="text-on-brand" />
                  </div>
                  <div className="flex flex-col min-w-0 pr-1 rtl:pr-0 rtl:pl-1">
                    <span className="hidden lg:block text-[8px] text-black/50 font-semibold uppercase tracking-widest leading-none">{t("nav.welcomeBack")}</span>
                    <span className="text-body text-black font-semibold tracking-tighter leading-snug mt-0.5 truncate max-w-[80px] lg:max-w-[140px]" dir="auto">
                      {isSubAccount && subAccountName ? subAccountName : displayUser}
                    </span>
                  </div>

                </div>

                {isProfileOpen && (
                  <div className="absolute right-0 mt-2 w-48 bg-white rounded-sm shadow-2xl border border-gray-200 py-1 z-[100]" dir={isRtl ? "rtl" : "ltr"}>
                    <Link
                      href={lp("/customer/account")}
                      className="block px-4 py-2.5 text-body-sm font-bold text-gray-800 hover:bg-gray-50 transition-colors ltr:text-left rtl:text-right"
                      onClick={() => setIsProfileOpen(false)}
                    >
                      {t("nav.myAccount")}
                    </Link>
                    {isSubAccount && (
                      <Link
                        href={lp("/customer/account")}
                        className="block px-4 py-2.5 text-body-sm font-bold text-red-600 hover:bg-red-50 transition-colors border-t border-gray-100 ltr:text-left rtl:text-right"
                        onClick={() => {
                          setIsProfileOpen(false);
                          localStorage.removeItem("subAccountName");
                          localStorage.removeItem("isSubAccount");
                          setSubAccountName(null);
                          setIsSubAccount(false);
                        }}
                      >
                        {t("nav.backToMainAccount")}
                      </Link>
                    )}
                    <button
                      onClick={() => { setIsProfileOpen(false); goSwitchAccounts(); }}
                      className="w-full ltr:text-left rtl:text-right px-4 py-2.5 text-body-sm font-bold text-gray-800 hover:bg-gray-50 transition-colors cursor-pointer border-t border-gray-100"
                    >
                      {t("nav.switchAccounts")}
                    </button>
                    <button
                      onClick={handleLogout}
                      className="w-full ltr:text-left rtl:text-right px-4 py-2.5 text-body-sm font-bold text-gray-800 hover:bg-gray-50 transition-colors cursor-pointer border-t border-gray-100"
                    >
                      {t("nav.signOut")}
                    </button>
                  </div>
                )}
              </div>
            )}


            {/* Search Icon */}
            {showSearchIcon && (
              <button
                onClick={() => setIsSearchOpen(true)}
                className="hidden lg:flex relative cursor-pointer hover:opacity-70 transition-opacity items-center justify-center -mb-1 focus:outline-none"
                aria-label="Search"
              >
                <Search size={22} stroke="black" strokeWidth={1.5} />
              </button>
            )}




            {/* Notification Bell */}
            {isAuthenticated && !shouldHideCartActions && pathname !== "/login" && (
              <button
                className="hidden lg:flex relative cursor-pointer items-center justify-center"
                onClick={() => setIsNotificationOpen(true)}
                aria-label="Notifications"
              >
                <Bell size={24} fill="black" stroke="black" strokeWidth={1} />
                {unreadCount > 0 && (
                  <span className="absolute w-[26px] h-[26px] font-medium text-body-sm -top-[13px] -right-[14px] bg-brand-yellow text-on-brand font-black flex items-center justify-center rounded-full border border-white">
                    {unreadCount}
                  </span>
                )}
              </button>
            )}

            {/* My Quote (Al-Talayi / Roya, customers only) */}
            {isAuthenticated && canQuote && !shouldHideCartActions && pathname !== "/login" && (
              <Link
                href={lp("/kleverquote/quote")}
                className="flex relative text-black cursor-pointer items-center justify-center hover:opacity-70 transition-opacity"
                aria-label={t("quote.myQuote")}
                title={t("quote.myQuote")}
              >
                <FileText size={24} fill="black" stroke="white" strokeWidth={1.5} />
                {quoteCount > 0 && (
                  <span className="absolute w-[26px] h-[26px] font-medium text-body-sm -top-[13px] -right-[14px] bg-brand-yellow text-on-brand font-black flex items-center justify-center rounded-full border border-white">
                    {quoteCount}
                  </span>
                )}
              </Link>
            )}

            {/* Cart */}
            {isAuthenticated && !shouldHideCartActions && pathname !== "/login" && (
              <button
                onClick={() => setIsCartOpen(true)}
                className="relative text-black cursor-pointer sm:pr-2 md:pr-0"
                aria-label="Shopping Cart"
              >
                <ShoppingCart size={24} strokeWidth={1.5} />
                {cartCount > 0 && (
                  <span className="absolute w-[20px] h-[20px] lg:w-[26px] lg:h-[26px] font-medium text-micro lg:text-body-sm -top-[10px] -right-[6px] lg:-right-[14px] lg:-top-[13px] bg-brand-yellow text-on-brand font-black flex items-center justify-center rounded-full border border-white">
                    {cartCount}
                  </span>
                )}
              </button>
            )}



            {/* Mobile hamburger */}
            <button
              onClick={() => setIsMenuOpen(!isMenuOpen)}
              className="lg:hidden flex-shrink-0 w-10 h-10 sm:w-11 sm:h-11 flex items-center justify-center rounded-md bg-brand-yellow text-on-brand hover:bg-brand-yellow-dark transition-colors cursor-pointer"
              aria-label="Toggle Menu"
              aria-expanded={isMenuOpen}
            >
              {isMenuOpen ? <X size={22} /> : <Menu size={22} />}
            </button>
          </div>
        </div>
      </header>

      {/* ── YELLOW NAV BAR — desktop only ── */}
      {/* Always rendered with a fixed min-height matching a loaded link's
          natural height (py-3 + text-h3-sm ≈ 48px) so the navbar's total
          height never shifts between (loading | menu loaded | menu empty). */}
      <nav className="bg-brand-yellow w-full hidden lg:block min-h-[48px]">
        <div className="flex items-stretch justify-center max-w-[1280px] mx-auto px-2 lg:px-4 h-[48px]">
          {navLoading ? (
            <div className="flex items-center gap-6 min-h-[48px]">
              {(isAutoonoSite ? [1, 2, 3] : [1, 2, 3, 4, 5]).map(i => (
                <div key={i} className={`h-3 bg-on-brand/30 rounded animate-pulse ${isAutoonoSite ? "w-24" : "w-20"}`} />
              ))}
            </div>
          ) : (
            navView.map((item) => {
              const href = resolveNavHref(item);
              // Autoono: menu items stay yellow and only turn black on hover (no black "current page" state).
              const isActive = !isAutoonoSite && (pathname === href || pathname?.startsWith(href + "/"));
              const hasChildren = Boolean(item.children && item.children.length > 0);

              if (hasChildren) {
                return (
                  <div key={item.href || item.code || item.label} className="relative group flex items-stretch">
                    <Link
                      href={href}
                      className={`py-3 flex items-center gap-1.5 h-full px-2.5 lg:px-7 text-label lg:text-h3-sm font-semibold capitalize transition-all duration-200 whitespace-nowrap ${
                        isActive ? "bg-nav-active text-white" : "text-on-brand hover:bg-nav-active hover:text-white"
                      }`}
                    >
                      {item.label}
                      <ChevronDown size={14} className="transition-transform duration-200 group-hover:rotate-180 opacity-70" />
                    </Link>
                    <div className="absolute top-full ltr:left-0 rtl:right-0 hidden group-hover:flex flex-col bg-white shadow-xl border border-gray-100 min-w-[200px] py-1.5 z-50 rounded-b-sm">
                      {item.children!.map((child) => (
                        <Link
                          key={child.href || child.label}
                          href={child.href}
                          className="px-4 py-2 text-body-sm font-bold text-gray-800 hover:bg-gray-50 hover:text-brand-yellow-dark transition-colors ltr:text-left rtl:text-right"
                        >
                          {child.label}
                        </Link>
                      ))}
                    </div>
                  </div>
                );
              }

              return (
                <Link
                  key={item.href || item.code || item.label}
                  href={href}
                  className={`py-3 flex items-center h-full px-2.5 lg:px-7 text-label lg:text-h3-sm font-semibold capitalize transition-all duration-200 whitespace-nowrap ${isActive
                    ? "bg-nav-active text-white"
                    : "text-on-brand hover:bg-nav-active hover:text-white"
                    }`}
                >
                  {item.label}
                </Link>
              );
            })
          )}
        </div>
      </nav>

      {/* ── MOBILE DRAWER ── */}
      {isMenuOpen && (
        <div className="lg:hidden absolute top-[64px] sm:top-[72px] left-0 w-full max-h-[calc(100dvh-64px)] sm:max-h-[calc(100dvh-72px)] overflow-y-auto overscroll-contain bg-white shadow-2xl z-40 border-t border-gray-100 animate-in slide-in-from-top duration-200">
          <div className="flex flex-col py-2">

            {/* User info */}
            {isAuthenticated && pathname !== "/login" && (
              <div className="px-4 py-3 bg-gray-50 border-b border-gray-100 mb-1">
                <div className="flex items-center gap-3">
                  <div className="flex flex-col overflow-hidden">
                    <span className="text-micro text-gray-400 font-bold uppercase tracking-widest leading-none">{t("nav.loggedInAs")}</span>
                    <span className="text-body-sm text-black font-black uppercase truncate tracking-tight" dir="auto">
                      {isSubAccount && subAccountName ? subAccountName : displayUser}
                    </span>
                  </div>
                </div>
              </div>
            )}

            {/* Nav links: parent items (with a + / - toggle) hold their child links, indented under them */}
            <div className="px-4 pt-3 pb-2">
              <span className="text-micro font-bold text-gray-400 uppercase tracking-[0.2em] block mb-2">{t("nav.navigation")}</span>
              <ul className="flex flex-col divide-y divide-gray-100 border-y border-gray-100">
                {navView.map((item) => {
                  const href = resolveNavHref(item);
                  const isActive = pathname === href || pathname?.startsWith(href + "/");
                  const hasChildren = Boolean(item.children && item.children.length > 0);
                  const key = item.href || item.code || item.label;
                  const expanded = hasChildren && (openParents.includes(key) || (item.children!.some((c) => pathname === c.href || pathname?.startsWith(c.href + "/"))));

                  if (!hasChildren) {
                    return (
                      <li key={key}>
                        <Link
                          href={href}
                          onClick={() => setIsMenuOpen(false)}
                          className={`flex items-center justify-between py-3 text-body-sm font-bold uppercase tracking-wide ${isActive ? "text-brand-yellow-dark" : "text-black hover:text-brand-yellow-dark"}`}
                        >
                          {item.label}
                          <ChevronRight size={16} className="text-gray-300 rtl:rotate-180" />
                        </Link>
                      </li>
                    );
                  }

                  return (
                    <li key={key}>
                      <div className="flex items-stretch">
                        <Link
                          href={href}
                          onClick={() => setIsMenuOpen(false)}
                          className={`flex-1 py-3 text-body-sm font-bold uppercase tracking-wide ${isActive ? "text-brand-yellow-dark" : "text-black hover:text-brand-yellow-dark"}`}
                        >
                          {item.label}
                        </Link>
                        <button
                          type="button"
                          aria-expanded={expanded}
                          aria-label={item.label}
                          onClick={() => setOpenParents((o) => o.includes(key) ? o.filter((k) => k !== key) : [...o, key])}
                          className="w-11 flex items-center justify-center text-black cursor-pointer"
                        >
                          <ChevronDown size={18} className={`transition-transform duration-200 ${expanded ? "rotate-180" : ""}`} />
                        </button>
                      </div>
                      {expanded && (
                        <ul className="mb-3 ltr:ml-1 rtl:mr-1 ltr:pl-4 rtl:pr-4 ltr:border-l-2 rtl:border-r-2 border-brand-yellow flex flex-col bg-gray-50/70 rounded-sm">
                          {item.children!.map((child) => {
                            const childActive = pathname === child.href || pathname?.startsWith(child.href + "/");
                            return (
                              <li key={child.href || child.label}>
                                <Link
                                  href={child.href}
                                  onClick={() => setIsMenuOpen(false)}
                                  className={`flex items-center gap-2 py-2.5 pe-3 text-caption font-semibold normal-case ${childActive ? "text-brand-yellow-dark" : "text-gray-700 hover:text-black"}`}
                                >
                                  <span className="w-1.5 h-1.5 rounded-full bg-gray-400 flex-shrink-0" aria-hidden="true" />
                                  {child.label}
                                </Link>
                              </li>
                            );
                          })}
                        </ul>
                      )}
                    </li>
                  );
                })}
              </ul>
            </div>

            {/* Quick actions */}
            <div className="px-4 py-3 mt-1 border-t border-gray-100">
              <span className="text-micro font-bold text-gray-400 uppercase tracking-[0.2em] block mb-2">{t("nav.quickActions")}</span>

              {isAuthenticated && pathname !== "/login" && (
                <>
                  {showSearchIcon && (
                    <button
                      onClick={() => { setIsSearchOpen(true); setIsMenuOpen(false); }}
                      className="py-2.5 text-body-sm font-bold text-gray-700 flex items-center gap-3 w-full text-start"
                    >
                      <Search size={16} /> {t("nav.searchProducts") || "Search Products"}
                    </button>
                  )}

                  {!shouldHideCartActions && (
                    <button
                      onClick={() => { setIsNotificationOpen(true); setIsMenuOpen(false); }}
                      className="py-2.5 text-body-sm font-bold text-gray-700 flex items-center gap-3 w-full"
                    >
                      <Bell size={16} /> {t("nav.notifications")} ({unreadCount})
                    </button>
                  )}
                  <Link href={lp("/customer/account")} className="py-2.5 text-body-sm font-bold text-gray-700 flex items-center gap-3" onClick={() => setIsMenuOpen(false)}>
                    <UserCircle size={16} /> {t("nav.myAccount")}
                  </Link>
                  <button
                    onClick={() => { setIsMenuOpen(false); goSwitchAccounts(); }}
                    className="py-2.5 text-body-sm font-bold text-gray-700 flex items-center gap-3 w-full"
                  >
                    <Repeat size={16} /> {t("nav.switchAccounts")}
                  </button>
                  <button
                    onClick={() => { setIsMenuOpen(false); setIsSitesOpen(true); }}
                    className="py-2.5 text-body-sm font-bold text-gray-700 flex items-center gap-3 w-full"
                  >
                    <Repeat size={16} /> {t("nav.switchWebsite")}
                  </button>
                </>
              )}

              {isAuthenticated && pathname !== "/login" && (
                <button
                  onClick={handleLogout}
                  className="py-2.5 mt-2 text-body-sm font-bold text-red-600 flex items-center gap-3 border-t border-gray-100 w-full pt-3"
                >
                  <LogOut size={16} /> {t("nav.signOut")}
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      <CartDrawer isOpen={isCartOpen} onClose={() => setIsCartOpen(false)} />
      {/* Always mounted: the session status flips to "loading" while a site switch runs, which would unmount it (lose the spinner) and reopen it */}
      <SwitchAccountDrawer isOpen={isSitesOpen} onClose={() => setIsSitesOpen(false)} />
      <NotificationDrawer isOpen={isNotificationOpen} onClose={() => setIsNotificationOpen(false)} />
      <SearchPopup isOpen={isSearchOpen} onClose={() => setIsSearchOpen(false)} />

    </div>
    {isScrolled && <div className="h-[64px] sm:h-[72px] lg:h-[120px] pointer-events-none w-full" />}
  </>
  );
}
