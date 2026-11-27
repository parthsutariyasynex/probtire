"use client";

import React, { useState, useEffect, useRef, useMemo, useCallback } from "react";
import { createPortal } from "react-dom";
import { ChevronDown, RotateCcw, Search, X } from "lucide-react";
import { api } from "@/lib/api/api-client";
import { useTranslation } from "@/hooks/useTranslation";
import { getClientStoreCode } from "@/lib/store/client-store";

interface Option {
    value: string;
    label: string;
}

interface HorizontalFilterProps {
    onSearch: (width: string, height: string, rim: string) => void;
    initialValues?: { width: string; height: string; rim: string };
    vertical?: boolean;
}

/**
 * Custom Searchable Dropdown Component
 */
interface SearchableDropdownProps {
    label: string;
    placeholder: string;
    options: Option[];
    value: string;
    onChange: (value: string) => void;
    loading?: boolean;
    disabled?: boolean;
    emptyMessage?: string;
    direction?: "up" | "down";
}

const SearchableDropdown: React.FC<SearchableDropdownProps> = ({
    label,
    placeholder,
    options,
    value,
    onChange,
    loading,
    disabled,
    emptyMessage = "No options found",
    direction = "down"
}) => {
    const { t } = useTranslation();
    const [isOpen, setIsOpen] = useState(false);
    const [searchTerm, setSearchTerm] = useState("");
    const triggerRef = useRef<HTMLDivElement>(null);
    const dropdownRef = useRef<HTMLDivElement>(null);
    const [pos, setPos] = useState({ top: 0, left: 0, width: 0 });

    const updatePosition = useCallback(() => {
        if (triggerRef.current) {
            const rect = triggerRef.current.getBoundingClientRect();
            setPos({ top: rect.bottom + 4, left: rect.left, width: rect.width });
        }
    }, []);

    // Keep position updated on scroll/resize while open
    useEffect(() => {
        if (!isOpen) return;
        window.addEventListener("scroll", updatePosition, true);
        window.addEventListener("resize", updatePosition);
        return () => {
            window.removeEventListener("scroll", updatePosition, true);
            window.removeEventListener("resize", updatePosition);
        };
    }, [isOpen, updatePosition]);

    const filteredOptions = useMemo(() => {
        if (!searchTerm) return options;
        return options.filter(opt =>
            opt.label.toLowerCase().includes(searchTerm.toLowerCase())
        );
    }, [options, searchTerm]);

    const displayLabel = useMemo(() => {
        if (!value) return placeholder;
        const selected = options.find(o => o.value === value);
        return selected ? selected.label : placeholder;
    }, [value, options, placeholder]);

    // Calculate position BEFORE opening so portal renders at correct spot immediately
    const handleToggle = useCallback(() => {
        if (disabled || loading) return;
        if (!isOpen && triggerRef.current) {
            const rect = triggerRef.current.getBoundingClientRect();
            setPos({ top: rect.bottom + 4, left: rect.left, width: rect.width });
        }
        setIsOpen(prev => !prev);
    }, [disabled, loading, isOpen]);

    const [mounted, setMounted] = useState(false);
    useEffect(() => { setMounted(true); }, []);

    const renderDropdownList = () => (
        <>
            <div className="px-3 sm:px-4 py-2 bg-brand-yellow border-b border-brand-yellow/20">
                <span className="text-body-sm sm:text-body-lg font-semibold text-black uppercase tracking-tight">
                    {label.replace(" Options", "")}
                </span>
            </div>

            <div className="p-2 border-b border-gray-100 flex items-center gap-2 bg-white">
                <div className="relative flex-1">
                    <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400" />
                    <input
                        type="text"
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        placeholder={t("m.search")}
                        className="w-full pl-8 pr-8 py-1.5 text-body-sm sm:text-body-lg bg-gray-50 border border-gray-200 rounded outline-none focus:ring-1 focus:ring-brand-yellow focus:border-brand-yellow transition-all"
                    />
                    {searchTerm && (
                        <button
                            onClick={() => setSearchTerm("")}
                            className="absolute right-2 top-1/2 -translate-y-1/2 hover:text-brand-yellow text-gray-400"
                        >
                            <X className="w-3 h-3" />
                        </button>
                    )}
                </div>
            </div>

            <div className="flex-1 overflow-y-auto custom-scrollbar bg-white py-1">
                {filteredOptions.length > 0 ? (
                    filteredOptions.map((opt) => (
                        <div
                            key={opt.value}
                            onClick={(e) => {
                                e.stopPropagation();
                                onChange(opt.value);
                                setIsOpen(false);
                                setSearchTerm("");
                            }}
                            className={`px-3 sm:px-4 py-2.5 sm:py-3 text-body-sm sm:text-body-lg font-semibold cursor-pointer transition-colors ${value === opt.value
                                ? "bg-brand-yellow-light text-black border-l-4 border-brand-yellow"
                                : "text-gray-700 hover:bg-gray-50 hover:text-black"
                                }`}
                        >
                            {opt.label}
                        </div>
                    ))
                ) : (
                    <div className="px-4 py-6 text-center text-body-sm text-gray-500 font-medium italic">
                        {emptyMessage}
                    </div>
                )}
            </div>
        </>
    );

    return (
        <div className="relative">
            <div
                ref={triggerRef}
                onClick={handleToggle}
                className={`flex items-center justify-between px-3 sm:px-4 py-2.5 w-full bg-white border rounded cursor-pointer transition-all h-full ${disabled ? "bg-gray-50 border-gray-200 cursor-not-allowed text-gray-400" :
                    loading ? "border-brand-yellow bg-brand-yellow-light cursor-wait text-gray-800" :
                        "border-gray-300 hover:border-brand-yellow text-gray-800"
                    } ${isOpen ? "ring-2 ring-brand-yellow/20 border-brand-yellow" : ""}`}
            >
                <span className="text-body-sm sm:text-body-lg font-semibold truncate">
                    {loading ? "Loading..." : displayLabel}
                </span>
                <ChevronDown className={`w-4 h-4 flex-shrink-0 ml-1 transition-transform duration-200 ${isOpen ? "rotate-180" : ""}`} />
            </div>

            {isOpen && mounted && createPortal(
                <>
                    {/* Invisible backdrop to catch outside clicks */}
                    <div
                        className="fixed inset-0"
                        style={{ zIndex: 9998 }}
                        onClick={(e) => {
                            e.stopPropagation();
                            setIsOpen(false);
                            setSearchTerm("");
                        }}
                    />
                    <div
                        ref={dropdownRef}
                        onClick={(e) => e.stopPropagation()}
                        onMouseDown={(e) => e.stopPropagation()}
                        style={{
                            position: "fixed",
                            top: direction === "up" ? "auto" : pos.top,
                            bottom: direction === "up" ? (window.innerHeight - (triggerRef.current?.getBoundingClientRect().top ?? 0) + 4) : "auto",
                            left: pos.left,
                            width: pos.width || "auto",
                            minWidth: 200,
                            zIndex: 9999,
                        }}
                        className="bg-white border border-gray-200 rounded max-h-[300px] sm:max-h-[400px] flex flex-col overflow-hidden shadow-[0_20px_50px_rgba(0,0,0,0.15)]"
                    >
                        {renderDropdownList()}
                    </div>
                </>,
                document.body
            )}
        </div>
    );
};

const Skeleton = ({ className }: { className?: string }) => (
    <div className={`animate-pulse bg-gray-200 rounded ${className}`}></div>
);

/** One size from Magento's own size list for the store (see getMagentoTyreSizeSearch). */
type MagentoSize = { width: string; height: string; rim: string };

const NONE = "None";
const NONE_OPTION: Option = { value: NONE, label: NONE };

/** Magento-style order: numbers ascending, then text, "None" last. */
const sortOptions = (list: Option[]): Option[] =>
    [...list].sort((a, b) => {
        if (a.value === NONE) return 1;
        if (b.value === NONE) return -1;
        const na = parseFloat(a.value), nb = parseFloat(b.value);
        if (!isNaN(na) && !isNaN(nb) && na !== nb) return na - nb;
        return a.value.localeCompare(b.value, undefined, { numeric: true });
    });

const uniqueOptions = (values: string[]): Option[] =>
    sortOptions([...new Set(values.filter(Boolean))].map((v) => ({ value: v, label: v })));

// Magento's size list per store + language, shared by every bar on the page (one request).
const sizeListCache = new Map<string, Promise<MagentoSize[] | null>>();
const loadMagentoSizes = (key: string): Promise<MagentoSize[] | null> => {
    let p = sizeListCache.get(key);
    if (!p) {
        p = api.get("/kleverapi/quick-order/search?view=tyre-sizes")
            .then((d: any) => {
                const sizes: MagentoSize[] = Array.isArray(d?.sizes)
                    ? d.sizes.map((s: any) => ({
                        width: String(s.width ?? "").trim(),
                        height: String(s.height ?? "").trim(),
                        rim: String(s.rim ?? "").trim(),
                    })).filter((s: MagentoSize) => s.width)
                    : [];
                return sizes.length > 0 ? sizes : null;
            })
            .catch(() => null);
        p.then((v) => { if (!v) sizeListCache.delete(key); }); // retry next time if it failed
        sizeListCache.set(key, p);
    }
    return p;
};

const HorizontalFilter: React.FC<HorizontalFilterProps> = ({ onSearch, initialValues, vertical = false }) => {
    const { t, locale } = useTranslation();
    const [widthList, setWidthList] = useState<Option[]>([]);
    const [heightList, setHeightList] = useState<Option[]>([]);
    const [rimList, setRimList] = useState<Option[]>([]);

    const [width, setWidth] = useState(initialValues?.width || "");
    const [height, setHeight] = useState(initialValues?.height || "");
    const [rim, setRim] = useState(initialValues?.rim || "");

    const [loadingWidth, setLoadingWidth] = useState(false);
    const [loadingHeight, setLoadingHeight] = useState(false);
    const [loadingRim, setLoadingRim] = useState(false);

    // Magento's size list for this store: undefined = loading, null = unavailable (use GraphQL lists).
    const [sizes, setSizes] = useState<MagentoSize[] | null | undefined>(undefined);

    // Latest request per list, so a slow older response never overwrites a newer one.
    const reqIds = useRef({ width: 0, height: 0, rim: 0 });

    // Sync state with initialValues (important for external resets)
    useEffect(() => {
        if (initialValues) {
            setWidth(initialValues.width || "");
            setHeight(initialValues.height || "");
            setRim(initialValues.rim || "");
        }
    }, [initialValues?.width, initialValues?.height, initialValues?.rim]);

    // Load Magento's size list once per store + language
    useEffect(() => {
        let cancelled = false;
        setSizes(undefined);
        setLoadingWidth(true);
        setLoadingHeight(true);
        setLoadingRim(true);
        const key = `${locale}|${getClientStoreCode()}`;
        loadMagentoSizes(key).then((list) => { if (!cancelled) setSizes(list); });
        return () => { cancelled = true; };
    }, [locale]);

    // Parse items to always use Label as Value (Request from senior dev)
    const parseOptions = (data: any, type: string): Option[] => {
        let rawItems: any[] = [];
        if (Array.isArray(data)) {
            rawItems = data;
        } else if (typeof data === "object" && data !== null) {
            rawItems = data.options || data.items || data.data || data.sizes
                || data.heights || data.height || data.rims || data.rim || data.widths || data.width || [];

            if (rawItems.length === 0) {
                const firstArrayKey = Object.keys(data).find(key => Array.isArray(data[key]));
                if (firstArrayKey) {
                    rawItems = data[firstArrayKey];
                }
            }
        }

        return rawItems
            .map((item: any) => {
                const label = String(item.label ?? item.size ?? item.value ?? (typeof item === 'string' ? item : ""));
                return { value: label, label };
            })
            // Keep Magento's "None" (sizes without a height, e.g. 195 R14C) — Magento lists it too
            .filter(opt => opt.label && opt.label !== "undefined");
    };

    // Fallback only (Magento size list unreadable): Magento's GraphQL lists.
    const fetchList = async (
        kind: "width" | "height" | "rim",
        endpoint: string,
        setter: (list: Option[]) => void,
        loadingSetter: (v: boolean) => void,
        addNoneFallback: boolean = false
    ) => {
        const id = ++reqIds.current[kind];
        loadingSetter(true);
        let options: Option[] = [];
        try {
            const data = await api.get(endpoint);
            options = sortOptions(parseOptions(data, kind));
        } catch (err) {
            console.error(`[HorizontalFilter] ${endpoint} error:`, err);
        }
        if (id !== reqIds.current[kind]) return; // a newer request owns this list
        setter(options.length === 0 && addNoneFallback ? [NONE_OPTION] : options);
        loadingSetter(false);
    };

    // Option lists — straight from Magento's size list when available, else from GraphQL.
    // Width
    useEffect(() => {
        if (sizes === undefined) return;
        if (sizes) {
            setWidthList(uniqueOptions(sizes.map((s) => s.width)));
            setLoadingWidth(false);
        } else {
            fetchList("width", "/tyre-size/width", setWidthList, setLoadingWidth);
        }
    }, [sizes]);

    // Height — the heights Magento has for the chosen width ("None" for sizes without one)
    useEffect(() => {
        if (sizes === undefined) return;
        if (sizes) {
            const pool = width ? sizes.filter((s) => s.width === width) : sizes;
            setHeightList(uniqueOptions(pool.map((s) => s.height || NONE)));
            setLoadingHeight(false);
        } else {
            const q = width ? `?width=${encodeURIComponent(width)}` : "";
            fetchList("height", `/tyre-size/height${q}`, setHeightList, setLoadingHeight, !!width);
        }
    }, [sizes, width]);

    // Rim — the rims Magento has for the chosen width + height
    useEffect(() => {
        if (sizes === undefined) return;
        if (sizes) {
            const pool = sizes.filter((s) =>
                (!width || s.width === width) &&
                (!height || (height === NONE ? !s.height : s.height === height)));
            setRimList(uniqueOptions(pool.map((s) => s.rim)));
            setLoadingRim(false);
        } else {
            const p = new URLSearchParams();
            if (width) p.set("width", width);
            if (height) p.set("height", height);
            const q = p.toString();
            fetchList("rim", `/tyre-size/rim${q ? `?${q}` : ""}`, setRimList, setLoadingRim);
        }
    }, [sizes, width, height]);

    // Changing width clears height + rim; changing height clears rim (user picks only).
    const handleWidthChange = (v: string) => {
        if (v === width) return;
        setWidth(v);
        setHeight("");
        setRim("");
    };
    const handleHeightChange = (v: string) => {
        if (v === height) return;
        setHeight(v);
        setRim("");
    };

    const handleSearchClick = () => onSearch(width, height === NONE ? "" : height, rim);

    const handleReset = () => {
        setWidth("");
        setHeight("");
        setRim("");
        onSearch("", "", "");
    };

    if (vertical) {
        return (
            <div className="flex flex-col gap-4 w-full overflow-visible">
                <div className="flex flex-col gap-3">
                    <label className="text-caption font-black text-gray-400 uppercase tracking-widest">{t("m.width")}</label>
                    <div className="h-[48px]">
                        {loadingWidth ? <Skeleton className="w-full h-full" /> : (
                            <SearchableDropdown label="Width" placeholder={t("m.width")} options={widthList} value={width} onChange={handleWidthChange} loading={loadingWidth} direction="down" />
                        )}
                    </div>
                </div>
                <div className="flex flex-col gap-3">
                    <label className="text-caption font-black text-gray-400 uppercase tracking-widest">{t("m.height")}</label>
                    <div className="h-[48px]">
                        {loadingHeight ? <Skeleton className="w-full h-full" /> : (
                            <SearchableDropdown label="Height" placeholder={t("m.height")} options={heightList} value={height} onChange={handleHeightChange} loading={loadingHeight} emptyMessage={t("filter.noHeights")} direction="down" />
                        )}
                    </div>
                </div>
                <div className="flex flex-col gap-3">
                    <label className="text-caption font-black text-gray-400 uppercase tracking-widest">{t("m.rim")}</label>
                    <div className="h-[48px]">
                        {loadingRim ? <Skeleton className="w-full h-full" /> : (
                            <SearchableDropdown label="Rim" placeholder={t("m.rim")} options={rimList} value={rim} onChange={setRim} loading={loadingRim} emptyMessage={t("filter.noRims")} direction="down" />
                        )}
                    </div>
                </div>
                <div className="flex gap-3 mt-2">
                    <button
                        onClick={handleSearchClick}
                        className="flex-1 h-[48px] bg-brand-yellow hover:bg-black hover:text-white rounded-lg text-black font-semibold italic uppercase text-body tracking-tight active:scale-95 cursor-pointer flex items-center justify-center gap-2 shadow-sm transition-all"
                    >
                        <Search className="w-4 h-4" /> {t("m.search")}
                    </button>
                    {(width || height || rim) && (
                        <button
                            onClick={handleReset}
                            className="h-[48px] w-[48px] rounded-lg border border-gray-300 bg-white text-gray-500 hover:bg-red-50 hover:text-red-500 hover:border-red-300 active:scale-95 flex items-center justify-center cursor-pointer transition-all"
                        >
                            <RotateCcw className="w-4 h-4" />
                        </button>
                    )}
                </div>
            </div>
        );
    }

    return (
        <div className="w-full bg-white h-full px-2 sm:px-4 md:px-6 flex items-center justify-center gap-2 sm:gap-4 flex-nowrap overflow-visible relative">
            {/* Label */}
            <div className="bg-brand-yellow px-6 h-[44px] rounded flex-shrink-0 select-none flex items-center justify-center cursor-default shadow-sm">
                <span className="text-black font-black italic uppercase text-xs md:text-sm tracking-wider whitespace-nowrap">
                    {t("m.search-by-size")}
                </span>
            </div>

            <div className="w-[200px] flex-shrink-0 h-[44px]">
                {loadingWidth ? <Skeleton className="w-full h-full" /> : (
                    <SearchableDropdown label="Width" placeholder={t("m.width")} options={widthList} value={width} onChange={handleWidthChange} loading={loadingWidth} direction="up" />
                )}
            </div>

            <div className="w-[200px] flex-shrink-0 h-[44px]">
                {loadingHeight ? <Skeleton className="w-full h-full" /> : (
                    <SearchableDropdown label="Height" placeholder={t("m.height")} options={heightList} value={height} onChange={handleHeightChange} loading={loadingHeight} emptyMessage={t("filter.noHeights")} direction="up" />
                )}
            </div>

            <div className="w-[200px] flex-shrink-0 h-[44px]">
                {loadingRim ? <Skeleton className="w-full h-full" /> : (
                    <SearchableDropdown label="Rim" placeholder={t("m.rim")} options={rimList} value={rim} onChange={setRim} loading={loadingRim} emptyMessage={t("filter.noRims")} direction="up" />
                )}
            </div>

            <button
                onClick={handleSearchClick}
                className="bg-brand-yellow hover:bg-black hover:text-white px-8 h-[44px] rounded border-none shadow-sm transition-all text-black font-black italic uppercase text-xs md:text-sm tracking-wider active:scale-95 cursor-pointer flex-shrink-0 flex items-center justify-center"
            >
                {t("m.search")}
            </button>
        </div>
    );
};


export default HorizontalFilter;
