"use client";

// Quote Details — Magento's own address /kleverquote/quote/view/id/<id> (Klever_Quotation).
// Header strip, remarks (add + history), shipping address, shipping / payment / PO cards once an order
// exists, the items table with the approved figures, totals. Buttons follow `permissions`.
import { useEffect, useRef, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { useSession } from "next-auth/react";
import useSWR from "swr";
import { toast } from "react-hot-toast";
import { Paperclip, X } from "lucide-react";
import Sidebar from "@/components/Sidebar";
import Price from "@/app/components/Price";
import { QuoteViewSkeleton } from "@/components/skeletons";
import { QuoteStatusBadge } from "@/components/quote/QuoteUi";
import { quoteCall, type QuoteMessage } from "@/hooks/useQuote";
import { useTranslation } from "@/hooks/useTranslation";
import { useLoadingOverlay } from "@/contexts/LoadingOverlayContext";
import { useLocalePath } from "@/hooks/useLocalePath";
import { redirectToLogin } from "@/utils/helpers";
import ConfirmDialog from "@/components/quote/ConfirmDialog";

type FileRef = { name: string; url: string };
type Remark = { role: string; name: string; text: string; date: string; files?: FileRef[] };
type Item = { item_id: number; sku: string; name: string; qty: number; unit_price: number; quote_price: number; final_qty?: number | null; final_price?: number | null; row_total: number; status: string; status_label: string };
type Quote = {
    quote_id: number; quote_number: string; status: string; status_label: string; created_at?: string;
    order_number?: string | null; order_id?: number | null; shipping_address_lines?: string[];
    shipping_label?: string; payment_label?: string; po_number?: string | null;
    totals: { sub_total: number; vat_amount: number; grand_total: number; shipping_amount?: number };
    items: Item[]; pm_items?: Item[]; remarks: Remark[];
    credit?: { has_limit: boolean; total: number; used: number; available: number; above_limit?: boolean } | null;
    permissions: { can_convert: boolean; can_add_remark: boolean; show_remarks: boolean; is_product_manager?: boolean; can_update_item_status?: boolean; can_proforma?: boolean; can_download_invoice?: boolean };
    po_files?: FileRef[]; payment_files?: FileRef[];
};

// Website limits for remark files.
const MAX_FILES = 5;
const MAX_BYTES = 5 * 1024 * 1024;
const EXT = ["pdf", "jpg", "jpeg", "png", "gif", "doc", "docx", "xls", "xlsx", "csv", "txt", "msg", "eml"];

const toBase64 = (f: File) => new Promise<string>((res, rej) => {
    const r = new FileReader();
    r.onload = () => res(String(r.result).split(",")[1] || "");
    r.onerror = () => rej(r.error);
    r.readAsDataURL(f);
});

export default function QuoteViewPage() {
    const { t, isRtl } = useTranslation() as any;
    const params = useParams<{ id: string }>();
    const id = Number(params?.id);
    const router = useRouter();
    const lp = useLocalePath();
    const { status } = useSession();
    useEffect(() => { if (status === "unauthenticated") redirectToLogin(router); }, [status, router]);

    const { data: q, error, isLoading, mutate } = useSWR<Quote>(
        status === "authenticated" && id ? ["quote:view", id] : null,
        () => quoteCall<Quote>("view", { quote_id: id }),
        { revalidateOnFocus: false },
    );

    const [text, setText] = useState("");
    const [files, setFiles] = useState<File[]>([]);
    const [busy, setBusy] = useState(false);
    const fileInput = useRef<HTMLInputElement>(null);
    const [confirmConvert, setConfirmConvert] = useState(false);
    // Message left by the Quote to Order page after placing the order — shown once, at the top.
    const [flash, setFlash] = useState("");
    useEffect(() => {
        try {
            const m = sessionStorage.getItem("quote:flash");
            if (m) { setFlash(m); sessionStorage.removeItem("quote:flash"); }
        } catch { /* private mode */ }
    }, []);
    const { showLoading, hideLoading } = useLoadingOverlay();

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

    // Product Manager: approval qty / price typed per pending line.
    const [apQty, setApQty] = useState<Record<number, string>>({});
    const [apPrice, setApPrice] = useState<Record<number, string>>({});
    const isLocked = (i: Item) => /approved|rejected/i.test(i.status);

    // Proforma Invoice (Al-Talayi) / Quotation Invoice (Roya): the PDF comes as base64 and is saved as a file.
    const downloadPdf = async (type: "PROFORMA" | "INVOICE") => {
        if (busy) return;
        setBusy(true);
        showLoading(t("quote.preparingPdf"));
        try {
            const r = await quoteCall<{ file_name: string; mime_type: string; base64_content: string }>("pdf", { quote_id: id, type });
            if (!r?.base64_content) throw new Error(t("quote.failed"));
            const bytes = Uint8Array.from(atob(r.base64_content), (c) => c.charCodeAt(0));
            const url = URL.createObjectURL(new Blob([bytes], { type: r.mime_type || "application/pdf" }));
            const a = document.createElement("a");
            a.href = url; a.download = r.file_name || "quote.pdf";
            document.body.appendChild(a); a.click(); a.remove();
            setTimeout(() => URL.revokeObjectURL(url), 10_000);
        } catch (e: any) {
            toast.error(e?.message || t("quote.failed"));
        } finally {
            setBusy(false);
            hideLoading();
        }
    };

    const decide = async (decision: "APPROVE" | "REJECT") => {
        if (busy || !q) return;
        if (decision === "REJECT" && !text.trim()) { toast.error(t("quote.rejectRemarkRequired")); return; }
        const pending = (q.pm_items ?? q.items).filter((i) => !isLocked(i));
        setBusy(true);
        showLoading(t(decision === "APPROVE" ? "quote.approving" : "quote.rejecting"));
        try {
            const payload = await Promise.all(files.map(async (f) => ({ name: f.name, base64_content: await toBase64(f) })));
            const r = await quoteCall<{ success: boolean; messages?: QuoteMessage[] }>("update-item-status", {
                quote_id: id, decision, remarks: text.trim(), files: payload,
                // Magento only decides the lines it is given: Reject needs the pending lines too (without them: "0 item(s) rejected").
                items: decision === "APPROVE"
                    ? pending.map((i) => ({ item_id: i.item_id, final_qty: Number(apQty[i.item_id] ?? i.qty), final_price: Number(apPrice[i.item_id] ?? i.quote_price) }))
                    : pending.map((i) => ({ item_id: i.item_id, final_qty: Number(i.qty) })),
            });
            const msgs = r?.messages ?? [];
            if (r?.success) {
                toast.success(msgs.find((m) => m.type === "success")?.text || t("quote.updated"));
                setText(""); setFiles([]); setApQty({}); setApPrice({});
                await mutate();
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

    const addRemark = async () => {
        if (busy || (!text.trim() && files.length === 0)) return;
        setBusy(true);
        showLoading(t("quote.addingRemark"));
        try {
            const payload = await Promise.all(files.map(async (f) => ({ name: f.name, base64_content: await toBase64(f) })));
            const r = await quoteCall<{ success: boolean; messages?: QuoteMessage[]; quotation?: { remarks: Remark[] } }>("add-remark", { quote_id: id, text: text.trim(), files: payload });
            const msgs = r?.messages ?? [];
            if (r?.success) {
                toast.success(msgs.find((m) => m.type === "success")?.text || t("quote.remarkAdded"));
                setText(""); setFiles([]);
                if (r.quotation) await mutate({ ...(q as Quote), remarks: r.quotation.remarks }, { revalidate: false });
                else await mutate();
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

    const th = "px-2 xl:px-3 py-3 md:py-4 tracking-wider whitespace-nowrap";
    const td = "px-2 xl:px-3 py-3 md:py-5";
    const stripTitle = "py-3 md:py-4 text-body-sm font-black uppercase tracking-widest border-b-2 border-brand-yellow -mb-px text-black";
    const btnYellow = "bg-brand-yellow hover:bg-brand-yellow-dark text-on-brand font-black py-2.5 px-6 md:px-8 rounded-sm text-label uppercase tracking-widest transition-all shadow-sm active:scale-95 border border-brand-yellow-dark";
    const when = (d?: string) => (d ? new Date(d.replace(" ", "T")).toLocaleString(isRtl ? "ar" : "en-US", { dateStyle: "medium", timeStyle: "medium" }) : "");
    const sumRow = "flex justify-between items-center text-body";
    const sumLabel = "text-black-400 font-bold uppercase tracking-widest flex-1 text-end me-10";
    const sumVal = "font-black text-black w-[110px] text-end";
    const infoBox = (title: string, children: React.ReactNode) => (
        <div className="bg-white border border-gray-300">
            <div className="bg-[#f2f2f2] px-5 py-3"><h3 className="text-body font-bold text-black uppercase">{title}</h3></div>
            <div className="px-5 py-6 text-body text-black leading-snug min-h-[120px]">{children}</div>
        </div>
    );

    let body: React.ReactNode;
    if (status === "loading" || (isLoading && !q)) {
        body = <QuoteViewSkeleton />;
    } else if (error || !q) {
        body = (
            <div className="bg-red-50 border border-red-100 text-red-700 p-6 rounded-md text-body-lg font-medium">
                {t("quote.notFound")}
                <div className="mt-4"><Link href={lp("/kleverquote/quote/history")} className={`${btnYellow} inline-block`}>{t("quote.backToQuotations")}</Link></div>
            </div>
        );
    } else {
        const hasOrder = !!q.order_number;
        const isPm = !!q.permissions.is_product_manager;
        const pmMode = isPm && !!q.permissions.can_update_item_status;
        const lines = isPm ? (q.pm_items ?? q.items) : q.items;
        const hasPending = lines.some((i) => !isLocked(i));
        const closed = !q.permissions.can_add_remark;
        const money = (n: number | null | undefined) => (n === null || n === undefined ? "—" : <Price amount={n} />);
        body = (
            <>
                {flash && (
                    <div className="bg-[#e7f6e7] border-l-4 border-[#2d8a2d] text-[#1b5e20] p-4 mb-8 flex items-center gap-3 shadow-sm" role="alert">
                        <span className="text-[#2d8a2d] font-bold text-lg">✔</span>
                        <p className="text-body-lg font-medium tracking-tight flex-1">{flash}</p>
                        <button type="button" onClick={() => setFlash("")} aria-label={t("common.close")} className="text-[#1b5e20] hover:opacity-70 cursor-pointer"><X size={16} /></button>
                    </div>
                )}
                {/* Header */}
                <div className="flex flex-col mb-8">
                    <div className="flex flex-wrap items-center gap-3 md:gap-8">
                        <h1 className="text-h3 md:text-[26px] font-bold text-black uppercase tracking-tight leading-tight" dir="ltr">
                            {t("quote.quoteNo")} {q.quote_number}
                        </h1>
                        <QuoteStatusBadge status={q.status} label={q.status_label} large />
                    </div>
                    <div className="text-black text-body mt-1 flex flex-wrap items-center gap-x-6 gap-y-1">
                        <span><span>{t("quote.date")}: </span><span dir="ltr">{q.created_at}</span></span>
                        {hasOrder && (
                            <span>
                                <span>{t("quote.orderNo")}: </span>
                                {q.order_id
                                    ? <Link href={lp(`/sales/order/view/order_id/${q.order_id}`)} className="font-bold underline underline-offset-2 hover:text-brand-yellow transition-colors" dir="ltr">{q.order_number}</Link>
                                    : <b dir="ltr">{q.order_number}</b>}
                            </span>
                        )}
                    </div>
                </div>

                {/* Remarks */}
                {(q.permissions.can_add_remark || (q.permissions.show_remarks && q.remarks.length > 0)) && (
                    <div className="bg-white rounded-md border border-subtle overflow-hidden mb-10 shadow-sm">
                        <div className="border-b border-subtle px-3 md:px-6 bg-gray-50 flex">
                            <div className={stripTitle}>{pmMode ? t("quote.pmApproval") : t("quote.remarks")}</div>
                        </div>
                        <div className="p-4 md:p-6">
                            {q.permissions.can_add_remark ? (
                                <div className="space-y-4">
                                    <textarea
                                        value={text}
                                        onChange={(e) => setText(e.target.value)}
                                        rows={3}
                                        placeholder={pmMode ? t("quote.remarkRequiredWhenRejecting") : t("quote.remarkPlaceholder")}
                                        className="w-full px-4 py-3 text-body text-black bg-white border border-gray-300 rounded-md focus:border-brand-yellow focus:outline-none transition-all resize-y placeholder:text-gray-400"
                                    />
                                    <div>
                                        <p className="text-body text-black"><b>{t("quote.attachments")}</b> <span className="text-gray-500 text-label">{t("quote.attachmentsHint")}</span></p>
                                        <div className="mt-2 flex flex-wrap items-center gap-3">
                                            <input ref={fileInput} type="file" multiple hidden accept={EXT.map((e) => "." + e).join(",")} onChange={(e) => pick(e.target.files)} />
                                            <button type="button" onClick={() => fileInput.current?.click()} className="inline-flex items-center justify-center gap-2 h-[32px] w-[140px] bg-black hover:bg-brand-yellow text-white hover:text-on-brand text-label font-black uppercase tracking-widest transition-all rounded-sm shadow-sm active:scale-95 cursor-pointer"><Paperclip size={14} />{t("quote.chooseFiles")}</button>
                                            {files.length === 0 && <span className="text-label text-gray-500">{t("quote.noFileChosen")}</span>}
                                        </div>
                                        {files.length > 0 && (
                                            <ul className="mt-2 flex flex-wrap gap-2">
                                                {files.map((f, i) => (
                                                    <li key={`${f.name}-${i}`} className="inline-flex items-center gap-2 px-2.5 py-1 bg-gray-50 border border-gray-200 rounded-sm text-label text-black">
                                                        <span dir="ltr">{f.name}</span>
                                                        <button type="button" aria-label={t("quote.remove")} onClick={() => setFiles(files.filter((_, k) => k !== i))} className="text-gray-400 hover:text-red-600 cursor-pointer"><X size={12} strokeWidth={3} /></button>
                                                    </li>
                                                ))}
                                            </ul>
                                        )}
                                        <p className="mt-2 text-label text-gray-500">{t("quote.allowedFiles")}: {EXT.join(", ")}.</p>
                                    </div>
                                    {pmMode ? (
                                        <div className="flex flex-wrap gap-3">
                                            {hasPending && <button onClick={() => decide("APPROVE")} disabled={busy} className="h-[42px] min-w-[140px] px-6 bg-green-700 hover:bg-black text-white font-black rounded-sm text-label uppercase tracking-widest transition-all shadow-sm active:scale-95 cursor-pointer disabled:opacity-60">{t("quote.approve")}</button>}
                                            {hasPending && <button onClick={() => decide("REJECT")} disabled={busy} className="h-[42px] min-w-[140px] px-6 bg-red-700 hover:bg-black text-white font-black rounded-sm text-label uppercase tracking-widest transition-all shadow-sm active:scale-95 cursor-pointer disabled:opacity-60">{t("quote.reject")}</button>}
                                            <button onClick={addRemark} disabled={busy || (!text.trim() && files.length === 0)} className="h-[42px] min-w-[140px] px-6 bg-white hover:bg-black text-black hover:text-white border border-black font-black rounded-sm text-label uppercase tracking-widest transition-all shadow-sm active:scale-95 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed">{t("quote.addRemarks")}</button>
                                        </div>
                                    ) : (<button onClick={addRemark} disabled={busy || (!text.trim() && files.length === 0)} className={`${btnYellow} h-[42px] w-[190px] !py-0 !px-0 inline-flex items-center justify-center cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${busy ? "!opacity-100 !cursor-wait" : ""}`}>{busy ? (<><span className="w-3.5 h-3.5 mr-2 rounded-full border-2 border-black/30 border-t-black animate-spin" aria-hidden="true" />{t("quote.addingRemark")}</>) : t("quote.addRemarks")}</button>)}
                                </div>
                            ) : (
                                <p className="text-body italic text-gray-500">{t("quote.remarksClosed")}</p>
                            )}

                            {q.permissions.show_remarks && q.remarks.length > 0 && (
                                <div className="mt-6 pt-5 border-t border-subtle">
                                    <h3 className="text-xs font-black text-black uppercase tracking-widest mb-4">{t("quote.remarksHistory")}</h3>
                                    <ul className="space-y-3">
                                        {q.remarks.map((r, i) => (
                                            <li key={i} className="border border-subtle rounded-md p-4 text-body text-black">
                                                <div className="flex flex-wrap items-center gap-2">
                                                    <b>{r.name}</b>
                                                    {r.role && <span className="px-2 py-0.5 border border-gray-300 rounded-sm bg-white text-caption font-medium uppercase tracking-wider">{r.role}</span>}
                                                    <span className="text-label text-gray-500">{when(r.date)}</span>
                                                </div>
                                                {r.text && <p className="mt-2 whitespace-pre-line">{r.text}</p>}
                                                {r.files && r.files.length > 0 && (
                                                    <ul className="mt-2 flex flex-wrap gap-3">
                                                        {r.files.map((f) => (
                                                            <li key={f.url}><a href={f.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-label font-bold text-black underline underline-offset-2 hover:text-brand-yellow transition-colors"><Paperclip size={12} />{f.name}</a></li>
                                                        ))}
                                                    </ul>
                                                )}
                                            </li>
                                        ))}
                                    </ul>
                                </div>
                            )}
                        </div>
                    </div>
                )}

                {/* Quote information (not on the Product Manager's view, as on Magento) */}
                {!isPm && <div className="mb-10">
                    <div className="border-b border-gray-300 pb-3 mb-6">
                        <h2 className="text-h3-sm md:text-subheading font-bold text-black uppercase">{t("quote.quoteInfo")}</h2>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-8">
                        {infoBox(t("quote.shippingAddress"), (
                            <div>{(q.shipping_address_lines ?? []).map((l, i) => <p key={i} dir="ltr" style={{ unicodeBidi: "isolate" }}>{l}</p>)}</div>
                        ))}
                        {q.shipping_label && infoBox(t("quote.shippingMethod"), <p>{q.shipping_label}</p>)}
                        {q.payment_label && infoBox(t("quote.paymentMethod"), <p>{q.payment_label}</p>)}
                        {(q.po_number || (q.po_files?.length ?? 0) > 0 || (q.payment_files?.length ?? 0) > 0) && infoBox(t("quote.customerPo"), (
                            <div className="space-y-1">
                                {q.po_number && <p>{t("quote.poNumber")}: <b dir="ltr">{q.po_number}</b></p>}
                                {[...(q.po_files ?? []), ...(q.payment_files ?? [])].map((f) => (
                                    <a key={f.url} href={f.url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-label font-bold text-black underline underline-offset-2 hover:text-brand-yellow transition-colors"><Paperclip size={12} />{f.name}</a>
                                ))}
                            </div>
                        ))}
                    </div>
                </div>}

                {/* Items */}
                <div className="bg-white rounded-md border border-subtle overflow-hidden mb-10 shadow-sm">
                    <div className="border-b border-subtle px-3 md:px-6 bg-gray-50 flex">
                        <div className={stripTitle}>{t("quote.itemsQuoted")}</div>
                    </div>
                    {isPm && <p className="px-4 md:px-6 pt-4 text-body text-black">{t("quote.pmNote")}</p>}
                    <div className="hidden 2xl:block overflow-x-auto">
                        <table className="w-full text-left min-w-[1000px]">
                            <thead className="bg-gray-50/50 text-body-sm font-black text-black uppercase border-b border-subtle">
                                <tr>
                                    <th className={th}>{t("quote.product")}</th>
                                    <th className={`${th} text-center`}>{t("quote.sku")}</th>
                                    <th className={`${th} text-center`}>{t("quote.price")}</th>
                                    <th className={`${th} text-center`}>{t("quote.qty")}</th>
                                    <th className={`${th} text-center`}>{t("quote.quotePrice")}</th>
                                    <th className={`${th} text-center`}>{t("quote.approvalQty")}</th>
                                    <th className={`${th} text-center`}>{t("quote.approvalPrice")}</th>
                                    <th className={`${th} text-center`}>{t("quote.colStatus")}</th>
                                    <th className={`${th} text-end`}>{t("quote.rowTotal")}</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-subtle">
                                {lines.map((i, idx) => (
                                    <tr key={i.item_id} className={`text-body-lg hover:bg-brand-yellow/5 transition-colors ${idx % 2 !== 0 ? "bg-gray-50" : "bg-white"}`}>
                                        <td className={`${td} text-black font-bold`}>{i.name}</td>
                                        <td className={`${td} text-black font-bold text-center whitespace-nowrap`} dir="ltr">{i.sku}</td>
                                        <td className={`${td} text-black font-bold text-center whitespace-nowrap`}>{money(i.unit_price)}</td>
                                        <td className={`${td} text-black font-bold text-center`}>{i.qty}</td>
                                        <td className={`${td} text-black font-bold text-center whitespace-nowrap`}>{money(i.quote_price)}</td>
                                        <td className={`${td} text-black font-bold text-center`}>{pmMode && !isLocked(i)
                                            ? <input inputMode="numeric" value={apQty[i.item_id] ?? String(i.qty)} onChange={(e) => setApQty({ ...apQty, [i.item_id]: e.target.value.replace(/\D/g, "") })} className="w-16 h-8 border border-gray-300 rounded-sm text-center text-body font-bold focus:outline-none focus:border-brand-yellow" />
                                            : (i.final_qty ?? "—")}</td>
                                        <td className={`${td} text-black font-bold text-center whitespace-nowrap`}>{pmMode && !isLocked(i)
                                            ? <input inputMode="decimal" value={apPrice[i.item_id] ?? Number(i.quote_price).toFixed(2)} onChange={(e) => setApPrice({ ...apPrice, [i.item_id]: e.target.value.replace(/[^\d.]/g, "") })} className="w-24 h-8 border border-gray-300 rounded-sm text-center text-body font-bold focus:outline-none focus:border-brand-yellow" />
                                            : money(i.final_price)}</td>
                                        <td className={`${td} text-black font-bold text-center whitespace-nowrap`}>{i.status_label}</td>
                                        <td className={`${td} text-end font-black text-black whitespace-nowrap`}>{money(i.row_total)}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                    <div className="2xl:hidden divide-y divide-subtle">
                        {lines.map((i, idx) => (
                            <div key={i.item_id} className={`p-4 text-body ${idx % 2 !== 0 ? "bg-gray-50" : "bg-white"}`}>
                                <p className="text-black font-black text-sm mb-2">{i.name}</p>
                                <p className="text-gray-400 font-bold uppercase tracking-widest text-caption mb-3" dir="ltr">{t("quote.sku")}: {i.sku}</p>
                                {([
                                    [t("quote.price"), money(i.unit_price)], [t("quote.qty"), i.qty], [t("quote.quotePrice"), money(i.quote_price)],
                                    [t("quote.approvalQty"), i.final_qty ?? "—"], [t("quote.approvalPrice"), money(i.final_price)], [t("quote.colStatus"), i.status_label],
                                ] as [string, React.ReactNode][]).map(([k, v]) => (
                                    <div key={k} className="flex justify-between items-center mb-1">
                                        <span className="text-gray-500 font-bold uppercase tracking-widest">{k}</span>
                                        <span className="text-black font-bold">{v}</span>
                                    </div>
                                ))}
                                <div className="flex justify-between items-center pt-2 border-t border-gray-100">
                                    <span className="text-black font-black uppercase tracking-widest">{t("quote.rowTotal")}</span>
                                    <span className="text-black font-black">{money(i.row_total)}</span>
                                </div>
                            </div>
                        ))}
                    </div>

                    <div className="flex justify-end p-4 lg:p-8 bg-gray-50/30 border-t border-subtle">
                        <div className="w-full max-w-none lg:max-w-[340px] space-y-3">
                            <div className={sumRow}><span className={sumLabel}>{t("quote.itemsTotal")}</span><span className={sumVal}>{money(q.totals.sub_total)}</span></div>
                            <div className={sumRow}><span className={sumLabel}>{t("quote.vat")}</span><span className={sumVal}>{money(q.totals.vat_amount)}</span></div>
                            {hasOrder && (
                                <div className={sumRow}><span className={sumLabel}>{t("quote.shipping")}{q.shipping_label ? ` (${q.shipping_label})` : ""}</span><span className={sumVal}>{money(q.totals.shipping_amount ?? 0)}</span></div>
                            )}
                            <div className="flex justify-between items-center text-black pt-4 border-t border-gray-200">
                                <span className="font-black uppercase tracking-tighter flex-1 text-end me-10 text-body-xl">{t("quote.grandTotal")}</span>
                                <span className="font-black w-[110px] text-end text-body-xl">{money(q.totals.grand_total)}</span>
                            </div>
                        </div>
                    </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3">
                    <Link href={lp("/kleverquote/quote/history")} className="inline-block bg-black hover:bg-brand-yellow text-white hover:text-on-brand font-black py-2.5 px-6 md:px-8 rounded-sm text-label uppercase tracking-widest transition-all shadow-sm active:scale-95 border border-black hover:border-brand-yellow-dark">{t("quote.backToQuotations")}</Link>
                    <div className="flex flex-wrap items-center gap-3">
                    {(q.permissions.can_proforma || q.permissions.can_download_invoice) && (
                        <button
                            onClick={() => downloadPdf(q.permissions.can_proforma ? "PROFORMA" : "INVOICE")}
                            disabled={busy}
                            className="bg-brand-yellow hover:bg-black text-on-brand hover:text-white font-black py-2.5 px-6 md:px-8 rounded-sm text-label uppercase tracking-widest transition-all shadow-sm active:scale-95 border border-brand-yellow-dark hover:border-black cursor-pointer disabled:opacity-60"
                        >
                            {q.permissions.can_proforma ? t("quote.proformaInvoice") : t("quote.quotationInvoice")}
                        </button>
                    )}
                        {q.permissions.can_convert && (
                            <button
                                onClick={() => setConfirmConvert(true)}
                                className="bg-brand-yellow hover:bg-black text-on-brand hover:text-white font-black py-2.5 px-6 md:px-8 rounded-sm text-label uppercase tracking-widest transition-all shadow-sm active:scale-95 border border-brand-yellow-dark hover:border-black cursor-pointer"
                            >
                                {t("quote.convertToOrder")}
                            </button>
                        )}
                    </div>
                </div>
                {q.permissions.can_convert && q.credit?.has_limit && (
                    <p className="mt-4 text-body text-black flex flex-wrap items-center gap-x-3 gap-y-1">
                        <span>{t("quote.totalCreditLimit")}: <b><Price amount={q.credit.total} /></b></span>
                        <span className="text-gray-400">|</span>
                        <span>{t("quote.usedCreditLimit")}: <b><Price amount={q.credit.used} /></b></span>
                        <span className="text-gray-400">|</span>
                        <span>{t("quote.availableCredit")}: <b className="text-green-700"><Price amount={q.credit.available} /></b></span>
                    </p>
                )}
            </>
        );
    }

    return (
        <div className="min-h-screen flex flex-col w-full bg-surface font-rubik" dir={isRtl ? "rtl" : "ltr"}>
            <div className="flex flex-col md:flex-row flex-1 w-full">
                <Sidebar />
                <main className="flex-1 w-full min-w-0 px-4 md:px-6 lg:px-8 py-4 md:py-6 lg:py-5 bg-white">
                    {body}
                    <ConfirmDialog
                        open={confirmConvert}
                        title={t("quote.confirmConvertTitle")}
                        message={t("quote.confirmConvert")}
                        okLabel={t("quote.convertToOrder")}
                        onOk={() => { setConfirmConvert(false); router.push(lp(`/kleverquote/quote/torder/id/${id}`)); }}
                        onCancel={() => setConfirmConvert(false)}
                    />
                </main>
            </div>
        </div>
    );
}
