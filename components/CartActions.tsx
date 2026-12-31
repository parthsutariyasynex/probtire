"use client";
import { useLocalePath } from "@/hooks/useLocalePath";
import { useTranslation } from "@/hooks/useTranslation";

import React from "react";
import Link from "next/link";

interface CartActionsProps {
    itemsCount: number;
    onClearCart: () => void;
    onUpdateCart: () => void;
}

const CartActions: React.FC<CartActionsProps> = ({ itemsCount, onClearCart, onUpdateCart }) => {
    const lp = useLocalePath();
    const { t } = useTranslation();
    return (
        <div className="flex flex-col md:flex-row justify-between items-center bg-white border border-[#ddd] px-5 py-3 rounded-sm gap-5">
            <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center md:flex-nowrap gap-3 w-full md:flex-1 lg:flex-none lg:w-auto">
                <Link
                    href={lp("/products")}
                    className="w-full sm:w-auto sm:flex-1 lg:flex-none min-h-[44px] flex items-center justify-center px-3 sm:px-3 lg:px-6 py-3 leading-tight bg-black text-white text-xs font-bold uppercase tracking-[0.1em] lg:tracking-[0.2em] hover:bg-gray-800 transition-all cursor-pointer rounded-sm text-center active:scale-95 shadow-sm"
                >
                    {t("common.continueShopping")}
                </Link>
                <button
                    onClick={onClearCart}
                    className="w-full sm:w-auto sm:flex-1 lg:flex-none min-h-[44px] flex items-center justify-center px-3 sm:px-3 lg:px-6 py-3 leading-tight bg-white text-black text-xs font-bold uppercase tracking-[0.1em] lg:tracking-[0.2em] hover:bg-gray-50 transition-all border border-gray-200 cursor-pointer rounded-sm active:scale-95 shadow-sm"
                >
                    {t("cart.clearCart")}
                </button>
                <button
                    onClick={onUpdateCart}
                    className="w-full sm:w-auto sm:flex-1 lg:flex-none min-h-[44px] flex items-center justify-center px-3 sm:px-3 lg:px-6 py-3 leading-tight bg-brand-yellow text-on-brand text-xs font-bold uppercase tracking-[0.1em] lg:tracking-[0.2em] hover:bg-brand-yellow-dark transition-all cursor-pointer rounded-sm active:scale-95 shadow-md shadow-black/5"
                >
                    {t("cart.updateCart")}
                </button>
            </div>

            <div className="flex items-center gap-4">
                <div className="text-right">
                    <span className="text-micro font-bold text-black uppercase tracking-widest block mb-0.5">
                        {t("cart.itemsInCart")}
                    </span>
                    <span className="text-micro font-bold text-gray-400 uppercase tracking-widest block leading-none">

                    </span>
                </div>
                <div className="w-8 h-8 bg-white border border-[#ddd] rounded-sm flex items-center justify-center shadow-sm">
                    <span className="text-sm font-bold text-black">
                        {itemsCount}
                    </span>
                </div>
            </div>
        </div>
    );
};

export default CartActions;
