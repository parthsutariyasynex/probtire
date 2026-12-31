"use client";
import NewProductsPopup from "@/components/NewProductsPopup";
import { getClientLang } from "@/lib/store/client-store";

import { Suspense, useEffect, useState, useMemo, useCallback, useRef } from "react";
import { ShoppingCart, X, Star, ChevronLeft, ChevronRight, ChevronDown, ChevronUp, ChevronsUpDown, AlertTriangle, Info, Check, Filter, Search, Image as ImageIcon } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { useSession } from "next-auth/react";
import ProductDialog from "../components/ProductDialog";
import ProductEnquiryModal from "../components/ProductEnquiryModal";
import AddToCartPopup from "../components/AddToCartPopup";
import { checkAuth } from "./api";
import { useCart } from "@/modules/cart/hooks/useCart";
import SidebarFilter from "../components/SidebarFilter";
import HorizontalFilter from "../components/HorizontalFilter";
import Drawer from "../components/Drawer";
import Modal from "../components/Modal";
import { api } from "@/lib/api/api-client";
import { formatPrice, redirectToLogin, formatMagentoQueryParams, parseMagentoQueryParams } from "@/utils/helpers";
import Price from "../components/Price";
import PortalDropdown from "@/components/PortalDropdown";

import { toast } from "react-hot-toast";
import { useTranslation } from "@/hooks/useTranslation";
import { useLocalePath } from "@/hooks/useLocalePath";
import { getDefaultCategoryId } from "@/lib/store/client-config";
import { useLocale } from "@/lib/i18n/client";
import { toStoreCode, isAutoonoStore } from "@/lib/store/website";
import { PageSizeSelect } from "@/components/Pagination";
import AddToQuoteButton from "@/components/quote/AddToQuoteButton";
import { useElementVisibility } from "@/hooks/useElementVisibility";
import { useLoadingOverlay } from "@/contexts/LoadingOverlayContext";

const PAGE_SIZE = 20;

// Translation keys for table headers — resolved inside the component using t().
// The Action column is appended dynamically at runtime when at least one product
// in the current page has `is_action === "Yes"`.
const BASE_HEADER_KEYS = ['m.brand', 'm.size', 'm.pattern', 'm.year', 'm.origin', 'm.image', 'm.offer', 'm.stock', 'm.price'] as const;
// Autoono (lubricants) has no size / pattern / year / origin / offer: Brand, Name, Image, Stock, Price.
const AUTOONO_HEADER_KEYS = ['m.brand', 'm.name', 'm.image', 'm.stock', 'm.price'] as const;
const AUTOONO_COL_WIDTHS = ['12%', '34%', '10%', '14%', '14%'] as const;
// qty box + cart + favourite buttons need ~170px
const AUTOONO_ACTION_COL_WIDTH = '180px' as const;
const ACTION_HEADER_KEY = 'm.action' as const;
const BASE_COL_WIDTHS = ['8%', '13%', '13%', '6%', '7%', '7%', '9%', '9%', '10%'] as const;
const ACTION_COL_WIDTH = '110px' as const;
const SHIMMER_ROWS = 10;
const ROW_HEIGHT = 'h-auto md:h-[52px]';

function TableColGroup({ widths }: { widths: readonly string[] }) {
  return (
    <colgroup>
      {widths.map((w, i) => <col key={i} className="xl:w-(--col-w)" style={{ "--col-w": w } as React.CSSProperties} />)}
    </colgroup>
  );
}

function ShimmerRows({ columnCount, autoono = false, rows = PAGE_SIZE }: { columnCount: number; autoono?: boolean; rows?: number }) {
  return (
    <>
      {Array.from({ length: autoono ? rows : SHIMMER_ROWS }).map((_, i) => (
        <tr key={`shimmer-${i}`} className={`animate-pulse ${ROW_HEIGHT}`}>
          {autoono ? (
            // Autoono: Brand, Name, Image (thumbnail), Stock (dot + label), Price, Action (qty + 2 buttons)
            <>
              <td className="px-4"><div className="h-3.5 bg-gray-100 rounded w-10 mx-auto" /></td>
              <td className="px-4"><div className="h-3.5 bg-gray-100 rounded w-3/4 mx-auto" /></td>
              <td className="px-4"><div className="w-10 h-10 mx-auto bg-gray-100 rounded border border-gray-100" /></td>
              <td className="px-4"><div className="flex flex-col items-center gap-1.5"><div className="w-4 h-4 rounded-full bg-gray-100" /><div className="h-2.5 w-12 bg-gray-100 rounded" /></div></td>
              <td className="px-4"><div className="h-3.5 bg-gray-100 rounded w-14 mx-auto" /></td>
              <td className="px-4"><div className="flex items-center justify-center gap-1.5"><div className="w-10 h-8 bg-gray-100 rounded-sm" /><div className="w-9 h-8 bg-gray-100 rounded-sm" /><div className="w-9 h-8 bg-gray-100 rounded-sm" /></div></td>
            </>
          ) : Array.from({ length: columnCount }).map((_, j) => (
            <td key={j} className="px-4">
              <div className="h-3 bg-gray-100 rounded w-full"></div>
            </td>
          ))}
        </tr>
      ))}
    </>
  );
}

// Filters set by the bottom "Search by size" bar (width / height / rim). They show as one size
// chip, and the sidebar leaves these groups out — the size bar is where they are chosen.
const SIZE_CODES = ["width", "height", "rim"];

/** Query string compared by value: decoded, sorted, without categoryId ("[0]" == "%5B0%5D"). */
function canonicalQuery(q: string): string {
  const sp = new URLSearchParams(q);
  sp.delete("categoryId");
  sp.sort();
  return sp.toString();
}

// Tiny wrapper to satisfy Next.js Suspense requirement for useSearchParams
function SearchParamsReader({ onParams }: { onParams: (sp: URLSearchParams) => void }) {
  const sp = useSearchParams();
  useEffect(() => { onParams(sp); }, [sp, onParams]);
  return null;
}

function MobileCardShimmer() {
  return (
    <>
      {Array.from({ length: 6 }).map((_, i) => (
        <div key={i} className="bg-white rounded-lg border border-gray-100 p-2.5 sm:p-3 animate-pulse flex flex-col gap-1.5">
          {/* Top: text left + image right */}
          <div className="flex gap-2.5">
            <div className="flex-1 min-w-0 flex flex-col gap-1.5">
              <div className="h-2 bg-gray-200 rounded w-12"></div>
              <div className="h-3.5 bg-gray-200 rounded w-full max-w-[160px]"></div>
              <div className="flex items-center gap-1.5 mt-0.5">
                <div className="h-2.5 bg-gray-200 rounded w-16"></div>
                <div className="w-4 h-4 bg-gray-200 rounded-full flex-shrink-0"></div>
              </div>
              <div className="flex items-center gap-1.5">
                <div className="w-2 h-2 bg-gray-200 rounded-full flex-shrink-0"></div>
                <div className="h-2 bg-gray-200 rounded w-14"></div>
              </div>
            </div>
            <div className="w-12 h-12 sm:w-14 sm:h-14 bg-gray-200 rounded-none flex-shrink-0"></div>
          </div>
          {/* Bottom: price left + [qty][cart][star] right */}
          <div className="flex items-center justify-between border-t border-gray-100 pt-2 gap-2">
            <div className="h-4 bg-gray-200 rounded-none w-20 flex-shrink-0"></div>
            <div className="flex items-center gap-1 flex-shrink-0">
              <div className="w-9 h-9 bg-gray-200 rounded-none"></div>
              <div className="w-9 h-9 bg-gray-200 rounded-none"></div>
              <div className="w-9 h-9 bg-gray-200 rounded-none"></div>
            </div>
          </div>
        </div>
      ))}
    </>
  );
}

function CardSpinner() {
  return (
    <div className="w-6 h-6 border-2 border-brand-yellow border-t-transparent rounded-full animate-spin" />
  );
}

function isValidImageUrl(url: any): boolean {
  if (!url || typeof url !== "string") return false;
  const cleanUrl = url.trim().toLowerCase();
  if (
    cleanUrl === "" ||
    cleanUrl === "no" ||
    cleanUrl === "image no" ||
    cleanUrl === "imade no" ||
    cleanUrl === "no_image" ||
    cleanUrl === "none" ||
    cleanUrl === "null" ||
    cleanUrl === "undefined"
  ) {
    return false;
  }
  if (
    cleanUrl.includes("placeholder/image.jpg") ||
    cleanUrl.includes("placeholder/small_image.jpg") ||
    cleanUrl.includes("placeholder/thumbnail.jpg")
  ) {
    return false;
  }
  return true;
}

export default function ProductsPage() {
  const router = useRouter();
  const { t, isRtl } = useTranslation();
  const lp = useLocalePath();
  const locale = useLocale();
  const isFooterVisible = useElementVisibility("footer");
  const { showLoading, hideLoading } = useLoadingOverlay();
  // Authoritative Magento token comes from the NextAuth session (reactive — updates as
  // soon as the session resolves). localStorage is a fallback only. Using the session
  // token directly removes the race where this page loaded before ProtectedLayout had
  // written localStorage.token, leaving products permanently unfetched.
  const { data: session } = useSession();
  const authToken =
    (session as any)?.accessToken ||
    (typeof window !== "undefined" ? localStorage.getItem("token") : null);

  // Decode utypid from the Magento JWT — utypid === 3 = Sales Person.
  const isSalesPerson = useMemo(() => {
    if (!authToken) return false;
    try {
      const payload = JSON.parse(atob(authToken.split(".")[1]));
      return payload.utypid === 3;
    } catch { return false; }
  }, [authToken]);

  // isMultiCompany: read from sessionStorage cache (set by Navbar's account-sidebar fetch).
  // Falls back to its own fetch if the cache isn't populated yet.
  const [isMultiCompany, setIsMultiCompany] = useState(false);
  // Master Company and Company Sub Account share utypid===3 with Sales Person but must see
  // Cart, Actions, and Favourites — same as Navbar behaviour ("always visible").
  const [isSubOrMasterCompany, setIsSubOrMasterCompany] = useState(false);
  useEffect(() => {
    if (!authToken) { setIsMultiCompany(false); setIsSubOrMasterCompany(false); return; }
    if (typeof sessionStorage === "undefined") return;
    const ROLE_CACHE = "altalayi_user_type_v1";
    const TOKEN_CACHE = "altalayi_role_token_v1";
    if (sessionStorage.getItem(TOKEN_CACHE) === authToken) {
      const cached = sessionStorage.getItem(ROLE_CACHE) || "Customer";
      setIsMultiCompany(cached === "Multiple Company User" || cached === "Product Manager");
      setIsSubOrMasterCompany(cached === "Company Sub Account" || cached === "Master Company");
      return;
    }
    fetch("/api/kleverapi/account-sidebar", {
      headers: { Authorization: `Bearer ${authToken}` },
    }).then(r => r.json()).then(data => {
      const type = data?.user_type || "Customer";
      sessionStorage.setItem(ROLE_CACHE, type);
      sessionStorage.setItem(TOKEN_CACHE, authToken);
      setIsMultiCompany(type === "Multiple Company User" || type === "Product Manager");
      setIsSubOrMasterCompany(type === "Company Sub Account" || type === "Master Company");
    }).catch(() => { });
  }, [authToken]);

  // shouldHideCartActions: true for Sales Person and Multiple Company User only.
  // Master Company and Company Sub Account share utypid===3 but see Cart, Actions, Favourites.
  const shouldHideCartActions = (isSalesPerson || isMultiCompany) && !isSubOrMasterCompany;

  const [searchParams, setSearchParamsState] = useState<URLSearchParams | null>(null);
  // Website + language the default category was last looked up for.
  const resolvedCategoryForRef = useRef<string | null>(null);
  // URL this page is writing right now (router.replace is async). While it is in flight, other
  // URLs arriving (an older navigation) are not read back into state — reading them back made
  // the sort flip between "price-asc" and "none" forever (alternating products?_rsc requests).
  const pendingUrlRef = useRef<{ q: string; at: number } | null>(null);
  // Set when the URL was just applied to state: that state lands on the next render, so the
  // URL write in this same render would see the OLD state and strip the URL (extra replace + flash).
  const justAppliedUrlRef = useRef(false);
  const handleParams = useCallback((sp: URLSearchParams) => setSearchParamsState(sp), []);
  const { cart, addToCart } = useCart();
  const [loadingSkus, setLoadingSkus] = useState<Set<string>>(new Set());
  const loadingRef = useRef(new Set<string>());
  const [justAdded, setJustAdded] = useState<string | null>(null);
  const [isAddedPopupOpen, setIsAddedPopupOpen] = useState(false);
  const [addedProduct, setAddedProduct] = useState<any | null>(null);
  const [productQtys, setProductQtys] = useState<Record<string, number>>({});
  const handleQtyChange = useCallback((sku: string, qty: number) => {
    setProductQtys(prev => ({ ...prev, [sku]: qty }));
  }, []);

  const [products, setProducts] = useState<any[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [currentPage, setCurrentPage] = useState(1);
  // "SHOW [n] PER PAGE" selector (instead of the product count).
  const [pageSize, setPageSize] = useState(PAGE_SIZE);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string>("");
  // Bumped by the "Try again" button to re-run the product request.
  const [reloadKey, setReloadKey] = useState(0);
  // True while the selected website's default category is being looked up.
  const [categoryPending, setCategoryPending] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<any | null>(null);
  const [sortBy, setSortBy] = useState<string>("none");
  const [selectedFilters, setSelectedFilters] = useState<Record<string, string[]>>({});
  const [selectedFilterLabels, setSelectedFilterLabels] = useState<Record<string, { value: string; label: string }[]>>({});
  const [apiFilters, setApiFilters] = useState<any[] | null>(null);
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [isMobileFilterOpen, setIsMobileFilterOpen] = useState(false);
  const [isMobileSearchOpen, setIsMobileSearchOpen] = useState(false);
  const [isMobileSortOpen, setIsMobileSortOpen] = useState(false);

  const [isImageModalOpen, setIsImageModalOpen] = useState(false);
  const [selectedImage, setSelectedImage] = useState("");
  const [isInquiryModalOpen, setIsInquiryModalOpen] = useState(false);
  const [inquiryProduct, setInquiryProduct] = useState<any | null>(null);
  const [previewProduct, setPreviewProduct] = useState<any | null>(null);

  const [isMounted, setIsMounted] = useState(false);
  const [isInitialized, setIsInitialized] = useState(false);
  const [isFavorite, setIsFavorite] = useState(false);
  const [favIds, setFavIds] = useState<number[]>([]);
  const [categoryId, setCategoryId] = useState<string | null>(null);

  useEffect(() => {
    setIsMounted(true);
    const stored = localStorage.getItem("favourites");
    if (stored) setFavIds(JSON.parse(stored));

  }, []);

  useEffect(() => {
    if (searchParams) {
      // categoryId comes from the URL (middleware rewrite of a category page); otherwise the
      // selected website's default category from Magento (menu landing → catalog tree).
      const urlCategoryId = searchParams.get("categoryId");
      if (urlCategoryId) {
        setCategoryPending(false);
        setCategoryId(urlCategoryId);
      } else {
        // Look the website's category up once per website + language — not on every URL
        // change (sorting, filters, page), which re-sent category-products each time.
        const key = `${locale}|${typeof window !== "undefined" ? window.location.pathname.split("/")[1] || "" : ""}`;
        if (resolvedCategoryForRef.current !== key) {
          resolvedCategoryForRef.current = key;
          resolveWebsiteCategory();
        }
      }
      const { filters, page, sortBy } = parseMagentoQueryParams(searchParams);
      const arrived = canonicalQuery(searchParams.toString());
      const pending = pendingUrlRef.current;
      if (pending && arrived === pending.q) {
        // Our own write landed — state already matches.
        pendingUrlRef.current = null;
        setIsInitialized(true);
        return;
      }
      if (pending && Date.now() - pending.at < 3000) {
        // While our write is in flight, an older URL can still arrive: it is stale when the browser
        // is not at it. A real navigation (menu link, new search) puts the browser there — apply it.
        const browserQuery = typeof window !== "undefined" ? canonicalQuery(window.location.search) : arrived;
        if (arrived !== browserQuery) {
          setIsInitialized(true);
          return;
        }
      }
      pendingUrlRef.current = null;
      justAppliedUrlRef.current = true;
      // The URL decides the filters — also when it has none ("All Tyres", a new search), so the
      // previous size / filters are cleared. Only real changes update state.
      setSelectedFilters(prev => (JSON.stringify(prev) === JSON.stringify(filters) ? prev : filters));
      const urlSize = { width: filters["width"]?.[0] || "", height: filters["height"]?.[0] || "", rim: filters["rim"]?.[0] || "" };
      const bar = barSizeRef.current;
      if (urlSize.width !== bar.width || urlSize.height !== bar.height || urlSize.rim !== bar.rim) setBarSize(EMPTY_SIZE);
      setCurrentPage(prev => (prev === page ? prev : page));
      setSortBy(prev => (prev === sortBy ? prev : sortBy));
      setIsInitialized(true);
    }
    // Re-run only when the URL changes; locale/t changes must not reset filters or paging.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams]);

  // Sync selectedFilterLabels when selectedFilters or apiFilters change
  useEffect(() => {
    if (!isInitialized) return;
    const nextLabels: Record<string, { value: string; label: string }[]> = {};
    Object.entries(selectedFilters).forEach(([code, values]) => {
      const group = apiFilters?.find((g: any) => (g.code || g.attribute_code) === code);
      nextLabels[code] = values.map(val => {
        const opt = group?.options?.find((o: any) => String(o.value ?? "") === val);
        return {
          value: val,
          label: opt ? (opt.label || opt.value) : val
        };
      });
    });
    setSelectedFilterLabels(nextLabels);
  }, [selectedFilters, apiFilters, isInitialized]);

  useEffect(() => {
    if (!isMounted || !isInitialized) return;
    if (justAppliedUrlRef.current) {
      // State from the URL is applied on the next render — nothing to write now.
      justAppliedUrlRef.current = false;
      return;
    }
    const filterParams = formatMagentoQueryParams(selectedFilters, currentPage, sortBy);

    // categoryId only belongs in the URL when the user is on /products directly.
    // For Magento SEO URLs (/en/all-tyres/car-tyres.html), middleware injects it on
    // every navigation, so we must not duplicate it in the visible browser URL.
    const path = typeof window !== "undefined" ? window.location.pathname : "";
    const isMagentoSeoUrl = !/^\/[^/]+\/products(\/|$)?/.test(path);

    const browserHasCategoryId = (() => {
      if (typeof window === "undefined") return false;
      return new URLSearchParams(window.location.search).has("categoryId");
    })();

    // Compare decoded + sorted params: the browser encodes "[0]" as "%5B0%5D", so comparing the raw
    // text never matched and every URL change triggered another router.replace (endless loop).
    const target = canonicalQuery(filterParams);
    const currentFilterParams = searchParams ? canonicalQuery(searchParams.toString()) : "";
    if (target === currentFilterParams) return;
    // Already navigating to exactly this URL — don't send it again.
    const pending = pendingUrlRef.current;
    if (pending && pending.q === target && Date.now() - pending.at < 3000) return;

    const parts: string[] = [];
    // Include categoryId only if we're on /products AND user explicitly had it,
    // OR if it's not a Magento SEO URL (in which case middleware can't inject it).
    if (categoryId && !isMagentoSeoUrl && browserHasCategoryId) {
      parts.push(`categoryId=${categoryId}`);
    }
    if (filterParams) parts.push(filterParams);
    const newUrl = `${path}${parts.length ? `?${parts.join("&")}` : ""}`;
    pendingUrlRef.current = { q: target, at: Date.now() };
    router.replace(newUrl, { scroll: false });
  }, [selectedFilters, currentPage, sortBy, isMounted, isInitialized, router, searchParams, categoryId]);

  const toggleFavorite = async (product: any) => {
    const { product_id: productId } = product;
    const productSku = product?.sku || product?.item_code || "";
    if (loadingRef.current.has(productSku)) return;
    const stored = localStorage.getItem("favourites");
    const currentFavIds: number[] = stored ? JSON.parse(stored) : [];
    const markLocal = () => {
      if (!currentFavIds.includes(productId)) {
        currentFavIds.push(productId);
        localStorage.setItem("favourites", JSON.stringify(currentFavIds));
      }
      setFavIds([...currentFavIds]);
    };
    const token = authToken;
    if (token) {
      // Always sync with the server: the localStorage list can be stale (failed add, other
      // account on this browser), and skipping the API left the favourites page empty.
      loadingRef.current.add(productSku);
      setLoadingSkus(new Set(loadingRef.current));
      showLoading(t("favorites.addingToFavorites") || "ADDING TO FAVORITES...");
      try {
        await api.post("/kleverapi/favorite-products", { product_id: productId, sku: productSku });
        markLocal();
        toast.success(t("favorites.cartAdded"));
      } catch (err) {
        console.error("API favorite add error:", err);
        toast.error(t("favorites.syncFailed"));
        return;
      } finally {
        loadingRef.current.delete(productSku);
        setLoadingSkus(new Set(loadingRef.current));
        hideLoading();
      }
    } else {
      markLocal();
    }
    router.push(lp("/wishlist"));
  };

  const [debouncedFilters, setDebouncedFilters] = useState(selectedFilters);

  // Size shown in the bottom "Search by size" bar: only what was searched FROM that bar.
  // A search from the header size popup (or any URL with another size) leaves it empty.
  const EMPTY_SIZE = useMemo(() => ({ width: "", height: "", rim: "" }), []);
  const [barSize, setBarSizeState] = useState(EMPTY_SIZE);
  const barSizeRef = useRef(EMPTY_SIZE);
  const setBarSize = useCallback((v: { width: string; height: string; rim: string }) => {
    barSizeRef.current = v;
    setBarSizeState(v);
  }, []);
  const isFirstRender = useRef(true);
  const prevCategoryIdRef = useRef<string | null>(null);

  // Stable value-key for the debounced filters. `debouncedFilters` changes object
  // identity even when its value is unchanged (e.g. an empty {} replaced by a new
  // empty {}), which previously re-fired the products fetch with identical params
  // (a canceled duplicate request). Depending on this string instead keys the
  // effect on VALUE, eliminating the duplicate (req #11).
  const debouncedFiltersKey = useMemo(() => JSON.stringify(debouncedFilters), [debouncedFilters]);

  useEffect(() => {
    // On first render after init, apply filters immediately (no debounce)
    if (isFirstRender.current && isInitialized) {
      isFirstRender.current = false;
      setDebouncedFilters(selectedFilters);
      return;
    }
    const handler = setTimeout(() => setDebouncedFilters(selectedFilters), 500);
    return () => clearTimeout(handler);
  }, [selectedFilters, isInitialized]);

  // Reset filters immediately when the user navigates to a different category
  useEffect(() => {
    if (prevCategoryIdRef.current !== null && categoryId !== prevCategoryIdRef.current) {
      setSelectedFilters({});
      setSelectedFilterLabels({});
      setDebouncedFilters({});
      setCurrentPage(1);
      setSortBy("none");
      setApiFilters(null);
    }
    prevCategoryIdRef.current = categoryId;
  }, [categoryId]);

  useEffect(() => {
    if (!isInitialized) return;
    if (!categoryId) {
      // Still looking up the website's default category — keep the skeleton.
      if (categoryPending) { setLoading(true); return; }
      // No category resolved — clear data (error state is shown if the lookup failed)
      setProducts([]);
      setTotalCount(0);
      setLoading(false);
      return;
    }
    const abortController = new AbortController();
    const loadProducts = async () => {
      try {
        setLoading(true);
        setError("");
        const token = authToken;
        if (!token) return;
        const fetchLocale = getClientLang();
        const headers: HeadersInit = { "Content-Type": "application/json", "Authorization": `Bearer ${token}`, "x-locale": fetchLocale };
        const queryString = formatMagentoQueryParams(JSON.parse(debouncedFiltersKey), currentPage, sortBy);
        const url = `/api/category-products?${[queryString, `categoryId=${categoryId}`, `pageSize=${pageSize}`, `lang=${fetchLocale}`].filter(Boolean).join("&")}`;
        const __t0 = performance.now();
        const res = await fetch(url, { headers, signal: abortController.signal });
        if (!res.ok) {
          if (res.status === 401) { localStorage.removeItem("token"); redirectToLogin(router); return; }
          if (res.status === 422) {
            // A filter in the URL that Magento has no filter for — say which, never ignore it.
            const body = await res.json().catch(() => null);
            const codes: string[] = Array.isArray(body?.unsupported_filters) ? body.unsupported_filters : [];
            if (abortController.signal.aborted) return;
            setProducts([]);
            setTotalCount(0);
            setError(`${t("products.loadFailed")}${codes.length ? ` (${codes.join(", ")})` : ""}`);
            return;
          }
          throw new Error(`API Error: ${res.status}`);
        }
        const data = await res.json();
        console.log(`[products-timing] category-products → ${res.status} in ${Math.round(performance.now() - __t0)}ms (X-Cache: ${res.headers.get("x-cache") || "n/a"})`);
        const productArray = Array.isArray(data.products) ? data.products : (Array.isArray(data.items) ? data.items : []);
        const total = typeof data.total_count === "number" ? data.total_count : productArray.length;

        const mappedProducts = productArray.map((p: any) => {
          const finalPrice = Number(p.final_price || p.special_price || p.price || 0);
          const potentialOldPrice = Number(p.price || p.regular_price || p.original_price || p.old_price || 0);
          const originalPrice = potentialOldPrice > finalPrice ? potentialOldPrice : 0;
          return { ...p, final_price: finalPrice, original_price: originalPrice };
        });

        if (abortController.signal.aborted) return;
        setProducts(mappedProducts);
        setTotalCount(total);
        if (Array.isArray(data.filters)) setApiFilters(data.filters);
      } catch (err: unknown) {
        if (err instanceof Error && err.name === "AbortError") return;
        // A failed request is NOT an empty category — show an error with a retry instead.
        setProducts([]);
        setTotalCount(0);
        setError(t("products.loadFailed"));
        console.error(err);
      } finally {
        if (!abortController.signal.aborted) setLoading(false);
      }
    };
    loadProducts();
    return () => abortController.abort();
  }, [router, currentPage, pageSize, debouncedFiltersKey, sortBy, isInitialized, categoryId, categoryPending, authToken, reloadKey]);


  // Ask Magento for the selected website's category (menu landing). No id → clear error.
  function resolveWebsiteCategory() {
    setCategoryPending(true);
    setError("");
    getDefaultCategoryId(locale).then((id) => {
      setCategoryId(id);
      // Magento returned no category for this website — say so, never guess an id.
      if (!id) setError(t("products.noCategory"));
    }).finally(() => setCategoryPending(false));
  }

  const renderLoadError = () => (
    <div role="alert" className="flex flex-col items-center justify-center gap-3 py-20 text-center">
      <AlertTriangle className="w-6 h-6 text-brand-yellow-dark" aria-hidden="true" />
      <p className="text-xs font-black text-gray-600 uppercase tracking-widest">{error}</p>
      <button
        type="button"
        onClick={() => {
          setError("");
          // No category yet → ask Magento again; otherwise just re-run the product request.
          if (!categoryId) resolveWebsiteCategory();
          else setReloadKey((k) => k + 1);
        }}
        className="btn-primary"
      >
        {t("common.tryAgain")}
      </button>
    </div>
  );

  const handleFilterChange = useCallback(
    (filters: Record<string, string[]>, labels: Record<string, { value: string; label: string }[]>) => {
      setSelectedFilters(filters);
      setSelectedFilterLabels(labels);
      setCurrentPage(1);
    }, [],
  );

  const clearAllFilters = () => { setSelectedFilters({}); setSelectedFilterLabels({}); setIsFavorite(false); setCurrentPage(1); setBarSize(EMPTY_SIZE); };

  const removeSpecificFilter = (code: string, value: string) => {
    const nextFilters = { ...selectedFilters };
    nextFilters[code] = (nextFilters[code] || []).filter(v => v !== value);
    if (nextFilters[code].length === 0) delete nextFilters[code];
    const nextLabels = { ...selectedFilterLabels };
    if (nextLabels[code]) { nextLabels[code] = nextLabels[code].filter(l => l.value !== value); if (nextLabels[code].length === 0) delete nextLabels[code]; }
    setSelectedFilters(nextFilters);
    setSelectedFilterLabels(nextLabels);
    setCurrentPage(1);
  };

  // Active filter chips — width / height / rim from the size search show as ONE chip
  // in Magento's size format ("215/65 R16", "195 R14" when there is no height).
  const filterChips = useMemo(() => {
    const first = (code: string) => selectedFilterLabels[code]?.[0]?.label || "";
    const w = first("width"), h = first("height"), r = first("rim");
    const chips: { key: string; label: string; remove: () => void }[] = [];
    if (w || h || r) {
      // Magento's selected values as they are: "215/65 R16", "195/None R15".
      const label = [[w, h].filter(Boolean).join("/"), r ? `R${r}` : ""].filter(Boolean).join(" ");
      chips.push({ key: "size", label, remove: () => removeSizeFilter() });
    }
    Object.entries(selectedFilterLabels).forEach(([code, items]) => {
      if (SIZE_CODES.includes(code)) return;
      items.forEach((item) => chips.push({ key: `${code}-${item.value}`, label: item.label, remove: () => removeSpecificFilter(code, item.value) }));
    });
    return chips;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedFilterLabels, selectedFilters]);

  const removeSizeFilter = () => {
    const nextFilters = { ...selectedFilters };
    const nextLabels = { ...selectedFilterLabels };
    SIZE_CODES.forEach((c) => { delete nextFilters[c]; delete nextLabels[c]; });
    setBarSize(EMPTY_SIZE);
    setSelectedFilters(nextFilters);
    setSelectedFilterLabels(nextLabels);
    setCurrentPage(1);
  };

  // Sidebar groups: Magento's layered navigation minus the size-bar groups (chosen in the bottom bar).
  const sidebarFilters = useMemo(
    () => (Array.isArray(apiFilters) ? apiFilters.filter((g: any) => !SIZE_CODES.includes(g?.code)) : apiFilters),
    [apiFilters],
  );

  const handleAddToCart = useCallback(async (product: any) => {
    const sku = product.sku;
    if (loadingRef.current.has(sku)) return;
    loadingRef.current.add(sku);
    setLoadingSkus(new Set(loadingRef.current));
    showLoading(t("cart.processingAddToCart"));
    try {
      const qty = productQtys[sku] || 1;
      await addToCart(sku, qty);
      setAddedProduct(product);
      setIsAddedPopupOpen(true);
      setJustAdded(sku);
      setTimeout(() => setJustAdded(null), 2000);
    } catch (err: unknown) {
      if (err instanceof Error && err.message === "401") {
        localStorage.removeItem("token");
        router.replace(lp("/customer/account/login"));
      } else {
        const msg = err instanceof Error ? err.message : t("cart.updateFailed");
        toast.error(msg);
        console.error("[AddToCart]", msg);
      }
    } finally {
      loadingRef.current.delete(sku);
      setLoadingSkus(new Set(loadingRef.current));
      hideLoading();
    }
  }, [addToCart, router, productQtys, showLoading, hideLoading]);

  const getStockBadge = (product: any) => {
    const label = product?.stock_label === "Available" ? t("stock.available") : product?.stock_label === "Not Available" ? t("stock.not_available") : product?.stock_label === "Limited" ? t("stock.limited") : product?.stock_label || (product?.is_in_stock ? t("stock.available") : t("stock.not_available"));
    const apiColor = product?.stock_color?.toLowerCase() || (product?.is_in_stock ? "green" : "red");
    const colorClass = apiColor === "green" ? "bg-green-500" : apiColor === "yellow" ? "bg-brand-yellow" : "bg-red-500";
    return (
      <div className="flex flex-col items-center justify-center text-center gap-1">
        <span className={`w-4 h-4 rounded-full border border-gray-100 shadow-sm ${colorClass}`} />
        <span className="text-caption font-semibold text-black/80 uppercase leading-none mt-1">
          {label}
        </span>
      </div>
    );
  };

  const SORTABLE_HEADERS: Record<string, "brand" | "name" | "size" | "pattern" | "year" | "origin" | "stock" | "price" | null> = {
    "m.brand": "brand",
    "m.name": "name",
    "m.size": "size",
    "m.pattern": "pattern",
    "m.year": "year",
    "m.origin": "origin",
    "m.image": null,
    "m.offer": null,
    "m.stock": "stock",
    "m.price": "price",
  };

  const cycleSort = (field: "brand" | "name" | "size" | "pattern" | "year" | "origin" | "stock" | "price") => {
    setSortBy(prev => {
      if (prev === `${field}-asc`) return `${field}-desc`;
      if (prev === `${field}-desc`) return "none";
      return `${field}-asc`;
    });
    setCurrentPage(1);
  };

  const SortIcon = ({ field }: { field: string }) => {
    if (sortBy === `${field}-asc`) return <ChevronUp size={14} strokeWidth={2.5} className="text-brand-yellow" />;
    if (sortBy === `${field}-desc`) return <ChevronDown size={14} strokeWidth={2.5} className="text-brand-yellow" />;
    return <ChevronsUpDown size={14} strokeWidth={2} className="text-black/30" />;
  };

  const stockTier = (p: any): number => {
    const outOfStock = p.is_in_stock === false
      || p.stock_label === "Not Available"
      || p.stock_status === "Out of Stock"
      || p.stock_status === "Not Available"
      || Number(p.stock_qty || 0) <= 0;
    if (outOfStock) return 2;
    if (Number(p.stock_qty || 0) > 0 && Number(p.stock_qty) <= 10) return 1;
    return 0;
  };

  const cmpStr = (a: string, b: string) => a.localeCompare(b, undefined, { sensitivity: "base" });

  const sortedProducts = useMemo(() => {
    let result = [...products];
    if (isFavorite) result = result.filter(p => favIds.includes(p.product_id));
    const selectedOffers = selectedFilters["offers"];
    if (selectedOffers?.length) result = result.filter(p => p?.offer && selectedOffers.some((o: string) => o === p.offer));
    // Width / height / rim are filtered by Magento itself (sent to kleverCategoryProducts), exactly as
    // on Magento's site — no second filter here (it dropped sizes like "17.5X06.0 R17.5").
    switch (sortBy) {
      case "price-asc": return result.sort((a, b) => (a.final_price ?? 0) - (b.final_price ?? 0));
      case "price-desc": return result.sort((a, b) => (b.final_price ?? 0) - (a.final_price ?? 0));
      case "brand-asc": return result.sort((a, b) => cmpStr(a.brand ?? "", b.brand ?? ""));
      case "brand-desc": return result.sort((a, b) => cmpStr(b.brand ?? "", a.brand ?? ""));
      case "name-asc": return result.sort((a, b) => cmpStr(a.name ?? "", b.name ?? ""));
      case "name-desc": return result.sort((a, b) => cmpStr(b.name ?? "", a.name ?? ""));
      case "size-asc": return result.sort((a, b) => cmpStr(a.tyre_size ?? "", b.tyre_size ?? ""));
      case "size-desc": return result.sort((a, b) => cmpStr(b.tyre_size ?? "", a.tyre_size ?? ""));
      case "pattern-asc": return result.sort((a, b) => cmpStr(a.pattern ?? "", b.pattern ?? ""));
      case "pattern-desc": return result.sort((a, b) => cmpStr(b.pattern ?? "", a.pattern ?? ""));
      case "year-asc": return result.sort((a, b) => cmpStr(a.year ?? "", b.year ?? ""));
      case "year-desc": return result.sort((a, b) => cmpStr(b.year ?? "", a.year ?? ""));
      case "origin-asc": return result.sort((a, b) => cmpStr(a.origin ?? "", b.origin ?? ""));
      case "origin-desc": return result.sort((a, b) => cmpStr(b.origin ?? "", a.origin ?? ""));
      case "stock-asc": return result.sort((a, b) => stockTier(a) - stockTier(b));
      case "stock-desc": return result.sort((a, b) => stockTier(b) - stockTier(a));
      default: return result;
    }
  }, [products, sortBy, isFavorite, favIds, selectedFilters]);

  // Dynamic action-column visibility: include the column only if the current
  // page has at least one product with is_action === "Yes". Otherwise the
  // whole column (header + cells + colgroup width + colSpan) is omitted.
  const showActionColumn = useMemo(
    () => (!shouldHideCartActions || isSalesPerson) && products.some((p: any) => p?.is_action === "Yes"),
    [products, shouldHideCartActions, isSalesPerson]
  );
  // The Autoono website sells lubricants: its table has the Autoono columns instead of the tyre ones.
  const isAutoono = isAutoonoStore(toStoreCode(locale));
  const baseHeaderKeys: readonly string[] = isAutoono ? AUTOONO_HEADER_KEYS : BASE_HEADER_KEYS;
  const baseColWidths: readonly string[] = isAutoono ? AUTOONO_COL_WIDTHS : BASE_COL_WIDTHS;
  // Autoono: every product has actions, so the Action column is part of the layout from the first frame (while the
  // products load too) — otherwise the other columns would be squeezed when it appears with the data.
  const actionColumn = showActionColumn || (isAutoono && loading && (!shouldHideCartActions || isSalesPerson));
  const headerKeys: readonly string[] = actionColumn
    ? [...baseHeaderKeys, ACTION_HEADER_KEY]
    : baseHeaderKeys;
  const colWidths: readonly string[] = actionColumn
    ? [...baseColWidths, isAutoono ? AUTOONO_ACTION_COL_WIDTH : ACTION_COL_WIDTH]
    : baseColWidths;
  // The badge on "Filter options" counts only what was chosen there; a size picked with the "Search" button (width / height / rim) is not counted.
  const filterOptionsCount = Object.keys(selectedFilters).filter((k) => {
    const fromSearch = (k === "width" || k === "height" || k === "rim") && !!barSize[k] && selectedFilters[k]?.[0] === barSize[k];
    return !fromSearch;
  }).length;
  const totalColumns = headerKeys.length;
  const displayCount = totalCount;
  const totalPages = Math.ceil(displayCount / pageSize);

  const handleHorizontalSearch = useCallback((width: string, height: string, rim: string) => {
    setBarSize({ width, height, rim });
    // A size search starts fresh: every filter that was already applied (Item Code, Brand, …, and
    // the Favourite products view) is removed first, then only the chosen size is applied — the same
    // as searching from the header. With no size chosen (the bar's Reset) only the size is removed.
    const startFresh = !!(width || height || rim);
    if (startFresh) setIsFavorite(false);
    setSelectedFilters(prev => {
      const nf: Record<string, string[]> = startFresh ? {} : { ...prev };
      delete nf["color"];
      delete nf["tyre_size"];
      if (width) nf["width"] = [width]; else delete nf["width"];
      if (height) nf["height"] = [height]; else delete nf["height"];
      if (rim) nf["rim"] = [rim]; else delete nf["rim"];
      return nf;
    });
    setSelectedFilterLabels(prev => {
      const nl: Record<string, { value: string; label: string }[]> = startFresh ? {} : { ...prev };
      delete nl["color"];
      delete nl["tyre_size"];
      if (width) nl["width"] = [{ value: width, label: width }]; else delete nl["width"];
      if (height) nl["height"] = [{ value: height, label: height }]; else delete nl["height"];
      if (rim) nl["rim"] = [{ value: rim, label: rim }]; else delete nl["rim"];
      return nl;
    });
    setCurrentPage(1);
  }, [setBarSize]);

  /* ══════════════════════════════════════════════════════════════
     MOBILE PRODUCT CARD
  ══════════════════════════════════════════════════════════════ */
  const renderProductCard = (product: any, index: number) => {
    const brandName = product?.brand || (product?.name ? product.name.split(' ')[0] : "N/A");
    const isOutOfStock = product.stock_status === "Not Available" || Number(product?.stock_qty ?? 0) <= 0;
    const stockLabel = product?.stock_label === "Available" ? t("stock.available") : product?.stock_label === "Not Available" ? t("stock.not_available") : product?.stock_label === "Limited" ? t("stock.limited") : product?.stock_label || (product?.is_in_stock ? t("stock.available") : t("stock.not_available"));
    const stockColor = product?.stock_color?.toLowerCase() || (product?.is_in_stock ? "green" : "red");
    const dotColor = stockColor === "green" ? "bg-green-500" : stockColor === "yellow" ? "bg-brand-yellow" : "bg-red-500";

    return (
      <div key={index} className="relative bg-white rounded-lg border border-gray-100 shadow-sm p-2.5 sm:p-3 flex flex-col gap-1.5">
        {/* Top: content left + image right */}
        <div className="flex gap-2.5">
          <div className="flex-1 min-w-0">
            <p className="text-caption font-bold text-gray-400 uppercase tracking-wider">{brandName}</p>
            <p className="text-body-sm md:text-body font-black text-gray-900 leading-tight mt-0.5 truncate">{isAutoono ? (product?.name || "—") : (product?.pattern || product?.name || "—")}</p>
            <div className="flex items-center gap-1.5 mt-1">
              {!isAutoono && <span dir="ltr" className="text-body-sm font-bold text-black">{product?.tyre_size || "—"}</span>}
              {!isAutoono && <div onClick={() => setSelectedProduct(product)} className="w-4 h-4 bg-gray-900 rounded-full flex items-center justify-center text-micro font-bold text-white cursor-pointer hover:bg-brand-yellow hover:text-on-brand transition-all shadow-sm active:scale-95 flex-shrink-0">i</div>}
              {!isAutoono && product?.origin && <span className="text-label text-gray-400 font-normal">{t(`data.${product.origin}`) !== `data.${product.origin}` ? t(`data.${product.origin}`) : product.origin}</span>}
              {!isAutoono && product?.year && <span className="text-label text-gray-400 font-mono font-normal">{product.year}</span>}
            </div>
            <div className="flex items-center gap-1.5 mt-1.5">
              <span className={`w-2 h-2 rounded-full ${dotColor}`}></span>
              <span className="text-caption font-bold text-gray-600 uppercase">{stockLabel}</span>
            </div>
            {!isAutoono && product?.offer && <p className="text-caption font-bold text-red-600 uppercase mt-1">{product.offer}</p>}
          </div>
          <div
            className="w-12 h-12 sm:w-14 sm:h-14 flex-shrink-0 rounded-lg border border-gray-100 overflow-hidden bg-gray-50 flex items-center justify-center cursor-pointer"
            onClick={() => { if (isValidImageUrl(product?.image_url)) { setSelectedImage(product.image_url); setPreviewProduct(product); setIsImageModalOpen(true); } }}
          >
            {isValidImageUrl(product?.image_url) ? (
              <img src={product.image_url} alt={product.name} className="w-full h-full object-contain" />
            ) : (
              <ImageIcon size={20} className="text-gray-300" />
            )}
          </div>
        </div>
        {/* Bottom: price left + actions right */}
        <div className="flex items-center justify-between border-t border-gray-100 pt-2 gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <div className="flex flex-col">
              {product.original_price && product.original_price > product.final_price ? (
                <>
                  <span className="text-caption font-medium text-gray-400">
                    <Price amount={product.original_price} className="font-medium line-through" />
                  </span>
                  <span className="text-body font-bold text-black rubik-sans truncate">
                    <Price amount={product.final_price} />
                  </span>
                </>
              ) : (
                <span className="text-body font-bold text-black rubik-sans truncate">
                  <Price amount={product?.final_price || 0} />
                </span>
              )}
            </div>
          </div>
          <div className="flex items-center gap-1 flex-shrink-0">
            {product?.can_add_to_quote && <AddToQuoteButton sku={product.sku} qty={productQtys[product.sku] || 1} />}
            {!shouldHideCartActions && String(product?.is_action).toLowerCase() === "yes" && (
              !isOutOfStock ? (
                <>
                  <input
                    type="text"
                    value={productQtys[product.sku] || 1}
                    onChange={(e) => {
                      const val = e.target.value.replace(/\D/g, "");
                      handleQtyChange(product.sku, parseInt(val) || 1);
                    }}
                    onClick={(e) => (e.target as HTMLInputElement).select()}
                    onKeyDown={(e) => { if (e.key === "Enter" && !product?.hide_buy_now) handleAddToCart(product); }}
                    className="w-9 h-9 flex-shrink-0 border border-gray-300 rounded-none text-label font-semibold text-black bg-white text-center outline-none focus:border-brand-yellow transition-colors"
                  />
                  {!product?.hide_buy_now && (
                  <button
                    onClick={() => handleAddToCart(product)}
                    disabled={loadingSkus.has(product.sku)}
                    className={`w-9 h-9 flex-shrink-0 rounded-none flex items-center justify-center shadow-md active:scale-95 cursor-pointer ${justAdded === product.sku ? "bg-green-500 text-white" : "bg-brand-yellow text-on-brand"}`}
                  >
                    {justAdded === product.sku ? <Check size={14} strokeWidth={3} /> : <ShoppingCart size={15} strokeWidth={2.5} />}
                  </button>
                  )}
                </>
              ) : (
                <button
                  onClick={() => { setInquiryProduct(product); setIsInquiryModalOpen(true); }}
                  className="h-9 px-2.5 bg-brand-yellow text-on-brand rounded-none flex items-center gap-1.5 text-label font-black uppercase shadow-sm active:scale-95 cursor-pointer flex-shrink-0"
                >
                  <Info size={14} strokeWidth={2.5} />
                </button>
              )
            )}
            {(!shouldHideCartActions || isSalesPerson) && (
              <button
                onClick={() => toggleFavorite(product)}
                disabled={loadingSkus.has(product.sku)}
                className={`w-9 h-9 rounded-none flex items-center justify-center active:scale-95 cursor-pointer flex-shrink-0 ${favIds.includes(product.product_id) ? "bg-brand-yellow text-on-brand" : "bg-gray-100 text-gray-400"}`}
              >
                <Star size={16} fill={favIds.includes(product.product_id) ? "currentColor" : "none"} strokeWidth={2.5} />
              </button>
            )}
          </div>
        </div>
        {loadingSkus.has(product.sku) && (
          <div className="absolute inset-0 bg-white/80 rounded-lg z-10 flex items-center justify-center">
            <CardSpinner />
          </div>
        )}
      </div>
    );
  };

  /* ══════════════════════════════════════════════════════════════
     PAGINATION (shared)
  ══════════════════════════════════════════════════════════════ */
  const renderPagination = (compact = false) => {
    const show = !loading && displayCount > 0;
    return (
      <div className={`flex items-center justify-between max-sm:flex-wrap max-sm:justify-center max-sm:gap-3 ${compact ? 'py-3 px-1' : 'px-6 h-[52px] border-t border-gray-100 bg-gray-50/30'} ${show ? 'opacity-100' : 'opacity-0'} transition-opacity`}>
        <PageSizeSelect value={pageSize} onChange={(n) => { setPageSize(n); setCurrentPage(1); }} />
        {(() => {
          // Page buttons only when the records do not fit on one page (a single page "1" is of no use).
          if (totalPages <= 1) return null;
          // Simple sliding window: always show 5 buttons that slide with currentPage
          const maxVisible = 5;
          const tp = totalPages || 1;
          let start = Math.max(1, currentPage - Math.floor(maxVisible / 2));
          let end = start + maxVisible - 1;
          if (end > tp) { end = tp; start = Math.max(1, end - maxVisible + 1); }

          const pages: number[] = [];
          for (let p = start; p <= end; p++) pages.push(p);

          return (
            <div className="flex items-center gap-1 md:gap-1.5">
              <button disabled={currentPage === 1} onClick={() => setCurrentPage(p => p - 1)} className={`border border-gray-200 rounded-sm bg-white disabled:opacity-30 ${compact ? 'p-1.5' : 'p-2'}`}>{isRtl ? <ChevronRight size={compact ? 14 : 16} /> : <ChevronLeft size={compact ? 14 : 16} />}</button>
              {pages.map(p => (
                <button key={p} onClick={() => setCurrentPage(p)} className={`rounded-sm font-bold ${compact ? 'w-8 h-8 text-label' : 'w-9 h-9 text-xs'} ${currentPage === p ? "bg-brand-yellow text-on-brand" : "bg-white text-gray-400 border border-gray-200"}`}>{p}</button>
              ))}
              <button disabled={currentPage === tp} onClick={() => setCurrentPage(p => p + 1)} className={`border border-gray-200 rounded-sm bg-white disabled:opacity-30 ${compact ? 'p-1.5' : 'p-2'}`}>{isRtl ? <ChevronLeft size={compact ? 14 : 16} /> : <ChevronRight size={compact ? 14 : 16} />}</button>
            </div>
          );
        })()}
      </div>
    );
  };

  /* ══════════════════════════════════════════════════════════════
     RENDER
  ══════════════════════════════════════════════════════════════ */
  return (
    <>
      <Suspense fallback={null}><SearchParamsReader onParams={handleParams} /></Suspense>
      <div className="flex">
        {/* Desktop Sidebar Track */}
        <div className="hidden xl:flex flex-col flex-shrink-0 self-stretch bg-white border-r border-gray-200">
          <SidebarFilter
            onFilterChange={handleFilterChange}
            selectedFilters={selectedFilters}
            isCollapsed={isSidebarCollapsed}
            setIsCollapsed={setIsSidebarCollapsed}
            initialFilters={loading && apiFilters === null ? null : sidebarFilters}
          />
        </div>

        {/* Mobile Filter Drawer */}
        <Drawer isOpen={isMobileFilterOpen} onClose={() => setIsMobileFilterOpen(false)}>
          <div className="flex flex-col h-full" dir={isRtl ? "rtl" : "ltr"}>
            <div className="bg-brand-yellow h-[56px] px-5 flex items-center justify-between flex-shrink-0">
              <h2 className="text-body-lg font-black text-on-brand uppercase tracking-tight">{t("m.filter-options")}</h2>
              {Object.keys(selectedFilters).length > 0 && (
                <button onClick={() => { clearAllFilters(); setIsMobileFilterOpen(false); }} className="text-label font-bold text-black/70 uppercase underline mr-10 rtl:mr-0 rtl:ml-10">{t("m.clear-all")}</button>
              )}
            </div>
            <div className="flex-1 overflow-y-auto">
              {/* Render SidebarFilter content directly — override its aside wrapper via CSS */}
              <div className="[&>aside]:!w-full [&>aside]:!h-auto [&>aside]:!static [&>aside]:!border-0 [&>aside]:!overflow-visible [&>aside>div]:!static [&>aside>div]:!h-auto [&>aside>div:first-child]:!hidden">
                <SidebarFilter onFilterChange={(f, l) => { handleFilterChange(f, l); setIsMobileFilterOpen(false); }} selectedFilters={selectedFilters} isCollapsed={false} setIsCollapsed={() => { }} initialFilters={loading && apiFilters === null ? null : sidebarFilters} />
              </div>
            </div>
            <div className="p-4 border-t border-gray-100 flex-shrink-0">
              <button onClick={() => setIsMobileFilterOpen(false)} className="w-full h-[44px] bg-black text-white font-black uppercase text-body-sm tracking-widest rounded-sm active:scale-95 cursor-pointer">
                {t("m.apply-filters")}
              </button>
            </div>
          </div>
        </Drawer>

        {/* Mobile Search Drawer */}
        <Drawer isOpen={isMobileSearchOpen} onClose={() => setIsMobileSearchOpen(false)}>
          <div className="flex flex-col h-full" dir={isRtl ? "rtl" : "ltr"}>
            <div className="bg-brand-yellow h-[56px] px-5 flex items-center flex-shrink-0">
              <h2 className="text-body-lg font-black text-on-brand uppercase tracking-tight">{t("m.search-by-size")}</h2>
            </div>
            <div className="flex-1 overflow-y-auto p-5">
              <HorizontalFilter vertical onSearch={(w, h, r) => { handleHorizontalSearch(w, h, r); if (w || h || r) setIsMobileSearchOpen(false); }} initialValues={barSize} />
            </div>
          </div>
        </Drawer>

          <div className={`flex-1 flex flex-col w-full relative ${isAutoono ? "" : "xl:pb-[90px]"} px-3 sm:px-4 lg:px-6 xl:px-0 pt-3 sm:pt-4 lg:pt-5 xl:pt-0`}>

            {/* ── MOBILE CONTROLS ── */}
            <div className="xl:hidden flex flex-col gap-2 mb-3">
              {/* Controls: 2 cols on mobile, 4 cols on tablet */}
              <div className={`grid grid-cols-2 gap-2 ${isAutoono ? "sm:grid-cols-3" : "sm:grid-cols-4"}`}>
                {(!shouldHideCartActions || isSalesPerson) && (
                  <button onClick={() => router.push(lp("/wishlist"))} className="h-[44px] bg-white border border-gray-200 rounded-sm flex items-center justify-center gap-2 text-label font-bold uppercase tracking-wider shadow-sm active:scale-95 cursor-pointer">
                    <Star className="w-4 h-4 fill-black text-black" /> {t("m.favourite-products")}
                  </button>
                )}
                {!isAutoono && <button onClick={() => setIsMobileSearchOpen(true)} className="h-[44px] bg-brand-yellow rounded-sm flex items-center justify-center gap-2 text-label font-bold uppercase tracking-wider shadow-sm active:scale-95 cursor-pointer">
                  <Search className="w-4 h-4" /> {t("m.search")}
                </button>}
                <div className="relative">
                  <button onClick={() => setIsMobileSortOpen((prev) => !prev)} className="w-full h-[44px] bg-white border border-gray-200 rounded-sm flex items-center justify-center gap-2 text-label font-bold uppercase tracking-wider shadow-sm active:scale-95 cursor-pointer">
                    <ChevronDown className="w-4 h-4" />
                    <span className="truncate">{sortBy === "none" ? t("products.sortByDefault") : sortBy === "price-asc" ? t("products.sortByLowToHigh") : t("products.sortByHighToLow")}</span>
                  </button>
                  {isMobileSortOpen && (
                    <>
                      <div className="fixed inset-0 z-[190]" onClick={() => setIsMobileSortOpen(false)} />
                      <div className="absolute top-full left-0 mt-1 w-full min-w-max bg-white rounded-xl shadow-xl border border-gray-100 z-[200] py-1 overflow-hidden" dir={isRtl ? "rtl" : "ltr"}>
                        <div className="flex flex-col py-1">
                          {[
                            { value: "none", label: t("products.sortByDefault") },
                            { value: "price-asc", label: t("products.sortByLowToHigh") },
                            { value: "price-desc", label: t("products.sortByHighToLow") },
                          ].map((opt) => (
                            <button
                              key={opt.value}
                              onClick={() => { setSortBy(opt.value); setIsMobileSortOpen(false); }}
                              className={`px-4 py-2.5 text-xs font-semibold ltr:text-left rtl:text-right flex items-center justify-between gap-4 transition-colors ${sortBy === opt.value ? "bg-brand-yellow/10 text-black" : "text-gray-700 hover:bg-gray-50"}`}
                            >
                              <span>{opt.label}</span>
                              {sortBy === opt.value && <Check size={14} className="text-brand-yellow" strokeWidth={3} />}
                            </button>
                          ))}
                        </div>
                      </div>
                    </>
                  )}
                </div>
                <button onClick={() => setIsMobileFilterOpen(true)} className="h-[44px] bg-white border border-gray-200 rounded-sm flex items-center justify-center gap-2 text-label font-bold uppercase tracking-wider shadow-sm active:scale-95 cursor-pointer">
                  <Filter className="w-4 h-4" /> {t("m.filter-options")}
                  {filterOptionsCount > 0 && <span className="w-5 h-5 bg-brand-yellow rounded-full text-caption font-black text-on-brand flex items-center justify-center">{filterOptionsCount}</span>}
                </button>
              </div>
              {/* Active filter chips */}
              {Object.keys(selectedFilterLabels).length > 0 && (
                <div className="flex items-center gap-1.5 overflow-x-auto custom-scrollbar-hide py-1">
                  {filterChips.map((chip) => (
                    <div key={chip.key} className="flex items-center gap-1 bg-gray-100 px-2.5 py-1 rounded-full text-caption font-bold text-gray-700 whitespace-nowrap flex-shrink-0">
                      <span dir="ltr">{chip.label}</span> <button onClick={chip.remove} className="text-gray-400"><X size={12} /></button>
                    </div>
                  ))}
                  <button onClick={clearAllFilters} className="text-caption font-black text-red-500 uppercase whitespace-nowrap flex-shrink-0 px-2">{t("m.clear-all")}</button>
                </div>
              )}
            </div>

            {/* ── MOBILE/TABLET CARD LIST ── */}
            <div className="lg:hidden grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {loading ? <MobileCardShimmer /> : error ? (
                <div className="flex-1 col-span-full">{renderLoadError()}</div>
              ) : sortedProducts.length === 0 ? (
                <div className="flex-1 flex items-center justify-center py-20 col-span-full"><p className="text-xs font-black text-gray-400 uppercase tracking-widest">{t("products.noProducts")}</p></div>
              ) : sortedProducts.map((p, i) => renderProductCard(p, i))}
            </div>
            <div className="lg:hidden">{renderPagination(true)}</div>

            {/* ── DESKTOP CONTROLS + TABLE ── */}
            <div className="hidden lg:flex flex-col bg-white rounded-lg xl:rounded-l-none shadow-sm border border-gray-200 xl:border-l-0 overflow-hidden">
              {/* Desktop header */}
              <div className="hidden xl:flex px-6 py-4 border-b border-gray-100 justify-between items-center gap-4 min-h-[60px]">
                <div className="flex items-center gap-4">
                  {(!shouldHideCartActions || isSalesPerson) && (
                    <button
                      onClick={() => router.push(lp("/wishlist"))}
                      className="h-10 px-4 bg-white border border-gray-200 text-black flex items-center justify-center gap-2 text-xs font-bold uppercase tracking-wider hover:bg-gray-50 hover:border-gray-300 transition-all active:scale-95 cursor-pointer rounded-md shadow-sm"
                    >
                      <Star className="w-4 h-4 fill-black text-black" /> {t("sidebar.favoriteProducts")}
                    </button>
                  )}
                  <div className="flex flex-1 items-center gap-2 overflow-x-auto custom-scrollbar-hide max-w-[800px]">
                    {isFavorite && (
                      <div className="flex items-center gap-1.5 bg-brand-yellow border border-brand-yellow-dark px-3 py-1.5 rounded-full text-body-sm font-bold text-on-brand shadow-sm flex-shrink-0">
                        {t("sidebar.favoriteProducts")} <button onClick={() => setIsFavorite(false)} className="hover:text-red-700"><X size={14} /></button>
                      </div>
                    )}
                    {filterChips.map((chip) => (
                      <div key={chip.key} className="flex items-center gap-1 bg-white border border-gray-200 px-4 py-2 rounded-full text-body-sm font-bold text-gray-700 shadow-sm whitespace-nowrap flex-shrink-0">
                        <span dir="ltr">{chip.label}</span> <button onClick={chip.remove} className="hover:text-red-500 text-gray-400"><X size={14} strokeWidth={2.5} /></button>
                      </div>
                    ))}
                  </div>
                  {Object.keys(selectedFilters).length > 0 && (
                    <button onClick={clearAllFilters} className="text-caption font-black text-red-500 uppercase flex items-center gap-1.5 bg-red-50 px-2.5 py-1 rounded-full flex-shrink-0"><X size={12} strokeWidth={3} /> {t("m.clear")}</button>
                  )}
                </div>
                <PortalDropdown
                  value={sortBy}
                  onChange={setSortBy}
                  options={[{ label: t("products.sortByDefault"), value: "none" }, { label: t("products.sortByLowToHigh"), value: "price-asc" }, { label: t("products.sortByHighToLow"), value: "price-desc" }]}
                  minWidth={180}
                  compact
                />
              </div>

              {/* Desktop table area */}
              <div className="flex-1 overflow-x-auto">
                <table className="w-full border-collapse table-auto xl:table-fixed xl:min-w-[900px]">
                  <TableColGroup widths={colWidths} />
                  <thead className="sticky top-0 z-20">
                    <tr className="bg-gray-50 border-b-2 border-gray-200">
                      {headerKeys.map(key => {
                        const field = SORTABLE_HEADERS[key];
                        if (!field) {
                          return (
                            <th key={key} className="px-1.5 lg:px-2 xl:px-4 py-2 md:py-3 text-label font-semibold text-black uppercase tracking-wide xl:tracking-widest text-center">{t(key)}</th>
                          );
                        }
                        return (
                          <th key={key} className="px-1.5 lg:px-2 xl:px-4 py-2 md:py-3 text-label font-semibold text-black tracking-wide xl:tracking-widest text-center">
                            <button
                              type="button"
                              onClick={() => cycleSort(field)}
                              className="inline-flex flex-wrap items-center justify-center gap-1 select-none hover:text-brand-yellow transition-colors cursor-pointer uppercase tracking-widest"
                              aria-label={`Sort by ${t(key)}`}
                            >
                              <span>{t(key)}</span>
                              <SortIcon field={field} />
                            </button>
                          </th>
                        );
                      })}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-50">
                    {loading ? (
                      <ShimmerRows columnCount={totalColumns} autoono={isAutoono} rows={pageSize} />
                    ) : error ? (
                      <tr>
                        <td colSpan={totalColumns}>{renderLoadError()}</td>
                      </tr>
                    ) : sortedProducts.length === 0 ? (
                      <tr>
                        <td colSpan={totalColumns} className="py-24 text-center">
                          <p className="text-xs font-black text-gray-400 uppercase tracking-[0.2em]">
                            {t("products.noProducts")}
                          </p>
                        </td>
                      </tr>
                    ) : (
                      sortedProducts.map((product, index) => {
                        const brandName = product?.brand || (product?.name ? product.name.split(' ')[0] : "N/A");
                        const isOutOfStock = product.stock_status === "Not Available" || Number(product?.stock_qty ?? 0) <= 0;
                        return (
                          <tr key={index} className={`h-auto md:h-[52px] border-b border-gray-200 hover:bg-brand-yellow/5 transition-all group ${loadingSkus.has(product.sku) ? "opacity-50 pointer-events-none" : ""}`}>
                            <td className="px-1.5 lg:px-2 xl:px-4 text-body-sm font-medium text-black/80 text-center">{t(`data.${brandName}`) !== `data.${brandName}` ? t(`data.${brandName}`) : brandName}</td>
                            {isAutoono ? (
                              <td className="px-1.5 lg:px-2 xl:px-4 text-center">
                                <div className="flex items-center justify-center gap-1.5">
                                  <span className="text-body-sm font-normal text-black leading-tight">{product?.name || "—"}</span>
                                  {/* Info ("i") button hidden on Autoono:
                                  <div onClick={() => setSelectedProduct(product)} className="w-4 h-4 bg-gray-900 rounded-full flex items-center justify-center text-micro font-bold text-white cursor-pointer hover:bg-brand-yellow hover:text-on-brand transition-all shadow-sm flex-shrink-0">i</div>
                                  */}
                                </div>
                              </td>
                            ) : (<>
                            <td className="px-1.5 lg:px-2 xl:px-4 text-center xl:whitespace-nowrap">
                              <div className="flex flex-wrap items-center justify-center gap-1 xl:gap-1.5">
                                <span dir="ltr" className="text-body-sm font-normal text-black">{product?.tyre_size}</span>
                                <div onClick={() => setSelectedProduct(product)} className="w-4 h-4 bg-gray-900 rounded-full flex items-center justify-center text-micro font-bold text-white cursor-pointer hover:bg-brand-yellow hover:text-on-brand transition-all shadow-sm flex-shrink-0">i</div>
                              </div>
                            </td>
                            <td className="px-1.5 lg:px-2 xl:px-4 text-body-sm font-medium text-black/80 text-center">{product?.pattern || "—"}</td>
                            <td className="px-1.5 lg:px-2 xl:px-4 text-body-sm font-normal text-black/60 text-center font-mono">{product?.year || "—"}</td>
                            <td className="px-1.5 lg:px-2 xl:px-4 text-body-sm font-medium text-black/80 text-center">{product?.origin ? (t(`data.${product.origin}`) !== `data.${product.origin}` ? t(`data.${product.origin}`) : product.origin) : "—"}</td>
                            </>)}
                            <td className="px-1.5 lg:px-2 xl:px-4 text-center">
                              <div className="w-10 h-10 mx-auto">
                                {isValidImageUrl(product?.image_url) ? (
                                  <div className="relative w-10 h-10 group/img cursor-pointer" onClick={() => { setSelectedImage(product.image_url); setPreviewProduct(product); setIsImageModalOpen(true); }}>
                                    <img src={product.image_url} alt={product.name} width={40} height={40} className="w-10 h-10 object-contain rounded border border-gray-100 shadow-sm" />
                                    <div className="absolute inset-0 bg-black/50 opacity-0 group-hover/img:opacity-100 transition-all duration-300 flex items-center justify-center rounded">
                                      <div className="w-5 h-5 bg-brand-yellow rounded-full flex items-center justify-center text-on-brand font-semibold text-caption shadow-lg transform scale-50 group-hover/img:scale-100 transition-transform duration-300">+</div>
                                    </div>
                                  </div>
                                ) : (
                                  <div className="w-10 h-10 mx-auto flex items-center justify-center bg-gray-50 rounded border border-gray-100 shadow-sm">
                                    <ImageIcon size={18} className="text-gray-300" />
                                  </div>
                                )}
                              </div>
                            </td>
                            {!isAutoono && <td className="px-1.5 lg:px-2 xl:px-4 text-center">{product.offer ? <span className="text-red-600 font-semibold text-caption uppercase tracking-tight block max-w-[150px] mx-auto">{product.offer}</span> : <span className="text-black/20">—</span>}</td>}
                            <td className="px-1.5 lg:px-2 xl:px-4 text-center">{getStockBadge(product)}</td>
                            <td className="px-1.5 lg:px-2 xl:px-4 text-center whitespace-nowrap">
                              <div className="flex flex-col items-center justify-center">
                                {product.original_price && product.original_price > product.final_price ? (
                                  <>
                                    <span className="text-caption font-semibold text-black/50 mb-0.5">
                                      <Price amount={product.original_price} className="font-semibold line-through" />
                                    </span>
                                    <span className="text-body-sm font-semibold text-black tracking-tight rubik-sans">
                                      <Price amount={product.final_price} />
                                    </span>
                                  </>
                                ) : (
                                  <span className="text-body-sm font-semibold text-black tracking-tight rubik-sans">
                                    <Price amount={product?.final_price || 0} />
                                  </span>
                                )}
                              </div>
                            </td>
                            {showActionColumn && (
                              <td className="px-1 xl:px-2 text-center align-middle xl:min-w-[150px] xl:whitespace-nowrap">
                                {String(product?.is_action).toLowerCase() === "yes" && (
                                  loadingSkus.has(product.sku) ? (
                                    <div className="flex items-center justify-center h-8">
                                      <CardSpinner />
                                    </div>
                                  ) : (
                                    <div className="flex flex-row items-center justify-center gap-0.5 xl:gap-1.5">
                                      {/* Col 1: Qty */}
                                      {product?.can_add_to_quote && <AddToQuoteButton size="sm" sku={product.sku} qty={productQtys[product.sku] || 1} />}
                                      {!shouldHideCartActions && (
                                        !isOutOfStock ? (
                                          <input
                                            type="text"
                                            value={productQtys[product.sku] || 1}
                                            onChange={(e) => {
                                              const val = e.target.value.replace(/\D/g, "");
                                              handleQtyChange(product.sku, parseInt(val) || 0);
                                            }}
                                            className="w-10 h-8 flex-shrink-0 border border-gray-300 rounded-sm text-label font-semibold text-black bg-white shadow-sm text-center outline-none focus:border-brand-yellow transition-colors"
                                            onFocus={(e) => { const t = e.target; setTimeout(() => t.select(), 0); }}
                                            onClick={(e) => (e.target as HTMLInputElement).select()}
                                            onKeyDown={(e) => { if (e.key === "Enter" && !product?.hide_buy_now) handleAddToCart(product); }}
                                          />
                                        ) : (
                                          <div className="w-10 h-8 flex-shrink-0" />
                                        )
                                      )}
                                      {/* Col 2: Cart or Enquiry */}
                                      {!shouldHideCartActions && (
                                        !isOutOfStock ? (
                                          product?.hide_buy_now ? (
                                            <div className="w-9 h-8 flex-shrink-0" />
                                          ) : (
                                          <button onClick={() => handleAddToCart(product)} disabled={loadingSkus.has(product.sku)} className={`w-9 h-8 flex-shrink-0 rounded-sm flex items-center justify-center shadow-md transition-all cursor-pointer ${justAdded === product.sku ? "bg-green-500 text-white" : "bg-brand-yellow hover:bg-brand-yellow-dark text-on-brand"}`}>
                                            {justAdded === product.sku ? <Check size={15} strokeWidth={3} /> : <ShoppingCart size={15} strokeWidth={2.5} />}
                                          </button>
                                          )
                                        ) : (
                                          <button onClick={() => { setInquiryProduct(product); setIsInquiryModalOpen(true); }} className="w-9 h-8 flex-shrink-0 bg-brand-yellow hover:bg-brand-yellow-dark text-on-brand rounded-sm flex items-center justify-center shadow-md active:scale-95 cursor-pointer"><Info size={15} strokeWidth={2.5} /></button>
                                        )
                                      )}
                                      {/* Col 3: Wishlist */}
                                      <button onClick={() => toggleFavorite(product)} disabled={loadingSkus.has(product.sku)} className={`w-9 h-8 flex-shrink-0 rounded-sm flex items-center justify-center shadow-md cursor-pointer ${favIds.includes(product.product_id) ? "bg-brand-yellow text-on-brand" : "bg-white text-black/50 border border-[#ddd]"}`}>
                                        <Star size={15} fill={favIds.includes(product.product_id) ? "currentColor" : "none"} strokeWidth={2.5} />
                                      </button>
                                    </div>
                                  )
                                )}
                              </td>
                            )}
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
              {renderPagination()}
            </div>
          </div>

          {/* Desktop bottom search bar — tyre sizes only, not on Autoono (lubricants) */}
          {!isAutoono && <div className="hidden xl:flex fixed bottom-0 left-0 right-0 z-[40] bg-white border-t-[4px] border-brand-yellow shadow-[0_-10px_30px_rgba(0,0,0,0.12)] h-[90px] items-center transition-all duration-300 translate-y-0">
            <div className={`w-full transition-all duration-300 ${isRtl ? (isSidebarCollapsed ? "pr-[50px] pl-0" : "pr-[300px] pl-0") : (isSidebarCollapsed ? "pl-[50px] pr-0" : "pl-[300px] pr-0")}`}>
              <div className="w-full max-w-[1400px] mx-auto px-4">
                <HorizontalFilter onSearch={handleHorizontalSearch} initialValues={barSize} />
              </div>
            </div>
          </div>}
        </div>
        <NewProductsPopup categoryId={categoryId} />
        <ProductDialog product={selectedProduct} isOpen={!!selectedProduct} onClose={() => setSelectedProduct(null)} />
        <ProductEnquiryModal isOpen={isInquiryModalOpen} productSku={inquiryProduct?.sku || ""} productName={inquiryProduct?.name || ""} productPrice={inquiryProduct?.final_price || 0} onClose={() => { setIsInquiryModalOpen(false); setInquiryProduct(null); }} />
        <AddToCartPopup isOpen={isAddedPopupOpen} product={addedProduct} onClose={() => { setIsAddedPopupOpen(false); setAddedProduct(null); }} />
        <Drawer isOpen={isImageModalOpen && !!selectedImage} onClose={() => setIsImageModalOpen(false)}>
          <div className="flex flex-col h-full bg-white">
            <div className="bg-brand-yellow px-4 md:px-8 py-4 md:py-6 flex items-center justify-center flex-shrink-0">
              <h2 className="text-body-lg md:text-h4 font-semibold text-on-brand text-center uppercase tracking-tight">
                {previewProduct ? (isAutoono ? <span dir="auto">{previewProduct?.name || t("m.preview")}</span> : <span dir="ltr">{previewProduct?.pattern || '-'} - {previewProduct?.tyre_size || '-'}</span>) : t("m.preview")}
              </h2>
            </div>
            <div className="flex-1 overflow-y-auto p-4 md:p-8 flex flex-col items-center justify-center">
              <div className="bg-white flex items-center justify-center min-h-[200px] md:min-h-[400px] w-full">
                <img src={selectedImage} alt={previewProduct ? (isAutoono ? String(previewProduct?.name || "") : `${previewProduct?.pattern} - ${previewProduct?.tyre_size}`) : t("m.preview")} className="max-w-full max-h-[60vh] md:max-h-[75vh] object-contain rounded-lg" />
              </div>
              <button onClick={() => setIsImageModalOpen(false)} className="mt-6 w-full py-3 md:py-4 bg-black text-white font-black uppercase tracking-widest rounded shadow-xl hover:bg-gray-800 text-sm cursor-pointer active:scale-95">{t("m.close")}</button>
            </div>
          </div>
        </Drawer>
      </>
      );
}
