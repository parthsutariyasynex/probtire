"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";

// Keeps <html data-site> in step with the address after in-app (client-side) navigation. The server sets it on a
// full page load (middleware x-site header); this covers moving between Al-Talayi (/en, /ar) and other pages
// (/btaccount, the login page, /roya_en …) without a reload. Same rule as the middleware.
export default function SiteThemeSync() {
    const pathname = usePathname() || "/";
    useEffect(() => {
        const [first, second] = pathname.split("/").filter(Boolean);
        const altalayi = (first === "en" || first === "ar") && second !== "login";
        const el = document.documentElement;
        if (altalayi) el.setAttribute("data-site", "altalayi");
        else el.removeAttribute("data-site");
    }, [pathname]);
    return null;
}
