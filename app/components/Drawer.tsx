"use client";

import React from "react";
import { X } from "lucide-react";
import Popup from "./Popup";
import { useTranslation } from "@/hooks/useTranslation";

interface DrawerProps {
    isOpen: boolean;
    onClose: () => void;
    children: React.ReactNode;
    title?: string;
    scrollable?: boolean;
    widthClassName?: string;
}

/**
 * Reusable Side Drawer component that slides in from the right.
 * Now powered by Framer Motion for premium smooth animations.
 */
export default function Drawer({ isOpen, onClose, children, title, scrollable = false, widthClassName = "" }: DrawerProps) {
    // Determine RTL from translation context, current locale, and DOM attributes
    const { isRtl: isRtlContext, locale } = useTranslation();
    const [domRtl, setDomRtl] = React.useState(false);

    React.useEffect(() => {
        const updateRtl = () => {
            const dir = typeof document !== "undefined" ? document.documentElement.dir : "";
            const lang = typeof document !== "undefined" ? document.documentElement.lang : "";
            setDomRtl(dir === "rtl" || lang === "ar");
        };
        updateRtl();

        window.addEventListener("locale-changed", updateRtl);
        return () => window.removeEventListener("locale-changed", updateRtl);
    }, []);

    const isRtl = isRtlContext || locale === "ar" || domRtl || (typeof document !== "undefined" && (document.documentElement.dir === "rtl" || document.documentElement.lang === "ar"));

    return (
        <Popup
            isOpen={isOpen}
            onClose={onClose}
            animation="slide-right"
            className={`flex flex-col ${widthClassName}`}
            scrollable={scrollable}
        >
            {/* Close Button Overlay: Positioned in top corner (English: top-right, Arabic: top-left) */}
            <button
                onClick={onClose}
                className={`absolute top-1 z-[110] ${
                    isRtl ? "left-1 right-auto" : "right-1 left-auto"
                } ltr:right-1 ltr:left-auto rtl:left-1 rtl:right-auto w-8 h-8 bg-white text-black rounded-full shadow-md hover:bg-black hover:text-white transition-all flex items-center justify-center cursor-pointer active:scale-90`}
                aria-label="Close drawer"
            >
                <X size={16} strokeWidth={2.5} />
            </button>

            {/* Header if title exists */}
            {title && (
                <div className="bg-brand-yellow h-[56px] px-4 flex items-center justify-between flex-shrink-0" dir={isRtl ? "rtl" : "ltr"}>
                    <h2 className={`text-xl font-bold text-on-brand truncate ${isRtl ? "pl-12" : "pr-12"}`}>{title}</h2>
                </div>
            )}

            {/* Content Area */}
            <div className="flex-1 overflow-y-auto custom-scrollbar">
                {children}
            </div>
        </Popup>
    );
}
