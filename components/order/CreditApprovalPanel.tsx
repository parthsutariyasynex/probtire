"use client";
import React, { useRef, useState } from "react";
import useSWR from "swr";
import { toast } from "react-hot-toast";
import { Paperclip, X } from "lucide-react";
import { useTranslation } from "@/hooks/useTranslation";
import { useLoadingOverlay } from "@/contexts/LoadingOverlayContext";
import ConfirmDialog from "@/components/quote/ConfirmDialog";
import Price from "@/app/components/Price";

const MAX_FILES = 5;
const MAX_BYTES = 5 * 1024 * 1024;
const EXT = ["pdf", "jpg", "jpeg", "png", "gif", "doc", "docx", "xls", "xlsx", "csv", "txt", "msg", "eml"];

const toBase64 = (f: File) => new Promise<string>((res, rej) => {
    const r = new FileReader();
    r.onload = () => res(String(r.result).split(",")[1] || "");
    r.onerror = () => rej(r.error);
    r.readAsDataURL(f);
});

type Credit = {
    order_id: number; increment_id: string; status_label: string; credit_status?: string; credit_status_label?: string;
    grand_total?: number; can_decide: boolean; can_add_remark: boolean;
    credit?: { has_limit: boolean; total: number; used: number; available: number; above_limit?: boolean; shortfall?: number } | null;
    remarks: { role?: string; name?: string; date?: string; text?: string; source?: string | null; files?: { name: string; url: string }[] }[];
};

async function creditCall<T = any>(op: string, body: Record<string, unknown>): Promise<T> {
    const res = await fetch(`/api/kleverapi/order-credit/${op}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    const json = await res.json().catch(() => null);
    if (!res.ok) throw new Error(json?.message || "Request failed");
    return json as T;
}

// Credit Manager's "Credit Approval" panel on the order page (as on Magento): status, credit, remarks, Approve / Reject.
export default function CreditApprovalPanel({ orderId }: { orderId: number }) {
    const { t } = useTranslation();
    const { showLoading, hideLoading } = useLoadingOverlay();
    const { data, mutate } = useSWR<Credit>(["order-credit", orderId], () => creditCall<Credit>("view", { order_id: orderId }), { revalidateOnFocus: false, shouldRetryOnError: false });
    const [text, setText] = useState("");
    const [files, setFiles] = useState<File[]>([]);
    const [busy, setBusy] = useState(false);
    const [confirm, setConfirm] = useState<"APPROVE" | "REJECT" | null>(null);
    const fileInput = useRef<HTMLInputElement>(null);

    if (!data) return null;

    const pick = (list: FileList | null) => {
        if (!list) return;
        const next = [...files];
        for (const f of Array.from(list)) {
            const ext = f.name.split(".").pop()?.toLowerCase() || "";
            if (!EXT.includes(ext)) { toast.error(`${f.name}: ${t("quote.fileType")}`); continue; }
            if (f.size > MAX_BYTES) { toast.error(`${f.name}: ${t("quote.fileSize")}`); continue; }
            if (next.length >= MAX_FILES) { toast.error(t("quote.fileCount")); break; }
            next.push(f);
        }
        setFiles(next);
        if (fileInput.current) fileInput.current.value = "";
    };

    const run = async (op: "decide" | "remark", extra: Record<string, unknown>, busyText: string) => {
        if (busy) return;
        setBusy(true);
        showLoading(busyText);
        try {
            const payload = await Promise.all(files.map(async (f) => ({ name: f.name, base64_content: await toBase64(f) })));
            const r = await creditCall<{ success: boolean; messages?: { type: string; text: string }[]; order_credit?: Credit }>(op, { order_id: orderId, files: payload, ...extra });
            const msgs = r?.messages ?? [];
            if (r?.success) {
                toast.success(msgs.find((m) => m.type === "success")?.text || t("quote.updated"));
                setText(""); setFiles([]);
                if (r.order_credit) await mutate(r.order_credit, { revalidate: false }); else await mutate();
            } else {
                toast.error(msgs.find((m) => m.type === "error")?.text || msgs[0]?.text || t("quote.failed"));
            }
        } catch (e: any) {
            toast.error(e?.message || t("quote.failed"));
        } finally {
            setBusy(false);
            hideLoading();
        }
    };

    const askDecision = (d: "APPROVE" | "REJECT") => {
        if (d === "REJECT" && !text.trim()) { toast.error(t("quote.rejectRemarkRequired")); return; }
        setConfirm(d);
    };

    const c = data.credit;
    const grand = Number(data.grand_total) || 0;
    const remaining = c ? c.available - grand : null;
    const btnBase = "h-[42px] min-w-[140px] px-6 text-white font-black rounded-sm text-label uppercase tracking-widest transition-all shadow-sm active:scale-95 cursor-pointer disabled:opacity-60";
    const statusLabel = data.credit_status_label || data.status_label;

    return (
        <section className="bg-white rounded-md border border-subtle border-s-4 border-s-brand-yellow shadow-sm p-4 md:p-6 mb-8 text-body text-black">
            <div className="flex flex-wrap items-center gap-3 mb-3">
                <h2 className="text-h3 md:text-[22px] font-bold">{t("creditApproval.title")}</h2>
                <span className="inline-flex items-center px-2.5 py-1 rounded-full bg-[#fdf2c8] text-[#8a6d1a] text-label font-bold">{statusLabel}</span>
            </div>

            {c?.has_limit && (
                <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-body text-black border-t border-subtle pt-4">
                    <span>{t("creditApproval.totalLimit")}: <b className="text-black"><Price amount={c.total} /></b></span><span className="text-gray-400">|</span>
                    <span>{t("creditApproval.used")}: <b className="text-black"><Price amount={c.used} /></b></span><span className="text-gray-400">|</span>
                    <span>{t("creditApproval.available")}: <b className="text-black"><Price amount={c.available} /></b></span><span className="text-gray-400">|</span>
                    <span>{t("creditApproval.grandTotal")}: <b className="text-black"><Price amount={grand} /></b></span>
                    {remaining !== null && <><span className="text-gray-400">|</span><span>{t("creditApproval.remaining")}: <b className="text-black"><Price amount={remaining} /></b></span></>}
                </p>
            )}

            {data.can_add_remark ? (
                <div className="mt-4 space-y-4">
                    <div>
                        <label className="block text-body font-bold mb-2">{t("quote.remarks")}</label>
                        <textarea value={text} onChange={(e) => setText(e.target.value)} rows={3} placeholder={t("quote.remarkRequiredWhenRejecting")}
                            className="w-full px-4 py-3 text-body text-black bg-white border border-gray-300 rounded-md focus:border-brand-yellow focus:outline-none transition-all resize-y placeholder:text-gray-400" />
                    </div>
                    <div>
                        <p className="text-body text-black"><b>{t("quote.attachments")}</b> <span className="text-gray-500 text-body-sm">{t("quote.attachmentsHint")}</span></p>
                        <div className="mt-2 flex flex-wrap items-center gap-3">
                            <input ref={fileInput} type="file" multiple hidden accept={EXT.map((e) => "." + e).join(",")} onChange={(e) => pick(e.target.files)} />
                            <button type="button" onClick={() => fileInput.current?.click()} className="inline-flex items-center justify-center gap-2 h-[32px] w-[140px] bg-black hover:bg-brand-yellow text-white hover:text-on-brand text-label font-black uppercase tracking-widest transition-all rounded-sm shadow-sm active:scale-95 cursor-pointer"><Paperclip size={14} />{t("quote.chooseFiles")}</button>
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
                        <p className="mt-2 text-body-sm text-gray-500">{t("quote.allowedFiles")}: {EXT.join(", ")}.</p>
                    </div>
                    <div className="flex flex-wrap gap-3">
                        {data.can_decide && <button onClick={() => askDecision("APPROVE")} disabled={busy} className={`${btnBase} bg-green-700 hover:bg-black`}>{t("quote.approve")}</button>}
                        {data.can_decide && <button onClick={() => askDecision("REJECT")} disabled={busy} className={`${btnBase} bg-red-700 hover:bg-black`}>{t("quote.reject")}</button>}
                        <button onClick={() => run("remark", { text: text.trim() }, t("quote.addingRemark"))} disabled={busy || (!text.trim() && files.length === 0)}
                            className="h-[42px] min-w-[140px] px-6 bg-white hover:bg-black text-black hover:text-white border border-black font-black rounded-sm text-label uppercase tracking-widest transition-all shadow-sm active:scale-95 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed">{t("quote.addRemarks")}</button>
                    </div>
                </div>
            ) : (
                <p className="mt-4 text-body italic text-gray-500">{t("creditApproval.closed")}</p>
            )}

            {data.remarks.length > 0 && (
                <div className="mt-6 pt-5 border-t border-subtle">
                    <h3 className="text-body-lg font-black uppercase tracking-widest mb-4">{t("quote.remarksHistory")}</h3>
                    <ul className="space-y-3">
                        {data.remarks.map((r, i) => (
                            <li key={i} className="border border-subtle rounded-md p-4 text-body-lg">
                                <div className="flex flex-wrap items-center gap-2">
                                    <b>{r.name || r.role}</b>
                                    {r.role && <span className="px-2 py-0.5 border border-gray-300 rounded-sm bg-white text-label font-medium uppercase tracking-wider">{r.role}</span>}
                                    <span className="text-body-sm text-gray-500" dir="ltr">{r.date}</span>
                                    {r.source && <span className="px-2 py-0.5 rounded-full bg-gray-100 text-label text-gray-600" dir="ltr">{t("creditApproval.quotation")} #{r.source}</span>}
                                </div>
                                {r.text && <p className="mt-1 whitespace-pre-line">{r.text}</p>}
                                {r.files && r.files.length > 0 && (
                                    <ul className="mt-1 space-y-0.5">
                                        {r.files.map((f, k) => (
                                            <li key={k}><a href={f.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-body-sm underline underline-offset-2 hover:text-brand-yellow-dark" dir="ltr"><Paperclip size={12} />{f.name}</a></li>
                                        ))}
                                    </ul>
                                )}
                            </li>
                        ))}
                    </ul>
                </div>
            )}

            <ConfirmDialog
                open={confirm !== null}
                title={t(confirm === "REJECT" ? "creditApproval.confirmRejectTitle" : "creditApproval.confirmApproveTitle")}
                message={(confirm === "REJECT" ? t("creditApproval.confirmReject") : t("creditApproval.confirmApprove")).replace("{order}", data.increment_id)}
                okLabel={confirm === "REJECT" ? t("quote.reject") : t("quote.approve")}
                busy={busy}
                onCancel={() => setConfirm(null)}
                onOk={() => { const d = confirm!; setConfirm(null); run("decide", { decision: d, comment: text.trim() }, t(d === "APPROVE" ? "quote.approving" : "quote.rejecting")); }}
            />
        </section>
    );
}
