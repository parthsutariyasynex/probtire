// Every page address must map to ITS OWN loading skeleton (components/skeletons/route-map.ts).
// Run:  node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON scripts/test-skeleton-routes.mjs   (Node 22.6+)
// Add a line to `cases` whenever a page / Magento slug is added. Exit code 1 on any mismatch.
import { skeletonKeyFor, baseFromHref } from "../components/skeletons/route-map.ts";
// [address as the browser shows it, the skeleton that page must show]
const cases = [
  ["/", "login"], ["/customer/account/login", "login"], ["/login", "login"], ["/btaccount?p=orders", "btaccount"], ["/btaccount", "btaccount"],
  ["/roya_en/select-website", "select-website"],
  ["/en/customer/account/forgotpassword", "auth-form"], ["/en/forgot-password", "auth-form"], ["/en/change-password", "auth-form"],
  ["/en/cart", "cart"], ["/roya_en/checkout/cart", "cart"], ["/en/checkout", "checkout"], ["/en/checkout/success", "checkout-success"], ["/roya_en/quick-order", "quick-order"],
  ["/en/multishipping/checkout/success", "ml-success"], ["/en/multishipping/checkout/billing", "ml-billing"], ["/en/multishipping/checkout/shipping", "ml-shipping"],
  ["/en/multishipping/checkout/overview", "ml-review"], ["/en/multi-location-delivery", "ml-delivery"],
  ["/en/wishlist", "favourites"], ["/en/favorites", "favourites"],
  ["/en/usernotifications/customer/index", "notifications"], ["/en/customer/notifications", "notifications"],
  // account area — the pages of this task
  ["/roya_en/sales/order/history", "account-orders"], ["/en/my-orders", "account-orders"], ["/en/orders", "account-orders"],
  ["/roya_en/sales/order/view/order_id/49161", "account-order-detail"], ["/en/my-orders/49161", "account-order-detail"],
  ["/roya_en/orderupload/upload/view", "account-attachments"], ["/en/customer/order-attachments", "account-attachments"],
  ["/roya_en/orderupload/upload/viewforcast", "account-forecast"], ["/en/customer/forecast", "account-forecast"],
  ["/roya_en/mystatement", "account-statement"], ["/en/customer/statement", "account-statement"],
  ["/roya_en/subaccounts/manage", "account-manage-accounts"], ["/en/customer/subaccounts/manage", "account-manage-accounts"],
  ["/en/subaccount/my-account", "account-account"], ["/en/my-account", "account-account"], ["/roya_en/customer/account", "account-account"], ["/en/customer/account/edit", "account-account"],
  ["/roya_en/customertarget/customer/dashboard", "account-dashboard"], ["/roya_en/customertarget/customer/index", "account-target"], ["/en/customertarget/customer/index/", "account-target"], ["/en/customer/dashboard", "account-dashboard"],
  ["/en/customer/address", "account-address-book"], ["/en/customer/address-book", "account-address-book"], ["/en/customer/address/edit/id/5", "account-address-edit"], ["/en/customer/address-book/edit/5", "account-address-edit"],
  ["/en/customer/customer-stocks", "account-customer-stocks"], ["/en/customer/sales-visit", "account-sales-visit"],
  // other
  ["/roya_en/all-tyres/car-tyres.html", "product-listing"], ["/en/products", "product-listing"], ["/en/products/123", "product-listing"],
  ["/en/about-us", "about"], ["/en/contact", "locations"], ["/en/user-guides", "guides"], ["/en/product-catalogue", "catalogue"], ["/en/privacy-policy", "cms-text"],
];
let bad = 0;
for (const [href, want] of cases) {
  const got = skeletonKeyFor(baseFromHref(href));
  if (got !== want) { bad++; console.log(`  FAIL  ${href.padEnd(48)} expected ${want.padEnd(24)} got ${got}`); }
}
console.log(`${cases.length - bad}/${cases.length} addresses map to their own skeleton`);
process.exit(bad ? 1 : 0);
