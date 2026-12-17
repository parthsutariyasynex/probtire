"use client";

// Sales Visit view — same page as Magento's /salesvisit/visit/view/id/<id>/:
// "Supervisor Review" card (status, decision, Remarks History, and — only when Magento allows it:
// review.can_decide / review.can_remark — Approve / Reject and the remark box) and a "Visit Details" table.
// Data: kleverSalesVisit(id), kleverReviewSalesVisit (via /api/kleverapi/sales-visit/[id] and /review).

import { useCallback, useEffect, useRef, useState } from "react";
import toast from "react-hot-toast";
import { Paperclip, X } from "lucide-react";
import ConfirmDialog from "@/components/quote/ConfirmDialog";
import { useLoadingOverlay } from "@/contexts/LoadingOverlayContext";
import { useTranslation } from "@/hooks/useTranslation";
import { api } from "@/lib/api/api-client";
import type { SalesVisit, SalesVisitReviewInput, SalesVisitReviewResult } from "@/modules/sales-visit/types";
import { DEFAULT_LABELS, StatusBadge, formatAmount, formatVisitDate } from "./SalesVisitUi";

const MAX_FILES = 5;
const MAX_BYTES = 30 * 1024 * 1024; // Magento sales visit limit (30 MB per file)

function readAsDataUrl(file: File): Promise<string> {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = () => reject(reader.error);
        reader.readAsDataURL(file);
    });
}

const errMessage = (err: any, fallback: string) => (typeof err === "string" ? err : err?.message || fallback);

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
    const { t } = useTranslation();
    const { showLoading, hideLoading } = useLoadingOverlay();
    const [visit, setVisit] = useState<SalesVisit | null>(null);
    const [loading, setLoading] = useState(true);
    const [loadError, setLoadError] = useState<string | null>(null);
    const [text, setText] = useState("");
    const [files, setFiles] = useState<File[]>([]);
    const [busy, setBusy] = useState(false);
    const [confirm, setConfirm] = useState<"approve" | "reject" | null>(null);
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

    const pick = (list: FileList | null) => {
        if (!list) return;
        const next = [...files];
        for (const f of Array.from(list)) {
            if (f.size > MAX_BYTES) { toast.error(`${f.name}: ${t("quote.fileSize")}`); continue; }
            if (next.length >= MAX_FILES) { toast.error(t("quote.fileCount")); break; }
            next.push(f);
        }
        setFiles(next);
        if (fileInputRef.current) fileInputRef.current.value = "";
    };

    const run = async (action: SalesVisitReviewInput["action"], busyText: string) => {
        if (busy || !visit) return;
        setBusy(true);
        showLoading(busyText);
        try {
            const input: SalesVisitReviewInput = { visit_id: visit.id, action };
            if (text.trim()) input.text = text.trim();
            if (files.length) {
                input.attachments = await Promise.all(files.map(async (f) => ({ file_name: f.name, file_content: await readAsDataUrl(f) })));
            }
            const result: SalesVisitReviewResult = await api.post("/kleverapi/sales-visit/review", { input });
            toast.success(result.message || t("quote.updated"));
            setText("");
            setFiles([]);
            if (result.visit) setVisit(result.visit); else await load();
        } catch (err: any) {
            toast.error(errMessage(err, t("quote.failed")));
        } finally {
            setBusy(false);
            hideLoading();
        }
    };

    const askDecision = (d: "approve" | "reject") => {
        if (d === "reject" && !text.trim()) { toast.error(t("quote.rejectRemarkRequired")); return; }
        setConfirm(d);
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

    // Same look as the Credit Manager / Product Manager approval panels.
    const btnBase = "h-[42px] min-w-[140px] px-6 text-white font-black rounded-sm text-label uppercase tracking-widest transition-all shadow-sm active:scale-95 cursor-pointer disabled:opacity-60";

    return (
        <div className="max-w-[1130px]">
            {title}

            {/* Supervisor Review */}
            {review && (
                <section className="bg-white rounded-md border border-subtle border-s-4 border-s-brand-yellow shadow-sm p-4 md:p-6 mb-8 text-body text-black">
                    <div className="flex flex-wrap items-center gap-3 mb-3">
                        <h2 className="text-h3 md:text-[22px] font-bold">{tr("Supervisor Review", "مراجعة المشرف")}</h2>
                        <StatusBadge visit={visit} />
                    </div>

                    <div className="flex flex-wrap gap-x-6 gap-y-1 text-body text-black border-t border-subtle pt-4">
                        <span>{tr("Visit", "الزيارة")}: <b>#{visit.id}</b></span>
                        <span>{DEFAULT_LABELS.salesperson}: <b>{visit.salesperson_name}</b></span>
                        <span>{DEFAULT_LABELS.customer}: <b>{headerCustomer}</b></span>
                        {decided && review.reviewed_by_name && (
                            <span>{tr("Decided By", "تم البت بواسطة")}: <b>{review.reviewed_by_name}</b></span>
                        )}
                        {decided && review.reviewed_at && (
                            <span>{tr("Decision Date", "تاريخ القرار")}: <b dir="ltr">{formatVisitDate(review.reviewed_at)}</b></span>
                        )}
                    </div>

                    {/* Actions — only what Magento allows */}
                    {review.can_remark || review.can_decide ? (
                        <div className="mt-4 space-y-4">
                            <div>
                                <label className="block text-body font-bold mb-2">{t("quote.remarks")}</label>
                                <textarea value={text} onChange={(e) => setText(e.target.value)} rows={3} placeholder={t("quote.remarkRequiredWhenRejecting")}
                                    className="w-full px-4 py-3 text-body text-black bg-white border border-gray-300 rounded-md focus:border-brand-yellow focus:outline-none transition-all resize-y placeholder:text-gray-400" />
                            </div>
                            {review.can_remark && (
                                <div>
                                    <p className="text-body text-black"><b>{t("quote.attachments")}</b> <span className="text-gray-500 text-body-sm">({tr(`optional, up to ${MAX_FILES} files, 30 MB each`, `اختياري، حتى ${MAX_FILES} ملفات، 30 ميجابايت لكل ملف`)})</span></p>
                                    <div className="mt-2 flex flex-wrap items-center gap-3">
                                        <input ref={fileInputRef} type="file" multiple hidden onChange={(e) => pick(e.target.files)} />
                                        <button type="button" onClick={() => fileInputRef.current?.click()} className="inline-flex items-center justify-center gap-2 h-[32px] w-[140px] bg-black hover:bg-brand-yellow text-white hover:text-black text-label font-black uppercase tracking-widest transition-all rounded-sm shadow-sm active:scale-95 cursor-pointer"><Paperclip size={14} />{t("quote.chooseFiles")}</button>
                                        {files.length === 0 && <span className="text-body-sm text-gray-500">{t("quote.noFileChosen")}</span>}
                                    </div>
                                    {files.length > 0 && (
                                        <ul className="mt-2 flex flex-wrap gap-2">
                                            {files.map((f, i) => (
                                                <li key={`${f.name}-${i}`} className="inline-flex items-center gap-2 px-2.5 py-1 bg-gray-50 border border-gray-200 rounded-sm text-label">
                                                    <span dir="ltr">{f.name}</span>
                                                    <button type="button" aria-label={t("quote.remove")} onClick={() => setFiles(files.filter((_, k) => k !== i))} className="text-gray-400 hover:text-red-600 cursor-pointer"><X size={12} strokeWidth={3} /></button>
                                                </li>
                                            ))}
                                        </ul>
                                    )}
                                </div>
                            )}
                            <div className="flex flex-wrap gap-3">
                                {review.can_decide && <button onClick={() => askDecision("approve")} disabled={busy} className={`${btnBase} bg-green-700 hover:bg-black`}>{t("quote.approve")}</button>}
                                {review.can_decide && <button onClick={() => askDecision("reject")} disabled={busy} className={`${btnBase} bg-red-700 hover:bg-black`}>{t("quote.reject")}</button>}
                                {review.can_remark && (
                                    <button onClick={() => run("remark", t("quote.addingRemark"))} disabled={busy || (!text.trim() && files.length === 0)}
                                        className="h-[42px] min-w-[140px] px-6 bg-white hover:bg-black text-black hover:text-white border border-black font-black rounded-sm text-label uppercase tracking-widest transition-all shadow-sm active:scale-95 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed">{t("quote.addRemarks")}</button>
                                )}
                            </div>
                        </div>
                    ) : decided ? (
                        <p className="mt-4 text-body italic text-gray-500">
                            {tr("This sales visit has been reviewed by the supervisor. Remarks are closed.", "تمت مراجعة زيارة المبيعات هذه من قبل المشرف. الملاحظات مغلقة.")}
                        </p>
                    ) : null}

                    <div className="mt-6 pt-5 border-t border-subtle">
                        <h3 className="text-body-lg font-black uppercase tracking-widest mb-4">{t("quote.remarksHistory")}</h3>
                        {remarks.length === 0 ? (
                            <p className="text-body text-gray-500">{tr("No remarks yet.", "لا توجد ملاحظات بعد.")}</p>
                        ) : (
                            <ul className="space-y-3">
                                {remarks.map((r) => (
                                    <li key={r.id} className="border border-subtle rounded-md p-4 text-body-lg">
                                        <div className="flex flex-wrap items-center gap-2">
                                            <b>{r.name}</b>
                                            {r.role_label && <span className="px-2 py-0.5 border border-gray-300 rounded-sm bg-white text-label font-medium uppercase tracking-wider">{r.role_label}</span>}
                                            {r.action_label && <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-[#fdf2c8] text-[#8a6d1a] text-label font-bold">{r.action_label}</span>}
                                            {r.created_at && <span className="text-body-sm text-gray-500" dir="ltr">{formatVisitDate(r.created_at)}</span>}
                                        </div>
                                        {r.text && <p className="mt-1 whitespace-pre-line break-words">{r.text}</p>}
                                        {(r.files || []).length > 0 && (
                                            <ul className="mt-1 space-y-0.5">
                                                {(r.files || []).map((f) => (
                                                    <li key={f.url}><a href={f.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-body-sm underline underline-offset-2 hover:text-brand-yellow-dark" dir="ltr"><Paperclip size={12} />{f.name}</a></li>
                                                ))}
                                            </ul>
                                        )}
                                    </li>
                                ))}
                            </ul>
                        )}
                    </div>

                    <ConfirmDialog
                        open={confirm !== null}
                        title={t(confirm === "reject" ? "salesVisit.confirmRejectTitle" : "salesVisit.confirmApproveTitle")}
                        message={t(confirm === "reject" ? "salesVisit.confirmReject" : "salesVisit.confirmApprove").replace("{visit}", String(visit.id))}
                        okLabel={confirm === "reject" ? t("quote.reject") : t("quote.approve")}
                        busy={busy}
                        onCancel={() => setConfirm(null)}
                        onOk={() => { const d = confirm!; setConfirm(null); run(d, t(d === "approve" ? "quote.approving" : "quote.rejecting")); }}
                    />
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
