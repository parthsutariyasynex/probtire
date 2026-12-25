"use client";

import React, { useEffect, useRef, useState } from "react";
import { useTranslation } from "@/hooks/useTranslation";
import { useBranchLocations } from "../useBranchLocations";

// Map centred where Magento's Branch Locations page centres it (its google.maps.LatLng),
// for the selected website. No map is shown when Magento's page has no position.

const MapSection: React.FC = () => {
    const ref = useRef<HTMLDivElement>(null);
    const [isVisible, setIsVisible] = useState(false);
    // The embedded Google map draws itself once at the size it was loaded with and does not follow a
    // later resize (window resize, rotating the phone): remount it when the width changes.
    const [mapKey, setMapKey] = useState(0);
    const { t } = useTranslation();
    const { locations } = useBranchLocations();
    const center = locations?.center ?? null;

    useEffect(() => {
        const observer = new IntersectionObserver(
            ([entry]) => {
                if (entry.isIntersecting) {
                    setIsVisible(true);
                    observer.disconnect();
                }
            },
            { threshold: 0.1 }
        );
        if (ref.current) observer.observe(ref.current);
        return () => observer.disconnect();
    }, []);

    useEffect(() => {
        const el = ref.current;
        if (!el || typeof ResizeObserver === "undefined") return;
        let lastWidth = el.clientWidth;
        let timer: ReturnType<typeof setTimeout> | undefined;
        const observer = new ResizeObserver(() => {
            clearTimeout(timer);
            timer = setTimeout(() => {
                const width = el.clientWidth;
                if (Math.abs(width - lastWidth) > 8) {
                    lastWidth = width;
                    setMapKey((k) => k + 1);
                }
            }, 300);
        });
        observer.observe(el);
        return () => { clearTimeout(timer); observer.disconnect(); };
    }, []);

    return (
        <section
            ref={ref}
            className={`w-full h-[280px] sm:h-[320px] md:h-[380px] lg:h-[420px] relative overflow-hidden bg-gray-100 transition-all duration-700 ${isVisible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4"}`}
        >
            {center && (
                <iframe
                    key={mapKey}
                    src={`https://maps.google.com/maps?q=${center.lat},${center.lng}&z=14&output=embed`}
                    width="100%"
                    height="100%"
                    style={{ border: 0 }}
                    allowFullScreen
                    loading="lazy"
                    referrerPolicy="no-referrer-when-downgrade"
                    title={t("locations.mapSection")}
                ></iframe>
            )}
        </section>
    );
};

export default MapSection;
