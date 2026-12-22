"use client";

import React, { useEffect, useState } from "react";
import { toast } from "react-hot-toast";
import Drawer from "@/app/components/Drawer";
import Price from "@/app/components/Price";
import PortalDropdown from "@/components/PortalDropdown";
import { useTranslation } from "@/hooks/useTranslation";
import { getClientLang } from "@/lib/store/client-store";
import type { Order } from "@/components/OrdersTable";

// "Make Payment" drawer on My Orders (Klever payment module: kleverPaymentHistorySave).
// Read-only: order / company / balance / due amounts. Editable: date, method, paid amount, remarks.

type Props = {
    isOpen: boolean;
    onClose: () => void;
    order: Order | null;
    token: string | undefined;
    customerName?: string;
    /** Called after Magento saved the payment (the page then shows the order as paid). */
    onSave?: () => void;
};

// The Klever payment module has no payment-methods query on this Magento, so the list is fixed. Values match what Magento already stores (e.g. "Cash").
const METHODS = [
    { value: "Cash", key: "payment.method.cash" },
    { value: "Bank Transfer", key: "payment.method.bankTransfer" },
    { value: "Cheque", key: "payment.method.cheque" },
    { value: "Card", key: "payment.method.card" },
];

const today = () => new Date().toISOString().split("T")[0];

// The newest payment record (highest id) carries the order's running due balance.
export function latestPayment(items: any[]): any | null {
    return items.reduce((best, p) => (!best || Number(p.id) > Number(best.id) ? p : best), null);
}

function ReadOnlyRow({ label, children }: { label: string; children: React.ReactNode }) {
    return (
        <div className="flex items-center justify-between gap-4 border-b border-gray-100 py-2.5 text-body">
            <span className="text-gray-500">{label}</span>
            <span className="font-medium text-black text-end break-words min-w-0">{children || "—"}</span>
        </div>
    );
}

export default function MakePaymentModal({ isOpen, onClose, order, token, customerName = "", onSave }: Props) {
    const { t } = useTranslation();
    const [invoiceAmount, setInvoiceAmount] = useState<number | null>(null);
    const [dueAmount, setDueAmount] = useState<number | null>(null);
    const [balance, setBalance] = useState<number | null>(null);
    const [creditLimit, setCreditLimit] = useState<number | null>(null);
    const [loading, setLoading] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const [form, setForm] = useState({ payment_date: today(), payment_method: "", paid_payment: "", remarks: "" });
    const [showErrors, setShowErrors] = useState(false);

    const headers = (): HeadersInit => ({ Authorization: `Bearer ${token}`, "x-locale": getClientLang() });

    useEffect(() => {
        if (!isOpen || !token || !order) return;
        let cancelled = false;
        setLoading(true);
        setShowErrors(false);
        setForm({ payment_date: today(), payment_method: "", paid_payment: "", remarks: "" });
        setInvoiceAmount(Number(order.grandTotal) || null);
        setDueAmount(null);

        (async () => {
            const [creditRes, historyRes] = await Promise.all([
                fetch("/api/kleverapi/credit-account-info", { headers: headers() }).catch(() => null),
                fetch(`/api/kleverapi/payment-history?orderId=${encodeURIComponent(order.entity_id)}&pageSize=1000`, { headers: headers() }).catch(() => null),
            ]);
            if (cancelled) return;

            if (creditRes?.ok) {
                const c = await creditRes.json().catch(() => null);
                if (c?.has_permission !== false && c?.used_credit_limit != null) {
                    setBalance(Number(c.used_credit_limit) ? -Number(c.used_credit_limit) : 0);
                    setCreditLimit(Number(c.total_credit_limit ?? 0));
                }
            }
            // Due = what Magento's latest payment on this order says is still due (its own running
            // balance); with no payment yet, the whole order total.
            let due = Number(order.grandTotal) || 0;
            if (historyRes?.ok) {
                const h = await historyRes.json().catch(() => null);
                const latest = latestPayment(h?.items || []);
                if (latest) {
                    if (latest.invoice_amount != null) setInvoiceAmount(Number(latest.invoice_amount));
                    due = Math.max(0, Number(latest.due_payment) || 0);
                }
            }
            setDueAmount(due);
            setForm((f) => ({ ...f, paid_payment: due > 0 ? due.toFixed(2) : "" }));
            setLoading(false);
        })();
        return () => { cancelled = true; };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [isOpen, token, order?.entity_id]);

    const paid = parseFloat(form.paid_payment);
    const amountInvalid = !Number.isFinite(paid) || paid <= 0;
    const methodInvalid = !form.payment_method;

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!token || !order) return;
        setShowErrors(true);
        if (amountInvalid) return toast.error(t("payment.invalidAmount"));
        if (methodInvalid) return toast.error(t("payment.selectMethod"));

        setSubmitting(true);
        const toastId = toast.loading(t("payment.submitting"));
        try {
            const res = await fetch("/api/kleverapi/payment-history", {
                method: "POST",
                headers: { ...headers(), "Content-Type": "application/json" },
                body: JSON.stringify({
                    order_id: order.entity_id,
                    sap_invoice_no: order.sapOrderNumber || "",
                    payment_date: form.payment_date,
                    payment_method: form.payment_method,
                    paid_payment: paid,
                    remarks: form.remarks,
                }),
            });
            const result = await res.json().catch(() => ({}));
            if (!res.ok) throw new Error(result.message || t("payment.failed"));
            toast.success(`${t("payment.success")}${result.receipt_no ? ` ${t("payment.receipt")}: ${result.receipt_no}` : ""}`, { id: toastId });
            onSave?.();
            onClose();
        } catch (err: any) {
            toast.error(err.message || t("payment.failed"), { id: toastId });
        } finally {
            setSubmitting(false);
        }
    };

    const inputClass = (invalid: boolean) =>
        `w-full h-[45px] px-4 border bg-white text-body-lg text-black outline-none focus:border-black ${invalid ? "border-red-500" : "border-gray-300"}`;

    return (
        <Drawer isOpen={isOpen} onClose={() => { if (!submitting) onClose(); }} title={t("payment.title")} widthClassName="h-screen w-full md:w-[440px] overflow-x-hidden">
            <form onSubmit={handleSubmit} className="p-5 bg-white font-rubik min-h-full flex flex-col" noValidate>
                <div className="mb-5">
                    <ReadOnlyRow label={t("orders.orderId")}>{order?.id}</ReadOnlyRow>
                    <ReadOnlyRow label={t("payment.customerCode")}>{order?.companyCode}</ReadOnlyRow>
                    <ReadOnlyRow label={t("orders.company")}>{order?.company}</ReadOnlyRow>
                    <ReadOnlyRow label={t("payment.contactName")}>{customerName || order?.orderedBy}</ReadOnlyRow>
                    {balance !== null && <ReadOnlyRow label={t("payment.accountBalance")}><Price amount={balance} /></ReadOnlyRow>}
                    {creditLimit !== null && <ReadOnlyRow label={t("payment.creditLimit")}><Price amount={creditLimit} /></ReadOnlyRow>}
                    <ReadOnlyRow label={t("payment.sapInvoiceNo")}>{order?.sapOrderNumber}</ReadOnlyRow>
                    <ReadOnlyRow label={t("payment.invoiceAmount")}>{invoiceAmount !== null ? <Price amount={invoiceAmount} /> : ""}</ReadOnlyRow>
                    <ReadOnlyRow label={t("payment.dueAmount")}>{loading ? "…" : dueAmount !== null ? <Price amount={dueAmount} /> : ""}</ReadOnlyRow>
                </div>

                <div className="space-y-4">
                    <label className="block">
                        <span className="mb-1.5 block text-body font-medium text-black">{t("payment.paymentDate")}</span>
                        <input type="date" value={form.payment_date} onChange={(e) => setForm({ ...form, payment_date: e.target.value })} className={inputClass(false)} />
                    </label>

                    <div>
                        <span className="mb-1.5 block text-body font-medium text-black">{t("payment.paymentMethod")} <span className="text-red-500">*</span></span>
                        <PortalDropdown
                            value={form.payment_method}
                            onChange={(v: string) => setForm({ ...form, payment_method: v })}
                            options={METHODS.map((m) => ({ value: m.value, label: t(m.key) }))}
                            placeholder={t("payment.selectMethodPlaceholder")}
                            invalid={showErrors && methodInvalid}
                            alwaysDown
                        />
                    </div>

                    <label className="block">
                        <span className="mb-1.5 block text-body font-medium text-black">{t("payment.paidAmount")} <span className="text-red-500">*</span></span>
                        <input
                            type="number"
                            inputMode="decimal"
                            min="0"
                            step="0.01"
                            value={form.paid_payment}
                            onChange={(e) => setForm({ ...form, paid_payment: e.target.value })}
                            className={inputClass(showErrors && amountInvalid)}
                        />
                    </label>

                    <label className="block">
                        <span className="mb-1.5 block text-body font-medium text-black">{t("payment.remarks")}</span>
                        <textarea
                            value={form.remarks}
                            onChange={(e) => setForm({ ...form, remarks: e.target.value })}
                            rows={3}
                            className="w-full px-4 py-2.5 border border-gray-300 bg-white text-body-lg text-black outline-none focus:border-black resize-none"
                        />
                    </label>
                </div>

                <button
                    type="submit"
                    disabled={submitting || loading}
                    className="mt-6 h-[45px] w-full bg-brand-yellow text-on-brand font-semibold uppercase tracking-wide transition-colors hover:bg-black hover:text-white disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                >
                    {submitting ? t("payment.submitting") : t("payment.submit")}
                </button>
            </form>
        </Drawer>
    );
}
