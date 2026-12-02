"use client";

import React from "react";
import { AttachmentsView, NotificationsView, OrdersView, StatementView, type BtViewProps } from "./BtViews";

// Content area of /btaccount for one menu item (not the Dashboard — that shows the website cards).

type Props = BtViewProps & {
    /** Menu key: statement | orders | attachments | notifications. */
    view: string;
    /** Heading — Magento's own (translated) menu label. */
    title: string;
};

export default function BtPanel({ view, title, ...props }: Props) {
    return (
        <div className="flex-1 min-w-0 px-4 md:px-6 lg:px-8 py-6 lg:py-10 font-rubik">
            <div className="mb-6">
                <h1 className="text-h3 md:text-[26px] font-bold text-black uppercase tracking-wide">{title}</h1>
                <span className="mt-2 block h-1 w-12 rounded-full bg-brand-yellow" aria-hidden="true" />
            </div>
            {view === "orders" && <OrdersView {...props} />}
            {view === "attachments" && <AttachmentsView {...props} />}
            {view === "notifications" && <NotificationsView {...props} />}
            {view === "statement" && <StatementView {...props} />}
        </div>
    );
}
