"use client";
import { useTranslation } from "@/hooks/useTranslation";
import { useLocalePath } from "@/hooks/useLocalePath";

import { useEffect, useRef, useState } from "react";
import { useRouter, usePathname } from "next/navigation";
import { useSelector, useDispatch } from "react-redux";
import { RootState, AppDispatch } from "@/store/store";
import { fetchCustomerInfo } from "@/store/actions/customerActions";
import Sidebar from "@/components/Sidebar";
import PortalDropdown from "@/components/PortalDropdown";
import { useSession } from "next-auth/react";
import Link from "next/link";
import BusinessOverviewEditModal from "@/components/BusinessOverviewEditModal";
import { redirectToLogin } from "@/utils/helpers";
import { Hourglass } from "lucide-react";
import CreditLimit from "@/app/components/CreditLimit";
import useSWR from "swr";
import type { MagentoAccountBox, MagentoAccountLink, MagentoAccountPage } from "@/src/lib/magentoOrderView";
import { AccountSkeleton, SidebarSkeleton } from "@/components/skeletons";
import { getClientStoreConfig } from "@/lib/store/client-config";
import { getClientLocale } from "@/lib/api/api-client";


type CustomAttribute = {
    attribute_code: string;
    value: string;
};

type Address = {
    id?: number | string;
    default_billing?: boolean;
    default_shipping?: boolean;
    firstname?: string;
    lastname?: string;
    street?: string[];
    city?: string;
    postcode?: string;
    country_id?: string;
    country_code?: string;
    telephone?: string;
    company?: string;
};

export default function MyAccountPage() {
    const router = useRouter();
    const { t, locale } = useTranslation();
    const lp = useLocalePath();
    const pathname = usePathname();
    const dispatch = useDispatch<AppDispatch>();
    // Display currency of the selected website + language (Magento storeConfig).
    const [currency, setCurrency] = useState("");
    useEffect(() => {
        let alive = true;
        getClientStoreConfig(locale).then((cfg) => {
            if (alive) setCurrency(cfg?.default_display_currency_code ?? "");
        });
        return () => { alive = false; };
    }, [locale]);
    const { data: session, status } = useSession();
    const { data: customer, loading } = useSelector((state: RootState) => state.customer);
    const token = useSelector((state: RootState) => state.auth.token);

    // Role flags driven by account-sidebar user_type.
    // Uses the same sessionStorage cache written by Navbar to avoid a redundant API call.
    const [isSalesPerson, setIsSalesPerson] = useState(false);
    const [isMultiCompany, setIsMultiCompany] = useState(false);
    const [isCompanySubAccount, setIsCompanySubAccount] = useState(false);
    useEffect(() => {
        const accessToken = (session as any)?.accessToken as string | undefined;
        if (!accessToken) { setIsSalesPerson(false); setIsMultiCompany(false); setIsCompanySubAccount(false); return; }
        if (typeof sessionStorage === "undefined") return;
        const ROLE_CACHE = "altalayi_user_type_v1";
        const TOKEN_CACHE = "altalayi_role_token_v1";
        if (sessionStorage.getItem(TOKEN_CACHE) === accessToken) {
            const type = sessionStorage.getItem(ROLE_CACHE) || "Customer";
            setIsSalesPerson(type === "Sales Person");
            setIsMultiCompany(type === "Multiple Company User");
            setIsCompanySubAccount(type === "Company Sub Account");
            return;
        }
        fetch("/api/kleverapi/account-sidebar", {
            headers: { Authorization: `Bearer ${accessToken}` },
        }).then(r => r.json()).then(data => {
            const type = data?.user_type || "Customer";
            if (type !== "Guest") {
                sessionStorage.setItem(ROLE_CACHE, type);
                sessionStorage.setItem(TOKEN_CACHE, accessToken);
            }
            setIsSalesPerson(type === "Sales Person");
            setIsMultiCompany(type === "Multiple Company User");
            setIsCompanySubAccount(type === "Company Sub Account");
        }).catch(() => { });
    }, [(session as any)?.accessToken]);

    const [isSubAccountSession, setIsSubAccountSession] = useState(false);

    useEffect(() => {
        if (typeof window !== "undefined") {
            const isSub = localStorage.getItem("isSubAccount") === "true";
            setIsSubAccountSession(isSub);

            // Redirect sub-account users to their dedicated page
            if (isSub) {
                router.replace(lp("/subaccount/my-account"));
                return;
            }
        }
    }, [pathname, router]);

    // Redirect direct sub account login to the sub account My Account page
    useEffect(() => {
        if (isCompanySubAccount) {
            router.replace(lp("/subaccount/my-account"));
        }
    }, [isCompanySubAccount]);

    const [businessOverview, setBusinessOverview] = useState<any>(null);
    const [overviewError, setOverviewError] = useState<string | null>(null);
    const [targets, setTargets] = useState<any>(null);
    const [availableYears, setAvailableYears] = useState<number[]>([]);
    // "" = not chosen yet: the first load asks Magento for every year and picks the latest one.
    const [selectedYear, setSelectedYear] = useState<string>("");
    // Set when the latest year was picked from the first response, so that change doesn't refetch.
    const skipYearFetch = useRef(false);
    const [isEditModalOpen, setIsEditModalOpen] = useState(false);
    // The customer reducer never sets its own loading/error — so track a failed profile
    // fetch here to render an error fallback (with retry) instead of a blank page.
    const [fetchError, setFetchError] = useState(false);

    const fetchTargets = async (year: string) => {
        try {
            const response = await fetch(`/api/kleverapi/targets-achievements${year ? `?year=${year}` : ""}`);
            const data = await response.json();

            const years: number[] = Array.isArray(data.available_years) ? data.available_years.map(Number) : [];
            if (years.length > 0) setAvailableYears(years);

            // No year chosen yet: default the dropdown to the latest year Magento has data for.
            let wanted = year;
            if (!wanted && years.length > 0) {
                wanted = String(Math.max(...years));
                skipYearFetch.current = true;
                setSelectedYear(wanted);
            }

            // Show the entry for the selected year (fall back to the first one returned).
            const list: any[] = Array.isArray(data.years) ? data.years : [];
            const yearData = list.find((y) => String(y?.year) === wanted) || list[0] || {};
            setTargets(yearData);
        } catch (err) {
            console.error("Targets Fetch Error:", err);
            setTargets({});
        }
    };

    const fetchOverview = async () => {
        try {
            const response = await fetch("/api/kleverapi/business-overview", {
                headers: { "x-locale": getClientLocale() },
            });
            const data = await response.json().catch(() => null);
            if (!response.ok) {
                // Magento refused: show its message instead of filling the card with "N/A".
                setBusinessOverview(null);
                setOverviewError(data?.details?.[0]?.message || data?.error || t("common.failed"));
                return;
            }
            setOverviewError(null);
            setBusinessOverview(Array.isArray(data) ? data[0] : data);
        } catch (err) {
            console.error("Overview Fetch Error:", err);
            setOverviewError(t("common.failed"));
        }
    };

    useEffect(() => {
        if (status === "unauthenticated") {
            redirectToLogin(router);
            return;
        }

        if (status === "authenticated" && token) {
            setFetchError(false);
            dispatch(fetchCustomerInfo((err: any) => { if (err) setFetchError(true); }));
            fetchOverview();
        }
    }, [status, token, dispatch, router]);

    // Targets reload when the year changes; the first run (no year yet) loads the latest year.
    useEffect(() => {
        if (status !== "authenticated" || !token) return;
        if (skipYearFetch.current) {
            skipYearFetch.current = false;
            return;
        }
        fetchTargets(selectedYear);
    }, [status, token, selectedYear]);

    // Re-attempt loading the account profile after an error (used by the error fallback).
    const retryLoad = () => {
        setFetchError(false);
        dispatch(fetchCustomerInfo((err: any) => { if (err) setFetchError(true); }));
        fetchOverview();
        fetchTargets(selectedYear);
    };

    // Magento's value as is (a real "0" stays "0"); the translated "N/A" only when Magento has no value.
    const getOverviewAttr = (key: string) => {
        const value = businessOverview?.[key];
        return value === null || value === undefined || String(value).trim() === "" ? t("m.n-a") : String(value);
    };

    // Full-page skeleton while the session is still resolving, OR while we're authenticated
    // and the profile hasn't arrived yet (and hasn't errored). NEVER return blank/null:
    // the redux `loading` flag is never set by the reducer, so the loading state is derived
    // from session status + whether we actually have data. Unauthenticated users are being
    // redirected to login by the effect above — they see the skeleton briefly, not a blank.
    const showSkeleton = loading || status === "loading" || (!customer && !fetchError);
    if (showSkeleton) {
        return (
            <div className="min-h-screen flex flex-col w-full bg-surface font-rubik">
                <div className="flex flex-col lg:flex-row flex-1 w-full">
                    <SidebarSkeleton />
                    <main className="flex-1 min-w-0">
                        <AccountSkeleton />
                    </main>
                </div>
            </div>
        );
    }

    // Fetch failed and we have no profile data → proper error fallback with retry (never blank).
    if (!customer) {
        return (
            <div className="min-h-screen flex flex-col w-full bg-surface font-rubik">
                <div className="flex flex-col lg:flex-row flex-1 w-full">
                    <Sidebar />
                    <main className="flex-1 w-full px-4 md:px-6 lg:px-8 py-4 md:py-6 lg:py-5">
                        <h1 className="text-h3 sm:text-[22px] md:text-[26px] font-bold text-black mb-6 md:mb-10 uppercase tracking-wide">
                            {t("account.title")}
                        </h1>
                        <div className="border border-gray-300 bg-white shadow-sm rounded-none p-8 md:p-12 text-center max-w-xl">
                            <p className="text-body-xl font-bold text-black mb-2 uppercase">{t("common.error")}</p>
                            <p className="text-body text-gray-600 mb-6">{t("m.sorry-there-has-been-an-error-processing-your-request-please-try-again-later")}</p>
                            <button
                                onClick={retryLoad}
                                className="bg-brand-yellow hover:bg-brand-yellow-dark text-black text-body-sm font-bold px-6 py-2.5 uppercase transition-all rounded-sm"
                            >
                                {t("common.tryAgain")}
                            </button>
                        </div>
                    </main>
                </div>
            </div>
        );
    }

    const getAttr = (code: string, fallback: string = "N/A") => {
        if ((customer as any)[code] !== undefined) return (customer as any)[code];
        if ((customer as any).extension_attributes && (customer as any).extension_attributes[code] !== undefined) {
            return (customer as any).extension_attributes[code];
        }
        const attr = (customer as any).custom_attributes?.find(
            (a: CustomAttribute) => a.attribute_code === code
        )?.value;
        return attr ? attr : fallback;
    }

    const formatCurrency = (val: string) => {
        if (!val || val === "N/A") return "0.00";
        const num = parseFloat(val);
        if (isNaN(num)) return val;
        return num.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    };

    const cardBase = "border border-gray-300 bg-white shadow-sm rounded-none";
    const sectionHeader = "bg-[#f5f5f5] px-4 py-3 border-b border-gray-300 text-black font-bold uppercase text-body";

    const addresses = (customer as any).addresses as Address[] | undefined;
    const defaultBilling = addresses?.find((a: Address) => a.default_billing);
    const defaultShipping = addresses?.find((a: Address) => a.default_shipping);

    // Address priority: default billing → default shipping → first address.
    const selectedAddress = defaultBilling || defaultShipping || addresses?.[0];
    // Resolve a field across that priority so an empty value on the primary falls through
    // (e.g. the default address has no company → use the next address that does).
    const pickAddr = (field: keyof Address): string | undefined =>
        (defaultBilling?.[field] as string | undefined)
        || (defaultShipping?.[field] as string | undefined)
        || (addresses?.[0]?.[field] as string | undefined)
        || undefined;

    // customer_mobile comes from GraphQL custom_attributes (normalized to attribute_code).
    const customerMobile = getAttr("customer_mobile") !== "N/A"
        ? getAttr("customer_mobile")
        : pickAddr("telephone") || "N/A";
    const customerCompany = pickAddr("company") || "N/A";
    const addrCity = pickAddr("city");
    const addrCountry = pickAddr("country_code") || pickAddr("country_id") || "SA";
    const customerLocation = addrCity ? `${addrCity} ,${addrCountry}` : "N/A";
    const customerCode = getAttr("customer_code");
    const customerIndustry = getAttr("industry");

    // TEMP: trace the GraphQL-derived address mapping (remove after verifying).
    console.log('[MY ACCOUNT] selected address:', selectedAddress);
    console.log('[MY ACCOUNT] company:', selectedAddress?.company, '→ mapped:', customerCompany);
    console.log('[MY ACCOUNT] telephone:', selectedAddress?.telephone, '→ mapped mobile:', customerMobile);
    console.log('[MY ACCOUNT] city:', selectedAddress?.city);
    console.log('[MY ACCOUNT] country:', selectedAddress?.country_code);


    return (
        <>


            <div className="min-h-screen flex flex-col w-full bg-surface font-rubik">
                <div className="flex flex-col lg:flex-row flex-1 w-full">
                    <Sidebar />

                    {/* Right Content */}
                    <main className="flex-1 w-full px-4 md:px-6 lg:px-8 py-4 md:py-6 lg:py-5">

                        {/* Sub-account Identity Banner */}
                        {isSubAccountSession && (
                            <div className="bg-[#e7f6e7] border-l-4 border-[#2d8a2d] text-[#1b5e20] p-4 mb-8 flex items-center gap-3 animate-in fade-in slide-in-from-top duration-500 shadow-sm" role="alert">
                                <span className="text-[#2d8a2d] font-bold text-lg">✔</span>
                                <p className="text-body-lg font-medium tracking-tight">{t("account.youAreLoggedAs")}</p>
                            </div>
                        )}

                        {/* Sales Person: Magento's own My Account page for this login and website. */}
                        {isSalesPerson && (session as any)?.accessToken ? (
                            <SalesPersonAccountView token={(session as any).accessToken} onEditBusinessOverview={() => setIsEditModalOpen(true)} />
                        ) : (<>
                        <h1 className="text-h3 sm:text-[22px] md:text-[26px] font-bold text-black mb-6 md:mb-10 uppercase tracking-wide">
                            {t("account.title")}
                        </h1>

                        <div className="space-y-8">
                            {/* ACCOUNT INFORMATION */}
                            <div>
                                <h2 className="text-body-lg md:text-h3-sm font-bold text-black uppercase mb-3">{t("account.accountInformation")}</h2>
                                <hr className="border-gray-200 mb-6" />

                                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-6 gap-4 md:gap-6">
                                    {/* Contact Information */}
                                    <div className={`${cardBase} md:col-span-1 lg:col-span-2`}>
                                        <div className={sectionHeader}>
                                            {t("account.contactInformation")}
                                        </div>
                                        <div className="p-3 md:p-5 text-body text-gray-700 space-y-2.5 font-medium leading-relaxed">
                                            <p>{t("account.contactName")}: {(customer as any).firstname} {(customer as any).lastname}</p>
                                            <p>{t("account.email")}: {(customer as any).email}</p>
                                            {customerMobile !== "N/A" && <p>{t("account.customerMobile")}: {customerMobile}</p>}
                                            {!isSalesPerson && !isMultiCompany && !isCompanySubAccount && customerCompany !== "N/A" && <p>{t("account.companyName")}: {customerCompany}</p>}
                                            {!isSalesPerson && !isMultiCompany && !isCompanySubAccount && customerCode !== "N/A" && <p>{t("account.customerCode")}: {customerCode}</p>}
                                            {!isSalesPerson && !isMultiCompany && !isCompanySubAccount && customerIndustry !== "N/A" && <p>{t("m.industry")}: {customerIndustry}</p>}
                                            {!isSalesPerson && !isMultiCompany && !isCompanySubAccount && customerLocation !== "N/A" && <p>{t("m.location")}: {customerLocation}</p>}
                                            <p>{t("account.contactInformation")}: {(customer as any).email} ,{customerMobile !== "N/A" ? customerMobile : ""}</p>

                                            <div className="flex flex-col md:flex-row gap-3 pt-4 md:pt-6">
                                                <Link href={lp("/customer/account/edit")} className="w-full md:w-auto text-center bg-brand-yellow hover:bg-brand-yellow-dark text-black text-body-sm font-bold px-6 py-2 uppercase transition-all rounded-sm">
                                                    {t("m.edit")}
                                                </Link>
                                                <Link href={lp("/customer/account/edit?change=password")} className="w-full md:w-auto text-center bg-brand-yellow hover:bg-brand-yellow-dark text-black text-body-sm font-bold px-6 py-2 uppercase transition-all rounded-sm whitespace-nowrap">
                                                    {t("changePassword.title")}
                                                </Link>
                                            </div>
                                        </div>
                                    </div>

                                    {/* Business Overview — hidden for Sales Person / Multiple Company / Sub Account */}
                                    {!isSalesPerson && !isMultiCompany && !isCompanySubAccount && (
                                        <div className={`${cardBase} md:col-span-1 lg:col-span-2`}>
                                            <div className={sectionHeader + " flex justify-between items-center"}>
                                                <span>{t("dashboard.businessOverview")}</span>
                                                <button
                                                    onClick={() => setIsEditModalOpen(true)}
                                                    className="bg-brand-yellow hover:bg-black hover:text-white text-black text-caption font-bold px-4 py-1.5 uppercase transition-all rounded-sm shadow-sm"
                                                >
                                                    {t("m.edit")}
                                                </button>
                                            </div>
                                            <div className="p-3 md:p-5 text-body text-gray-700 space-y-2.5 font-medium leading-relaxed">
                                                {overviewError ? (
                                                    <p className="text-[#e02b27]">{overviewError}</p>
                                                ) : (
                                                    <>
                                                        <p>{t("m.company-size")}: {getOverviewAttr("total_employees")} {t("account.employees")}, {getOverviewAttr("trucks")} {t("account.trucks")}, {getOverviewAttr("annual_revenue")} {t("account.annualRevenue")}</p>
                                                        <p>{t("m.business-model")}: {getOverviewAttr("business_model")}</p>
                                                        <p>{t("m.products-services-offered")}: {getOverviewAttr("products_offered")}</p>
                                                    </>
                                                )}
                                            </div>
                                        </div>
                                    )}

                                    {/* Sales Data (Qty) — hidden for Sales Person / Multiple Company / Sub Account */}
                                    {!isSalesPerson && !isMultiCompany && !isCompanySubAccount && (
                                        <div className={`${cardBase} md:col-span-1 lg:col-span-2`}>
                                            <div className={sectionHeader}>
                                                {t("m.sales-data-qty")}
                                            </div>
                                            <div className="p-3 md:p-5 text-body text-gray-700 space-y-2.5 font-medium leading-relaxed">
                                                <p>{t("m.total-sales-qty")}: {getAttr("total_sales_qty", "0")}</p>
                                                <p>{t("m.order-frequency")}: {getAttr("order_frequency", "0")} {t("account.ordersPerMonth")}</p>
                                            </div>
                                        </div>
                                    )}

                                    {/* Targets & Achievements — hidden for Sales Person / Multiple Company / Sub Account */}
                                    {!isSalesPerson && !isMultiCompany && !isCompanySubAccount && (
                                        <div className={`${cardBase} md:col-span-1 lg:col-span-3`}>
                                            <div className={sectionHeader + " flex justify-between items-center"}>
                                                <span>{t("m.targets-and-achievements")}</span>
                                                <PortalDropdown
                                                    value={String(selectedYear)}
                                                    onChange={(v) => setSelectedYear(v)}
                                                    options={(availableYears.length > 0 ? availableYears : selectedYear ? [selectedYear] : []).map((y) => ({ value: String(y), label: String(y) }))}
                                                    className="w-[110px] normal-case font-normal"
                                                    minWidth={90}
                                                    compact
                                                />
                                            </div>
                                            <div className="p-3 md:p-5 text-body text-gray-700 space-y-2.5 font-medium leading-relaxed">
                                                <p>{t("m.sales-targets")}: {targets?.sales_target ?? "N/A"}</p>
                                                <p>{t("m.achievements")}: {targets?.achievement ?? "N/A"}</p>
                                                <p>{t("m.incentive")}: {currency} {formatCurrency(String(targets?.incentive ?? "0"))}</p>
                                                <p>{t("m.customer-incentive")}: {currency} {formatCurrency(String(targets?.customer_incentive ?? "0"))}</p>
                                            </div>
                                        </div>
                                    )}

                                    {/* Customer Behavior — hidden for Sales Person / Multiple Company / Sub Account */}
                                    {!isSalesPerson && !isMultiCompany && !isCompanySubAccount && (
                                        <div className={`${cardBase} md:col-span-2 lg:col-span-3`}>
                                            <div className={sectionHeader}>
                                                {t("m.customer-behavior")}
                                            </div>
                                            <div className="p-3 md:p-5 text-body text-gray-700 space-y-2.5 font-medium leading-relaxed">
                                                <p>{t("m.payment-historydso")}: {getAttr("payment_history")}</p>
                                                <p>{t("m.credit-limit")}: {currency} {formatCurrency(getAttr("total_credit_limit"))}</p>
                                                <p>{t("m.credit-period")}: {getAttr("credit_period")} {t("account.days")}</p>
                                            </div>
                                        </div>
                                    )}
                                </div>
                            </div>

                            {/* CREDIT ACCOUNT INFORMATION */}
                            <CreditLimit />

                            {/* ADDRESS BOOK — hidden for Sales Person / Multiple Company / Sub Account */}

                            {!isSalesPerson && !isMultiCompany && !isCompanySubAccount && <div>
                                <h2 className="text-body-lg md:text-h3-sm font-bold text-black uppercase mb-3">{t("addressBook.title")}</h2>
                                <hr className="border-gray-200 mb-6" />

                                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 md:gap-6">
                                    {/* Default Billing Address Card */}
                                    <div className={cardBase + " flex flex-col"}>
                                        <div className={sectionHeader}>
                                            {t("addressBook.defaultBillingAddress")}
                                        </div>
                                        <div className="p-3 md:p-5 flex flex-col flex-1">
                                            {defaultBilling ? (
                                                <div className="text-body text-gray-800 leading-relaxed space-y-1 font-normal flex-1">
                                                    <p dir="ltr" style={{ unicodeBidi: "isolate" }}>{defaultBilling.firstname} {defaultBilling.lastname}</p>
                                                    {defaultBilling.company && <p dir="ltr" style={{ unicodeBidi: "isolate" }}>{defaultBilling.company}</p>}
                                                    {defaultBilling.street?.map((s: string, i: number) => <p key={i} dir="ltr" style={{ unicodeBidi: "isolate" }}>{s}</p>)}
                                                    <p dir="ltr" style={{ unicodeBidi: "isolate" }}>{defaultBilling.city}, {defaultBilling.postcode}</p>
                                                    {(() => { const c = defaultBilling.country_code || defaultBilling.country_id; return c ? <p>{c === 'SA' ? t("data.Saudi Arabia") : c}</p> : null; })()}
                                                    <p dir="ltr" style={{ unicodeBidi: "isolate" }}>T: {defaultBilling.telephone}</p>
                                                </div>
                                            ) : (
                                                <p className="text-body text-gray-500 italic flex-1">{t("addressBook.noBillingAddress")}</p>
                                            )}
                                        </div>
                                    </div>

                                    {/* Default Shipping Address Card */}
                                    <div className={cardBase + " flex flex-col"}>
                                        <div className={sectionHeader}>
                                            {t("addressBook.defaultShippingAddress")}
                                        </div>
                                        <div className="p-3 md:p-5 flex flex-col flex-1">
                                            {defaultShipping ? (
                                                <div className="text-body text-gray-800 leading-relaxed space-y-1 font-normal flex-1">
                                                    <p dir="ltr" style={{ unicodeBidi: "isolate" }}>{defaultShipping.firstname} {defaultShipping.lastname}</p>
                                                    {defaultShipping.company && <p dir="ltr" style={{ unicodeBidi: "isolate" }}>{defaultShipping.company}</p>}
                                                    {defaultShipping.street?.map((s: string, i: number) => <p key={i} dir="ltr" style={{ unicodeBidi: "isolate" }}>{s}</p>)}
                                                    <p dir="ltr" style={{ unicodeBidi: "isolate" }}>{defaultShipping.city}, {defaultShipping.postcode}</p>
                                                    {(() => { const c = defaultShipping.country_code || defaultShipping.country_id; return c ? <p>{c === 'SA' ? t("data.Saudi Arabia") : c}</p> : null; })()}
                                                    <p dir="ltr" style={{ unicodeBidi: "isolate" }}>T: {defaultShipping.telephone}</p>
                                                </div>
                                            ) : (
                                                <p className="text-body text-gray-500 italic flex-1">{t("addressBook.noShippingAddress")}</p>
                                            )}

                                            <div className="pt-4 md:pt-8">
                                                {defaultShipping?.id ? (
                                                    <Link href={lp(`/customer/address/edit/id/${defaultShipping.id}`)} className="w-full md:w-auto text-center bg-brand-yellow hover:bg-brand-yellow-dark text-black text-body font-bold px-4 md:px-8 py-2.5 uppercase transition-all rounded-sm inline-block">
                                                        {t("addressBook.editAddress")}
                                                    </Link>
                                                ) : (
                                                    <Link href={lp("/customer/address")} className="w-full md:w-auto text-center bg-brand-yellow hover:bg-brand-yellow-dark text-black text-body font-bold px-4 md:px-8 py-2.5 uppercase transition-all rounded-sm inline-block">
                                                        {t("addressBook.editAddress")}
                                                    </Link>
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>}
                        </div>
                        </>)}
                    </main>
                </div>
            </div>

            <BusinessOverviewEditModal
                isOpen={isEditModalOpen}
                onClose={() => setIsEditModalOpen(false)}
                initialData={businessOverview}
                onSuccess={fetchOverview}
            />
        </>
    );
}

// ─── Sales Person: My Account exactly as Magento's own page shows it ───────────────────────────
// Magento's blocks, box titles, lines, year switch, credit tiles and links for this login and
// store view (GET /api/kleverapi/my-account?view=magento). Used only for the Sales Person account.

const salesFetcher = async ([url, token]: [string, string]) => {
    const res = await fetch(url, { headers: { Authorization: `Bearer ${token}` }, cache: "no-store" });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return res.json();
};

const SP_CARD = "border border-gray-300 bg-white shadow-sm rounded-none";
const SP_HEADER = "bg-[#f5f5f5] px-4 py-3 border-b border-gray-300 text-black font-bold uppercase text-body";
const SP_BUTTON = "w-full md:w-auto text-center bg-brand-yellow hover:bg-brand-yellow-dark text-black text-body-sm font-bold px-6 py-2 uppercase transition-all rounded-sm whitespace-nowrap cursor-pointer";
// Magento's three credit tiles, in Magento's order: total, used, available.
const SP_CREDIT_COLORS = [
    { icon: "bg-[#2980b9]", body: "bg-[#3498db]" },
    { icon: "bg-[#c0392b]", body: "bg-[#e74c3c]" },
    { icon: "bg-[#16a085]", body: "bg-[#1abc9c]" },
];

function SalesPersonLines({ lines }: { lines: MagentoAccountBox["lines"] }) {
    return (
        <>
            {lines.map((l, i) => (
                <p key={i}>
                    {l.href ? <a href={l.href} className="hover:text-brand-yellow"><bdi>{l.text}</bdi></a> : <bdi>{l.text}</bdi>}
                </p>
            ))}
        </>
    );
}

function SalesPersonAccountView({ token, onEditBusinessOverview }: { token: string; onEditBusinessOverview: () => void }) {
    const { t, isRtl } = useTranslation();
    const lp = useLocalePath();
    const [years, setYears] = useState<Record<string, string>>({});
    const { data, error, isLoading, mutate } = useSWR<MagentoAccountPage>(
        ["/api/kleverapi/my-account?view=magento", token],
        salesFetcher,
        { revalidateOnFocus: false }
    );

    if (error) {
        return (
            <div className="bg-red-50 border border-red-100 text-red-700 p-4 md:p-8 rounded-md flex flex-col sm:flex-row sm:items-center gap-3">
                <span className="text-body-lg font-medium flex-1">{t("m.sorry-there-has-been-an-error-processing-your-request-please-try-again-later")}</span>
                <button onClick={() => mutate()} className="px-4 py-1.5 bg-white border border-red-200 text-body text-red-700 hover:bg-red-100 transition-colors rounded-xs cursor-pointer">
                    {t("common.tryAgain")}
                </button>
            </div>
        );
    }
    if (isLoading || !data) return <AccountSkeleton />;

    const action = (a: MagentoAccountLink, key: string, small = false) =>
        a.kind === "business-overview" ? (
            <button key={key} type="button" onClick={onEditBusinessOverview}
                className={small ? "bg-brand-yellow hover:bg-black hover:text-white text-black text-caption font-bold px-4 py-1.5 uppercase transition-all rounded-sm shadow-sm cursor-pointer" : SP_BUTTON}>
                {a.label}
            </button>
        ) : (
            <Link key={key} href={lp(a.href)} className={SP_BUTTON}>{a.label}</Link>
        );

    const box = (b: MagentoAccountBox, key: string) => {
        const selected = years[key] ?? b.years?.find((y) => y.selected)?.year ?? b.years?.[0]?.year;
        return (
            <div key={key} className={SP_CARD}>
                <div className={`${SP_HEADER} flex justify-between items-center gap-3`}>
                    <span>{b.title}</span>
                    {b.titleAction && action(b.titleAction, "title", true)}
                    {b.years && b.years.length > 0 && (
                        <PortalDropdown
                            value={String(selected)}
                            onChange={(v) => setYears((prev) => ({ ...prev, [key]: v }))}
                            options={b.years.map((y) => ({ value: String(y.year), label: String(y.label) }))}
                            className="w-[110px] normal-case font-normal"
                            minWidth={90}
                            compact
                        />
                    )}
                </div>
                <div className="p-3 md:p-5 text-body text-gray-700 space-y-2.5 font-medium leading-relaxed">
                    <SalesPersonLines lines={b.years ? b.years.find((y) => y.year === selected)?.lines ?? [] : b.lines} />
                    {b.actions.length > 0 && (
                        <div className="flex flex-col md:flex-row gap-3 pt-4 md:pt-6">
                            {b.actions.map((a, i) => action(a, String(i)))}
                        </div>
                    )}
                </div>
            </div>
        );
    };

    return (
        <div dir={isRtl ? "rtl" : "ltr"}>
            {data.title && (
                <h1 className="text-h3 sm:text-[22px] md:text-[26px] font-bold text-black mb-6 md:mb-10 uppercase tracking-wide">{data.title}</h1>
            )}
            <div className="space-y-8">
                {data.sections.map((s, si) => (
                    <section key={si}>
                        {s.title && <h2 className="text-body-lg md:text-h3-sm font-bold text-black uppercase mb-3">{s.title}</h2>}
                        <hr className="border-gray-200 mb-6" />
                        {s.kind === "credit" ? (
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 md:gap-6">
                                {s.credit.map((c, i) => {
                                    const color = SP_CREDIT_COLORS[i % SP_CREDIT_COLORS.length];
                                    return (
                                        <div key={i} className="flex shadow-sm rounded-sm overflow-hidden">
                                            <div className={`w-16 md:w-20 flex items-center justify-center p-3 ${color.icon}`}>
                                                <Hourglass className="text-white w-6 h-6 md:w-8 md:h-8" />
                                            </div>
                                            <div className={`flex-1 p-3 md:p-4 flex flex-col justify-center items-end text-white ${color.body}`}>
                                                <span className="text-micro md:text-caption font-bold uppercase tracking-tight opacity-90">{c.title}</span>
                                                <bdi className="text-base md:text-xl font-bold mt-1 md:mt-1.5">{c.amount}</bdi>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        ) : (
                            <div className={`grid grid-cols-1 md:grid-cols-2 ${s.boxes.length > 2 ? "lg:grid-cols-3" : ""} gap-4 md:gap-6`}>
                                {s.boxes.map((b, bi) => box(b, `${si}-${bi}`))}
                            </div>
                        )}
                    </section>
                ))}
            </div>
        </div>
    );
}
