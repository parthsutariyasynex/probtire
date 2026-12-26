"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import toast from "react-hot-toast";
import { Download, ExternalLink, Trash2, CheckCheck } from "lucide-react";
import { useTranslation } from "@/hooks/useTranslation";
import PortalDropdown from "@/components/PortalDropdown";
import {
    BtError,
    btCall,
    type BtAttachmentRow,
    type BtFilter,
    type BtFilterOptions,
    type BtNotificationRow,
    type BtOrderRow,
    type BtStatement,
    type BtTable,
} from "@/lib/site-login/btaccount-client";
import {
    Card, DateField, FilterBar, Message, Pager, SelectField, SkeletonRows, OutlineStatus, StatusBadge, Table, TextField, WebsiteBadge, refTd, refTdLeft, refTh, refThLeft, td, th,
} from "./BtUi";

// The four /btaccount tables + the statement form. Each reads the data of ALL the customer's
// websites together from Magento (Klever_AccountWebsiteSwitch), 20 rows per page, newest first.

export type BtViewProps = {
    /** login_key (straight after login) — null = use the logged-in session's token. */
    loginKey: string | null;
    lang: "en" | "ar";
    options: BtFilterOptions | null;
    /** The login_key is expired / used up → back to /login. */
    onAuthError: (e: BtError) => void;
    /** A page outside this account's menu was refused → open the Dashboard. */
    onNotAllowed?: () => void;
    /** "View Order": log in to that website, then open the order there. */
    onViewOrder: (accountId: number, orderId: number, orderPath?: string | null) => void;
    /** Pin the table / form to this website (account id): the page's own Website dropdown chose it. */
    fixedWebsite?: number | null;
};

// ── data hook ───────────────────────────────────────────────────────────────
function useBtTable<Row>(
    op: "orders" | "attachments" | "notifications",
    { loginKey, lang, onAuthError, onNotAllowed }: Pick<BtViewProps, "loginKey" | "lang" | "onAuthError" | "onNotAllowed">,
    filter: BtFilter,
    page: number,
    tick: number,
) {
    const [data, setData] = useState<BtTable<Row> | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const filterKey = JSON.stringify(filter);

    useEffect(() => {
        let cancelled = false;
        setLoading(true);
        setError(null);
        btCall<BtTable<Row>>(op, { login_key: loginKey, lang, currentPage: page, filter })
            .then((d) => { if (!cancelled) setData(d); })
            .catch((e: BtError) => {
                if (cancelled) return;
                if (e.isAuth) onAuthError(e);
                else if (e.isNotAllowed && onNotAllowed) onNotAllowed();
                else { setError(e.message); setData(null); }
            })
            .finally(() => { if (!cancelled) setLoading(false); });
        return () => { cancelled = true; };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [op, loginKey, lang, page, filterKey, tick]);

    return { data, loading, error };
}

// ── filter state (draft = what is typed, applied = what the table uses) ─────
type Draft = { website: string; status: string; company: string; order_number: string; company_code: string; document_type: string; invoice_due: string; date_from: string; date_to: string };
const EMPTY: Draft = { website: "", status: "", company: "", order_number: "", company_code: "", document_type: "", invoice_due: "", date_from: "", date_to: "" };

function toFilter(d: Draft): BtFilter {
    const f: BtFilter = {};
    if (d.website) f.account_id = Number(d.website);
    if (d.status) f.status = d.status;
    if (d.company) f.company_id = Number(d.company);
    if (d.order_number) f.order_number = d.order_number;
    if (d.company_code) f.company_code = d.company_code;
    if (d.document_type) f.document_type = d.document_type;
    if (d.invoice_due) f.invoice_due = d.invoice_due;
    if (d.date_from) f.date_from = d.date_from;
    if (d.date_to) f.date_to = d.date_to;
    return f;
}

function useFilters(fixedWebsite?: number | null) {
    const base: BtFilter = fixedWebsite ? { account_id: fixedWebsite } : {};
    const [draft, setDraft] = useState<Draft>(EMPTY);
    const [applied, setApplied] = useState<BtFilter>(base);
    const [page, setPage] = useState(1);
    const set = (k: keyof Draft) => (v: string) => setDraft((d) => ({ ...d, [k]: v }));
    const search = () => { setApplied({ ...toFilter(draft), ...base }); setPage(1); };
    const reset = () => { setDraft(EMPTY); setApplied(base); setPage(1); };
    return { draft, set, applied, page, setPage, search, reset };
}

const viewOrderBtn = "inline-flex items-center gap-1.5 rounded-sm border border-gray-900 bg-white px-3 py-1.5 text-label font-bold uppercase tracking-wide text-gray-900 hover:bg-gray-900 hover:text-white transition-colors cursor-pointer active:scale-95";

// ── My Orders ───────────────────────────────────────────────────────────────
export function OrdersView(props: BtViewProps) {
    const { t } = useTranslation();
    const f = useFilters(props.fixedWebsite);
    const { data, loading, error } = useBtTable<BtOrderRow>("orders", props, f.applied, f.page, 0);
    const showCompany = !!data?.show_company;
    const all = t("btaccount.all");
    const cols = showCompany ? 10 : 8;
    return (
        <>
            <FilterBar oneRow onSearch={f.search} onReset={f.reset}>
                {!props.fixedWebsite && (
                    <SelectField noScroll label={t("btaccount.website")} value={f.draft.website} onChange={f.set("website")} allLabel={all}
                        options={(props.options?.websites ?? []).map((w) => ({ value: String(w.account_id), label: w.label }))} />
                )}
                <SelectField label={t("btaccount.filterByStatus")} value={f.draft.status} onChange={f.set("status")} allLabel={all}
                    options={props.options?.statuses ?? []} />
                {showCompany && (props.options?.companies?.length ?? 0) > 0 && (
                    <SelectField label={t("btaccount.filterByCompany")} value={f.draft.company} onChange={f.set("company")} allLabel={all}
                        options={props.options!.companies.map((c) => ({ value: String(c.value), label: c.label }))} />
                )}
                <TextField label={t("orders.orderId")} value={f.draft.order_number} onChange={f.set("order_number")} onEnter={f.search} />
                <DateField label={t("orders.dateFrom")} value={f.draft.date_from} onChange={f.set("date_from")} onEnter={f.search} max={f.draft.date_to} />
                <DateField label={t("orders.dateTo")} value={f.draft.date_to} onChange={f.set("date_to")} onEnter={f.search} min={f.draft.date_from} />
            </FilterBar>
            <Card>
                <Table variant="ref" stack minWidth={showCompany ? 1100 : 900} head={<>
                    <th className={refTh}>{t("btaccount.website")}</th>
                    <th className={`${refTh} ltr:!text-left rtl:!text-right`}>{t("orders.orderId")}</th>
                    <th className={`${refTh} ltr:!text-left rtl:!text-right`}>{t("orders.sapOrder")}</th>
                    <th className={refTh}>{t("orders.date")}</th>
                    <th className={refTh}>{t("orders.orderedBy")}</th>
                    {showCompany && <th className={refTh}>{t("orders.company")}</th>}
                    {showCompany && <th className={refTh}>{t("orders.companyCode")}</th>}
                    <th className={refTh}>{t("orders.orderTotal")}</th>
                    <th className={refTh}>{t("orders.status")}</th>
                    <th className={refTh}>{t("orders.action")}</th>
                </>}>
                    {loading ? <SkeletonRows cols={cols} /> : (data?.items ?? []).map((o) => (
                        <tr key={`${o.account_id}-${o.order_id}`}>
                            <td data-label={t("btaccount.website")} className={refTd}><WebsiteBadge name={o.website} /></td>
                            <td data-label={t("orders.orderId")} className={`${refTd} text-body-lg font-medium whitespace-nowrap`}>{o.order_number}</td>
                            <td data-label={t("orders.sapOrder")} className={`${refTd} whitespace-nowrap`}>{o.sap_order_number || ""}</td>
                            <td data-label={t("orders.date")} className={`${refTd} whitespace-nowrap text-center`}>{o.date}</td>
                            <td data-label={t("orders.orderedBy")} className={`${refTd} text-center`}>{o.ordered_by || ""}</td>
                            {showCompany && <td data-label={t("orders.company")} className={`${refTd} text-center`}>{o.company || ""}</td>}
                            {showCompany && <td data-label={t("orders.companyCode")} className={`${refTd} whitespace-nowrap text-center`}>{o.company_code || ""}</td>}
                            <td data-label={t("orders.orderTotal")} className={`${refTd} text-body-lg font-semibold whitespace-nowrap tabular-nums text-center`}>{o.order_total}</td>
                            <td data-label={t("orders.status")} className={`${refTd} text-center`}><OutlineStatus value={o.status} /></td>
                            <td data-label={t("orders.action")} className={`${refTd} text-center`}>
                                <button type="button" className="text-body-sm font-medium tracking-wide whitespace-nowrap text-black hover:text-brand-yellow hover:underline underline-offset-2 transition-colors cursor-pointer" onClick={() => props.onViewOrder(o.account_id, o.order_id, o.order_path)}>
                                    {t("orders.viewOrder")}
                                </button>
                            </td>
                        </tr>
                    ))}
                </Table>
                {!loading && <Message error={error} empty={!error && (data?.items.length ?? 0) === 0} />}
                <Pager current={data?.current_page ?? f.page} total={data?.total_pages ?? 1} records={data?.total_count ?? 0} onChange={f.setPage} />
            </Card>
        </>
    );
}

// ── My Order Attachments ────────────────────────────────────────────────────
export function AttachmentsView(props: BtViewProps) {
    const { t } = useTranslation();
    const f = useFilters(props.fixedWebsite);
    const { data, loading, error } = useBtTable<BtAttachmentRow>("attachments", props, f.applied, f.page, 0);
    const showCompany = !!data?.show_company;
    const all = t("btaccount.all");
    return (
        <>
            <FilterBar oneRow onSearch={f.search} onReset={f.reset}>
                {!props.fixedWebsite && (
                    <SelectField noScroll label={t("btaccount.website")} value={f.draft.website} onChange={f.set("website")} allLabel={all}
                        options={(props.options?.websites ?? []).map((w) => ({ value: String(w.account_id), label: w.label }))} />
                )}
                <TextField label={t("orders.orderId")} value={f.draft.order_number} onChange={f.set("order_number")} onEnter={f.search} />
                {showCompany && (props.options?.companies?.length ?? 0) > 0 && (
                    <SelectField label={t("btaccount.filterByCompany")} value={f.draft.company} onChange={f.set("company")} allLabel={all}
                        options={props.options!.companies.map((c) => ({ value: String(c.value), label: c.label }))} />
                )}
                <SelectField label={t("orderAttachments.document")} value={f.draft.document_type} onChange={f.set("document_type")} allLabel={all}
                    options={props.options?.document_types ?? []} />
                <SelectField label={t("orderAttachments.invoiceDue")} value={f.draft.invoice_due} onChange={f.set("invoice_due")} allLabel={all}
                    options={props.options?.invoice_due ?? []} />
            </FilterBar>
            <Card>
                <Table variant="ref" striped stack minWidth={showCompany ? 1150 : 950} head={<>
                    <th className={refThLeft}>{t("btaccount.website")}</th>
                    <th className={refThLeft}>{t("orderAttachments.orderHash")}</th>
                    {showCompany && <th className={refThLeft}>{t("orders.company")}</th>}
                    {showCompany && <th className={refThLeft}>{t("orders.companyCode")}</th>}
                    <th className={refThLeft}>{t("orderAttachments.fileName")}</th>
                    <th className={refThLeft}>{t("orderAttachments.documentType")}</th>
                    <th className={refThLeft}>{t("orderAttachments.createdOn")}</th>
                    <th className={refThLeft}>{t("orderAttachments.invoiceDue")}</th>
                    <th className={refThLeft}>{t("orderAttachments.payment")}</th>
                </>}>
                    {loading ? <SkeletonRows cols={showCompany ? 9 : 7} /> : (data?.items ?? []).map((a) => (
                        <tr key={`${a.account_id}-${a.id}`}>
                            <td data-label={t("btaccount.website")} className={refTdLeft}><WebsiteBadge name={a.website} /></td>
                            <td data-label={t("orderAttachments.orderHash")} className={`${refTdLeft} whitespace-nowrap`}>
                                {/* Same as "View Order" in My Orders: log in to that website and open the order there */}
                                {a.order_id > 0 ? (
                                    <button
                                        type="button"
                                        onClick={() => props.onViewOrder(a.account_id, a.order_id, a.order_path)}
                                        title={t("orders.viewOrder")}
                                        className="font-medium text-black hover:text-brand-yellow hover:underline underline-offset-2 transition-colors cursor-pointer"
                                    >
                                        {a.order_number}
                                    </button>
                                ) : (
                                    <span className="font-medium text-black">{a.order_number}</span>
                                )}
                            </td>
                            {showCompany && <td data-label={t("orders.company")} className={refTdLeft}>{a.company || ""}</td>}
                            {showCompany && <td data-label={t("orders.companyCode")} className={`${refTdLeft} whitespace-nowrap`}>{a.company_code || ""}</td>}
                            <td data-label={t("orderAttachments.fileName")} className={`${refTdLeft} max-w-[260px]`}>
                                {a.file_url ? (
                                    <a href={a.file_url} target="_blank" rel="noopener noreferrer" title={a.file_name}
                                        className="inline-block break-all font-medium text-black hover:text-brand-yellow hover:underline underline-offset-2 transition-colors">
                                        {a.file_name}
                                    </a>
                                ) : (
                                    <span className="inline-block break-all">{a.file_name}</span>
                                )}
                            </td>
                            <td data-label={t("orderAttachments.documentType")} className={refTdLeft}>{a.document_type || ""}</td>
                            <td data-label={t("orderAttachments.createdOn")} className={`${refTdLeft} whitespace-nowrap`}>{a.created_on}</td>
                            <td data-label={t("orderAttachments.invoiceDue")} className={`${refTdLeft} whitespace-nowrap`}>{a.invoice_due || ""}</td>
                            <td data-label={t("orderAttachments.payment")} className={refTdLeft}>{a.payment_status && a.payment_status !== "N/A" ? a.payment_status : ""}</td>
                        </tr>
                    ))}
                </Table>
                {!loading && <Message error={error} empty={!error && (data?.items.length ?? 0) === 0} emptyText={t("orderAttachments.noRecords")} />}
                <Pager current={data?.current_page ?? f.page} total={data?.total_pages ?? 1} records={data?.total_count ?? 0} onChange={f.setPage} />
            </Card>
        </>
    );
}

// ── Notifications ───────────────────────────────────────────────────────────
export function NotificationsView(props: BtViewProps) {
    const { t } = useTranslation();
    const f = useFilters(props.fixedWebsite);
    const [tick, setTick] = useState(0);
    const [busy, setBusy] = useState<string | null>(null);
    const { data, loading, error } = useBtTable<BtNotificationRow>("notifications", props, f.applied, f.page, tick);

    // Mark as Read / Remove: always the row's own account_id with its id, then reload this page.
    const act = async (op: "notification-mark-read" | "notification-remove", n: BtNotificationRow) => {
        const key = `${op}-${n.account_id}-${n.id}`;
        setBusy(key);
        try {
            await btCall(op, { login_key: props.loginKey, lang: props.lang, account_id: n.account_id, id: n.id });
            setTick((x) => x + 1);
        } catch (e) {
            const err = e as BtError;
            if (err.isAuth) props.onAuthError(err);
            else if (err.isNotAllowed && props.onNotAllowed) props.onNotAllowed();
            else toast.error(err.message || t("btaccount.actionFailed"));
        } finally {
            setBusy(null);
        }
    };

    const act_ = "whitespace-nowrap text-black hover:text-brand-yellow hover:underline underline-offset-2 transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-wait";
    const sep = <span className="text-[#ccc]" aria-hidden="true">|</span>;
    return (
        <>
            {!props.fixedWebsite && (
                <FilterBar oneRow shortField onSearch={f.search} onReset={f.reset}>
                    <SelectField noScroll label={t("btaccount.website")} value={f.draft.website} onChange={f.set("website")} allLabel={t("btaccount.all")}
                        options={(props.options?.websites ?? []).map((w) => ({ value: String(w.account_id), label: w.label }))} />
                </FilterBar>
            )}
            <Card>
                <Table variant="ref" stack minWidth={820} head={<>
                    <th className={`${refThLeft} w-[130px]`}>{t("common.date")}</th>
                    <th className={`${refThLeft} w-[170px]`}>{t("btaccount.website")}</th>
                    <th className={refThLeft}>{t("m.title")}</th>
                    <th className={refThLeft}>{t("m.message")}</th>
                    <th className={`${refThLeft} text-center`}>{t("common.action")}</th>
                </>}>
                    {loading ? <SkeletonRows cols={5} /> : (data?.items ?? []).map((n) => (
                        <tr key={`${n.account_id}-${n.id}`} className={n.is_read ? "bg-white" : "!bg-[#fcf8ec]"}>
                            <td data-label={t("common.date")} className={`${refTdLeft} whitespace-nowrap text-[#333]`}>{n.date}</td>
                            <td data-label={t("btaccount.website")} className={refTdLeft}><WebsiteBadge name={n.website} /></td>
                            <td data-label={t("m.title")} data-block className={refTdLeft}>
                                <div className="flex items-start gap-2.5">
                                    <p className={n.is_read ? "font-normal text-[#666]" : "font-semibold text-black"}>
                                        {/* The title opens the order (on its website), like "View Order" did */}
                                        {n.order_id > 0 ? (
                                            <button type="button" title={t("orders.viewOrder")} className="text-left rtl:text-right hover:text-brand-yellow hover:underline underline-offset-2 transition-colors cursor-pointer"
                                                onClick={() => props.onViewOrder(n.account_id, n.order_id, n.order_path)}>
                                                {n.title}
                                            </button>
                                        ) : n.title}
                                    </p>
                                </div>
                            </td>
                            <td data-label={t("m.message")} data-block className={`${refTdLeft} leading-relaxed ${n.is_read ? "!text-[#666]" : "font-medium text-black"}`}>{n.message || ""}</td>
                            <td data-label={t("common.action")} className={`${refTdLeft} text-center text-body-sm`}>
                                <div className="flex flex-nowrap items-center justify-center gap-2">
                                    {!n.is_read && (
                                        <>
                                            <button type="button" disabled={busy !== null} className={`${act_} font-semibold`} onClick={() => act("notification-mark-read", n)}>
                                                {t("btaccount.markAsRead")}
                                            </button>
                                            {sep}
                                        </>
                                    )}
                                    <button type="button" disabled={busy !== null} className={`${act_} font-semibold`} onClick={() => act("notification-remove", n)}>
                                        {t("btaccount.remove")}
                                    </button>
                                </div>
                            </td>
                        </tr>
                    ))}
                </Table>
                {!loading && <Message error={error} empty={!error && (data?.items.length ?? 0) === 0} emptyText={t("btaccount.noNotifications")} />}
                <Pager current={data?.current_page ?? f.page} total={data?.total_pages ?? 1} records={data?.total_count ?? 0} onChange={f.setPage} />
            </Card>
        </>
    );
}

// ── My Statement (PDF from SAP of the chosen website) ───────────────────────
const isoDate = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

const OWN_MASTER = "own";   // dropdown value of "the account itself" (no master_account_id is sent)

export function StatementView({ loginKey, lang, options, onAuthError, onNotAllowed, fixedWebsite }: BtViewProps) {
    const { t } = useTranslation();
    // Magento's defaults: start = today − 1 month, end = today.
    const defaults = useMemo(() => {
        const end = new Date();
        const start = new Date(end);
        start.setMonth(start.getMonth() - 1);
        return { start: isoDate(start), end: isoDate(end) };
    }, []);
    const [website, setWebsite] = useState(fixedWebsite ? String(fixedWebsite) : "");
    const [type, setType] = useState("");
    const [master, setMaster] = useState("");   // "" = nothing chosen; OWN = the account itself
    const [from, setFrom] = useState(defaults.start);
    const [to, setTo] = useState(defaults.end);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState<string | null>(null);

    // Statement types are per website: Al-Talayi / Imdad offer Account statement (preselected),
    // Aging and Transaction History; Roya / Afaq / Arkan start on "-- Select Type --".
    const entry = options?.statement_types_by_website?.find((w) => String(w.account_id) === website);
    const types = entry?.types ?? options?.statement_types ?? []; // older backend: one global list

    // Sales Person: master accounts of the chosen website (empty / missing = no field, as for customers).
    const masterEntry = options?.statement_masters_by_website?.find((w) => String(w.account_id) === website);
    const masters = masterEntry?.masters ?? [];
    const showMaster = masters.length > 0;
    const ownAllowed = !!masterEntry?.own_allowed;
    const masterOptions = [
        ...(ownAllowed ? [{ value: OWN_MASTER, label: masterEntry?.own_label || t("btaccount.ownAccount") }] : []),
        ...masters.map((m) => ({ value: String(m.value), label: m.label })),
    ];

    useEffect(() => {
        if (!options) return;
        setWebsite((p) => p || String(options.websites[0]?.account_id ?? ""));
    }, [options]);

    // Choosing another website switches the type list; the type always starts on "Select"
    // (empty value → the button stays off) until the customer picks one.
    useEffect(() => {
        if (!options || !website) return;
        setType("");
        setMaster(ownAllowed ? OWN_MASTER : "");
        setError(null);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [options, website]);

    const download = useCallback(async () => {
        setBusy(true);
        setError(null);
        try {
            const r = await btCall<BtStatement>("statement", {
                login_key: loginKey, lang, account_id: Number(website), ...(showMaster && master && master !== OWN_MASTER ? { master_account_id: Number(master) } : {}), start_date: from, end_date: to, statement_type: type,
            });
            const bytes = Uint8Array.from(atob(r.pdf_base64), (c) => c.charCodeAt(0));
            const url = URL.createObjectURL(new Blob([bytes], { type: r.content_type || "application/pdf" }));
            const a = Object.assign(document.createElement("a"), { href: url, download: r.file_name || "statement.pdf" });
            document.body.appendChild(a);
            a.click();
            a.remove();
            setTimeout(() => URL.revokeObjectURL(url), 1000);
        } catch (e) {
            const err = e as BtError;
            if (err.isAuth) onAuthError(err);
            else if (err.isNotAllowed && onNotAllowed) onNotAllowed();
            else setError(err.message || t("statement.downloadFailed")); // SAP / date messages, shown under the form
        } finally {
            setBusy(false);
        }
    }, [loginKey, lang, website, master, showMaster, from, to, type, onAuthError, onNotAllowed, t]);

    const label = "block text-body font-bold text-gray-800 mb-2";
    const dateField = "w-full h-[45px] px-4 border border-gray-300 text-body-lg text-gray-700 focus:outline-none focus:border-brand-yellow transition-colors";
    const disabled = busy || !website || !type || !from || !to || (showMaster && !master);
    // Same form as My Account → My Statement (Al-Talayi): card, fields, dropdown and button are identical.
    return (
        <div className="max-w-[700px] bg-white border border-gray-200 shadow-sm overflow-hidden">
            <div className="bg-surface-muted px-4 py-3 border-b border-gray-200">
                <h2 className="text-body-lg font-bold text-black uppercase tracking-wide">{t("m.get-your-statement")}</h2>
            </div>
            <div className="p-3 md:p-5">
                {!fixedWebsite && (
                    <div className="mb-4">
                        <label className={label}>{t("btaccount.website")}</label>
                        <PortalDropdown
                            value={website}
                            onChange={(v) => setWebsite(v)}
                            options={(options?.websites ?? []).map((w) => ({ value: String(w.account_id), label: w.label }))}
                            placeholder={t("m.select")}
                            alwaysDown
                        />
                    </div>
                )}
                {showMaster && (
                    <div className="mb-4">
                        <label className={label}>{t("btaccount.masterAccount")}</label>
                        <PortalDropdown
                            value={master}
                            onChange={(v) => { setMaster(v); setError(null); }}
                            options={masterOptions}
                            placeholder={t("m.select")}
                            alwaysDown
                        />
                    </div>
                )}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-8 mb-4">
                    <div>
                        <label className={label}>{t("m.start-date")}</label>
                        <input type="date" value={from} onChange={(e) => setFrom(e.target.value)} className={dateField} />
                    </div>
                    <div>
                        <label className={label}>{t("m.end-date")}</label>
                        <input type="date" value={to} onChange={(e) => setTo(e.target.value)} className={dateField} />
                    </div>
                </div>
                <div className="mb-6 md:mb-10">
                    <label className={label}>{t("statement.statementType")}</label>
                    <PortalDropdown
                        value={type}
                        onChange={(v) => { setType(v); setError(null); }}
                        options={types.map((x) => ({ value: x.value, label: x.label }))}
                        placeholder={t("statement.selectType")}
                        alwaysDown
                    />
                </div>
                <div className="flex flex-col gap-4">
                    <button
                        type="button"
                        onClick={download}
                        disabled={disabled}
                        className={`w-full bg-brand-yellow text-on-brand px-6 sm:px-10 py-3 md:py-3.5 font-bold text-body-lg uppercase tracking-widest hover:bg-black hover:text-white transition-all rounded-sm flex items-center justify-center gap-3 ${disabled ? "cursor-not-allowed" : "cursor-pointer"}`}
                    >
                        {busy ? t("common.loading") : t("m.get-statement")}
                    </button>
                    {error && (
                        <div className="mt-4 p-4 bg-red-50 border-l-4 border-red-500 text-red-700">
                            <p className="text-body font-bold mb-1">{t("common.error")}</p>
                            <p className="text-body-sm">{error}</p>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
