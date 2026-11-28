"use client";

import React from "react";
import { Repeat } from "lucide-react";
import { useTranslation } from "@/hooks/useTranslation";
import { AttachmentsView, NotificationsView, OrdersView, StatementView, type BtViewProps } from "./BtViews";

// Content area of /btaccount for one menu item (not the Dashboard — that shows the website cards).

type Props = BtViewProps & {
    /** Menu key: statement | orders | attachments | notifications. */
    view: string;
    /** Heading — Magento's own (translated) menu label. */
    title: string;
    /** Open the "Choose your website" drawer. */
    onChooseWebsite: () => void;
};

export default function BtPanel({ view, title, onChooseWebsite, ...props }: Props) {
    const { t } = useTranslation();
    return (
        <div className="flex-1 min-w-0 px-4 md:px-6 lg:px-8 py-6 lg:py-10 font-rubik">
            <div className="flex flex-wrap items-end justify-between gap-3 mb-6">
                <div>
                    <h1 className="text-h3 md:text-[26px] font-bold text-black uppercase tracking-wide">{title}</h1>
                    <span className="mt-2 block h-1 w-12 rounded-full bg-brand-yellow" aria-hidden="true" />
                </div>
                <button type="button" onClick={onChooseWebsite}
                    className="inline-flex items-center gap-2 rounded-full border border-gray-300 bg-white px-4 py-2 text-body-sm font-bold text-gray-900 shadow-sm hover:border-brand-yellow hover:bg-brand-yellow-light transition-all cursor-pointer active:scale-95">
                    <Repeat size={14} strokeWidth={2.5} />
                    {t("sidebar.chooseWebsite")}
                </button>
            </div>
            {view === "orders" && <OrdersView {...props} />}
            {view === "attachments" && <AttachmentsView {...props} />}
            {view === "notifications" && <NotificationsView {...props} />}
            {view === "statement" && <StatementView {...props} />}
        </div>
    );
}
