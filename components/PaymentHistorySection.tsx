"use client";

import { STACK_LG } from "@/components/stackTable";
import React, { useCallback, useEffect, useState } from "react";
import { toast } from "react-hot-toast";
import { X } from "lucide-react";
import PortalDropdown from "@/components/PortalDropdown";
import { useTranslation } from "@/hooks/useTranslation";
import { getClientLang } from "@/lib/store/client-store";

// "Payment History" table of the order view page (Klever payment module, Autoono websites):
// kleverPaymentHistory (list) · kleverPaymentHistoryById + kleverPaymentHistoryEdit (Edit Payment)
// · kleverPaymentHistoryReceipt (PDF download). Shown only when the order has payments — every
// other website answers "only available on the Autoono websites", which hides the section.

type Props = { orderId: string | number; token: string | undefined };

const METHODS = [
    { value: "Cash", key: "payment.method.cash" },
    { value: "Bank Transfer", key: "payment.method.bankTransfer" },
    { value: "Cheque", key: "payment.method.cheque" },
    { value: "Card", key: "payment.method.card" },
];

const MAX_PROOF_BYTES = 5 * 1024 * 1024;

const fmtDate = (d?: string | null) => {
    if (!d) return "-";
    const m = String(d).match(/^(\d{4})-(\d{2})-(\d{2})/);
    return m ? `${m[3]}-${m[2]}-${m[1]}` : String(d);
};
const money = (n: any) => (n === null || n === undefined || n === "" ? "-" : Number(n).toFixed(2));

function statusClass(status: string) {
    const s = status.toLowerCase();
    if (s.includes("full")) return "bg-green-100 text-green-700";
    if (s.includes("partial")) return "bg-orange-100 text-orange-600";
    return "bg-gray-100 text-gray-700";
}

const fileToBase64 = (file: File) =>
    new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result).split(",")[1] || "");
        reader.onerror = () => reject(reader.error);
        reader.readAsDataURL(file);
    });

function ReadOnlyField({ label, value }: { label: string; value: React.ReactNode }) {
    return (
        <div>
            <span className="mb-1.5 block text-body font-bold text-black">{label}</span>
            <div className="w-full h-[45px] px-4 flex items-center border border-gray-200 bg-gray-100 text-body-lg text-gray-600 break-all">{value ?? ""}</div>
        </div>
    );
}

export default function PaymentHistorySection({ orderId, token }: Props) {
    const { t } = useTranslation();
    const [items, setItems] = useState<any[]>([]);
    const [downloadingId, setDownloadingId] = useState<number | null>(null);
    const [editing, setEditing] = useState<any | null>(null);

    const headers = useCallback((): HeadersInit => ({ Authorization: `Bearer ${token}`, "x-locale": getClientLang() }), [token]);

    const load = useCallback(async () => {
        if (!token || !orderId) return;
        try {
            const res = await fetch(`/api/kleverapi/payment-history?orderId=${encodeURIComponent(String(orderId))}&pageSize=1000`, { headers: headers() });
            if (!res.ok) { setItems([]); return; }
            const data = await res.json().catch(() => null);
            const list: any[] = Array.isArray(data?.items) ? data.items : [];
            // Newest first, like Magento's page.
            setItems([...list].sort((a, b) => Number(b.id) - Number(a.id)));
        } catch {
            setItems([]);
        }
    }, [token, orderId, headers]);

    useEffect(() => { load(); }, [load]);

    const download = async (p: any) => {
        setDownloadingId(p.id);
        try {
            const res = await fetch(`/api/kleverapi/payment-history/${p.id}/download`, { headers: headers() });
            if (!res.ok) {
                const err = await res.json().catch(() => ({}));
                throw new Error(err.message || t("paymentHistory.downloadFailed"));
            }
            const blob = await res.blob();
            const cd = res.headers.get("Content-Disposition") || "";
            const name = cd.match(/filename="?([^";]+)"?/)?.[1] || `payment-receipt-${p.receipt_no}.pdf`;
            const url = URL.createObjectURL(blob);
            const a = document.createElement("a");
            a.href = url; a.download = name;
            document.body.appendChild(a); a.click(); a.remove();
            setTimeout(() => URL.revokeObjectURL(url), 1000);
        } catch (e: any) {
            toast.error(e.message || t("paymentHistory.downloadFailed"));
        } finally {
            setDownloadingId(null);
        }
    };

    if (items.length === 0) return null;

    const th = "border border-gray-200 px-3 md:px-6 py-3 font-bold text-black text-center";
    const td = "border border-gray-200 px-3 md:px-6 py-3 text-center text-black";

    return (
        <div className="mb-12">
            <div className="border-b border-gray-300 pb-3 mb-6">
                <h2 className="text-h3-sm md:text-subheading font-bold text-black uppercase">{t("paymentHistory.title")}</h2>
            </div>

            <div className="overflow-x-auto bg-white">
                <table className={`w-full text-xs border-collapse ${STACK_LG}`}>
                    <thead className="bg-white">
                        <tr className="h-[50px]">
                            <th className={th}>{t("paymentHistory.receiptNo")}</th>
                            <th className={th}>{t("paymentHistory.paymentDate")}</th>
                            <th className={th}>{t("paymentHistory.paymentMethod")}</th>
                            <th className={th}>{t("paymentHistory.invoiceAmount")}</th>
                            <th className={th}>{t("paymentHistory.paidAmount")}</th>
                            <th className={th}>{t("paymentHistory.dueAmount")}</th>
                            <th className={th}>{t("paymentHistory.status")}</th>
                            <th className={th}>{t("paymentHistory.proof")}</th>
                            <th className={th}>{t("paymentHistory.action")}</th>
                        </tr>
                    </thead>
                    <tbody>
                        {items.map((p) => (
                            <tr key={p.id} className="hover:bg-gray-50 transition-colors">
                                <td data-label={t("paymentHistory.receiptNo")} className={td}>{p.receipt_no || "-"}</td>
                                <td data-label={t("paymentHistory.paymentDate")} className={td}>{fmtDate(p.payment_date)}</td>
                                <td data-label={t("paymentHistory.paymentMethod")} className={td}>{p.payment_method || "-"}</td>
                                <td data-label={t("paymentHistory.invoiceAmount")} className={td}>{money(p.invoice_amount)}</td>
                                <td data-label={t("paymentHistory.paidAmount")} className={td}>{money(p.paid_payment)}</td>
                                <td data-label={t("paymentHistory.dueAmount")} className={td}>{money(p.due_payment)}</td>
                                <td data-label={t("paymentHistory.status")} className={td}>
                                    {p.payment_status
                                        ? <span className={`inline-block px-2.5 py-1 rounded font-bold ${statusClass(String(p.payment_status))}`}>{p.payment_status}</span>
                                        : "-"}
                                </td>
                                <td data-label={t("paymentHistory.proof")} className={td}>
                                    {p.signed_doc_url
                                        ? <a href={p.signed_doc_url} target="_blank" rel="noopener noreferrer" className="underline underline-offset-4 hover:text-brand-yellow">{t("paymentHistory.view")}</a>
                                        : "-"}
                                </td>
                                <td data-label={t("paymentHistory.action")} className={td}>
                                    <div className="flex items-center justify-center gap-2">
                                        <button type="button" onClick={() => setEditing(p)} className="px-3.5 py-1.5 bg-brand-yellow text-on-brand font-semibold rounded-sm hover:bg-black hover:text-white transition-colors cursor-pointer">
                                            {t("paymentHistory.edit")}
                                        </button>
                                        <button type="button" onClick={() => download(p)} disabled={downloadingId === p.id} className="px-3.5 py-1.5 bg-black text-white font-semibold rounded-sm hover:bg-gray-800 transition-colors cursor-pointer disabled:opacity-60 disabled:cursor-wait">
                                            {downloadingId === p.id ? "…" : t("paymentHistory.download")}
                                        </button>
                                    </div>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>

            {editing && (
                <EditPaymentModal
                    payment={editing}
                    headers={headers}
                    onClose={() => setEditing(null)}
                    onSaved={() => { setEditing(null); load(); }}
                />
            )}
        </div>
    );
}

function EditPaymentModal({ payment, headers, onClose, onSaved }: { payment: any; headers: () => HeadersInit; onClose: () => void; onSaved: () => void }) {
    const { t } = useTranslation();
    const [rec, setRec] = useState<any>(payment);
    const [form, setForm] = useState({
        sap_invoice_no: payment.sap_invoice_no || "",
        payment_date: String(payment.payment_date || "").slice(0, 10),
        payment_method: payment.payment_method || "",
        paid_payment: payment.paid_payment != null ? String(payment.paid_payment) : "",
        receiver_name: payment.receiver_name || "",
        remarks: payment.remarks || "",
        comment1: payment.comment1 || "",
        comment2: payment.comment2 || "",
    });
    const [proof, setProof] = useState<File | null>(null);
    const [saving, setSaving] = useState(false);

    // Fresh copy of the record (the list row can be stale).
    useEffect(() => {
        let cancelled = false;
        fetch(`/api/kleverapi/payment-history/${payment.id}`, { headers: headers() })
            .then((r) => (r.ok ? r.json() : null))
            .then((d) => {
                if (!d || cancelled) return;
                setRec(d);
                setForm({
                    sap_invoice_no: d.sap_invoice_no || "",
                    payment_date: String(d.payment_date || "").slice(0, 10),
                    payment_method: d.payment_method || "",
                    paid_payment: d.paid_payment != null ? String(d.paid_payment) : "",
                    receiver_name: d.receiver_name || "",
                    remarks: d.remarks || "",
                    comment1: d.comment1 || "",
                    comment2: d.comment2 || "",
                });
            })
            .catch(() => {});
        return () => { cancelled = true; };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [payment.id]);

    // Lock the page behind the modal: only the modal scrolls (the scrollbar width is kept so the page doesn't jump).
    useEffect(() => {
        const body = document.body;
        const html = document.documentElement;
        const prev = { overflow: body.style.overflow, paddingRight: body.style.paddingRight, htmlOverflow: html.style.overflow };
        const scrollbar = window.innerWidth - html.clientWidth;
        body.style.overflow = "hidden";
        html.style.overflow = "hidden";
        if (scrollbar > 0) body.style.paddingRight = `${scrollbar}px`;
        return () => {
            body.style.overflow = prev.overflow;
            body.style.paddingRight = prev.paddingRight;
            html.style.overflow = prev.htmlOverflow;
        };
    }, []);

    useEffect(() => {
        const onKey = (e: KeyboardEvent) => { if (e.key === "Escape" && !saving) onClose(); };
        document.addEventListener("keydown", onKey);
        return () => document.removeEventListener("keydown", onKey);
    }, [saving, onClose]);

    const paid = parseFloat(form.paid_payment);
    const input = "w-full h-[45px] px-4 border border-gray-300 bg-white text-body-lg text-black outline-none focus:border-black";
    const label = "mb-1.5 block text-body font-bold text-black";

    const submit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!Number.isFinite(paid) || paid <= 0) return toast.error(t("payment.invalidAmount"));
        if (!form.payment_method) return toast.error(t("payment.selectMethod"));
        if (proof && proof.size > MAX_PROOF_BYTES) return toast.error(t("paymentHistory.proofTooLarge"));

        setSaving(true);
        const toastId = toast.loading(t("paymentHistory.saving"));
        try {
            const res = await fetch(`/api/kleverapi/payment-history/${payment.id}`, {
                method: "PUT",
                headers: { ...headers(), "Content-Type": "application/json" },
                body: JSON.stringify({
                    ...form,
                    paid_payment: paid,
                    ...(proof ? { signedDocBase64: await fileToBase64(proof), signedDocName: proof.name } : {}),
                }),
            });
            const result = await res.json().catch(() => ({}));
            if (!res.ok) throw new Error(result.message || t("paymentHistory.saveFailed"));
            toast.success(t("paymentHistory.saved"), { id: toastId });
            onSaved();
        } catch (err: any) {
            toast.error(err.message || t("paymentHistory.saveFailed"), { id: toastId });
        } finally {
            setSaving(false);
        }
    };

    return (
        <div className="fixed inset-0 z-[300] flex items-start justify-center overflow-y-auto overscroll-contain bg-black/50 p-0 md:p-6" onMouseDown={(e) => { if (e.target === e.currentTarget && !saving) onClose(); }}>
            <div className="relative w-full max-w-[1000px] bg-white shadow-2xl font-rubik my-0 md:my-4">
                <div className="flex items-center justify-between bg-black px-6 py-4 text-white">
                    <h3 className="text-h4 font-semibold">{t("paymentHistory.editTitle")}</h3>
                    <button type="button" onClick={onClose} disabled={saving} aria-label={t("paymentHistory.close")} className="h-8 w-8 rounded-full bg-white text-black flex items-center justify-center cursor-pointer hover:bg-brand-yellow">
                        <X size={18} />
                    </button>
                </div>

                <form onSubmit={submit} className="p-6 md:p-8" noValidate>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-5">
                        <ReadOnlyField label={t("paymentHistory.receiptNo")} value={rec.receipt_no} />
                        <ReadOnlyField label={t("paymentHistory.orderId")} value={rec.order_increment_id} />
                        <ReadOnlyField label={t("paymentHistory.customerName")} value={rec.customer_name} />
                        <ReadOnlyField label={t("paymentHistory.customerCode")} value={rec.customer_code} />

                        <label className="block">
                            <span className={label}>{t("paymentHistory.sapInvoiceNo")}</span>
                            <input type="text" value={form.sap_invoice_no} onChange={(e) => setForm({ ...form, sap_invoice_no: e.target.value })} className={input} />
                        </label>
                        <label className="block">
                            <span className={label}>{t("paymentHistory.paymentDate")}</span>
                            <input type="date" value={form.payment_date} onChange={(e) => setForm({ ...form, payment_date: e.target.value })} className={input} />
                        </label>

                        <div>
                            <span className={label}>{t("paymentHistory.paymentMethod")}</span>
                            <PortalDropdown
                                value={form.payment_method}
                                onChange={(v: string) => setForm({ ...form, payment_method: v })}
                                options={METHODS.map((m) => ({ value: m.value, label: t(m.key) }))}
                                placeholder={t("payment.selectMethodPlaceholder")}
                                alwaysDown
                            />
                        </div>
                        <ReadOnlyField label={t("paymentHistory.invoiceAmount")} value={money(rec.invoice_amount)} />

                        <ReadOnlyField label={t("paymentHistory.receivablePayment")} value={money(rec.receivable_payment)} />
                        <label className="block">
                            <span className={label}>{t("paymentHistory.paidPayment")}</span>
                            <input type="number" inputMode="decimal" min="0" step="0.01" value={form.paid_payment} onChange={(e) => setForm({ ...form, paid_payment: e.target.value })} className={input} />
                        </label>

                        <label className="block">
                            <span className={label}>{t("paymentHistory.receiverName")}</span>
                            <input type="text" value={form.receiver_name} onChange={(e) => setForm({ ...form, receiver_name: e.target.value })} className={input} />
                        </label>
                        <div>
                            <span className={label}>{t("paymentHistory.uploadProof")}</span>
                            <input type="file" accept="image/*,application/pdf" onChange={(e) => setProof(e.target.files?.[0] || null)} className="block w-full text-body text-black file:mr-3 file:cursor-pointer file:border file:border-gray-300 file:bg-gray-100 file:px-3 file:py-2 file:text-black" />
                            <p className="mt-1.5 text-body-sm text-gray-500">
                                {rec.signed_doc_url
                                    ? <a href={rec.signed_doc_url} target="_blank" rel="noopener noreferrer" className="underline">{t("paymentHistory.currentProof")}</a>
                                    : t("paymentHistory.noProof")}
                            </p>
                        </div>

                        <label className="block md:col-span-2">
                            <span className={label}>{t("paymentHistory.remarks")}</span>
                            <textarea rows={3} value={form.remarks} onChange={(e) => setForm({ ...form, remarks: e.target.value })} className="w-full px-4 py-2.5 border border-gray-300 bg-white text-body-lg text-black outline-none focus:border-black resize-y" />
                        </label>
                        <label className="block">
                            <span className={label}>{t("paymentHistory.comment1")}</span>
                            <input type="text" value={form.comment1} onChange={(e) => setForm({ ...form, comment1: e.target.value })} className={input} />
                        </label>
                        <label className="block">
                            <span className={label}>{t("paymentHistory.comment2")}</span>
                            <input type="text" value={form.comment2} onChange={(e) => setForm({ ...form, comment2: e.target.value })} className={input} />
                        </label>
                    </div>

                    <button type="submit" disabled={saving} className="mt-7 h-[48px] px-8 bg-brand-yellow text-on-brand font-semibold uppercase tracking-wide transition-colors hover:bg-black hover:text-white disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer">
                        {saving ? t("paymentHistory.saving") : t("paymentHistory.saveChanges")}
                    </button>
                </form>
            </div>
        </div>
    );
}
