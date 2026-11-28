"use client";

import { useStoreCode } from "../lib/i18n/client";
import { withStoreCode } from "../lib/store/website";

/**
 * Returns a function that prefixes any path with the current URL's store code.
 *
 * Usage:
 *   const lp = useLocalePath();
 *   <Link href={lp("/products")}>        → /roya_en/products, /roya_ar/products, /en/products …
 *   router.push(lp("/checkout"));        → /roya_en/checkout
 *
 * A path that already starts with the current store code is returned as-is; one that
 * starts with a plain language code ("/en/…") gets the current store code instead.
 */
export function useLocalePath() {
  const store = useStoreCode();

  return (path: string): string => {
    const first = path.split(/[?#]/)[0].split("/").filter(Boolean)[0];
    if (first === store) return path;
    return withStoreCode(path, store, store);
  };
}
