"use client";

import { useEffect, useState } from "react";
import { Hourglass, Info } from "lucide-react";
import { useTranslation } from "@/hooks/useTranslation";
import { api } from "@/lib/api/api-client";
import Price from "./Price";
import { CreditLimitSkeleton } from "@/components/skeletons";

interface CreditLimitResponse {
    user_type: string;
    is_visible: boolean;
    currency: string;
    above_credit_limit_order: boolean;
    credit_limit_permission: boolean;
    credit_limit_visibility: number;
    total_credit_limit: number;
    used_credit_limit: number;
    available_credit_limit: number;
    total_credit_limit_formatted: string;
    used_credit_limit_formatted: string;
    available_credit_limit_formatted: string;
}

const CreditLimit = () => {
    const { t, isRtl } = useTranslation();
    const [data, setData] = useState<CreditLimitResponse | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        let isMounted = true;
        const fetchCreditInfo = async () => {
            try {
                setLoading(true);
                const response = await api.get("/kleverapi/credit-account-info");
                if (isMounted) {
                    setData(response);
                    setError(null);
                }
            } catch (err: any) {
                console.error("[CreditLimit] Fetch error:", err);
                if (isMounted) {
                    setError(err.message || "Failed to load credit information");
                }
            } finally {
                if (isMounted) {
                    setLoading(false);
                }
            }
        };

        fetchCreditInfo();
        return () => { isMounted = false; };
    }, []);

    if (loading) {
        return <CreditLimitSkeleton />;
    }

    if (error) {
        return (
            <div className="w-full p-4 bg-red-50 border border-red-100 rounded-lg flex items-center gap-3">
                <Info className="text-red-500 w-5 h-5" />
                <p className="text-body-sm text-red-600 font-medium">{error}</p>
            </div>
        );
    }

    if (!data || data.is_visible === false) {
        return null;
    }

    const cardClass = "flex shadow-sm rounded-sm overflow-hidden transition-all duration-300 hover:shadow-md transform hover:-translate-y-1 group";
    const iconContainerClass = "w-16 md:w-20 flex items-center justify-center p-3 transition-colors duration-300";
    const contentClass = "flex-1 p-3 md:p-4 flex flex-col justify-center items-end text-white";


    return (
        <section className="animate-in fade-in slide-in-from-bottom duration-700">
            <h2 className="text-body-lg md:text-h3-sm font-bold text-black uppercase mb-3">
                {t("m.credit-limit-information") || "Credit Limit Information"}
            </h2>
            <hr className="border-[#ddd] mb-6" />

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-4 md:gap-6 mb-8">
                {/* Total Credit Limit */}
                <div className={cardClass}>
                    <div className={`${iconContainerClass} bg-[#2980b9] group-hover:bg-[#1f6391]`}>
                        <Hourglass className="text-white w-6 h-6 md:w-8 md:h-8" />
                    </div>
                    <div className={`${contentClass} bg-[#3498db]`}>
                        <span className="text-micro md:text-caption font-bold uppercase tracking-tight opacity-90">
                            {t("m.total-credit-limit") || "Total Credit Limit"}
                        </span>
                        <div className="flex items-center gap-1 mt-1 md:mt-1.5">
                            <Price amount={data.total_credit_limit} className="text-base md:text-lg xl:text-xl font-bold text-white" />
                        </div>
                    </div>
                </div>

                {/* Used Credit Limit */}
                <div className={cardClass}>
                    <div className={`${iconContainerClass} bg-[#c0392b] group-hover:bg-[#962d22]`}>
                        <Hourglass className="text-white w-6 h-6 md:w-8 md:h-8" />
                    </div>
                    <div className={`${contentClass} bg-[#e74c3c]`}>
                        <span className="text-micro md:text-caption font-bold uppercase tracking-tight opacity-90">
                            {t("m.used-credit-limit") || "Used Credit Limit"}
                        </span>
                        <div className="flex items-center gap-1 mt-1 md:mt-1.5">
                            <Price amount={data.used_credit_limit} className="text-base md:text-lg xl:text-xl font-bold text-white" />
                        </div>
                    </div>
                </div>

                {/* Available Credit Limit */}
                <div className={cardClass}>
                    <div className={`${iconContainerClass} bg-[#16a085] group-hover:bg-[#117d68]`}>
                        <Hourglass className="text-white w-6 h-6 md:w-8 md:h-8" />
                    </div>
                    <div className={`${contentClass} bg-[#1abc9c]`}>
                        <span className="text-micro md:text-caption font-bold uppercase tracking-tight opacity-90">
                            {t("m.available-credit-limit") || "Available Credit Limit"}
                        </span>
                        <div className="flex items-center gap-1 mt-1 md:mt-1.5">
                            <Price amount={data.available_credit_limit} className="text-base md:text-lg xl:text-xl font-bold text-white" />
                        </div>
                    </div>
                </div>
            </div>
        </section>
    );
};

export default CreditLimit;
