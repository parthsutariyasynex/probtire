// Which skeleton a page shows while it loads — ONE place, no JSX, so it can be tested on its own.
//
// `base` is the page address without its store code ("/roya_en/sales/order/history" →
// "/sales/order/history"); see getBasePath / baseFromHref. Every page must map to ITS OWN skeleton:
// the order of the checks matters (most specific first), and a path that is not listed here falls
// back to the product listing — so every route (incl. Magento's own slugs such as /mystatement)
// has to be listed.

export type SkeletonKey =
  | "login" | "btaccount" | "select-website" | "auth-form"
  | "cart" | "quote" | "quote-view" | "quote-success" | "checkout-success" | "checkout" | "quick-order"
  | "ml-success" | "ml-billing" | "ml-shipping" | "ml-review" | "ml-delivery"
  | "favourites" | "notifications"
  | "account-order-detail" | "account-forecast" | "account-attachments" | "account-orders" | "account-orders-table"
  | "account-customer-stocks" | "account-sales-visit" | "account-statement" | "account-favourite-products"
  | "account-wishlist" | "account-address-edit" | "account-address-book" | "account-manage-accounts"
  | "account-account" | "account-dashboard" | "account-target"
  | "about" | "locations" | "guides" | "catalogue" | "cms-text" | "product-listing";

/** Store codes are "<website>_<lang>" or a plain language ("en", "ar"). */
const STORE_CODE = /^([a-z0-9]+_)?(en|ar)$/i;

/** Address of a link ("/roya_en/sales/order/view/order_id/5?x=1") without query and store code. */
export function baseFromHref(href: string): string {
  let path = href || "";
  if (/^https?:\/\//i.test(path)) {
    try { path = new URL(path).pathname; } catch { return "/"; }
  }
  const segments = path.split(/[?#]/)[0].split("/").filter(Boolean);
  if (segments.length && STORE_CODE.test(segments[0])) segments.shift();
  return "/" + segments.join("/");
}

/** The pages of the signed-in account area: they all share the sidebar layout. */
function isAccountRoute(b: string): boolean {
  return (
    b.startsWith("/my-account") ||
    b.startsWith("/customer/") ||
    b.startsWith("/my-orders") ||
    b.startsWith("/address-book") ||
    b.startsWith("/customerstock") || // Magento's Customer Stocks: /customerstock/stock/index
    b.startsWith("/salesvisit") || // Magento's Sales Visit: /salesvisit/visit/index, /view/id/<id>
    b.startsWith("/subaccount") || // /subaccount/my-account and Magento's /subaccounts/manage
    b.includes("order-attachments") ||
    b.includes("orderupload") ||
    b.startsWith("/mystatement") || // Magento's own slug of My Statement
    b.startsWith("/dashboard") ||
    b.startsWith("/business-overview") ||
    b.startsWith("/customertarget") ||
    // My Orders friendly slugs (middleware rewrites orders/sales/history → /my-orders, but usePathname
    // keeps the slug).
    b.startsWith("/orders") ||
    b.startsWith("/sales") ||
    b.startsWith("/history")
  );
}

export function skeletonKeyFor(b: string): SkeletonKey {
  // ── Auth pages ──
  // "/" is the login page (no slug) for a signed-out visitor.
  if (b === "/" || b.startsWith("/login") || b.startsWith("/customer/account/login") || b.startsWith("/customer/account/logout")) return "login";
  if (b.startsWith("/btaccount")) return "btaccount";
  if (b.startsWith("/select-website")) return "select-website";
  if (b.startsWith("/forgot-password") || b.startsWith("/customer/account/forgotpassword") || b.startsWith("/change-password")) return "auth-form";

  // ── Cart / Checkout / Quick Order ── (/checkout/cart and /checkout/success BEFORE /checkout)
  if (b.startsWith("/cart") || b.startsWith("/checkout/cart")) return "cart";
  if (b.startsWith("/checkout/success") || b.startsWith("/checkout/onepage/success")) return "checkout-success";
  if (b.startsWith("/kleverquote/quote/history")) return "account-orders-table";
  if (b.startsWith("/kleverquote/quote/torder")) return "quote-view";
  if (b.startsWith("/kleverquote/quote/view")) return "quote-view";
  if (b.startsWith("/kleverquote/quote/success")) return "quote-success";
  if (b.startsWith("/kleverquote/quote")) return "quote";
  if (b.startsWith("/checkout")) return "checkout";
  if (b.startsWith("/quick-order")) return "quick-order";

  // ── Multi-location delivery (Magento: /multishipping/checkout/…) — most specific first ──
  if (b.startsWith("/multi-location-delivery/success") || b.startsWith("/multishipping/checkout/success")) return "ml-success";
  if (b.startsWith("/multi-location-delivery/billing") || b.startsWith("/multishipping/checkout/billing")) return "ml-billing";
  if (b.startsWith("/multi-location-delivery/shipping") || b.startsWith("/multishipping/checkout/shipping")) return "ml-shipping";
  if (b.startsWith("/multi-location-delivery/review") || b.startsWith("/multishipping/checkout/overview")) return "ml-review";
  if (b.startsWith("/multi-location-delivery") || b.startsWith("/multishipping/checkout")) return "ml-delivery";

  // ── Favourites / wishlist (+ friendly slugs, all the same page) ──
  if (b.startsWith("/favorites") || b.startsWith("/wishlist") || b.includes("favourite-products") || b.includes("favorite-products")) return "favourites";

  // ── Notifications (/customer/notifications, /usernotifications/customer/index, …) ──
  if (b.includes("notifications")) return "notifications";

  // ── Account area (sidebar layout) ──
  if (isAccountRoute(b)) {
    // ORDER detail BEFORE the list check — /my-orders/[id] and /sales/order/view/*
    if (/^\/my-orders\/[^/]+/.test(b) || b.includes("/sales/order/view") || b.includes("/order/view")) return "account-order-detail";
    // Target page (Magento: /customertarget/customer/index) BEFORE the dashboard fallback
    if (b.startsWith("/customertarget/customer/index")) return "account-target";
    // Forecast BEFORE attachments: /orderupload/upload/viewforcast also contains "orderupload".
    if (b.includes("/forecast") || b.includes("/viewforcast")) return "account-forecast";
    // /customer/order-attachments AND the friendly /orderupload/upload/view
    if (b.includes("order-attachments") || b.includes("orderupload")) return "account-attachments";
    if (b.startsWith("/salesvisit")) return "account-sales-visit"; // BEFORE the /sales* My Orders check
    // My Orders list — real path + friendly slugs (orders / sales / history / sales/order/history)
    if (b.startsWith("/my-orders") || b.startsWith("/orders") || b.startsWith("/sales") || b.startsWith("/history")) return "account-orders";
    if (b.includes("/orders")) return "account-orders-table";
    if (b.includes("/customer-stocks") || b.includes("/customerstock")) return "account-customer-stocks";
    if (b.includes("/sales-visit")) return "account-sales-visit";
    if (b.includes("/statement") || b.includes("/mystatement")) return "account-statement";
    if (b.includes("/favourite-products")) return "account-favourite-products";
    if (b.includes("/wishlist")) return "account-wishlist";
    if (b.includes("/address-book/edit") || b.includes("/address/edit")) return "account-address-edit";
    if (b.includes("/address-book") || b.includes("/address")) return "account-address-book";
    if (b.includes("/manage-accounts") || b.includes("/subaccounts")) return "account-manage-accounts";
    if (b.startsWith("/my-account") || b.includes("/account") || b.includes("my-account")) return "account-account";
    return "account-dashboard"; // /customer/dashboard, /dashboard, /business-overview, /customertarget
  }

  // ── CMS-style pages ──
  if (b.startsWith("/about") || b.includes("about-us")) return "about";
  if (b.startsWith("/locations") || b.includes("branch-locations") || b.includes("branches") || b.includes("our-branches") || b.includes("contact") || b.includes("contact-us")) return "locations";
  if (b.startsWith("/guides") || b.includes("user-guides") || b.includes("tyre-guides")) return "guides";
  if (b.startsWith("/catalogue") || b.includes("catalog") || b.includes("product-catalogue") || b.includes("product-catalog")) return "catalogue";
  if (
    b.startsWith("/privacy-policy") || b.startsWith("/privacy") || b.startsWith("/terms-conditions") || b.startsWith("/terms") ||
    b.startsWith("terms-of-service") || b.startsWith("/return-exchange-policy") || b.startsWith("/returns-exchange")
  ) return "cms-text";

  // Default: category / product listing pages (/all-tyres/car-tyres.html …)
  return "product-listing";
}
