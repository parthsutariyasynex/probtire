"use client";

import { use, useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { signIn, getSession, useSession } from "next-auth/react";
import toast from "react-hot-toast";
import { useTranslation } from "@/hooks/useTranslation";
import { useLocalePath } from "@/hooks/useLocalePath";
import { setLocaleCookie, useLocale, useStoreCode } from "@/lib/i18n/client";
import { withStoreCode } from "@/lib/store/website";
import { BtAccountSkeleton, RedirectSkeleton } from "@/components/skeletons";
import WebsiteChooser from "@/components/WebsiteChooser";
import { type Locale } from "@/lib/i18n/config";
import BtHeader from "@/components/btaccount/BtHeader";
import BtSidebar from "@/components/btaccount/BtSidebar";
import BtPanel from "@/components/btaccount/BtPanel";
import type { SiteLoginAccount } from "@/lib/site-login/types";
import { rememberWebsite } from "@/lib/site-login/client";
import { handleGlobalLogout } from "@/lib/auth/utils";
import { pauseAuthGuard, resumeAuthGuard } from "@/lib/auth/session-guard";
import {
  btAccountUrl,
  btCall,
  type BtChoices,
  type BtError,
  type BtFilterOptions,
  type BtMenuItem,
} from "@/lib/site-login/btaccount-client";
import {
  clearPending,
  loadPending,
  safeRedirectUrl,
  updatePending,
  type PendingSiteLogin,
} from "@/lib/site-login/pending";

// /btaccount — the customer's account across ALL websites (Klever_SiteLogin + Klever_AccountWebsiteSwitch).
//   Dashboard            → the website cards; opening one logs in to it
//   My Statement / My Orders / My Order Attachments / Notifications
//                        → the data of ALL websites together
//   Sign Out
//
// Two ways in, same page and same data:
//   "key"   straight after the login on /login (several websites): the one-time login_key (valid
//           15 minutes, handed over by /login, lib/site-login/pending.ts). No session exists yet;
//           opening a website uses the key up.
//   "token" the customer is already logged in to a website (e.g. "Back To BTire Account" on an
//           order opened from here): the session's token gives the same data.

type Mode = "key" | "token";
const VIEW_KEYS = ["dashboard", "statement", "orders", "attachments", "notifications"];

export default function BtAccountPage({ searchParams }: { searchParams?: Promise<{ p?: string }> }) {
  // ?p= of the address: known on the server, so the server-rendered loading screen is already this page's.
  const initialView = (searchParams ? use(searchParams) : {}).p;
  const router = useRouter();
  const { t } = useTranslation();
  const lp = useLocalePath();
  const locale = useLocale();
  const currentStore = useStoreCode(); // store code of this page's URL (/en/btaccount → "en")
  const { data: session, status: authStatus, update } = useSession();

  const [pending, setPending] = useState<PendingSiteLogin | null>(null);
  const [pendingChecked, setPendingChecked] = useState(false);
  const [mode, setMode] = useState<Mode | null>(null);
  // Address the browser is leaving for (View Order, a website…): shows THAT page's skeleton meanwhile.
  const [redirecting, setRedirecting] = useState<string | null>(null);
  const [openingAccountId, setOpeningAccountId] = useState<number | null>(null);
  const [viewKey, setViewKey] = useState(initialView && VIEW_KEYS.includes(initialView) ? initialView : "dashboard");
  const [choices, setChoices] = useState<BtChoices | null>(null);
  const [options, setOptions] = useState<BtFilterOptions | null>(null);
  const [tokenAccounts, setTokenAccounts] = useState<SiteLoginAccount[]>([]);
  // token mode: the website list has been answered (so the page can show real content, not placeholders)
  const [tokenLoaded, setTokenLoaded] = useState(false);

  // 1) Which page to open: ?p=… (from the sidebar / "Back To BTire Account"), else the one that was open.
  useEffect(() => {
    const p = loadPending();
    // The menu item is in the address: /btaccount (Dashboard), ?p=orders | statement | attachments | notifications.
    const q = new URLSearchParams(window.location.search).get("p");
    setPending(p);
    setViewKey(q && VIEW_KEYS.includes(q) ? q : p?.view || "dashboard");
    setPendingChecked(true);
  }, []);

  // 2) Mode: a login_key if /login handed one over, else the logged-in session, else /login.
  useEffect(() => {
    if (!pendingChecked) return;
    if (pending) { setMode("key"); return; }
    if (authStatus === "authenticated") setMode("token");
    else if (authStatus === "unauthenticated") router.replace(lp("/customer/account/login"));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pendingChecked, pending, authStatus]);

  const failMessage = () => (pending?.mode === "otp" ? t("login.invalidOtp") : t("login.loginFailed"));

  // The login_key is expired / used up, the session ended, or the login failed → log in again.
  const backToLogin = useCallback((message?: string) => {
    clearPending();
    try { localStorage.removeItem("token"); } catch { /* storage unavailable */ }
    if (message) toast.error(message);
    router.replace(lp("/customer/account/login"));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [router]);

  const onAuthError = useCallback((e: BtError) => {
    // Magento's "Please log in again." → our translated text; any other message is shown as is.
    backToLogin(/log in again/i.test(e.message) ? t("btaccount.sessionExpired") : e.message);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [backToLogin]);

  // The data calls: the login_key, or null = the logged-in session's token.
  const loginKey = mode === "key" ? pending?.login_key ?? null : null;

  // 3a) key mode: menu + cards (and the key's remaining lifetime).
  useEffect(() => {
    if (mode !== "key" || !loginKey) return;
    let cancelled = false;
    btCall<BtChoices>("choices", { login_key: loginKey, lang: locale })
      .then((c) => {
        if (cancelled) return;
        setChoices(c);
        if (c?.expires_in > 0) updatePending({ expiresAt: Date.now() + c.expires_in * 1000 });
      })
      .catch((e: BtError) => { if (!cancelled && e.isAuth) onAuthError(e); });
    return () => { cancelled = true; };
  }, [mode, loginKey, locale, onAuthError]);

  // 3b) token mode: the websites of this customer (kleverSiteLoginAccounts).
  useEffect(() => {
    if (mode !== "token") return;
    let cancelled = false;
    btCall<SiteLoginAccount[]>("accounts", { lang: locale })
      .then((d) => { if (!cancelled) { setTokenAccounts(Array.isArray(d) ? d : []); setTokenLoaded(true); } })
      .catch((e: BtError) => { if (!cancelled) { if (e.isAuth) onAuthError(e); else setTokenLoaded(true); } });
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, locale]);

  // The login_key stops working after 15 minutes — send the visitor back to log in then.
  useEffect(() => {
    if (mode !== "key" || !pending) return;
    const ms = pending.expiresAt - Date.now();
    const timer = setTimeout(() => backToLogin(t("btaccount.sessionExpired")), Math.max(ms, 0));
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, pending?.expiresAt, backToLogin]);

  // Filter dropdowns — loaded once, when the first data page opens.
  useEffect(() => {
    if (!mode || viewKey === "dashboard" || options) return;
    let cancelled = false;
    btCall<BtFilterOptions>("filter-options", { login_key: loginKey, lang: locale })
      .then((o) => { if (!cancelled) setOptions(o); })
      .catch((e: BtError) => { if (!cancelled && e.isAuth) onAuthError(e); });
    return () => { cancelled = true; };
  }, [mode, loginKey, viewKey, options, locale, onAuthError]);

  const accounts: SiteLoginAccount[] = mode === "key" ? pending?.accounts ?? [] : tokenAccounts;

  // Role of the logged-in session (only known with a session — right after /login there is only a login_key).
  // A Product Manager has no statements, orders, attachments or notifications: Dashboard + Sign Out only.
  const [userType, setUserType] = useState<string>("");
  useEffect(() => {
    const accessToken = (session as any)?.accessToken as string | undefined;
    if (!accessToken) { setUserType(""); return; }
    const ROLE_CACHE = "altalayi_user_type_v1";
    const TOKEN_CACHE = "altalayi_role_token_v1";
    if (sessionStorage.getItem(TOKEN_CACHE) === accessToken) { setUserType(sessionStorage.getItem(ROLE_CACHE) || ""); return; }
    fetch("/api/kleverapi/account-sidebar", { headers: { Authorization: `Bearer ${accessToken}` } })
      .then((r) => r.json())
      .then((d) => {
        const type = d?.user_type || "";
        if (type && type !== "Guest") { sessionStorage.setItem(ROLE_CACHE, type); sessionStorage.setItem(TOKEN_CACHE, accessToken); }
        setUserType(type);
      })
      .catch(() => {});
  }, [(session as any)?.accessToken]);

  // Menu in Magento's order (key mode); the same five items with our own labels otherwise.
  const allMenu: BtMenuItem[] = useMemo(
    () =>
      choices?.menu?.length
        ? choices.menu
        : [
            { key: "dashboard", label: t("sidebar.dashboard"), path: null, has_table: false },
            { key: "statement", label: t("sidebar.myStatement"), path: null, has_table: true },
            { key: "orders", label: t("sidebar.myOrders"), path: null, has_table: true },
            { key: "attachments", label: t("sidebar.myOrderAttachments"), path: null, has_table: true },
            { key: "notifications", label: t("sidebar.notifications"), path: null, has_table: true },
          ],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [choices, locale],
  );
  const menu = userType === "Product Manager" ? allMenu.filter((m) => m.key === "dashboard") : allMenu;
  const current = menu.find((m) => m.key === viewKey) ?? menu[0];

  const openView = (key: string) => {
    setViewKey(key);
    updatePending({ view: key });
    // Keep the open page in the address (same as the live site) so a reload / language switch comes back to it.
    window.history.replaceState(null, "", btAccountUrl(locale, key));
  };

  // ── Open a website, key mode: kleverSiteLoginSelect (via NextAuth) → token → session. Uses the key up. ──
  // `target`: page to open on that website (View Order); default = where the login was heading.
  const openWebsiteWithKey = async (account: SiteLoginAccount, target?: string) => {
    if (!pending || openingAccountId !== null) return;
    setOpeningAccountId(account.account_id);
    // Store code of the chosen website in this language — its address starts with it (/roya_en/…).
    const targetStore = await rememberWebsite(account.website_id, account.store_code, locale);
    try {
      const res = await signIn("credentials", {
        login_key: pending.login_key,
        account_id: String(account.account_id),
        store_code: targetStore,
        email: pending.mode === "password" ? pending.email : "",
        locale,
        redirect: false,
      });
      if (res?.ok) {
        const sess: any = await getSession();
        if (sess?.accessToken) localStorage.setItem("token", sess.accessToken);
        toast.success(t("login.loginSuccess"));
        clearPending();
        const dest = target ? withStoreCode(target, targetStore, currentStore) : safeRedirectUrl(pending.callbackUrl, pending.loginStore || currentStore, targetStore);
        setRedirecting(dest);
        // Full-page navigation so the session cookie is always sent (same as the login page).
        window.location.href = dest;
        return;
      }
    } catch { /* fall through */ }
    backToLogin(failMessage());
  };

  // ── Open a website, token mode: switch the session to that website's account (like /select-website). ──
  const openWebsiteWithSession = async (account: SiteLoginAccount, target?: string) => {
    if (openingAccountId !== null) return;
    setOpeningAccountId(account.account_id);
    try {
      let targetStore: string;
      if (!account.current) {
        const before: any = await getSession();
        pauseAuthGuard(); // the session gets the new website's token while this page is still the old one
        const next: any = await update({ switchAccountId: account.account_id });
        if (!next?.accessToken || next.accessToken === before?.accessToken) throw new Error("switch failed");
        localStorage.setItem("token", next.accessToken);
        targetStore = await rememberWebsite(account.website_id, next.storeCode || account.store_code, locale);
      } else {
        targetStore = await rememberWebsite(account.website_id, account.store_code, locale);
      }
      const dest = target ? withStoreCode(target, targetStore, currentStore) : `/${targetStore}/`;
      setRedirecting(dest);
      // Full navigation to the chosen website's own address (/roya_en/…) so middleware + session match it.
      window.location.href = dest;
    } catch {
      resumeAuthGuard();
      toast.error(t("btaccount.actionFailed"));
      setOpeningAccountId(null);
    }
  };

  const openWebsite = (account: SiteLoginAccount, target?: string) =>
    mode === "key" ? openWebsiteWithKey(account, target) : openWebsiteWithSession(account, target);

  // "View Order" (orders, notifications): go to the row's website, then open the order there at the
  // live site's own address — the `order_path` slug the API sends (sales/order/view/order_id/<id>).
  // The order page shows "Back To BTire Account", which comes back to this menu item (?p=…).
  const viewOrder = (accountId: number, orderId: number, orderPath?: string | null) => {
    const account = accounts.find((a) => a.account_id === accountId);
    if (!account) {
      toast.error(t("btaccount.actionFailed"));
      return;
    }
    const slug = (orderPath || "").replace(/^\/+/, "");
    // Only the known order slug is used as the address; anything else falls back to our own order URL.
    const path = /^sales\/order\/view\/order_id\/\d+$/.test(slug) ? `/${slug}` : `/my-orders/${orderId}`;
    // Path only — openWebsite puts the opened website's store code in front (/roya_en/sales/order/view/…).
    void openWebsite(account, `${path}?btaccount=${current?.key ?? "orders"}`);
  };

  // Sign Out: forget the login_key; with a session also end it.
  const signOutAll = () => {
    if (mode === "token") void handleGlobalLogout(`${window.location.origin}${lp("/customer/account/login")}`);
    else backToLogin();
  };

  // "Welcome back" name: the signed-in user, else the account's name from the website list.
  const welcomeName = (session?.user?.name || accounts.find((a) => a.name)?.name || pending?.email?.split("@")[0] || "").trim();

  if (redirecting) return <RedirectSkeleton href={redirecting} />;
  // Stay on this page's skeleton until its data is there (no half-filled page in between).
  if (!mode || (mode === "token" && !tokenLoaded)) return <BtAccountSkeleton view={viewKey} />;

  // Language: ?lang=ar (English = no parameter), like the live site; the same menu item stays open.
  const switchBtLanguage = (next: Locale) => {
    setLocaleCookie(next);
    window.location.href = btAccountUrl(next, viewKey);
  };

  return (
    <div data-page="btaccount" dir={locale === "ar" ? "rtl" : "ltr"} className="flex-1 w-full min-h-screen bg-canvas flex flex-col">
      <BtHeader
        name={welcomeName}
        accounts={accounts}
        locale={locale}
        onLocaleChange={switchBtLanguage}
        onOpenWebsite={(a) => void openWebsite(a)}
        disabled={openingAccountId !== null}
      />

      <div className="flex flex-col lg:flex-row flex-1 w-full">
        <BtSidebar
          items={menu}
          activeKey={current?.key ?? "dashboard"}
          onOpen={openView}
          onSignOut={signOutAll}
          disabled={openingAccountId !== null}
        />
        <div className="flex-1 min-w-0 flex flex-col">
          {current?.has_table ? (
            <BtPanel
              view={current.key}
              title={current.label}
              loginKey={loginKey}
              lang={locale}
              options={options}
              onAuthError={onAuthError}
              onNotAllowed={() => openView("dashboard")}
              onViewOrder={viewOrder}
            />
          ) : (
            <WebsiteChooser
              showLogo={false}
              variant="dashboard"
              accounts={accounts}
              lang={locale}
              loading={mode === "token" && tokenAccounts.length === 0}
              busyAccountId={openingAccountId}
              onSelect={(account) => void openWebsite(account)}
              onUseAnotherAccount={signOutAll}
            />
          )}
        </div>
      </div>
      <footer className="py-5 text-center text-xs text-gray-500 font-rubik">{t("login.footer")}</footer>
    </div>
  );
}
