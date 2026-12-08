"use client";
import { getClientLang } from "@/lib/store/client-store";

import {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
  ReactNode,
} from "react";
import { useSession } from "next-auth/react";
import toast from "react-hot-toast";
import { getAuthToken, getClientLocale } from "@/lib/api/api-client";

export interface CartItem {
  item_id: number;
  sku: string;
  name: string;
  price: number;
  qty: number;
  image_url: string;
  product_url?: string;
  size_display?: string;
  pattern_display?: string;
  row_total: number;
  /** Magento's errors for this line (e.g. "Not enough items for sale"). Empty when the line is fine. */
  errors?: { code: string; message: string }[];
}

export interface Cart {
  items: CartItem[];
  subtotal: number;
  tax_amount: number;
  tax_label: string;
  /** Magento discount total (positive) and its label(s); 0 / "" when none. */
  discount_amount: number;
  discount_label: string;
  /** Coupon code applied to this website's cart, or null. */
  applied_coupon: string | null;
  grand_total: number;
  currency_code: string;
  items_count: number;
  cart_id: number | string | null;
}

interface CartContextType {
  cart: Cart | null;
  isLoading: boolean;
  error: string | null;
  addToCart: (sku: string, qty: number) => Promise<void>;
  /** Resolves with Magento's item errors for the update (e.g. "Not enough items for sale"), empty when it went through. */
  updateCartItem: (itemId: number, qty: number) => Promise<string[]>;
  removeFromCart: (itemId: number) => Promise<void>;
  clearCart: () => Promise<void>;
  refetchCart: () => Promise<void>;
  applyCoupon: (code: string) => Promise<void>;
  removeCoupon: () => Promise<void>;
}

const CartContext = createContext<CartContextType | undefined>(undefined);

// Token resolution is delegated to the shared, cached getAuthToken in api-client
// so the cart no longer fires its own /api/auth/session request — it reuses the
// same deduped/cached session lookup as every other API call. Stale tokens are
// still caught reactively via the 401/403 handler below (handleAuthError).

function isAuthError(status: number): boolean {
  return status === 401 || status === 403;
}

function handleAuthError() {
  // Don't call signOut() here — a transient 401 from one API call should
  // NOT nuke the session cookie for all tabs. Session termination is handled
  // centrally by the MagentoTokenExpired check in ProtectedLayout / Navbar.
  console.warn("Cart: token expired or unauthorized — clearing cart (session managed elsewhere)");
}

export function CartProvider({ children }: { children: ReactNode }) {
  const [cart, setCart] = useState<Cart | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { status } = useSession();

  const fetchCart = useCallback(async (showLoader = true, _retry = 0) => {
    try {
      if (showLoader) setIsLoading(true);
      setError(null);

      const token = await getAuthToken();
      if (!token) {
        setCart(null);
        return;
      }

      // Read locale from URL (most up-to-date during language switch)
      const pathLocale = getClientLang();
      const res = await fetch("/api/kleverapi/cart", {
        headers: {
          Authorization: `Bearer ${token}`,
          "x-locale": pathLocale,
        },
        cache: "no-store",
      });

      const data = await res.json();

      if (!res.ok) {
        if (isAuthError(res.status)) {
          // Retry once after delay (handles post-login race condition)
          if (_retry < 1) {
            await new Promise(r => setTimeout(r, 1000));
            return fetchCart(showLoader, _retry + 1);
          }
          setCart(null);
          handleAuthError();
          return;
        }
        // Backend down or server error — fail silently
        setCart(null);
        return;
      }

      // Normalize Magento kleverapi/cart response
      // Sometimes items are in data.items, sometimes in data.cart.items
      const rawItems = Array.isArray(data.items) ? data.items
        : Array.isArray(data.cart?.items) ? data.cart.items
          : [];

      // Ensure each item has the fields requested by the user
      const items: CartItem[] = rawItems.map((item: any) => ({
        item_id: Number(item.item_id),
        sku: item.sku,
        name: item.name,
        price: Number(item.price || 0),
        qty: Number(item.qty || 0),
        image_url: item.image_url || "",
        product_url: item.product_url,
        size_display: item.size_display,
        pattern_display: item.pattern_display,
        row_total: Number(item.row_total || 0),
        errors: Array.isArray(item.errors) ? item.errors : [],
      }));

      const subtotal = Number(data.subtotal ?? data.cart?.subtotal ?? 0);
      const tax_amount = Number(data.tax_amount ?? data.cart?.tax_amount ?? 0);
      const tax_label = data.tax_label ?? data.cart?.tax_label ?? "";
      const discount_amount = Number(data.discount_amount ?? 0);
      const discount_label = String(data.discount_label ?? "");
      const applied_coupon = data.applied_coupon ?? null;
      const grand_total = Number(data.grand_total ?? data.cart?.grand_total ?? subtotal);
      // Currency exactly as the cart API sends it (Magento cart / storeConfig) — no default.
      const currency_code = data.currency_code ?? data.cart?.currency_code;

      // Calculate total units instead of unique SKUs for navbar count
      const items_count = items.reduce((sum: number, i: CartItem) => sum + i.qty, 0);
      const cart_id = data.cart_id ?? data.cart?.cart_id ?? null;

      setCart({ items, subtotal, tax_amount, tax_label, discount_amount, discount_label, applied_coupon, grand_total, currency_code, items_count, cart_id });
    } catch {
      // Network error or backend unreachable — fail silently
      setCart(null);
    } finally {
      if (showLoader) setIsLoading(false);
    }
  }, []);

  // Hydrate the cart once the session is resolved. On a fresh load/refresh the auth token isn't
  // ready on first mount, so fetching immediately gets a null token and leaves the header count
  // empty until an add-to-cart event fires. Gate on session status: fetch when authenticated
  // (single call, valid token → existing cart count shows on first paint), clear when not.
  useEffect(() => {
    if (status === "loading") return;
    if (status === "authenticated") {
      fetchCart();
    } else {
      setCart(null);
    }
  }, [status, fetchCart]);

  // Re-fetch cart when locale changes (cart labels come from Magento in locale)
  useEffect(() => {
    const onLocaleChanged = () => fetchCart();
    window.addEventListener("locale-changed", onLocaleChanged);
    return () => window.removeEventListener("locale-changed", onLocaleChanged);
  }, [fetchCart]);

  const addToCart = async (sku: string, qty: number) => {
    try {
      setError(null);
      const token = await getAuthToken();
      if (!token) throw new Error("Not authenticated");

      // Requirement: Send the quantity to add. 
      // Most Cart APIs handle the increment internally if the item already exists.
      const res = await fetch("/api/kleverapi/cart/add", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "x-locale": getClientLocale(),
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ sku, qty }),
      });

      const data = await res.json();

      if (!res.ok) {
        if (isAuthError(res.status)) { handleAuthError(); return; }
        throw new Error(data.message || "Failed to add item");
      }

      await fetchCart();
      window.dispatchEvent(new Event("cart-updated"));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to add item");
      throw err;
    }
  };

  const updateCartItem = async (itemId: number, qty: number): Promise<string[]> => {
    try {
      setError(null);
      const token = await getAuthToken();
      if (!token) throw new Error("Not authenticated");

      // If qty is less than 1, remove the item instead
      if (qty < 1) {
        await removeFromCart(itemId);
        return [];
      }

      const res = await fetch(`/api/kleverapi/cart/update/${itemId}`, {
        method: "PUT",
        headers: {
          Authorization: `Bearer ${token}`,
          "x-locale": getClientLocale(),
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ qty }),
      });

      if (!res.ok) {
        if (isAuthError(res.status)) { handleAuthError(); return []; }
        const data = await res.json();
        throw new Error(data.message || "Failed to update cart");
      }

      // Magento accepts a quantity above stock and flags the item instead ("Not enough items for sale"): tell the customer.
      const updated = await res.json().catch(() => null);
      const itemErrors: string[] = Array.isArray(updated?.item_errors) ? updated.item_errors : [];
      if (itemErrors.length > 0) toast.error([...new Set(itemErrors)].join(" "));

      // Refetch without showing full-page loader
      await fetchCart(false);
      window.dispatchEvent(new Event("cart-updated"));
      return itemErrors;
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update cart");
      throw err;
    }
  };

  const removeFromCart = async (itemId: number) => {
    try {
      setError(null);
      const token = await getAuthToken();
      if (!token) throw new Error("Not authenticated");

      const res = await fetch(`/api/kleverapi/cart/remove/${itemId}`, {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${token}`,
          "x-locale": getClientLocale(),
        },
      });

      if (!res.ok) {
        if (isAuthError(res.status)) { handleAuthError(); return; }
        const data = await res.json();
        throw new Error(data.message || "Failed to remove item");
      }

      await fetchCart();
      window.dispatchEvent(new Event("cart-updated"));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to remove item");
      throw err;
    }
  };

  const clearCart = async () => {
    try {
      setError(null);
      const token = await getAuthToken();
      if (!token) throw new Error("Not authenticated");

      const res = await fetch("/api/kleverapi/cart/clear", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "x-locale": getClientLocale(),
        },
      });

      if (!res.ok) {
        if (isAuthError(res.status)) { handleAuthError(); return; }
        const data = await res.json();
        throw new Error(data.message || "Failed to clear cart");
      }

      await fetchCart();
      window.dispatchEvent(new Event("cart-updated"));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to clear cart");
      throw err;
    }
  };

  // Coupon code on this website's Magento cart; Magento's message is thrown on failure.
  const couponRequest = async (method: "POST" | "DELETE", code?: string) => {
    const token = await getAuthToken();
    if (!token) throw new Error("Not authenticated");
    const res = await fetch("/api/kleverapi/cart/coupon", {
      method,
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
        "x-locale": getClientLocale(),
      },
      body: method === "POST" ? JSON.stringify({ code }) : undefined,
    });
    if (!res.ok) {
      if (isAuthError(res.status)) { handleAuthError(); return; }
      const data = await res.json().catch(() => null);
      throw new Error(data?.message || "Coupon request failed");
    }
    await fetchCart();
    window.dispatchEvent(new Event("cart-updated"));
  };
  const applyCoupon = (code: string) => couponRequest("POST", code);
  const removeCoupon = () => couponRequest("DELETE");

  return (
    <CartContext.Provider
      value={{
        cart,
        isLoading,
        error,
        addToCart,
        updateCartItem,
        removeFromCart,
        clearCart,
        refetchCart: fetchCart,
        applyCoupon,
        removeCoupon,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error("useCart must be used inside CartProvider");
  }
  return context;
}