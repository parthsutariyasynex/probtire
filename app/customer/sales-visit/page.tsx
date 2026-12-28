"use client";

// Sales Visit — same page as Magento's Klever_SalesManagement /salesvisit/visit/index/:
// read-only meta box, the visit form (single column, show/hide per purpose) and the
// "My Visits" history table below it. Data: kleverSalesVisitFormOptions / kleverSalesVisits,
// submit: kleverSubmitSalesVisit (via /api/kleverapi/sales-visit*).

import PortalDropdown from "@/components/PortalDropdown";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useLocalePath } from "@/hooks/useLocalePath";
import { useSession } from "next-auth/react";
import toast from "react-hot-toast";
import { Paperclip, X } from "lucide-react";
import Sidebar from "@/components/Sidebar";
import { STACK_LG } from "@/components/stackTable";
import { DEFAULT_LABELS, StatusBadge, formatAmount, formatVisitDate } from "@/components/sales-visit/SalesVisitUi";
import { SidebarSkeleton, FormSkeleton } from "@/components/skeletons";
import { api } from "@/lib/api/api-client";
import { redirectToLogin } from "@/utils/helpers";
import { useTranslation } from "@/hooks/useTranslation";
import type {
    SalesVisit,
    SalesVisitFormOptions,
    SalesVisitFormOptionsResponse,
    SalesVisitInput,
    SalesVisitList,
    SalesVisitSubmitResult,
} from "@/modules/sales-visit/types";

const HISTORY_PAGE_SIZE = 20;

function normalizeExtensions(value: string[] | string | null | undefined): string[] {
    const list = Array.isArray(value) ? value : (value || "").split(/[\s,;]+/);
    return list.map((e) => e.trim().replace(/^\./, "").toLowerCase()).filter(Boolean);
}

function readAsDataUrl(file: File): Promise<string> {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = () => reject(reader.error);
        reader.readAsDataURL(file);
    });
}

export default function SalesVisitPage() {
    const router = useRouter();
    const lp = useLocalePath();
    const { status } = useSession();
    const { isRtl } = useTranslation();
    const tr = (en: string, ar: string) => (isRtl ? ar : en);

    // The single-visit screen has its own address, like Magento: /salesvisit/visit/view/id/<id>/
    const openVisit = (id: number) => router.push(lp(`/salesvisit/visit/view/id/${id}`));

    const [options, setOptions] = useState<SalesVisitFormOptions | null>(null);
    const [loading, setLoading] = useState(true);
    const [loadError, setLoadError] = useState<string | null>(null);

    // History ("My Visits")
    const [history, setHistory] = useState<SalesVisitList | null>(null);
    const [historyPage, setHistoryPage] = useState(1);
    const [historyReady, setHistoryReady] = useState(false);

    // Form state
    const [customer, setCustomer] = useState("");
    const [customerSearch, setCustomerSearch] = useState("");
    const [responsibleName, setResponsibleName] = useState("");
    const [responsibleNumber, setResponsibleNumber] = useState("");
    const [jobTitle, setJobTitle] = useState("");
    const [purposes, setPurposes] = useState<string[]>([]);
    const [newAccountName, setNewAccountName] = useState("");
    const [brands, setBrands] = useState<string[]>([]);
    const [brandPercentages, setBrandPercentages] = useState<Record<string, string>>({});
    const [collectionAmount, setCollectionAmount] = useState("");
    const [gpsLocation, setGpsLocation] = useState("");
    const [locating, setLocating] = useState(false);
    const [remarks, setRemarks] = useState("");
    const fileInputRef = useRef<HTMLInputElement>(null);
    const [files, setFiles] = useState<File[]>([]);

    const [errors, setErrors] = useState<Record<string, string | undefined>>({});
    const [submitting, setSubmitting] = useState(false);

    const loadOptions = useCallback(async () => {
        try {
            setLoadError(null);
            const data: SalesVisitFormOptionsResponse = await api.get("/kleverapi/sales-visit");
            setOptions(data.options ?? null);
        } catch (err: any) {
            setLoadError(typeof err === "string" ? err : err?.message || "Failed to load the form.");
        } finally {
            setLoading(false);
        }
    }, []);

    const loadHistory = useCallback(async (page: number) => {
        try {
            const data: SalesVisitList = await api.get(`/kleverapi/sales-visit/list?pageSize=${HISTORY_PAGE_SIZE}&currentPage=${page}`);
            setHistory(data);
        } catch {
            setHistory(null);
        } finally {
            setHistoryReady(true);
        }
    }, []);

    useEffect(() => {
        if (status === "unauthenticated") {
            redirectToLogin(router);
            return;
        }
        if (status === "authenticated") loadOptions();
    }, [status, router, loadOptions]);

    useEffect(() => {
        if (status === "authenticated") loadHistory(historyPage);
    }, [status, historyPage, loadHistory]);

    const rules = options?.rules;
    const labels = useMemo(() => {
        const map: Record<string, string> = { ...DEFAULT_LABELS };
        for (const l of options?.labels || []) if (l?.key && l.label) map[l.key] = l.label;
        return map;
    }, [options]);
    const label = (key: string) => labels[key] || key;

    // ── Show/hide rules (same as the Magento form) ──────────────────────────────
    const hasPurpose = (value: string | null | undefined) => !!value && purposes.includes(value);
    const showNewAccount = hasPurpose(rules?.purpose_new_account);
    const showBrands = showNewAccount || hasPurpose(rules?.purpose_public_visit);
    const showCollection = hasPurpose(rules?.purpose_collection);
    const showGps = showNewAccount;
    const anyPurpose = purposes.length > 0; // Remarks + File Upload

    const maxFileCount = rules?.max_file_count || 0;
    const maxFileSize = rules?.max_file_size || 0;
    const forbiddenExtensions = useMemo(() => normalizeExtensions(rules?.forbidden_extensions), [rules]);
    const placeholder = tr("-- Please Select --", "--الرجاء الاختيار-");

    const customers = useMemo(() => {
        const list = options?.customers || [];
        const q = customerSearch.trim().toLowerCase();
        if (!q) return list;
        return list.filter((c) => c.value === rules?.new_account_customer_value || c.value === customer || c.label.toLowerCase().includes(q));
    }, [options, customerSearch, customer, rules]);

    const clearError = (key: string) => setErrors((prev) => (prev[key] ? { ...prev, [key]: undefined } : prev));

    const togglePurpose = (value: string) => {
        setPurposes((prev) => (prev.includes(value) ? prev.filter((p) => p !== value) : [...prev, value]));
        clearError("purpose");
    };

    const toggleBrand = (brand: string) => {
        if (brands.includes(brand)) {
            setBrands(brands.filter((b) => b !== brand));
            setBrandPercentages((pct) => {
                const next = { ...pct };
                delete next[brand];
                return next;
            });
        } else {
            setBrands([...brands, brand]);
        }
    };

    const handleUseMyLocation = () => {
        if (typeof navigator === "undefined" || !navigator.geolocation) {
            toast.error("Location is not supported on this device.");
            return;
        }
        setLocating(true);
        navigator.geolocation.getCurrentPosition(
            (pos) => {
                setGpsLocation(`${pos.coords.latitude.toFixed(6)},${pos.coords.longitude.toFixed(6)}`);
                clearError("gps_location");
                setLocating(false);
            },
            () => {
                setLocating(false);
                toast.error("Could not get your location. Please allow location access or type it.");
            },
            { enableHighAccuracy: true, timeout: 15000 },
        );
    };

    const resetForm = () => {
        setCustomer("");
        setCustomerSearch("");
        setResponsibleName("");
        setResponsibleNumber("");
        setJobTitle("");
        setPurposes([]);
        setNewAccountName("");
        setBrands([]);
        setBrandPercentages({});
        setCollectionAmount("");
        setGpsLocation("");
        setRemarks("");
        setFiles([]);
        if (fileInputRef.current) fileInputRef.current.value = "";
        setErrors({});
    };

    // File Upload: same picker as the approval panels (black button + removable file chips).
    const pickFiles = (list: FileList | null) => {
        if (!list) return;
        const next = [...files];
        for (const f of Array.from(list)) {
            if (next.some((x) => x.name === f.name && x.size === f.size)) continue;
            if (maxFileCount && next.length >= maxFileCount) { toast.error(`You can upload up to ${maxFileCount} files.`); break; }
            next.push(f);
        }
        setFiles(next);
        clearError("attachments");
        if (fileInputRef.current) fileInputRef.current.value = "";
    };

    const validate = (files: File[]): Record<string, string> => {
        const required = tr("This is a required field.", "هذا حقل مطلوب.");
        const e: Record<string, string> = {};
        if (!customer) e.customer = required;
        if (!jobTitle) e.job_title = required;
        if (purposes.length === 0) e.purpose = required;
        if (showNewAccount && !newAccountName.trim()) e.new_account_name = required;
        if (showCollection) {
            if (!collectionAmount.trim()) e.collection_amount = required;
            else if (!/^[0-9.,\s]+$/.test(collectionAmount)) e.collection_amount = tr("Please enter a valid number.", "يرجى إدخال رقم صحيح.");
        }
        if (showGps && !gpsLocation.trim()) e.gps_location = required;
        if (anyPurpose && files.length) {
            if (maxFileCount && files.length > maxFileCount) {
                e.attachments = `You can upload up to ${maxFileCount} files.`;
            } else {
                for (const f of files) {
                    const ext = (f.name.split(".").pop() || "").toLowerCase();
                    if (maxFileSize && f.size > maxFileSize) { e.attachments = `${f.name}: > ${Math.round(maxFileSize / 1048576)} MB`; break; }
                    if (!f.name.includes(".") || forbiddenExtensions.includes(ext)) { e.attachments = `${f.name}: file type not allowed`; break; }
                }
            }
        }
        return e;
    };

    const handleSubmit = async (ev: React.FormEvent) => {
        ev.preventDefault();
        if (submitting) return;

        const found = validate(files);
        setErrors(found);
        const firstKey = Object.keys(found)[0];
        if (firstKey) {
            document.getElementById(`ksv-field-${firstKey}`)?.scrollIntoView({ behavior: "smooth", block: "center" });
            return;
        }

        setSubmitting(true);
        try {
            // Only the visible fields are sent; option values exactly as Magento returned them.
            const input: SalesVisitInput = { customer, job_title: jobTitle, purpose: purposes };
            if (responsibleName.trim()) input.responsible_name = responsibleName.trim();
            if (responsibleNumber.trim()) input.responsible_number = responsibleNumber.trim();
            if (showNewAccount) input.new_account_name = newAccountName.trim();
            if (showBrands && brands.length) {
                input.brands = brands;
                const pct = brands.filter((b) => brandPercentages[b]).map((b) => ({ brand: b, percentage: brandPercentages[b] }));
                if (pct.length) input.brand_percentages = pct;
            }
            if (showCollection) input.collection_amount = collectionAmount.trim();
            if (showGps) input.gps_location = gpsLocation.trim();
            if (anyPurpose && remarks.trim()) input.remarks = remarks;
            if (anyPurpose && files.length) {
                input.attachments = await Promise.all(files.map(async (f) => ({ file_name: f.name, file_content: await readAsDataUrl(f) })));
            }

            const result: SalesVisitSubmitResult = await api.post("/kleverapi/sales-visit", { input });
            toast.success(result.message || tr("The visit has been saved.", "تم حفظ الزيارة."));
            resetForm();
            loadOptions(); // fresh visit date
            if (historyPage === 1) loadHistory(1); else setHistoryPage(1);
            window.scrollTo({ top: 0, behavior: "smooth" });
        } catch (err: any) {
            toast.error(typeof err === "string" ? err : err?.message || tr("The visit could not be saved.", "تعذر حفظ الزيارة."));
        } finally {
            setSubmitting(false);
        }
    };

    // ── Magento .ksv-form styles ─────────────────────────────────────────────────
    const fieldClass = "mb-[18px]";
    const labelClass = "block font-semibold mb-1.5 text-[14px] text-[#333]";
    const controlClass = "w-full h-[38px] border border-[#c2c2c2] rounded-[1px] px-2.5 text-[14px] text-[#333] bg-white outline-none focus:border-[#999] focus:shadow-[0_0_3px_1px_#68a8e0]";
    const helpClass = "text-[12px] text-[#666] mt-1";
    const checksClass = "space-y-1";
    const checkLabelClass = "flex items-start gap-2 my-1 font-normal text-[14px] text-[#333] cursor-pointer";
    const Req = () => <span className="text-[#e02b27]"> *</span>;
    const FieldError = ({ name }: { name: string }) =>
        errors[name] ? <div className="text-[#e02b27] text-[12px] mt-1">{errors[name]}</div> : null;
    const errBorder = (name: string) => (errors[name] ? " !border-[#ed8380]" : "");

    if (status === "loading" || loading) {
        return (
            <div className="flex flex-col md:flex-row flex-1 min-h-0 w-full bg-white font-rubik">
                <SidebarSkeleton />
                <main className="flex-1 w-full min-w-0 px-4 md:px-6 lg:px-8 py-4 md:py-6 lg:py-5 bg-white">
                    <div className="max-w-[780px]"><FormSkeleton fields={8} /></div>
                </main>
            </div>
        );
    }

    const items = history?.items || [];
    const totalPages = history?.page_info?.total_pages || 1;

    // Supervisor: Magento has no submit form for this role (the form options fail), so the page shows
    // the supervised sales persons' visits only, with a Sales Person column.
    const listOnly = !options && historyReady && !!history;
    const cell = "border border-[#e3e3e3] px-2 py-1.5 align-top";
    const headers = [
        label("visit_at"),
        ...(listOnly ? [label("salesperson")] : []),
        label("customer"), label("job_title"), label("purpose"), "Details",
        tr("Status", "الحالة"), "",
    ];

    const historySection = (
        <>
            <h3 className="text-[18px] font-semibold text-[#333] mb-3">{listOnly ? tr("Sales Visits", "زيارات المبيعات") : "My Visits"}</h3>
            {items.length === 0 && listOnly && (
                <p className="text-[14px] text-[#666]">{tr("There are no sales visits to show.", "لا توجد زيارات لعرضها.")}</p>
            )}
            {items.length > 0 && (
                <>
                    <div className="overflow-x-auto">
                        <table className={`w-full border-collapse text-[13px] text-[#333] lg:min-w-[640px] ${STACK_LG}`}>
                            <thead>
                                <tr className="bg-[#f5f5f5]">
                                    {headers.map((h, i) => (
                                        <th key={i} className="border border-[#e3e3e3] px-2 py-1.5 align-top ltr:text-left rtl:text-right font-semibold">{h}</th>
                                    ))}
                                </tr>
                            </thead>
                            <tbody>
                                {items.map((v) => (
                                    <tr key={v.id}>
                                        <td data-label={headers[0]} className={`${cell} whitespace-nowrap`} dir="ltr">{formatVisitDate(v.visit_at)}</td>
                                        {listOnly && <td data-label={headers[1]} className={cell}>{v.salesperson_name}</td>}
                                        <td data-label={headers[listOnly ? 2 : 1]} data-block className={cell}>
                                            {v.customer_label}
                                            {v.new_account_name && <><br /><em>{v.new_account_name}</em></>}
                                        </td>
                                        <td data-label={headers[listOnly ? 3 : 2]} data-block className={cell}>{v.job_title}</td>
                                        <td data-label={headers[listOnly ? 4 : 3]} data-block className={cell}>
                                            {(v.purpose || []).map((p) => <div key={p}>{p}</div>)}
                                        </td>
                                        <td data-label={headers[listOnly ? 5 : 4]} data-block className={cell}>
                                            {(v.responsible_name || v.responsible_number) && (
                                                <div>{[v.responsible_name, v.responsible_number].filter(Boolean).join(" ")}</div>
                                            )}
                                            {(v.brands || []).map((b) => {
                                                const pct = v.brand_percentages?.find((p) => p.brand === b)?.percentage;
                                                return <div key={b}>{pct ? `${b}: ${pct}` : b}</div>;
                                            })}
                                            {formatAmount(v.collection_amount) && <div>Collection: {formatAmount(v.collection_amount)}</div>}
                                            {v.remarks && <div className="whitespace-pre-line break-words">{v.remarks}</div>}
                                            {(v.attachments || []).map((a) => (
                                                <div key={a.url}>
                                                    <a href={a.url} target="_blank" rel="noopener" className="text-[#006bb4] hover:underline break-all">{a.name}</a>
                                                </div>
                                            ))}
                                        </td>
                                        <td data-label={headers[listOnly ? 6 : 5]} className={cell}><StatusBadge visit={v} /></td>
                                        <td className={`${cell} whitespace-nowrap`}>
                                            <button type="button" onClick={() => openVisit(v.id)} className="px-3 py-1 border border-[#c2c2c2] font-semibold hover:border-black">
                                                {tr("View", "عرض")}
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>

                    {totalPages > 1 && (
                        <div className="mt-2.5 flex flex-wrap gap-1 text-[13px]">
                            {Array.from({ length: totalPages }, (_, i) => i + 1).map((n) =>
                                n === historyPage ? (
                                    <span key={n} className="inline-block px-[9px] py-[3px] border border-[#ddd] bg-[#333] text-white">{n}</span>
                                ) : (
                                    <button key={n} type="button" onClick={() => setHistoryPage(n)} className="inline-block px-[9px] py-[3px] border border-[#ddd] text-[#006bb4] hover:underline">{n}</button>
                                ),
                            )}
                        </div>
                    )}
                </>
            )}
        </>
    );

    return (
        <div className="min-h-screen flex flex-col md:flex-row flex-1 min-h-0 w-full bg-surface font-rubik">
            <Sidebar />

            <main className="flex-1 w-full min-w-0 px-4 md:px-6 lg:px-8 py-4 md:py-6 lg:py-5 bg-white" dir={isRtl ? "rtl" : "ltr"}>
                <h1 className="text-h3 md:text-h1-sm font-semibold text-black mb-5 uppercase tracking-tight">Sales Visit</h1>

                {listOnly ? (
                    historySection
                ) : (loadError || !options) && !historyReady ? (
                    <div className="max-w-[780px]"><FormSkeleton fields={8} /></div>
                ) : loadError || !options ? (
                    <div className="border border-[#e3e3e3] p-6 text-[14px] text-[#333]">
                        <p className="mb-4">{loadError || "The sales visit form is not available."}</p>
                        <button type="button" onClick={() => { setLoading(true); loadOptions(); }} className="px-5 py-2 border border-[#c2c2c2] font-semibold hover:border-black">
                            {tr("Try again", "حاول مرة أخرى")}
                        </button>
                    </div>
                ) : (
                    <>
                        <form onSubmit={handleSubmit} noValidate className="max-w-[780px]">
                            {/* Meta (set by the server) */}
                            <div className="bg-[#f5f5f5] border border-[#e3e3e3] px-3.5 py-2.5 mb-5 text-[13px] text-[#333]">
                                <div className="my-0.5">
                                    <strong>{label("visit_at")}:</strong>{" "}
                                    <span dir="ltr">{formatVisitDate(options.visit_date)}</span> <em>(saved automatically on submit)</em>
                                </div>
                                <div className="my-0.5">
                                    <strong>{label("salesperson")}:</strong> {options.salesperson_name}
                                </div>
                            </div>

                            {/* Customer Code & name */}
                            <div className={fieldClass} id="ksv-field-customer">
                                <label className={labelClass} htmlFor="ksv-customer">{label("customer")}<Req /></label>
                                {(options.customers?.length || 0) > 20 && (
                                    <input
                                        type="text"
                                        value={customerSearch}
                                        onChange={(e) => setCustomerSearch(e.target.value)}
                                        placeholder="Search…"
                                        className={`${controlClass} mb-2`}
                                    />
                                )}
                                <PortalDropdown
                                    id="ksv-customer"
                                    value={String(customer)}
                                    onChange={(v) => { setCustomer(v); clearError("customer"); }}
                                    options={[{ value: "", label: placeholder }, ...customers.map((c) => ({ value: String(c.value), label: String(c.label) }))]}
                                    placeholder={placeholder}
                                    invalid={!!errors["customer"]}
                                    compact
                                    searchable
                                />
                                <FieldError name="customer" />
                            </div>

                            {/* Responsible Person Name */}
                            <div className={fieldClass}>
                                <label className={labelClass} htmlFor="ksv-responsible-name">{label("responsible_name")}</label>
                                <input type="text" id="ksv-responsible-name" maxLength={255} value={responsibleName} onChange={(e) => setResponsibleName(e.target.value)} className={controlClass} />
                                {rules?.responsible_name_help && <div className={helpClass}>{rules.responsible_name_help}</div>}
                            </div>

                            {/* Responsible Person Number */}
                            <div className={fieldClass}>
                                <label className={labelClass} htmlFor="ksv-responsible-number">{label("responsible_number")}</label>
                                <input type="text" id="ksv-responsible-number" maxLength={255} value={responsibleNumber} onChange={(e) => setResponsibleNumber(e.target.value)} className={controlClass} />
                            </div>

                            {/* Job Title */}
                            <div className={fieldClass} id="ksv-field-job_title">
                                <label className={labelClass} htmlFor="ksv-job-title">{label("job_title")}<Req /></label>
                                <PortalDropdown
                                    id="ksv-job-title"
                                    value={String(jobTitle)}
                                    onChange={(v) => { setJobTitle(v); clearError("job_title"); }}
                                    options={[{ value: "", label: placeholder }, ...(options.job_titles || []).map((j) => ({ value: String(j), label: String(j) }))]}
                                    placeholder={placeholder}
                                    invalid={!!errors["job_title"]}
                                    compact
                                />
                                <FieldError name="job_title" />
                            </div>

                            {/* Purpose Of Visit (multi) */}
                            <div className={fieldClass} id="ksv-field-purpose">
                                <span className={labelClass}>{label("purpose")}<Req /></span>
                                <div className={checksClass}>
                                    {(options.purposes || []).map((p) => (
                                        <label key={p} className={checkLabelClass}>
                                            <input type="checkbox" checked={purposes.includes(p)} onChange={() => togglePurpose(p)} className="mt-[3px] flex-shrink-0" />
                                            <span>{p}</span>
                                        </label>
                                    ))}
                                </div>
                                <FieldError name="purpose" />
                            </div>

                            {/* Cust_Name for New Account : purpose has New Account */}
                            {showNewAccount && (
                                <div className={fieldClass} id="ksv-field-new_account_name">
                                    <label className={labelClass} htmlFor="ksv-new-account-name">{label("new_account_name")}<Req /></label>
                                    <input type="text" id="ksv-new-account-name" maxLength={255} value={newAccountName} onChange={(e) => { setNewAccountName(e.target.value); clearError("new_account_name"); }} className={controlClass + errBorder("new_account_name")} />
                                    <FieldError name="new_account_name" />
                                </div>
                            )}

                            {/* Brand (multi) : purpose has New Account OR Public Visit & Profile */}
                            {showBrands && (
                                <div className={fieldClass}>
                                    <span className={labelClass}>{label("brands")}</span>
                                    <div className={checksClass}>
                                        {(options.brands || []).map((b) => (
                                            <label key={b.field || b.brand} className={checkLabelClass}>
                                                <input type="checkbox" checked={brands.includes(b.brand)} onChange={() => toggleBrand(b.brand)} className="mt-[3px] flex-shrink-0" />
                                                <span>{b.brand}</span>
                                            </label>
                                        ))}
                                    </div>
                                </div>
                            )}

                            {/* % per brand : that brand is selected */}
                            {showBrands && (options.brands || []).filter((b) => brands.includes(b.brand)).map((b) => (
                                <div key={`pct-${b.field}`} className={fieldClass}>
                                    <label className={labelClass} htmlFor={`ksv-${b.field}`}>{b.percent_label}</label>
                                    <PortalDropdown
                                        id={`ksv-${b.field}`}
                                        value={brandPercentages[b.brand] || ""}
                                        onChange={(v) => setBrandPercentages((prev) => ({ ...prev, [b.brand]: v }))}
                                        options={[{ value: "", label: placeholder }, ...(options.percentages || []).map((p) => ({ value: String(p), label: String(p) }))]}
                                        placeholder={placeholder}
                                        className="max-w-[320px]"
                                        compact
                                    />
                                </div>
                            ))}

                            {/* Collection Amount : purpose has Collection */}
                            {showCollection && (
                                <div className={fieldClass} id="ksv-field-collection_amount">
                                    <label className={labelClass} htmlFor="ksv-collection-amount">{label("collection_amount")}<Req /></label>
                                    <input type="text" id="ksv-collection-amount" inputMode="decimal" value={collectionAmount} onChange={(e) => { setCollectionAmount(e.target.value); clearError("collection_amount"); }} className={controlClass + errBorder("collection_amount")} />
                                    {rules?.collection_help && <div className="text-[12px] mt-1 text-[#e60000] font-bold">{rules.collection_help}</div>}
                                    <FieldError name="collection_amount" />
                                </div>
                            )}

                            {/* GPS Location : purpose has New Account */}
                            {showGps && (
                                <div className={fieldClass} id="ksv-field-gps_location">
                                    <label className={labelClass} htmlFor="ksv-gps">{label("gps_location")}<Req /></label>
                                    <div className="flex gap-2">
                                        <input type="text" id="ksv-gps" maxLength={512} value={gpsLocation} onChange={(e) => { setGpsLocation(e.target.value); clearError("gps_location"); }} className={`${controlClass} flex-1 min-w-0${errBorder("gps_location")}`} />
                                        <button
                                            type="button"
                                            onClick={handleUseMyLocation}
                                            disabled={locating}
                                            className="bg-black text-white hover:bg-brand-yellow hover:text-on-brand transition-colors text-[13px] px-5 uppercase font-medium whitespace-nowrap rounded-[3px] disabled:opacity-60"
                                        >
                                            Use my location
                                        </button>
                                    </div>
                                    <FieldError name="gps_location" />
                                </div>
                            )}

                            {/* Remarks : any purpose */}
                            {anyPurpose && (
                                <div className={fieldClass}>
                                    <label className={labelClass} htmlFor="ksv-remarks">{label("remarks")}</label>
                                    <textarea id="ksv-remarks" rows={rules?.remarks_lines || 10} value={remarks} onChange={(e) => setRemarks(e.target.value)} className={`${controlClass} h-auto py-2`} />
                                </div>
                            )}

                            {/* File Upload : any purpose */}
                            {anyPurpose && (
                                <div className={fieldClass} id="ksv-field-attachments">
                                    <label className={labelClass} htmlFor="ksv-files">{label("attachments")}</label>
                                    <div className="flex flex-wrap items-center gap-3">
                                        <input type="file" id="ksv-files" ref={fileInputRef} multiple hidden onChange={(e) => pickFiles(e.target.files)} />
                                        <button type="button" onClick={() => fileInputRef.current?.click()} className="inline-flex items-center justify-center gap-2 h-[32px] w-[140px] bg-black hover:bg-brand-yellow text-white hover:text-on-brand text-label font-black uppercase tracking-widest transition-all rounded-sm shadow-sm active:scale-95 cursor-pointer"><Paperclip size={14} />{tr("Choose Files", "اختيار ملفات")}</button>
                                        {files.length === 0 && <span className="text-body-sm text-gray-500">{tr("No file chosen", "لم يتم اختيار ملف")}</span>}
                                    </div>
                                    {files.length > 0 && (
                                        <ul className="mt-2 flex flex-wrap gap-2">
                                            {files.map((f, i) => (
                                                <li key={`${f.name}-${i}`} className="inline-flex items-center gap-2 px-2.5 py-1 bg-gray-50 border border-gray-200 rounded-sm text-label">
                                                    <span dir="ltr">{f.name}</span>
                                                    <button type="button" aria-label={tr("Remove", "إزالة")} onClick={() => setFiles(files.filter((_, k) => k !== i))} className="text-gray-400 hover:text-red-600 cursor-pointer"><X size={12} strokeWidth={3} /></button>
                                                </li>
                                            ))}
                                        </ul>
                                    )}
                                    <div className={helpClass}>
                                        Up to {maxFileCount || 10} files, max {Math.round((maxFileSize || 31457280) / 1048576)} MB each.
                                    </div>
                                    <FieldError name="attachments" />
                                </div>
                            )}

                            <div className="mt-2">
                                <button
                                    type="submit"
                                    disabled={submitting}
                                    className="bg-brand-yellow text-on-brand enabled:hover:bg-black enabled:hover:text-white transition-colors text-[14px] px-[30px] py-3 uppercase font-bold rounded-[3px] leading-normal disabled:opacity-60 disabled:cursor-not-allowed"
                                >
                                    {tr("Submit", "إرسال")}
                                </button>
                            </div>
                        </form>

                        <div className="mt-10">{historySection}</div>
                    </>
                )}
            </main>
        </div>
    );
}
