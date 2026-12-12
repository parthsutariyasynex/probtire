"use client";
import React from "react";

// Shared bits of the quotation pages: the status badge.
const TONES: Record<string, string> = {
    draft: "bg-gray-500 text-white",
    submitted: "bg-blue-600 text-white",
    under_sales_review: "bg-blue-600 text-white",
    pending_manager_approval: "bg-[#8a6d1a] text-white",
    approved: "bg-green-600 text-white",
    rejected: "bg-red-600 text-white",
    sent: "bg-blue-600 text-white",
    accepted: "bg-green-600 text-white",
    expired: "bg-gray-500 text-white",
    converted_to_order: "bg-green-700 text-white",
};

export function QuoteStatusBadge({ status, label, large = false }: { status: string; label: string; large?: boolean }) {
    return (
        <span className={`inline-block rounded-full font-bold whitespace-nowrap ${large ? "px-3 py-1 text-label" : "px-2.5 py-0.5 text-caption"} ${TONES[status] ?? "bg-gray-500 text-white"}`}>
            {label}
        </span>
    );
}
