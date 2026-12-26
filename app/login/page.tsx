"use client";

import "intl-tel-input/build/css/intlTelInput.css";
import { Suspense, useEffect, useState, useRef } from "react";
import { useSearchParams, useRouter } from "next/navigation";
// import Link from "next/link"; // used only by the "Forgot your password?" row (commented out below)
import { signIn, signOut, useSession, getSession } from "next-auth/react";
import toast from "react-hot-toast";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { sendOtp } from "@/store/actions/authActions";
import { RootState } from "@/store/store";
import { useTranslation } from "@/hooks/useTranslation";
import { useLocalePath } from "@/hooks/useLocalePath";
import { LoginSkeleton, RedirectSkeleton } from "@/components/skeletons";
import type { SiteLoginAccount, SiteLoginVerifyResult } from "@/lib/site-login/types";
import { rememberWebsite } from "@/lib/site-login/client";
import { savePending, callbackStore, LOGIN_KEY_TTL_MS } from "@/lib/site-login/pending";
import { btAccountUrl } from "@/lib/site-login/btaccount-client";
import { switchLocale } from "@/components/LanguageSwitcher";
import { setLocaleCookie, useLocale, useStoreCode } from "@/lib/i18n/client";
import { withStoreCode } from "@/lib/store/website";
import { type Locale } from "@/lib/i18n/config";
import LanguagePill from "@/components/LanguagePill";
import LoginSlider, { type LoginSlide } from "@/components/login/LoginSlider";
import { Eye, EyeOff, Lock, Mail, ShieldCheck } from "lucide-react";

const COUNTRY_CODES = [
  { code: "+966", country: "Saudi Arabia", arCountry: "المملكة العربية السعودية", iso: "sa", flagClass: "iti__flag iti__sa" },
  { code: "+91", country: "India", arCountry: "भारत", iso: "in", flagClass: "iti__flag iti__in" },
  { code: "+971", country: "United Arab Emirates", arCountry: "الإمارات العربية المتحدة", iso: "ae", flagClass: "iti__flag iti__ae" },
];

// function safeRedirectUrl(url: string | null | undefined, locale: string): string {
//   if (!url || url.includes("/login") || url === `/${locale}` || url === `/${locale}/`) {
//     return `/${locale}/products`;
//   }
//   return url;
// }


// Validate callbackUrl after login. Falls back to /{store}/ (root) which middleware
// redirects to the first Magento category page (e.g. /roya_en/all-tyres/car-tyres.html).
// The callback keeps its path but moves to the store code of the website just opened.
function safeRedirectUrl(
  url: string | null | undefined,
  currentStore: string,
  targetStore: string
): string {
  const fallback = `/${targetStore}/`;

  if (!url || url.trim() === "" || !url.startsWith("/") || url.startsWith("//")) {
    return fallback;
  }

  // The login page has no store code in its own address; the callback carries its own.
  const own = callbackStore(url, currentStore);
  if (url.includes("/login") || url.includes("/customer/account/logout") || url === `/${own}` || url === `/${own}/`) {
    return fallback;
  }

  return withStoreCode(url, targetStore, own);
}

export default function LoginPage() {
  return (
    <Suspense fallback={<LoginSkeleton />}>
      <LoginPageContent />
    </Suspense>
  );
}

function LoginPageContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const { t } = useTranslation();
  const lp = useLocalePath();
  const [mode, setMode] = useState<"password" | "otp">("password");
  // Address the browser is leaving for after login: shows THAT page's skeleton meanwhile.
  const [redirecting, setRedirecting] = useState<string | null>(null);

  // Language + Magento store code of this login URL (/roya_ar/login → "ar", "roya_ar").
  const locale = useLocale();

  // Slider content from Magento (CMS blocks home_page_btaccount_<lang>_N). null = still loading;
  // an empty answer or an error keeps the built-in slides.
  const [slides, setSlides] = useState<LoginSlide[] | null>(null);
  useEffect(() => {
    let cancelled = false;
    setSlides(null);
    fetch(`/api/login-slides?lang=${locale}`)
      .then((r) => r.json())
      .then((d) => { if (!cancelled) setSlides(Array.isArray(d?.slides) && d.slides.length ? d.slides : []); })
      .catch(() => { if (!cancelled) setSlides([]); });
    return () => { cancelled = true; };
  }, [locale]);
  const currentStore = useStoreCode();

  // Store code of the website being opened (set before signIn) — wins over the login URL's.
  const targetStoreRef = useRef<string | null>(null);

  const redirectAfterLogin = (targetStore: string = targetStoreRef.current || currentStore) => {
    const callbackParam = searchParams.get("callbackUrl");
    const finalUrl = safeRedirectUrl(callbackParam, currentStore, targetStore);
    console.log("[TEMP DEBUG] Final redirect URL:", finalUrl);
    setRedirecting(finalUrl);
    // router.replace caused a login loop when the fallback is /${locale}/ (root).
    // Middleware checks auth server-side on root, but during a soft navigation the
    // session cookie isn't reliably sent yet → checkAuth() returns false → redirects
    // back to /login. A full-page navigation guarantees cookies are always included.
    // router.replace(finalUrl);
    window.location.href = finalUrl;
  };

  if (typeof window !== "undefined") {
    console.log("========== LOGIN PAGE ==========");
    console.log("window.location.href =", window.location.href);
    console.log("window.location.search =", window.location.search);
    console.log("callbackUrl =", searchParams.get("callbackUrl"));
  }

  const { data: session, status } = useSession();
  const dispatch = useAppDispatch();
  const { loading: reduxLoading } = useAppSelector((state: RootState) => state.auth);
  const [loading, setLoading] = useState(false);
  // One-shot guard so the authenticated→landing redirect fires at most once (prevents a
  // reload ping-pong with ProtectedLayout).
  const loginRedirectedRef = useRef(false);

  useEffect(() => {
    if (status === "loading") return;
    if (status === "authenticated") {
      const sess = session as any;
      if (sess?.error === "MagentoTokenExpired") {
        console.warn('[LoginPage] MagentoTokenExpired detected — calling signOut');
        signOut({ redirect: false });
        return;
      }
      if (loginRedirectedRef.current) return;
      loginRedirectedRef.current = true;
      redirectAfterLogin();
    }
  }, [status, session, searchParams, router]);

  const [email, setEmail] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [password, setPassword] = useState("");
  const [countryCode, setCountryCode] = useState("+966");
  const [mobileNumber, setMobileNumber] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [otp, setOtp] = useState("");
  const [showDropdown, setShowDropdown] = useState(false);
  const [errors, setErrors] = useState<{ [key: string]: string }>({});

  useEffect(() => {
    const qp = searchParams.get("mode");
    if (qp === "otp" || qp === "password") {
      setMode(qp);
    }
  }, [searchParams]);

  const selectedCountry = COUNTRY_CODES.find((c) => c.code === countryCode);

  const validate = () => {
    const newErrors: { [key: string]: string } = {};
    if (mode === "password") {
      if (!email) newErrors.email = "Email is required";
      else if (!/\S+@\S+\.\S+/.test(email)) newErrors.email = "Invalid email format";
      if (!password) newErrors.password = "Password is required";
    } else {
      if (!mobileNumber) newErrors.mobile = "Mobile number is required";
      if (otpSent && !otp) newErrors.otp = "OTP is required";
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSendOtp = async (e: React.MouseEvent) => {
    e.preventDefault();
    setErrors({});
    if (!mobileNumber) {
      setErrors({ mobile: t("login.mobileRequired") });
      return;
    }
    dispatch(sendOtp(mobileNumber, countryCode, (err, data) => {
      if (!err) {
        toast.success(t("login.otpSent"));
        setOtpSent(true);
      } else {
        toast.error(err || t("login.failedSendOtp"));
      }
    }));
  };

  // ── Klever Site Login ────────────────────────────────────────────────
  // 1. /api/kleverapi/site-login/verify  → login_key + websites (password or OTP checked once)
  // 2. one website  → open it directly; several → "Choose your website" on /btaccount
  // 3. signIn("credentials", { login_key, account_id }) → authorize() → kleverSiteLoginSelect
  const [openingAccountId, setOpeningAccountId] = useState<number | null>(null);

  // "Forgot your password?" row (under the Log in button) is commented out — website list + handler below.
  // To bring it back, uncomment this block, the `Link` import and the JSX row in the form.
  /*
  // Websites for the "Forgot your password?" links (Site Login API, labels in UI language).
  const [forgotSites, setForgotSites] = useState<{ website_id: number; label: string; store_codes: Record<string, string> }[]>([]);
  useEffect(() => {
    let alive = true;
    fetch(`/api/kleverapi/site-login/websites?lang=${locale}`, { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : { websites: [] }))
      .then((d) => { if (alive) setForgotSites(Array.isArray(d?.websites) ? d.websites : []); })
      .catch(() => { if (alive) setForgotSites([]); });
    return () => { alive = false; };
  }, [locale]);

  // Reset the password on the chosen website: remember its store views, then open the page.
  const openForgotPassword = async (site: { website_id: number; store_codes: Record<string, string> }) => {
    const store = await rememberWebsite(site.website_id, site.store_codes?.[locale], locale);
    window.location.href = `/${store}/customer/account/forgotpassword`;
  };
  */

  const failMessage = () => (mode === "password" ? t("login.loginFailed") : t("login.invalidOtp"));

  const resetToForm = () => {
    setOpeningAccountId(null);
    setPassword("");
    setOtp("");
    setOtpSent(false);
    setLoading(false);
  };

  const openWebsite = async (loginKey: string, account: SiteLoginAccount) => {
    setOpeningAccountId(account.account_id);
    // Remember the website's store views (from the API) so every call uses them.
    // Store code of the chosen website in this language — the URL to open after login.
    const targetStore = await rememberWebsite(account.website_id, account.store_code, locale);
    targetStoreRef.current = targetStore;
    try {
      const res = await signIn("credentials", {
        login_key: loginKey,
        account_id: String(account.account_id),
        store_code: targetStore,
        email: mode === "password" ? email : "",
        locale,
        redirect: false,
      });
      if (res?.ok) {
        const sess: any = await getSession();
        if (sess?.accessToken) localStorage.setItem("token", sess.accessToken);
        toast.success(t("login.loginSuccess"));
        redirectAfterLogin(targetStore);
        return;
      }
    } catch { /* fall through */ }
    // The login_key works only once — go back to the form to log in again.
    localStorage.removeItem("token");
    toast.error(failMessage());
    resetToForm();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    setLoading(true);
    const payload =
      mode === "password"
        ? { email, password, lang: locale }
        : { mobile: mobileNumber, countryCode, otp, lang: locale };

    try {
      const res = await fetch("/api/kleverapi/site-login/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data: Partial<SiteLoginVerifyResult> & { message?: string } = await res.json().catch(() => ({}));

      if (!res.ok || !data.login_key || !data.accounts?.length) {
        localStorage.removeItem("token");
        toast.error(data.message || failMessage());
        setLoading(false);
        return;
      }

      // Magento's next_step: "open" = one website → log in to it now; "choose" = several →
      // /btaccount. (Older responses without next_step: decide by the number of websites.)
      if (data.next_step === "open" || (!data.next_step && data.accounts.length === 1)) {
        await openWebsite(data.login_key, data.accounts[0]);
        return;
      }

      savePending({
        login_key: data.login_key,
        accounts: data.accounts,
        email: mode === "password" ? email : "",
        mode,
        callbackUrl: searchParams.get("callbackUrl"),
        loginStore: currentStore,
        expiresAt: Date.now() + LOGIN_KEY_TTL_MS,
      });
      // /btaccount has no store code in its address (like Magento); Arabic is ?lang=ar.
      router.push(btAccountUrl(locale));
    } catch {
      toast.error(failMessage());
      setLoading(false);
    }
  };

  if (redirecting) {
    return <RedirectSkeleton href={redirecting} />;
  }

  // Language: on "/" (no store code) it is ?lang=ar like the live site, English = no parameter.
  const switchLoginLanguage = (next: Locale) => {
    if (window.location.pathname !== "/") { switchLocale(next); return; }
    setLocaleCookie(next);
    const q = new URLSearchParams(window.location.search);
    if (next === "ar") q.set("lang", "ar"); else q.delete("lang");
    window.location.href = `/${q.toString() ? `?${q}` : ""}`;
  };

  const switchModeTo = (next: "password" | "otp") => {
    const cb = searchParams.get("callbackUrl");
    const cbParam = cb ? `&callbackUrl=${encodeURIComponent(cb)}` : "";
    setMode(next);
    setOtpSent(false);
    setErrors({});
    // The login page lives at "/" (no slug); other addresses (e.g. a signed-in visitor) keep theirs.
    const atRoot = window.location.pathname === "/";
    const lang = atRoot && locale === "ar" ? "&lang=ar" : "";
    window.history.replaceState(null, "", atRoot ? `/?mode=${next}${cbParam}${lang}` : lp(`/customer/account/login?mode=${next}${cbParam}`));
  };


  const tabClass = (active: boolean) =>
    `flex-1 h-10 px-2 rounded-lg text-body-sm font-semibold transition-all cursor-pointer ${active
      ? "bg-brand-yellow text-on-brand shadow-sm"
      : "text-gray-600 hover:text-black hover:bg-white"}`;

  const labelClass = "text-[13px] font-semibold text-gray-900 cursor-pointer";
  const inputClass = (hasError: boolean) =>
    `w-full h-12 bg-white ps-11 pe-3 text-sm rounded-lg border transition-all outline-none cursor-text focus:ring-2 focus:ring-brand-yellow/40 placeholder:text-gray-400 ${hasError ? "border-red-500" : "border-gray-200 focus:border-brand-yellow"}`;
  const iconClass = "pointer-events-none absolute start-3.5 top-1/2 -translate-y-1/2 text-gray-400";

  return (
    <div data-page="login" dir={locale === "ar" ? "rtl" : "ltr"} className="flex-1 w-full min-h-screen bg-white flex flex-col font-rubik">
      {/* Header: logo on the start side, language switch on the end side */}
      <header className="w-full bg-white shadow-[0_1px_0_rgba(0,0,0,0.06)] relative z-10">
        <div className="mx-auto max-w-[1600px] h-[72px] sm:h-[84px] px-4 sm:px-8 flex items-center justify-between">
          <img src="/logo/btire-logo-horizontal.png" alt="BTire" className="h-10 sm:h-12 w-auto" />
          <LanguagePill current={locale} onChange={switchLoginLanguage} />
        </div>
      </header>

      <main className="flex-1 w-full grid grid-cols-1 lg:grid-cols-[1.2fr_1fr] xl:grid-cols-[1fr_minmax(0,620px)]">
        {/* Left: image slider with text on top — slides come from Magento, built-in ones if none */}
        <div>
          <LoginSlider slides={slides && slides.length ? slides : undefined} loading={slides === null} />
        </div>

        {/* Right: login card */}
        <div className="bg-[#f6f7f9] flex items-start lg:items-center justify-center px-4 py-8 sm:py-12 lg:px-6 xl:px-10">
          <div className="w-full max-w-[520px] bg-white rounded-2xl border border-gray-200 shadow-[0_10px_40px_rgba(0,0,0,0.06)] p-6 sm:p-9 min-h-[561px] sm:min-h-[598px]">
            <div className="flex flex-col items-center text-center">
              <img src="/logo/btire-logo-horizontal.png" alt="BTire" className="h-14 sm:h-16 w-auto" />
              <h1 className="mt-6 text-2xl sm:text-[28px] font-bold text-gray-900">{t("login.signInTitle")}</h1>
              <p className="mt-2 text-sm text-gray-600">{t("login.signInSubtitle")}</p>
            </div>

            {/* Login method tabs */}
            <div className="mt-7 flex gap-1 p-1 bg-gray-100 rounded-xl" role="tablist">
              <button type="button" role="tab" aria-selected={mode === "password"} className={tabClass(mode === "password")} onClick={() => switchModeTo("password")}>
                {t("login.tabEmail")}
              </button>
              <button type="button" role="tab" aria-selected={mode === "otp"} className={tabClass(mode === "otp")} onClick={() => switchModeTo("otp")}>
                {t("login.tabOtp")}
              </button>
            </div>

            <form onSubmit={handleSubmit} className="mt-6 flex flex-col gap-4" noValidate>
              {mode === "password" && (
                <>
                  <div className="flex flex-col gap-1.5">
                    <label htmlFor="email-input" className={labelClass}>
                      {t("login.emailLabel")} <span className="text-red-600">*</span>
                    </label>
                    <div className="relative">
                      <Mail size={18} className={iconClass} aria-hidden="true" />
                      <input
                        id="email-input"
                        type="email"
                        autoComplete="username"
                        placeholder={t("login.emailPlaceholder")}
                        value={email}
                        onChange={(e) => { setEmail(e.target.value); if (errors.email) setErrors({ ...errors, email: '' }); }}
                        className={`${inputClass(!!errors.email)}${locale === "ar" ? " !pl-3 !pr-11" : ""}`}
                      />
                    </div>
                    {errors.email && <span className="text-red-500 text-label font-bold">{errors.email}</span>}
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <label htmlFor="password-input" className={labelClass}>
                      {t("login.passwordLabel")} <span className="text-red-600">*</span>
                    </label>
                    <div className="relative">
                      <Lock size={18} className={iconClass} aria-hidden="true" />
                      <input
                        id="password-input"
                        type={showPassword ? "text" : "password"}
                        autoComplete="current-password"
                        placeholder={t("login.passwordPlaceholder")}
                        value={password}
                        onChange={(e) => { setPassword(e.target.value); if (errors.password) setErrors({ ...errors, password: '' }); }}
                        className={`${inputClass(!!errors.password)} pe-11`}
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((v) => !v)}
                        aria-label={t(showPassword ? "login.hidePassword" : "login.showPassword")}
                        className="absolute end-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-700 cursor-pointer"
                      >
                        {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                      </button>
                    </div>
                    {errors.password && <span className="text-red-500 text-label font-bold">{errors.password}</span>}
                  </div>
                </>
              )}

            {mode === "otp" && (
              <>
                <div className="flex flex-col gap-1.5 relative">
                  <label htmlFor="mobile-input" className="text-[13px] font-semibold text-gray-900">
                    {t("login.mobileNumberLabel")} <span className="text-red-600">*</span>
                  </label>
                  <div dir="ltr" className={`flex h-12 bg-white rounded-lg border transition-all focus-within:ring-2 focus-within:ring-brand-yellow/40 ${errors.mobile ? 'border-red-500' : 'border-gray-200 focus-within:border-brand-yellow'}`}>
                    <div
                      className="px-3 flex items-center gap-2 border-r border-gray-200 cursor-pointer min-w-[104px] hover:bg-gray-50 transition-colors"
                      onClick={() => setShowDropdown(!showDropdown)}
                    >
                      <span className={`${selectedCountry?.flagClass}`}></span>
                      <span className="font-bold text-xs text-gray-900">{selectedCountry?.code}</span>
                      <span className="text-micro text-gray-400">▼</span>
                    </div>
                    <input
                      id="mobile-input"
                      type="tel"
                      autoComplete="tel-national"
                      placeholder={t("login.mobilePlaceholder")}
                      value={mobileNumber}
                      onChange={(e) => { setMobileNumber(e.target.value.replace(/\D/g, "")); if (errors.mobile) setErrors({ ...errors, mobile: '' }); }}
                      className="flex-1 min-w-0 px-3 text-sm outline-none bg-transparent cursor-text font-medium"
                    />

                    {showDropdown && (
                      <div className="absolute top-full left-0 right-0 w-full max-w-full bg-white border border-gray-100 shadow-[0_15px_60px_-15px_rgba(0,0,0,0.15)] z-[100] rounded-[3px] mt-1 max-h-60 overflow-y-auto">
                        {COUNTRY_CODES.map((item) => (
                          <div
                            key={item.code}
                            onClick={() => { setCountryCode(item.code); setShowDropdown(false); }}
                            className="px-3 sm:px-4 py-2 hover:bg-brand-yellow-light cursor-pointer flex items-center justify-between gap-3 border-b last:border-0 border-gray-50"
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              <span className={`${item.flagClass} flex-shrink-0`}></span>
                              <span className="text-body-sm sm:text-body-lg text-gray-900 min-w-0 break-words">{item.country} ({item.arCountry})</span>
                            </div>
                            <span className="text-body-sm sm:text-body-lg text-gray-500 flex-shrink-0">{item.code}</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                  {errors.mobile && <span className="text-red-500 text-label font-bold">{errors.mobile}</span>}
                </div>

                {otpSent && (
                  <div className="flex flex-col gap-1.5">
                    <label htmlFor="otp-input" className="text-[13px] font-semibold text-gray-900">
                      {t("login.verificationCode")} <span className="text-red-600">*</span>
                    </label>
                    <input
                      id="otp-input"
                      type="text"
                      inputMode="numeric"
                      autoComplete="one-time-code"
                      value={otp}
                      onChange={(e) => { setOtp(e.target.value); if (errors.otp) setErrors({ ...errors, otp: '' }); }}
                      className={`${inputClass(!!errors.otp)} text-center font-bold tracking-[8px] placeholder:font-normal placeholder:tracking-normal`}
                      placeholder={t("login.enterOtp")}
                    />
                    {errors.otp && <span className="text-red-500 text-label font-bold">{errors.otp}</span>}
                  </div>
                )}
              </>
            )}

              <button
                id="submit-button"
                type={mode === 'otp' && !otpSent ? 'button' : 'submit'}
                disabled={loading || reduxLoading}
                onClick={mode === 'otp' && !otpSent ? handleSendOtp : undefined}
                className="mt-1 w-full h-12 bg-brand-yellow hover:bg-brand-yellow-dark text-on-brand text-base font-bold rounded-lg transition-colors disabled:opacity-50 cursor-pointer active:scale-[0.99]"
              >
                {mode === 'otp' && !otpSent ? t("forgotPassword.sendOtp") : (loading || reduxLoading ? t("login.pleaseWait") : t("login.logIn"))}
              </button>

              {/* Forgot password row — commented out: "Forgot your password?" + the website list (Al-Talayi, Roya, Afaq, Arkan, Imdad).
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
                <Link href={lp("/customer/account/forgotpassword")} className="text-gray-500 hover:text-black">
                  {t("login.forgotPasswordFor")}
                </Link>
                {forgotSites.map((site) => (
                  <button
                    key={site.website_id}
                    type="button"
                    onClick={() => openForgotPassword(site)}
                    className="font-semibold text-gray-900 underline decoration-brand-yellow decoration-2 underline-offset-4 hover:text-brand-yellow-dark cursor-pointer"
                  >
                    {site.label}
                  </button>
                ))}
              </div>
              */}
            </form>

            <p className="mt-5 flex items-center justify-center gap-2 text-[13px] text-gray-600">
              <ShieldCheck size={16} className="text-brand-yellow-dark shrink-0" aria-hidden="true" />
              {t("login.accessNote")}
            </p>
          </div>
        </div>
      </main>

      {/* Footer bar */}
      <footer className="w-full bg-gray-900 text-gray-300 text-xs">
        <div className="mx-auto max-w-[1600px] px-4 sm:px-8 py-5 flex flex-col sm:flex-row items-center justify-between gap-3">
          <span>{t("login.footerLeft")}</span>
          <span className="flex items-center gap-4">
            <a href="/privacy-policy" className="hover:text-white transition-colors">{t("login.privacy")}</a>
            <span className="h-4 w-px bg-gray-600" aria-hidden="true" />
            <span>{t("login.copyright")}</span>
          </span>
        </div>
      </footer>
    </div>
  );
}
