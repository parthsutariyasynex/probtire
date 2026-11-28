"use client";

// Magento's /customer/account/logout: sign out, then Magento's login page of this website.
import { useEffect } from "react";
import { handleGlobalLogout } from "@/lib/auth/utils";
import { useLocalePath } from "@/hooks/useLocalePath";

export default function LogoutPage() {
    const lp = useLocalePath();
    useEffect(() => {
        handleGlobalLogout(`${window.location.origin}${lp("/customer/account/login")}`);
    }, [lp]);
    return null;
}
