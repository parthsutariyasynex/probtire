"use client";
import { useTranslation } from "@/hooks/useTranslation";
import { useLocalePath } from "@/hooks/useLocalePath";

import React, { useCallback, useEffect, useState } from "react";
import { useRouter, usePathname } from "next/navigation";
import { useSession } from "next-auth/react";
import Sidebar from "@/components/Sidebar";
import BusinessOverviewEditModal from "@/components/BusinessOverviewEditModal";
import MagentoAccountView from "@/components/account/MagentoAccountView";
import { redirectToLogin } from "@/utils/helpers";
import { AccountSkeleton, SidebarSkeleton } from "@/components/skeletons";
import { getClientLocale } from "@/lib/api/api-client";

const ROLE_CACHE_KEY = "altalayi_user_type_v1";
const TOKEN_CACHE_KEY = "altalayi_role_token_v1";

// My Account while a Sales Person (or a company) is "logged in as" an account, and for a direct Company Sub
// Account login: Magento's own My Account page of THAT account — contact, business overview, sales data,
// targets, customer behaviour, credit tiles and address book — read with that account's own token.
export default function SubAccountMyAccountPage() {
    const router = useRouter();
    const { t } = useTranslation();
    const lp = useLocalePath();
    const pathname = usePathname();
    const { data: session, status } = useSession();
    const sessionToken = (session as any)?.accessToken as string | undefined;

    const [userType, setUserType] = useState<string>("");
    const [roleLoaded, setRoleLoaded] = useState(false);
    const [actingToken, setActingToken] = useState<string | null>(null);
    const [isActing, setIsActing] = useState(false);
    const [ready, setReady] = useState(false);

    // Business Overview "Edit" (same dialog as My Account)
    const [isEditOpen, setIsEditOpen] = useState(false);
    const [overview, setOverview] = useState<any>(null);
    const [refreshKey, setRefreshKey] = useState(0);

    // user_type of the logged-in login (cached per token)
    useEffect(() => {
        if (!sessionToken) { setRoleLoaded(true); return; }
        if (typeof sessionStorage === "undefined") { setRoleLoaded(true); return; }
        if (sessionStorage.getItem(TOKEN_CACHE_KEY) === sessionToken) {
            setUserType(sessionStorage.getItem(ROLE_CACHE_KEY) || "");
            setRoleLoaded(true);
            return;
        }
        fetch("/api/kleverapi/account-sidebar", { headers: { Authorization: `Bearer ${sessionToken}` } })
            .then((r) => r.json())
            .then((data) => {
                const type = data?.user_type || "Customer";
                if (type !== "Guest") {
                    sessionStorage.setItem(ROLE_CACHE_KEY, type);
                    sessionStorage.setItem(TOKEN_CACHE_KEY, sessionToken);
                }
                setUserType(type);
                setRoleLoaded(true);
            })
            .catch(() => setRoleLoaded(true));
    }, [sessionToken]);

    // Which account's page: the "Login as" account (token saved by the login step) or the login itself.
    useEffect(() => {
        if (!roleLoaded || typeof window === "undefined") return;
        const acting = localStorage.getItem("isSubAccount") === "true";
        if (!acting && userType !== "Company Sub Account") {
            router.replace(lp("/customer/account"));
            return;
        }
        let token: string | null = null;
        if (acting) {
            try { token = JSON.parse(localStorage.getItem("subAccountData") || "{}")?.token || null; } catch { /* ignore */ }
        }
        setIsActing(acting);
        setActingToken(token);
        setReady(true);
    }, [pathname, router, roleLoaded, userType]);

    useEffect(() => {
        if (status === "unauthenticated") redirectToLogin(router);
    }, [status, router]);

    const token = actingToken || sessionToken || "";

    const loadOverview = useCallback(async () => {
        if (!token) return;
        try {
            const res = await fetch("/api/kleverapi/business-overview", {
                headers: { Authorization: `Bearer ${token}`, "x-locale": getClientLocale() },
            });
            const data = await res.json().catch(() => null);
            if (res.ok) setOverview(Array.isArray(data) ? data[0] : data);
        } catch { /* the dialog opens empty */ }
    }, [token]);

    useEffect(() => { if (ready) loadOverview(); }, [ready, loadOverview]);

    if (!roleLoaded || !ready || !token) {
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

    // Sales Person acting: "You are logged as customer now." — a company acting as its sub account: "…as subaccount…"
    const banner = isActing ? (userType === "Sales Person" ? t("account.youAreLoggedAsCustomer") : t("account.youAreLoggedAs")) : null;

    return (
        <>
            <div className="min-h-screen flex flex-col w-full bg-surface font-rubik">
                <div className="flex flex-col lg:flex-row flex-1 w-full">
                    <Sidebar token={token} hideCodes={isActing && userType === "Sales Person" ? ["manage_subaccounts"] : undefined} />
                    <main className="flex-1 w-full px-4 md:px-6 lg:px-8 py-4 md:py-6 lg:py-5">
                        {banner && (
                            <div className="bg-[#e7f6e7] border-l-4 border-[#2d8a2d] text-[#1b5e20] p-4 mb-8 flex items-center gap-3 shadow-sm" role="alert">
                                <span className="text-[#2d8a2d] font-bold text-lg">✔</span>
                                <p className="text-body-lg font-medium tracking-tight">{banner}</p>
                            </div>
                        )}
                        <MagentoAccountView token={token} refreshKey={refreshKey} hideProfileActions onEditBusinessOverview={() => setIsEditOpen(true)} />
                    </main>
                </div>
            </div>

            <BusinessOverviewEditModal
                isOpen={isEditOpen}
                onClose={() => setIsEditOpen(false)}
                initialData={overview}
                onSuccess={() => { loadOverview(); setRefreshKey((k) => k + 1); }}
            />
        </>
    );
}
