"use client";

// Sales Visit view — same page as Magento's /salesvisit/visit/view/id/<id>/:
// "Supervisor Review" card (status, decision, Remarks History, and — only when Magento allows it:
// review.can_decide / review.can_remark — Approve / Reject and the remark box) and a "Visit Details" table.
// Data: kleverSalesVisit(id), kleverReviewSalesVisit (via /api/kleverapi/sales-visit/[id] and /review).

import { useCallback, useEffect, useRef, useState } from "react";
import toast from "react-hot-toast";
import { api } from "@/lib/api/api-client";
import type { SalesVisit, SalesVisitReviewInput, SalesVisitReviewResult } from "@/modules/sales-visit/types";
import { DEFAULT_LABELS, StatusBadge, formatAmount, formatVisitDate } from "./SalesVisitUi";

const MAX_FILES = 5;

function readAsDataUrl(file: File): Promise<string> {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = () => reject(reader.error);
        reader.readAsDataURL(file);
    });
}

const errMessage = (err: any, fallback: string) => (typeof err === "string" ? err : err?.message || fallback);

const PILL = "inline-block px-2 py-0.5 rounded-full text-[12px] font-semibold whitespace-nowrap";
const ROLE_PILL = `${PILL} bg-[#e6f0fa] text-[#1a4f8b]`;
const ACTION_PILL: Record<string, string> = {
    approve: `${PILL} bg-[#e3f5e6] text-[#1d6b2e]`,
    reject: `${PILL} bg-[#fde6e6] text-[#a12020]`,
    remark: `${PILL} bg-[#eee] text-[#444]`,
};

export default function SalesVisitDetail({
    visitId,
    isRtl,
    onBack,
}: {
    visitId: number;
    isRtl: boolean;
    onBack: () => void;
}) {
    const tr = (en: string, ar: string) => (isRtl ? ar : en);
    const [visit, setVisit] = useState<SalesVisit | null>(null);
    const [loading, setLoading] = useState(true);
    const [loadError, setLoadError] = useState<string | null>(null);
    const [text, setText] = useState("");
    const [error, setError] = useState<string | null>(null);
    const [busy, setBusy] = useState<string | null>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);

    const load = useCallback(async () => {
        setLoading(true);
        setLoadError(null);
        try {
            if (!visitId) throw new Error("This sales visit is not available.");
            const data: { visit: SalesVisit } = await api.get(`/kleverapi/sales-visit/${visitId}`);
            setVisit(data.visit);
        } catch (err: any) {
            setLoadError(errMessage(err, "This sales visit is not available."));
        } finally {
            setLoading(false);
        }
    }, [visitId]);

    useEffect(() => { load(); }, [load]);

    const submit = async (action: SalesVisitReviewInput["action"]) => {
        if (busy || !visit) return;
        const files = Array.from(fileInputRef.current?.files || []);
        if (action === "reject" && !text.trim()) {
            setError(tr("Please enter the reason for rejecting this visit.", "يرجى إدخال سبب رفض هذه الزيارة."));
            return;
        }
        if (action === "remark" && !text.trim() && files.length === 0) {
            setError(tr("Please enter a remark or attach a file.", "يرجى إدخال ملاحظة أو إرفاق ملف."));
            return;
        }
        if (files.length > MAX_FILES) {
            setError(tr(`You can attach up to ${MAX_FILES} files.`, `يمكنك إرفاق ${MAX_FILES} ملفات كحد أقصى.`));
            return;
        }
        if (action !== "remark") {
            const ok = window.confirm(
                action === "approve"
                    ? tr("Approve this visit? Remarks will be closed afterwards.", "الموافقة على هذه الزيارة؟ ستُغلق الملاحظات بعد ذلك.")
                    : tr("Reject this visit? Remarks will be closed afterwards.", "رفض هذه الزيارة؟ ستُغلق الملاحظات بعد ذلك."),
            );
            if (!ok) return;
        }

        setError(null);
        setBusy(action);
        try {
            const input: SalesVisitReviewInput = { visit_id: visit.id, action };
            if (text.trim()) input.text = text.trim();
            if (files.length) {
                input.attachments = await Promise.all(files.map(async (f) => ({ file_name: f.name, file_content: await readAsDataUrl(f) })));
            }
            const result: SalesVisitReviewResult = await api.post("/kleverapi/sales-visit/review", { input });
            toast.success(result.message || tr("Saved.", "تم الحفظ."));
            setText("");
            if (fileInputRef.current) fileInputRef.current.value = "";
            if (result.visit) setVisit(result.visit); else await load();
        } catch (err: any) {
            toast.error(errMessage(err, tr("The review could not be saved.", "تعذر حفظ المراجعة.")));
        } finally {
            setBusy(null);
        }
    };

    const title = (
        <h1 className="text-h3 md:text-h1-sm font-semibold text-black mb-5 uppercase tracking-tight">
            {tr("Sales Visit", "زيارة المبيعات")}{visit ? ` #${visit.id}` : ""}
        </h1>
    );
    const backButton = (
        <button type="button" onClick={onBack} className="mt-5 bg-black text-white hover:bg-brand-yellow hover:text-black transition-colors text-[14px] px-6 py-3 uppercase font-bold rounded-[3px]">
            {tr("Back to Sales Visits", "العودة إلى زيارات المبيعات")}
        </button>
    );

    if (loading) {
        return (
            <div className="max-w-[1130px] animate-pulse space-y-3">
                <div className="h-9 w-64 bg-gray-200 rounded mb-4" />
                <div className="h-40 bg-gray-100 rounded" />
                {Array.from({ length: 8 }).map((_, i) => <div key={i} className="h-8 bg-gray-100 rounded" />)}
            </div>
        );
    }

    if (loadError || !visit) {
        return (
            <div className="max-w-[1130px]">
                {title}
                <div className="border border-[#e3e3e3] p-6 text-[14px] text-[#333]">{loadError || "This sales visit is not available."}</div>
                {backButton}
            </div>
        );
    }

    const review = visit.review;
    const remarks = review?.remarks || [];
    const amount = formatAmount(visit.collection_amount);
    const decided = !!review && review.status !== "pending";
    const gps = (visit.gps_location || "").trim();
    // Magento shows the new account's name in the header line when the visit is for a new account.
    const headerCustomer = visit.new_account_name || visit.customer_label;

    // Visit Details rows: label (bilingual, as on Magento) → value; empty rows are left out.
    const rows: { key: string; label: string; value: React.ReactNode }[] = [
        { key: "visit_at", label: DEFAULT_LABELS.visit_at, value: <span dir="ltr">{formatVisitDate(visit.visit_at)}</span> },
        { key: "salesperson", label: DEFAULT_LABELS.salesperson, value: visit.salesperson_name },
        { key: "customer", label: DEFAULT_LABELS.customer, value: visit.customer_label },
        { key: "responsible_name", label: DEFAULT_LABELS.responsible_name, value: visit.responsible_name },
        { key: "responsible_number", label: DEFAULT_LABELS.responsible_number, value: visit.responsible_number },
        { key: "job_title", label: DEFAULT_LABELS.job_title, value: visit.job_title },
        { key: "purpose", label: DEFAULT_LABELS.purpose, value: (visit.purpose || []).map((p) => <div key={p}>{p}</div>) },
        { key: "new_account_name", label: DEFAULT_LABELS.new_account_name, value: visit.new_account_name },
        { key: "brands", label: DEFAULT_LABELS.brands, value: (visit.brands || []).map((b) => <div key={b}>{b}</div>) },
        // One row per brand with a percentage: "% MI -ميشلان" → 60%
        ...(visit.brand_percentages || []).filter((bp) => bp.percentage).map((bp) => ({
            key: `pct-${bp.brand}`,
            label: bp.percent_label || `% ${bp.brand}`,
            value: bp.percentage,
        })),
        { key: "collection_amount", label: DEFAULT_LABELS.collection_amount, value: amount },
        {
            key: "gps_location",
            label: DEFAULT_LABELS.gps_location,
            value: gps && (
                <>
                    <span dir="ltr">{gps}</span>{" "}
                    <a href={`https://www.google.com/maps?q=${encodeURIComponent(gps)}`} target="_blank" rel="noopener" className="text-[#006bb4] hover:underline">
                        {tr("Open map", "فتح الخريطة")}
                    </a>
                </>
            ),
        },
        { key: "remarks", label: DEFAULT_LABELS.remarks, value: visit.remarks && <span className="whitespace-pre-line">{visit.remarks}</span> },
        {
            key: "attachments",
            label: DEFAULT_LABELS.attachments,
            value: (visit.attachments || []).map((a) => (
                <div key={a.url}><a href={a.url} target="_blank" rel="noopener" className="text-[#006bb4] hover:underline break-all">{a.name}</a></div>
            )),
        },
    ].filter((r) => (Array.isArray(r.value) ? r.value.length > 0 : !!r.value));

    const btn = "px-6 py-2.5 text-[14px] uppercase font-bold rounded-[3px] transition-colors disabled:opacity-60 disabled:cursor-not-allowed";

    return (
        <div className="max-w-[1130px]">
            {title}

            {/* Supervisor Review */}
            {review && (
                <section className="border border-[#e3e3e3] border-l-[4px] border-l-[#fdb913] rounded-[3px] px-5 py-4 mb-8 text-[14px] text-[#333]">
                    <div className="flex items-center gap-3 flex-wrap pb-3 mb-3 border-b border-[#eee]">
                        <h2 className="text-[18px] font-semibold text-black">{tr("Supervisor Review", "مراجعة المشرف")}</h2>
                        <StatusBadge visit={visit} />
                    </div>

                    <div className="flex flex-wrap gap-x-6 gap-y-1 text-[14px] text-[#555]">
                        <span>{tr("Visit", "الزيارة")}: <strong className="text-black">#{visit.id}</strong></span>
                        <span>{DEFAULT_LABELS.salesperson}: <strong className="text-black">{visit.salesperson_name}</strong></span>
                        <span>{DEFAULT_LABELS.customer}: <strong className="text-black">{headerCustomer}</strong></span>
                        {decided && review.reviewed_by_name && (
                            <span>{tr("Decided By", "تم البت بواسطة")}: <strong className="text-black">{review.reviewed_by_name}</strong></span>
                        )}
                        {decided && review.reviewed_at && (
                            <span>{tr("Decision Date", "تاريخ القرار")}: <strong className="text-black" dir="ltr">{formatVisitDate(review.reviewed_at)}</strong></span>
                        )}
                    </div>

                    {decided && !review.can_remark && (
                        <p className="italic text-[#555] mt-4 pb-4 border-b border-[#eee]">
                            {tr("This sales visit has been reviewed by the supervisor. Remarks are closed.", "تمت مراجعة زيارة المبيعات هذه من قبل المشرف. الملاحظات مغلقة.")}
                        </p>
                    )}

                    <h3 className="text-[16px] font-semibold text-black mt-5 mb-3">{tr("Remarks History", "سجل الملاحظات")}</h3>
                    {remarks.length === 0 ? (
                        <p className="text-[#666]">{tr("No remarks yet.", "لا توجد ملاحظات بعد.")}</p>
                    ) : (
                        <ul className="space-y-3">
                            {remarks.map((r) => (
                                <li key={r.id}>
                                    <div className="flex flex-wrap items-center gap-2">
                                        <strong className="text-black">{r.name}</strong>
                                        {r.role_label && <span className={ROLE_PILL}>{r.role_label}</span>}
                                        {r.action_label && <span className={ACTION_PILL[r.action || ""] || ACTION_PILL.remark}>{r.action_label}</span>}
                                        {r.created_at && <span className="text-[13px] text-[#777]" dir="ltr">{formatVisitDate(r.created_at)}</span>}
                                    </div>
                                    {r.text && <div className="whitespace-pre-line break-words mt-1">{r.text}</div>}
                                    {(r.files || []).map((f) => (
                                        <div key={f.url}><a href={f.url} target="_blank" rel="noopener" className="text-[#006bb4] hover:underline break-all">{f.name}</a></div>
                                    ))}
                                </li>
                            ))}
                        </ul>
                    )}

                    {/* Actions — only what Magento allows */}
                    {(review.can_decide || review.can_remark) && (
                        <div className="mt-6 pt-4 border-t border-[#eee]">
                            <label htmlFor="ksv-review-text" className="block font-semibold mb-1.5 text-[14px] text-[#333]">
                                {review.can_decide ? tr("Remark (required to reject)", "ملاحظة (مطلوبة عند الرفض)") : tr("Remark", "ملاحظة")}
                            </label>
                            <textarea
                                id="ksv-review-text"
                                rows={5}
                                value={text}
                                onChange={(e) => { setText(e.target.value); setError(null); }}
                                className="w-full border border-[#c2c2c2] rounded-[1px] px-2.5 py-2 text-[14px] text-[#333] bg-white outline-none focus:border-[#999]"
                            />
                            {review.can_remark && (
                                <div className="mt-3">
                                    <label htmlFor="ksv-review-files" className="block font-semibold mb-1.5 text-[14px] text-[#333]">
                                        {tr("Attachments", "المرفقات")} <span className="font-normal text-[#666]">({tr(`up to ${MAX_FILES} files`, `حتى ${MAX_FILES} ملفات`)})</span>
                                    </label>
                                    <input type="file" id="ksv-review-files" ref={fileInputRef} multiple onChange={() => setError(null)} className="block text-[14px]" />
                                </div>
                            )}
                            {error && <div className="text-[#e02b27] text-[13px] mt-2">{error}</div>}

                            <div className="mt-4 flex flex-wrap gap-3">
                                {review.can_decide && (
                                    <>
                                        <button type="button" disabled={!!busy} onClick={() => submit("approve")} className={`${btn} bg-[#1d8a3a] text-white enabled:hover:bg-[#166b2d]`}>
                                            {busy === "approve" ? tr("Approving…", "جارٍ الموافقة…") : tr("Approve", "موافقة")}
                                        </button>
                                        <button type="button" disabled={!!busy} onClick={() => submit("reject")} className={`${btn} bg-[#c62828] text-white enabled:hover:bg-[#9f1f1f]`}>
                                            {busy === "reject" ? tr("Rejecting…", "جارٍ الرفض…") : tr("Reject", "رفض")}
                                        </button>
                                    </>
                                )}
                                {review.can_remark && (
                                    <button type="button" disabled={!!busy} onClick={() => submit("remark")} className={`${btn} bg-brand-yellow text-black enabled:hover:bg-black enabled:hover:text-white`}>
                                        {busy === "remark" ? tr("Sending…", "جارٍ الإرسال…") : tr("Add remark", "إضافة ملاحظة")}
                                    </button>
                                )}
                            </div>
                        </div>
                    )}
                </section>
            )}

            {/* Visit Details */}
            <h2 className="text-[22px] text-black mb-3">{tr("Visit Details", "تفاصيل الزيارة")}</h2>
            <table className="w-full max-w-[1125px] border-collapse text-[14px] text-[#333]">
                <tbody>
                    {rows.map((r) => (
                        <tr key={r.key}>
                            <th className="border border-[#ddd] px-2.5 py-2.5 align-top w-[40%] ltr:text-left rtl:text-right font-semibold text-black">{r.label}</th>
                            <td className="border border-[#ddd] px-2.5 py-2.5 align-top break-words">{r.value}</td>
                        </tr>
                    ))}
                </tbody>
            </table>

            {backButton}
        </div>
    );
}
