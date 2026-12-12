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
import { useLocalePath } from "@/hooks/useLocalePath";
import { redirectToLogin } from "@/utils/helpers";

type FileRef = { name: string; url: string };
type Remark = { role: string; name: string; text: string; date: string; files?: FileRef[] };
type Item = { item_id: number; sku: string; name: string; qty: number; unit_price: number; quote_price: number; final_qty?: number | null; final_price?: number | null; row_total: number; status: string; status_label: string };
type Quote = {
    quote_id: number; quote_number: string; status: string; status_label: string; created_at?: string;
    order_number?: string | null; order_id?: number | null; shipping_address_lines?: string[];
    shipping_label?: string; payment_label?: string; po_number?: string | null;
    totals: { sub_total: number; vat_amount: number; grand_total: number; shipping_amount?: number };
    items: Item[]; remarks: Remark[];
    permissions: { can_convert: boolean; can_add_remark: boolean; show_remarks: boolean };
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

    const addRemark = async () => {
        if (busy || (!text.trim() && files.length === 0)) return;
        setBusy(true);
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
        }
    };

    const card = "bg-white border border-[#ddd] rounded-sm";
    const cardTitle = "text-body font-black text-black uppercase tracking-wide pb-3 mb-3 border-b border-[#eee]";
    const th = "px-3 py-3 text-label font-black text-black uppercase tracking-wide";
    const when = (d?: string) => (d ? new Date(d.replace(" ", "T")).toLocaleString(isRtl ? "ar" : "en-US", { dateStyle: "medium", timeStyle: "medium" }) : "");

    let body: React.ReactNode;
    if (status === "loading" || (isLoading && !q)) {
        body = <QuoteViewSkeleton />;
    } else if (error || !q) {
        body = (
            <div className="bg-red-50 border border-red-100 text-red-700 p-6 rounded-md text-body-lg font-medium">
                {t("quote.notFound")}
                <div className="mt-4"><Link href={lp("/kleverquote/quote/history")} className="underline font-bold">{t("quote.backToQuotations")}</Link></div>
            </div>
        );
    } else {
        const hasOrder = !!q.order_number;
        const closed = !q.permissions.can_add_remark;
        const sym = (n: number | null | undefined) => (n === null || n === undefined ? "—" : <Price amount={n} />);
        body = (
            <div className="space-y-5">
                {/* Header strip */}
                <div className={`${card} bg-[#f5f5f5] px-4 py-3 flex flex-wrap items-center gap-x-6 gap-y-2 text-body text-black`}>
                    <span>{t("quote.quoteNo")} <b dir="ltr">{q.quote_number}</b></span>
                    <span>{t("quote.date")} <b dir="ltr">{q.created_at}</b></span>
                    <span className="flex items-center gap-2">{t("quote.colStatus")} <QuoteStatusBadge status={q.status} label={q.status_label} large /></span>
                    {hasOrder && (
                        q.order_id
                            ? <Link href={lp(`/sales/order/view/order_id/${q.order_id}`)} className="font-bold text-green-700 underline" dir="ltr">#{q.order_number}</Link>
                            : <b dir="ltr">#{q.order_number}</b>
                    )}
                </div>

                {/* Remarks */}
                {(q.permissions.can_add_remark || (q.permissions.show_remarks && q.remarks.length > 0) || closed) && (
                    <div className={`${card} border-l-4 border-l-brand-yellow p-5`}>
                        <h2 className={cardTitle}>{t("quote.remarks")}</h2>
                        {q.permissions.can_add_remark ? (
                            <div className="space-y-3">
                                <textarea
                                    value={text}
                                    onChange={(e) => setText(e.target.value)}
                                    rows={3}
                                    placeholder={t("quote.remarkPlaceholder")}
                                    className="w-full px-4 py-3 text-body text-black bg-white border border-gray-300 rounded-sm focus:border-black focus:outline-none transition-all resize-y"
                                />
                                <div>
                                    <p className="text-body text-black"><b>{t("quote.attachments")}</b> <span className="text-gray-500 text-label">{t("quote.attachmentsHint")}</span></p>
                                    <div className="mt-2 flex flex-wrap items-center gap-3">
                                        <input ref={fileInput} type="file" multiple hidden accept={EXT.map((e) => "." + e).join(",")} onChange={(e) => pick(e.target.files)} />
                                        <button type="button" onClick={() => fileInput.current?.click()} className="inline-flex items-center gap-2 px-4 py-2 bg-white border border-gray-300 text-black text-label font-bold uppercase tracking-wider rounded-sm hover:border-black transition-all cursor-pointer active:scale-95"><Paperclip size={14} />{t("quote.chooseFiles")}</button>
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
                                <button onClick={addRemark} disabled={busy || (!text.trim() && files.length === 0)} className="px-6 py-3 bg-brand-yellow text-black text-xs font-bold uppercase tracking-[0.2em] hover:bg-black hover:text-white transition-all rounded-sm active:scale-95 shadow-md shadow-black/5 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed">{t("quote.addRemarks")}</button>
                            </div>
                        ) : (
                            <p className="text-body italic text-gray-500">{t("quote.remarksClosed")}</p>
                        )}

                        {q.permissions.show_remarks && q.remarks.length > 0 && (
                            <div className="mt-5 pt-4 border-t border-[#eee]">
                                <h3 className="text-body font-black text-black mb-3">{t("quote.remarksHistory")}</h3>
                                <ul className="space-y-4">
                                    {q.remarks.map((r, i) => (
                                        <li key={i} className="text-body text-black">
                                            <div className="flex flex-wrap items-center gap-2">
                                                <b>{r.name}</b>
                                                {r.role && <span className="px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 text-caption font-bold">{r.role}</span>}
                                                <span className="text-label text-gray-500">{when(r.date)}</span>
                                            </div>
                                            {r.text && <p className="mt-1 whitespace-pre-line">{r.text}</p>}
                                            {r.files && r.files.length > 0 && (
                                                <ul className="mt-1 flex flex-wrap gap-3">
                                                    {r.files.map((f) => (
                                                        <li key={f.url}><a href={f.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-label font-bold text-blue-700 underline"><Paperclip size={12} />{f.name}</a></li>
                                                    ))}
                                                </ul>
                                            )}
                                        </li>
                                    ))}
                                </ul>
                            </div>
                        )}
                    </div>
                )}

                {/* Address (+ shipping / payment / PO once an order exists) */}
                <div className={`grid gap-4 ${hasOrder ? "grid-cols-1 md:grid-cols-2 xl:grid-cols-4" : "grid-cols-1"}`}>
                    <div className={`${card} p-5`}>
                        <h2 className={cardTitle}>{t("quote.shippingAddress")}</h2>
                        <div className="text-body font-bold text-black space-y-0.5">
                            {(q.shipping_address_lines ?? []).map((l, i) => <div key={i}>{l}</div>)}
                        </div>
                    </div>
                    {hasOrder && (
                        <>
                            <div className={`${card} p-5`}>
                                <h2 className={cardTitle}>{t("quote.shipping")}</h2>
                                <p className="text-body text-black">{t("quote.method")}: <b>{q.shipping_label || "—"}</b></p>
                            </div>
                            <div className={`${card} p-5`}>
                                <h2 className={cardTitle}>{t("quote.payment")}</h2>
                                <p className="text-body text-black">{t("quote.method")}: <b>{q.payment_label || "—"}</b></p>
                            </div>
                            <div className={`${card} p-5`}>
                                <h2 className={cardTitle}>{t("quote.customerPo")}</h2>
                                <p className="text-body text-black">{t("quote.poNumber")}: <b dir="ltr">{q.po_number || "—"}</b></p>
                                {[...(q.po_files ?? []), ...(q.payment_files ?? [])].map((f) => (
                                    <a key={f.url} href={f.url} target="_blank" rel="noopener noreferrer" className="mt-1 flex items-center gap-1 text-label font-bold text-blue-700 underline"><Paperclip size={12} />{f.name}</a>
                                ))}
                            </div>
                        </>
                    )}
                </div>

                {/* Items */}
                <div className={`${card} overflow-x-auto`}>
                    <table className="w-full min-w-[860px] text-body text-black">
                        <thead>
                            <tr className="bg-gray-50/80 border-b border-[#ddd]">
                                <th className={`${th} ltr:text-left rtl:text-right`}>{t("quote.product")}</th>
                                <th className={`${th} ltr:text-left rtl:text-right`}>{t("quote.sku")}</th>
                                <th className={`${th} text-center`}>{t("quote.price")}</th>
                                <th className={`${th} text-center`}>{t("quote.qty")}</th>
                                <th className={`${th} text-center`}>{t("quote.quotePrice")}</th>
                                <th className={`${th} text-center`}>{t("quote.approvalQty")}</th>
                                <th className={`${th} text-center`}>{t("quote.approvalPrice")}</th>
                                <th className={`${th} ltr:text-left rtl:text-right`}>{t("quote.colStatus")}</th>
                                <th className={`${th} ltr:text-right rtl:text-left`}>{t("quote.rowTotal")}</th>
                            </tr>
                        </thead>
                        <tbody>
                            {q.items.map((i) => (
                                <tr key={i.item_id} className="border-t border-[#eee]">
                                    <td className="px-3 py-3">{i.name}</td>
                                    <td className="px-3 py-3" dir="ltr">{i.sku}</td>
                                    <td className="px-3 py-3 text-center whitespace-nowrap">{sym(i.unit_price)}</td>
                                    <td className="px-3 py-3 text-center">{i.qty}</td>
                                    <td className="px-3 py-3 text-center whitespace-nowrap">{sym(i.quote_price)}</td>
                                    <td className="px-3 py-3 text-center">{i.final_qty ?? "—"}</td>
                                    <td className="px-3 py-3 text-center whitespace-nowrap">{sym(i.final_price)}</td>
                                    <td className="px-3 py-3">{i.status_label}</td>
                                    <td className="px-3 py-3 ltr:text-right rtl:text-left font-semibold whitespace-nowrap">{sym(i.row_total)}</td>
                                </tr>
                            ))}
                        </tbody>
                        <tfoot className="bg-[#f5f5f5] text-body">
                            <tr className="border-t border-[#ddd]"><td colSpan={8} className="px-3 py-2 ltr:text-right rtl:text-left">{t("quote.itemsTotal")}</td><td className="px-3 py-2 ltr:text-right rtl:text-left whitespace-nowrap"><Price amount={q.totals.sub_total} /></td></tr>
                            <tr className="border-t border-[#e5e5e5]"><td colSpan={8} className="px-3 py-2 ltr:text-right rtl:text-left">{t("quote.vat")}</td><td className="px-3 py-2 ltr:text-right rtl:text-left whitespace-nowrap"><Price amount={q.totals.vat_amount} /></td></tr>
                            {hasOrder && (
                                <tr className="border-t border-[#e5e5e5]"><td colSpan={8} className="px-3 py-2 ltr:text-right rtl:text-left">{t("quote.shipping")} ({q.shipping_label})</td><td className="px-3 py-2 ltr:text-right rtl:text-left whitespace-nowrap"><Price amount={q.totals.shipping_amount ?? 0} /></td></tr>
                            )}
                            <tr className="border-t border-[#e5e5e5] font-black"><td colSpan={8} className="px-3 py-3 ltr:text-right rtl:text-left">{t("quote.grandTotal")}</td><td className="px-3 py-3 ltr:text-right rtl:text-left whitespace-nowrap"><Price amount={q.totals.grand_total} /></td></tr>
                        </tfoot>
                    </table>
                </div>

                <div className="pt-4 border-t border-[#eee]">
                    <Link href={lp("/kleverquote/quote/history")} className="inline-block px-6 py-3 bg-black text-white text-xs font-bold uppercase tracking-[0.2em] hover:bg-brand-yellow hover:text-black transition-all rounded-sm active:scale-95 shadow-sm">{t("quote.backToQuotations")}</Link>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-white font-['Rubik'] pb-20" dir={isRtl ? "rtl" : "ltr"}>
            <div className="flex flex-1 min-h-0 w-full px-4 md:px-8 py-6 md:py-10">
                <div className="flex flex-1 flex-col lg:flex-row gap-6 md:gap-10 items-start w-full">
                    <Sidebar />
                    <main className="flex-1 w-full min-w-0">
                        <div className="flex items-center gap-4 mb-8">
                            <h1 className="text-xl font-bold text-black uppercase tracking-tight">{t("quote.quoteDetails")}</h1>
                            <div className="h-[2px] flex-1 bg-gradient-to-r from-yellow-400 to-transparent" />
                        </div>
                        {body}
                    </main>
                </div>
            </div>
        </div>
    );
}
