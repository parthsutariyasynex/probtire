"use client";

// Sales Visit — shared bits of the list and the single-visit screen (status badge, date format).

import type { SalesVisit } from "@/modules/sales-visit/types";

// Fallback labels, used only when Magento doesn't return a label for a key.
export const DEFAULT_LABELS: Record<string, string> = {
    visit_at: "Visit date \\ تاريخ الزيارة",
    salesperson: "Sales Developer Name \\ اسم المندوب",
    customer: "Customer Code & name - كود العميل واسم العميل",
    responsible_name: "Responsible Person Name - اسم الشخص المسؤول",
    responsible_number: "Responsible Person Number-رقم الجوال الشخص المسؤول",
    job_title: "Job Title - المسمى الوظيفي",
    purpose: "Purpose Of Visit - الهدف من الزيارة",
    new_account_name: "Cust_Name for New Account-اسم العميل في فتح الحساب",
    brands: "Brand - الماركة",
    collection_amount: "Collection Amount - مبلغ التحصيل",
    gps_location: "GPS Location - الموقع",
    remarks: "Remarks - ملاحظات",
    attachments: "File Upload",
};

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** "2026-11-24 13:02:39" (store time) → "Nov 24, 2026, 1:02 PM", as Magento shows it. */
export function formatVisitDate(value: string | null | undefined): string {
    const m = (value || "").match(/^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2})/);
    if (!m) return value || "";
    const [, y, mo, d, h, mi] = m;
    const hour = Number(h);
    const h12 = hour % 12 === 0 ? 12 : hour % 12;
    return `${MONTHS[Number(mo) - 1]} ${Number(d)}, ${y}, ${h12}:${mi} ${hour < 12 ? "AM" : "PM"}`;
}

export function formatAmount(value: SalesVisit["collection_amount"]): string {
    if (value === null || value === undefined || value === "") return "";
    const n = Number(value);
    return Number.isFinite(n) ? n.toFixed(2) : String(value);
}

const BADGE: Record<string, string> = {
    pending: "bg-[#fff4d6] text-[#8a6100] border-[#f0d58a]",
    approved: "bg-[#e3f5e6] text-[#1d6b2e] border-[#a6d9b0]",
    rejected: "bg-[#fde6e6] text-[#a12020] border-[#f0aaaa]",
};

/** Review status of a visit (label comes from Magento, e.g. "Pending Supervisor"). */
export function StatusBadge({ visit }: { visit: Pick<SalesVisit, "review"> }) {
    const review = visit.review;
    if (!review) return null;
    const cls = BADGE[review.status] || "bg-[#f0f0f0] text-[#333] border-[#ddd]";
    return (
        <span className={`inline-block px-2 py-0.5 border rounded-[3px] text-[12px] font-semibold whitespace-nowrap ${cls}`}>
            {review.status_label || review.status}
        </span>
    );
}
