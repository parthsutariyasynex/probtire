import { getClientLang, getClientStoreCode, storePath } from "@/lib/store/client-store";
import { STORE_HEADER } from "@/lib/store/website";
/**
 * Detect the current locale from the browser URL path.
 */
export function getCurrentLocale(): string {
  return getClientLang();
}

/**
 * Build headers for API fetch calls with auth token and locale.
 * Use this for all raw fetch() calls to ensure locale is always sent.
 *
 * Usage:
 *   const res = await fetch("/api/kleverapi/orders", { headers: apiHeaders() });
 *   const res = await fetch("/api/kleverapi/cart", { headers: apiHeaders(token) });
 */
export function apiHeaders(token?: string | null): Record<string, string> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    "x-locale": getCurrentLocale(),
    [STORE_HEADER]: getClientStoreCode(),
  };
  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }
  return headers;
}

/**
 * Builds Magento's store-prefixed login URL (/customer/account/login) with callbackUrl preserving current path + query params.
 */
export function getLoginUrl(): string {
  if (typeof window === "undefined") return storePath("/customer/account/login");
  const currentPath = window.location.pathname + window.location.search;
  return `${storePath("/customer/account/login")}?callbackUrl=${encodeURIComponent(currentPath)}`;
}

/**
 * Redirects to login page with current URL preserved as callbackUrl.
 */
export function redirectToLogin(router: { replace: (url: string) => void }) {
  router.replace(getLoginUrl());
}

/**
 * Formats a number or string price into Saudi Riyal (SAR) currency format.
 * Requirement: SAR 1,650.00
 * 
 * @param price - The numeric or string value to format
 * @param locale - The locale to use for formatting (e.g. "en" or "ar")
 * @returns A formatted string with SAR symbol, thousands separator, and 2 decimal places.
 */
export function formatPrice(price: number | string | null | undefined, locale: string = "en"): string {
  // "SAR" is used as a prefix; Price component will replace it with the custom font character mapping (Unicode E900)
  const SYMBOL = "SAR";

  if (price === null || price === undefined || price === "") return `${SYMBOL} 0.00`;

  const numericPrice = typeof price === "string" ? parseFloat(price) : price;

  if (isNaN(numericPrice)) return `${SYMBOL} 0.00`;

  // Always use English numbers (1,234.56) for both EN and AR
  const formattedNumber = new Intl.NumberFormat("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
    useGrouping: true,
  }).format(numericPrice);

  return `${SYMBOL} ${formattedNumber}`;
}



// Magento storefront URL parameters (as pro.btire.com writes them):
//   one value            → width=195&height=None&rim=15
//   several in one group → manufacturer[0]=Japan&manufacturer[1]=India
//   page                 → p=2
//   sort (toolbar)       → product_list_order=low_to_high | high_to_low
const MAGENTO_PAGE_PARAM = "p";
const MAGENTO_SORT_PARAM = "product_list_order";
// App sort value ↔ the storefront's "Price - Low To High" / "Price - High To Low" options.
const SORT_TO_MAGENTO: Record<string, string> = { "price-asc": "low_to_high", "price-desc": "high_to_low" };
const SORT_FROM_MAGENTO: Record<string, string> = { low_to_high: "price-asc", high_to_low: "price-desc" };

/**
 * Formats filters, page and sort into the Magento storefront's query string.
 * Example: width=195&height=None&rim=15  /  manufacturer[0]=Japan&manufacturer[1]=India&p=2
 */
export function formatMagentoQueryParams(
  filters: Record<string, string[]>,
  page: number = 1,
  sortBy: string = "none"
): string {
  const parts: string[] = [];

  Object.entries(filters).forEach(([key, values]) => {
    if (!Array.isArray(values) || values.length === 0) return;
    const k = encodeURIComponent(key);
    if (values.length === 1) parts.push(`${k}=${encodeURIComponent(values[0])}`);
    else values.forEach((val, index) => parts.push(`${k}[${index}]=${encodeURIComponent(val)}`));
  });

  const sort = SORT_TO_MAGENTO[sortBy];
  if (sort) parts.push(`${MAGENTO_SORT_PARAM}=${sort}`);
  if (page > 1) parts.push(`${MAGENTO_PAGE_PARAM}=${page}`);

  return parts.join("&");
}

/**
 * Parses the Magento storefront's query string back into filters, page and sort.
 * Accepts both forms Magento uses: code=value and code[n]=value.
 */
export function parseMagentoQueryParams(
  searchParams: URLSearchParams
): {
  filters: Record<string, string[]>,
  page: number,
  sortBy: string
} {
  const filters: Record<string, string[]> = {};
  let page = 1;
  let sortBy = "none";
  const reserved = ["categoryId", "pageSize", "is_ajax", "product_list_dir", "product_list_limit", "product_list_mode", "lang"];

  searchParams.forEach((value, key) => {
    if (key === MAGENTO_PAGE_PARAM) {
      page = Number(value) || 1;
    } else if (key === MAGENTO_SORT_PARAM) {
      sortBy = SORT_FROM_MAGENTO[value] || "none";
    } else if (!reserved.includes(key) && value !== "") {
      const baseKey = key.replace(/\[\d*\]$/, "");
      if (!filters[baseKey]) filters[baseKey] = [];
      if (!filters[baseKey].includes(value)) filters[baseKey].push(value);
    }
  });

  return { filters, page, sortBy };
}