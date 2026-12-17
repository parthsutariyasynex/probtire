"use client";

// Sales Visit — single visit screen: the visit, its review status, the remarks thread and (only when
// Magento allows it: review.can_decide / review.can_remark) Approve / Reject and the remark box.
// Data: kleverSalesVisit(id), kleverReviewSalesVisit (via /api/kleverapi/sales-visit/[id] and /review).

import { useCallback, useEffect, useRef, useState } from "react";
import toast from "react-hot-toast";
import { api } from "@/lib/api/api-client";
import type { SalesVisit, SalesVisitReviewInput, SalesVisitReviewResult } from "@/modules/sales-visit/types";
import { StatusBadge, formatAmount, formatVisitDate } from "./SalesVisitUi";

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

export default function SalesVisitDetail({
    visitId,
    isRtl,
    onBack,
    onChanged,
}: {
    visitId: number;
    isRtl: boolean;
    onBack: () => void;
    /** Called after a review action so the list behind can refresh. */
    onChanged: () => void;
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
            const data: { visit: SalesVisit } = await api.get(`/kleverapi/sales-visit/${visitId}`);
            setVisit(data.visit);
        } catch (err: any) {
            setLoadError(errMessage(err, tr("This sales visit is not available.", "هذه الزيارة غير متاحة.")));
        } finally {
            setLoading(false);
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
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
            onChanged();
        } catch (err: any) {
            toast.error(errMessage(err, tr("The review could not be saved.", "تعذر حفظ المراجعة.")));
        } finally {
            setBusy(null);
        }
    };

    const rowClass = "grid grid-cols-1 sm:grid-cols-[220px_1fr] gap-x-4 py-2 border-b border-[#eee] text-[14px]";
    const keyClass = "font-semibold text-[#333]";
    const btn = "px-6 py-2.5 text-[14px] uppercase font-bold rounded-[3px] transition-colors disabled:opacity-60 disabled:cursor-not-allowed";

    const Row = ({ k, children }: { k: string; children: React.ReactNode }) =>
        children ? (
            <div className={rowClass}>
                <div className={keyClass}>{k}</div>
                <div className="min-w-0 break-words">{children}</div>
            </div>
        ) : null;

    const backButton = (
        <button type="button" onClick={onBack} className="mb-4 text-[14px] text-[#006bb4] hover:underline">
            {isRtl ? "→" : "←"} {tr("Back to visits", "العودة إلى الزيارات")}
        </button>
    );

    if (loading) {
        return (
            <div className="max-w-[780px] animate-pulse space-y-3">
                <div className="h-4 w-32 bg-gray-200 rounded" />
                {Array.from({ length: 8 }).map((_, i) => <div key={i} className="h-6 bg-gray-100 rounded" />)}
            </div>
        );
    }

    if (loadError || !visit) {
        return (
            <div className="max-w-[780px]">
                {backButton}
                <div className="border border-[#e3e3e3] p-6 text-[14px] text-[#333]">{loadError || tr("This sales visit is not available.", "هذه الزيارة غير متاحة.")}</div>
            </div>
        );
    }

    const review = visit.review;
    const remarks = review?.remarks || [];
    const amount = formatAmount(visit.collection_amount);

    return (
        <div className="max-w-[780px]">
            {backButton}

            <div className="flex items-center gap-3 mb-4 flex-wrap">
                <h2 className="text-[18px] font-semibold text-[#333]">{tr("Visit", "الزيارة")} #{visit.id}</h2>
                <StatusBadge visit={visit} />
            </div>

            <div className="mb-6">
                <Row k={tr("Visit date", "تاريخ الزيارة")}><span dir="ltr">{formatVisitDate(visit.visit_at)}</span></Row>
                <Row k={tr("Sales Person", "المندوب")}>{visit.salesperson_name}</Row>
                <Row k={tr("Customer", "العميل")}>{visit.customer_label}</Row>
                <Row k={tr("New account name", "اسم العميل الجديد")}>{visit.new_account_name}</Row>
                <Row k={tr("Responsible person", "الشخص المسؤول")}>{[visit.responsible_name, visit.responsible_number].filter(Boolean).join(" ")}</Row>
                <Row k={tr("Job title", "المسمى الوظيفي")}>{visit.job_title}</Row>
                <Row k={tr("Purpose of visit", "الهدف من الزيارة")}>{(visit.purpose || []).map((p) => <div key={p}>{p}</div>)}</Row>
                <Row k={tr("Brands", "الماركات")}>
                    {(visit.brands || []).length > 0 && (visit.brands || []).map((b) => {
                        const pct = visit.brand_percentages?.find((p) => p.brand === b)?.percentage;
                        return <div key={b}>{pct ? `${b}: ${pct}` : b}</div>;
                    })}
                </Row>
                <Row k={tr("Collection amount", "مبلغ التحصيل")}>{amount}</Row>
                <Row k={tr("GPS location", "الموقع")}><span dir="ltr">{visit.gps_location}</span></Row>
                <Row k={tr("Remarks", "ملاحظات")}>{visit.remarks && <span className="whitespace-pre-line">{visit.remarks}</span>}</Row>
                <Row k={tr("Files", "الملفات")}>
                    {(visit.attachments || []).length > 0 && (visit.attachments || []).map((a) => (
                        <div key={a.url}><a href={a.url} target="_blank" rel="noopener" className="text-[#006bb4] hover:underline break-all">{a.name}</a></div>
                    ))}
                </Row>
                {review && review.status !== "pending" && (
                    <Row k={tr("Decision", "القرار")}>
                        {[review.status_label, review.reviewed_by_name && `${tr("by", "بواسطة")} ${review.reviewed_by_name}`].filter(Boolean).join(" ")}
                        {review.reviewed_at && <> · <span dir="ltr">{formatVisitDate(review.reviewed_at)}</span></>}
                    </Row>
                )}
            </div>

            {/* Remarks thread */}
            <h3 className="text-[16px] font-semibold text-[#333] mb-3">{tr("Supervisor remarks", "ملاحظات المشرف")}</h3>
            {remarks.length === 0 ? (
                <p className="text-[14px] text-[#666] mb-5">{tr("No remarks yet.", "لا توجد ملاحظات بعد.")}</p>
            ) : (
                <ul className="mb-5 space-y-3">
                    {remarks.map((r) => (
                        <li key={r.id} className="border border-[#e3e3e3] bg-[#fafafa] px-3.5 py-2.5 text-[14px]">
                            <div className="flex flex-wrap items-center gap-x-2 text-[13px] text-[#555] mb-1">
                                <strong className="text-[#222]">{r.name}</strong>
                                {r.role_label && <span>({r.role_label})</span>}
                                {r.action_label && <span className="font-semibold">· {r.action_label}</span>}
                                {r.created_at && <span dir="ltr" className="ltr:ml-auto rtl:mr-auto">{formatVisitDate(r.created_at)}</span>}
                            </div>
                            {r.text && <div className="whitespace-pre-line break-words">{r.text}</div>}
                            {(r.files || []).map((f) => (
                                <div key={f.url}><a href={f.url} target="_blank" rel="noopener" className="text-[#006bb4] hover:underline break-all">{f.name}</a></div>
                            ))}
                        </li>
                    ))}
                </ul>
            )}

            {/* Actions — only what Magento allows */}
            {(review?.can_decide || review?.can_remark) && (
                <div className="border border-[#e3e3e3] px-4 py-4">
                    <label htmlFor="ksv-review-text" className="block font-semibold mb-1.5 text-[14px] text-[#333]">
                        {review.can_decide
                            ? tr("Remark (required to reject)", "ملاحظة (مطلوبة عند الرفض)")
                            : tr("Remark", "ملاحظة")}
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
            {review && !review.can_decide && !review.can_remark && review.status !== "pending" && (
                <p className="text-[13px] text-[#666]">{tr("This visit has been decided; remarks are closed.", "تم البت في هذه الزيارة؛ الملاحظات مغلقة.")}</p>
            )}
        </div>
    );
}
