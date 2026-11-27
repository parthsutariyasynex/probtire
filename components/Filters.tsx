// "use client";

// import React, { useState, useRef, useEffect, useMemo } from "react";

// interface FiltersProps {
//     status: string;
//     search: string;
//     onStatusChange: (status: string) => void;
//     onSearchChange: (search: string) => void;
//     onApplySearch: () => void;
//     onReset: () => void;
//     isFiltered?: boolean;
//     statusCounts?: Record<string, number>;
// }

// const Filters: React.FC<FiltersProps> = ({
//     status,
//     search,
//     onStatusChange,
//     onSearchChange,
//     onApplySearch,
//     onReset,
//     isFiltered = false,
//     statusCounts = {},
// }) => {
//     const [isStatusOpen, setIsStatusOpen] = useState(false);
//     const [isOrderOpen, setIsOrderOpen] = useState(false);

//     const [statusOptions, setStatusOptions] = useState<any[]>(["All"]);
//     const [orderOptions, setOrderOptions] = useState<any[]>(["All"]);

//     const statusRef = useRef<HTMLDivElement>(null);
//     const orderRef = useRef<HTMLDivElement>(null);

//     // Fetch dynamic filter options
//     useEffect(() => {
//         async function fetchFilterOptions() {
//             try {
//                 const res = await fetch("/api/kleverapi/my-orders/filter-options", {
//                     headers: {
//                         "Content-Type": "application/json",
//                     },
//                 });
//                 const data = await res.json();

//                 // Handle FilterByStatus
//                 let fetchedStatusOptions: any[] = [];
//                 const statusData = data["Filter By Status"] || data.FilterByStatus || data.status_options || data.statuses || data.status || data;
//                 if (Array.isArray(statusData)) {
//                     fetchedStatusOptions = statusData;
//                 } else if (statusData && typeof statusData === 'object' && Array.isArray(statusData.items)) {
//                     fetchedStatusOptions = statusData.items;
//                 }

//                 if (fetchedStatusOptions.length > 0) {
//                     const hasAll = fetchedStatusOptions.some(opt => {
//                         const label = typeof opt === 'string' ? opt : (opt.label || opt.name || opt.status || "");
//                         return label.toLowerCase() === "all";
//                     });

//                     const finalStatusOptions = hasAll ? fetchedStatusOptions : ["All", ...fetchedStatusOptions];
//                     setStatusOptions(finalStatusOptions);
//                 }

//                 // Handle FilterByOrder
//                 let fetchedOrderOptions: any[] = [];
//                 const orderData = data["Filter By Order"] || data.FilterByOrder || data.order_options || data.orders || data.order;
//                 if (Array.isArray(orderData)) {
//                     fetchedOrderOptions = orderData;
//                 } else if (orderData && typeof orderData === 'object' && Array.isArray(orderData.items)) {
//                     fetchedOrderOptions = orderData.items;
//                 }

//                 if (fetchedOrderOptions.length > 0) {
//                     const hasAll = fetchedOrderOptions.some(opt => {
//                         const label = typeof opt === 'string' ? opt : (opt.label || opt.name || opt.increment_id || "");
//                         return label.toLowerCase() === "all";
//                     });

//                     const finalOrderOptions = hasAll ? fetchedOrderOptions : ["All", ...fetchedOrderOptions];
//                     setOrderOptions(finalOrderOptions);
//                 }
//             } catch (error) {
//                 console.error("Failed to fetch order filter options:", error);
//                 setStatusOptions(["All"]); // statuses come from Magento only
//             }
//         }
//         fetchFilterOptions();
//     }, []);

//     // Close dropdowns on outside click
//     useEffect(() => {
//         function handleClickOutside(e: MouseEvent) {
//             if (statusRef.current && !statusRef.current.contains(e.target as Node)) {
//                 setIsStatusOpen(false);
//             }
//             if (orderRef.current && !orderRef.current.contains(e.target as Node)) {
//                 setIsOrderOpen(false);
//             }
//         }
//         document.addEventListener("mousedown", handleClickOutside);
//         return () => document.removeEventListener("mousedown", handleClickOutside);
//     }, []);

//     const selectedStatusLabel = useMemo(() => {
//         const found = statusOptions.find(opt => {
//             const val = typeof opt === 'string' ? opt : (opt.value || opt.id || opt.label || opt.status || "");
//             return val === status;
//         });
//         if (!found) return status || "All";
//         return typeof found === 'string' ? found : (found.label || found.name || status || "All");
//     }, [status, statusOptions]);

//     return (
//         <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-100 mb-8 mt-2 overflow-visible">
//             <div className="flex flex-col md:flex-row gap-6 items-end">
//                 {/* Status Dropdown */}
//                 <div className="flex flex-col gap-1.5">
//                     <label className="text-body-lg font-bold text-black uppercase tracking-tight">
//                         Filter By Status
//                     </label>
//                     <div className="relative" ref={statusRef}>
//                         <button
//                             type="button"
//                             onClick={() => {
//                                 setIsStatusOpen(!isStatusOpen);
//                                 setIsOrderOpen(false);
//                             }}
//                             className="h-[42px] min-w-[180px] px-3 bg-brand-yellow text-black text-body font-bold flex items-center justify-between cursor-pointer focus:outline-none rounded-xs"
//                         >
//                             <span>{t(`data.${selectedStatusLabel}`) !== `data.${selectedStatusLabel}` ? t(`data.${selectedStatusLabel}`) : selectedStatusLabel}</span>
//                             <svg className={`w-3.5 h-3.5 transition-transform duration-200 ${isStatusOpen ? "rotate-180" : ""}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
//                                 <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7" />
//                             </svg>
//                         </button>

//                         {isStatusOpen && (
//                             <ul className="absolute top-full left-0 min-w-[180px] w-full bg-brand-yellow z-[100] shadow-md max-h-[320px] overflow-y-auto border-t border-black/10">
//                                 {statusOptions.map((opt: any, idx: number) => {
//                                     const optionLabel = typeof opt === 'string' ? opt : (opt.label || opt.name || opt.status || String(idx));
//                                     const optionValue = typeof opt === 'string' ? opt : (opt.value || opt.id || optionLabel);

//                                     const valForCount = optionValue.toLowerCase();
//                                     const count = statusCounts[valForCount] ?? statusCounts[optionValue] ?? 0;

//                                     return (
//                                         <li key={`${optionLabel}-${idx}`}>
//                                             <button
//                                                 type="button"
//                                                 onClick={() => {
//                                                     onStatusChange(optionValue);
//                                                     setIsStatusOpen(false);
//                                                 }}
//                                                 className={`w-full text-left px-4 py-2 text-body-lg text-black hover:bg-[#1a73e8] hover:text-white transition-colors flex justify-between items-center ${status === optionValue ? "bg-[#1a73e8] text-white font-bold" : ""}`}
//                                             >
//                                                 <span>{optionLabel}</span>
//                                             </button>
//                                         </li>
//                                     );
//                                 })}
//                             </ul>
//                         )}
//                     </div>
//                 </div>

//                 {/* Search By Order # (Text Input) */}
//                 <div className="flex-1 min-w-[220px]">
//                     <label className="block text-body-lg font-bold text-black mb-1.5 uppercase tracking-tight">
//                         Filter By Order
//                     </label>
//                     <input
//                         type="text"
//                         value={search === "All" ? "" : search}
//                         onChange={(e) => onSearchChange(e.target.value)}
//                         onKeyDown={(e) => {
//                             if (e.key === "Enter") {
//                                 onApplySearch();
//                             }
//                         }}
//                         placeholder="e.g. 000001"
//                         className="w-full h-[42px] px-3 bg-surface-muted border border-gray-200 text-body-lg text-gray-700 focus:outline-none focus:border-brand-yellow transition-colors rounded-xs"
//                     />
//                 </div>

//                 {/* Actions */}
//                 <div className="flex gap-2.5">
//                     <button
//                         onClick={onApplySearch}
//                         className="h-[42px] px-8 bg-black text-white text-body font-bold uppercase tracking-widest hover:bg-gray-800 transition-colors rounded-xs"
//                     >
//                         SEARCH
//                     </button>
//                     <button
//                         onClick={onReset}
//                         className="h-[42px] px-8 bg-black text-white text-body font-bold uppercase tracking-widest hover:bg-gray-800 transition-colors rounded-xs"
//                     >
//                         RESET
//                     </button>
//                 </div>
//             </div>
//         </div>
//     );
// };

// export default Filters;


"use client";

import { useTranslation } from "@/hooks/useTranslation";
import React, { useState, useRef, useEffect, useMemo } from "react";
import type { MagentoOrderFilters } from "@/src/lib/magentoOrderView";

interface FiltersProps {
    status: string;
    search: string;
    onStatusChange: (status: string) => void;
    onSearchChange: (search: string) => void;
    onApplySearch: () => void;
    onReset: () => void;
    isFiltered?: boolean;
    statusCounts?: Record<string, number>;
    company?: string;
    onCompanyChange?: (company: string) => void;
    companyCode?: string;
    onCompanyCodeChange?: (code: string) => void;
    showCompanyFilters?: boolean;
    /** Magento's own filter bar for this customer + store view. When given, it is the only source:
     *  exactly Magento's filters, labels, options and button texts — nothing local is added. */
    magento?: MagentoOrderFilters | null;
}

const Filters: React.FC<FiltersProps> = ({
    status,
    search,
    onStatusChange,
    onSearchChange,
    onApplySearch,
    onReset,
    isFiltered = false,
    statusCounts = {},
    company = "All",
    onCompanyChange,
    companyCode = "",
    onCompanyCodeChange,
    showCompanyFilters = false,
    magento = null,
}) => {
    const { t } = useTranslation();
    // With Magento's filter bar: exactly its filters, labels, options and button texts.
    const showCompanyDropdown = magento ? !!magento.company : showCompanyFilters;
    const showCompanyCode = magento ? !!magento.companyCode : showCompanyFilters;
    const showStatus = magento ? !!magento.status : true;
    const showOrder = magento ? !!magento.order : true;
    const showSearchButton = magento ? !!magento.searchButton : true;
    const showResetButton = magento ? !!magento.resetButton : true;
    const optionText = (label: string) =>
        magento ? label : (t(`data.${label}`) !== `data.${label}` ? t(`data.${label}`) : label);
    const [isStatusOpen, setIsStatusOpen] = useState(false);
    const [isOrderOpen, setIsOrderOpen] = useState(false);
    const [isCompanyOpen, setIsCompanyOpen] = useState(false);

    const magentoStatusOptions = (m: MagentoOrderFilters | null) =>
        m?.status?.options?.map((o) => ({ label: o.label, value: o.value || "All" })) ?? [];
    const magentoCompanyOptions = (m: MagentoOrderFilters | null) =>
        m?.company?.options?.map((o) => ({ label: o.label, value: o.value || "All" })) ?? [];
    const [statusOptions, setStatusOptions] = useState<any[]>(() => (magento ? magentoStatusOptions(magento) : ["All"]));
    const [orderOptions, setOrderOptions] = useState<any[]>(["All"]);
    const [companyOptions, setCompanyOptions] = useState<any[]>(() => (magento ? magentoCompanyOptions(magento) : [{ label: "All", value: "All" }]));

    const statusRef = useRef<HTMLDivElement>(null);
    const orderRef = useRef<HTMLDivElement>(null);
    const companyRef = useRef<HTMLDivElement>(null);

    // Magento's own status + company options (Magento's "All" option has value "")
    useEffect(() => {
        if (!magento) return;
        setStatusOptions(magentoStatusOptions(magento));
        setCompanyOptions(magentoCompanyOptions(magento));
    }, [magento]);

    // Fetch dynamic filter options
    useEffect(() => {
        if (magento) return;
        async function fetchFilterOptions() {
            try {
                const res = await fetch("/api/kleverapi/my-orders/filter-options", {
                    headers: {
                        "Content-Type": "application/json",
                    },
                });
                const data = await res.json();

                // Handle FilterByStatus
                let fetchedStatusOptions: any[] = [];
                const statusData = data["Filter By Status"] || data.FilterByStatus || data.status_options || data.statuses || data.status || data;
                if (Array.isArray(statusData)) {
                    fetchedStatusOptions = statusData;
                } else if (statusData && typeof statusData === 'object' && Array.isArray(statusData.items)) {
                    fetchedStatusOptions = statusData.items;
                }

                if (fetchedStatusOptions.length > 0) {
                    const hasAll = fetchedStatusOptions.some(opt => {
                        const label = typeof opt === 'string' ? opt : (opt.label || opt.name || opt.status || "");
                        return label.toLowerCase() === "all";
                    });

                    const finalStatusOptions = hasAll ? fetchedStatusOptions : ["All", ...fetchedStatusOptions];
                    setStatusOptions(finalStatusOptions);
                }

                // Handle FilterByOrder
                let fetchedOrderOptions: any[] = [];
                const orderData = data["Filter By Order"] || data.FilterByOrder || data.order_options || data.orders || data.order;
                if (Array.isArray(orderData)) {
                    fetchedOrderOptions = orderData;
                } else if (orderData && typeof orderData === 'object' && Array.isArray(orderData.items)) {
                    fetchedOrderOptions = orderData.items;
                }

                if (fetchedOrderOptions.length > 0) {
                    const hasAll = fetchedOrderOptions.some(opt => {
                        const label = typeof opt === 'string' ? opt : (opt.label || opt.name || opt.increment_id || "");
                        return label.toLowerCase() === "all";
                    });

                    const finalOrderOptions = hasAll ? fetchedOrderOptions : ["All", ...fetchedOrderOptions];
                    setOrderOptions(finalOrderOptions);
                }

                // Handle company_options
                const companyData = data.company_options || [];
                if (Array.isArray(companyData) && companyData.length > 0) {
                    const hasAll = companyData.some((opt: any) => {
                        const label = typeof opt === 'string' ? opt : (opt.label || "");
                        return label.toLowerCase() === "all";
                    });
                    setCompanyOptions(hasAll ? companyData : [{ label: "All", value: "All" }, ...companyData]);
                }
            } catch (error) {
                console.error("Failed to fetch order filter options:", error);
                setStatusOptions(["All"]); // statuses come from Magento only
            }
        }
        fetchFilterOptions();
    }, [magento]);

    // Close dropdowns on outside click
    useEffect(() => {
        function handleClickOutside(e: MouseEvent) {
            if (statusRef.current && !statusRef.current.contains(e.target as Node)) {
                setIsStatusOpen(false);
            }
            if (orderRef.current && !orderRef.current.contains(e.target as Node)) {
                setIsOrderOpen(false);
            }
            if (companyRef.current && !companyRef.current.contains(e.target as Node)) {
                setIsCompanyOpen(false);
            }
        }
        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, []);

    const selectedStatusLabel = useMemo(() => {
        const found = statusOptions.find(opt => {
            const val = typeof opt === 'string' ? opt : (opt.value || opt.id || opt.label || opt.status || "");
            return val === status;
        });
        if (!found) return magento ? "" : (status || "All");
        return typeof found === 'string' ? found : (found.label || found.name || status || "All");
    }, [status, statusOptions, magento]);

    const selectedCompanyLabel = useMemo(() => {
        if (!company || company === "All") {
            const all = companyOptions.find((o: any) => (typeof o === "string" ? o : o.value) === "All");
            return typeof all === "string" ? all : (all?.label || (magento ? "" : "All"));
        }
        const found = companyOptions.find(opt => {
            const val = typeof opt === 'string' ? opt : (opt.value || opt.id || "");
            return val === company;
        });
        if (!found) return company;
        return typeof found === 'string' ? found : (found.label || found.name || company);
    }, [company, companyOptions, magento]);

    return (
        <div className="bg-white p-3 md:p-4 rounded-md border border-gray-200 mb-4 overflow-visible w-full md:w-fit md:max-w-full">
            <div className="flex flex-col md:flex-row gap-3 md:gap-4 md:items-end flex-wrap">
                {/* Filter By Company Dropdown */}
                {showCompanyDropdown && (
                    <div className="flex flex-col gap-1.5 w-full md:w-[200px] flex-shrink-0">
                        <label className="text-xs font-bold text-black uppercase tracking-wide">
                            {magento ? magento.company?.label : "Filter By Company"}
                        </label>
                        <div className="relative" ref={companyRef}>
                            <button
                                type="button"
                                onClick={() => {
                                    setIsCompanyOpen(!isCompanyOpen);
                                    setIsStatusOpen(false);
                                    setIsOrderOpen(false);
                                }}
                                className="h-[38px] w-full px-3 bg-white border border-gray-300 text-black text-xs font-bold flex items-center justify-between cursor-pointer focus:outline-none focus:border-brand-yellow rounded-md transition-colors"
                            >
                                <span>{selectedCompanyLabel}</span>
                                <svg className={`w-3 h-3 text-gray-500 transition-transform duration-200 ${isCompanyOpen ? "rotate-180" : ""}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M19 9l-7 7-7-7" />
                                </svg>
                            </button>

                            {isCompanyOpen && (
                                <ul className="absolute top-[calc(100%+4px)] left-0 w-full bg-white z-[100] shadow-xl rounded-md border border-gray-200 py-1 max-h-[300px] overflow-y-auto animate-in fade-in zoom-in-95 duration-100">
                                    {companyOptions.map((opt: any, idx: number) => {
                                        const optionLabel = typeof opt === 'string' ? opt : (opt.label || opt.name || String(idx));
                                        const optionValue = typeof opt === 'string' ? opt : (opt.value || opt.id || optionLabel);
                                        return (
                                            <li key={`${optionValue}-${idx}`}>
                                                <button
                                                    type="button"
                                                    onClick={() => {
                                                        onCompanyChange?.(optionValue);
                                                        setIsCompanyOpen(false);
                                                    }}
                                                    className={`w-full text-left px-4 py-2 text-xs transition-colors truncate ${company === optionValue
                                                        ? "bg-brand-yellow text-black font-bold"
                                                        : "text-gray-700 hover:bg-brand-yellow-light hover:text-black"
                                                    }`}
                                                >
                                                    {optionLabel}
                                                </button>
                                            </li>
                                        );
                                    })}
                                </ul>
                            )}
                        </div>
                    </div>
                )}

                {/* Status Dropdown */}
                {showStatus && (
                <div className="flex flex-col gap-1.5 w-full md:w-[200px] flex-shrink-0">
                    <label className="text-xs font-bold text-black uppercase tracking-wide">
                        {magento ? magento.status?.label : `${t("common.filter")} ${t("common.status")}`}
                    </label>
                    <div className="relative" ref={statusRef}>
                        <button
                            type="button"
                            onClick={() => {
                                setIsStatusOpen(!isStatusOpen);
                                setIsOrderOpen(false);
                                setIsCompanyOpen(false);
                            }}
                            className="h-[38px] w-full px-3 bg-white border border-gray-300 text-black text-xs font-bold flex items-center justify-between cursor-pointer focus:outline-none focus:border-brand-yellow rounded-md transition-colors"
                        >
                            <span>{optionText(selectedStatusLabel)}</span>
                            <svg className={`w-3 h-3 text-gray-500 transition-transform duration-200 ${isStatusOpen ? "rotate-180" : ""}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M19 9l-7 7-7-7" />
                            </svg>
                        </button>

                        {isStatusOpen && (
                            <ul className="absolute top-[calc(100%+4px)] left-0 w-full bg-white z-[100] shadow-xl rounded-md border border-gray-200 py-1 max-h-[300px] overflow-y-auto animate-in fade-in zoom-in-95 duration-100">
                                {statusOptions.map((opt: any, idx: number) => {
                                    const optionLabel = typeof opt === 'string' ? opt : (opt.label || opt.name || opt.status || String(idx));
                                    const optionValue = typeof opt === 'string' ? opt : (opt.value || opt.id || optionLabel);

                                    return (
                                        <li key={`${optionLabel}-${idx}`}>
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    onStatusChange(optionValue);
                                                    setIsStatusOpen(false);
                                                }}
                                                className={`w-full text-left px-4 py-2 text-xs transition-colors truncate ${status === optionValue
                                                        ? "bg-brand-yellow text-black font-bold"
                                                        : "text-gray-700 hover:bg-brand-yellow-light hover:text-black"
                                                    }`}
                                            >
                                                {optionText(optionLabel)}
                                            </button>
                                        </li>
                                    );
                                })}
                            </ul>
                        )}
                    </div>
                </div>

                )}

                {/* Search By Order # (Text Input) */}
                {showOrder && (
                <div className="w-full md:w-[240px] flex-shrink-0">
                    <label className="block text-xs font-bold text-black mb-1.5 uppercase tracking-wide">
                        {magento ? magento.order?.label : `${t("common.filter")} ${t("orders.orderId")}`}
                    </label>
                    <div className="relative">
                        <input
                            type="text"
                            value={search === "All" ? "" : search}
                            onChange={(e) => onSearchChange(e.target.value)}
                            onKeyDown={(e) => {
                                if (e.key === "Enter") {
                                    onApplySearch();
                                }
                            }}
                            placeholder={magento ? undefined : t("m.search")}
                            className="w-full h-[38px] px-3 bg-white border border-gray-300 text-xs text-black focus:outline-none focus:border-brand-yellow transition-colors rounded-md placeholder:text-gray-400"
                        />
                    </div>
                </div>

                )}

                {/* Filter By Company Code (Text Input) */}
                {showCompanyCode && (
                    <div className="w-full md:w-[240px] flex-shrink-0">
                        <label className="block text-xs font-bold text-black mb-1.5 uppercase tracking-wide">
                            {magento ? magento.companyCode?.label : "Filter By Company Code"}
                        </label>
                        <div className="relative">
                            <input
                                type="text"
                                value={companyCode || ""}
                                onChange={(e) => onCompanyCodeChange?.(e.target.value)}
                                onKeyDown={(e) => {
                                    if (e.key === "Enter") {
                                        onApplySearch();
                                    }
                                }}
                                placeholder={magento ? undefined : "Company Code"}
                                className="w-full h-[38px] px-3 bg-white border border-gray-300 text-xs text-black focus:outline-none focus:border-brand-yellow transition-colors rounded-md placeholder:text-gray-400"
                            />
                        </div>
                    </div>
                )}

                {/* Actions */}
                <div className="flex gap-2 w-full md:w-auto flex-shrink-0">
                    {showSearchButton && (
                    <button
                        onClick={onApplySearch}
                        className="flex-1 md:flex-none h-[38px] px-6 bg-brand-yellow hover:bg-brand-yellow-dark text-black text-xs font-bold uppercase tracking-wider transition-all rounded-md shadow-sm active:scale-95"
                    >
                        {magento ? magento.searchButton : t("m.search")}
                    </button>
                    )}
                    {showResetButton && (
                    <button
                        onClick={onReset}
                        className="flex-1 md:flex-none h-[38px] px-6 bg-gray-100 hover:bg-gray-200 text-black text-xs font-bold uppercase tracking-wider transition-all rounded-md shadow-sm active:scale-95 border border-gray-200"
                    >
                        {magento ? magento.resetButton : t("m.reset")}
                    </button>
                    )}
                </div>
            </div>
        </div>
    );
};

export default Filters;
