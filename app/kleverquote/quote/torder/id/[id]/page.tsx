"use client";

// Convert Quotation to Order — Magento's own address /kleverquote/quote/torder/id/<id> (Klever_Quotation).
// Review the items, then PO number + files, shipping (delivery address or warehouse pickup), payment
// (+ commitment files) and an order comment, and place the order. The order then waits for the Credit Manager.
import { useEffect, useMemo, useRef, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { useSession } from "next-auth/react";
import useSWR, { mutate as globalMutate } from "swr";
import { toast } from "react-hot-toast";
import { Paperclip, X } from "lucide-react";
import Sidebar from "@/components/Sidebar";
import PortalDropdown from "@/components/PortalDropdown";
import Price from "@/app/components/Price";
import { QuoteViewSkeleton } from "@/components/skeletons";
import { quoteCall, refreshQuote, type QuoteMessage } from "@/hooks/useQuote";
import { useTranslation } from "@/hooks/useTranslation";
import { useLocalePath } from "@/hooks/useLocalePath";
import { useLoadingOverlay } from "@/contexts/LoadingOverlayContext";
import { redirectToLogin } from "@/utils/helpers";

type Item = { item_id: number; sku: string; name: string; qty: number; unit_price: number; quote_price: number; final_qty?: number | null; final_price?: number | null; row_total: number; status: string };
type Form = {
    selected_address_id: number | null; can_edit_addresses: boolean; pickup_stores_json: string;
    shipping_methods: { value: string; label: string }[];
    payment_methods: { value: string; label: string }[];
    addresses: { id: number; name: string; street: string; city: string; country: string; telephone: string }[];
    quotation: {
        quote_id: number; quote_number: string; status: string;
        totals: { sub_total: number; vat_amount: number; grand_total: number; shipping_amount?: number };
        items: Item[];
        credit?: { has_limit: boolean; total: number; used: number; available: number } | null;
    };
};
type Store = { name: string; address: string; city: string; email: string };
type Slot = { time: string; label: string; enabled: boolean };

const MAX_FILES = 5;
const MAX_BYTES = 5 * 1024 * 1024;
const EXT = ["jpg", "jpeg", "png", "zip", "rar", "doc", "docx", "pdf", "xls", "xlsx", "csv", "msg"];
const PICKUP = "storepickup_storepickup";

const toBase64 = (f: File) => new Promise<string>((res, rej) => {
    const r = new FileReader();
    r.onload = () => res(String(r.result).split(",")[1] || "");
    r.onerror = () => rej(r.error);
    r.readAsDataURL(f);
});

export default function QuoteToOrderPage() {
    const { t, isRtl } = useTranslation() as any;
    const params = useParams<{ id: string }>();
    const id = Number(params?.id);
    const router = useRouter();
    const lp = useLocalePath();
    const { status } = useSession();
    const { showLoading, hideLoading } = useLoadingOverlay();
    useEffect(() => { if (status === "unauthenticated") redirectToLogin(router); }, [status, router]);

    const { data: form, error, isLoading } = useSWR<Form>(
        status === "authenticated" && id ? ["quote:to-order", id] : null,
        () => quoteCall<Form>("to-order-form", { quote_id: id }),
        { revalidateOnFocus: false },
    );

    const [po, setPo] = useState("");
    const [poFiles, setPoFiles] = useState<File[]>([]);
    const [payFiles, setPayFiles] = useState<File[]>([]);
    const [shipping, setShipping] = useState("");
    const [address, setAddress] = useState("");
    const [payment, setPayment] = useState("");
    const [comment, setComment] = useState("");
    const [store, setStore] = useState("");
    const [pName, setPName] = useState("");
    const [pId, setPId] = useState("");
    const [pMobile, setPMobile] = useState("");
    const [pDate, setPDate] = useState("");
    const [pTime, setPTime] = useState("");
    const [slots, setSlots] = useState<Slot[]>([]);
    const [slotsBusy, setSlotsBusy] = useState(false);
    const [busy, setBusy] = useState(false);
    const poInput = useRef<HTMLInputElement>(null);
    const payInput = useRef<HTMLInputElement>(null);

    const stores: Record<string, Store> = useMemo(() => { try { return JSON.parse(form?.pickup_stores_json || "{}"); } catch { return {}; } }, [form?.pickup_stores_json]);

    // Defaults: the first payment method (Credit Account), the quote's default address.
    useEffect(() => {
        if (!form) return;
        if (!payment && form.payment_methods?.[0]) setPayment(form.payment_methods[0].value);
        if (!address && form.selected_address_id) setAddress(String(form.selected_address_id));
    }, [form]); // eslint-disable-line react-hooks/exhaustive-deps

    // Pickup times of the chosen warehouse + date (Magento's own slots).
    useEffect(() => {
        setPTime(""); setSlots([]);
        if (shipping !== PICKUP || !store || !pDate) return;
        let cancelled = false;
        setSlotsBusy(true);
        fetch(`/api/kleverapi/checkout/pickup-time-slots/${store}/${pDate}`)
            .then((r) => (r.ok ? r.json() : []))
            .then((d) => { if (!cancelled) setSlots(Array.isArray(d) ? d : []); })
            .catch(() => { if (!cancelled) setSlots([]); })
            .finally(() => { if (!cancelled) setSlotsBusy(false); });
        return () => { cancelled = true; };
    }, [shipping, store, pDate]);

    const addFiles = (list: FileList | null, current: File[], set: (f: File[]) => void, ref: React.RefObject<HTMLInputElement | null>) => {
        if (!list) return;
        const next = [...current];
        for (const f of Array.from(list)) {
            const ext = f.name.split(".").pop()?.toLowerCase() || "";
            if (!EXT.includes(ext)) { toast.error(`${f.name}: ${t("quote.fileType")}`); continue; }
            if (f.size > MAX_BYTES) { toast.error(`${f.name}: ${t("quote.fileSize")}`); continue; }
            if (next.length >= MAX_FILES) { toast.error(t("quote.fileCount")); break; }
            next.push(f);
        }
        set(next);
        if (ref.current) ref.current.value = "";
    };

    const place = async () => {
        if (busy || !form) return;
        if (!shipping) { toast.error(t("quote.selectShipping")); return; }
        if (shipping === PICKUP) {
            if (!store) { toast.error(t("quote.selectWarehouse")); return; }
            if (!pName.trim()) { toast.error(t("quote.enterPersonName")); return; }
            if (!pId.trim()) { toast.error(t("quote.enterPersonId")); return; }
            if (!pMobile.trim()) { toast.error(t("quote.enterMobile")); return; }
            if (!pDate) { toast.error(t("quote.selectPickupDate")); return; }
            if (!pTime) { toast.error(t("quote.selectPickupTime")); return; }
        } else if (!address) { toast.error(t("quote.selectAddress")); return; }

        setBusy(true);
        showLoading(t("quote.placingOrder"));
        try {
            const files = async (list: File[]) => Promise.all(list.map(async (f) => ({ name: f.name, base64_content: await toBase64(f) })));
            const r = await quoteCall<{ success: boolean; messages?: QuoteMessage[]; order_number?: string }>("place-order", {
                quote_id: id, po_number: po, shipping_method: shipping, payment_method: payment, order_comment: comment,
                ...(shipping === PICKUP
                    ? { pickup_store_id: store, pickup_person_name: pName, pickup_person_id: pId, pickup_mobile: pMobile, pickup_date: pDate, pickup_time: pTime }
                    : { address_id: Number(address) }),
                po_files: await files(poFiles), payment_files: await files(payFiles),
            });
            const msgs = r?.messages ?? [];
            if (r?.success) {
                const text = msgs.find((m) => m.type === "success")?.text
                    || t("quote.convertedFlash").replace("{order}", r.order_number || "");
                try { sessionStorage.setItem("quote:flash", text); } catch { /* private mode */ }
                refreshQuote();
                // The quote is now "Converted to Order": drop the cached quote and lists so they load fresh.
                globalMutate((key) => Array.isArray(key) && (key[0] === "quote:view" || key[0] === "quote:list" || key[0] === "quote:to-order"), undefined, { revalidate: false });
                router.push(lp(`/kleverquote/quote/view/id/${id}`));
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

    const box = "bg-white border border-gray-300";
    const boxHead = "bg-[#f2f2f2] px-5 py-3 text-body font-bold text-black uppercase";
    const label = "block text-xs font-bold text-black uppercase tracking-wide mb-1.5";
    const field = "w-full h-[38px] px-3 bg-white border border-gray-300 text-body text-black focus:outline-none focus:border-brand-yellow transition-colors rounded-md";
    const th = "px-3 md:px-6 py-3 md:py-4 tracking-widest";
    const td = "px-3 md:px-6 py-3 md:py-4";
    const money = (n: number | null | undefined) => (n === null || n === undefined ? "—" : <Price amount={n} />);

    const fileBlock = (title: string, list: File[], set: (f: File[]) => void, ref: React.RefObject<HTMLInputElement | null>) => (
        <div>
            <span className={label}>{title}</span>
            <input ref={ref} type="file" multiple hidden accept={EXT.map((e) => "." + e).join(",")} onChange={(e) => addFiles(e.target.files, list, set, ref)} />
            <div className="flex flex-wrap items-center gap-3">
                <button type="button" onClick={() => ref.current?.click()} className="inline-flex items-center justify-center gap-2 h-[32px] w-[140px] bg-black hover:bg-brand-yellow text-white hover:text-on-brand text-label font-black uppercase tracking-widest transition-all rounded-sm shadow-sm active:scale-95 cursor-pointer"><Paperclip size={14} />{t("quote.chooseFiles")}</button>
                {list.length === 0 && <span className="text-label text-gray-500">{t("quote.noFileChosen")}</span>}
            </div>
            {list.length > 0 && (
                <ul className="mt-2 flex flex-wrap gap-2">
                    {list.map((f, i) => (
                        <li key={`${f.name}-${i}`} className="inline-flex items-center gap-2 px-2.5 py-1 bg-gray-50 border border-gray-200 rounded-sm text-label text-black">
                            <span dir="ltr">{f.name}</span>
                            <button type="button" aria-label={t("quote.remove")} onClick={() => set(list.filter((_, k) => k !== i))} className="text-gray-400 hover:text-red-600 cursor-pointer"><X size={12} strokeWidth={3} /></button>
                        </li>
                    ))}
                </ul>
            )}
            <p className="mt-2 text-label text-gray-500">{t("quote.allowedFiles")}: {EXT.join(", ")}.</p>
        </div>
    );

    let body: React.ReactNode;
    if (status === "loading" || (isLoading && !form)) {
        body = <QuoteViewSkeleton />;
    } else if (error || !form) {
        body = (
            <div className="bg-red-50 border border-red-100 text-red-700 p-6 rounded-md text-body-lg font-medium">
                {(error as any)?.message && !/Internal/i.test((error as any).message) ? (error as any).message : t("quote.notFound")}
                <div className="mt-4"><Link href={lp(`/kleverquote/quote/view/id/${id}`)} className="inline-block bg-black hover:bg-brand-yellow text-white hover:text-on-brand font-black py-2.5 px-6 rounded-sm text-label uppercase tracking-widest transition-all">{t("quote.backToQuotations")}</Link></div>
            </div>
        );
    } else {
        const q = form.quotation;
        const isPickup = shipping === PICKUP;
        const st = store ? stores[store] : null;
        body = (
            <>
                <div className="mb-6">
                    <h1 className="text-h3 md:text-[26px] font-bold text-black tracking-tight leading-tight" dir="ltr">{t("quote.convertTitle")} #{q.quote_number} {t("quote.toOrder")}</h1>
                    <p className="text-black text-body mt-1">{t("quote.convertIntro")}</p>
                </div>

                {/* Items */}
                <div className="bg-white rounded-md border border-subtle overflow-hidden mb-8 shadow-sm">
                    <div className="border-b border-subtle px-3 md:px-6 bg-gray-50 flex">
                        <div className="py-3 md:py-4 text-body-sm font-black uppercase tracking-widest border-b-2 border-brand-yellow -mb-px text-black">{t("quote.items")}</div>
                    </div>
                    <div className="overflow-x-auto">
                        <table className="w-full text-left min-w-[600px]">
                            <thead className="bg-gray-50/50 text-body-sm font-black text-black uppercase border-b border-subtle">
                                <tr>
                                    <th className={th}>{t("quote.product")}</th>
                                    <th className={`${th} text-center`}>{t("quote.sku")}</th>
                                    <th className={`${th} text-center`}>{t("quote.qty")}</th>
                                    <th className={`${th} text-center`}>{t("quote.price")}</th>
                                    <th className={`${th} text-end`}>{t("quote.rowTotal")}</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-subtle">
                                {q.items.map((i, idx) => (
                                    <tr key={i.item_id} className={`text-body-lg ${idx % 2 ? "bg-gray-50" : "bg-white"}`}>
                                        <td className={`${td} text-black font-bold`}>{i.name}</td>
                                        <td className={`${td} text-black font-bold text-center whitespace-nowrap`} dir="ltr">{i.sku}</td>
                                        <td className={`${td} text-black font-bold text-center`}>{i.final_qty ?? i.qty}</td>
                                        <td className={`${td} text-black font-bold text-center whitespace-nowrap`}>{money(i.final_price ?? i.quote_price)}</td>
                                        <td className={`${td} text-end font-black text-black whitespace-nowrap`}>{money(i.row_total)}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                    <div className="flex justify-end p-4 md:p-6 bg-gray-50/30 border-t border-subtle">
                        <div className="w-full max-w-none lg:max-w-[340px] space-y-3 text-body">
                            <div className="flex justify-between"><span className="font-bold uppercase tracking-widest">{t("quote.itemsTotal")}</span><span className="font-black">{money(q.totals.sub_total)}</span></div>
                            <div className="flex justify-between"><span className="font-bold uppercase tracking-widest">{t("quote.vat")}</span><span className="font-black">{money(q.totals.vat_amount)}</span></div>
                            <div className="flex justify-between pt-3 border-t border-gray-200 text-body-xl"><span className="font-black uppercase tracking-tighter">{t("quote.grandTotal")}</span><span className="font-black">{money(q.totals.grand_total)}</span></div>
                        </div>
                    </div>
                </div>

                {/* PO / Shipping / Payment */}
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 md:gap-6 mb-6">
                    <div className={box}>
                        <div className={boxHead}>{t("quote.customerPoNumber")}</div>
                        <div className="p-5 space-y-4">
                            <div>
                                <label className={label}>{t("quote.poNumber")}</label>
                                <input value={po} onChange={(e) => setPo(e.target.value)} className={field} dir="ltr" />
                            </div>
                            {fileBlock(t("quote.uploadPo"), poFiles, setPoFiles, poInput)}
                        </div>
                    </div>

                    <div className={box}>
                        <div className={boxHead}>{t("quote.shipping")}</div>
                        <div className="p-5 space-y-4">
                            <div>
                                <label className={label}>{t("quote.shippingMethod")}</label>
                                <PortalDropdown
                                    value={shipping}
                                    onChange={(v) => setShipping(v)}
                                    options={[{ value: "", label: t("quote.selectShippingMethod") }, ...form.shipping_methods.map((m) => ({ value: m.value, label: m.label }))]}
                                    compact
                                />
                            </div>
                            {shipping && !isPickup && (
                                <div>
                                    <label className={label}>{t("quote.shippingAddress")}</label>
                                    <PortalDropdown
                                        value={address}
                                        onChange={(v) => setAddress(v)}
                                        options={[{ value: "", label: t("quote.selectAddress") }, ...form.addresses.map((a) => ({ value: String(a.id), label: [a.name, a.street, a.city].filter(Boolean).join(" - ") + (a.id === form.selected_address_id ? ` (${t("quote.default")})` : "") }))]}
                                        compact
                                    />
                                </div>
                            )}
                            {isPickup && (
                                <>
                                    <h3 className="text-body font-black text-black">{t("quote.pickupDetails")}</h3>
                                    <div>
                                        <label className={label}>{t("quote.warehouse")}</label>
                                        <PortalDropdown
                                            value={store}
                                            onChange={(v) => setStore(v)}
                                            options={[{ value: "", label: "--" }, ...Object.entries(stores).map(([k, s]) => ({ value: k, label: s.name }))]}
                                            compact
                                        />
                                    </div>
                                    {st && (
                                        <div className="w-full px-3 py-2 bg-gray-50 border border-gray-300 rounded-md text-body text-black leading-snug">
                                            <div>{st.name}</div><div>{[st.address, st.city].filter(Boolean).join(", ")}</div>
                                            {st.email && <div>{t("quote.email")}: {st.email}</div>}
                                        </div>
                                    )}
                                    <div><label className={label}>{t("quote.personName")}</label><input value={pName} onChange={(e) => setPName(e.target.value)} className={field} /></div>
                                    <div><label className={label}>{t("quote.personId")}</label><input value={pId} onChange={(e) => setPId(e.target.value)} className={field} dir="ltr" /></div>
                                    <div><label className={label}>{t("quote.mobileNumber")}</label><input value={pMobile} onChange={(e) => setPMobile(e.target.value.replace(/[^\d+]/g, ""))} inputMode="tel" className={field} dir="ltr" /></div>
                                    <div><label className={label}>{t("quote.pickupDate")}</label><input type="date" min={new Date().toISOString().slice(0, 10)} value={pDate} onChange={(e) => setPDate(e.target.value)} className={field} /></div>
                                    <div>
                                        <label className={label}>{t("quote.pickupTime")}</label>
                                        <PortalDropdown
                                            value={pTime}
                                            onChange={(v) => setPTime(v)}
                                            options={[{ value: "", label: slotsBusy ? t("common.loading") : t("quote.selectTime") }, ...slots.filter((s) => s.enabled).map((s) => ({ value: s.time, label: s.label }))]}
                                            compact
                                        />
                                        {pDate && store && !slotsBusy && slots.filter((s) => s.enabled).length === 0 && <p className="mt-1 text-label text-red-600">{t("quote.noPickupTimes")}</p>}
                                    </div>
                                </>
                            )}
                        </div>
                    </div>

                    <div className={box}>
                        <div className={boxHead}>{t("quote.paymentMethod")}</div>
                        <div className="p-5 space-y-4">
                            <div>
                                <label className={label}>{t("quote.paymentMethod")}</label>
                                <PortalDropdown value={payment} onChange={(v) => setPayment(v)} options={form.payment_methods.map((m) => ({ value: m.value, label: m.label }))} compact />
                            </div>
                            {fileBlock(t("quote.paymentCommitmentUpload"), payFiles, setPayFiles, payInput)}
                        </div>
                    </div>
                </div>

                {/* Order comment */}
                <div className={`${box} mb-6`}>
                    <div className={boxHead}>{t("quote.orderComment")}</div>
                    <div className="p-5">
                        <label className={label}>{t("quote.enterComment")}</label>
                        <textarea value={comment} onChange={(e) => setComment(e.target.value)} rows={4} placeholder={t("quote.enterCommentPlaceholder")} className="w-full px-4 py-3 text-body text-black bg-white border border-gray-300 rounded-md focus:border-brand-yellow focus:outline-none transition-all resize-y placeholder:text-gray-400" />
                    </div>
                </div>

                {/* Credit + place order */}
                <div className="flex flex-wrap items-center justify-between gap-4 bg-white border border-[#ddd] rounded-sm px-5 py-3">
                    <p className="text-body text-black flex flex-wrap items-center gap-x-3 gap-y-1">
                        {q.credit?.has_limit && (<>
                            <span>{t("quote.totalCreditLimit")}: <b>{money(q.credit.total)}</b></span>
                            <span className="text-gray-400">|</span>
                            <span>{t("quote.used")}: <b>{money(q.credit.used)}</b></span>
                            <span className="text-gray-400">|</span>
                            <span>{t("quote.available")}: <b className="text-green-700">{money(q.credit.available)}</b></span>
                        </>)}
                    </p>
                    <button onClick={place} disabled={busy} className="bg-brand-yellow hover:bg-black text-on-brand hover:text-white font-black py-2.5 px-8 rounded-sm text-label uppercase tracking-widest transition-all shadow-sm active:scale-95 border border-brand-yellow-dark hover:border-black cursor-pointer disabled:opacity-60">{t("quote.placeOrder")}</button>
                </div>
            </>
        );
    }

    return (
        <div className="min-h-screen flex flex-col w-full bg-surface font-rubik" dir={isRtl ? "rtl" : "ltr"}>
            <div className="flex flex-col md:flex-row flex-1 w-full">
                <Sidebar />
                <main className="flex-1 w-full min-w-0 px-4 md:px-6 lg:px-8 py-4 md:py-6 lg:py-5 bg-white">
                    {body}
                </main>
            </div>
        </div>
    );
}
